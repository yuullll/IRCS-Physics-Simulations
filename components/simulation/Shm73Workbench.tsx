'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  GitCompare,
  Layers,
  Pause,
  Play,
  Radio,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import MathFormula from '@/components/ui/MathFormula';
import Shm73Viewport from '@/components/simulation/shm73/Shm73Viewport';
import Shm73AnalysisPanel, {
  type Shm73SkillTab,
} from '@/components/simulation/shm73/Shm73AnalysisPanel';
import {
  DEFAULT_SHM73_PARAMS,
  TOPIC_7_3_CED,
  computeShm73Metrics,
  evaluateShm73AtTime,
  getLandmarkTime,
  type Shm73LandmarkId,
  type Shm73Mode,
  type Shm73Params,
} from '@/lib/physics/shm-7-3';

interface Shm73WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

const MODE_OPTIONS: {
  id: Shm73Mode;
  label: string;
  ekBadge: string;
}[] = [
  {
    id: 'kinematics_landmarks',
    label: 'x, v, a & Extrema',
    ekBadge: '7.3.A.1 & 3',
  },
  {
    id: 'ode_phase_lab',
    label: 'ODE & Phase Space',
    ekBadge: '7.3.A.2 & 3.i',
  },
  {
    id: 'amplitude_compare',
    label: 'Amplitude & Compare',
    ekBadge: '7.3.A.5 & 3.ii',
  },
  {
    id: 'resonance_driver',
    label: 'Driven Resonance',
    ekBadge: '7.3.A.4.i–iii',
  },
];

const LANDMARK_BUTTONS: { id: Shm73LandmarkId; label: string }[] = [
  { id: 't0', label: '0' },
  { id: 'tQ1', label: 'T/4' },
  { id: 'tQ2', label: 'T/2' },
  { id: 'tQ3', label: '3T/4' },
  { id: 'tFull', label: 'T' },
];

export default function Shm73Workbench({
  externalViewMode = '3d',
}: Shm73WorkbenchProps) {
  const [params, setParams] = useState<Shm73Params>(DEFAULT_SHM73_PARAMS);
  const [isPlaying, setIsPlaying] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [simTime, setSimTime] = useState(0);
  const [activeSkillTab, setActiveSkillTab] = useState<Shm73SkillTab>('1.C');

  useSceneSnapshotBridge(
    'shm73',
    () => ({ params, isPlaying, playbackSpeed, simTime, activeSkillTab }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
      if (typeof saved.isPlaying === 'boolean') setIsPlaying(saved.isPlaying);
      if (typeof saved.playbackSpeed === 'number' && Number.isFinite(saved.playbackSpeed)) setPlaybackSpeed(saved.playbackSpeed);
      if (typeof saved.simTime === 'number' && Number.isFinite(saved.simTime)) setSimTime(saved.simTime);
      if (typeof saved.activeSkillTab === 'string') setActiveSkillTab(() => saved.activeSkillTab as typeof activeSkillTab);
    }
  );
  const [showCedModal, setShowCedModal] = useState(false);

  useEffect(() => {
    if (!showCedModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowCedModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCedModal]);

  const simTimeRef = useRef(0);

  const metrics = useMemo(() => computeShm73Metrics(params), [params]);
  const instant = useMemo(
    () => evaluateShm73AtTime(params, simTime),
    [params, simTime]
  );

  const updateParams = useCallback((patch: Partial<Shm73Params>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleReset = useCallback(() => {
    simTimeRef.current = 0;
    setSimTime(0);
  }, []);

  const handleSnapLandmark = useCallback(
    (landmark: Shm73LandmarkId) => {
      const targetT = getLandmarkTime(params, landmark);
      simTimeRef.current = targetT;
      setSimTime(targetT);
      setIsPlaying(false);
    },
    [params]
  );

  const handleApplyPreset = useCallback(
    (patch: Partial<Shm73Params>, snapTime?: number) => {
      const tVal = snapTime ?? 0;
      simTimeRef.current = tVal;
      setSimTime(tVal);
      setParams((prev) => ({ ...prev, ...patch }));
      setIsPlaying(true);
    },
    []
  );

  const dynamicInsight = useMemo(() => {
    if (params.mode === 'kinematics_landmarks') {
      const nearTurn = Math.abs(instant.xA) >= params.amplitude * 0.94;
      const nearEq = Math.abs(instant.xA) <= params.amplitude * 0.08;
      if (nearTurn) {
        return `EK 7.3.A.1.i–ii Turning Point (x ≈ ${instant.xA >= 0 ? '+A' : '−A'}): Velocity hits ZERO while acceleration hits its maximum magnitude a_max = Aω² = ${metrics.aMaxA.toFixed(2)} m/s² directed back toward equilibrium!`;
      }
      if (nearEq) {
        return `EK 7.3.A.1.i–ii Equilibrium Crossing (x ≈ 0): Acceleration is ZERO (a = −ω²x = 0) while speed reaches its maximum v_max = Aω = ${metrics.vMaxA.toFixed(2)} m/s!`;
      }
      return `EK 7.3.A.3: From x(t) = A cos(ωt + φ), differentiating yields v_max = Aω = ${metrics.vMaxA.toFixed(2)} m/s and a_max = Aω² = ${metrics.aMaxA.toFixed(2)} m/s². Use Snap Landmarks to freeze exact extrema and zeros.`;
    }
    if (params.mode === 'ode_phase_lab') {
      return `EK 7.3.A.2 & 7.3.A.3.i: Right now a(t) = ${instant.aA.toFixed(2)} m/s² and −ω²x(t) = ${instant.negOmegaSqXA.toFixed(2)} m/s² — the slope of a vs. x is strictly −ω² = ${metrics.odeSlope.toFixed(2)} s⁻², confirming d²x/dt² = −ω²x.`;
    }
    if (params.mode === 'amplitude_compare') {
      if (params.scaleOmegaB === 1) {
        return `EK 7.3.A.5 Isochronism Proof: Oscillator B has ${params.scaleAmpB}× amplitude yet T_B / T_A = 1.00 — period is unchanged while v_max and a_max both scale by ${params.scaleAmpB}×!`;
      }
      return `EK 7.3.A.3.ii Frequency Scaling: With A_B = ${params.scaleAmpB}A and ω_B = ${params.scaleOmegaB}ω, v_max scales by ${metrics.vMaxRatioBtoA.toFixed(2)}× (∝ Aω) while a_max scales by ${metrics.aMaxRatioBtoA.toFixed(2)}× (∝ Aω²)!`;
    }
    if (metrics.isNearResonance) {
      return `EK 7.3.A.4 RESONANCE (f_d ≈ f₀ = ${metrics.naturalFreqHz.toFixed(2)} Hz): External sinusoidal forcing matches the natural frequency, pumping energy in phase every cycle to amplify motion by ${metrics.resonanceGain.toFixed(1)}×!`;
    }
    return `EK 7.3.A.4 Off-Resonance (f_d / f₀ = ${params.driveFreqRatio.toFixed(2)}): Driving away from natural frequency f₀ limits gain to ${metrics.resonanceGain.toFixed(2)}×. Tune f_d / f₀ → 1.00 to trigger resonance!`;
  }, [instant, metrics, params]);

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[var(--surface-canvas)] text-emerald-50 select-none">
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* ================= LEFT CONTROLS DOCK (300px) ================= */}
        <aside
          aria-label="Topic 7.3 Simulation Controls"
          className="z-10 flex h-full w-[300px] shrink-0 flex-col border-r border-emerald-500/20 bg-[var(--surface-canvas)]"
        >
          {/* Playback Controls (pt-16 clears top-left global breadcrumb) */}
          <div className="border-b border-emerald-500/15 px-3.5 pt-16 pb-3 space-y-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-500/20 px-3 py-2 text-xs font-semibold text-emerald-100 ring-1 ring-emerald-400/50 hover:bg-emerald-500/30 transition-colors cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>Play</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleReset}
                title="Reset stopwatch to t = 0"
                className="flex items-center justify-center gap-1 rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] px-3 py-2 text-xs font-medium text-emerald-200 hover:border-emerald-400/50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>t = 0</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-emerald-200/75">Speed</span>
              <div className="flex items-center gap-1">
                {[0.25, 0.5, 1, 2].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setPlaybackSpeed(spd)}
                    className={`rounded px-2 py-0.5 font-mono text-[10.5px] font-semibold transition-colors cursor-pointer ${
                      playbackSpeed === spd
                        ? 'bg-emerald-500/25 text-emerald-100 ring-1 ring-emerald-400/45'
                        : 'bg-[var(--surface-elevated)] text-emerald-300/70 hover:text-emerald-100'
                    }`}
                  >
                    {spd}×
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Scrollable Experiment Lab & Sliders */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3.5">
            {/* 4 Experiment Lab Modes */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-400/80">
                <Layers className="h-3.5 w-3.5" />
                <span>Experiment Lab</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {MODE_OPTIONS.map((m) => {
                  const active = params.mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        simTimeRef.current = 0;
                        setSimTime(0);
                        updateParams({ mode: m.id });
                        setIsPlaying(true);
                      }}
                      className={`rounded-lg border px-2 py-2 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-50'
                          : 'border-emerald-500/15 bg-[var(--surface-elevated)] text-emerald-200/75 hover:border-emerald-400/35'
                      }`}
                    >
                      <div className="text-[11px] font-semibold leading-tight">
                        {m.label}
                      </div>
                      <div className="mt-0.5 font-mono text-[9.5px] text-emerald-300/80">
                        {m.ekBadge}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ================= MODE 1 CONTROLS: x, v, a & EXTREMA ================= */}
            {params.mode === 'kinematics_landmarks' && (
              <div className="space-y-3">
                <div className="space-y-3 rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-200">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Harmonic Equation Controls</span>
                  </div>

                  {/* cos(2pi f t) vs sin(2pi f t) Quick Basis */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateParams({ phaseDeg: 0 })}
                      className={`rounded-md border px-2 py-1.5 font-mono text-[10.5px] font-semibold transition-colors cursor-pointer ${
                        params.phaseDeg === 0
                          ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-50'
                          : 'border-emerald-500/15 bg-[var(--surface-canvas)] text-emerald-200/75 hover:border-emerald-400/40'
                      }`}
                    >
                      A cos(2πft)
                    </button>
                    <button
                      type="button"
                      onClick={() => updateParams({ phaseDeg: -90 })}
                      className={`rounded-md border px-2 py-1.5 font-mono text-[10.5px] font-semibold transition-colors cursor-pointer ${
                        params.phaseDeg === -90
                          ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-50'
                          : 'border-emerald-500/15 bg-[var(--surface-canvas)] text-emerald-200/75 hover:border-emerald-400/40'
                      }`}
                    >
                      A sin(2πft)
                    </button>
                  </div>

                  <SliderField
                    id="shm73-amp"
                    label="Amplitude A"
                    value={params.amplitude}
                    min={0.25}
                    max={1.2}
                    step={0.05}
                    unit="m"
                    onChange={(v) => updateParams({ amplitude: v })}
                  />

                  <SliderField
                    id="shm73-omega"
                    label="Angular Frequency ω"
                    value={params.omega}
                    min={1.0}
                    max={6.5}
                    step={0.02}
                    unit="rad/s"
                    helper={`f = ${metrics.frequencyA.toFixed(2)} Hz • T = ${metrics.periodA.toFixed(2)} s`}
                    onChange={(v) => updateParams({ omega: v })}
                  />

                  <SliderField
                    id="shm73-phase"
                    label="Phase Constant φ"
                    value={params.phaseDeg}
                    min={-180}
                    max={180}
                    step={15}
                    unit="°"
                    onChange={(v) => updateParams({ phaseDeg: v })}
                  />
                </div>

                {/* Snap-to-Landmark Extrema & Zeros Inspector */}
                <div className="space-y-2 rounded-xl border border-sky-500/25 bg-[var(--surface-canvas)] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-200">
                    <Target className="h-3.5 w-3.5 text-sky-400" />
                    <span>Freeze Cycle Landmarks</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {LANDMARK_BUTTONS.map((lb) => (
                      <button
                        key={lb.id}
                        type="button"
                        onClick={() => handleSnapLandmark(lb.id)}
                        className="rounded border border-sky-500/25 bg-[var(--surface-canvas)] py-1.5 font-mono text-[10.5px] font-semibold text-sky-100 hover:border-sky-400 hover:bg-sky-500/20 cursor-pointer"
                      >
                        {lb.label}
                      </button>
                    ))}
                  </div>
                  <div className="text-[10px] leading-snug text-sky-200/75">
                    Click any quarter-period to freeze and verify where x, v, and a reach extrema or zeros.
                  </div>
                </div>
              </div>
            )}

            {/* ================= MODE 2 CONTROLS: ODE & PHASE SPACE ================= */}
            {params.mode === 'ode_phase_lab' && (
              <div className="space-y-3">
                <div className="space-y-3 rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-200">
                    <Activity className="h-3.5 w-3.5 text-emerald-400" />
                    <span>ODE & Phase-Space Controls</span>
                  </div>

                  <SliderField
                    id="shm73-ode-a"
                    label="Amplitude A"
                    value={params.amplitude}
                    min={0.25}
                    max={1.2}
                    step={0.05}
                    unit="m"
                    onChange={(v) => updateParams({ amplitude: v })}
                  />

                  <SliderField
                    id="shm73-ode-w"
                    label="Angular Frequency ω"
                    value={params.omega}
                    min={1.0}
                    max={6.5}
                    step={0.1}
                    unit="rad/s"
                    helper={`ODE Slope −ω² = ${metrics.odeSlope.toFixed(2)} s⁻²`}
                    onChange={(v) => updateParams({ omega: v })}
                  />
                </div>

                {/* Live Calculus Verification Card */}
                <div className="rounded-xl border border-rose-500/25 bg-[var(--surface-canvas)] p-3 space-y-1.5 font-mono text-[11px] tabular-nums">
                  <div className="text-[10px] font-sans font-semibold uppercase tracking-wider text-rose-300">
                    Live ODE Identity Check
                  </div>
                  <div className="flex justify-between">
                    <span className="text-emerald-200/80">d²x/dt² = a(t)</span>
                    <span className="font-bold text-rose-200">
                      {instant.aA.toFixed(2)} m/s²
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-emerald-200/80">−ω² · x(t)</span>
                    <span className="font-bold text-rose-200">
                      {instant.negOmegaSqXA.toFixed(2)} m/s²
                    </span>
                  </div>
                  <div className="border-t border-rose-500/20 pt-1.5 flex justify-between text-[10.5px]">
                    <span className="text-sky-300">v_max = Aω</span>
                    <span className="text-sky-100">{metrics.vMaxA.toFixed(2)} m/s</span>
                  </div>
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-rose-300">a_max = Aω²</span>
                    <span className="text-rose-100">{metrics.aMaxA.toFixed(2)} m/s²</span>
                  </div>
                </div>
              </div>
            )}

            {/* ================= MODE 3 CONTROLS: AMPLITUDE & COMPARE ================= */}
            {params.mode === 'amplitude_compare' && (
              <div className="space-y-3">
                <div className="space-y-3 rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-200">
                    <GitCompare className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Oscillator A (Reference)</span>
                  </div>

                  <SliderField
                    id="shm73-cmp-a"
                    label="Amplitude A_A"
                    value={params.amplitude}
                    min={0.3}
                    max={0.9}
                    step={0.05}
                    unit="m"
                    onChange={(v) => updateParams({ amplitude: v })}
                  />

                  <SliderField
                    id="shm73-cmp-w"
                    label="Angular Freq ω_A"
                    value={params.omega}
                    min={1.2}
                    max={5.0}
                    step={0.1}
                    unit="rad/s"
                    onChange={(v) => updateParams({ omega: v })}
                  />
                </div>

                <div className="space-y-2.5 rounded-xl border border-amber-500/25 bg-[var(--surface-elevated)] p-3">
                  <div className="text-[11px] font-semibold text-amber-300">
                    Oscillator B (Amber Comparator)
                  </div>

                  <div className="space-y-1">
                    <div className="text-[10.5px] font-medium text-amber-100/90">
                      Amplitude Ratio A_B / A_A
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {([0.5, 1, 1.5, 2] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => updateParams({ scaleAmpB: opt })}
                          className={`rounded border py-1 font-mono text-[10.5px] font-semibold transition-colors cursor-pointer ${
                            params.scaleAmpB === opt
                              ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                              : 'border-amber-500/20 bg-[var(--surface-canvas)] text-amber-200/65 hover:border-amber-400/40'
                          }`}
                        >
                          {opt}×
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[10.5px] font-medium text-amber-100/90">
                      Frequency Ratio ω_B / ω_A
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {([0.5, 1, 2] as const).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => updateParams({ scaleOmegaB: opt })}
                          className={`rounded border py-1 font-mono text-[10.5px] font-semibold transition-colors cursor-pointer ${
                            params.scaleOmegaB === opt
                              ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                              : 'border-amber-500/20 bg-[var(--surface-canvas)] text-amber-200/65 hover:border-amber-400/40'
                          }`}
                        >
                          {opt}×
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ================= MODE 4 CONTROLS: RESONANCE DRIVER ================= */}
            {params.mode === 'resonance_driver' && (
              <div className="space-y-3">
                <div className="space-y-3 rounded-xl border border-amber-500/25 bg-[var(--surface-elevated)] p-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-200">
                      <Radio className="h-3.5 w-3.5 text-amber-400" />
                      <span>External Sinusoidal Driver</span>
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                        metrics.isNearResonance
                          ? 'bg-amber-500/25 text-amber-100'
                          : 'bg-emerald-500/20 text-emerald-200'
                      }`}
                    >
                      {metrics.isNearResonance ? 'RESONANT' : `${metrics.resonanceGain.toFixed(1)}×`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      simTimeRef.current = 0;
                      setSimTime(0);
                      updateParams({ driveFreqRatio: 1.0 });
                      setIsPlaying(true);
                    }}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500/20 px-3 py-2 text-xs font-semibold text-amber-100 ring-1 ring-amber-400/50 hover:bg-amber-500/30 transition-colors cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    <span>Tune to Resonance (f_d = f₀)</span>
                  </button>

                  <SliderField
                    id="shm73-drive-r"
                    label="Driving Ratio f_d / f₀"
                    value={params.driveFreqRatio}
                    min={0.25}
                    max={2.0}
                    step={0.05}
                    unit="×"
                    helper={`f_d = ${metrics.driveFreqHz.toFixed(2)} Hz vs. f₀ = ${metrics.naturalFreqHz.toFixed(2)} Hz`}
                    onChange={(v) => updateParams({ driveFreqRatio: v })}
                  />

                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { label: '0.5 f₀', r: 0.5 },
                      { label: '1.0 f₀', r: 1.0 },
                      { label: '1.6 f₀', r: 1.6 },
                    ].map((pr) => (
                      <button
                        key={pr.label}
                        type="button"
                        onClick={() => {
                          simTimeRef.current = 0;
                          setSimTime(0);
                          updateParams({ driveFreqRatio: pr.r });
                        }}
                        className={`rounded border py-1 font-mono text-[10.5px] font-semibold cursor-pointer ${
                          Math.abs(params.driveFreqRatio - pr.r) < 0.03
                            ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                            : 'border-emerald-500/20 bg-[var(--surface-canvas)] text-emerald-200/75 hover:border-emerald-400/40'
                        }`}
                      >
                        {pr.label}
                      </button>
                    ))}
                  </div>

                  <SliderField
                    id="shm73-zeta"
                    label="Damping Ratio ζ"
                    value={params.dampingZeta}
                    min={0.08}
                    max={0.4}
                    step={0.02}
                    unit=""
                    helper="Lower damping produces a taller, sharper resonance peak"
                    onChange={(v) => updateParams({ dampingZeta: v })}
                  />
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* ================= CENTER 3D VIEWPORT + HUD OVERLAYS ================= */}
        <main className="relative flex-1 min-w-0 overflow-hidden bg-[var(--surface-canvas)]">
          <Shm73Viewport
            params={params}
            simTimeRef={simTimeRef}
            isPlaying={isPlaying}
            playbackSpeed={playbackSpeed}
            externalViewMode={externalViewMode}
            onTimeTick={setSimTime}
          />

          {/* Top-Center Header Card positioned cleanly below the global navigation pods */}
          <div className="pointer-events-none absolute top-[68px] left-1/2 z-20 flex w-[calc(100%-24px)] max-w-[660px] -translate-x-1/2 flex-col items-center gap-1.5">
            <div className="pointer-events-auto flex w-full items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-[var(--surface-elevated)]/95 px-3.5 py-2 shadow-lg">
              <div className="flex min-w-0 flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold tracking-[0.14em] text-emerald-400 uppercase whitespace-nowrap">
                    Topic 7.3 • Mechanics
                  </span>
                  <span className="text-emerald-600">•</span>
                  <span className="truncate text-xs font-bold text-emerald-50">
                    Representing & Analyzing SHM
                  </span>
                </div>
                <div className="mt-0.5 text-emerald-200/95">
                  <MathFormula
                    formulaKey="sim-shm73-header"
                    className="text-xs text-emerald-200"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowCedModal(true)}
                className="flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/25 transition-colors cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5 text-emerald-300" />
                <span>CED 7.3</span>
              </button>
            </div>

            {/* Compact Live Telemetry Strip */}
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)]/95 px-3 py-1 font-mono text-[11px] tabular-nums shadow">
              {params.mode === 'resonance_driver' ? (
                <>
                  <span className="text-sky-300">
                    f_d/f₀ = <strong className="text-sky-50">{params.driveFreqRatio.toFixed(2)}</strong>
                  </span>
                  <span className="text-emerald-700">|</span>
                  <span className="text-amber-300">
                    Gain = <strong className="text-amber-50">{metrics.resonanceGain.toFixed(2)}×</strong>
                  </span>
                  <span className="text-emerald-700">|</span>
                  <span className="text-emerald-300">
                    A_steady = <strong className="text-emerald-50">{metrics.steadyStateAmp.toFixed(2)} m</strong>
                  </span>
                  <span className="text-emerald-700">|</span>
                  <span className="text-teal-300">
                    Lag = <strong className="text-teal-50">{((metrics.drivePhaseLagRad * 180) / Math.PI).toFixed(0)}°</strong>
                  </span>
                </>
              ) : (
                <>
                  <span className="text-emerald-300">
                    x = <strong className="text-emerald-50">{instant.xA >= 0 ? '+' : ''}{instant.xA.toFixed(2)} m</strong>
                  </span>
                  <span className="text-emerald-700">|</span>
                  <span className="text-sky-300">
                    v = <strong className="text-sky-50">{instant.vA >= 0 ? '+' : ''}{instant.vA.toFixed(2)} m/s</strong>
                  </span>
                  <span className="text-emerald-700">|</span>
                  <span className="text-rose-300">
                    a = <strong className="text-rose-50">{instant.aA >= 0 ? '+' : ''}{instant.aA.toFixed(2)} m/s²</strong>
                  </span>
                  <span className="text-emerald-700">|</span>
                  <span className="text-amber-300">
                    v_max = <strong className="text-amber-50">{metrics.vMaxA.toFixed(2)}</strong>
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Bottom Dynamic EK Insight Bar */}
          <div className="pointer-events-none absolute right-4 bottom-3 left-4 z-20 flex justify-center">
            <div className="pointer-events-auto max-w-3xl rounded-xl border border-emerald-500/25 bg-[var(--surface-elevated)]/95 px-4 py-2 text-center text-[11.5px] leading-snug text-emerald-100 shadow-lg">
              {dynamicInsight}
            </div>
          </div>
        </main>

        {/* ================= RIGHT AP SKILLS PANEL (356px) ================= */}
        <Shm73AnalysisPanel
          params={params}
          simTime={simTime}
          activeTab={activeSkillTab}
          onTabChange={setActiveSkillTab}
          onApplyPreset={handleApplyPreset}
        />
      </div>

      {/* ================= CED TOPIC 7.3 REFERENCE MODAL ================= */}
      {showCedModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="AP Physics C Topic 7.3 Course Requirements"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="max-h-[86vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-emerald-500/35 bg-[var(--surface-elevated)] p-6 text-emerald-50 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-emerald-500/20 pb-4">
              <div>
                <div className="text-[11px] font-bold tracking-[0.14em] text-emerald-400 uppercase">
                  {TOPIC_7_3_CED.pageRef}
                </div>
                <h2 className="mt-1 text-xl font-bold text-emerald-50">
                  Topic {TOPIC_7_3_CED.topicCode}: {TOPIC_7_3_CED.topicTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                aria-label="Close CED modal"
                className="rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] p-1.5 text-emerald-200 hover:border-emerald-400/60 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-emerald-500/25 bg-[var(--surface-elevated)] p-3.5">
                <div className="text-[10px] font-bold tracking-wider text-emerald-400 uppercase">
                  Learning Objective {TOPIC_7_3_CED.learningObjective.code}
                </div>
                <p className="mt-1 text-sm font-medium text-emerald-50">
                  {TOPIC_7_3_CED.learningObjective.text}
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
                  Essential Knowledge
                </div>
                {TOPIC_7_3_CED.essentialKnowledge.map((ek) => (
                  <div
                    key={ek.code}
                    className="rounded-xl border border-emerald-500/20 bg-[var(--surface-canvas)] p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-emerald-300">
                        {ek.code}
                      </span>
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-100">
                        {ek.formula}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/85">
                      {ek.text}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3.5">
                <div className="text-[10px] font-bold tracking-wider text-amber-300 uppercase">
                  AP Boundary Statement
                </div>
                <p className="mt-1 text-xs leading-relaxed text-amber-100/90">
                  {TOPIC_7_3_CED.boundaryStatement}
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
                  Suggested AP Science Practices
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {TOPIC_7_3_CED.suggestedSkills.map((sk) => (
                    <div
                      key={sk.code}
                      className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3"
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-emerald-500/25 px-1.5 py-0.5 font-mono text-[11px] font-bold text-emerald-200">
                          {sk.code}
                        </span>
                        <span className="text-xs font-semibold text-emerald-50">
                          {sk.title}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-emerald-200/80">
                        {sk.text}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SliderField({
  id,
  label,
  value,
  min,
  max,
  step,
  unit,
  helper,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  helper?: string;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <label htmlFor={id} className="font-medium text-emerald-100">
          {label}
        </label>
        <span className="font-mono font-semibold text-emerald-300 tabular-nums">
          {Number.isInteger(step) ? value.toFixed(0) : value.toFixed(2)}
          {unit ? ` ${unit}` : ''}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-emerald-950 accent-emerald-400"
      />
      {helper && (
        <div className="text-[10px] leading-tight text-emerald-300/75">
          {helper}
        </div>
      )}
    </div>
  );
}
