'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  Flame,
  Magnet,
  SearchCheck,
  BookOpen,
  Eye,
  Pause,
  Play,
  Plus,
  RotateCcw,
  X,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  CollisionClassification,
  Collisions44Mode,
  Collisions44Params,
  Collisions44TrialPoint,
  DEFAULT_COLLISIONS_44_PARAMS,
  INITIAL_TRIALS_44,
  MYSTERY_CASES_44,
  PerfectlyInelasticRig,
  TOTAL_WINDOW_44_S,
  evaluateCollisions44,
} from '@/lib/physics/elastic-inelastic-4-4';
import { Collisions44Viewport } from './collisions44/Collisions44Viewport';
import {
  Collisions44AnalysisPanel,
  Collisions44Tab,
} from './collisions44/Collisions44AnalysisPanel';

interface Collisions44WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onToast?: (msg: string) => void;
}

export const Collisions44Workbench: React.FC<Collisions44WorkbenchProps> = ({
  externalViewMode = '3d',
  onToast,
}) => {
  const [params, setParams] = useState<Collisions44Params>(DEFAULT_COLLISIONS_44_PARAMS);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<Collisions44Tab>('1A');
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [trials, setTrials] = useState<Collisions44TrialPoint[]>(INITIAL_TRIALS_44);

  useSceneSnapshotBridge(
    'collisions44',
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
  const [mysteryGuess, setMysteryGuess] = useState<Record<string, CollisionClassification>>({});
  const lastFrameRef = useRef<number | null>(null);

  const evaluation = useMemo(() => evaluateCollisions44(params), [params]);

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
        let nextT = prev.simTimeS + dt * 0.72;
        if (nextT > TOTAL_WINDOW_44_S) nextT = 0;
        return { ...prev, simTimeS: nextT };
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const handleModeChange = (mode: Collisions44Mode) => {
    setParams(prev => {
      if (mode === 'elastic_exchange') {
        return {
          ...prev,
          mode,
          m1Kg: 2.0,
          v1iMs: 6.0,
          m2Kg: 4.0,
          v2iMs: 0.0,
          restitution: 1.0,
          simTimeS: 2.15,
        };
      }
      if (mode === 'inelastic_spectrum') {
        return {
          ...prev,
          mode,
          m1Kg: 2.0,
          v1iMs: 6.0,
          m2Kg: 3.0,
          v2iMs: -1.0,
          restitution: 0.55,
          simTimeS: 2.15,
        };
      }
      if (mode === 'perfectly_inelastic') {
        return {
          ...prev,
          mode,
          inelasticRig: 'velcro_track',
          m1Kg: 2.0,
          v1iMs: 6.0,
          m2Kg: 4.0,
          v2iMs: 0.0,
          restitution: 0.0,
          simTimeS: 2.15,
        };
      }
      return {
        ...prev,
        mode: 'collision_classifier',
        mysteryCaseId: prev.mysteryCaseId || 'mystery_b',
        simTimeS: 2.25,
      };
    });
  };

  const handleReset = () => {
    handleModeChange(params.mode);
  };

  const handleApplyPreset = (preset: Partial<Collisions44Params>) => {
    setParams(prev => ({
      ...prev,
      ...preset,
    }));
    setIsPlaying(false);
    onToast?.('Loaded 3.C evidence scenario in 3D Lab');
  };

  const handlePlotCurrentTrial = () => {
    const tr = evaluation.track;
    const bp = evaluation.ballistic;
    const point: Collisions44TrialPoint = evaluation.isBallisticActive
      ? {
          id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          mode: params.mode,
          label: `BP m₁=${bp.bulletMassKg.toFixed(2)}kg`,
          timeS: params.simTimeS,
          restitution: 0,
          kSysNowJ: bp.kNowJ,
          kSysFinalJ: bp.kAfterCaptureJ,
          deltaEncJ: bp.deltaEncCaptureJ,
          pSysKgMs: bp.pBefore,
        }
      : {
          id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          mode: params.mode,
          label: `e=${tr.effectiveRestitution.toFixed(2)} t=${params.simTimeS.toFixed(1)}s`,
          timeS: params.simTimeS,
          restitution: Math.max(0, Math.min(1, tr.effectiveRestitution)),
          kSysNowJ: tr.kSysNow,
          kSysFinalJ: tr.kSysF,
          deltaEncJ: Math.max(0, tr.deltaEncFinal),
          pSysKgMs: tr.pSysNow,
        };
    setTrials(prev => [...prev, point]);
    setActiveTab('1A');
    onToast?.(`Logged ${point.label} onto 1.A chart`);
  };

  const handleClearTrials = () => {
    setTrials(prev => prev.filter(t => t.mode !== params.mode));
  };

  const modeButtons: Array<{
    id: Collisions44Mode;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'elastic_exchange', label: 'Elastic 4.4.A.1', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'inelastic_spectrum', label: 'Inelastic Loss', icon: <Flame className="w-3.5 h-3.5" /> },
    { id: 'perfectly_inelastic', label: 'Sticky / Ballistic', icon: <Magnet className="w-3.5 h-3.5" /> },
    { id: 'collision_classifier', label: 'Classifier Lab', icon: <SearchCheck className="w-3.5 h-3.5" /> },
  ];

  const tr = evaluation.track;
  const bp = evaluation.ballistic;
  const mc = evaluation.activeMystery;
  const currentGuess = mysteryGuess[mc.id];
  const isGuessCorrect = currentGuess === mc.expectedClass;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)] select-none">
      {/* Full-Bleed Three.js 3D/2D Viewport */}
      <div className="absolute inset-0 z-0">
        <Collisions44Viewport
          params={params}
          evaluation={evaluation}
          viewMode={externalViewMode}
        />
      </div>

      {/* Top-Center AP Curriculum Badge */}
      <div
        data-testid="collisions44-header-badge"
        className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-2xl bg-[var(--surface-elevated)]/92 border border-emerald-500/30 shadow-xl"
      >
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400">
          4.4 Elastic &amp; Inelastic Collisions
        </span>
        <span className="text-slate-600">·</span>
        <MathFormula formulaKey="sim-collisions44-header" className="text-emerald-200 text-xs" />
        <button
          type="button"
          data-testid="collisions44-ced-btn"
          onClick={() => setShowCedModal(true)}
          className="ml-1 px-2.5 py-0.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-[10px] font-mono font-bold flex items-center gap-1 transition cursor-pointer"
        >
          <BookOpen className="w-3 h-3" />
          <span>CED 4.4</span>
        </button>
      </div>

      {/* Left Floating Controls Dock */}
      <aside
        data-testid="collisions44-controls-dock"
        className="fixed left-3 top-[68px] z-20 w-[300px] max-h-[calc(100vh-146px)] bg-[var(--surface-elevated)]/92 border border-emerald-500/25 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-200"
      >
        <div className="px-3.5 py-2.5 border-b border-emerald-500/20 bg-emerald-950/30 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
              Collision Energy Lab
            </div>
            <div className="text-[11px] text-slate-300 font-semibold">
              Kinetic Conservation &amp; Dissipation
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
                data-testid={`collisions44-mode-${mb.id}`}
                onClick={() => handleModeChange(mb.id)}
                className={`px-2 py-2 rounded-xl border text-[10.5px] font-semibold flex items-center gap-1.5 transition cursor-pointer ${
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
              data-testid="collisions44-play-toggle"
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
          {/* MODE 1: ELASTIC EXCHANGE (EK 4.4.A.1 & 4.4.A.2)                */}
          {/* ============================================================== */}
          {params.mode === 'elastic_exchange' && (
            <div className="space-y-2.5 p-2.5 rounded-xl bg-slate-950/75 border border-white/10">
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setParams(p => ({ ...p, m1Kg: 3, v1iMs: 6, m2Kg: 3, v2iMs: 0, simTimeS: 2.2 }))
                  }
                  className="py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[9.5px] font-mono text-emerald-300 cursor-pointer"
                >
                  Equal Swap
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setParams(p => ({ ...p, m1Kg: 1, v1iMs: 7, m2Kg: 5, v2iMs: 0, simTimeS: 2.2 }))
                  }
                  className="py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[9.5px] font-mono text-amber-300 cursor-pointer"
                >
                  Light→Heavy
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setParams(p => ({ ...p, m1Kg: 5, v1iMs: 5, m2Kg: 1, v2iMs: 0, simTimeS: 2.2 }))
                  }
                  className="py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[9.5px] font-mono text-sky-300 cursor-pointer"
                >
                  Heavy→Light
                </button>
              </div>

              <SliderRow
                label="Time Scrubber (t_impact=1.4s)"
                value={`${params.simTimeS.toFixed(2)} s`}
                min={0}
                max={TOTAL_WINDOW_44_S}
                step={0.02}
                num={params.simTimeS}
                accent="sky"
                onChange={val => {
                  setIsPlaying(false);
                  setParams(p => ({ ...p, simTimeS: val }));
                }}
              />
              <SliderRow
                label="Cart 1 Mass (m₁)"
                value={`${params.m1Kg.toFixed(1)} kg`}
                min={0.5}
                max={8}
                step={0.5}
                num={params.m1Kg}
                accent="emerald"
                onChange={val => setParams(p => ({ ...p, m1Kg: val }))}
              />
              <SliderRow
                label="Cart 1 Initial Vel (v₁i)"
                value={`${params.v1iMs >= 0 ? '+' : ''}${params.v1iMs.toFixed(1)} m/s`}
                min={-8}
                max={10}
                step={0.5}
                num={params.v1iMs}
                accent="emerald"
                onChange={val => setParams(p => ({ ...p, v1iMs: val }))}
              />
              <SliderRow
                label="Cart 2 Mass (m₂)"
                value={`${params.m2Kg.toFixed(1)} kg`}
                min={0.5}
                max={8}
                step={0.5}
                num={params.m2Kg}
                accent="amber"
                onChange={val => setParams(p => ({ ...p, m2Kg: val }))}
              />
              <SliderRow
                label="Cart 2 Initial Vel (v₂i)"
                value={`${params.v2iMs >= 0 ? '+' : ''}${params.v2iMs.toFixed(1)} m/s`}
                min={-8}
                max={8}
                step={0.5}
                num={params.v2iMs}
                accent="amber"
                onChange={val => setParams(p => ({ ...p, v2iMs: val }))}
              />
            </div>
          )}

          {/* ============================================================== */}
          {/* MODE 2: RESTITUTION & INELASTIC LOSS (EK 4.4.A.3 & 4.4.A.4)    */}
          {/* ============================================================== */}
          {params.mode === 'inelastic_spectrum' && (
            <div className="space-y-2.5 p-2.5 rounded-xl bg-slate-950/75 border border-white/10">
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => setParams(p => ({ ...p, restitution: 1.0 }))}
                  className="py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[9.5px] font-mono text-emerald-300 cursor-pointer"
                >
                  e = 1.00
                </button>
                <button
                  type="button"
                  onClick={() => setParams(p => ({ ...p, restitution: 0.5 }))}
                  className="py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[9.5px] font-mono text-amber-300 cursor-pointer"
                >
                  e = 0.50
                </button>
                <button
                  type="button"
                  onClick={() => setParams(p => ({ ...p, restitution: 0.0 }))}
                  className="py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[9.5px] font-mono text-rose-300 cursor-pointer"
                >
                  e = 0.00
                </button>
              </div>

              <SliderRow
                label="Restitution (e)"
                value={params.restitution.toFixed(2)}
                min={0}
                max={1}
                step={0.05}
                num={params.restitution}
                accent="rose"
                onChange={val => setParams(p => ({ ...p, restitution: val }))}
              />
              <SliderRow
                label="Time Scrubber (t)"
                value={`${params.simTimeS.toFixed(2)} s`}
                min={0}
                max={TOTAL_WINDOW_44_S}
                step={0.02}
                num={params.simTimeS}
                accent="sky"
                onChange={val => {
                  setIsPlaying(false);
                  setParams(p => ({ ...p, simTimeS: val }));
                }}
              />
              <SliderRow
                label="Cart 1 Mass (m₁)"
                value={`${params.m1Kg.toFixed(1)} kg`}
                min={0.5}
                max={8}
                step={0.5}
                num={params.m1Kg}
                accent="emerald"
                onChange={val => setParams(p => ({ ...p, m1Kg: val }))}
              />
              <SliderRow
                label="Cart 1 Initial Vel (v₁i)"
                value={`${params.v1iMs >= 0 ? '+' : ''}${params.v1iMs.toFixed(1)} m/s`}
                min={-8}
                max={10}
                step={0.5}
                num={params.v1iMs}
                accent="emerald"
                onChange={val => setParams(p => ({ ...p, v1iMs: val }))}
              />
              <SliderRow
                label="Cart 2 Mass (m₂)"
                value={`${params.m2Kg.toFixed(1)} kg`}
                min={0.5}
                max={8}
                step={0.5}
                num={params.m2Kg}
                accent="amber"
                onChange={val => setParams(p => ({ ...p, m2Kg: val }))}
              />
              <SliderRow
                label="Cart 2 Initial Vel (v₂i)"
                value={`${params.v2iMs >= 0 ? '+' : ''}${params.v2iMs.toFixed(1)} m/s`}
                min={-8}
                max={8}
                step={0.5}
                num={params.v2iMs}
                accent="amber"
                onChange={val => setParams(p => ({ ...p, v2iMs: val }))}
              />
            </div>
          )}

          {/* ============================================================== */}
          {/* MODE 3: PERFECTLY INELASTIC & BALLISTIC PENDULUM (EK 4.4.A.5)  */}
          {/* ============================================================== */}
          {params.mode === 'perfectly_inelastic' && (
            <div className="space-y-2.5 p-2.5 rounded-xl bg-slate-950/75 border border-white/10">
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    { id: 'velcro_track', label: 'Velcro Track' },
                    { id: 'ballistic_pendulum', label: 'Ballistic Pend.' },
                  ] as Array<{ id: PerfectlyInelasticRig; label: string }>
                ).map(rig => (
                  <button
                    key={rig.id}
                    type="button"
                    data-testid={`collisions44-rig-${rig.id}`}
                    onClick={() =>
                      setParams(p => ({
                        ...p,
                        inelasticRig: rig.id,
                        simTimeS: rig.id === 'ballistic_pendulum' ? 1.55 : 2.15,
                      }))
                    }
                    className={`py-1.5 px-2 rounded-lg border text-[10px] font-mono cursor-pointer ${
                      params.inelasticRig === rig.id
                        ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200 font-bold'
                        : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {rig.label}
                  </button>
                ))}
              </div>

              <SliderRow
                label="Time Scrubber (t)"
                value={`${params.simTimeS.toFixed(2)} s`}
                min={0}
                max={TOTAL_WINDOW_44_S}
                step={0.02}
                num={params.simTimeS}
                accent="sky"
                onChange={val => {
                  setIsPlaying(false);
                  setParams(p => ({ ...p, simTimeS: val }));
                }}
              />

              {params.inelasticRig === 'velcro_track' ? (
                <>
                  <SliderRow
                    label="Cart 1 Mass (m₁)"
                    value={`${params.m1Kg.toFixed(1)} kg`}
                    min={0.5}
                    max={8}
                    step={0.5}
                    num={params.m1Kg}
                    accent="emerald"
                    onChange={val => setParams(p => ({ ...p, m1Kg: val }))}
                  />
                  <SliderRow
                    label="Cart 1 Initial Vel (v₁i)"
                    value={`${params.v1iMs >= 0 ? '+' : ''}${params.v1iMs.toFixed(1)} m/s`}
                    min={-8}
                    max={10}
                    step={0.5}
                    num={params.v1iMs}
                    accent="emerald"
                    onChange={val => setParams(p => ({ ...p, v1iMs: val }))}
                  />
                  <SliderRow
                    label="Cart 2 Mass (m₂)"
                    value={`${params.m2Kg.toFixed(1)} kg`}
                    min={0.5}
                    max={8}
                    step={0.5}
                    num={params.m2Kg}
                    accent="amber"
                    onChange={val => setParams(p => ({ ...p, m2Kg: val }))}
                  />
                  <SliderRow
                    label="Cart 2 Initial Vel (v₂i)"
                    value={`${params.v2iMs >= 0 ? '+' : ''}${params.v2iMs.toFixed(1)} m/s`}
                    min={-8}
                    max={8}
                    step={0.5}
                    num={params.v2iMs}
                    accent="amber"
                    onChange={val => setParams(p => ({ ...p, v2iMs: val }))}
                  />
                </>
              ) : (
                <>
                  <SliderRow
                    label="Projectile Mass (m₁)"
                    value={`${params.bulletMassKg.toFixed(2)} kg`}
                    min={0.05}
                    max={1.2}
                    step={0.05}
                    num={params.bulletMassKg}
                    accent="emerald"
                    onChange={val => setParams(p => ({ ...p, bulletMassKg: val }))}
                  />
                  <SliderRow
                    label="Projectile Speed (v₁i)"
                    value={`${params.bulletSpeedMs.toFixed(1)} m/s`}
                    min={6}
                    max={24}
                    step={1}
                    num={params.bulletSpeedMs}
                    accent="emerald"
                    onChange={val => setParams(p => ({ ...p, bulletSpeedMs: val }))}
                  />
                  <SliderRow
                    label="Block Mass (m₂)"
                    value={`${params.blockMassKg.toFixed(2)} kg`}
                    min={1.0}
                    max={6.0}
                    step={0.25}
                    num={params.blockMassKg}
                    accent="amber"
                    onChange={val => setParams(p => ({ ...p, blockMassKg: val }))}
                  />
                  <SliderRow
                    label="Cord Length (L)"
                    value={`${params.pendulumLengthM.toFixed(1)} m`}
                    min={1.2}
                    max={2.4}
                    step={0.1}
                    num={params.pendulumLengthM}
                    accent="sky"
                    onChange={val => setParams(p => ({ ...p, pendulumLengthM: val }))}
                  />
                </>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* MODE 4: COLLISION CLASSIFIER & MYSTERY DATA LAB (LO 4.4.A)     */}
          {/* ============================================================== */}
          {params.mode === 'collision_classifier' && (
            <div className="space-y-2.5 p-2.5 rounded-xl bg-slate-950/75 border border-white/10">
              <div className="text-[10px] font-mono uppercase text-emerald-300 font-bold">
                Select Experimental Trial (LO 4.4.A)
              </div>
              <div className="grid grid-cols-5 gap-1">
                {MYSTERY_CASES_44.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setParams(p => ({ ...p, mysteryCaseId: item.id, simTimeS: 2.25 }))}
                    className={`py-1 rounded-lg border text-[10px] font-mono cursor-pointer ${
                      params.mysteryCaseId === item.id
                        ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200 font-bold'
                        : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {item.shortTitle.replace('Trial ', '')}
                  </button>
                ))}
              </div>

              <div className="p-2 rounded-lg bg-black/45 border border-white/10 space-y-1 text-[10px] font-mono">
                <div className="text-slate-200 font-bold">{mc.label}</div>
                <div className="text-slate-400 font-sans text-[10.5px] leading-snug">
                  {mc.apparatus}
                </div>
                <div className="grid grid-cols-2 gap-1 pt-1 text-[9.5px] tabular-nums">
                  <span className="text-emerald-300">
                    m₁={mc.m1Kg.toFixed(1)}kg: {mc.v1iMs >= 0 ? '+' : ''}
                    {mc.v1iMs.toFixed(1)} → {mc.v1fMs >= 0 ? '+' : ''}
                    {mc.v1fMs.toFixed(2)} m/s
                  </span>
                  <span className="text-amber-300">
                    m₂={mc.m2Kg.toFixed(1)}kg: {mc.v2iMs >= 0 ? '+' : ''}
                    {mc.v2iMs.toFixed(1)} → {mc.v2fMs >= 0 ? '+' : ''}
                    {mc.v2fMs.toFixed(2)} m/s
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[10px] font-mono text-slate-400">
                  Classify this interaction from K_i vs K_f:
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {(
                    [
                      { id: 'elastic', label: 'Elastic' },
                      { id: 'partially_inelastic', label: 'Inelastic' },
                      { id: 'perfectly_inelastic', label: 'Perf. Inelastic' },
                      { id: 'super_elastic', label: 'Energy Added' },
                    ] as Array<{ id: CollisionClassification; label: string }>
                  ).map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMysteryGuess(prev => ({ ...prev, [mc.id]: opt.id }))}
                      className={`py-1 px-1.5 rounded-lg border text-[10px] font-mono font-bold cursor-pointer ${
                        currentGuess === opt.id
                          ? opt.id === mc.expectedClass
                            ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                            : 'bg-rose-500/25 border-rose-400/60 text-rose-200'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {currentGuess && (
                  <div
                    className={`p-2 rounded-lg border text-[10px] leading-snug flex items-start gap-1.5 ${
                      isGuessCorrect
                        ? 'bg-emerald-950/40 border-emerald-500/35 text-emerald-200'
                        : 'bg-rose-950/40 border-rose-500/35 text-rose-200'
                    }`}
                  >
                    {isGuessCorrect ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    )}
                    <span>{mc.evidenceNote}</span>
                  </div>
                )}
              </div>

              <SliderRow
                label="Time Scrubber (t)"
                value={`${params.simTimeS.toFixed(2)} s`}
                min={0}
                max={TOTAL_WINDOW_44_S}
                step={0.02}
                num={params.simTimeS}
                accent="sky"
                onChange={val => {
                  setIsPlaying(false);
                  setParams(p => ({ ...p, simTimeS: val }));
                }}
              />
            </div>
          )}

          {/* ============================================================== */}
          {/* LIVE TELEMETRY GRID (TABULAR NUMERALS)                         */}
          {/* ============================================================== */}
          {evaluation.isBallisticActive ? (
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px] tabular-nums">
              <MetricTile
                label="K_i → K_after (4.4.A.5)"
                value={`${bp.kBeforeJ.toFixed(1)} → ${bp.kAfterCaptureJ.toFixed(1)} J`}
                tone="sky"
              />
              <MetricTile
                label="LOST ΔE_nc (HEAT)"
                value={`${bp.deltaEncCaptureJ.toFixed(1)} J (${bp.keLostPercent.toFixed(0)}%)`}
                tone="rose"
              />
              <MetricTile
                label="COUPLED v_f"
                value={`${bp.vAfterCaptureMs.toFixed(2)} m/s`}
                tone="emerald"
              />
              <MetricTile
                label="PEAK RISE h_max"
                value={`${bp.hMaxM.toFixed(2)} m (${bp.thetaMaxDeg.toFixed(0)}°)`}
                tone="amber"
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px] tabular-nums">
              <MetricTile
                label="SYSTEM K_i → K_f"
                value={`${tr.kSysI.toFixed(1)} → ${tr.kSysF.toFixed(1)} J`}
                tone="sky"
              />
              <MetricTile
                label="ΔK_sys / ΔE_nc"
                value={`${tr.deltaKSys >= 0 ? '+' : ''}${tr.deltaKSys.toFixed(1)} J`}
                tone={Math.abs(tr.deltaKSys) < 0.08 ? 'emerald' : 'rose'}
              />
              <MetricTile
                label="K₁ (i→f) / K₂ (i→f)"
                value={`${tr.k1i.toFixed(0)}→${tr.k1f.toFixed(0)} / ${tr.k2i.toFixed(0)}→${tr.k2f.toFixed(0)} J`}
                tone="amber"
              />
              <MetricTile
                label="MOMENTUM p_sys"
                value={`${tr.pSysI.toFixed(1)} → ${tr.pSysF.toFixed(1)}`}
                tone="emerald"
              />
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
              onClick={() => setParams(p => ({ ...p, showEnergyTowers: !p.showEnergyTowers }))}
              className={`flex-1 py-1.5 px-1.5 rounded-xl border text-[10px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${
                params.showEnergyTowers
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-slate-950/70 border-white/10 text-slate-400'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>E-Towers</span>
            </button>
            <button
              type="button"
              onClick={() => setParams(p => ({ ...p, showThermalGlow: !p.showThermalGlow }))}
              className={`flex-1 py-1.5 px-1.5 rounded-xl border text-[10px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${
                params.showThermalGlow
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-slate-950/70 border-white/10 text-slate-400'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>Heat</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Right Floating Analysis Panel (Exact CED Skills: 1.A, 2.B, 2.D, 3.C) */}
      <Collisions44AnalysisPanel
        params={params}
        evaluation={evaluation}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        trials={trials}
        onPlotCurrentTrial={handlePlotCurrentTrial}
        onClearTrials={handleClearTrials}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Status & Legend Bar */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[650px] px-4 py-2 rounded-2xl bg-[var(--surface-elevated)]/92 border border-emerald-500/25 shadow-xl flex flex-col items-center gap-1">
        <div className="text-[11px] text-slate-200 text-center leading-tight line-clamp-2">
          {evaluation.keyInsight}
        </div>
        <div className="flex items-center flex-wrap justify-center gap-3 text-[10px] font-mono text-slate-300">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />
            <span>Cart 1 / K₁</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
            <span>Cart 2 / K₂ (U_g)</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" />
            <span>System K_sys &amp; K_i Cap</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400 inline-block" />
            <span>Nonconservative Loss E_nc</span>
          </span>
        </div>
      </div>

      {/* Official AP CED Topic 4.4 Modal */}
      {showCedModal && (
        <div
          data-testid="collisions44-ced-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
        >
          <div className="w-full max-w-2xl max-h-[85vh] bg-[var(--surface-elevated)] border border-emerald-500/35 rounded-3xl shadow-2xl overflow-hidden flex flex-col text-slate-200">
            <div className="px-6 py-4 border-b border-emerald-500/20 bg-emerald-950/35 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
                  AP Physics C: Mechanics · Unit 4 Course Framework (CED Page 87)
                </div>
                <h2 className="text-base font-bold text-white">
                  Topic 4.4: Elastic and Inelastic Collisions — Course Requirements
                </h2>
              </div>
              <button
                type="button"
                data-testid="collisions44-ced-close"
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs leading-relaxed">
              {/* LO 4.4.A */}
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-emerald-500/25 space-y-2">
                <div className="text-[10px] font-mono uppercase font-bold text-emerald-400">
                  Learning Objective 4.4.A · Classifying Elastic &amp; Inelastic Interactions
                </div>
                <p className="text-slate-100 font-medium">
                  Describe whether an interaction between objects is elastic or inelastic.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <MathFormula formulaKey="sim-collisions44-elastic" className="text-emerald-200 text-xs" />
                  <MathFormula formulaKey="sim-collisions44-inelastic" className="text-rose-200 text-xs" />
                  <MathFormula formulaKey="sim-collisions44-sticky" className="text-sky-200 text-xs" />
                </div>
                <div className="space-y-1.5 pt-1">
                  <CedRow
                    code="4.4.A.1"
                    text="An elastic collision between objects is one in which the initial kinetic energy of the system is equal to the final kinetic energy of the system."
                  />
                  <CedRow
                    code="4.4.A.2"
                    text="In an elastic collision, the final kinetic energies of each of the objects within the system may be different from their initial kinetic energies."
                  />
                  <CedRow
                    code="4.4.A.3"
                    text="An inelastic collision between objects is one in which the total kinetic energy of the system decreases."
                  />
                  <CedRow
                    code="4.4.A.4"
                    text="In an inelastic collision, some of the initial kinetic energy is not restored to kinetic energy but is transformed by nonconservative forces into other forms of energy (thermal, deformation, sound)."
                  />
                  <CedRow
                    code="4.4.A.5"
                    text="In a perfectly inelastic collision, the objects stick together and move with the same velocity after the collision."
                  />
                </div>
              </div>

              {/* Suggested Skills */}
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-white/15 space-y-2">
                <div className="text-[10px] font-mono uppercase font-bold text-emerald-400">
                  Suggested Skills (AP Science Practices: 1.A, 2.B, 2.D, 3.C)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2 rounded-lg bg-white/[0.03] border border-white/10">
                    <strong className="text-emerald-300 font-mono">1.A:</strong> Create diagrams, tables, charts, or schematics to represent physical situations.
                  </div>
                  <div className="p-2 rounded-lg bg-white/[0.03] border border-white/10">
                    <strong className="text-emerald-300 font-mono">2.B:</strong> Calculate or estimate an unknown quantity with units from known quantities via a logical pathway.
                  </div>
                  <div className="p-2 rounded-lg bg-white/[0.03] border border-white/10">
                    <strong className="text-emerald-300 font-mono">2.D:</strong> Predict new values or factors of change of physical quantities using functional dependence.
                  </div>
                  <div className="p-2 rounded-lg bg-white/[0.03] border border-white/10">
                    <strong className="text-emerald-300 font-mono">3.C:</strong> Justify or support a claim using evidence from experimental data, representations, or physical laws.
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
        <span className="font-mono font-bold text-white tabular-nums">{value}</span>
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
