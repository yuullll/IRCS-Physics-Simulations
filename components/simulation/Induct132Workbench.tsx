'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Compass,
  Orbit,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Sliders,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_INDUCT132_PARAMS,
  computeInduct132State,
  type BWaveformId,
  type Induct132Mode,
  type Induct132Params,
  type MotionalSubModeId,
} from '@/lib/physics/induct-13-2';
import { Induct132Viewport } from './induct132/Induct132Viewport';
import { Induct132AnalysisPanel } from './induct132/Induct132AnalysisPanel';
import { MathText } from './unit13/MathText';

export interface Induct132WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
}

export function Induct132Workbench({
  externalViewMode = '3d',
  onViewModeChange,
}: Induct132WorkbenchProps) {
  const [params, setParams] = useState<Induct132Params>(DEFAULT_INDUCT132_PARAMS);

  useSceneSnapshotBridge(
    'induct132',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetSimNonce, setResetSimNonce] = useState<number>(0);

  const result = useMemo(() => computeInduct132State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof Induct132Params>(key: K, value: Induct132Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  // Smooth continuous time advancement for time-varying B(t) and motional rails/generator modes
  useEffect(() => {
    if (!params.isPlaying || (params.mode !== 'changing_b_coil' && params.mode !== 'motional_rails')) {
      return;
    }
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      rafId = requestAnimationFrame(step);
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      setParams((prev) => ({
        ...prev,
        simTimeSec: Number(((prev.simTimeSec + dt * 0.65) % 1000).toFixed(3)),
      }));
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [params.isPlaying, params.mode]);

  const handleReset = useCallback(() => {
    setParams((prev) => ({
      ...DEFAULT_INDUCT132_PARAMS,
      mode: prev.mode,
    }));
    setResetSimNonce((n) => n + 1);
  }, []);

  const proofPills = useMemo(() => {
    if (params.mode === 'changing_b_coil') {
      const cb = result.changingB;
      return [
        { label: 'B(t)', value: `${cb.bNowMT.toFixed(1)} mT`, tone: 'text-sky-300' },
        { label: 'ℰ = −NdΦ/dt', value: `${cb.emfMilliV > 0 ? '+' : ''}${cb.emfMilliV.toFixed(2)} mV`, tone: 'text-amber-300' },
        { label: 'I_ind', value: `${cb.currentMilliA.toFixed(1)} mA (${cb.inducedCurrentDir})`, tone: cb.currentMilliA >= 0 ? 'text-emerald-300' : 'text-rose-300' },
        { label: 'Lenz B_ind', value: cb.inducedBDir, tone: 'text-cyan-300' },
      ];
    }
    if (params.mode === 'motional_rails') {
      const mt = result.motional;
      return [
        { label: 'ℰ', value: `${mt.emfMilliV > 0 ? '+' : ''}${mt.emfMilliV.toFixed(1)} mV`, tone: 'text-amber-300' },
        { label: 'I_ind', value: `${mt.currentMilliA.toFixed(1)} mA`, tone: 'text-emerald-300' },
        {
          label: mt.subMode === 'sliding_bar' ? 'F_brake' : 'Peak ℰ_max',
          value:
            mt.subMode === 'sliding_bar'
              ? `${mt.brakingForceMilliN.toFixed(2)} mN`
              : `${mt.emfPeakMilliV.toFixed(1)} mV`,
          tone: 'text-rose-300',
        },
        { label: 'P_mech ≡ P_elec', value: `${mt.elecPowerMilliW.toFixed(2)} mW`, tone: 'text-cyan-300' },
      ];
    }
    if (params.mode === 'induced_efield') {
      const ie = result.inducedE;
      return [
        { label: 'Region', value: ie.isInside ? 'Inside (r ≤ R)' : 'Outside (B=0!)', tone: 'text-sky-300' },
        { label: '|E_ind(r)|', value: `${Math.abs(ie.eFieldVPerM).toFixed(3)} V/m`, tone: 'text-amber-300' },
        { label: '∮ \\vec{E}·d\\vec{ℓ}', value: `${ie.circulationCheckMilliV.toFixed(2)} mV`, tone: 'text-cyan-300' },
        { label: '−dΦ_B/dt', value: `${ie.emfAroundLoopMilliV.toFixed(2)} mV`, tone: 'text-emerald-300' },
      ];
    }
    const ew = result.emWave;
    return [
      { label: 'c = 1/√(ε₀μ₀)', value: `${(ew.cVacuumMs / 1e8).toFixed(3)}×10⁸ m/s`, tone: 'text-emerald-300' },
      { label: 'v = c/n', value: `${(ew.vMediumMs / 1e8).toFixed(3)}×10⁸ m/s`, tone: 'text-sky-300' },
      { label: 'Index n', value: `${params.mediumIndexN.toFixed(2)}`, tone: 'text-amber-300' },
      { label: 'Boundary', value: 'Conceptual Only', tone: 'text-purple-300' },
    ];
  }, [params.mode, params.mediumIndexN, result]);

  return (
    <div
      data-testid="induct132-workbench"
      className="w-full h-full flex flex-col bg-[var(--surface-canvas)] text-slate-100 pt-[70px] overflow-hidden select-none"
    >
      {/* Top Workbench Header + Proof Strip */}
      <header className="shrink-0 px-4 py-2 bg-[var(--surface-elevated)]/95 border-b border-sky-500/25 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/35 text-[10px] font-mono font-bold text-sky-300">
              13.2
            </span>
            <h1 className="text-sm font-bold tracking-tight text-white truncate">
              Electromagnetic Induction
            </h1>
          </div>
          <div className="hidden xl:flex items-center rounded-lg bg-[var(--surface-canvas)] border border-sky-500/25 px-2.5 py-1 text-sky-200 text-xs">
            <MathFormula formulaKey="sim-induct132-header" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {proofPills.map((pill) => (
            <div
              key={pill.label}
              className="flex items-center gap-1.5 rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20 px-2.5 py-1 text-[11px]"
            >
              <span className="text-slate-400"><MathText text={pill.label} />:</span>
              <span className={`font-mono font-semibold tabular-nums ${pill.tone}`}>
                <MathText text={pill.value} />
              </span>
            </div>
          ))}
          <button
            onClick={() => setShowCedModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 px-2.5 py-1 text-[11px] font-semibold text-sky-200 transition"
          >
            <BookOpen className="w-3.5 h-3.5" />
            CED 13.2
          </button>
        </div>
      </header>

      {/* Main 3-Column Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* LEFT CONTROLS DOCK */}
        <aside className="w-[300px] shrink-0 h-full overflow-y-auto bg-[var(--surface-elevated)]/95 border-r border-sky-500/25 p-3 space-y-3">
          {/* Mode Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
                Lab Mode
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => updateParam('isPlaying', !params.isPlaying)}
                  className="p-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-200 transition"
                  title={params.isPlaying ? 'Pause simulation' : 'Play simulation'}
                >
                  {params.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={handleReset}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition"
                  title="Reset parameters"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'changing_b_coil', label: 'Changing B(t)', sub: 'Faraday & Lenz', icon: Activity },
                  { id: 'motional_rails', label: 'Rails & AC Gen', sub: 'Motional dA/dt', icon: Sliders },
                  { id: 'induced_efield', label: 'Induced \\vec{E}(r)', sub: 'Maxwell #3 Loop', icon: Orbit },
                  { id: 'em_wave_maxwell', label: 'EM Wave & c', sub: 'Wave Speed c', icon: Radio },
                ] as { id: Induct132Mode; label: string; sub: string; icon: React.ComponentType<{ className?: string }> }[]
              ).map((m) => {
                const Icon = m.icon;
                const active = params.mode === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => updateParam('mode', m.id)}
                    className={`rounded-xl p-2 text-left border transition ${
                      active
                        ? 'bg-sky-500/20 border-sky-400/55 text-white shadow-sm'
                        : 'bg-white/[0.02] border-white/10 text-slate-400 hover:bg-white/[0.05] hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-sky-300' : 'text-slate-500'}`} />
                      <span className="truncate"><MathText text={m.label} /></span>
                    </div>
                    <div className="text-[9.5px] text-sky-300/80 mt-0.5 truncate"><MathText text={m.sub} /></div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* MODE 1 CONTROLS: CHANGING B(t) COIL */}
          {params.mode === 'changing_b_coil' && (
            <div className="space-y-3 border-t border-white/10 pt-3 text-[11px]">
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Magnetic Field Waveform B(t)
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'ramp_trapezoid', label: 'Trapezoid' },
                      { id: 'sinusoidal', label: 'Sinusoid' },
                      { id: 'exponential_decay', label: 'Exp Decay' },
                    ] as { id: BWaveformId; label: string }[]
                  ).map((wf) => (
                    <button
                      key={wf.id}
                      onClick={() => updateParam('waveform', wf.id)}
                      className={`rounded-lg py-1.5 text-[10px] font-semibold border transition ${
                        params.waveform === wf.id
                          ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-100'
                          : 'bg-[var(--surface-canvas)] border-white/10 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {wf.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Scrub Time t</span>
                  <span className="font-mono text-amber-300">{result.changingB.tSec.toFixed(2)} s</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={params.waveformPeriodSec}
                  step={0.05}
                  value={result.changingB.tSec}
                  onChange={(e) => {
                    updateParam('isPlaying', false);
                    updateParam('simTimeSec', Number(e.target.value));
                  }}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Number of Turns N</span>
                  <span className="font-mono text-cyan-300">{params.coilTurnsN} loops</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={60}
                  step={1}
                  value={params.coilTurnsN}
                  onChange={(e) => updateParam('coilTurnsN', Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Peak Field B₀</span>
                  <span className="font-mono text-sky-300">{params.peakFieldMT} mT</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={200}
                  step={10}
                  value={params.peakFieldMT}
                  onChange={(e) => updateParam('peakFieldMT', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Coil Radius R</span>
                  <span className="font-mono text-sky-300">{params.coilRadiusCm.toFixed(1)} cm</span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={12}
                  step={0.5}
                  value={params.coilRadiusCm}
                  onChange={(e) => updateParam('coilRadiusCm', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Coil Resistance <i>R</i></span>
                  <span className="font-mono text-emerald-300">{params.coilResistanceOhm.toFixed(1)} Ω</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={20}
                  step={0.5}
                  value={params.coilResistanceOhm}
                  onChange={(e) => updateParam('coilResistanceOhm', Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </label>
            </div>
          )}

          {/* MODE 2 CONTROLS: MOTIONAL RAILS & AC GENERATOR */}
          {params.mode === 'motional_rails' && (
            <div className="space-y-3 border-t border-white/10 pt-3 text-[11px]">
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'sliding_bar', label: 'Sliding Rail Rod' },
                    { id: 'ac_generator', label: 'AC Generator' },
                  ] as { id: MotionalSubModeId; label: string }[]
                ).map((sm) => (
                  <button
                    key={sm.id}
                    onClick={() => updateParam('motionalSubMode', sm.id)}
                    className={`rounded-lg py-1.5 text-[10.5px] font-semibold border transition ${
                      params.motionalSubMode === sm.id
                        ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-100'
                        : 'bg-[var(--surface-canvas)] border-white/10 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {sm.label}
                  </button>
                ))}
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Magnetic Field B (+⊙ / −⊗)</span>
                  <span className="font-mono text-sky-300">{params.railFieldMT} mT</span>
                </div>
                <input
                  type="range"
                  min={-200}
                  max={200}
                  step={10}
                  value={params.railFieldMT}
                  onChange={(e) => updateParam('railFieldMT', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">
                    {params.motionalSubMode === 'sliding_bar' ? 'Rail Separation ℓ' : 'Square Coil Side ℓ'}
                  </span>
                  <span className="font-mono text-cyan-300">{params.railLengthCm} cm</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={40}
                  step={1}
                  value={params.railLengthCm}
                  onChange={(e) => updateParam('railLengthCm', Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </label>

              {params.motionalSubMode === 'sliding_bar' ? (
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Rod Velocity v</span>
                    <span className="font-mono text-emerald-300">{params.barVelocityMs > 0 ? '+' : ''}{params.barVelocityMs.toFixed(1)} m/s</span>
                  </div>
                  <input
                    type="range"
                    min={-6}
                    max={6}
                    step={0.5}
                    value={params.barVelocityMs}
                    onChange={(e) => updateParam('barVelocityMs', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>
              ) : (
                <>
                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Angular Speed ω</span>
                      <span className="font-mono text-emerald-300">{params.genOmegaRadS.toFixed(1)} rad/s</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      step={0.5}
                      value={params.genOmegaRadS}
                      onChange={(e) => updateParam('genOmegaRadS', Number(e.target.value))}
                      className="w-full accent-emerald-400"
                    />
                  </label>
                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Coil Turns N</span>
                      <span className="font-mono text-amber-300">{params.genTurnsN}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={50}
                      step={1}
                      value={params.genTurnsN}
                      onChange={(e) => updateParam('genTurnsN', Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </label>
                </>
              )}

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Load Resistance R</span>
                  <span className="font-mono text-amber-300">{params.railResistanceOhm.toFixed(1)} Ω</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={20}
                  step={0.5}
                  value={params.railResistanceOhm}
                  onChange={(e) => updateParam('railResistanceOhm', Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </label>
            </div>
          )}

          {/* MODE 3 CONTROLS: MAXWELL #3 INDUCED E FIELD */}
          {params.mode === 'induced_efield' && (
            <div className="space-y-3 border-t border-white/10 pt-3 text-[11px]">
              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Rate dB/dt (+⊙ / −⊗)</span>
                  <span className="font-mono text-amber-300">{params.dBdtTPerS > 0 ? '+' : ''}{params.dBdtTPerS.toFixed(1)} T/s</span>
                </div>
                <input
                  type="range"
                  min={-40}
                  max={40}
                  step={1}
                  value={params.dBdtTPerS}
                  onChange={(e) => updateParam('dBdtTPerS', Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Solenoid Radius R</span>
                  <span className="font-mono text-sky-300">{params.solRegionRadiusCm.toFixed(1)} cm</span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={9}
                  step={0.5}
                  value={params.solRegionRadiusCm}
                  onChange={(e) => updateParam('solRegionRadiusCm', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Probe Loop Radius r</span>
                  <span className="font-mono text-cyan-300">{params.probeRadiusCm.toFixed(1)} cm</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={14.5}
                  step={0.5}
                  value={params.probeRadiusCm}
                  onChange={(e) => updateParam('probeRadiusCm', Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </label>

              <div className="grid grid-cols-3 gap-1">
                {[
                  { label: 'r = ½R', val: params.solRegionRadiusCm * 0.5 },
                  { label: 'r = R', val: params.solRegionRadiusCm },
                  { label: 'r = 2R', val: Math.min(14.5, params.solRegionRadiusCm * 2) },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    onClick={() => updateParam('probeRadiusCm', Number(btn.val.toFixed(1)))}
                    className="rounded-lg bg-[var(--surface-canvas)] hover:bg-sky-500/15 border border-white/10 py-1 text-[10px] font-mono text-cyan-200 transition"
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* MODE 4 CONTROLS: EM WAVE & c = 1/√(ε₀μ₀) */}
          {params.mode === 'em_wave_maxwell' && (
            <div className="space-y-3 border-t border-white/10 pt-3 text-[11px]">
              <div className="rounded-lg bg-amber-500/10 border border-amber-400/30 p-2 text-[10.5px] text-amber-200 leading-relaxed">
                <strong>CED Boundary (p. 103):</strong> Mathematical derivation of c = 1/√(ε₀μ₀) from Maxwell’s equations is <em>not</em> expected on the AP Exam — shown here as an application of electromagnetic induction.
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Wave Frequency Scale</span>
                  <span className="font-mono text-sky-300">{params.waveFreqScale.toFixed(1)}×</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.4}
                  step={0.1}
                  value={params.waveFreqScale}
                  onChange={(e) => updateParam('waveFreqScale', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300"><MathText text="Medium Index n = √(κ μ_r)" /></span>
                  <span className="font-mono text-amber-300">{params.mediumIndexN.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={2.4}
                  step={0.05}
                  value={params.mediumIndexN}
                  onChange={(e) => updateParam('mediumIndexN', Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </label>

              <div className="grid grid-cols-3 gap-1">
                {[
                  { label: 'Vacuum (1.0)', val: 1.0 },
                  { label: 'Glass (1.5)', val: 1.5 },
                  { label: 'Diamond (2.4)', val: 2.4 },
                ].map((m) => (
                  <button
                    key={m.label}
                    onClick={() => updateParam('mediumIndexN', m.val)}
                    className="rounded-lg bg-[var(--surface-canvas)] hover:bg-sky-500/15 border border-white/10 py-1 text-[9.5px] font-mono text-sky-200 transition"
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Visual Overlay Toggles */}
          <div className="border-t border-white/10 pt-3 space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Visual Overlays
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => updateParam('showInducedB', !params.showInducedB)}
                className={`rounded-lg py-1.5 text-[10.5px] font-medium border transition ${
                  params.showInducedB
                    ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                    : 'bg-[var(--surface-canvas)] border-white/10 text-slate-500'
                }`}
              >
                <MathText text="Lenz \vec{B}_ind" />
              </button>
              <button
                onClick={() => updateParam('showLenzArrows', !params.showLenzArrows)}
                className={`rounded-lg py-1.5 text-[10.5px] font-medium border transition ${
                  params.showLenzArrows
                    ? 'bg-rose-500/20 border-rose-400/40 text-rose-200'
                    : 'bg-[var(--surface-canvas)] border-white/10 text-slate-500'
                }`}
              >
                <MathText text="Brake \vec{F}_B" />
              </button>
            </div>
          </div>
        </aside>

        {/* CENTER 3D / 2D VIEWPORT */}
        <main className="flex-1 min-w-0 h-full relative">
          <Induct132Viewport
            params={params}
            result={result}
            viewMode={externalViewMode}
            onViewModeChange={onViewModeChange}
            resetSimNonce={resetSimNonce}
          />
        </main>

        {/* RIGHT 5-SKILL AP ANALYSIS PANEL */}
        <Induct132AnalysisPanel params={params} result={result} />
      </div>

      {/* BOTTOM DYNAMIC EK INSIGHT BAR */}
      <footer className="shrink-0 px-4 py-2 bg-[var(--surface-elevated)]/95 border-t border-sky-500/25 flex items-center gap-3 text-xs">
        <span className="shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/35 text-[10px] font-mono font-bold text-sky-300">
          <Compass className="w-3 h-3" />
          {result.activeEkBadge}
        </span>
        <p className="text-slate-200 truncate"><MathText text={result.activeInsight} /></p>
      </footer>

      {/* CED 13.2 COURSE REQUIREMENTS MODAL */}
      {showCedModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[var(--surface-elevated)] border border-sky-500/35 shadow-2xl p-6 space-y-4 text-xs text-slate-200">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-sky-400">
                  AP Physics C: Electricity &amp; Magnetism · Course Framework V.1 (pp. 102–103)
                </div>
                <h2 className="text-lg font-bold text-white mt-0.5">Topic 13.2: Electromagnetic Induction</h2>
              </div>
              <button
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 leading-relaxed">
              <div className="rounded-xl bg-sky-950/40 border border-sky-500/25 p-3">
                <div className="font-mono text-[10px] text-sky-300 uppercase">Learning Objective 13.2.A</div>
                <p className="mt-0.5 text-slate-100">
                  Describe the induced electric potential difference resulting from a change in magnetic flux.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="font-mono text-[10px] text-cyan-300 uppercase">Essential Knowledge</div>
                <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                  <li><strong>13.2.A.1:</strong> <MathText text="Faraday’s law: ℰ = −dΦ_B/dt = −d(\vec{B}·\vec{A})/dt." /></li>
                  <li><strong>13.2.A.1.i–iii:</strong> <MathText text="Constant area (ℰ = −A dB_⊥/dt), constant field (ℰ = −B dA_⊥/dt), and multi-turn solenoid |ℰ_sol| = N |dΦ_B/dt|." /></li>
                  <li><strong>13.2.A.2.i–ii:</strong> Lenz’s law &amp; right-hand rule: induced emf drives current creating a magnetic field opposing the <em>change</em> in magnetic flux.</li>
                  <li><strong>13.2.A.3:</strong> <MathText text="Maxwell’s third equation: ℰ = ∮ \vec{E}·d\vec{ℓ} = −dΦ_B/dt links changing magnetic flux to an induced non-conservative electric field." /></li>
                  <li><strong>13.2.A.4:</strong> <MathText text="Maxwell’s equations show EM waves travel in free space at c = 1/√(ε_0 μ_0)." /></li>
                </ul>
              </div>

              <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-3">
                <div className="font-mono text-[10px] text-amber-300 uppercase">Boundary Statement (p. 103)</div>
                <p className="mt-1 text-[11px] text-amber-100/90">
                  AP Physics C: Electricity &amp; Magnetism does not expect students to mathematically derive the speed of light in free space from Maxwell’s equations; it is included solely to connect to further applications and phenomena.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] font-mono text-slate-400 mr-1">Suggested AP Skills:</span>
                {['1.B Quantitative Graphs', '2.A Symbolic Derivations', '2.C Compare Scenarios', '3.A Experimental Procedures', '3.C Justify Claims'].map((s) => (
                  <span
                    key={s}
                    className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[10px] font-mono text-sky-200"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
