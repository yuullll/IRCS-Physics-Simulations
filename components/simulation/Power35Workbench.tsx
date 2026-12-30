'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpFromLine,
  BookOpen,
  Compass,
  Eye,
  Gauge,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  X,
  Zap,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  CalculusProfile35,
  DEFAULT_POWER35_PARAMS,
  Power35Mode,
  Power35Params,
  Power35Trial,
  evaluatePower35,
} from '@/lib/physics/power-3-5';
import { Power35Viewport } from './power35/Power35Viewport';
import { Power35AnalysisPanel } from './power35/Power35AnalysisPanel';

interface Power35WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
}

export const Power35Workbench: React.FC<Power35WorkbenchProps> = ({
  externalViewMode = '3d',
}) => {
  const [params, setParams] = useState<Power35Params>(DEFAULT_POWER35_PARAMS);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [trials, setTrials] = useState<Power35Trial[]>([]);

  useSceneSnapshotBridge(
    'power35',
    () => ({ params, isPlaying, trials }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
      if (typeof saved.isPlaying === 'boolean') setIsPlaying(saved.isPlaying);
      if (Array.isArray(saved.trials)) setTrials(() => saved.trials as typeof trials);
    }
  );
  const nextTrialIdRef = useRef<number>(1);
  const lastFrameTimeRef = useRef<number | null>(null);

  const evaluation = useMemo(() => evaluatePower35(params), [params]);

  // Smooth continuous physics playback loop across all 4 modes
  useEffect(() => {
    if (!isPlaying) {
      lastFrameTimeRef.current = null;
      return;
    }

    let rafId = 0;
    const step = (now: number) => {
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTimeRef.current) / 1000));
      lastFrameTimeRef.current = now;

      setParams(prev => {
        if (prev.mode === 'winch_hoist') {
          const maxT = Math.max(prev.winchTimeAS, prev.winchTimeBS) + 0.9;
          let nextT = prev.winchElapsedS + dt;
          if (nextT > maxT) nextT = 0;
          return { ...prev, winchElapsedS: nextT };
        }
        if (prev.mode === 'angled_tractor') {
          let nextT = prev.tractorTimeS + dt * 0.7;
          if (nextT > 6.0) nextT = 0;
          return { ...prev, tractorTimeS: nextT };
        }
        if (prev.mode === 'calculus_drive') {
          let nextT = prev.driveTimeProbeS + dt * 0.75;
          if (nextT > prev.driveTotalTimeS) nextT = 0;
          return { ...prev, driveTimeProbeS: nextT };
        }
        // hill_cruise continuous cruise along grade
        const nextPhase = (prev.hillDistancePhase + dt * (prev.hillSpeedMs / 28)) % 1;
        return { ...prev, hillDistancePhase: nextPhase };
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const handleModeSwitch = useCallback((mode: Power35Mode) => {
    setParams(prev => ({ ...prev, mode }));
  }, []);

  const handleReset = useCallback(() => {
    setParams(prev => ({
      ...DEFAULT_POWER35_PARAMS,
      mode: prev.mode,
      winchElapsedS: 0,
      tractorTimeS: 0,
      driveTimeProbeS: 0,
      hillDistancePhase: 0.15,
    }));
  }, []);

  const handleLogTrial = useCallback(() => {
    const id = nextTrialIdRef.current++;
    let xVal = 0;
    let yVal = 0;
    let label = '';

    if (params.mode === 'winch_hoist') {
      xVal = params.winchElapsedS;
      yVal = evaluation.winch.motorB.pInstW;
      label = `t=${xVal.toFixed(1)}s → ${yVal.toFixed(0)}W`;
    } else if (params.mode === 'angled_tractor') {
      xVal = params.tractorAngleDeg;
      yVal = evaluation.tractor.pInstW;
      label = `θ=${xVal.toFixed(0)}° → ${yVal.toFixed(0)}W`;
    } else if (params.mode === 'calculus_drive') {
      xVal = params.driveTimeProbeS;
      yVal = evaluation.drive.pInstNowW;
      label = `t=${xVal.toFixed(1)}s → ${yVal.toFixed(0)}W`;
    } else {
      xVal = params.hillSpeedMs;
      yVal = evaluation.hill.pEngineTotalKw;
      label = `v=${xVal.toFixed(0)}m/s → ${yVal.toFixed(1)}kW`;
    }

    setTrials(prev => [...prev.slice(-11), { id, mode: params.mode, label, xVal, yVal }]);
  }, [params, evaluation]);

  const handleApplyPreset = useCallback((preset: Partial<Power35Params>) => {
    setParams(prev => ({ ...prev, ...preset }));
    setIsPlaying(false);
  }, []);

  const modes: Array<{ id: Power35Mode; label: string; sub: string; icon: React.ElementType }> = [
    { id: 'winch_hoist', label: 'Winch Race', sub: 'P_avg = W / Δt', icon: ArrowUpFromLine },
    { id: 'angled_tractor', label: 'Angled Pull', sub: 'P = Fv cos θ', icon: SlidersHorizontal },
    { id: 'calculus_drive', label: 'dW/dt Drive', sub: 'P_inst = dW/dt', icon: Activity },
    { id: 'hill_cruise', label: 'Hill Cruise', sub: 'U_g + c_d v³', icon: Gauge },
  ];

  return (
    <div
      data-testid="power35-workbench"
      data-mode={params.mode}
      className="relative h-screen w-screen overflow-hidden bg-[var(--surface-canvas)] text-slate-100 select-none"
    >
      {/* Full-bleed 3D / 2D WebGL Viewport */}
      <div className="absolute inset-0 z-0">
        <Power35Viewport params={params} evaluation={evaluation} viewMode={externalViewMode} />
      </div>

      {/* Top-Center AP Topic 3.5 Header Badge (positioned clear of top-nav-right-pod) */}
      <div className="pointer-events-none fixed left-1/2 top-[68px] z-20 -translate-x-1/2">
        <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-[var(--surface-elevated)]/95 px-3.5 py-1.5 shadow-xl">
          <span className="flex items-center gap-1.5 rounded-md border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
            <Zap className="h-3 w-3" />
            3.5 Power
          </span>
          <div className="hidden text-xs text-slate-200 md:block">
            <MathFormula formulaKey="sim-power35-header" />
          </div>
          <button
            type="button"
            onClick={() => setShowCedModal(true)}
            className="flex items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-sky-200 transition-colors hover:bg-sky-500/25"
          >
            <BookOpen className="h-3 w-3" />
            <span>CED 3.5</span>
          </button>
        </div>
      </div>

      {/* Left Floating Controls Dock */}
      <aside
        aria-label="Topic 3.5 Power Simulation Controls"
        className="pointer-events-auto fixed left-4 top-[72px] z-20 flex max-h-[calc(100vh-106px)] w-[304px] flex-col overflow-hidden rounded-2xl border border-emerald-500/25 bg-[var(--surface-elevated)]/95 shadow-2xl"
      >
        {/* 2x2 Mode Selector */}
        <div className="grid grid-cols-2 gap-1.5 border-b border-emerald-500/20 bg-[var(--surface-elevated)] p-2">
          {modes.map(m => {
            const Icon = m.icon;
            const active = params.mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleModeSwitch(m.id)}
                className={`flex flex-col items-start rounded-xl border px-2.5 py-1.5 text-left transition-colors ${
                  active
                    ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-100'
                    : 'border-emerald-500/15 bg-[var(--surface-elevated)] text-slate-400 hover:border-emerald-400/35 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold">
                  <Icon className="h-3.5 w-3.5 text-emerald-400" />
                  <span>{m.label}</span>
                </div>
                <span className="mt-0.5 font-mono text-[9.5px] opacity-80">{m.sub}</span>
              </button>
            );
          })}
        </div>

        {/* Playback & Trial Bar */}
        <div className="flex items-center gap-1.5 border-b border-emerald-500/15 px-2.5 py-2">
          <button
            type="button"
            onClick={() => setIsPlaying(p => !p)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-semibold transition-colors ${
              isPlaying
                ? 'border-amber-400/50 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                : 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
            }`}
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1 rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] px-2.5 py-1.5 text-xs font-semibold text-slate-300 transition-colors hover:border-emerald-400/45 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleLogTrial}
            className="flex items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2.5 py-1.5 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/25"
            title="Plot current state on 1.A chart"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Plot</span>
          </button>
        </div>

        {/* Mode-Specific Controls & Telemetry */}
        <div className="custom-scrollbar flex-1 space-y-3 overflow-y-auto p-3">
          {/* ─── MODE 1: DUAL WINCH HOIST RACE ───────────────────────── */}
          {params.mode === 'winch_hoist' && (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setParams(p => ({ ...p, winchKinematics: 'constant_speed' }))}
                  className={`rounded-lg border px-2 py-1.5 text-[10.5px] font-semibold transition-colors ${
                    params.winchKinematics === 'constant_speed'
                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                      : 'border-emerald-500/20 bg-[var(--surface-elevated)] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Constant Speed
                </button>
                <button
                  type="button"
                  onClick={() => setParams(p => ({ ...p, winchKinematics: 'constant_accel' }))}
                  className={`rounded-lg border px-2 py-1.5 text-[10.5px] font-semibold transition-colors ${
                    params.winchKinematics === 'constant_accel'
                      ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                      : 'border-emerald-500/20 bg-[var(--surface-elevated)] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Constant Accel
                </button>
              </div>

              <div className="space-y-2.5">
                <label className="block">
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-slate-300">Lift Height h</span>
                    <span className="font-mono font-bold text-amber-300">
                      {params.winchHeightM.toFixed(1)} m
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={16}
                    step={0.5}
                    value={params.winchHeightM}
                    onChange={e =>
                      setParams(prev => ({ ...prev, winchHeightM: parseFloat(e.target.value) }))
                    }
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block">
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-slate-300">Motor A Time Δt_A</span>
                    <span className="font-mono font-bold text-emerald-300">
                      {params.winchTimeAS.toFixed(1)} s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={14}
                    step={0.5}
                    value={params.winchTimeAS}
                    onChange={e =>
                      setParams(prev => ({ ...prev, winchTimeAS: parseFloat(e.target.value) }))
                    }
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block">
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-slate-300">Motor B Time Δt_B</span>
                    <span className="font-mono font-bold text-sky-300">
                      {params.winchTimeBS.toFixed(1)} s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1.5}
                    max={12}
                    step={0.5}
                    value={params.winchTimeBS}
                    onChange={e =>
                      setParams(prev => ({ ...prev, winchTimeBS: parseFloat(e.target.value) }))
                    }
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block">
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-slate-300">Payload Mass (A &amp; B)</span>
                    <span className="font-mono font-bold text-slate-200">
                      {params.winchMassAKg.toFixed(0)} kg
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={60}
                    step={5}
                    value={params.winchMassAKg}
                    onChange={e => {
                      const m = parseFloat(e.target.value);
                      setParams(prev => ({ ...prev, winchMassAKg: m, winchMassBKg: m }));
                    }}
                    className="w-full accent-emerald-400"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
                <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2">
                  <div className="text-[9px] text-slate-400">Work W_A / W_B</div>
                  <div className="font-bold text-emerald-300">
                    {(evaluation.winch.motorA.workTotalJ / 1000).toFixed(2)} /{' '}
                    {(evaluation.winch.motorB.workTotalJ / 1000).toFixed(2)} kJ
                  </div>
                </div>
                <div className="rounded-lg border border-amber-500/25 bg-[var(--surface-elevated)] p-2">
                  <div className="text-[9px] text-slate-400">Power Ratio B / A</div>
                  <div className="font-bold text-amber-300">
                    {evaluation.winch.powerRatioBOverA.toFixed(2)}×
                  </div>
                </div>
                <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2">
                  <div className="text-[9px] text-slate-400">Motor A P_avg</div>
                  <div className="font-bold text-emerald-200">
                    {evaluation.winch.motorA.pAvgW.toFixed(0)} W
                  </div>
                </div>
                <div className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2">
                  <div className="text-[9px] text-slate-400">Motor B P_avg</div>
                  <div className="font-bold text-sky-300">
                    {evaluation.winch.motorB.pAvgW.toFixed(0)} W
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ─── MODE 2: ANGLED TRACTOR PULL ─────────────────────────── */}
          {params.mode === 'angled_tractor' && (
            <>
              <div className="grid grid-cols-4 gap-1">
                {[0, 60, 90, 140].map(deg => (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => setParams(p => ({ ...p, tractorAngleDeg: deg }))}
                    className={`rounded-lg border py-1 font-mono text-[10.5px] font-bold transition-colors ${
                      Math.abs(params.tractorAngleDeg - deg) < 1
                        ? deg === 90
                          ? 'border-slate-400/70 bg-slate-500/25 text-white'
                          : deg > 90
                            ? 'border-rose-400/70 bg-rose-500/25 text-rose-200'
                            : 'border-emerald-400/70 bg-emerald-500/25 text-emerald-200'
                        : 'border-emerald-500/20 bg-[var(--surface-elevated)] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {deg}°
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                <label className="block">
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-slate-300">Force Angle θ</span>
                    <span className="font-mono font-bold text-amber-300">
                      {params.tractorAngleDeg.toFixed(0)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={180}
                    step={5}
                    value={params.tractorAngleDeg}
                    onChange={e =>
                      setParams(prev => ({ ...prev, tractorAngleDeg: parseFloat(e.target.value) }))
                    }
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block">
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-slate-300">Applied Force F</span>
                    <span className="font-mono font-bold text-emerald-300">
                      {params.tractorForceN.toFixed(0)} N
                    </span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={250}
                    step={10}
                    value={params.tractorForceN}
                    onChange={e =>
                      setParams(prev => ({ ...prev, tractorForceN: parseFloat(e.target.value) }))
                    }
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block">
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-slate-300">Rover Velocity v</span>
                    <span className="font-mono font-bold text-sky-300">
                      {params.tractorSpeedMs.toFixed(1)} m/s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={12}
                    step={0.5}
                    value={params.tractorSpeedMs}
                    onChange={e =>
                      setParams(prev => ({ ...prev, tractorSpeedMs: parseFloat(e.target.value) }))
                    }
                    className="w-full accent-sky-400"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
                <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2">
                  <div className="text-[9px] text-slate-400">Parallel F_∥ = F cosθ</div>
                  <div
                    className={`font-bold ${
                      evaluation.tractor.regime === 'negative'
                        ? 'text-rose-300'
                        : evaluation.tractor.regime === 'zero'
                          ? 'text-slate-300'
                          : 'text-emerald-300'
                    }`}
                  >
                    {evaluation.tractor.fParallelN.toFixed(1)} N
                  </div>
                </div>
                <div className="rounded-lg border border-slate-600/35 bg-[var(--surface-elevated)] p-2">
                  <div className="text-[9px] text-slate-400">Perp F_⊥ (0 W)</div>
                  <div className="font-bold text-slate-300">
                    {evaluation.tractor.fPerpN.toFixed(1)} N
                  </div>
                </div>
                <div className="rounded-lg border border-amber-500/25 bg-[var(--surface-elevated)] p-2">
                  <div className="text-[9px] text-slate-400">Instant. Power P</div>
                  <div
                    className={`font-bold ${
                      evaluation.tractor.regime === 'negative'
                        ? 'text-rose-300'
                        : evaluation.tractor.regime === 'zero'
                          ? 'text-slate-300'
                          : 'text-amber-300'
                    }`}
                  >
                    {evaluation.tractor.pInstW.toFixed(1)} W
                  </div>
                </div>
                <div className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2">
                  <div className="text-[9px] text-slate-400">Energy Transfer</div>
                  <div className="font-bold text-sky-200">
                    {evaluation.tractor.regime === 'positive'
                      ? 'Into System'
                      : evaluation.tractor.regime === 'negative'
                        ? 'Out of System'
                        : 'Zero (F ⊥ v)'}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ─── MODE 3: CALCULUS MAGLEV DRIVE ───────────────────────── */}
          {params.mode === 'calculus_drive' && (
            <>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'const_force', label: 'Const F' },
                    { id: 'const_power', label: 'Const P' },
                    { id: 'sine_pulse', label: 'Pulse F(t)' },
                  ] as Array<{ id: CalculusProfile35; label: string }>
                ).map(prof => (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() => setParams(p => ({ ...p, driveProfile: prof.id }))}
                    className={`rounded-lg border py-1.5 text-[10px] font-semibold transition-colors ${
                      params.driveProfile === prof.id
                        ? 'border-emerald-400/65 bg-emerald-500/20 text-emerald-200'
                        : 'border-emerald-500/20 bg-[var(--surface-elevated)] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {prof.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                <label className="block">
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-slate-300">Time Probe t</span>
                    <span className="font-mono font-bold text-sky-300">
                      {params.driveTimeProbeS.toFixed(2)} / {params.driveTotalTimeS.toFixed(1)} s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={params.driveTotalTimeS}
                    step={0.1}
                    value={params.driveTimeProbeS}
                    onChange={e => {
                      setIsPlaying(false);
                      setParams(prev => ({
                        ...prev,
                        driveTimeProbeS: parseFloat(e.target.value),
                      }));
                    }}
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block">
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-slate-300">
                      {params.driveProfile === 'const_power' ? 'Engine Power P_0' : 'Peak Thrust F_0'}
                    </span>
                    <span className="font-mono font-bold text-amber-300">
                      {params.driveProfile === 'const_power'
                        ? `${(params.driveForceOrPower * 5).toFixed(0)} W`
                        : `${params.driveForceOrPower.toFixed(0)} N`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={60}
                    step={2}
                    value={params.driveForceOrPower}
                    onChange={e =>
                      setParams(prev => ({
                        ...prev,
                        driveForceOrPower: parseFloat(e.target.value),
                      }))
                    }
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block">
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-slate-300">Sled Mass m</span>
                    <span className="font-mono font-bold text-emerald-300">
                      {params.driveMassKg.toFixed(1)} kg
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={12}
                    step={0.5}
                    value={params.driveMassKg}
                    onChange={e =>
                      setParams(prev => ({ ...prev, driveMassKg: parseFloat(e.target.value) }))
                    }
                    className="w-full accent-emerald-400"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
                <div className="rounded-lg border border-amber-500/25 bg-[var(--surface-elevated)] p-2">
                  <div className="text-[9px] text-slate-400">P_inst = dW/dt</div>
                  <div className="font-bold text-amber-300">
                    {evaluation.drive.pInstNowW.toFixed(1)} W
                  </div>
                </div>
                <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2">
                  <div className="text-[9px] text-slate-400">Interval P_avg</div>
                  <div className="font-bold text-emerald-300">
                    {evaluation.drive.pAvgTotalW.toFixed(1)} W
                  </div>
                </div>
                <div className="rounded-lg border border-sky-500/20 bg-[var(--surface-elevated)] p-2">
                  <div className="text-[9px] text-slate-400">Work W(t) = ∫P dt</div>
                  <div className="font-bold text-sky-300">
                    {evaluation.drive.workNowJ.toFixed(0)} J
                  </div>
                </div>
                <div className="rounded-lg border border-orange-500/25 bg-[var(--surface-elevated)] p-2">
                  <div className="text-[9px] text-slate-400">Ratio P_i / P_avg</div>
                  <div className="font-bold text-orange-300">
                    {evaluation.drive.ratioInstToAvg.toFixed(2)}×
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ─── MODE 4: HIGHWAY HILL CRUISE ─────────────────────────── */}
          {params.mode === 'hill_cruise' && (
            <>
              <div className="space-y-2.5">
                <label className="block">
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-slate-300">Cruise Speed v</span>
                    <span className="font-mono font-bold text-sky-300">
                      {params.hillSpeedMs.toFixed(0)} m/s ({(params.hillSpeedMs * 3.6).toFixed(0)} km/h)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={36}
                    step={1}
                    value={params.hillSpeedMs}
                    onChange={e =>
                      setParams(prev => ({ ...prev, hillSpeedMs: parseFloat(e.target.value) }))
                    }
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block">
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-slate-300">Highway Grade α</span>
                    <span className="font-mono font-bold text-amber-300">
                      {params.hillGradeDeg.toFixed(0)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={18}
                    step={1}
                    value={params.hillGradeDeg}
                    onChange={e =>
                      setParams(prev => ({ ...prev, hillGradeDeg: parseFloat(e.target.value) }))
                    }
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block">
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-slate-300">Aero Drag c_d (c_d v³)</span>
                    <span className="font-mono font-bold text-orange-300">
                      {params.hillDragCoeff.toFixed(2)} kg/m
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.9}
                    step={0.03}
                    value={params.hillDragCoeff}
                    onChange={e =>
                      setParams(prev => ({ ...prev, hillDragCoeff: parseFloat(e.target.value) }))
                    }
                    className="w-full accent-orange-400"
                  />
                </label>

                <label className="block">
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-slate-300">Vehicle Mass m</span>
                    <span className="font-mono font-bold text-emerald-300">
                      {params.hillMassKg.toFixed(0)} kg
                    </span>
                  </div>
                  <input
                    type="range"
                    min={600}
                    max={2400}
                    step={100}
                    value={params.hillMassKg}
                    onChange={e =>
                      setParams(prev => ({ ...prev, hillMassKg: parseFloat(e.target.value) }))
                    }
                    className="w-full accent-emerald-400"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
                <div className="rounded-lg border border-amber-500/25 bg-[var(--surface-elevated)] p-2">
                  <div className="text-[9px] text-slate-400">Engine Output</div>
                  <div className="font-bold text-amber-300">
                    {evaluation.hill.pEngineTotalKw.toFixed(1)} kW
                  </div>
                </div>
                <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2">
                  <div className="text-[9px] text-slate-400">Gravity Climb P_g</div>
                  <div className="font-bold text-emerald-300">
                    {(evaluation.hill.pGravW / 1000).toFixed(1)} kW
                  </div>
                </div>
                <div className="rounded-lg border border-orange-500/25 bg-[var(--surface-elevated)] p-2">
                  <div className="text-[9px] text-slate-400">Air Drag c_d v³</div>
                  <div className="font-bold text-orange-300">
                    {(evaluation.hill.pDragW / 1000).toFixed(1)} kW
                  </div>
                </div>
                <div className="rounded-lg border border-sky-500/20 bg-[var(--surface-elevated)] p-2">
                  <div className="text-[9px] text-slate-400">At 2× Speed (2v)</div>
                  <div className="font-bold text-sky-300">
                    {evaluation.hill.pEngineDoubleSpeedKw.toFixed(1)} kW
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
                  { key: 'showPowerPillars', label: 'Power Pillars' },
                  { key: 'showForceVectors', label: 'Force Vectors' },
                  { key: 'showVelocityVector', label: 'Velocity Vector' },
                  { key: 'showReferenceGuide', label: 'Ref Guide' },
                ] as const
              ).map(item => {
                const active = params[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setParams(prev => ({ ...prev, [item.key]: !prev[item.key] }))}
                    className={`rounded-lg border px-2 py-1 font-semibold transition-colors ${
                      active
                        ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                        : 'border-slate-700/60 bg-[var(--surface-elevated)] text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </aside>

      {/* Right Floating AP Analysis Panel */}
      <div className="pointer-events-none fixed right-4 top-[72px] z-20">
        <Power35AnalysisPanel
          params={params}
          evaluation={evaluation}
          trials={trials}
          onClearTrials={() => setTrials([])}
          onApplyPreset={handleApplyPreset}
        />
      </div>

      {/* Bottom Key Physics Insight Bar */}
      <div className="pointer-events-none fixed bottom-3 left-1/2 z-20 w-[min(780px,calc(100vw-690px))] -translate-x-1/2">
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-[var(--surface-elevated)]/95 px-3.5 py-2 text-[11.5px] leading-snug text-slate-200 shadow-xl">
          <Compass className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{evaluation.keyInsight}</span>
        </div>
      </div>

      {/* CED 3.5 Course Alignment Modal */}
      {showCedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="AP Physics C Topic 3.5 Power Course Requirements"
        >
          <div className="custom-scrollbar max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-emerald-500/35 bg-[var(--surface-elevated)] p-5 text-slate-100 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-emerald-500/20 pb-3">
              <div>
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  AP Physics C: Mechanics · Unit 3
                </div>
                <h2 className="text-lg font-bold text-white">
                  Topic 3.5 — Power (CED Alignment)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                className="rounded-lg border border-emerald-500/30 bg-[var(--surface-elevated)] p-1.5 text-slate-300 hover:text-white"
                aria-label="Close CED 3.5 modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs leading-relaxed">
              <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3">
                <div className="font-bold text-emerald-300">
                  LO 3.5.A — Describe the transfer of energy into, out of, or within a system in
                  terms of power
                </div>
                <ul className="mt-2 space-y-1.5 text-slate-300">
                  <li>
                    <strong className="text-emerald-200">3.5.A.1:</strong> Power is the rate at
                    which energy changes with respect to time, either by transfer into or out of a
                    system or by conversion from one type to another within a system.
                  </li>
                  <li>
                    <strong className="text-emerald-200">3.5.A.2:</strong> Average power is the
                    amount of energy transferred or converted divided by the time interval:{' '}
                    <MathFormula formulaKey="sim-power35-avg" />.
                  </li>
                  <li>
                    <strong className="text-emerald-200">3.5.A.3:</strong> Because work is the
                    change in energy due to a force, average power is total work divided by time:{' '}
                    <MathFormula formulaKey="sim-power35-work" />.
                  </li>
                  <li>
                    <strong className="text-emerald-200">3.5.A.4:</strong> Instantaneous power
                    delivered to an object by a force is the time derivative of work:{' '}
                    <MathFormula formulaKey="sim-power35-inst" />.
                  </li>
                  <li>
                    <strong className="text-emerald-200">3.5.A.5:</strong> Instantaneous power
                    delivered by the component of a constant force parallel to velocity obeys:{' '}
                    <MathFormula formulaKey="sim-power35-fv" />.
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-amber-500/25 bg-amber-950/20 p-3">
                <div className="flex items-center gap-1.5 font-bold text-amber-300">
                  <Layers className="h-3.5 w-3.5" />
                  AP Suggested Skills (1.A, 2.B, 2.C, 3.B)
                </div>
                <p className="mt-1 text-slate-300">
                  Use the 4 right-hand tabs to construct charts and tables (1.A), calculate power
                  and energy transfer with explicit SI units (2.B), compare two scenarios or
                  instants (2.C), and justify scientific claims with live 3D experimental evidence
                  (3.B).
                </p>
              </div>
            </div>

            <div className="mt-4 flex justify-end border-t border-emerald-500/15 pt-3">
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                className="rounded-lg border border-emerald-400/50 bg-emerald-500/20 px-3.5 py-1.5 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/30"
              >
                Return to 3.5 Lab
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
