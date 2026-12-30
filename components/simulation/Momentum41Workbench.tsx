'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowRightLeft,
  BookOpen,
  Compass,
  Eye,
  Flame,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  X,
  Zap,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_MOMENTUM41_PARAMS,
  Momentum41Mode,
  Momentum41Params,
  Momentum41Trial,
  ObjectModelView,
  evaluateMomentum41,
} from '@/lib/physics/linear-momentum-4-1';
import { Momentum41Viewport } from './momentum41/Momentum41Viewport';
import { Momentum41AnalysisPanel } from './momentum41/Momentum41AnalysisPanel';

interface Momentum41WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
}

export const Momentum41Workbench: React.FC<Momentum41WorkbenchProps> = ({
  externalViewMode = '3d',
}) => {
  const [params, setParams] = useState<Momentum41Params>(DEFAULT_MOMENTUM41_PARAMS);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [trials, setTrials] = useState<Momentum41Trial[]>([]);

  useSceneSnapshotBridge(
    'momentum41',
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

  const evaluation = useMemo(() => evaluateMomentum41(params), [params]);

  // Continuous physics playback loop across all 4 Topic 4.1 modes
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
        if (prev.mode === 'vector_lab') {
          const nextT = (prev.vectorTimeS + dt * 0.65) % 3.2;
          return { ...prev, vectorTimeS: nextT };
        }
        if (prev.mode === 'collision_model') {
          let nextT = prev.collElapsedS + dt * 0.78;
          if (nextT > 3.6) nextT = 0;
          return { ...prev, collElapsedS: nextT };
        }
        if (prev.mode === 'object_model') {
          let nextT = prev.objElapsedS + dt * 0.78;
          if (nextT > 3.6) nextT = 0;
          return { ...prev, objElapsedS: nextT };
        }
        let nextT = prev.expElapsedS + dt * 0.82;
        if (nextT > 3.8) nextT = 0;
        return { ...prev, expElapsedS: nextT };
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const handleModeSwitch = useCallback((mode: Momentum41Mode) => {
    setParams(prev => ({
      ...prev,
      mode,
      collElapsedS: mode === 'collision_model' ? 1.56 : prev.collElapsedS,
      objElapsedS: mode === 'object_model' ? 1.6 : prev.objElapsedS,
      expElapsedS: mode === 'explosion_lab' ? 1.85 : prev.expElapsedS,
    }));
  }, []);

  const handleReset = useCallback(() => {
    setParams(prev => ({
      ...DEFAULT_MOMENTUM41_PARAMS,
      mode: prev.mode,
      vectorTimeS: 0.4,
      collElapsedS: 0.25,
      objElapsedS: 0.25,
      expElapsedS: 0.35,
    }));
  }, []);

  const handleTriggerExplosion = useCallback(() => {
    setParams(prev => ({ ...prev, mode: 'explosion_lab', expElapsedS: 0.78 }));
    setIsPlaying(true);
  }, []);

  const handleLogTrial = useCallback(() => {
    const id = nextTrialIdRef.current++;
    let xVal = 0;
    let yVal = 0;
    let label = '';

    if (params.mode === 'vector_lab') {
      xVal = params.m1Kg;
      yVal = evaluation.vectorLab.body1.pMag;
      label = `m₁=${xVal.toFixed(1)}kg → |p₁|=${yVal.toFixed(1)}`;
    } else if (params.mode === 'collision_model') {
      xVal = params.collElapsedS;
      yVal = evaluation.collision.pSysNow;
      label = `t=${xVal.toFixed(2)}s → p_sys=${yVal.toFixed(1)}`;
    } else if (params.mode === 'object_model') {
      xVal = params.objElapsedS;
      yVal = evaluation.objectModel.pSysI;
      label = `t=${xVal.toFixed(2)}s → p_sys=${yVal.toFixed(1)}`;
    } else {
      xVal = params.expElapsedS;
      yVal = evaluation.explosion.pSysNow;
      label = `t=${xVal.toFixed(2)}s → p_sys=${yVal.toFixed(1)}`;
    }

    setTrials(prev => [
      ...prev.slice(-11),
      { id, mode: params.mode, label, xVal, yVal },
    ]);
  }, [evaluation, params]);

  const handleApplyPreset = useCallback((preset: Partial<Momentum41Params>) => {
    setParams(prev => ({ ...prev, ...preset }));
    setIsPlaying(false);
  }, []);

  const vl = evaluation.vectorLab;
  const coll = evaluation.collision;
  const obj = evaluation.objectModel;
  const exp = evaluation.explosion;

  return (
    <div
      data-testid="momentum41-workbench"
      data-mode={params.mode}
      className="relative h-screen w-screen overflow-hidden bg-[var(--surface-canvas)] text-slate-100 select-none"
    >
      {/* Full-bleed 3D / 2D WebGL Viewport */}
      <div className="absolute inset-0 z-0">
        <Momentum41Viewport
          params={params}
          evaluation={evaluation}
          viewMode={externalViewMode}
        />
      </div>

      {/* Top-Center Topic 4.1 Header Badge (clear of top-nav-right-pod) */}
      <div className="pointer-events-none fixed top-[68px] left-1/2 -translate-x-1/2 z-20">
        <div className="pointer-events-auto flex items-center gap-3 px-3.5 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/30 shadow-xl">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            <span className="text-xs font-bold tracking-tight text-white">4.1 Linear Momentum</span>
          </div>
          <div className="h-3.5 w-px bg-emerald-500/25" />
          <div className="text-[11px] text-emerald-200 hidden md:block">
            <MathFormula formulaKey="sim-momentum41-header" />
          </div>
          <button
            data-testid="momentum41-ced-btn"
            onClick={() => setShowCedModal(true)}
            className="ml-1 flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-400/30 transition"
            title="AP Physics C: Mechanics Topic 4.1 Course Alignment"
          >
            <BookOpen className="w-3 h-3" />
            CED 4.1
          </button>
        </div>
      </div>

      {/* Left Floating Controls Dock */}
      <aside className="fixed top-[72px] left-4 max-h-[calc(100vh-100px)] w-[304px] z-20 flex flex-col gap-2.5 overflow-y-auto pr-0.5">
        {/* Mode Selector (2×2 Grid) */}
        <div className="bg-[var(--surface-elevated)]/95 border border-emerald-500/25 rounded-2xl p-2.5 shadow-2xl">
          <div className="flex items-center justify-between mb-2 px-0.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
              <SlidersHorizontal className="w-3 h-3" />
              Investigation Mode
            </span>
            <span className="text-[10px] font-mono text-slate-400">LO 4.1.A</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'vector_lab', label: 'Vector Lab', sub: 'p = m·v', icon: Compass },
                { id: 'collision_model', label: 'Collision', sub: 'F_int ≫ F_ext', icon: ArrowRightLeft },
                { id: 'object_model', label: 'Object Model', sub: 'Initial → Final', icon: Layers },
                { id: 'explosion_lab', label: 'Explosion', sub: 'Internal Push', icon: Flame },
              ] as const
            ).map(item => {
              const Icon = item.icon;
              const active = params.mode === item.id;
              return (
                <button
                  key={item.id}
                  data-testid={`momentum41-mode-${item.id}`}
                  onClick={() => handleModeSwitch(item.id)}
                  className={`flex flex-col items-start px-2.5 py-2 rounded-xl border text-left transition ${
                    active
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-white shadow-lg shadow-emerald-950/50'
                      : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-bold">
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-emerald-300' : 'text-slate-400'}`} />
                    {item.label}
                  </div>
                  <span className="text-[9px] font-mono text-slate-400 mt-0.5">{item.sub}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Playback + Data Capture Bar */}
        <div className="bg-[var(--surface-elevated)]/95 border border-emerald-500/25 rounded-2xl p-2 shadow-2xl flex items-center gap-1.5">
          <button
            data-testid="momentum41-play-toggle"
            onClick={() => setIsPlaying(p => !p)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-xs font-bold transition ${
              isPlaying
                ? 'bg-amber-500/20 border border-amber-400/40 text-amber-200 hover:bg-amber-500/30'
                : 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/35'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          {params.mode === 'explosion_lab' && (
            <button
              data-testid="momentum41-trigger-explosion"
              onClick={handleTriggerExplosion}
              className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-200 transition flex items-center gap-1"
              title="Trigger internal latch release"
            >
              <Zap className="w-3.5 h-3.5" />
              Burst
            </button>
          )}
          <button
            data-testid="momentum41-reset"
            onClick={handleReset}
            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-slate-200 transition flex items-center gap-1"
            title="Reset current mode"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            data-testid="momentum41-log-trial"
            onClick={handleLogTrial}
            className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 transition flex items-center gap-1"
            title="Plot current state on 1.C graph"
          >
            <Plus className="w-3.5 h-3.5" />
            Plot
          </button>
        </div>

        {/* Mode-Specific Parameter Controls */}
        <div className="bg-[var(--surface-elevated)]/95 border border-emerald-500/25 rounded-2xl p-3 shadow-2xl space-y-3">
          {params.mode === 'vector_lab' && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-emerald-300">
                  Vector Lab (p = m·v)
                </span>
                <div className="flex items-center gap-1 bg-black/40 p-0.5 rounded-lg border border-white/10">
                  {(['single', 'two_body'] as const).map(sys => (
                    <button
                      key={sys}
                      data-testid={`momentum41-sys-${sys}`}
                      onClick={() => setParams(p => ({ ...p, vectorSystemMode: sys }))}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition ${
                        params.vectorSystemMode === sys
                          ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {sys === 'single' ? '1 Body' : '2-Body'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Presets */}
              <div className="grid grid-cols-3 gap-1">
                <button
                  data-testid="momentum41-preset-equalp"
                  onClick={() =>
                    setParams(p => ({
                      ...p,
                      vectorSystemMode: 'two_body',
                      m1Kg: 2.0,
                      v1MagMs: 6.0,
                      v1AngleDeg: 0,
                      m2Kg: 6.0,
                      v2MagMs: 2.0,
                      v2AngleDeg: 0,
                    }))
                  }
                  className="py-1 px-1.5 rounded-lg text-[9.5px] font-bold bg-white/[0.04] hover:bg-emerald-500/15 border border-white/10 text-slate-200 transition"
                >
                  Equal p
                </button>
                <button
                  data-testid="momentum41-preset-zeropsys"
                  onClick={() =>
                    setParams(p => ({
                      ...p,
                      vectorSystemMode: 'two_body',
                      m1Kg: 2.0,
                      v1MagMs: 6.0,
                      v1AngleDeg: 0,
                      m2Kg: 4.0,
                      v2MagMs: 3.0,
                      v2AngleDeg: 180,
                    }))
                  }
                  className="py-1 px-1.5 rounded-lg text-[9.5px] font-bold bg-white/[0.04] hover:bg-emerald-500/15 border border-white/10 text-slate-200 transition"
                >
                  Zero p_sys
                </button>
                <button
                  data-testid="momentum41-preset-ortho"
                  onClick={() =>
                    setParams(p => ({
                      ...p,
                      vectorSystemMode: 'two_body',
                      m1Kg: 3.0,
                      v1MagMs: 4.0,
                      v1AngleDeg: 0,
                      m2Kg: 4.0,
                      v2MagMs: 4.0,
                      v2AngleDeg: 90,
                    }))
                  }
                  className="py-1 px-1.5 rounded-lg text-[9.5px] font-bold bg-white/[0.04] hover:bg-emerald-500/15 border border-white/10 text-slate-200 transition"
                >
                  90° Sum
                </button>
              </div>

              {/* Body 1 Sliders */}
              <div className="space-y-2 border-t border-white/10 pt-2">
                <div className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider">
                  Body 1 (Emerald Puck)
                </div>
                <SliderRow
                  label="Mass m₁"
                  value={`${params.m1Kg.toFixed(1)} kg`}
                  min={0.5}
                  max={8}
                  step={0.5}
                  num={params.m1Kg}
                  onChange={v => setParams(p => ({ ...p, m1Kg: v }))}
                />
                <SliderRow
                  label="Speed |v₁|"
                  value={`${params.v1MagMs.toFixed(1)} m/s`}
                  min={0}
                  max={10}
                  step={0.5}
                  num={params.v1MagMs}
                  accent="sky"
                  onChange={v => setParams(p => ({ ...p, v1MagMs: v }))}
                />
                <SliderRow
                  label="Direction θ₁"
                  value={`${params.v1AngleDeg.toFixed(0)}°`}
                  min={-180}
                  max={180}
                  step={5}
                  num={params.v1AngleDeg}
                  accent="amber"
                  onChange={v => setParams(p => ({ ...p, v1AngleDeg: v }))}
                />
              </div>

              {/* Body 2 Sliders */}
              {params.vectorSystemMode === 'two_body' && (
                <div className="space-y-2 border-t border-white/10 pt-2">
                  <div className="text-[10px] font-bold text-amber-300 uppercase tracking-wider">
                    Body 2 (Amber Puck)
                  </div>
                  <SliderRow
                    label="Mass m₂"
                    value={`${params.m2Kg.toFixed(1)} kg`}
                    min={0.5}
                    max={8}
                    step={0.5}
                    num={params.m2Kg}
                    accent="amber"
                    onChange={v => setParams(p => ({ ...p, m2Kg: v }))}
                  />
                  <SliderRow
                    label="Speed |v₂|"
                    value={`${params.v2MagMs.toFixed(1)} m/s`}
                    min={0}
                    max={10}
                    step={0.5}
                    num={params.v2MagMs}
                    accent="sky"
                    onChange={v => setParams(p => ({ ...p, v2MagMs: v }))}
                  />
                  <SliderRow
                    label="Direction θ₂"
                    value={`${params.v2AngleDeg.toFixed(0)}°`}
                    min={-180}
                    max={180}
                    step={5}
                    num={params.v2AngleDeg}
                    accent="amber"
                    onChange={v => setParams(p => ({ ...p, v2AngleDeg: v }))}
                  />
                </div>
              )}

              {/* Live Vector Telemetry */}
              <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/10 text-[10px]">
                <MetricTile
                  label="|p₁| = m₁v₁"
                  value={`${vl.body1.pMag.toFixed(1)} kg·m/s`}
                  tone="emerald"
                />
                <MetricTile
                  label={params.vectorSystemMode === 'two_body' ? '|p_sys|' : 'Angle θ_p = θ_v'}
                  value={
                    params.vectorSystemMode === 'two_body'
                      ? `${vl.pSysMag.toFixed(1)} kg·m/s`
                      : `${vl.body1.pAngleDeg.toFixed(0)}° (cos=1)`
                  }
                  tone="amber"
                />
                <MetricTile
                  label="System KE (Scalar)"
                  value={`${vl.keSysJ.toFixed(1)} J`}
                  tone="sky"
                />
                <MetricTile
                  label="p̂₁ · v̂₁ Align"
                  value={`+${vl.body1.directionAlignmentCos.toFixed(2)}`}
                  tone="slate"
                />
              </div>
            </>
          )}

          {params.mode === 'collision_model' && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-emerald-300">
                  Collision Model (4.1.A.3.i)
                </span>
                <span
                  data-testid="momentum41-collision-validity"
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9.5px] font-mono font-bold border ${
                    coll.modelValidity === 'valid'
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                      : coll.modelValidity === 'marginal'
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                      : 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                  }`}
                >
                  {coll.modelValidity === 'valid' ? (
                    <ShieldCheck className="w-3 h-3" />
                  ) : (
                    <ShieldAlert className="w-3 h-3" />
                  )}
                  {coll.modelValidity.toUpperCase()}
                </span>
              </div>

              {/* Collision Presets */}
              <div className="grid grid-cols-3 gap-1">
                <button
                  data-testid="momentum41-preset-validcoll"
                  onClick={() => {
                    setParams(p => ({
                      ...p,
                      collM1Kg: 2.0,
                      collM2Kg: 3.0,
                      collV1iMs: 5.0,
                      collV2iMs: -2.0,
                      collRestitution: 0.9,
                      collDurationS: 0.06,
                      collExternalForceN: 0.5,
                      collElapsedS: 1.6,
                    }));
                    setIsPlaying(false);
                  }}
                  className="py-1 px-1.5 rounded-lg text-[9.5px] font-bold bg-white/[0.04] hover:bg-emerald-500/15 border border-white/10 text-slate-200 transition"
                >
                  Valid Model
                </button>
                <button
                  data-testid="momentum41-preset-sticky"
                  onClick={() => {
                    setParams(p => ({
                      ...p,
                      collM1Kg: 3.0,
                      collM2Kg: 3.0,
                      collV1iMs: 6.0,
                      collV2iMs: 0.0,
                      collRestitution: 0.0,
                      collDurationS: 0.08,
                      collExternalForceN: 0.0,
                      collElapsedS: 2.1,
                    }));
                    setIsPlaying(false);
                  }}
                  className="py-1 px-1.5 rounded-lg text-[9.5px] font-bold bg-white/[0.04] hover:bg-emerald-500/15 border border-white/10 text-slate-200 transition"
                >
                  Sticky e=0
                </button>
                <button
                  data-testid="momentum41-preset-brokencoll"
                  onClick={() => {
                    setParams(p => ({
                      ...p,
                      collM1Kg: 2.0,
                      collM2Kg: 2.0,
                      collV1iMs: 3.0,
                      collV2iMs: 0.0,
                      collRestitution: 0.4,
                      collDurationS: 0.5,
                      collExternalForceN: 16.0,
                      collElapsedS: 1.6,
                    }));
                    setIsPlaying(false);
                  }}
                  className="py-1 px-1.5 rounded-lg text-[9.5px] font-bold bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/30 text-rose-200 transition"
                >
                  Broken Model
                </button>
              </div>

              <div className="space-y-2 border-t border-white/10 pt-2">
                <SliderRow
                  label="Cart 1 Mass m₁"
                  value={`${params.collM1Kg.toFixed(1)} kg`}
                  min={0.5}
                  max={8}
                  step={0.5}
                  num={params.collM1Kg}
                  onChange={v => setParams(p => ({ ...p, collM1Kg: v }))}
                />
                <SliderRow
                  label="Cart 2 Mass m₂"
                  value={`${params.collM2Kg.toFixed(1)} kg`}
                  min={0.5}
                  max={8}
                  step={0.5}
                  num={params.collM2Kg}
                  accent="amber"
                  onChange={v => setParams(p => ({ ...p, collM2Kg: v }))}
                />
                <SliderRow
                  label="Initial v₁ᵢ"
                  value={`${params.collV1iMs >= 0 ? '+' : ''}${params.collV1iMs.toFixed(1)} m/s`}
                  min={-4}
                  max={8}
                  step={0.5}
                  num={params.collV1iMs}
                  accent="sky"
                  onChange={v => setParams(p => ({ ...p, collV1iMs: v }))}
                />
                <SliderRow
                  label="Initial v₂ᵢ"
                  value={`${params.collV2iMs >= 0 ? '+' : ''}${params.collV2iMs.toFixed(1)} m/s`}
                  min={-8}
                  max={4}
                  step={0.5}
                  num={params.collV2iMs}
                  accent="sky"
                  onChange={v => setParams(p => ({ ...p, collV2iMs: v }))}
                />
                <SliderRow
                  label="Restitution e"
                  value={params.collRestitution.toFixed(2)}
                  min={0}
                  max={1}
                  step={0.05}
                  num={params.collRestitution}
                  onChange={v => setParams(p => ({ ...p, collRestitution: v }))}
                />
                <SliderRow
                  label="Contact Δt_coll"
                  value={`${params.collDurationS.toFixed(2)} s`}
                  min={0.04}
                  max={0.55}
                  step={0.02}
                  num={params.collDurationS}
                  accent="amber"
                  onChange={v => setParams(p => ({ ...p, collDurationS: v }))}
                />
                <SliderRow
                  label="External Force F_ext"
                  value={`${params.collExternalForceN >= 0 ? '+' : ''}${params.collExternalForceN.toFixed(1)} N`}
                  min={-20}
                  max={20}
                  step={0.5}
                  num={params.collExternalForceN}
                  accent="rose"
                  onChange={v => setParams(p => ({ ...p, collExternalForceN: v }))}
                />
                <SliderRow
                  label="Time Scrub t"
                  value={`${params.collElapsedS.toFixed(2)} s (${coll.phase})`}
                  min={0}
                  max={3.6}
                  step={0.02}
                  num={params.collElapsedS}
                  accent="sky"
                  onChange={v => {
                    setIsPlaying(false);
                    setParams(p => ({ ...p, collElapsedS: v }));
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/10 text-[10px]">
                <MetricTile
                  label="|F_int,avg| / |F_ext|"
                  value={
                    coll.forceRatioIntOverExt >= 500
                      ? '≫ 100×'
                      : `${coll.forceRatioIntOverExt.toFixed(1)}×`
                  }
                  tone={coll.modelValidity === 'valid' ? 'emerald' : 'rose'}
                />
                <MetricTile
                  label="p_sys Drift"
                  value={`${coll.relativeMomentumDriftPct.toFixed(1)}%`}
                  tone={coll.relativeMomentumDriftPct <= 5 ? 'emerald' : 'rose'}
                />
                <MetricTile
                  label="p_sys,i → p_sys,f"
                  value={`${coll.pSysI.toFixed(1)} → ${coll.pSysFActual.toFixed(1)}`}
                  tone="amber"
                />
                <MetricTile
                  label="Avg |F_int|"
                  value={`${coll.avgInternalForceN.toFixed(0)} N`}
                  tone="sky"
                />
              </div>
            </>
          )}

          {params.mode === 'object_model' && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-emerald-300">
                  Object Model (4.1.A.3.ii)
                </span>
                <span className="text-[10px] font-mono text-cyan-300 uppercase">
                  {obj.phase}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'compare', label: 'Compare' },
                    { id: 'extended', label: 'Extended' },
                    { id: 'point_mass', label: 'Object Only' },
                  ] as Array<{ id: ObjectModelView; label: string }>
                ).map(v => (
                  <button
                    key={v.id}
                    data-testid={`momentum41-objview-${v.id}`}
                    onClick={() => setParams(p => ({ ...p, objView: v.id }))}
                    className={`py-1.5 px-1.5 rounded-lg text-[10px] font-bold border transition ${
                      params.objView === v.id
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                        : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2 border-t border-white/10 pt-2">
                <SliderRow
                  label="Mass m₁"
                  value={`${params.objM1Kg.toFixed(1)} kg`}
                  min={0.5}
                  max={8}
                  step={0.5}
                  num={params.objM1Kg}
                  onChange={v => setParams(p => ({ ...p, objM1Kg: v }))}
                />
                <SliderRow
                  label="Mass m₂"
                  value={`${params.objM2Kg.toFixed(1)} kg`}
                  min={0.5}
                  max={8}
                  step={0.5}
                  num={params.objM2Kg}
                  accent="amber"
                  onChange={v => setParams(p => ({ ...p, objM2Kg: v }))}
                />
                <SliderRow
                  label="Initial v₁ᵢ"
                  value={`${params.objV1iMs >= 0 ? '+' : ''}${params.objV1iMs.toFixed(1)} m/s`}
                  min={-4}
                  max={8}
                  step={0.5}
                  num={params.objV1iMs}
                  accent="sky"
                  onChange={v => setParams(p => ({ ...p, objV1iMs: v }))}
                />
                <SliderRow
                  label="Initial v₂ᵢ"
                  value={`${params.objV2iMs >= 0 ? '+' : ''}${params.objV2iMs.toFixed(1)} m/s`}
                  min={-8}
                  max={4}
                  step={0.5}
                  num={params.objV2iMs}
                  accent="sky"
                  onChange={v => setParams(p => ({ ...p, objV2iMs: v }))}
                />
                <SliderRow
                  label="Restitution e"
                  value={params.objRestitution.toFixed(2)}
                  min={0}
                  max={1}
                  step={0.05}
                  num={params.objRestitution}
                  onChange={v => setParams(p => ({ ...p, objRestitution: v }))}
                />
                <SliderRow
                  label="Time Scrub t"
                  value={`${params.objElapsedS.toFixed(2)} s`}
                  min={0}
                  max={3.6}
                  step={0.02}
                  num={params.objElapsedS}
                  accent="sky"
                  onChange={v => {
                    setIsPlaying(false);
                    setParams(p => ({ ...p, objElapsedS: v }));
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/10 text-[10px]">
                <MetricTile
                  label="p_sys,i = p_sys,f"
                  value={`${obj.pSysI.toFixed(1)} = ${obj.pSysF.toFixed(1)}`}
                  tone="emerald"
                />
                <MetricTile
                  label="Bumper Squish"
                  value={`${(obj.bumperCompressionFrac * 100).toFixed(0)}%`}
                  tone="amber"
                />
                <MetricTile
                  label="Final v₁f / v₂f"
                  value={`${obj.v1f.toFixed(1)} / ${obj.v2f.toFixed(1)} m/s`}
                  tone="sky"
                />
                <MetricTile
                  label="Internal ΔK Lost"
                  value={`−${obj.keLostJ.toFixed(1)} J`}
                  tone="slate"
                />
              </div>
            </>
          )}

          {params.mode === 'explosion_lab' && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-emerald-300">
                  Explosion Model (4.1.A.3.iii)
                </span>
                <span className="text-[10px] font-mono text-rose-300 uppercase">
                  {exp.phase === 'before' ? 'ARMED' : exp.phase === 'during' ? 'PUSHING' : 'RECOIL'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1">
                <button
                  data-testid="momentum41-preset-exprest"
                  onClick={() => {
                    setParams(p => ({
                      ...p,
                      expM1Kg: 1.5,
                      expM2Kg: 4.5,
                      expInitialVelMs: 0.0,
                      expInternalEnergyJ: 48,
                      expElapsedS: 1.85,
                    }));
                    setIsPlaying(false);
                  }}
                  className="py-1 px-1.5 rounded-lg text-[9.5px] font-bold bg-white/[0.04] hover:bg-emerald-500/15 border border-white/10 text-slate-200 transition"
                >
                  Rest 1:3
                </button>
                <button
                  data-testid="momentum41-preset-expdrift"
                  onClick={() => {
                    setParams(p => ({
                      ...p,
                      expM1Kg: 2.0,
                      expM2Kg: 4.0,
                      expInitialVelMs: 2.5,
                      expInternalEnergyJ: 36,
                      expElapsedS: 1.9,
                    }));
                    setIsPlaying(false);
                  }}
                  className="py-1 px-1.5 rounded-lg text-[9.5px] font-bold bg-white/[0.04] hover:bg-emerald-500/15 border border-white/10 text-slate-200 transition"
                >
                  Moving v₀
                </button>
                <button
                  data-testid="momentum41-preset-expequal"
                  onClick={() => {
                    setParams(p => ({
                      ...p,
                      expM1Kg: 3.0,
                      expM2Kg: 3.0,
                      expInitialVelMs: 0.0,
                      expInternalEnergyJ: 54,
                      expElapsedS: 1.85,
                    }));
                    setIsPlaying(false);
                  }}
                  className="py-1 px-1.5 rounded-lg text-[9.5px] font-bold bg-white/[0.04] hover:bg-emerald-500/15 border border-white/10 text-slate-200 transition"
                >
                  Equal m
                </button>
              </div>

              <div className="space-y-2 border-t border-white/10 pt-2">
                <SliderRow
                  label="Left Mass m₁"
                  value={`${params.expM1Kg.toFixed(1)} kg`}
                  min={0.5}
                  max={8}
                  step={0.5}
                  num={params.expM1Kg}
                  onChange={v => setParams(p => ({ ...p, expM1Kg: v }))}
                />
                <SliderRow
                  label="Right Mass m₂"
                  value={`${params.expM2Kg.toFixed(1)} kg`}
                  min={0.5}
                  max={8}
                  step={0.5}
                  num={params.expM2Kg}
                  accent="amber"
                  onChange={v => setParams(p => ({ ...p, expM2Kg: v }))}
                />
                <SliderRow
                  label="Initial Velocity v₀"
                  value={`${params.expInitialVelMs >= 0 ? '+' : ''}${params.expInitialVelMs.toFixed(1)} m/s`}
                  min={-4}
                  max={4}
                  step={0.5}
                  num={params.expInitialVelMs}
                  accent="sky"
                  onChange={v => setParams(p => ({ ...p, expInitialVelMs: v }))}
                />
                <SliderRow
                  label="Internal Energy E_int"
                  value={`${params.expInternalEnergyJ.toFixed(0)} J`}
                  min={8}
                  max={120}
                  step={4}
                  num={params.expInternalEnergyJ}
                  accent="rose"
                  onChange={v => setParams(p => ({ ...p, expInternalEnergyJ: v }))}
                />
                <SliderRow
                  label="Time Scrub t"
                  value={`${params.expElapsedS.toFixed(2)} s`}
                  min={0}
                  max={3.8}
                  step={0.02}
                  num={params.expElapsedS}
                  accent="sky"
                  onChange={v => {
                    setIsPlaying(false);
                    setParams(p => ({ ...p, expElapsedS: v }));
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/10 text-[10px]">
                <MetricTile
                  label="p_sys,i = p_sys,f"
                  value={`${exp.pSysI.toFixed(1)} = ${exp.pSysF.toFixed(1)}`}
                  tone="emerald"
                />
                <MetricTile
                  label="|v₁,rel|/|v₂,rel| = m₂/m₁"
                  value={`${exp.speedRatioV1OverV2Rel.toFixed(2)}×`}
                  tone="amber"
                />
                <MetricTile
                  label="v₁f (Left)"
                  value={`${exp.v1fMs >= 0 ? '+' : ''}${exp.v1fMs.toFixed(2)} m/s`}
                  tone="sky"
                />
                <MetricTile
                  label="v₂f (Right)"
                  value={`${exp.v2fMs >= 0 ? '+' : ''}${exp.v2fMs.toFixed(2)} m/s`}
                  tone="rose"
                />
              </div>
            </>
          )}
        </div>

        {/* Shared 3D Lab Overlays */}
        <div className="bg-[var(--surface-elevated)]/95 border border-emerald-500/25 rounded-2xl p-2.5 shadow-2xl">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300 mb-2">
            <Eye className="w-3 h-3 text-emerald-400" />
            3D Vector & Lab Overlays
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
            {(
              [
                { key: 'showMomentumVectors', label: 'Momentum p' },
                { key: 'showVelocityVectors', label: 'Velocity v' },
                { key: 'showForceVectors', label: 'Forces F' },
                { key: 'showComMarker', label: 'COM Marker' },
              ] as const
            ).map(toggle => {
              const active = params[toggle.key];
              return (
                <button
                  key={toggle.key}
                  onClick={() => setParams(p => ({ ...p, [toggle.key]: !p[toggle.key] }))}
                  className={`px-2 py-1.5 rounded-xl border text-left font-semibold transition flex items-center justify-between ${
                    active
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                      : 'bg-white/[0.02] border-white/10 text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <span>{toggle.label}</span>
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      active ? 'bg-emerald-400' : 'bg-slate-600'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Right Floating AP Suggested Skills Analysis Panel */}
      <div className="pointer-events-none fixed right-4 top-[72px] z-20">
        <Momentum41AnalysisPanel
          params={params}
          evaluation={evaluation}
          trials={trials}
          onClearTrials={() => setTrials([])}
          onApplyPreset={handleApplyPreset}
        />
      </div>

      {/* Bottom Key Physics Insight Bar */}
      <div className="pointer-events-none fixed bottom-4 left-[332px] right-[372px] z-20 flex justify-center">
        <div
          data-testid="momentum41-insight-bar"
          className="pointer-events-auto max-w-2xl px-4 py-2 rounded-2xl bg-[var(--surface-elevated)]/95 border border-emerald-500/30 shadow-2xl flex items-center gap-2.5"
        >
          <Activity className="w-4 h-4 text-emerald-400 shrink-0" />
          <p className="text-[11px] leading-snug text-emerald-100 font-medium">
            {evaluation.keyInsight}
          </p>
        </div>
      </div>

      {/* AP Physics C: Mechanics CED 4.1 Alignment Modal */}
      {showCedModal && (
        <div
          data-testid="momentum41-ced-modal"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div className="bg-[var(--surface-elevated)] border border-emerald-400/35 rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-emerald-500/20 pb-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                  AP Physics C: Mechanics · Unit 4 · Topic 4.1
                </div>
                <h2 className="text-lg font-bold text-white mt-0.5">
                  Linear Momentum — Course Alignment (CED)
                </h2>
              </div>
              <button
                data-testid="momentum41-ced-close"
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-emerald-950/40 border border-emerald-500/25 p-3.5 space-y-2">
              <div className="text-xs font-bold text-emerald-300">
                Learning Objective 4.1.A
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">
                Describe the linear momentum of an object or system.
              </p>
              <div className="pt-1 flex items-center gap-4 text-emerald-200 text-xs">
                <MathFormula formulaKey="sim-momentum41-def" />
                <span className="text-slate-500">·</span>
                <MathFormula formulaKey="sim-momentum41-sys" />
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-white">Essential Knowledge Statements</div>
              <div className="space-y-1.5 text-[11.5px] text-slate-200">
                <CedRow
                  code="4.1.A.1"
                  text="Linear momentum is defined by the equation p = m v (SI unit: kg·m/s or N·s). Explored in Vector Lab."
                />
                <CedRow
                  code="4.1.A.2"
                  text="Momentum is a vector quantity and has the same direction as the velocity. Co-aligned emerald (p) and cyan (v) arrows confirm θ_p = θ_v."
                />
                <CedRow
                  code="4.1.A.3"
                  text="Momentum can be used to analyze collisions and explosions across single objects and multi-body systems."
                />
                <CedRow
                  code="4.1.A.3.i"
                  text="A collision is a model for an interaction where internal forces between involved objects are much larger than the net external force during the interaction (|F_int| ≫ |F_ext,net|)."
                />
                <CedRow
                  code="4.1.A.3.ii"
                  text="As only the initial and final states of a collision are analyzed, the object model (point-mass abstraction) may be used to analyze collisions."
                />
                <CedRow
                  code="4.1.A.3.iii"
                  text="An explosion is a model for an interaction in which forces internal to the system move objects within that system apart while conserving system momentum."
                />
              </div>
            </div>

            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 space-y-1.5">
              <div className="text-xs font-bold text-cyan-300">
                Suggested Science Practices (Right Analysis Panel)
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                <div>
                  <span className="font-mono font-bold text-emerald-300">1.C</span> — Qualitative sketches of p(t), F(t), and p vs. m/v graphs.
                </div>
                <div>
                  <span className="font-mono font-bold text-emerald-300">2.B</span> — Step-by-step calculations of unknown momentum quantities with SI units.
                </div>
                <div>
                  <span className="font-mono font-bold text-emerald-300">2.D</span> — Predict new values or scaling factors via functional dependence.
                </div>
                <div>
                  <span className="font-mono font-bold text-emerald-300">3.B</span> — Apply definitions and collision/explosion models to justify claims.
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
  <div className="flex items-start gap-2 rounded-xl bg-white/[0.03] border border-white/10 px-3 py-2">
    <span className="font-mono text-[10px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 rounded-md px-1.5 py-0.5 shrink-0">
      {code}
    </span>
    <span className="leading-relaxed">{text}</span>
  </div>
);
