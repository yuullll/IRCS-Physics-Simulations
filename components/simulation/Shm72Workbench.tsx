'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Compass,
  Gauge,
  Globe,
  Layers,
  Link2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import MathFormula from '@/components/ui/MathFormula';
import Shm72Viewport from '@/components/simulation/shm72/Shm72Viewport';
import Shm72AnalysisPanel, {
  type Shm72SkillTab,
} from '@/components/simulation/shm72/Shm72AnalysisPanel';
import {
  DEFAULT_SHM72_PARAMS,
  PLANET_PRESETS,
  SCALE_FACTOR_OPTIONS,
  SPRING_ARRANGEMENTS,
  TOPIC_7_2_CED,
  computeMatchedPendulumLength,
  computeShm72Metrics,
  evaluateShm72AtTime,
  type ScaleFactorOption,
  type Shm72Mode,
  type Shm72Params,
} from '@/lib/physics/shm-7-2';

interface Shm72WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

const MODE_OPTIONS: {
  id: Shm72Mode;
  label: string;
  ekBadge: string;
  shortDesc: string;
}[] = [
  {
    id: 'omega_period_freq',
    label: 'ω, T & f Circle',
    ekBadge: '7.2.A.1',
    shortDesc: 'Reference circle & T = 2π/ω = 1/f',
  },
  {
    id: 'spring_oscillator',
    label: 'Spring–Mass',
    ekBadge: '7.2.A.1.i',
    shortDesc: 'T_s = 2π√(m/k) & A/B compare',
  },
  {
    id: 'simple_pendulum',
    label: 'Pendulum',
    ekBadge: '7.2.A.1.ii',
    shortDesc: 'T_p = 2π√(l/g) & small-angle test',
  },
  {
    id: 'paired_race_lab',
    label: 'Spring vs. Pendulum',
    ekBadge: '7.2.A.1.i & ii',
    shortDesc: 'Match T_s = T_p & change gravity g',
  },
];

export default function Shm72Workbench({
  externalViewMode = '3d',
}: Shm72WorkbenchProps) {
  const [params, setParams] = useState<Shm72Params>(DEFAULT_SHM72_PARAMS);
  const [isPlaying, setIsPlaying] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [simTime, setSimTime] = useState(0);
  const [activeSkillTab, setActiveSkillTab] = useState<Shm72SkillTab>('1.C');

  useSceneSnapshotBridge(
    'shm72',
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

  const simTimeRef = useRef(0);

  const metrics = useMemo(() => computeShm72Metrics(params), [params]);
  const instant = useMemo(
    () => evaluateShm72AtTime(params, simTime),
    [params, simTime]
  );

  const updateParams = useCallback((patch: Partial<Shm72Params>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleReset = useCallback(() => {
    simTimeRef.current = 0;
    setSimTime(0);
  }, []);

  const handleApplyPreset = useCallback((patch: Partial<Shm72Params>) => {
    simTimeRef.current = 0;
    setSimTime(0);
    setParams((prev) => ({ ...prev, ...patch }));
    setIsPlaying(true);
  }, []);

  const handleMatchSpringAndPendulum = useCallback(() => {
    const matchedL = Math.max(
      0.25,
      Math.min(
        3.5,
        computeMatchedPendulumLength(params.mass, metrics.kEff, params.gravity)
      )
    );
    simTimeRef.current = 0;
    setSimTime(0);
    updateParams({ pendulumLength: Number(matchedL.toFixed(3)) });
  }, [metrics.kEff, params.gravity, params.mass, updateParams]);

  // Dynamic bottom Essential Knowledge insight tailored to current mode & parameters
  const dynamicInsight = useMemo(() => {
    if (params.mode === 'omega_period_freq') {
      return `EK 7.2.A.1: Every 2π rad revolution of the phasor completes 1 full SHM cycle — here T = 2π/${metrics.omegaA.toFixed(2)} = ${metrics.periodA.toFixed(2)} s and f = 1/T = ${metrics.frequencyA.toFixed(2)} Hz (T·f = 1.00 exactly).`;
    }
    if (params.mode === 'spring_oscillator') {
      if (params.compareEnabled) {
        if (
          params.scaleMassB === 1 &&
          params.scaleKB === 1 &&
          params.scaleAmplitudeB !== 1
        ) {
          return `EK 7.2.A.1.i Isochronism Proof: Block B has ${params.scaleAmplitudeB}× amplitude yet T_B / T_A = 1.00 — ideal spring period depends ONLY on m and k, never on amplitude A or gravity g.`;
        }
        return `EK 7.2.A.1.i Scaling: With m_B = ${params.scaleMassB}m and k_B = ${params.scaleKB}k, T_B / T_A = √(${params.scaleMassB}/${params.scaleKB}) = ${metrics.periodRatioBtoA.toFixed(2)}× (f_B / f_A = ${metrics.freqRatioBtoA.toFixed(2)}×).`;
      }
      return `EK 7.2.A.1.i: T_s = 2π√(m/k_eff) = ${metrics.springPeriod.toFixed(2)} s with k_eff = ${metrics.kEff.toFixed(1)} N/m — increasing mass slows the cycle (∝ √m) while stiffer springs speed it up (∝ 1/√k).`;
    }
    if (params.mode === 'simple_pendulum') {
      if (!metrics.isSmallAngleValid) {
        return `Small-Angle Limit Warning (θ₀ = ${params.pendulumAngleDeg}°): sin(θ) < θ at large angles, so the true nonlinear period (${metrics.pendulumExactPeriod.toFixed(2)} s) exceeds small-angle SHM T_p (${metrics.pendulumSmallAnglePeriod.toFixed(2)} s) by +${metrics.pendulumSmallAngleErrorPct.toFixed(2)}%.`;
      }
      if (
        params.compareEnabled &&
        params.scaleLengthB === 1 &&
        params.scaleGravityB === 1 &&
        params.scalePendMassB !== 1
      ) {
        return `EK 7.2.A.1.ii Mass Cancellation: Bob B is ${params.scalePendMassB}× heavier than Bob A, yet both swing in lockstep (T_B / T_A = 1.00) because m cancels out of T_p = 2π√(l/g).`;
      }
      return `EK 7.2.A.1.ii: Small-angle pendulum period T_p = 2π√(l/g) = ${metrics.pendulumSmallAnglePeriod.toFixed(2)} s depends strictly on length l and gravitational field g, not bob mass or small amplitude.`;
    }
    // paired_race_lab
    if (metrics.isPairedSynchronized) {
      return `Synchronized at g = ${params.gravity.toFixed(2)} m/s² (T_s ≈ T_p = ${metrics.springPeriod.toFixed(2)} s)! Now switch planet gravity (e.g., Moon) to watch T_p shift as 1/√g while T_s stays locked!`;
    }
    return `Gravity Divergence at g = ${params.gravity.toFixed(2)} m/s²: Spring period stays locked at T_s = ${metrics.springPeriod.toFixed(2)} s while Pendulum shifts to T_p = ${metrics.pendulumSmallAnglePeriod.toFixed(2)} s (T_p / T_s = ${metrics.periodRatioBtoA.toFixed(2)}×).`;
  }, [metrics, params]);

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[var(--surface-canvas)] text-emerald-50 select-none">
      {/* Main 3-column Workspace Body (Left Controls | Center 3D Viewport | Right AP Skills Panel) */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* ================= LEFT CONTROLS DOCK (300px) ================= */}
        <aside
          aria-label="Topic 7.2 Simulation Controls"
          className="z-10 flex h-full w-[300px] shrink-0 flex-col border-r border-emerald-500/20 bg-[var(--surface-canvas)]"
        >
          {/* Playback & Stopwatch Bar */}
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
                title="Reset stopwatch and phase to t = 0"
                className="flex items-center justify-center gap-1 rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] px-3 py-2 text-xs font-medium text-emerald-200 hover:border-emerald-400/50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>t = 0</span>
              </button>
            </div>

            {/* Playback Speed */}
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

          {/* Scrollable Mode & Parameter Controls */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3.5">
            {/* Mode Selector (4 CED Labs) */}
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

            {/* ================= MODE 1 CONTROLS: OMEGA, T & f ================= */}
            {params.mode === 'omega_period_freq' && (
              <div className="space-y-3 rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-200">
                  <Compass className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Phasor & Frequency Controls</span>
                </div>

                <SliderField
                  id="shm72-omega"
                  label="Angular Frequency ω"
                  value={params.omegaDriver}
                  min={0.6}
                  max={8.0}
                  step={0.02}
                  unit="rad/s"
                  onChange={(v) => updateParams({ omegaDriver: v })}
                />

                <SliderField
                  id="shm72-amp-m1"
                  label="Amplitude A (Radius R)"
                  value={params.amplitude}
                  min={0.25}
                  max={1.15}
                  step={0.05}
                  unit="m"
                  helper="Notice T and f stay constant when A changes"
                  onChange={(v) => updateParams({ amplitude: v })}
                />

                <SliderField
                  id="shm72-phi"
                  label="Initial Phase φ"
                  value={params.phaseOffsetDeg}
                  min={0}
                  max={360}
                  step={15}
                  unit="°"
                  onChange={(v) => updateParams({ phaseOffsetDeg: v })}
                />

                {/* Quick exact frequency presets */}
                <div className="space-y-1">
                  <div className="text-[10px] font-medium text-emerald-300/80">
                    Clean ω Presets
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { label: 'ω = π/2', val: Number((Math.PI / 2).toFixed(2)) },
                      { label: 'ω = π', val: Number(Math.PI.toFixed(2)) },
                      { label: 'ω = 2π', val: Number((2 * Math.PI).toFixed(2)) },
                    ].map((pr) => (
                      <button
                        key={pr.label}
                        type="button"
                        onClick={() => updateParams({ omegaDriver: pr.val })}
                        className="rounded border border-emerald-500/20 bg-[var(--surface-canvas)] py-1 font-mono text-[10.5px] text-emerald-200 hover:border-emerald-400/50 cursor-pointer"
                      >
                        {pr.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ================= MODE 2 CONTROLS: SPRING-MASS ================= */}
            {params.mode === 'spring_oscillator' && (
              <div className="space-y-3">
                <div className="space-y-3 rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-200">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Oscillator A (Reference)</span>
                  </div>

                  <SliderField
                    id="shm72-mass"
                    label="Block Mass m"
                    value={params.mass}
                    min={0.25}
                    max={8.0}
                    step={0.25}
                    unit="kg"
                    onChange={(v) => updateParams({ mass: v })}
                  />

                  <SliderField
                    id="shm72-k"
                    label="Spring Constant k"
                    value={params.springK}
                    min={4}
                    max={100}
                    step={2}
                    unit="N/m"
                    onChange={(v) => updateParams({ springK: v })}
                  />

                  <SliderField
                    id="shm72-amp-m2"
                    label="Amplitude A"
                    value={params.amplitude}
                    min={0.2}
                    max={1.1}
                    step={0.05}
                    unit="m"
                    onChange={(v) => updateParams({ amplitude: v })}
                  />

                  {/* Spring Arrangement (Single, Parallel, Series, Half-Cut) */}
                  <div className="space-y-1">
                    <div className="text-[10.5px] font-medium text-emerald-200/85">
                      Spring Configuration (k_eff = {metrics.kEff.toFixed(1)} N/m)
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {SPRING_ARRANGEMENTS.map((arr) => (
                        <button
                          key={arr.id}
                          type="button"
                          onClick={() =>
                            updateParams({ springArrangement: arr.id })
                          }
                          className={`rounded-md border px-2 py-1.5 text-left transition-colors cursor-pointer ${
                            params.springArrangement === arr.id
                              ? 'border-emerald-400/65 bg-emerald-500/20 text-emerald-50'
                              : 'border-emerald-500/15 bg-[var(--surface-canvas)] text-emerald-200/70 hover:border-emerald-400/35'
                          }`}
                        >
                          <div className="text-[10.5px] font-semibold">
                            {arr.label}
                          </div>
                          <div className="font-mono text-[9.5px] text-emerald-300/80">
                            {arr.shortFormula}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Comparison Oscillator B */}
                <div className="space-y-2.5 rounded-xl border border-amber-500/25 bg-[var(--surface-elevated)] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-amber-300">
                      Comparator B (Amber)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateParams({ compareEnabled: !params.compareEnabled })
                      }
                      className={`rounded-md px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                        params.compareEnabled
                          ? 'bg-amber-500/25 text-amber-100 ring-1 ring-amber-400/50'
                          : 'bg-[var(--surface-canvas)] text-emerald-200/60 border border-emerald-500/20'
                      }`}
                    >
                      {params.compareEnabled ? 'Active' : 'Hidden'}
                    </button>
                  </div>

                  {params.compareEnabled && (
                    <div className="space-y-2">
                      <MiniScaleButtons
                        label="m_B / m_A"
                        value={params.scaleMassB}
                        onChange={(v) => updateParams({ scaleMassB: v })}
                      />
                      <MiniScaleButtons
                        label="k_B / k_A"
                        value={params.scaleKB}
                        onChange={(v) => updateParams({ scaleKB: v })}
                      />
                      <MiniScaleButtons
                        label="A_B / A_A"
                        value={params.scaleAmplitudeB}
                        onChange={(v) => updateParams({ scaleAmplitudeB: v })}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ================= MODE 3 CONTROLS: SIMPLE PENDULUM ================= */}
            {params.mode === 'simple_pendulum' && (
              <div className="space-y-3">
                <div className="space-y-3 rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-200">
                    <Gauge className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Pendulum A (Reference)</span>
                  </div>

                  <SliderField
                    id="shm72-len"
                    label="String Length l"
                    value={params.pendulumLength}
                    min={0.25}
                    max={3.5}
                    step={0.05}
                    unit="m"
                    onChange={(v) => updateParams({ pendulumLength: v })}
                  />

                  <SliderField
                    id="shm72-angle"
                    label="Release Angle θ₀"
                    value={params.pendulumAngleDeg}
                    min={5}
                    max={60}
                    step={1}
                    unit="°"
                    helper={
                      metrics.isSmallAngleValid
                        ? 'Small-angle SHM valid (error < 0.5%)'
                        : `Nonlinear drift: +${metrics.pendulumSmallAngleErrorPct.toFixed(2)}% above T_p`
                    }
                    onChange={(v) => updateParams({ pendulumAngleDeg: v })}
                  />

                  <SliderField
                    id="shm72-bobm"
                    label="Bob Mass m (Invariant)"
                    value={params.pendulumMass}
                    min={0.25}
                    max={6.0}
                    step={0.25}
                    unit="kg"
                    onChange={(v) => updateParams({ pendulumMass: v })}
                  />

                  {/* Planetary Gravity Selector */}
                  <PlanetSelector
                    planetId={params.planetId}
                    gravity={params.gravity}
                    onSelectPlanet={(id, gVal) =>
                      updateParams({ planetId: id, gravity: gVal })
                    }
                    onCustomGravity={(gVal) =>
                      updateParams({ planetId: 'custom', gravity: gVal })
                    }
                  />
                </div>

                {/* Comparison Pendulum B */}
                <div className="space-y-2.5 rounded-xl border border-amber-500/25 bg-[var(--surface-elevated)] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-amber-300">
                      Comparator B (Amber)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateParams({ compareEnabled: !params.compareEnabled })
                      }
                      className={`rounded-md px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                        params.compareEnabled
                          ? 'bg-amber-500/25 text-amber-100 ring-1 ring-amber-400/50'
                          : 'bg-[var(--surface-canvas)] text-emerald-200/60 border border-emerald-500/20'
                      }`}
                    >
                      {params.compareEnabled ? 'Active' : 'Hidden'}
                    </button>
                  </div>

                  {params.compareEnabled && (
                    <div className="space-y-2">
                      <MiniScaleButtons
                        label="l_B / l_A"
                        value={params.scaleLengthB}
                        onChange={(v) => updateParams({ scaleLengthB: v })}
                      />
                      <MiniScaleButtons
                        label="g_B / g_A"
                        value={params.scaleGravityB}
                        onChange={(v) => updateParams({ scaleGravityB: v })}
                      />
                      <MiniScaleButtons
                        label="m_bob,B / m_bob,A"
                        value={params.scalePendMassB}
                        onChange={(v) => updateParams({ scalePendMassB: v })}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ================= MODE 4 CONTROLS: SPRING VS PENDULUM ================= */}
            {params.mode === 'paired_race_lab' && (
              <div className="space-y-3">
                <div className="space-y-2.5 rounded-xl border border-sky-500/25 bg-[var(--surface-canvas)] p-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-200">
                      <Link2 className="h-3.5 w-3.5 text-sky-400" />
                      <span>Period Synchronization</span>
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                        metrics.isPairedSynchronized
                          ? 'bg-emerald-500/25 text-emerald-200'
                          : 'bg-amber-500/20 text-amber-200'
                      }`}
                    >
                      {metrics.isPairedSynchronized
                        ? 'SYNCED'
                        : `${metrics.periodRatioBtoA.toFixed(2)}×`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleMatchSpringAndPendulum}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500/20 px-3 py-2 text-xs font-semibold text-emerald-100 ring-1 ring-emerald-400/50 hover:bg-emerald-500/30 transition-colors cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                    <span>Match T_p = T_s (l = {metrics.matchedPendulumLength.toFixed(2)} m)</span>
                  </button>

                  <PlanetSelector
                    planetId={params.planetId}
                    gravity={params.gravity}
                    onSelectPlanet={(id, gVal) =>
                      updateParams({ planetId: id, gravity: gVal })
                    }
                    onCustomGravity={(gVal) =>
                      updateParams({ planetId: 'custom', gravity: gVal })
                    }
                  />
                </div>

                <div className="space-y-2.5 rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3">
                  <div className="text-[11px] font-semibold text-emerald-200">
                    Bench Tuning
                  </div>
                  <SliderField
                    id="shm72-p-m"
                    label="Spring Mass m"
                    value={params.mass}
                    min={0.25}
                    max={6.0}
                    step={0.25}
                    unit="kg"
                    onChange={(v) => updateParams({ mass: v })}
                  />
                  <SliderField
                    id="shm72-p-k"
                    label="Spring Constant k"
                    value={params.springK}
                    min={4}
                    max={80}
                    step={2}
                    unit="N/m"
                    onChange={(v) => updateParams({ springK: v })}
                  />
                  <SliderField
                    id="shm72-p-l"
                    label="Pendulum Length l"
                    value={params.pendulumLength}
                    min={0.25}
                    max={3.5}
                    step={0.05}
                    unit="m"
                    onChange={(v) => updateParams({ pendulumLength: v })}
                  />
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* ================= CENTER 3D VIEWPORT + HUD OVERLAYS ================= */}
        <main className="relative flex-1 min-w-0 overflow-hidden bg-[var(--surface-canvas)]">
          <Shm72Viewport
            params={params}
            simTimeRef={simTimeRef}
            isPlaying={isPlaying}
            playbackSpeed={playbackSpeed}
            externalViewMode={externalViewMode}
            onTimeTick={setSimTime}
          />

          {/* Top-Center Header Card positioned cleanly below the fixed global navigation pods */}
          <div className="pointer-events-none absolute top-[68px] left-1/2 z-20 flex w-[calc(100%-24px)] max-w-[660px] -translate-x-1/2 flex-col items-center gap-1.5">
            <div className="pointer-events-auto flex w-full items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-[var(--surface-elevated)]/95 px-3.5 py-2 shadow-lg">
              <div className="flex min-w-0 flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold tracking-[0.14em] text-emerald-400 uppercase whitespace-nowrap">
                    Topic 7.2 • Mechanics
                  </span>
                  <span className="text-emerald-600">•</span>
                  <span className="truncate text-xs font-bold text-emerald-50">
                    Frequency & Period of SHM
                  </span>
                </div>
                <div className="mt-0.5 text-emerald-200/95">
                  <MathFormula
                    formulaKey="sim-shm72-header"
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
                <span>CED 7.2</span>
              </button>
            </div>

            {/* Compact Live Telemetry Strip */}
            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)]/95 px-3 py-1 font-mono text-[11px] tabular-nums shadow">
              <span className="text-emerald-300">
                T = <strong className="text-emerald-50">{metrics.periodA.toFixed(2)} s</strong>
              </span>
              <span className="text-emerald-700">|</span>
              <span className="text-sky-300">
                f = <strong className="text-sky-50">{metrics.frequencyA.toFixed(2)} Hz</strong>
              </span>
              <span className="text-emerald-700">|</span>
              <span className="text-teal-300">
                ω = <strong className="text-teal-50">{metrics.omegaA.toFixed(2)} rad/s</strong>
              </span>
              <span className="text-emerald-700">|</span>
              <span className="text-emerald-200/80">
                Cycles: <strong className="text-emerald-50">{instant.cyclesA.toFixed(2)}</strong>
              </span>
              {(params.mode === 'paired_race_lab' ||
                ((params.mode === 'spring_oscillator' ||
                  params.mode === 'simple_pendulum') &&
                  params.compareEnabled)) && (
                <>
                  <span className="text-emerald-700">|</span>
                  <span className="text-amber-300">
                    {params.mode === 'paired_race_lab' ? 'T_p/T_s' : 'T_B/T_A'} ={' '}
                    <strong className="text-amber-100">
                      {metrics.periodRatioBtoA.toFixed(2)}×
                    </strong>
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Small-angle warning banner if θ0 > 15° in pendulum modes */}
          {(params.mode === 'simple_pendulum' ||
            params.mode === 'paired_race_lab') &&
            !metrics.isSmallAngleValid && (
              <div className="pointer-events-none absolute top-[170px] left-1/2 z-20 -translate-x-1/2">
                <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-[#1a1305]/95 px-3 py-1 text-[11px] font-medium text-amber-200 shadow">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                  <span>
                    Large angle θ₀ = {params.pendulumAngleDeg}° — exact T ={' '}
                    {metrics.pendulumExactPeriod.toFixed(2)} s (+
                    {metrics.pendulumSmallAngleErrorPct.toFixed(1)}% over SHM)
                  </span>
                </div>
              </div>
            )}

          {/* Bottom Dynamic EK Insight Bar */}
          <div className="pointer-events-none absolute right-4 bottom-3 left-4 z-20 flex justify-center">
            <div className="pointer-events-auto max-w-3xl rounded-xl border border-emerald-500/25 bg-[var(--surface-elevated)]/95 px-4 py-2 text-center text-[11.5px] leading-snug text-emerald-100 shadow-lg">
              {dynamicInsight}
            </div>
          </div>
        </main>

        {/* ================= RIGHT AP SKILLS PANEL (356px) ================= */}
        <Shm72AnalysisPanel
          params={params}
          simTime={simTime}
          activeTab={activeSkillTab}
          onTabChange={setActiveSkillTab}
          onApplyPreset={handleApplyPreset}
        />
      </div>

      {/* ================= CED TOPIC 7.2 REFERENCE MODAL ================= */}
      {showCedModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="AP Physics C Topic 7.2 Course Requirements"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="max-h-[86vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-emerald-500/35 bg-[var(--surface-elevated)] p-6 text-emerald-50 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-emerald-500/20 pb-4">
              <div>
                <div className="text-[11px] font-bold tracking-[0.14em] text-emerald-400 uppercase">
                  {TOPIC_7_2_CED.pageRef}
                </div>
                <h2 className="mt-1 text-xl font-bold text-emerald-50">
                  Topic {TOPIC_7_2_CED.topicCode}: {TOPIC_7_2_CED.topicTitle}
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
                  Learning Objective {TOPIC_7_2_CED.learningObjective.code}
                </div>
                <p className="mt-1 text-sm font-medium text-emerald-50">
                  {TOPIC_7_2_CED.learningObjective.text}
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
                  Essential Knowledge
                </div>
                {TOPIC_7_2_CED.essentialKnowledge.map((ek) => (
                  <div
                    key={ek.code}
                    className="rounded-xl border border-emerald-500/20 bg-[var(--surface-canvas)] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-emerald-300">
                        {ek.code}
                      </span>
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-xs font-semibold text-emerald-100">
                        {ek.formula}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/85">
                      {ek.text}
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
                  Suggested AP Science Practices
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {TOPIC_7_2_CED.suggestedSkills.map((sk) => (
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

// ---------------------------------------------------------------------------
// Reusable Accessible Control Primitives
// ---------------------------------------------------------------------------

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
          {Number.isInteger(step) ? value.toFixed(0) : value.toFixed(2)} {unit}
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

function MiniScaleButtons({
  label,
  value,
  onChange,
}: {
  label: string;
  value: ScaleFactorOption;
  onChange: (v: ScaleFactorOption) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="text-[10.5px] font-medium text-amber-100/90">{label}</div>
      <div className="grid grid-cols-5 gap-1">
        {SCALE_FACTOR_OPTIONS.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`rounded border py-1 font-mono text-[10px] font-semibold transition-colors cursor-pointer ${
              value === opt
                ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                : 'border-amber-500/20 bg-[var(--surface-canvas)] text-amber-200/65 hover:border-amber-400/40'
            }`}
          >
            {opt}×
          </button>
        ))}
      </div>
    </div>
  );
}

function PlanetSelector({
  planetId,
  gravity,
  onSelectPlanet,
  onCustomGravity,
}: {
  planetId: Shm72Params['planetId'];
  gravity: number;
  onSelectPlanet: (
    id: Exclude<Shm72Params['planetId'], 'custom'>,
    g: number
  ) => void;
  onCustomGravity: (g: number) => void;
}) {
  return (
    <div className="space-y-2 border-t border-emerald-500/15 pt-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className="flex items-center gap-1 font-medium text-emerald-100">
          <Globe className="h-3.5 w-3.5 text-emerald-400" />
          <span>Gravitational Field g</span>
        </span>
        <span className="font-mono font-semibold text-emerald-300 tabular-nums">
          {gravity.toFixed(2)} m/s²
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1">
        {PLANET_PRESETS.map((planet) => (
          <button
            key={planet.id}
            type="button"
            onClick={() => onSelectPlanet(planet.id, planet.gravity)}
            className={`rounded-md border px-2 py-1 text-left transition-colors cursor-pointer ${
              planetId === planet.id
                ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-50'
                : 'border-emerald-500/15 bg-[var(--surface-canvas)] text-emerald-200/70 hover:border-emerald-400/40'
            }`}
          >
            <div className="flex items-center justify-between text-[10.5px] font-semibold">
              <span>{planet.name}</span>
              <span className="font-mono text-[9.5px] text-emerald-300">
                {planet.gravity}
              </span>
            </div>
          </button>
        ))}
      </div>

      <input
        aria-label="Custom Gravitational Field g"
        type="range"
        min={1.0}
        max={25.0}
        step={0.05}
        value={gravity}
        onChange={(e) => onCustomGravity(parseFloat(e.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-emerald-950 accent-emerald-400"
      />
    </div>
  );
}
