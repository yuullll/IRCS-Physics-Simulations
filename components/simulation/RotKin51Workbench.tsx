'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  Compass,
  Disc,
  Eye,
  Orbit,
  Pause,
  Play,
  PlusCircle,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_ROTKIN_51_PARAMS,
  INITIAL_TRIALS_51,
  TOTAL_WINDOW_51_S,
  evaluateRotKin51,
  type CalculusProfile51,
  type RotKin51Mode,
  type RotKin51Params,
  type RotKin51TrialPoint,
} from '@/lib/physics/rotational-kinematics-5-1';
import { RotKin51Viewport } from './rotkin51/RotKin51Viewport';
import { RotKin51AnalysisPanel } from './rotkin51/RotKin51AnalysisPanel';

export interface RotKin51WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

export function RotKin51Workbench({
  externalViewMode = '3d',
}: RotKin51WorkbenchProps) {
  const [params, setParams] = useState<RotKin51Params>(DEFAULT_ROTKIN_51_PARAMS);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [trials, setTrials] = useState<RotKin51TrialPoint[]>(INITIAL_TRIALS_51);

  useSceneSnapshotBridge(
    'rotkin51',
    () => ({ params, isPlaying, trials }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
      if (typeof saved.isPlaying === 'boolean') setIsPlaying(saved.isPlaying);
      if (Array.isArray(saved.trials)) setTrials(() => saved.trials as typeof trials);
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);

  const evaluation = useMemo(() => evaluateRotKin51(params), [params]);

  // Smooth RAF playback loop across [0, TOTAL_WINDOW_51_S]
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isPlaying) {
      lastTsRef.current = null;
      return;
    }
    const tick = (ts: number) => {
      if (lastTsRef.current === null) {
        lastTsRef.current = ts;
      }
      const dt = Math.min((ts - lastTsRef.current) / 1000, 0.05);
      lastTsRef.current = ts;
      setParams((prev) => {
        const nextT = prev.simTimeS + dt;
        return {
          ...prev,
          simTimeS: nextT > TOTAL_WINDOW_51_S ? nextT - TOTAL_WINDOW_51_S : nextT,
        };
      });
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying]);

  const updateParam = useCallback(
    <K extends keyof RotKin51Params>(key: K, value: RotKin51Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<RotKin51Params>) => {
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    setParams((prev) => ({ ...prev, simTimeS: 0 }));
  }, []);

  const handlePlotTrial = useCallback(() => {
    const k = evaluation.kin;
    setTrials((prev) => [
      ...prev.slice(-11),
      {
        id: `pt-${Date.now()}`,
        mode: params.mode,
        label: `t=${k.timeS.toFixed(1)}s`,
        timeS: k.timeS,
        thetaRad: k.thetaSignedRad,
        omegaRadS: k.omegaSignedRadS,
        alphaRadS2: k.alphaSignedRadS2,
      },
    ]);
  }, [evaluation.kin, params.mode]);

  const modeButtons: Array<{ id: RotKin51Mode; label: string; icon: React.ReactNode }> = [
    { id: 'rigid_wheel', label: 'Rigid Wheel', icon: <Disc className="w-3.5 h-3.5" /> },
    { id: 'constant_alpha', label: 'Const. α & 1D', icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
    { id: 'calculus_kinematics', label: 'Calculus d/dt', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'earth_sun_model', label: 'Earth–Sun', icon: <Orbit className="w-3.5 h-3.5" /> },
  ];

  const k = evaluation.kin;
  const o = evaluation.orbital;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)] select-none">
      {/* Full-Bleed Three.js Viewport */}
      <div className="absolute inset-0 z-0">
        <RotKin51Viewport
          params={params}
          evaluation={evaluation}
          viewMode={externalViewMode}
        />
      </div>

      {/* Top-Center Topic 5.1 Formula & CED Badge */}
      <div
        data-testid="rotkin51-header-badge"
        className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl border border-emerald-500/30 bg-[var(--surface-elevated)]/92 shadow-lg"
      >
        <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
          Topic 5.1
        </span>
        <span className="h-3.5 w-px bg-emerald-500/30" />
        <MathFormula formulaKey="sim-rotkin51-header" className="text-emerald-100 text-xs" />
        <button
          type="button"
          data-testid="rotkin51-ced-btn"
          onClick={() => setShowCedModal(true)}
          className="ml-1 flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-[10px] font-semibold text-emerald-200 hover:bg-emerald-500/25 transition-colors cursor-pointer"
        >
          <BookOpen className="w-3 h-3" />
          CED 5.1
        </button>
      </div>

      {/* Left Floating Controls Dock */}
      <aside
        data-testid="rotkin51-controls-dock"
        className="fixed left-3 top-[68px] z-20 w-[300px] max-h-[calc(100vh-146px)] flex flex-col rounded-2xl border border-emerald-500/25 bg-[var(--surface-elevated)]/92 shadow-2xl overflow-hidden text-slate-100"
      >
        <div className="px-3 pt-2.5 pb-2 border-b border-emerald-500/20 bg-[var(--surface-elevated)]/90">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
              Rotational Kinematics Lab
            </span>
            <span className="text-[10px] font-mono text-emerald-200/80">Unit 5</span>
          </div>

          {/* 2×2 Mode Selector */}
          <div className="grid grid-cols-2 gap-1.5">
            {modeButtons.map((mb) => {
              const active = params.mode === mb.id;
              return (
                <button
                  key={mb.id}
                  type="button"
                  data-testid={`rotkin51-mode-${mb.id}`}
                  onClick={() => updateParam('mode', mb.id)}
                  className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                      : 'bg-[var(--surface-elevated)] border-emerald-500/15 text-slate-400 hover:text-slate-200 hover:border-emerald-500/35'
                  }`}
                >
                  {mb.icon}
                  <span className="truncate">{mb.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Controls Body */}
        <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5">
          {/* CW / CCW Positive Sign Convention Toggle (EK 5.1.A.1.ii & Boundary Statement) */}
          <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold text-emerald-300 flex items-center gap-1">
                <Compass className="w-3 h-3" />
                Positive Sign Convention (5.1.A.1.ii)
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="rotkin51-sign-ccw"
                onClick={() => updateParam('signConvention', 'ccw_pos')}
                className={`flex items-center justify-center gap-1 py-1 rounded-lg border text-[10px] font-semibold transition-colors cursor-pointer ${
                  params.signConvention === 'ccw_pos'
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                    : 'bg-[var(--surface-elevated)] border-emerald-500/15 text-slate-400 hover:text-slate-200'
                }`}
              >
                <RotateCcw className="w-3 h-3" />
                CCW = +
              </button>
              <button
                type="button"
                data-testid="rotkin51-sign-cw"
                onClick={() => updateParam('signConvention', 'cw_pos')}
                className={`flex items-center justify-center gap-1 py-1 rounded-lg border text-[10px] font-semibold transition-colors cursor-pointer ${
                  params.signConvention === 'cw_pos'
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                    : 'bg-[var(--surface-elevated)] border-emerald-500/15 text-slate-400 hover:text-slate-200'
                }`}
              >
                <RotateCw className="w-3 h-3" />
                CW = +
              </button>
            </div>
          </div>

          {/* Playback & Time Scrubber */}
          <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2 space-y-1.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="rotkin51-play-toggle"
                onClick={() => setIsPlaying((p) => !p)}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[11px] font-semibold hover:bg-emerald-500/30 transition-colors cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                data-testid="rotkin51-reset-btn"
                onClick={handleReset}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/25 text-slate-300 text-[11px] font-semibold hover:text-white cursor-pointer"
                title="Reset t = 0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                data-testid="rotkin51-plot-btn"
                onClick={handlePlotTrial}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500/15 border border-sky-400/40 text-sky-200 text-[11px] font-semibold hover:bg-sky-500/25 cursor-pointer"
                title="Plot current point on 1.C graphs"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Plot
              </button>
            </div>

            <div>
              <div className="flex justify-between text-[10px] mb-0.5">
                <span className="text-slate-300">Elapsed Time t</span>
                <span className="font-mono tabular-nums text-emerald-300">
                  {params.simTimeS.toFixed(2)} s / {TOTAL_WINDOW_51_S.toFixed(1)} s
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={TOTAL_WINDOW_51_S}
                step={0.02}
                value={params.simTimeS}
                onChange={(e) => {
                  setIsPlaying(false);
                  updateParam('simTimeS', parseFloat(e.target.value));
                }}
                className="w-full accent-emerald-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              />
            </div>
          </div>

          {/* 2×2 Live Tabular Telemetry Tiles */}
          <div className="grid grid-cols-2 gap-1.5 font-mono tabular-nums">
            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] px-2 py-1.5">
              <div className="text-[9px] text-slate-400 font-sans">Angular Disp. Δθ</div>
              <div className="text-[12px] font-semibold text-emerald-300">
                {k.deltaThetaSignedRad >= 0 ? '+' : ''}
                {k.deltaThetaSignedRad.toFixed(2)} rad
              </div>
              <div className="text-[9px] text-emerald-200/80">
                Dir: {k.dispDir} · {k.revolutions.toFixed(2)} rev
              </div>
            </div>

            <div className="rounded-xl border border-sky-500/20 bg-[var(--surface-elevated)] px-2 py-1.5">
              <div className="text-[9px] text-slate-400 font-sans">Angular Vel. ω</div>
              <div className="text-[12px] font-semibold text-sky-300">
                {k.omegaSignedRadS >= 0 ? '+' : ''}
                {k.omegaSignedRadS.toFixed(2)} rad/s
              </div>
              <div className="text-[9px] text-sky-200/80">
                Dir: {k.velDir}
              </div>
            </div>

            <div className="rounded-xl border border-amber-500/20 bg-[var(--surface-elevated)] px-2 py-1.5">
              <div className="text-[9px] text-slate-400 font-sans">Angular Acc. α</div>
              <div className="text-[12px] font-semibold text-amber-300">
                {k.alphaSignedRadS2 >= 0 ? '+' : ''}
                {k.alphaSignedRadS2.toFixed(2)} rad/s²
              </div>
              <div className="text-[9px] text-amber-200/80">
                Dir: {k.accDir}
              </div>
            </div>

            {params.mode === 'earth_sun_model' ? (
              <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] px-2 py-1.5">
                <div className="text-[9px] text-slate-400 font-sans">Model Check</div>
                <div
                  className={`text-[11px] font-semibold font-sans leading-tight ${
                    o.objectModelValid ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {o.objectModelValid ? 'Object Model' : 'Rigid System'}
                </div>
                <div className="text-[9px] text-slate-300">
                  Δφ ≤ {o.directionDeviationDeg.toFixed(1)}°
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] px-2 py-1.5">
                <div className="text-[9px] text-slate-400 font-sans">Linear v_A / v_B</div>
                <div className="text-[11px] font-semibold text-emerald-200">
                  {k.points[0].speedMs.toFixed(1)} / {k.points[1].speedMs.toFixed(1)} m/s
                </div>
                <div className="text-[9px] text-slate-400">
                  {k.isSpeedingUp ? 'Speeding up' : 'Slowing down'}
                </div>
              </div>
            )}
          </div>

          {/* MODE-SPECIFIC PARAMETERS */}
          {(params.mode === 'rigid_wheel' || params.mode === 'constant_alpha') && (
            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                  Constant-α Presets
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {[
                  {
                    label: 'Spin-Up',
                    preset: { theta0Rad: 0, omega0RadS: 1.0, alphaRadS2: 1.2, simTimeS: 2.0 },
                  },
                  {
                    label: 'Reverse Turn',
                    preset: { theta0Rad: 0, omega0RadS: 3.6, alphaRadS2: -1.5, simTimeS: 2.4 },
                  },
                  {
                    label: 'Brake to Stop',
                    preset: { theta0Rad: 0, omega0RadS: 4.0, alphaRadS2: -1.0, simTimeS: 3.2 },
                  },
                  {
                    label: 'Steady Spin',
                    preset: { theta0Rad: 0, omega0RadS: 2.4, alphaRadS2: 0.0, simTimeS: 2.0 },
                  },
                ].map((pr) => (
                  <button
                    key={pr.label}
                    type="button"
                    onClick={() => handleApplyPreset(pr.preset)}
                    className="px-2 py-1 rounded-md border border-emerald-500/20 bg-[var(--surface-elevated)] text-[10px] text-slate-300 hover:border-emerald-400/50 hover:text-emerald-200 cursor-pointer"
                  >
                    {pr.label}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5 pt-1">
                <div>
                  <div className="flex justify-between text-[10px]">
                    <span className="text-slate-300">Initial Angle θ₀</span>
                    <span className="font-mono text-emerald-300">{params.theta0Rad.toFixed(2)} rad</span>
                  </div>
                  <input
                    type="range"
                    min={-3.14}
                    max={3.14}
                    step={0.1}
                    value={params.theta0Rad}
                    onChange={(e) => updateParam('theta0Rad', parseFloat(e.target.value))}
                    className="w-full accent-emerald-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[10px]">
                    <span className="text-slate-300">Initial Angular Vel. ω₀</span>
                    <span className="font-mono text-sky-300">{params.omega0RadS.toFixed(2)} rad/s</span>
                  </div>
                  <input
                    type="range"
                    min={-5.0}
                    max={5.0}
                    step={0.1}
                    value={params.omega0RadS}
                    onChange={(e) => updateParam('omega0RadS', parseFloat(e.target.value))}
                    className="w-full accent-sky-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[10px]">
                    <span className="text-slate-300">Angular Accel. α</span>
                    <span className="font-mono text-amber-300">{params.alphaRadS2.toFixed(2)} rad/s²</span>
                  </div>
                  <input
                    type="range"
                    min={-3.0}
                    max={3.0}
                    step={0.1}
                    value={params.alphaRadS2}
                    onChange={(e) => updateParam('alphaRadS2', parseFloat(e.target.value))}
                    className="w-full accent-amber-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                  />
                </div>

                {params.mode === 'rigid_wheel' && (
                  <div>
                    <div className="flex justify-between text-[10px]">
                      <span className="text-slate-300">Mid Probe Radius r_B</span>
                      <span className="font-mono text-sky-300">{params.radiusBM.toFixed(2)} m</span>
                    </div>
                    <input
                      type="range"
                      min={0.35}
                      max={1.25}
                      step={0.05}
                      value={params.radiusBM}
                      onChange={(e) => updateParam('radiusBM', parseFloat(e.target.value))}
                      className="w-full accent-sky-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {params.mode === 'calculus_kinematics' && (
            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                Non-Constant α(t) Profile (EK 5.1.A.2–3)
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'cubic_poly', label: 'Cubic θ(t)' },
                    { id: 'harmonic_osc', label: 'Harmonic' },
                    { id: 'exp_ramp', label: 'Exp Motor' },
                  ] as Array<{ id: CalculusProfile51; label: string }>
                ).map((prof) => (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() => updateParam('calcProfile', prof.id)}
                    className={`py-1 px-1.5 rounded-md border text-[10px] font-semibold cursor-pointer ${
                      params.calcProfile === prof.id
                        ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                        : 'border-emerald-500/15 bg-[var(--surface-elevated)] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {prof.label}
                  </button>
                ))}
              </div>
              <div>
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-300">Amplitude Scale A</span>
                  <span className="font-mono text-emerald-300">{params.calcAmp.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={2.0}
                  step={0.1}
                  value={params.calcAmp}
                  onChange={(e) => updateParam('calcAmp', parseFloat(e.target.value))}
                  className="w-full accent-emerald-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-300">Rate Parameter k</span>
                  <span className="font-mono text-sky-300">{params.calcRate.toFixed(2)} s⁻¹</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.4}
                  step={0.1}
                  value={params.calcRate}
                  onChange={(e) => updateParam('calcRate', parseFloat(e.target.value))}
                  className="w-full accent-sky-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
              </div>
            </div>
          )}

          {params.mode === 'earth_sun_model' && (
            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                Object Model vs. Rigid System (5.1.A.1.iii)
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() =>
                    handleApplyPreset({
                      orbitRadiusRatio: 20,
                      orbitOmegaRadS: 0.8,
                      spinOmegaRadS: 2.5,
                    })
                  }
                  className="px-2 py-1 rounded-md border border-emerald-500/25 bg-[var(--surface-elevated)] text-[10px] text-emerald-200 hover:border-emerald-400 cursor-pointer"
                >
                  Earth–Sun (Object)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleApplyPreset({
                      orbitRadiusRatio: 3.5,
                      orbitOmegaRadS: 0.8,
                      spinOmegaRadS: 4.5,
                    })
                  }
                  className="px-2 py-1 rounded-md border border-amber-500/25 bg-[var(--surface-elevated)] text-[10px] text-amber-200 hover:border-amber-400 cursor-pointer"
                >
                  Close Rotor (Rigid)
                </button>
              </div>
              <div>
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-300">Orbit-to-Body Ratio R/r</span>
                  <span className="font-mono text-emerald-300">{params.orbitRadiusRatio.toFixed(1)}×</span>
                </div>
                <input
                  type="range"
                  min={2.0}
                  max={25.0}
                  step={0.5}
                  value={params.orbitRadiusRatio}
                  onChange={(e) => updateParam('orbitRadiusRatio', parseFloat(e.target.value))}
                  className="w-full accent-emerald-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-300">Orbital Spin ω_orbit</span>
                  <span className="font-mono text-sky-300">{params.orbitOmegaRadS.toFixed(2)} rad/s</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={2.2}
                  step={0.05}
                  value={params.orbitOmegaRadS}
                  onChange={(e) => updateParam('orbitOmegaRadS', parseFloat(e.target.value))}
                  className="w-full accent-sky-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-300">Axial Spin ω_spin</span>
                  <span className="font-mono text-amber-300">{params.spinOmegaRadS.toFixed(2)} rad/s</span>
                </div>
                <input
                  type="range"
                  min={0.0}
                  max={6.0}
                  step={0.1}
                  value={params.spinOmegaRadS}
                  onChange={(e) => updateParam('spinOmegaRadS', parseFloat(e.target.value))}
                  className="w-full accent-amber-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* Visual Overlays */}
          <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2 space-y-1">
            <div className="text-[10px] font-semibold text-slate-300 flex items-center gap-1">
              <Eye className="w-3 h-3 text-emerald-300" />
              Visual Guides
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { key: 'showTangentialVectors', label: 'Tangent v' },
                  { key: 'showArcSector', label: 'Δθ Sector' },
                  { key: 'showCwCcwGuides', label: 'CW/CCW Arcs' },
                ] as const
              ).map((ov) => (
                <button
                  key={ov.key}
                  type="button"
                  onClick={() => updateParam(ov.key, !params[ov.key])}
                  className={`px-2 py-1 rounded-md border text-[10px] font-medium transition-colors cursor-pointer ${
                    params[ov.key]
                      ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                      : 'border-slate-700 bg-[var(--surface-elevated)] text-slate-400'
                  }`}
                >
                  {ov.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Right CED Suggested Skills Analysis Panel */}
      <RotKin51AnalysisPanel
        params={params}
        evaluation={evaluation}
        trials={trials}
        onApplyPreset={handleApplyPreset}
        onClearTrials={() => setTrials([])}
      />

      {/* Bottom Key Insight & Color Legend Strip */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[min(680px,calc(100vw-680px))] px-3.5 py-2 rounded-xl border border-emerald-500/25 bg-[var(--surface-elevated)]/92 shadow-xl">
        <p className="text-[11px] text-slate-200 leading-snug text-center">
          {evaluation.keyInsight}
        </p>
      </div>

      {/* Official AP CED Topic 5.1 Reference Modal */}
      {showCedModal && (
        <div
          data-testid="rotkin51-ced-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
        >
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-emerald-500/35 bg-[var(--surface-elevated)] p-5 shadow-2xl text-slate-100 space-y-3">
            <div className="flex items-start justify-between gap-3 border-b border-emerald-500/20 pb-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                  AP Physics C: Mechanics · Unit 5 — Topic 5.1
                </div>
                <h2 className="text-lg font-bold text-white">Rotational Kinematics (CED pp. 95–96)</h2>
              </div>
              <button
                type="button"
                data-testid="rotkin51-ced-close"
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs leading-relaxed">
              <div className="rounded-xl border border-emerald-500/25 bg-[var(--surface-elevated)] p-3">
                <div className="font-semibold text-emerald-300 mb-1">Learning Objective 5.1.A</div>
                <p className="text-slate-200">
                  Describe the rotation of a system with respect to time using angular displacement,
                  angular velocity, and angular acceleration.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] px-3 py-2">
                <MathFormula formulaKey="sim-rotkin51-def" className="text-emerald-200 text-xs" />
                <span className="text-slate-600">|</span>
                <MathFormula formulaKey="sim-rotkin51-const" className="text-sky-200 text-xs" />
              </div>

              <ul className="space-y-1.5 text-slate-300 list-disc pl-4">
                <li>
                  <strong className="text-emerald-300">5.1.A.1:</strong> Angular displacement{' '}
                  <span className="font-mono">Δθ = θ − θ₀</span> is the angle in radians through which a
                  point on a rigid system rotates about a specified axis.
                </li>
                <li>
                  <strong className="text-emerald-300">5.1.A.1.i:</strong> A rigid system holds its
                  shape while different points move in different directions during rotation; it cannot be
                  modeled as a single object.
                </li>
                <li>
                  <strong className="text-emerald-300">5.1.A.1.ii:</strong> Either clockwise (CW) or
                  counterclockwise (CCW) about the axis is chosen as mathematically positive, making the
                  opposite direction negative.
                </li>
                <li>
                  <strong className="text-emerald-300">5.1.A.1.iii:</strong> When a system&apos;s
                  rotation about an axis is well described by its center of mass (e.g., Earth revolving
                  around the Earth–Sun COM), it may be treated as a single object.
                </li>
                <li>
                  <strong className="text-emerald-300">5.1.A.2 &amp; 5.1.A.3:</strong>{' '}
                  <span className="font-mono">ω = dθ/dt</span> and{' '}
                  <span className="font-mono">α = dω/dt</span>.
                </li>
                <li>
                  <strong className="text-emerald-300">5.1.A.4 (i–ii):</strong> Rotational kinematics
                  around one axis is directly analogous to 1D linear kinematics, yielding the constant-α
                  equations and graphical slope/area relationships across θ(t), ω(t), and α(t).
                </li>
              </ul>

              <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-3">
                <div className="font-semibold text-amber-300 mb-0.5">Exam Boundary Statement</div>
                <p className="text-amber-100/90">
                  Descriptions of directions of rotational kinematics quantities are strictly limited to{' '}
                  <strong>clockwise (CW)</strong> and <strong>counterclockwise (CCW)</strong> about a
                  given axis. Vector cross-product/right-hand-rule axial directions for ω and α are not
                  assessed here.
                </p>
              </div>

              <div className="rounded-xl border border-sky-500/25 bg-sky-950/20 p-3">
                <div className="font-semibold text-sky-300 mb-0.5">Suggested AP Skills</div>
                <p className="text-slate-200">
                  <strong>1.C</strong> Qualitative graph sketches · <strong>2.B</strong> Multi-step SI
                  calculations · <strong>2.D</strong> Functional dependence &amp; scaling ·{' '}
                  <strong>3.B</strong> Law/model-based scientific claims.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
