'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  Box,
  Compass,
  Eye,
  Flame,
  Pause,
  Play,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  C2D_TOTAL_S,
  Conservation43Mode,
  Conservation43Params,
  ConservationTrialPoint,
  DEFAULT_CONSERVATION_43_PARAMS,
  ExplosionPresetKind,
  INITIAL_CONSERVATION_TRIALS_43,
  SelectedSystem43,
  TOTAL_WINDOW_43_S,
  evaluateConservation43,
} from '@/lib/physics/conservation-momentum-4-3';
import { Conservation43Viewport } from './conservation43/Conservation43Viewport';
import {
  Conservation43AnalysisPanel,
  Conservation43Tab,
} from './conservation43/Conservation43AnalysisPanel';

interface Conservation43WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onToast?: (msg: string) => void;
}

export const Conservation43Workbench: React.FC<Conservation43WorkbenchProps> = ({
  externalViewMode = '3d',
  onToast,
}) => {
  const [params, setParams] = useState<Conservation43Params>(DEFAULT_CONSERVATION_43_PARAMS);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<Conservation43Tab>('1B');
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [trials, setTrials] = useState<ConservationTrialPoint[]>(INITIAL_CONSERVATION_TRIALS_43);

  useSceneSnapshotBridge(
    'conservation43',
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

  const evaluation = useMemo(() => evaluateConservation43(params), [params]);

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
        if (prev.mode === 'collision_1d') {
          let nextT = prev.simTimeS + dt * 0.65;
          if (nextT > TOTAL_WINDOW_43_S) nextT = 0;
          return { ...prev, simTimeS: nextT };
        }
        if (prev.mode === 'system_boundary') {
          let nextT = prev.sysTimeS + dt * 0.65;
          if (nextT > TOTAL_WINDOW_43_S) nextT = 0;
          return { ...prev, sysTimeS: nextT };
        }
        if (prev.mode === 'explosion_recoil') {
          let nextT = prev.expTimeS + dt * 0.65;
          if (nextT > TOTAL_WINDOW_43_S) nextT = 0;
          return { ...prev, expTimeS: nextT };
        }
        let nextT = prev.c2dTimeS + dt * 0.65;
        if (nextT > C2D_TOTAL_S) nextT = 0;
        return { ...prev, c2dTimeS: nextT };
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const handleModeChange = (mode: Conservation43Mode) => {
    setParams(prev => {
      if (mode === 'collision_1d') {
        return {
          ...prev,
          mode,
          m1Kg: 2.0,
          v1iMs: 6.0,
          m2Kg: 4.0,
          v2iMs: 0.0,
          restitution: 1.0,
          simTimeS: 2.1,
        };
      }
      if (mode === 'system_boundary') {
        return {
          ...prev,
          mode,
          selectedSystem: 'both_carts',
          sysM1Kg: 2.0,
          sysV1iMs: 5.0,
          sysM2Kg: 3.0,
          sysV2iMs: -1.0,
          sysRestitution: 0.5,
          externalForceN: 0.0,
          sysTimeS: 2.1,
        };
      }
      if (mode === 'explosion_recoil') {
        return {
          ...prev,
          mode,
          explosionKind: 'recoil_rest',
          expM1Kg: 2.0,
          expM2Kg: 4.0,
          expM3Kg: 2.0,
          expInitVelMs: 0.0,
          expKickSpeedMs: 6.0,
          expAngle1Deg: 35,
          expAngle2Deg: 145,
          expTimeS: 1.9,
        };
      }
      return {
        ...prev,
        mode: 'collision_2d',
        c2dM1Kg: 2.0,
        c2dM2Kg: 2.0,
        c2dV1iMs: 8.0,
        c2dScatterDeg: 35,
        c2dV1fFrac: 0.72,
        show3DQualitative: false,
        c2dTimeS: 2.0,
      };
    });
  };

  const handleReset = () => {
    handleModeChange(params.mode);
  };

  const handleApplyPreset = (preset: Partial<Conservation43Params>) => {
    setParams(prev => ({
      ...prev,
      ...preset,
    }));
    onToast?.('Applied 3.B verification scenario to 3D Lab');
  };

  const handlePlotCurrentTrial = () => {
    let tr: ConservationTrialPoint;
    if (params.mode === 'collision_1d') {
      const c = evaluation.coll1d;
      tr = {
        id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        mode: 'collision_1d',
        label: `t=${params.simTimeS.toFixed(2)}s (e=${params.restitution.toFixed(1)})`,
        xPrimary: params.simTimeS,
        yPrimary: c.p1NowKgMs,
        xSecondary: params.simTimeS,
        ySecondary: c.v1NowMs,
        xTertiary: params.simTimeS,
        yTertiary: c.f2on1NowN,
      };
    } else if (params.mode === 'system_boundary') {
      const b = evaluation.boundary;
      tr = {
        id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        mode: 'system_boundary',
        label: `${b.systemLabel} t=${params.sysTimeS.toFixed(1)}s`,
        xPrimary: params.sysTimeS,
        yPrimary: b.pSysNow,
        xSecondary: params.sysTimeS,
        ySecondary: b.pPairNow,
        xTertiary: params.sysTimeS,
        yTertiary: b.vCmNowMs,
      };
    } else if (params.mode === 'explosion_recoil') {
      const ex = evaluation.explosion;
      tr = {
        id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        mode: 'explosion_recoil',
        label: `t=${params.expTimeS.toFixed(2)}s`,
        xPrimary: params.expTimeS,
        yPrimary: ex.bodies[0].px,
        xSecondary: params.expTimeS,
        ySecondary: ex.bodies[0].vxMs,
        xTertiary: params.expTimeS,
        yTertiary: ex.hasSplit ? ex.kAfterJ : ex.kBeforeJ,
      };
    } else {
      const d2 = evaluation.coll2d;
      tr = {
        id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        mode: 'collision_2d',
        label: `θ₁=${d2.theta1Deg.toFixed(0)}°`,
        xPrimary: d2.p1fx,
        yPrimary: d2.p1fy,
        xSecondary: params.c2dTimeS,
        ySecondary: d2.hasImpacted ? d2.p1fx : d2.p1ix,
        xTertiary: params.c2dTimeS,
        yTertiary: d2.hasImpacted ? d2.p1fy : 0,
      };
    }
    setTrials(prev => [...prev, tr]);
    setActiveTab('1B');
    onToast?.(`Plotted ${tr.label} onto 1.B graph`);
  };

  const handleClearTrials = () => {
    setTrials(prev => prev.filter(tr => tr.mode !== params.mode));
  };

  const modeButtons: Array<{
    id: Conservation43Mode;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'collision_1d', label: '1D & COM', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'system_boundary', label: 'System 4.3.B', icon: <Box className="w-3.5 h-3.5" /> },
    { id: 'explosion_recoil', label: 'Explosions', icon: <Flame className="w-3.5 h-3.5" /> },
    { id: 'collision_2d', label: '2D / 3D Bnd.', icon: <Compass className="w-3.5 h-3.5" /> },
  ];

  const c = evaluation.coll1d;
  const b = evaluation.boundary;
  const ex = evaluation.explosion;
  const d2 = evaluation.coll2d;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)] select-none">
      {/* Full-Bleed Three.js 3D/2D Viewport */}
      <Conservation43Viewport
        params={params}
        evaluation={evaluation}
        viewMode={externalViewMode}
      />

      {/* Top-Center AP Curriculum Badge */}
      <div className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-2xl bg-[var(--surface-elevated)]/92 border border-emerald-500/30 shadow-xl">
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400">
          4.3 Conservation of Linear Momentum
        </span>
        <span className="text-slate-600">·</span>
        <MathFormula formulaKey="sim-conservation43-header" className="text-emerald-200 text-xs" />
        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="ml-1 px-2.5 py-0.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-[10px] font-mono font-bold flex items-center gap-1 transition cursor-pointer"
        >
          <BookOpen className="w-3 h-3" />
          <span>CED 4.3</span>
        </button>
      </div>

      {/* Left Floating Controls Dock */}
      <aside className="fixed left-3 top-[68px] z-20 w-[300px] max-h-[calc(100vh-146px)] bg-[var(--surface-elevated)]/92 border border-emerald-500/25 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-200">
        <div className="px-3.5 py-2.5 border-b border-emerald-500/20 bg-emerald-950/30 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
              Conservation Controls
            </div>
            <div className="text-[11px] text-slate-300 font-semibold">
              System Selection &amp; v_cm Invariance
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
          {/* MODE 1: 1D COLLISIONS & COM INVARIANCE                         */}
          {/* ============================================================== */}
          {params.mode === 'collision_1d' && (
            <div className="space-y-2.5 p-2.5 rounded-xl bg-slate-950/75 border border-white/10">
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setParams(p => ({ ...p, restitution: 1.0, m1Kg: 2, v1iMs: 6, m2Kg: 4, v2iMs: 0 }))
                  }
                  className="py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-emerald-300 cursor-pointer"
                >
                  Elastic e=1
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setParams(p => ({ ...p, restitution: 0.0, m1Kg: 2, v1iMs: 6, m2Kg: 4, v2iMs: 0 }))
                  }
                  className="py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-amber-300 cursor-pointer"
                >
                  Sticky e=0
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setParams(p => ({ ...p, restitution: 1.0, m1Kg: 3, v1iMs: 5, m2Kg: 3, v2iMs: -3 }))
                  }
                  className="py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-sky-300 cursor-pointer"
                >
                  Equal Mass
                </button>
              </div>

              <SliderRow
                label="Time Scrubber (t)"
                value={`${params.simTimeS.toFixed(2)} s`}
                min={0}
                max={TOTAL_WINDOW_43_S}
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
                max={10}
                step={0.5}
                num={params.m1Kg}
                accent="emerald"
                onChange={val => setParams(p => ({ ...p, m1Kg: val }))}
              />
              <SliderRow
                label="Cart 1 Initial Vel (v₁i)"
                value={`${params.v1iMs >= 0 ? '+' : ''}${params.v1iMs.toFixed(1)} m/s`}
                min={-10}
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
                max={10}
                step={0.5}
                num={params.m2Kg}
                accent="amber"
                onChange={val => setParams(p => ({ ...p, m2Kg: val }))}
              />
              <SliderRow
                label="Cart 2 Initial Vel (v₂i)"
                value={`${params.v2iMs >= 0 ? '+' : ''}${params.v2iMs.toFixed(1)} m/s`}
                min={-10}
                max={10}
                step={0.5}
                num={params.v2iMs}
                accent="amber"
                onChange={val => setParams(p => ({ ...p, v2iMs: val }))}
              />
              <SliderRow
                label="Restitution (e)"
                value={params.restitution.toFixed(2)}
                min={0}
                max={1}
                step={0.05}
                num={params.restitution}
                accent="sky"
                onChange={val => setParams(p => ({ ...p, restitution: val }))}
              />
            </div>
          )}

          {/* ============================================================== */}
          {/* MODE 2: SYSTEM SELECTION & BOUNDARY AUDIT (LO 4.3.B)           */}
          {/* ============================================================== */}
          {params.mode === 'system_boundary' && (
            <div className="space-y-2.5 p-2.5 rounded-xl bg-slate-950/75 border border-white/10">
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase text-slate-400">
                  Select System Boundary (LO 4.3.B)
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {(
                    [
                      { id: 'cart1_only', label: '{Cart 1 Only}' },
                      { id: 'cart2_only', label: '{Cart 2 Only}' },
                      { id: 'both_carts', label: '{Cart 1 + 2}' },
                      { id: 'carts_plus_env', label: '{Carts + Env}' },
                    ] as Array<{ id: SelectedSystem43; label: string }>
                  ).map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setParams(p => ({ ...p, selectedSystem: opt.id }))}
                      className={`py-1.5 px-2 rounded-lg border text-[10px] font-mono cursor-pointer ${
                        params.selectedSystem === opt.id
                          ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200 font-bold'
                          : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <SliderRow
                label="Time Scrubber (t)"
                value={`${params.sysTimeS.toFixed(2)} s`}
                min={0}
                max={TOTAL_WINDOW_43_S}
                step={0.02}
                num={params.sysTimeS}
                accent="sky"
                onChange={val => {
                  setIsPlaying(false);
                  setParams(p => ({ ...p, sysTimeS: val }));
                }}
              />
              <SliderRow
                label="External Force (F_net,ext)"
                value={`${params.externalForceN >= 0 ? '+' : ''}${params.externalForceN.toFixed(1)} N`}
                min={-12}
                max={12}
                step={1}
                num={params.externalForceN}
                accent="rose"
                onChange={val => setParams(p => ({ ...p, externalForceN: val }))}
              />
              <button
                type="button"
                onClick={() => setParams(p => ({ ...p, externalForceN: 0 }))}
                className="w-full py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 text-[10px] font-mono font-semibold cursor-pointer"
              >
                Set F_net,ext = 0 N (Isolate Cart Pair)
              </button>
              <SliderRow
                label="Collision Restitution (e)"
                value={params.sysRestitution.toFixed(2)}
                min={0}
                max={1}
                step={0.1}
                num={params.sysRestitution}
                accent="sky"
                onChange={val => setParams(p => ({ ...p, sysRestitution: val }))}
              />
            </div>
          )}

          {/* ============================================================== */}
          {/* MODE 3: EXPLOSIONS & MULTI-BODY RECOIL                         */}
          {/* ============================================================== */}
          {params.mode === 'explosion_recoil' && (
            <div className="space-y-2.5 p-2.5 rounded-xl bg-slate-950/75 border border-white/10">
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'recoil_rest', label: '1D Rest' },
                    { id: 'moving_split', label: 'Moving' },
                    { id: 'burst_2d_3body', label: '3-Body 2D' },
                  ] as Array<{ id: ExplosionPresetKind; label: string }>
                ).map(kind => (
                  <button
                    key={kind.id}
                    type="button"
                    onClick={() =>
                      setParams(p => ({
                        ...p,
                        explosionKind: kind.id,
                        expInitVelMs: kind.id === 'recoil_rest' ? 0 : 3.0,
                      }))
                    }
                    className={`py-1 rounded-lg border text-[10px] font-mono cursor-pointer ${
                      params.explosionKind === kind.id
                        ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200 font-bold'
                        : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {kind.label}
                  </button>
                ))}
              </div>

              <SliderRow
                label="Time Scrubber (t_split=1.0s)"
                value={`${params.expTimeS.toFixed(2)} s`}
                min={0}
                max={TOTAL_WINDOW_43_S}
                step={0.02}
                num={params.expTimeS}
                accent="sky"
                onChange={val => {
                  setIsPlaying(false);
                  setParams(p => ({ ...p, expTimeS: val }));
                }}
              />
              <SliderRow
                label="Initial Velocity (v₀)"
                value={`${params.expInitVelMs >= 0 ? '+' : ''}${params.expInitVelMs.toFixed(1)} m/s`}
                min={-6}
                max={6}
                step={0.5}
                num={params.expInitVelMs}
                accent="sky"
                onChange={val => setParams(p => ({ ...p, expInitVelMs: val }))}
              />
              <SliderRow
                label="Separation Kick Speed"
                value={`${params.expKickSpeedMs.toFixed(1)} m/s`}
                min={1}
                max={10}
                step={0.5}
                num={params.expKickSpeedMs}
                accent="amber"
                onChange={val => setParams(p => ({ ...p, expKickSpeedMs: val }))}
              />
              <SliderRow
                label="Fragment 1 Mass (m₁)"
                value={`${params.expM1Kg.toFixed(1)} kg`}
                min={0.5}
                max={8}
                step={0.5}
                num={params.expM1Kg}
                accent="emerald"
                onChange={val => setParams(p => ({ ...p, expM1Kg: val }))}
              />
              <SliderRow
                label="Fragment 2 Mass (m₂)"
                value={`${params.expM2Kg.toFixed(1)} kg`}
                min={0.5}
                max={8}
                step={0.5}
                num={params.expM2Kg}
                accent="amber"
                onChange={val => setParams(p => ({ ...p, expM2Kg: val }))}
              />
              {params.explosionKind === 'burst_2d_3body' && (
                <SliderRow
                  label="Fragment 3 Mass (m₃)"
                  value={`${params.expM3Kg.toFixed(1)} kg`}
                  min={0.5}
                  max={8}
                  step={0.5}
                  num={params.expM3Kg}
                  accent="sky"
                  onChange={val => setParams(p => ({ ...p, expM3Kg: val }))}
                />
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* MODE 4: 2D GLANCING COLLISION & 3D QUALITATIVE BOUNDARY        */}
          {/* ============================================================== */}
          {params.mode === 'collision_2d' && (
            <div className="space-y-2.5 p-2.5 rounded-xl bg-slate-950/75 border border-white/10">
              <SliderRow
                label="Time Scrubber (Impact=1.2s)"
                value={`${params.c2dTimeS.toFixed(2)} s`}
                min={0}
                max={C2D_TOTAL_S}
                step={0.02}
                num={params.c2dTimeS}
                accent="sky"
                onChange={val => {
                  setIsPlaying(false);
                  setParams(p => ({ ...p, c2dTimeS: val }));
                }}
              />
              <SliderRow
                label="Puck 1 Mass (m₁)"
                value={`${params.c2dM1Kg.toFixed(1)} kg`}
                min={0.5}
                max={8}
                step={0.5}
                num={params.c2dM1Kg}
                accent="emerald"
                onChange={val => setParams(p => ({ ...p, c2dM1Kg: val }))}
              />
              <SliderRow
                label="Puck 2 Mass (m₂)"
                value={`${params.c2dM2Kg.toFixed(1)} kg`}
                min={0.5}
                max={8}
                step={0.5}
                num={params.c2dM2Kg}
                accent="amber"
                onChange={val => setParams(p => ({ ...p, c2dM2Kg: val }))}
              />
              <SliderRow
                label="Incoming Speed (v₁i)"
                value={`${params.c2dV1iMs.toFixed(1)} m/s`}
                min={2}
                max={12}
                step={0.5}
                num={params.c2dV1iMs}
                accent="sky"
                onChange={val => setParams(p => ({ ...p, c2dV1iMs: val }))}
              />
              <SliderRow
                label="Puck 1 Scatter Angle (θ₁)"
                value={`${params.c2dScatterDeg.toFixed(0)}°`}
                min={10}
                max={75}
                step={5}
                num={params.c2dScatterDeg}
                accent="emerald"
                onChange={val => setParams(p => ({ ...p, c2dScatterDeg: val }))}
              />
              <SliderRow
                label="Puck 1 Post-Speed Ratio (v₁f/v₁i)"
                value={`${(params.c2dV1fFrac * 100).toFixed(0)}%`}
                min={0.2}
                max={0.92}
                step={0.04}
                num={params.c2dV1fFrac}
                accent="amber"
                onChange={val => setParams(p => ({ ...p, c2dV1fFrac: val }))}
              />

              <button
                type="button"
                onClick={() =>
                  setParams(p => ({ ...p, show3DQualitative: !p.show3DQualitative }))
                }
                className={`w-full py-1.5 px-2.5 rounded-xl border text-[10px] font-semibold transition cursor-pointer ${
                  params.show3DQualitative
                    ? 'bg-amber-500/25 border-amber-400/50 text-amber-200'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                {params.show3DQualitative
                  ? '3D Qualitative z-Split: ON (Boundary Stmt.)'
                  : 'Enable 3D Qualitative z-Split (Boundary)'}
              </button>
            </div>
          )}

          {/* ============================================================== */}
          {/* LIVE TELEMETRY GRID                                            */}
          {/* ============================================================== */}
          {params.mode === 'collision_1d' && (
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
              <MetricTile label="TOTAL p_sys = p₁+p₂" value={`${c.pSysKgMs.toFixed(1)} kg·m/s`} tone="sky" />
              <MetricTile label="COM VELOCITY v_cm" value={`${c.vCmMs.toFixed(2)} m/s`} tone="emerald" />
              <MetricTile label="IMPULSES J₂→₁ / J₁→₂" value={`${c.j2on1Ns.toFixed(1)} / ${c.j1on2Ns.toFixed(1)}`} tone="amber" />
              <MetricTile label="ENERGY CHANGE ΔK" value={`${c.deltaKJ.toFixed(1)} J`} tone={Math.abs(c.deltaKJ) < 0.05 ? 'emerald' : 'rose'} />
            </div>
          )}

          {params.mode === 'system_boundary' && (
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
              <MetricTile label="p_sys(0) → p_sys(t)" value={`${b.pSys0.toFixed(1)} → ${b.pSysNow.toFixed(1)}`} tone="sky" />
              <MetricTile label="Δp_sys = J_ext" value={`${b.deltaPSys.toFixed(1)} N·s`} tone={b.isConserved ? 'emerald' : 'rose'} />
              <MetricTile label="p_pair / p_env" value={`${b.pPairNow.toFixed(1)} / ${b.pEnvNow.toFixed(1)}`} tone="amber" />
              <MetricTile label="BOUNDARY STATE" value={b.isConserved ? 'CONSERVED' : 'OPEN (Δp≠0)'} tone={b.isConserved ? 'emerald' : 'rose'} />
            </div>
          )}

          {params.mode === 'explosion_recoil' && (
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
              <MetricTile label="Σp_x (Before→After)" value={`${ex.pSysX0.toFixed(1)} → ${ex.pSysXNow.toFixed(1)}`} tone="sky" />
              <MetricTile label="COM v_cm (const)" value={`(${ex.vCmXMs.toFixed(1)}, ${ex.vCmYMs.toFixed(1)})`} tone="emerald" />
              <MetricTile label="KINETIC GAIN ΔK" value={`+${ex.deltaKJ.toFixed(1)} J`} tone="amber" />
              <MetricTile label="Σp_y BALANCE" value={`${ex.pSysYNow.toFixed(2)} kg·m/s`} tone="slate" />
            </div>
          )}

          {params.mode === 'collision_2d' && (
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
              <MetricTile label="Σp_x (p₁fx+p₂fx)" value={`${d2.pSysXAfter.toFixed(1)} / ${d2.pSysXBefore.toFixed(1)}`} tone="emerald" />
              <MetricTile label="Σp_y (p₁fy+p₂fy)" value={`${d2.pSysYAfter.toFixed(2)} kg·m/s`} tone="sky" />
              <MetricTile label="PUCK 2 ANGLE / SPEED" value={`${d2.theta2Deg.toFixed(0)}° · ${d2.v2fMs.toFixed(1)}m/s`} tone="amber" />
              <MetricTile label="COM VELOCITY v_cm,x" value={`${d2.vCmXMs.toFixed(2)} m/s`} tone="slate" />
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
              onClick={() => setParams(p => ({ ...p, showComBeacon: !p.showComBeacon }))}
              className={`flex-1 py-1.5 px-1.5 rounded-xl border text-[10px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${
                params.showComBeacon
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-slate-950/70 border-white/10 text-slate-400'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>COM</span>
            </button>
            <button
              type="button"
              onClick={() => setParams(p => ({ ...p, showBoundaryBox: !p.showBoundaryBox }))}
              className={`flex-1 py-1.5 px-1.5 rounded-xl border text-[10px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${
                params.showBoundaryBox
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-slate-950/70 border-white/10 text-slate-400'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>Boundary</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Right Floating Analysis Panel (Skills 1.B, 1.A, 2.C, 3.A, 3.B) */}
      <Conservation43AnalysisPanel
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
            <span>Cart 1 (p₁) / Closed System</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
            <span>Cart 2 (p₂)</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" />
            <span>p_sys &amp; COM (v_cm)</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400 inline-block" />
            <span>Internal F / External F_ext</span>
          </span>
        </div>
      </div>

      {/* Official AP CED Topic 4.3 Modal */}
      {showCedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
          <div className="w-full max-w-2xl max-h-[85vh] bg-[var(--surface-elevated)] border border-emerald-500/35 rounded-3xl shadow-2xl overflow-hidden flex flex-col text-slate-200">
            <div className="px-6 py-4 border-b border-emerald-500/20 bg-emerald-950/35 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
                  AP Physics C: Mechanics · Unit 4 Course Framework (CED Pages 85–86)
                </div>
                <h2 className="text-base font-bold text-white">
                  Topic 4.3: Conservation of Linear Momentum — Course Requirements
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
              {/* LO 4.3.A */}
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-emerald-500/25 space-y-2">
                <div className="text-[10px] font-mono uppercase font-bold text-emerald-400">
                  Learning Objective 4.3.A · System Conservation &amp; COM Velocity
                </div>
                <p className="text-slate-100 font-medium">
                  Describe the behavior of a system using conservation of linear momentum.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <MathFormula formulaKey="sim-conservation43-vcm" className="text-sky-200 text-xs" />
                  <MathFormula formulaKey="sim-conservation43-cons" className="text-emerald-200 text-xs" />
                  <MathFormula formulaKey="sim-conservation43-j" className="text-amber-200 text-xs" />
                </div>
                <div className="space-y-1.5 pt-1">
                  <CedRow code="4.3.A.1" text="Objects with individual momenta act as one system with v_cm = (Σp_i)/(Σm_i); v_cm is constant when F_net,ext = 0." />
                  <CedRow code="4.3.A.2" text="Total momentum of a system is the vector sum of the momenta of its constituent parts." />
                  <CedRow code="4.3.A.3" text="Equal-and-opposite Newton’s 3rd law impulses cancel inside a closed system (J₂→₁ = −J₁→₂); external changes equal J = Δp." />
                  <CedRow code="4.3.A.4" text="Conservation applies immediately before and immediately after collisions or explosions." />
                </div>
                <div className="p-2.5 rounded-xl bg-amber-950/35 border border-amber-500/30 text-amber-100 text-[11px]">
                  <strong className="text-amber-300 font-mono">BOUNDARY STATEMENT:</strong> AP
                  Physics C: Mechanics only expects quantitative analysis in 1D and 2D; 3D
                  collisions may be analyzed qualitatively.
                </div>
              </div>

              {/* LO 4.3.B */}
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-sky-500/25 space-y-2">
                <div className="text-[10px] font-mono uppercase font-bold text-sky-400">
                  Learning Objective 4.3.B · System Selection &amp; Environment Transfer
                </div>
                <p className="text-slate-100 font-medium">
                  Describe how the selection of a system determines whether the momentum of that
                  system changes.
                </p>
                <div className="space-y-1.5 pt-1">
                  <CedRow code="4.3.B.1" text="Momentum is conserved in all interactions." />
                  <CedRow code="4.3.B.2" text="If the net external force on the selected system is zero, total momentum of the system is constant." />
                  <CedRow code="4.3.B.3" text="If the net external force on the selected system is nonzero, momentum transfers between system and environment." />
                </div>
              </div>

              {/* Suggested Skills */}
              <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-white/15 space-y-2">
                <div className="text-[10px] font-mono uppercase font-bold text-emerald-400">
                  Suggested Skills (AP Science Practices: 1.B, 1.A, 2.C, 3.A, 3.B)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2 rounded-lg bg-white/[0.03] border border-white/10">
                    <strong className="text-emerald-300 font-mono">1.B:</strong> Create quantitative graphs with appropriate scales, units, and plotted data.
                  </div>
                  <div className="p-2 rounded-lg bg-white/[0.03] border border-white/10">
                    <strong className="text-emerald-300 font-mono">1.A:</strong> Create diagrams, tables, charts, or schematics representing physical situations.
                  </div>
                  <div className="p-2 rounded-lg bg-white/[0.03] border border-white/10">
                    <strong className="text-emerald-300 font-mono">2.C:</strong> Compare physical quantities across scenarios or before/after times.
                  </div>
                  <div className="p-2 rounded-lg bg-white/[0.03] border border-white/10">
                    <strong className="text-emerald-300 font-mono">3.A &amp; 3.B:</strong> Design experimental procedures and apply conservation laws to test claims.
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
