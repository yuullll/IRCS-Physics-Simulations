'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Compass,
  Eye,
  Globe,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Triangle,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_POTENTIAL_33_PARAMS,
  INITIAL_POTENTIAL_TRIALS_33,
  Potential33Mode,
  Potential33Params,
  PotentialCurveId,
  PotentialTrialPoint33,
  evaluatePotential33,
  evaluatePotentialCurve33,
  stepParticleInWell33,
} from '@/lib/physics/potential-energy-3-3';
import { Potential33Viewport } from './potential33/Potential33Viewport';
import { Potential33AnalysisPanel, Potential33Tab } from './potential33/Potential33AnalysisPanel';

interface Potential33WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onToast?: (msg: string) => void;
}

export const Potential33Workbench: React.FC<Potential33WorkbenchProps> = ({
  externalViewMode = '3d',
  onToast,
}) => {
  const [params, setParams] = useState<Potential33Params>(DEFAULT_POTENTIAL_33_PARAMS);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<Potential33Tab>('1C');
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [trials, setTrials] = useState<PotentialTrialPoint33[]>(INITIAL_POTENTIAL_TRIALS_33);

  useSceneSnapshotBridge(
    'potential33',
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

  const evaluation = useMemo(() => evaluatePotential33(params), [params]);

  // Smooth real-time physics animation loop across all 4 Topic 3.3 modes
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();
    let phase = 0;

    const step = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.04);
      lastTs = now;
      phase += dt;

      setParams(prev => {
        if (prev.mode === 'energy_well') {
          const next = stepParticleInWell33(prev, dt * 0.85);
          return {
            ...prev,
            particleXM: next.xM,
            particleVxMs: next.vxMs,
            mechEnergyJ: next.mechEnergyJ,
          };
        }
        if (prev.mode === 'spring_gravity_ref') {
          // Gentle harmonic bobbing around equilibrium so spring + height + ΔU_g feel alive
          const nextY = 2.6 + 1.15 * Math.sin(phase * 1.15);
          const nextDx = 0.85 * Math.sin(phase * 1.15);
          return {
            ...prev,
            heightCurrentM: Number(nextY.toFixed(3)),
            springDeltaXM: Number(nextDx.toFixed(3)),
          };
        }
        if (prev.mode === 'universal_gravity') {
          // Smooth radial climb & descent cycle between h/R = 0.04 and 2.4
          const ratio = 1.22 + 1.16 * Math.sin(phase * 0.65);
          return {
            ...prev,
            altitudeRatio: Math.max(0.02, Number(ratio.toFixed(3))),
          };
        }
        // multi_body_pairs: gentle orbital breathing of apex mass m3
        const nextApexX = 1.6 * Math.sin(phase * 0.7);
        const nextApexY = 3.9 + 1.1 * Math.cos(phase * 0.7);
        return {
          ...prev,
          pairApexXM: Number(nextApexX.toFixed(3)),
          pairApexYM: Number(nextApexY.toFixed(3)),
        };
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const handleModeChange = (mode: Potential33Mode) => {
    setParams(prev => {
      if (mode === 'energy_well') {
        return {
          ...prev,
          mode,
          curveId: 'double_well',
          wellScale: 1.8,
          wellOffsetJ: 0.0,
          particleMassKg: 1.5,
          particleXM: 1.25,
          particleVxMs: 1.4,
          mechEnergyJ: 5.8,
          wellStartXM: -2.0,
        };
      }
      if (mode === 'spring_gravity_ref') {
        return {
          ...prev,
          mode,
          refMassKg: 2.5,
          springK: 48.0,
          heightStartM: 1.2,
          heightCurrentM: 3.4,
          refZeroYM: 0.0,
          springDeltaXM: 0.75,
          systemIncludesFields: true,
        };
      }
      if (mode === 'universal_gravity') {
        return {
          ...prev,
          mode,
          planetMassEarths: 1.0,
          planetRadiusEarths: 1.0,
          probeMassKg: 1000,
          altitudeRatio: 0.65,
        };
      }
      return {
        ...prev,
        mode: 'multi_body_pairs',
        pairM1: 4.5,
        pairM2: 6.0,
        pairM3: 5.0,
        pairBaseM: 5.0,
        pairApexXM: 0.0,
        pairApexYM: 4.0,
      };
    });
  };

  const handleReset = () => {
    handleModeChange(params.mode);
  };

  const handleApplyPreset = (preset: Partial<Potential33Params>) => {
    setIsPlaying(false);
    setParams(prev => ({
      ...prev,
      ...preset,
    }));
    onToast?.('Applied AP 3.B scenario to 3D Lab (paused for inspection)');
  };

  const handlePlotCurrentTrial = () => {
    let tr: PotentialTrialPoint33;
    if (params.mode === 'energy_well') {
      tr = {
        id: `t-${Date.now()}`,
        mode: 'energy_well',
        label: `x=${evaluation.well.xM.toFixed(2)}m`,
        xVal: evaluation.well.xM,
        yVal: evaluation.well.uJ,
        auxVal: evaluation.well.forceXN,
      };
    } else if (params.mode === 'spring_gravity_ref') {
      tr = {
        id: `t-${Date.now()}`,
        mode: 'spring_gravity_ref',
        label: `y=${evaluation.springRef.yCurrentM.toFixed(1)}m`,
        xVal: evaluation.springRef.yCurrentM,
        yVal: evaluation.springRef.ugCurrentJ,
        auxVal: evaluation.springRef.deltaUgJ,
      };
    } else if (params.mode === 'universal_gravity') {
      tr = {
        id: `t-${Date.now()}`,
        mode: 'universal_gravity',
        label: `r=${(1 + params.altitudeRatio).toFixed(2)}R`,
        xVal: 1 + params.altitudeRatio,
        yVal: evaluation.universal.uCurrentMJ,
        auxVal: evaluation.universal.deltaUExactMJ,
      };
    } else {
      tr = {
        id: `t-${Date.now()}`,
        mode: 'multi_body_pairs',
        label: `r₁₂=${params.pairBaseM.toFixed(1)}m`,
        xVal: params.pairBaseM,
        yVal: evaluation.pairs.uTotalJ,
        auxVal: 3,
      };
    }
    setTrials(prev => [...prev.slice(-11), tr]);
    onToast?.(`Plotted data point (${tr.label}) on 1.C graph`);
  };

  const handleSnapEquilibrium = (kind: 'stable' | 'unstable') => {
    const eq = evaluation.well.equilibria.find(e => e.kind === kind);
    if (!eq) {
      onToast?.(`No ${kind} equilibrium exists on this curve`);
      return;
    }
    setIsPlaying(false);
    setParams(prev => ({
      ...prev,
      particleXM: eq.xM,
      particleVxMs: 0,
      mechEnergyJ: eq.uJ,
    }));
    onToast?.(`Snapped to ${kind} equilibrium at x = ${eq.xM.toFixed(1)} m — now click Nudge!`);
  };

  const handleNudge = (deltaX: number) => {
    setParams(prev => {
      const nextX = Math.max(-2.9, Math.min(2.9, prev.particleXM + deltaX));
      const nextU = evaluatePotentialCurve33(
        prev.curveId,
        nextX,
        prev.wellScale,
        prev.wellOffsetJ,
      ).uJ;
      return {
        ...prev,
        particleXM: nextX,
        particleVxMs: deltaX > 0 ? 0.18 : -0.18,
        mechEnergyJ: nextU + 0.5 * prev.particleMassKg * 0.18 * 0.18,
      };
    });
    setIsPlaying(true);
    onToast?.(`Nudged marble by ${deltaX > 0 ? '+' : ''}${deltaX.toFixed(2)} m`);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[var(--surface-canvas)] text-slate-100">
      {/* Full-Bleed Interactive 3D/2D WebGL Stage */}
      <Potential33Viewport
        params={params}
        evaluation={evaluation}
        viewMode={externalViewMode}
      />

      {/* Top-Center AP Topic Header Badge (positioned cleanly below global nav pods) */}
      <div className="pointer-events-none fixed left-1/2 top-[68px] z-20 -translate-x-1/2">
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-[var(--surface-elevated)]/95 px-4 py-1.5 shadow-2xl">
          <div className="flex items-center gap-2">
            <span className="rounded-md border border-emerald-400/40 bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
              3.3 Potential Energy
            </span>
          </div>
          <div className="hidden h-4 w-px bg-emerald-500/25 sm:block" />
          <div className="hidden text-xs text-emerald-200 sm:block">
            <MathFormula formulaKey="sim-potential33-fx" />
          </div>
          <button
            type="button"
            onClick={() => setShowCedModal(true)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200 transition-colors hover:bg-sky-500/25"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>CED 3.3</span>
          </button>
        </div>
      </div>

      {/* Left Floating Controls Dock */}
      <div className="pointer-events-none fixed bottom-16 left-4 top-[74px] z-20 flex flex-col justify-start">
        <section
          className="pointer-events-auto flex max-h-full w-[304px] flex-col overflow-hidden rounded-2xl border border-emerald-500/25 bg-[var(--surface-elevated)]/95 shadow-2xl"
          aria-label="Topic 3.3 Potential Energy Controls"
        >
          {/* 2x2 Mode Selector */}
          <div className="grid grid-cols-2 gap-1.5 border-b border-emerald-500/20 bg-[var(--surface-elevated)] p-2">
            {(
              [
                { id: 'energy_well', label: 'U(x) Well', sub: 'F = −dU/dx', icon: Activity },
                { id: 'spring_gravity_ref', label: 'Ref Zero & U_s', sub: 'y₀ & ½kΔx²', icon: SlidersHorizontal },
                { id: 'universal_gravity', label: 'Universal U_g', sub: '−GMm/r', icon: Globe },
                { id: 'multi_body_pairs', label: '3-Body Pairs', sub: 'Σ U_ij', icon: Triangle },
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
              title="Plot current trial on 1.C graph"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Plot</span>
            </button>
          </div>

          {/* Scrollable Parameter Controls + Telemetry */}
          <div className="flex-1 space-y-3 overflow-y-auto p-3 custom-scrollbar">
            {/* MODE 1 CONTROLS */}
            {params.mode === 'energy_well' && (
              <>
                <div>
                  <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    Potential Curve U(x)
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        { id: 'double_well', label: 'Double Well' },
                        { id: 'harmonic', label: 'Harmonic ½kx²' },
                        { id: 'barrier_well', label: 'Cubic Barrier' },
                        { id: 'gaussian_hill', label: 'Unstable Hill' },
                      ] as Array<{ id: PotentialCurveId; label: string }>
                    ).map(c => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() =>
                          setParams(prev => ({
                            ...prev,
                            curveId: c.id,
                            particleXM: c.id === 'gaussian_hill' ? 0.25 : 1.15,
                            particleVxMs: 1.1,
                          }))
                        }
                        className={`rounded-lg border px-2 py-1 text-[10.5px] font-semibold transition-colors ${
                          params.curveId === c.id
                            ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100'
                            : 'border-emerald-500/20 bg-[var(--surface-elevated)] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Equilibrium Snap + Nudge Lab (3.3.A.6.i–iv) */}
                <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2">
                  <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                    Equilibrium Stability Test (3.3.A.6)
                  </div>
                  <div className="grid grid-cols-2 gap-1 mb-1.5">
                    <button
                      type="button"
                      onClick={() => handleSnapEquilibrium('stable')}
                      className="rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2 py-1 text-[10px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
                    >
                      Snap Stable Min
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSnapEquilibrium('unstable')}
                      className="rounded-md border border-rose-400/40 bg-rose-500/15 px-2 py-1 text-[10px] font-semibold text-rose-200 hover:bg-rose-500/25"
                    >
                      Snap Unstable Max
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => handleNudge(-0.18)}
                      className="rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-1 text-[10px] font-semibold text-amber-200 hover:bg-amber-500/25"
                    >
                      Nudge −0.18 m
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNudge(0.18)}
                      className="rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-1 text-[10px] font-semibold text-amber-200 hover:bg-amber-500/25"
                    >
                      Nudge +0.18 m
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Position x</span>
                      <span className="font-mono font-bold text-emerald-300">
                        {params.particleXM.toFixed(2)} m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-2.8}
                      max={2.8}
                      step={0.05}
                      value={params.particleXM}
                      onChange={e => {
                        setIsPlaying(false);
                        const x = parseFloat(e.target.value);
                        setParams(prev => ({ ...prev, particleXM: x, particleVxMs: 0 }));
                      }}
                      className="w-full accent-emerald-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Well Depth Scale</span>
                      <span className="font-mono font-bold text-sky-300">
                        {params.wellScale.toFixed(1)}×
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.6}
                      max={3.2}
                      step={0.1}
                      value={params.wellScale}
                      onChange={e =>
                        setParams(prev => ({ ...prev, wellScale: parseFloat(e.target.value) }))
                      }
                      className="w-full accent-sky-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Zero Shift U₀ (3.3.A.3)</span>
                      <span className="font-mono font-bold text-amber-300">
                        {params.wellOffsetJ >= 0 ? '+' : ''}
                        {params.wellOffsetJ.toFixed(1)} J
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-5}
                      max={5}
                      step={0.5}
                      value={params.wellOffsetJ}
                      onChange={e =>
                        setParams(prev => ({ ...prev, wellOffsetJ: parseFloat(e.target.value) }))
                      }
                      className="w-full accent-amber-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Particle Mass m</span>
                      <span className="font-mono font-bold text-slate-200">
                        {params.particleMassKg.toFixed(1)} kg
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={4.5}
                      step={0.1}
                      value={params.particleMassKg}
                      onChange={e =>
                        setParams(prev => ({
                          ...prev,
                          particleMassKg: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-emerald-400"
                    />
                  </label>
                </div>

                {/* Telemetry */}
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
                  <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">U(x)</div>
                    <div className="font-bold text-emerald-300">
                      {evaluation.well.uJ.toFixed(2)} J
                    </div>
                  </div>
                  <div className="rounded-lg border border-rose-500/25 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">F_x = −dU/dx</div>
                    <div className="font-bold text-rose-300">
                      {evaluation.well.forceXN >= 0 ? '+' : ''}
                      {evaluation.well.forceXN.toFixed(2)} N
                    </div>
                  </div>
                  <div className="rounded-lg border border-amber-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">Slope dU/dx</div>
                    <div className="font-bold text-amber-300">
                      {evaluation.well.dUdx >= 0 ? '+' : ''}
                      {evaluation.well.dUdx.toFixed(2)} N
                    </div>
                  </div>
                  <div className="rounded-lg border border-sky-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">Kinetic K</div>
                    <div className="font-bold text-sky-300">
                      {evaluation.well.kineticEnergyJ.toFixed(2)} J
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* MODE 2 CONTROLS */}
            {params.mode === 'spring_gravity_ref' && (
              <>
                {/* System Boundary Selector (3.3.A.1) */}
                <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2">
                  <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    System Definition (3.3.A.1)
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setParams(prev => ({ ...prev, systemIncludesFields: true }))
                      }
                      className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${
                        params.systemIncludesFields
                          ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100'
                          : 'border-emerald-500/20 bg-[var(--surface-elevated)] text-slate-400'
                      }`}
                    >
                      Block+Spring+Earth
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setParams(prev => ({ ...prev, systemIncludesFields: false }))
                      }
                      className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${
                        !params.systemIncludesFields
                          ? 'border-rose-400/60 bg-rose-500/20 text-rose-100'
                          : 'border-emerald-500/20 bg-[var(--surface-elevated)] text-slate-400'
                      }`}
                    >
                      Block Only (U=0)
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-sky-200 font-semibold">Reference Zero y₀ (U_g=0)</span>
                      <span className="font-mono font-bold text-sky-300">
                        {params.refZeroYM.toFixed(2)} m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={5.0}
                      step={0.1}
                      value={params.refZeroYM}
                      onChange={e =>
                        setParams(prev => ({ ...prev, refZeroYM: parseFloat(e.target.value) }))
                      }
                      className="w-full accent-sky-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Block Height y₂</span>
                      <span className="font-mono font-bold text-emerald-300">
                        {params.heightCurrentM.toFixed(2)} m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={4.8}
                      step={0.1}
                      value={params.heightCurrentM}
                      onChange={e => {
                        setIsPlaying(false);
                        setParams(prev => ({
                          ...prev,
                          heightCurrentM: parseFloat(e.target.value),
                        }));
                      }}
                      className="w-full accent-emerald-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Initial Height y₁</span>
                      <span className="font-mono font-bold text-amber-300">
                        {params.heightStartM.toFixed(2)} m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={4.8}
                      step={0.1}
                      value={params.heightStartM}
                      onChange={e =>
                        setParams(prev => ({
                          ...prev,
                          heightStartM: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-amber-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Spring Δx (−comp / +stretch)</span>
                      <span className="font-mono font-bold text-sky-300">
                        {params.springDeltaXM >= 0 ? '+' : ''}
                        {params.springDeltaXM.toFixed(2)} m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-1.4}
                      max={1.4}
                      step={0.05}
                      value={params.springDeltaXM}
                      onChange={e => {
                        setIsPlaying(false);
                        setParams(prev => ({
                          ...prev,
                          springDeltaXM: parseFloat(e.target.value),
                        }));
                      }}
                      className="w-full accent-sky-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Spring Constant k</span>
                      <span className="font-mono font-bold text-slate-200">
                        {params.springK.toFixed(0)} N/m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={120}
                      step={2}
                      value={params.springK}
                      onChange={e =>
                        setParams(prev => ({ ...prev, springK: parseFloat(e.target.value) }))
                      }
                      className="w-full accent-emerald-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Block Mass m</span>
                      <span className="font-mono font-bold text-slate-200">
                        {params.refMassKg.toFixed(1)} kg
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1.0}
                      max={8.0}
                      step={0.5}
                      value={params.refMassKg}
                      onChange={e =>
                        setParams(prev => ({ ...prev, refMassKg: parseFloat(e.target.value) }))
                      }
                      className="w-full accent-emerald-400"
                    />
                  </label>
                </div>

                {/* Telemetry */}
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
                  <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">U_g(y₂)</div>
                    <div className="font-bold text-emerald-300">
                      {evaluation.springRef.ugCurrentJ.toFixed(1)} J
                    </div>
                  </div>
                  <div className="rounded-lg border border-amber-500/25 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">ΔU_g (Invariant)</div>
                    <div className="font-bold text-amber-300">
                      {evaluation.springRef.deltaUgJ >= 0 ? '+' : ''}
                      {evaluation.springRef.deltaUgJ.toFixed(1)} J
                    </div>
                  </div>
                  <div className="rounded-lg border border-sky-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">U_s = ½k(Δx)²</div>
                    <div className="font-bold text-sky-300">
                      +{evaluation.springRef.usJ.toFixed(1)} J
                    </div>
                  </div>
                  <div className="rounded-lg border border-rose-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">Effective U_sys</div>
                    <div className="font-bold text-rose-300">
                      {evaluation.springRef.effectiveSystemUJ.toFixed(1)} J
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* MODE 3 CONTROLS */}
            {params.mode === 'universal_gravity' && (
              <>
                <div className="grid grid-cols-2 gap-1">
                  {[
                    { label: 'Near Surface 0.02R', ratio: 0.02 },
                    { label: 'Low Orbit 0.06R', ratio: 0.06 },
                    { label: 'Medium 1.0R', ratio: 1.0 },
                    { label: 'High 2.4R', ratio: 2.4 },
                  ].map(preset => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setParams(prev => ({ ...prev, altitudeRatio: preset.ratio }));
                      }}
                      className="rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] px-2 py-1 text-[10px] font-semibold text-slate-200 hover:border-sky-400/50"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-2.5">
                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-amber-200 font-semibold">Altitude Ratio h / R</span>
                      <span className="font-mono font-bold text-amber-300">
                        {params.altitudeRatio.toFixed(2)} R
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.02}
                      max={3.0}
                      step={0.02}
                      value={params.altitudeRatio}
                      onChange={e => {
                        setIsPlaying(false);
                        setParams(prev => ({
                          ...prev,
                          altitudeRatio: parseFloat(e.target.value),
                        }));
                      }}
                      className="w-full accent-amber-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Planet Mass M</span>
                      <span className="font-mono font-bold text-sky-300">
                        {params.planetMassEarths.toFixed(2)} M⊕
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.25}
                      max={2.5}
                      step={0.05}
                      value={params.planetMassEarths}
                      onChange={e =>
                        setParams(prev => ({
                          ...prev,
                          planetMassEarths: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-sky-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Planet Radius R</span>
                      <span className="font-mono font-bold text-emerald-300">
                        {params.planetRadiusEarths.toFixed(2)} R⊕
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.6}
                      max={1.8}
                      step={0.05}
                      value={params.planetRadiusEarths}
                      onChange={e =>
                        setParams(prev => ({
                          ...prev,
                          planetRadiusEarths: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-emerald-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Probe Mass m</span>
                      <span className="font-mono font-bold text-slate-200">
                        {params.probeMassKg.toFixed(0)} kg
                      </span>
                    </div>
                    <input
                      type="range"
                      min={200}
                      max={4000}
                      step={100}
                      value={params.probeMassKg}
                      onChange={e =>
                        setParams(prev => ({
                          ...prev,
                          probeMassKg: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-emerald-400"
                    />
                  </label>
                </div>

                {/* Telemetry */}
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
                  <div className="rounded-lg border border-sky-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">U_g(r)</div>
                    <div className="font-bold text-sky-300">
                      {(evaluation.universal.uCurrentMJ / 1000).toFixed(2)} GJ
                    </div>
                  </div>
                  <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">ΔU_exact</div>
                    <div className="font-bold text-emerald-300">
                      +{(evaluation.universal.deltaUExactMJ / 1000).toFixed(2)} GJ
                    </div>
                  </div>
                  <div className="rounded-lg border border-amber-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">ΔU_mgh</div>
                    <div className="font-bold text-amber-300">
                      +{(evaluation.universal.deltaUNearSurfaceMJ / 1000).toFixed(2)} GJ
                    </div>
                  </div>
                  <div className="rounded-lg border border-rose-500/25 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">mgh Overest.</div>
                    <div className="font-bold text-rose-300">
                      +{evaluation.universal.percentError.toFixed(1)}%
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* MODE 4 CONTROLS */}
            {params.mode === 'multi_body_pairs' && (
              <>
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setParams(prev => ({
                        ...prev,
                        pairBaseM: 5.0,
                        pairApexXM: 0.0,
                        pairApexYM: 4.33,
                      }));
                    }}
                    className="rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] px-1.5 py-1 text-[10px] font-semibold text-slate-200 hover:border-emerald-400/50"
                  >
                    Equilateral
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setParams(prev => ({
                        ...prev,
                        pairBaseM: 7.5,
                        pairApexXM: 0.0,
                        pairApexYM: 2.2,
                      }));
                    }}
                    className="rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] px-1.5 py-1 text-[10px] font-semibold text-slate-200 hover:border-emerald-400/50"
                  >
                    Wide Flat
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setParams(prev => ({
                        ...prev,
                        pairBaseM: 3.0,
                        pairApexXM: 0.0,
                        pairApexYM: 2.6,
                      }));
                    }}
                    className="rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] px-1.5 py-1 text-[10px] font-semibold text-slate-200 hover:border-emerald-400/50"
                  >
                    Tight Trio
                  </button>
                </div>

                <div className="space-y-2">
                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Base Separation r₁₂</span>
                      <span className="font-mono font-bold text-emerald-300">
                        {params.pairBaseM.toFixed(1)} m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2.5}
                      max={8.5}
                      step={0.1}
                      value={params.pairBaseM}
                      onChange={e =>
                        setParams(prev => ({ ...prev, pairBaseM: parseFloat(e.target.value) }))
                      }
                      className="w-full accent-emerald-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Apex Height y₃</span>
                      <span className="font-mono font-bold text-amber-300">
                        {params.pairApexYM.toFixed(1)} m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1.5}
                      max={6.5}
                      step={0.1}
                      value={params.pairApexYM}
                      onChange={e => {
                        setIsPlaying(false);
                        setParams(prev => ({
                          ...prev,
                          pairApexYM: parseFloat(e.target.value),
                        }));
                      }}
                      className="w-full accent-amber-400"
                    />
                  </label>

                  <label className="block">
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-slate-300">Apex Shift x₃</span>
                      <span className="font-mono font-bold text-sky-300">
                        {params.pairApexXM >= 0 ? '+' : ''}
                        {params.pairApexXM.toFixed(1)} m
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-3.0}
                      max={3.0}
                      step={0.1}
                      value={params.pairApexXM}
                      onChange={e => {
                        setIsPlaying(false);
                        setParams(prev => ({
                          ...prev,
                          pairApexXM: parseFloat(e.target.value),
                        }));
                      }}
                      className="w-full accent-sky-400"
                    />
                  </label>

                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { key: 'pairM1', label: 'm₁', color: 'accent-emerald-400' },
                        { key: 'pairM2', label: 'm₂', color: 'accent-sky-400' },
                        { key: 'pairM3', label: 'm₃', color: 'accent-amber-400' },
                      ] as const
                    ).map(m => (
                      <label key={m.key} className="block">
                        <div className="mb-0.5 flex justify-between text-[10px]">
                          <span className="text-slate-400">{m.label}</span>
                          <span className="font-mono font-bold text-slate-200">
                            {params[m.key].toFixed(1)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={1.0}
                          max={10.0}
                          step={0.5}
                          value={params[m.key]}
                          onChange={e =>
                            setParams(prev => ({
                              ...prev,
                              [m.key]: parseFloat(e.target.value),
                            }))
                          }
                          className={`w-full ${m.color}`}
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Telemetry */}
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
                  <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">U₁₂</div>
                    <div className="font-bold text-emerald-300">
                      {evaluation.pairs.u12J.toFixed(0)} J
                    </div>
                  </div>
                  <div className="rounded-lg border border-amber-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">U₁₃</div>
                    <div className="font-bold text-amber-300">
                      {evaluation.pairs.u13J.toFixed(0)} J
                    </div>
                  </div>
                  <div className="rounded-lg border border-sky-500/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">U₂₃</div>
                    <div className="font-bold text-sky-300">
                      {evaluation.pairs.u23J.toFixed(0)} J
                    </div>
                  </div>
                  <div className="rounded-lg border border-rose-500/30 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9px] text-slate-400">ΣU (3 pairs)</div>
                    <div className="font-bold text-rose-300">
                      {evaluation.pairs.uTotalJ.toFixed(0)} J
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Shared Visual Overlay Toggles */}
            <div className="border-t border-emerald-500/15 pt-2.5">
              <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Eye className="h-3 w-3 text-emerald-400" />
                <span>3D Stage Overlays</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { key: 'showForceVectors', label: 'Force Vectors' },
                    { key: 'showEnergyBars', label: 'Energy Pillars' },
                    { key: 'showSlopeTangent', label: 'dU/dx Slope' },
                    { key: 'showEquilibriumPins', label: 'Eq. Markers' },
                  ] as const
                ).map(item => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      setParams(prev => ({ ...prev, [item.key]: !prev[item.key] }))
                    }
                    className={`rounded-lg border px-2 py-1 text-[10px] font-semibold transition-colors ${
                      params[item.key]
                        ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                        : 'border-slate-700/70 bg-[var(--surface-elevated)] text-slate-500'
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

      {/* Right Floating AP Analysis Panel */}
      <div className="pointer-events-none fixed bottom-16 right-4 top-[74px] z-20 flex flex-col justify-start">
        <Potential33AnalysisPanel
          params={params}
          evaluation={evaluation}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          trials={trials}
          onApplyPreset={handleApplyPreset}
        />
      </div>

      {/* Bottom Key Physics Insight Bar */}
      <div className="pointer-events-none fixed bottom-3 left-1/2 z-20 w-[min(760px,calc(100vw-32px))] -translate-x-1/2">
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-[var(--surface-elevated)]/95 px-3.5 py-2 shadow-xl">
          <Compass className="h-4 w-4 shrink-0 text-emerald-400" />
          <p className="text-xs leading-snug text-slate-200">{evaluation.headlineInsight}</p>
        </div>
      </div>

      {/* CED 3.3 Full Specification Modal */}
      {showCedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="AP Physics C Mechanics Topic 3.3 Course Requirements"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-emerald-500/35 bg-[var(--surface-elevated)] shadow-2xl flex flex-col">
            <div className="flex items-center justify-between border-b border-emerald-500/25 bg-[var(--surface-elevated)] px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <Layers className="h-5 w-5 text-emerald-400" />
                <div>
                  <h2 className="text-sm font-bold text-slate-100">
                    AP Physics C: Mechanics — Topic 3.3 Potential Energy
                  </h2>
                  <p className="text-[11px] text-emerald-300">
                    Learning Objective 3.3.A · Essential Knowledge 3.3.A.1 – 3.3.A.8
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                className="rounded-lg border border-emerald-500/30 p-1.5 text-slate-300 hover:bg-emerald-950/60"
                aria-label="Close CED 3.3 Modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5 text-xs text-slate-200 custom-scrollbar">
              <div className="rounded-xl border border-emerald-500/25 bg-[var(--surface-elevated)] p-3">
                <div className="font-bold text-emerald-300 mb-1">
                  Learning Objective 3.3.A
                </div>
                <p>Describe the potential energy of a system.</p>
                <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-sky-200">
                  <span className="rounded bg-sky-500/15 border border-sky-400/30 px-2 py-0.5">
                    1.C Qualitative &amp; Quantitative Graphs
                  </span>
                  <span className="rounded bg-sky-500/15 border border-sky-400/30 px-2 py-0.5">
                    2.A Symbolic Derivations
                  </span>
                  <span className="rounded bg-sky-500/15 border border-sky-400/30 px-2 py-0.5">
                    2.B Quantitative Calculations
                  </span>
                  <span className="rounded bg-sky-500/15 border border-sky-400/30 px-2 py-0.5">
                    3.B Claim Justification
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3">
                  <div className="font-mono text-[11px] font-bold text-emerald-300">
                    3.3.A.1 – 3.3.A.3 · System, Scalar &amp; Zero Datum
                  </div>
                  <p className="mt-1 leading-relaxed text-slate-300">
                    Potential energy belongs to systems of ≥2 objects interacting through
                    conservative forces. It is a scalar associated with configuration, and the
                    observer freely chooses where U = 0.
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3">
                  <div className="font-mono text-[11px] font-bold text-emerald-300">
                    3.3.A.4 – 3.3.A.5 · Calculus Link
                  </div>
                  <div className="mt-1.5 flex flex-col gap-1 text-emerald-200">
                    <MathFormula formulaKey="sim-potential33-int" />
                    <MathFormula formulaKey="sim-potential33-fx" />
                  </div>
                  <p className="mt-1 text-slate-300">
                    Conservative force equals the negative slope of U(x) and points toward
                    decreasing potential energy.
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3">
                  <div className="font-mono text-[11px] font-bold text-emerald-300">
                    3.3.A.6 · Stable &amp; Unstable Equilibria
                  </div>
                  <p className="mt-1 leading-relaxed text-slate-300">
                    Local minima of U(x) are stable equilibria (small displacement creates a
                    restoring force). Local maxima are unstable equilibria (small displacement
                    produces a force accelerating the object away).
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3">
                  <div className="font-mono text-[11px] font-bold text-emerald-300">
                    3.3.A.7 – 3.3.A.8 · Standard Systems &amp; Pairs
                  </div>
                  <div className="mt-1.5 flex flex-col gap-1 text-sky-200">
                    <MathFormula formulaKey="sim-potential33-spring" />
                    <MathFormula formulaKey="sim-potential33-grav" />
                    <MathFormula formulaKey="sim-potential33-near" />
                  </div>
                  <p className="mt-1 text-slate-300">
                    For &gt;2 objects, U_total is the scalar sum over every unique pair i &lt; j.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
