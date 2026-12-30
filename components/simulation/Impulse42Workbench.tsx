'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  Compass,
  Eye,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Scale,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  COMPARE_TOTAL_WINDOW_S,
  DEFAULT_IMPULSE_42_PARAMS,
  ForcePulseProfile,
  INITIAL_IMPULSE_TRIALS_42,
  Impulse42Mode,
  Impulse42Params,
  ImpulseTrialPoint,
  TOTAL_SIM_WINDOW_S,
  evaluateImpulse42,
} from '@/lib/physics/impulse-momentum-4-2';
import { Impulse42Viewport } from './impulse42/Impulse42Viewport';
import {
  Impulse42AnalysisPanel,
  Impulse42Tab,
} from './impulse42/Impulse42AnalysisPanel';

interface Impulse42WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onToast?: (msg: string) => void;
}

export const Impulse42Workbench: React.FC<Impulse42WorkbenchProps> = ({
  externalViewMode = '3d',
  onToast,
}) => {
  const [params, setParams] = useState<Impulse42Params>(DEFAULT_IMPULSE_42_PARAMS);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<Impulse42Tab>('1C');
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [trials, setTrials] = useState<ImpulseTrialPoint[]>(INITIAL_IMPULSE_TRIALS_42);

  useSceneSnapshotBridge(
    'impulse42',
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
  const lastFrameRef = useRef<number | null>(null);

  const evaluation = useMemo(() => evaluateImpulse42(params), [params]);

  // Continuous physics animation loop across all 4 Topic 4.2 apparatuses
  useEffect(() => {
    if (!isPlaying) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    const step = (now: number) => {
      if (lastFrameRef.current === null) lastFrameRef.current = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      setParams(prev => {
        if (prev.mode === 'force_integral') {
          let nextT = prev.simTimeS + dt * 0.55;
          if (nextT > TOTAL_SIM_WINDOW_S) nextT = 0;
          return { ...prev, simTimeS: nextT };
        }
        if (prev.mode === 'vector_impulse') {
          let nextT = prev.vecAnimT + dt * 0.34;
          if (nextT > 1.0) nextT = 0;
          return { ...prev, vecAnimT: nextT };
        }
        if (prev.mode === 'cushion_compare') {
          let nextT = prev.compareTimeS + dt * 0.48;
          if (nextT > COMPARE_TOTAL_WINDOW_S) nextT = 0;
          return { ...prev, compareTimeS: nextT };
        }
        // variable_mass
        let nextT = prev.varTimeS + dt * 0.65;
        if (nextT > prev.varDurationS) nextT = 0;
        return { ...prev, varTimeS: nextT };
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const handleModeChange = (mode: Impulse42Mode) => {
    setParams(prev => {
      if (mode === 'force_integral') {
        return {
          ...prev,
          mode,
          pulseProfile: 'triangular',
          massKg: 2.0,
          v0Ms: 2.0,
          peakForceN: 24.0,
          pulseStartS: 0.4,
          pulseDurationS: 1.2,
          simTimeS: 1.0,
        };
      }
      if (mode === 'vector_impulse') {
        return {
          ...prev,
          mode,
          vecMassKg: 2.0,
          vecV0Ms: 6.0,
          vecAngle0Deg: 0,
          vecVfMs: 6.0,
          vecAngleFDeg: 90,
          vecContactS: 0.1,
          vecAnimT: 0.5,
        };
      }
      if (mode === 'cushion_compare') {
        return {
          ...prev,
          mode,
          massAKg: 2.0,
          v0AMs: 6.0,
          restitutionA: 0.0,
          durationAS: 0.08,
          massBKg: 2.0,
          v0BMs: 6.0,
          restitutionB: 0.0,
          durationBS: 0.4,
          compareTimeS: 0.65,
        };
      }
      return {
        ...prev,
        mode: 'variable_mass',
        baseMassKg: 2.0,
        dmDtKgS: 3.0,
        constVelMs: 4.0,
        varDurationS: 4.0,
        varTimeS: 2.0,
      };
    });
  };

  const handleReset = () => {
    handleModeChange(params.mode);
  };

  const handleApplyPreset = (preset: Partial<Impulse42Params>) => {
    setParams(prev => ({
      ...prev,
      ...preset,
    }));
    onToast?.('Applied 3.C verification scenario to 3D Lab');
  };

  const handlePlotCurrentTrial = () => {
    let tr: ImpulseTrialPoint;
    if (params.mode === 'force_integral') {
      const s = evaluation.integral;
      tr = {
        id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        mode: 'force_integral',
        label: `t=${s.simTimeS.toFixed(2)}s (${s.profile.slice(0, 3)})`,
        xPrimary: s.simTimeS,
        yPrimary: s.fNowN,
        xSecondary: s.simTimeS,
        ySecondary: s.pNowKgMs,
        xTertiary: s.simTimeS,
        yTertiary: s.vNowMs,
      };
    } else if (params.mode === 'vector_impulse') {
      const v = evaluation.vector;
      tr = {
        id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        mode: 'vector_impulse',
        label: `|J|=${v.jMag.toFixed(1)}, θ=${v.jAngleDeg.toFixed(0)}°`,
        xPrimary: v.pfx,
        yPrimary: v.pfy,
        xSecondary: v.contactS * 0.5,
        ySecondary: v.fAvgX * (Math.PI / 2),
        xTertiary: v.contactS,
        yTertiary: v.pfx,
      };
    } else if (params.mode === 'cushion_compare') {
      const c = evaluation.cushion;
      tr = {
        id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        mode: 'cushion_compare',
        label: `t=${params.compareTimeS.toFixed(2)}s`,
        xPrimary: params.compareTimeS,
        yPrimary: Math.abs(c.laneA.fNowN),
        xSecondary: params.compareTimeS,
        ySecondary: c.laneA.pNowKgMs,
        xTertiary: c.laneB.durationS,
        yTertiary: Math.abs(c.laneB.fAvgN),
      };
    } else {
      const vm = evaluation.varMass;
      tr = {
        id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        mode: 'variable_mass',
        label: `t=${vm.tNowS.toFixed(2)}s, dm/dt=${vm.dmDtKgS.toFixed(1)}`,
        xPrimary: vm.tNowS,
        yPrimary: vm.pNowKgMs,
        xSecondary: vm.dmDtKgS,
        ySecondary: vm.fNetN,
        xTertiary: vm.tNowS,
        yTertiary: vm.jNowNs,
      };
    }
    setTrials(prev => [...prev, tr]);
    setActiveTab('1C');
    onToast?.(`Plotted ${tr.label} onto 1.C graph`);
  };

  const handleClearTrials = () => {
    setTrials(prev => prev.filter(tr => tr.mode !== params.mode));
  };

  const modeButtons: Array<{
    id: Impulse42Mode;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'force_integral', label: '∫F(t)dt Area', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'vector_impulse', label: '2D Vector Δp', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'cushion_compare', label: 'Cushion 2.C', icon: <Scale className="w-3.5 h-3.5" /> },
    { id: 'variable_mass', label: 'dm/dt · v', icon: <Layers className="w-3.5 h-3.5" /> },
  ];

  const s = evaluation.integral;
  const v = evaluation.vector;
  const c = evaluation.cushion;
  const vm = evaluation.varMass;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)] select-none">
      {/* Full-Bleed Three.js 3D/2D Viewport */}
      <Impulse42Viewport
        params={params}
        evaluation={evaluation}
        viewMode={externalViewMode}
      />

      {/* Top-Center AP Curriculum Badge */}
      <div className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-2xl bg-[var(--surface-elevated)]/92 border border-emerald-500/30 shadow-xl">
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400">
          4.2 Change in Momentum &amp; Impulse
        </span>
        <span className="text-slate-600">·</span>
        <MathFormula formulaKey="sim-impulse42-header" className="text-emerald-200 text-xs" />
        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="ml-1 px-2.5 py-0.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-[10px] font-mono font-bold flex items-center gap-1 transition cursor-pointer"
        >
          <BookOpen className="w-3 h-3" />
          <span>CED 4.2</span>
        </button>
      </div>

      {/* Left Floating Controls Dock */}
      <aside className="fixed left-3 top-[68px] z-20 w-[300px] max-h-[calc(100vh-146px)] bg-[var(--surface-elevated)]/92 border border-emerald-500/25 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-200">
        <div className="px-3.5 py-2.5 border-b border-emerald-500/20 bg-emerald-950/30 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
              Impulse–Momentum Controls
            </div>
            <div className="text-[11px] text-slate-300 font-semibold">
              J = ∫F_net dt = Δp · F_net = dp/dt
            </div>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
            {externalViewMode.toUpperCase()}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
          {/* 2x2 Mode Selector */}
          <div className="grid grid-cols-2 gap-1.5">
            {modeButtons.map(mb => (
              <button
                key={mb.id}
                type="button"
                onClick={() => handleModeChange(mb.id)}
                className={`px-2.5 py-2 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  params.mode === mb.id
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md font-bold'
                    : 'bg-slate-950/80 border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                {mb.icon}
                <span className="truncate">{mb.label}</span>
              </button>
            ))}
          </div>

          {/* Playback & Plot Action Row */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsPlaying(p => !p)}
              className={`flex-1 py-1.5 px-2.5 rounded-xl font-bold text-[11px] flex items-center justify-center gap-1.5 transition cursor-pointer ${
                isPlaying
                  ? 'bg-amber-500/20 border border-amber-400/40 text-amber-200 hover:bg-amber-500/30'
                  : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
              }`}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="py-1.5 px-2.5 rounded-xl bg-slate-950/80 border border-white/10 hover:bg-white/10 text-slate-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={handlePlotCurrentTrial}
              className="py-1.5 px-2.5 rounded-xl bg-sky-500/20 border border-sky-400/40 hover:bg-sky-500/30 text-sky-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Plot</span>
            </button>
          </div>

          {/* ============================================================== */}
          {/* MODE 1: FORCE-TIME INTEGRAL & p(t) SLOPE                       */}
          {/* ============================================================== */}
          {params.mode === 'force_integral' && (
            <div className="space-y-2.5 p-2.5 rounded-xl bg-slate-950/75 border border-white/10">
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase text-slate-400">
                  Net Force Pulse Profile F_net(t)
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {(
                    [
                      { id: 'constant', label: 'Constant Box' },
                      { id: 'triangular', label: 'Triangular' },
                      { id: 'sinusoidal', label: 'Half-Sine' },
                      { id: 'biphasic', label: 'Biphasic ±' },
                    ] as Array<{ id: ForcePulseProfile; label: string }>
                  ).map(pf => (
                    <button
                      key={pf.id}
                      type="button"
                      onClick={() =>
                        setParams(p => ({ ...p, pulseProfile: pf.id }))
                      }
                      className={`py-1 px-2 rounded-lg border text-[10px] font-mono cursor-pointer ${
                        params.pulseProfile === pf.id
                          ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200 font-bold'
                          : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {pf.label}
                    </button>
                  ))}
                </div>
              </div>

              <SliderRow
                label="Time Scrubber (t)"
                value={`${params.simTimeS.toFixed(2)} s`}
                min={0}
                max={TOTAL_SIM_WINDOW_S}
                step={0.02}
                num={params.simTimeS}
                accent="sky"
                onChange={val => {
                  setIsPlaying(false);
                  setParams(p => ({ ...p, simTimeS: val }));
                }}
              />
              <SliderRow
                label="Cart Mass (m)"
                value={`${params.massKg.toFixed(1)} kg`}
                min={0.5}
                max={10}
                step={0.5}
                num={params.massKg}
                accent="emerald"
                onChange={val => setParams(p => ({ ...p, massKg: val }))}
              />
              <SliderRow
                label="Initial Velocity (v₀)"
                value={`${params.v0Ms >= 0 ? '+' : ''}${params.v0Ms.toFixed(1)} m/s`}
                min={-8}
                max={8}
                step={0.5}
                num={params.v0Ms}
                accent="sky"
                onChange={val => setParams(p => ({ ...p, v0Ms: val }))}
              />
              <SliderRow
                label="Peak Force (F_peak)"
                value={`${params.peakForceN >= 0 ? '+' : ''}${params.peakForceN.toFixed(0)} N`}
                min={-40}
                max={40}
                step={2}
                num={params.peakForceN}
                accent="amber"
                onChange={val => setParams(p => ({ ...p, peakForceN: val }))}
              />
              <SliderRow
                label="Pulse Duration (Δt)"
                value={`${params.pulseDurationS.toFixed(2)} s`}
                min={0.2}
                max={1.8}
                step={0.1}
                num={params.pulseDurationS}
                accent="emerald"
                onChange={val => setParams(p => ({ ...p, pulseDurationS: val }))}
              />
            </div>
          )}

          {/* ============================================================== */}
          {/* MODE 2: 2D VECTOR IMPULSE & ALIGNMENT                          */}
          {/* ============================================================== */}
          {params.mode === 'vector_impulse' && (
            <div className="space-y-2.5 p-2.5 rounded-xl bg-slate-950/75 border border-white/10">
              <div className="text-[10px] font-mono uppercase text-slate-400">
                2D Deflection Presets
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setParams(p => ({
                      ...p,
                      vecV0Ms: 6,
                      vecAngle0Deg: 0,
                      vecVfMs: 6,
                      vecAngleFDeg: 90,
                    }))
                  }
                  className="py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-emerald-300 cursor-pointer"
                >
                  90° Turn
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setParams(p => ({
                      ...p,
                      vecV0Ms: 6,
                      vecAngle0Deg: 0,
                      vecVfMs: 6,
                      vecAngleFDeg: 180,
                    }))
                  }
                  className="py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-amber-300 cursor-pointer"
                >
                  180° Bounce
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setParams(p => ({
                      ...p,
                      vecV0Ms: 6,
                      vecAngle0Deg: 0,
                      vecVfMs: 0,
                      vecAngleFDeg: 0,
                    }))
                  }
                  className="py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-sky-300 cursor-pointer"
                >
                  Stick Stop
                </button>
              </div>

              <SliderRow
                label="Puck Mass (m)"
                value={`${params.vecMassKg.toFixed(1)} kg`}
                min={0.5}
                max={10}
                step={0.5}
                num={params.vecMassKg}
                accent="emerald"
                onChange={val => setParams(p => ({ ...p, vecMassKg: val }))}
              />
              <SliderRow
                label="Initial Speed |v₀|"
                value={`${params.vecV0Ms.toFixed(1)} m/s`}
                min={0}
                max={12}
                step={0.5}
                num={params.vecV0Ms}
                accent="sky"
                onChange={val => setParams(p => ({ ...p, vecV0Ms: val }))}
              />
              <SliderRow
                label="Initial Angle (θ₀)"
                value={`${params.vecAngle0Deg.toFixed(0)}°`}
                min={0}
                max={360}
                step={15}
                num={params.vecAngle0Deg}
                accent="sky"
                onChange={val => setParams(p => ({ ...p, vecAngle0Deg: val }))}
              />
              <SliderRow
                label="Final Speed |v_f|"
                value={`${params.vecVfMs.toFixed(1)} m/s`}
                min={0}
                max={12}
                step={0.5}
                num={params.vecVfMs}
                accent="emerald"
                onChange={val => setParams(p => ({ ...p, vecVfMs: val }))}
              />
              <SliderRow
                label="Final Angle (θ_f)"
                value={`${params.vecAngleFDeg.toFixed(0)}°`}
                min={0}
                max={360}
                step={15}
                num={params.vecAngleFDeg}
                accent="emerald"
                onChange={val => setParams(p => ({ ...p, vecAngleFDeg: val }))}
              />
              <SliderRow
                label="Contact Duration (Δt)"
                value={`${params.vecContactS.toFixed(2)} s`}
                min={0.02}
                max={0.5}
                step={0.02}
                num={params.vecContactS}
                accent="amber"
                onChange={val => setParams(p => ({ ...p, vecContactS: val }))}
              />
            </div>
          )}

          {/* ============================================================== */}
          {/* MODE 3: CUSHIONING VS. REBOUND COMPARATOR                      */}
          {/* ============================================================== */}
          {params.mode === 'cushion_compare' && (
            <div className="space-y-2.5 p-2.5 rounded-xl bg-slate-950/75 border border-white/10">
              <div className="text-[10px] font-mono uppercase text-slate-400">
                AP 2.C Impact Presets
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setParams(p => ({
                      ...p,
                      massAKg: 2,
                      v0AMs: 6,
                      restitutionA: 0,
                      durationAS: 0.08,
                      massBKg: 2,
                      v0BMs: 6,
                      restitutionB: 0,
                      durationBS: 0.4,
                    }))
                  }
                  className="py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-emerald-300 cursor-pointer"
                >
                  5× Cushion
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setParams(p => ({
                      ...p,
                      massAKg: 2,
                      v0AMs: 6,
                      restitutionA: 1.0,
                      durationAS: 0.18,
                      massBKg: 2,
                      v0BMs: 6,
                      restitutionB: 0.0,
                      durationBS: 0.18,
                    }))
                  }
                  className="py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-amber-300 cursor-pointer"
                >
                  Bounce/Stick
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setParams(p => ({
                      ...p,
                      massAKg: 2,
                      v0AMs: 6,
                      restitutionA: 0.5,
                      durationAS: 0.2,
                      massBKg: 4,
                      v0BMs: 6,
                      restitutionB: 0.5,
                      durationBS: 0.2,
                    }))
                  }
                  className="py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-sky-300 cursor-pointer"
                >
                  2× Mass B
                </button>
              </div>

              <SliderRow
                label="Impact Time Scrubber"
                value={`${params.compareTimeS.toFixed(2)} s`}
                min={0}
                max={COMPARE_TOTAL_WINDOW_S}
                step={0.02}
                num={params.compareTimeS}
                accent="sky"
                onChange={val => {
                  setIsPlaying(false);
                  setParams(p => ({ ...p, compareTimeS: val }));
                }}
              />

              <div className="p-2 rounded-lg bg-rose-950/20 border border-rose-500/25 space-y-1.5">
                <div className="text-[10px] font-mono font-bold text-rose-300">
                  LANE A (Rigid) · J_A = {c.laneA.jTotalNs.toFixed(1)} N·s
                </div>
                <SliderRow
                  label="Contact Δt_A"
                  value={`${params.durationAS.toFixed(2)} s`}
                  min={0.04}
                  max={0.8}
                  step={0.02}
                  num={params.durationAS}
                  accent="rose"
                  onChange={val => setParams(p => ({ ...p, durationAS: val }))}
                />
                <SliderRow
                  label="Bounce e_A (0=stick, 1=elastic)"
                  value={params.restitutionA.toFixed(1)}
                  min={0}
                  max={1}
                  step={0.1}
                  num={params.restitutionA}
                  accent="rose"
                  onChange={val => setParams(p => ({ ...p, restitutionA: val }))}
                />
              </div>

              <div className="p-2 rounded-lg bg-emerald-950/25 border border-emerald-500/25 space-y-1.5">
                <div className="text-[10px] font-mono font-bold text-emerald-300">
                  LANE B (Foam) · J_B = {c.laneB.jTotalNs.toFixed(1)} N·s
                </div>
                <SliderRow
                  label="Contact Δt_B"
                  value={`${params.durationBS.toFixed(2)} s`}
                  min={0.04}
                  max={0.8}
                  step={0.02}
                  num={params.durationBS}
                  accent="emerald"
                  onChange={val => setParams(p => ({ ...p, durationBS: val }))}
                />
                <SliderRow
                  label="Bounce e_B (0=stick, 1=elastic)"
                  value={params.restitutionB.toFixed(1)}
                  min={0}
                  max={1}
                  step={0.1}
                  num={params.restitutionB}
                  accent="emerald"
                  onChange={val => setParams(p => ({ ...p, restitutionB: val }))}
                />
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* MODE 4: VARIABLE-MASS CONSTANT-VELOCITY SYSTEM                 */}
          {/* ============================================================== */}
          {params.mode === 'variable_mass' && (
            <div className="space-y-2.5 p-2.5 rounded-xl bg-slate-950/75 border border-white/10">
              <SliderRow
                label="Elapsed Time (t)"
                value={`${params.varTimeS.toFixed(2)} s`}
                min={0}
                max={params.varDurationS}
                step={0.05}
                num={params.varTimeS}
                accent="sky"
                onChange={val => {
                  setIsPlaying(false);
                  setParams(p => ({ ...p, varTimeS: val }));
                }}
              />
              <SliderRow
                label="Initial Cart Mass (m₀)"
                value={`${params.baseMassKg.toFixed(1)} kg`}
                min={1}
                max={10}
                step={0.5}
                num={params.baseMassKg}
                accent="emerald"
                onChange={val => setParams(p => ({ ...p, baseMassKg: val }))}
              />
              <SliderRow
                label="Mass Intake Rate (dm/dt)"
                value={`${params.dmDtKgS.toFixed(1)} kg/s`}
                min={0.5}
                max={10}
                step={0.5}
                num={params.dmDtKgS}
                accent="amber"
                onChange={val => setParams(p => ({ ...p, dmDtKgS: val }))}
              />
              <SliderRow
                label="Constant Cruise Speed (v)"
                value={`${params.constVelMs.toFixed(1)} m/s`}
                min={0.5}
                max={12}
                step={0.5}
                num={params.constVelMs}
                accent="sky"
                onChange={val => setParams(p => ({ ...p, constVelMs: val }))}
              />
            </div>
          )}

          {/* ============================================================== */}
          {/* LIVE TELEMETRY GRID                                            */}
          {/* ============================================================== */}
          {params.mode === 'force_integral' && (
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
              <MetricTile label="IMPULSE J(t) = ∫F dt" value={`${s.jNowNs.toFixed(1)} N·s`} tone="emerald" />
              <MetricTile label="Δp = p(t) − p₀" value={`${(s.pNowKgMs - s.p0KgMs).toFixed(1)} kg·m/s`} tone="sky" />
              <MetricTile label="F_net(t) = dp/dt" value={`${s.fNowN.toFixed(1)} N`} tone="amber" />
              <MetricTile label="VELOCITY v(t)" value={`${s.vNowMs.toFixed(2)} m/s`} tone="slate" />
            </div>
          )}

          {params.mode === 'vector_impulse' && (
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
              <MetricTile label="|J| = |p_f − p₀|" value={`${v.jMag.toFixed(1)} N·s`} tone="amber" />
              <MetricTile label="ANGLE θ_J = θ_F" value={`${v.jAngleDeg.toFixed(1)}°`} tone="emerald" />
              <MetricTile label="|F_avg| = |J|/Δt" value={`${v.fAvgMag.toFixed(1)} N`} tone="rose" />
              <MetricTile label="SCALAR ΔK" value={`${v.deltaKJ.toFixed(1)} J`} tone="sky" />
            </div>
          )}

          {params.mode === 'cushion_compare' && (
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
              <MetricTile label="PEAK |F_A| vs |F_B|" value={`${Math.abs(c.laneA.fPeakN).toFixed(0)} vs ${Math.abs(c.laneB.fPeakN).toFixed(0)} N`} tone="rose" />
              <MetricTile label="PEAK RATIO B / A" value={`${c.fPeakRatioBtoA.toFixed(2)}×`} tone="emerald" />
              <MetricTile label="IMPULSE |J_A| / |J_B|" value={`${Math.abs(c.laneA.jTotalNs).toFixed(1)} / ${Math.abs(c.laneB.jTotalNs).toFixed(1)}`} tone="sky" />
              <MetricTile label="IMPULSE RATIO B / A" value={`${c.jRatioBtoA.toFixed(2)}×`} tone="amber" />
            </div>
          )}

          {params.mode === 'variable_mass' && (
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
              <MetricTile label="F_net = (dm/dt)v" value={`${vm.fNetN.toFixed(1)} N`} tone="amber" />
              <MetricTile label="ACCEL a = dv/dt" value={`${vm.accelMs2.toFixed(1)} m/s²`} tone="sky" />
              <MetricTile label="MASS m(t)" value={`${vm.mNowKg.toFixed(1)} kg`} tone="emerald" />
              <MetricTile label="J(t) = Δp(t)" value={`${vm.jNowNs.toFixed(1)} N·s`} tone="slate" />
            </div>
          )}

          {/* Visual Overlays */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setParams(p => ({ ...p, showVectors: !p.showVectors }))}
              className={`flex-1 py-1.5 px-1.5 rounded-xl border text-[10px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${
                params.showVectors
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-slate-950/70 border-white/10 text-slate-400'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>Vectors</span>
            </button>
            <button
              type="button"
              onClick={() => setParams(p => ({ ...p, showAreaRibbon: !p.showAreaRibbon }))}
              className={`flex-1 py-1.5 px-1.5 rounded-xl border text-[10px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${
                params.showAreaRibbon
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-slate-950/70 border-white/10 text-slate-400'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>∫F Area</span>
            </button>
            <button
              type="button"
              onClick={() => setParams(p => ({ ...p, showSlopeTangent: !p.showSlopeTangent }))}
              className={`flex-1 py-1.5 px-1.5 rounded-xl border text-[10px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${
                params.showSlopeTangent
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-slate-950/70 border-white/10 text-slate-400'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>dp/dt</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Right Floating Analysis Panel (Skills 1.C, 2.A, 2.C, 3.C) */}
      <Impulse42AnalysisPanel
        params={params}
        evaluation={evaluation}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        trials={trials}
        onPlotCurrentTrial={handlePlotCurrentTrial}
        onClearTrials={handleClearTrials}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Status & Vector Legend Bar */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[650px] px-4 py-2 rounded-2xl bg-[var(--surface-elevated)]/92 border border-emerald-500/25 shadow-xl flex flex-col items-center gap-1">
        <div className="text-[11px] text-slate-200 text-center leading-tight line-clamp-2">
          {evaluation.keyInsight}
        </div>
        <div className="flex items-center flex-wrap justify-center gap-3 text-[10px] font-mono text-slate-300">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />
            <span>p(t) / +Area J</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
            <span>F_net = dp/dt / J = Δp</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" />
            <span>p₀ / v</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400 inline-block" />
            <span>−Area / Rigid Wall F_peak</span>
          </span>
        </div>
      </div>

      {/* Official AP CED Topic 4.2 Modal */}
      {showCedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
          <div className="w-full max-w-2xl max-h-[85vh] bg-[var(--surface-elevated)] border border-emerald-500/35 rounded-3xl shadow-2xl overflow-hidden flex flex-col text-slate-200">
            <div className="px-6 py-4 border-b border-emerald-500/20 bg-emerald-950/35 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
                  AP Physics C: Mechanics · Unit 4 Course Framework (CED Pages 83–84)
                </div>
                <h2 className="text-base font-bold text-white">
                  Topic 4.2: Change in Momentum and Impulse — Course Requirements
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs leading-relaxed">
              {/* LO 4.2.A */}
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-emerald-500/25 space-y-2">
                <div className="text-[10px] font-mono uppercase font-bold text-emerald-400">
                  Learning Objective 4.2.A · Impulse Delivered to a System
                </div>
                <p className="text-slate-100 font-medium">
                  Describe the impulse delivered to an object or system.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <MathFormula formulaKey="sim-impulse42-dpdt" className="text-emerald-200 text-xs" />
                  <MathFormula formulaKey="sim-impulse42-integral" className="text-sky-200 text-xs" />
                </div>
                <div className="space-y-1.5 pt-1">
                  <CedRow code="4.2.A.1" text="The rate of change of a system’s momentum equals the net external force: F_net = dp/dt." />
                  <CedRow code="4.2.A.2" text="Impulse is the integral of force exerted over a time interval: J = ∫ F_net(t) dt." />
                  <CedRow code="4.2.A.3" text="Impulse is a vector quantity with the same direction as the net force exerted on the system." />
                  <CedRow code="4.2.A.4" text="Impulse equals the area under the curve of net external force F_net(t) versus time." />
                  <CedRow code="4.2.A.5" text="Net external force equals the slope of the momentum p(t) versus time graph." />
                </div>
              </div>

              {/* LO 4.2.B */}
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-amber-500/25 space-y-2">
                <div className="text-[10px] font-mono uppercase font-bold text-amber-400">
                  Learning Objective 4.2.B · Impulse–Momentum Theorem
                </div>
                <p className="text-slate-100 font-medium">
                  Describe the relationship between the impulse exerted on an object or system and
                  the change in momentum of the object or system.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <MathFormula formulaKey="sim-impulse42" className="text-amber-200 text-xs" />
                  <MathFormula formulaKey="sim-impulse42-varmass" className="text-emerald-200 text-xs" />
                </div>
                <div className="space-y-1.5 pt-1">
                  <CedRow code="4.2.B.1" text="Change in momentum is final minus initial momentum: Δp = p − p₀." />
                  <CedRow code="4.2.B.2.i" text="The impulse–momentum theorem equates impulse to momentum change: J = ∫ F_net(t) dt = Δp." />
                  <CedRow code="4.2.B.2.ii" text="For constant mass, Newton’s second law follows directly: F_net = dp/dt = m dv/dt = ma." />
                  <CedRow code="4.2.B.2.iii" text="For constant velocity with changing mass: F_net = dp/dt = (dm/dt) v." />
                </div>
              </div>

              {/* Suggested Skills */}
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-sky-500/25 space-y-2">
                <div className="text-[10px] font-mono uppercase font-bold text-sky-400">
                  Suggested Skills (AP Science Practices)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2 rounded-lg bg-white/[0.03] border border-white/10">
                    <strong className="text-emerald-300 font-mono">1.C:</strong> Create qualitative
                    sketches of graphs representing model features or system behavior.
                  </div>
                  <div className="p-2 rounded-lg bg-white/[0.03] border border-white/10">
                    <strong className="text-emerald-300 font-mono">2.A:</strong> Derive a symbolic
                    expression from known quantities along a logical mathematical pathway.
                  </div>
                  <div className="p-2 rounded-lg bg-white/[0.03] border border-white/10">
                    <strong className="text-emerald-300 font-mono">2.C:</strong> Compare physical
                    quantities between two or more scenarios or at different times.
                  </div>
                  <div className="p-2 rounded-lg bg-white/[0.03] border border-white/10">
                    <strong className="text-emerald-300 font-mono">3.C:</strong> Justify or support
                    a claim using evidence from experimental data or physical principles.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface SliderRowProps {
  label: string;
  value: string;
  min: number;
  max: number;
  step: number;
  num: number;
  accent?: 'emerald' | 'sky' | 'amber' | 'rose';
  onChange: (val: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  value,
  min,
  max,
  step,
  num,
  accent = 'emerald',
  onChange,
}) => {
  const accentClass =
    accent === 'sky'
      ? 'accent-sky-400'
      : accent === 'amber'
      ? 'accent-amber-400'
      : accent === 'rose'
      ? 'accent-rose-400'
      : 'accent-emerald-400';

  return (
    <div className="space-y-0.5">
      <div className="flex items-center justify-between text-[10.5px]">
        <span className="text-slate-300 font-medium">{label}</span>
        <span className="font-mono font-bold text-white">{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={num}
        onChange={e => onChange(parseFloat(e.target.value))}
        className={`w-full h-1.5 rounded-lg bg-slate-800 cursor-pointer ${accentClass}`}
      />
    </div>
  );
};

const MetricTile: React.FC<{
  label: string;
  value: string;
  tone: 'emerald' | 'amber' | 'sky' | 'rose' | 'slate';
}> = ({ label, value, tone }) => {
  const textTone =
    tone === 'emerald'
      ? 'text-emerald-300'
      : tone === 'amber'
      ? 'text-amber-300'
      : tone === 'sky'
      ? 'text-sky-300'
      : tone === 'rose'
      ? 'text-rose-300'
      : 'text-slate-200';
  return (
    <div className="rounded-xl bg-black/35 border border-white/10 px-2 py-1.5">
      <div className="text-[9px] text-slate-400 leading-none mb-1">{label}</div>
      <div className={`font-mono font-bold text-[11px] leading-tight ${textTone}`}>{value}</div>
    </div>
  );
};

const CedRow: React.FC<{ code: string; text: string }> = ({ code, text }) => (
  <div className="flex items-start gap-2 rounded-xl bg-white/[0.03] border border-white/10 px-3 py-1.5">
    <span className="font-mono text-[10px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 rounded-md px-1.5 py-0.5 shrink-0">
      {code}
    </span>
    <span className="leading-snug text-slate-300">{text}</span>
  </div>
);
