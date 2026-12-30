'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  BookOpen,
  GitBranch,
  Info,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  StepForward,
  X,
  Zap,
} from 'lucide-react';
import {
  ConcentricSwitchState,
  DEFAULT_REDISTRIBUTION_102_PARAMS,
  InductionStage,
  Redistribution102Mode,
  Redistribution102Params,
  evaluateRedistribution102,
} from '@/lib/physics/redistribution-10-2';
import MathFormula from '@/components/ui/MathFormula';
import Redistribution102Viewport from './redistribution102/Redistribution102Viewport';
import Redistribution102AnalysisPanel, { AnalysisTab102 } from './redistribution102/Redistribution102AnalysisPanel';

interface Redistribution102WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
  onToast?: (msg: string) => void;
  onTelemetryUpdate?: (summary: string) => void;
}

const MODE_META: {
  id: Redistribution102Mode;
  label: string;
  ek: string;
  icon: React.ReactNode;
}[] = [
  { id: 'contact_equipotential', label: 'Contact & Wire', ek: '10.2.A.1', icon: <Zap className="w-3.5 h-3.5" /> },
  { id: 'sequential_spheres', label: '3-Sphere Chain', ek: '10.2.A.1', icon: <GitBranch className="w-3.5 h-3.5" /> },
  { id: 'grounding_induction', label: 'Induction Lab', ek: '10.2.A.2–3', icon: <Anchor className="w-3.5 h-3.5" /> },
  { id: 'concentric_grounding', label: 'Concentric Shell', ek: '10.2.A.1–3', icon: <Layers className="w-3.5 h-3.5" /> },
];

export const Redistribution102Workbench: React.FC<Redistribution102WorkbenchProps> = ({
  externalViewMode = '3d',
  onToast,
  onTelemetryUpdate,
}) => {
  const [params, setParams] = useState<Redistribution102Params>(DEFAULT_REDISTRIBUTION_102_PARAMS);
  const [activeTab, setActiveTab] = useState<AnalysisTab102>('charts');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  useSceneSnapshotBridge(
    'redistribution102',
    () => ({ params, activeTab, isPlaying }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
      if (typeof saved.activeTab === 'string') setActiveTab(() => saved.activeTab as typeof activeTab);
      if (typeof saved.isPlaying === 'boolean') setIsPlaying(saved.isPlaying);
    }
  );
  const [flowPhase, setFlowPhase] = useState<number>(0);
  const [showCedModal, setShowCedModal] = useState<boolean>(false);

  const viewMode: '3d' | '2d' = externalViewMode;
  const evaluation = useMemo(() => evaluateRedistribution102(params), [params]);

  const onTelemetryRef = useRef(onTelemetryUpdate);
  useEffect(() => {
    onTelemetryRef.current = onTelemetryUpdate;
  }, [onTelemetryUpdate]);

  useEffect(() => {
    onTelemetryRef.current?.(evaluation.insightSummary);
  }, [evaluation.insightSummary]);

  // Playback animation loop for charge transfer, sequential touching, 4-stage induction, & switch cycling
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTime = performance.now();
    let stepAccum = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      stepAccum += dt;

      setFlowPhase(prev => (prev + dt * 0.85) % 1);

      if (params.mode === 'contact_equipotential') {
        setParams(prev => {
          const nextPct = prev.contactProgressPct + dt * 36;
          if (nextPct >= 100) {
            setIsPlaying(false);
            return { ...prev, contactProgressPct: 100 };
          }
          return { ...prev, contactProgressPct: Number(nextPct.toFixed(1)) };
        });
      } else if (params.mode === 'sequential_spheres') {
        if (stepAccum >= 1.25) {
          stepAccum = 0;
          setParams(prev => {
            if (prev.seqStep >= 3) {
              setIsPlaying(false);
              return prev;
            }
            return { ...prev, seqStep: (prev.seqStep + 1) as 0 | 1 | 2 | 3 };
          });
        }
      } else if (params.mode === 'grounding_induction') {
        if (stepAccum >= 1.35) {
          stepAccum = 0;
          setParams(prev => {
            if (prev.indStage >= 4) {
              setIsPlaying(false);
              return prev;
            }
            return { ...prev, indStage: (prev.indStage + 1) as InductionStage };
          });
        }
      } else if (params.mode === 'concentric_grounding') {
        if (stepAccum >= 1.45) {
          stepAccum = 0;
          const order: ConcentricSwitchState[] = ['isolated', 'wire_inner_outer', 'ground_outer', 'ground_inner'];
          setParams(prev => {
            const idx = order.indexOf(prev.concSwitchState);
            const nextIdx = (idx + 1) % order.length;
            return { ...prev, concSwitchState: order[nextIdx] };
          });
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, params.mode]);

  const handleReset = () => {
    setIsPlaying(false);
    setFlowPhase(0);
    setParams(prev => ({
      ...DEFAULT_REDISTRIBUTION_102_PARAMS,
      mode: prev.mode,
    }));
    onToast?.('Reset Topic 10.2 redistribution workbench to default values.');
  };

  const handleStep = () => {
    setIsPlaying(false);
    setFlowPhase(prev => (prev + 0.25) % 1);
    setParams(prev => {
      if (prev.mode === 'contact_equipotential') {
        const next = prev.contactProgressPct >= 100 ? 0 : Math.min(100, prev.contactProgressPct + 20);
        return { ...prev, contactProgressPct: next };
      }
      if (prev.mode === 'sequential_spheres') {
        const next = ((prev.seqStep + 1) % 4) as 0 | 1 | 2 | 3;
        return { ...prev, seqStep: next };
      }
      if (prev.mode === 'grounding_induction') {
        const next = ((prev.indStage % 4) + 1) as InductionStage;
        return { ...prev, indStage: next, indWrongOrder: false };
      }
      const order: ConcentricSwitchState[] = ['isolated', 'wire_inner_outer', 'ground_outer', 'ground_inner'];
      const next = order[(order.indexOf(prev.concSwitchState) + 1) % order.length];
      return { ...prev, concSwitchState: next };
    });
  };

  const handlePlayToggle = () => {
    if (!isPlaying) {
      if (params.mode === 'contact_equipotential' && params.contactProgressPct >= 99) {
        setParams(prev => ({ ...prev, contactProgressPct: 0 }));
      } else if (params.mode === 'sequential_spheres' && params.seqStep >= 3) {
        setParams(prev => ({ ...prev, seqStep: 0 }));
      } else if (params.mode === 'grounding_induction' && params.indStage >= 4) {
        setParams(prev => ({ ...prev, indStage: 1, indWrongOrder: false }));
      }
    }
    setIsPlaying(p => !p);
  };

  const handleLoadPreset = (preset: Partial<Redistribution102Params>) => {
    setIsPlaying(false);
    setParams(prev => ({ ...prev, ...preset }));
    onToast?.('Loaded Topic 10.2 scenario into 3D stage.');
  };

  return (
    <div
      data-testid="redistribution102-workbench"
      className="relative w-full h-screen overflow-hidden bg-[var(--surface-canvas)] text-slate-100 select-none"
    >
      {/* Full-Bleed 3D / 2D Interactive Redistribution Stage */}
      <div className="absolute inset-0 z-0">
        <Redistribution102Viewport
          params={params}
          evaluation={evaluation}
          viewMode={viewMode}
          flowPhase={flowPhase}
        />
      </div>

      {/* Top-Center Header Pill (Strictly positioned below global top nav bar at top-[72px]) */}
      <div className="pointer-events-auto fixed top-[72px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-full bg-[var(--surface-elevated)]/95 border border-sky-400/25 shadow-[0_10px_30px_rgba(2,6,23,0.65)]">
        <span className="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/35 text-[10px] font-bold tracking-wider text-sky-300 uppercase whitespace-nowrap">
          Topic 10.2
        </span>
        <span className="text-xs font-bold text-slate-100 whitespace-nowrap">
          Redistribution of Charge
        </span>
        <span className="hidden xl:inline-flex items-center text-[11px] text-sky-200 border-l border-slate-700 pl-3 whitespace-nowrap">
          <MathFormula formulaKey="sim-redistribution102-header" />
        </span>
        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-800/90 hover:bg-sky-500/20 border border-sky-400/30 text-[10.5px] font-semibold text-sky-200 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-3 h-3" />
          <span>CED 10.2</span>
        </button>
      </div>

      {/* Left Control Dock (w-[304px]) */}
      <aside
        aria-label="Topic 10.2 Redistribution Controls"
        className="pointer-events-auto fixed top-[74px] left-4 bottom-16 w-[304px] z-20 flex flex-col rounded-2xl bg-[var(--surface-elevated)]/95 border border-sky-400/20 shadow-[0_18px_50px_rgba(2,6,23,0.7)] overflow-hidden"
      >
        <div className="flex items-center gap-2.5 px-3.5 py-2.5 border-b border-sky-400/15 bg-[var(--surface-canvas)]">
          <Sliders className="w-4 h-4 text-sky-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-100 leading-tight">10.2 Charge Transfer Lab</div>
            <div className="text-[10px] font-mono text-sky-300/90">
              {MODE_META.find(m => m.id === params.mode)?.ek ?? '10.2.A'}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3.5 text-xs">
          {/* 4 Mode Selector Grid */}
          <div className="grid grid-cols-2 gap-1.5">
            {MODE_META.map(m => {
              const active = params.mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setParams(prev => ({ ...prev, mode: m.id }));
                  }}
                  className={`flex flex-col items-start gap-0.5 px-2.5 py-2 rounded-xl border text-left transition-colors ${
                    active
                      ? 'bg-sky-500/18 border-sky-400/60 text-sky-100'
                      : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-bold">
                    <span className={active ? 'text-sky-300' : 'text-slate-500'}>{m.icon}</span>
                    <span>{m.label}</span>
                  </div>
                  <span className="text-[9.5px] font-mono text-slate-400">{m.ek}</span>
                </button>
              );
            })}
          </div>

          {/* MODE 1 CONTROLS: CONTACT & WIRE */}
          {params.mode === 'contact_equipotential' && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setParams(prev => ({ ...prev, q1InitMicroC: 9, q2InitMicroC: -3, r1M: 0.4, r2M: 0.8, contactProgressPct: 0 }));
                  }}
                  className="py-1.5 px-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-[10px] font-bold text-rose-200 whitespace-nowrap"
                >
                  Attract→Repel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setParams(prev => ({ ...prev, q1InitMicroC: 8, q2InitMicroC: 0, r1M: 0.4, r2M: 0.8, contactProgressPct: 0 }));
                  }}
                  className="py-1.5 px-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-[10px] font-bold text-sky-200 whitespace-nowrap"
                >
                  Touch Neutral
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setParams(prev => ({ ...prev, contactProgressPct: 0 }));
                    setIsPlaying(true);
                  }}
                  className="py-1.5 px-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-[10px] font-bold text-amber-200 whitespace-nowrap"
                >
                  0→100% Flow
                </button>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Contact Transfer Progress</span>
                  <span className="font-mono font-bold text-amber-300">
                    {params.contactProgressPct.toFixed(0)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={params.contactProgressPct}
                  onChange={e => {
                    setIsPlaying(false);
                    setParams(prev => ({ ...prev, contactProgressPct: Number(e.target.value) }));
                  }}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Initial Charge Q₁ (Left)</span>
                  <span className="font-mono font-bold text-rose-300">
                    {params.q1InitMicroC >= 0 ? '+' : ''}
                    {params.q1InitMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={params.q1InitMicroC}
                  onChange={e => setParams(prev => ({ ...prev, q1InitMicroC: Number(e.target.value) }))}
                  className="w-full accent-rose-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Initial Charge Q₂ (Right)</span>
                  <span className="font-mono font-bold text-sky-300">
                    {params.q2InitMicroC >= 0 ? '+' : ''}
                    {params.q2InitMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={params.q2InitMicroC}
                  onChange={e => setParams(prev => ({ ...prev, q2InitMicroC: Number(e.target.value) }))}
                  className="w-full accent-sky-400"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-slate-300">Radius R₁</span>
                    <span className="font-mono font-bold text-sky-300">{params.r1M.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.25}
                    max={0.85}
                    step={0.05}
                    value={params.r1M}
                    onChange={e => setParams(prev => ({ ...prev, r1M: Number(e.target.value) }))}
                    className="w-full accent-sky-400"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-slate-300">Radius R₂</span>
                    <span className="font-mono font-bold text-rose-300">{params.r2M.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.25}
                    max={0.85}
                    step={0.05}
                    value={params.r2M}
                    onChange={e => setParams(prev => ({ ...prev, r2M: Number(e.target.value) }))}
                    className="w-full accent-rose-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* MODE 2 CONTROLS: 3-SPHERE SEQUENTIAL TOUCH */}
          {params.mode === 'sequential_spheres' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { step: 0, text: '0. Initial' },
                    { step: 1, text: '1. Touch A ↔ B' },
                    { step: 2, text: '2. Touch B ↔ C' },
                    { step: 3, text: '3. Touch A ↔ C' },
                  ] as const
                ).map(item => (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setParams(prev => ({ ...prev, seqStep: item.step }));
                    }}
                    className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-bold transition-colors ${
                      params.seqStep === item.step
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                        : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {item.text}
                  </button>
                ))}
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Initial Q_A</span>
                  <span className="font-mono font-bold text-rose-300">
                    {params.seqQ1InitMicroC >= 0 ? '+' : ''}
                    {params.seqQ1InitMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={1}
                  value={params.seqQ1InitMicroC}
                  onChange={e => setParams(prev => ({ ...prev, seqQ1InitMicroC: Number(e.target.value) }))}
                  className="w-full accent-rose-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Initial Q_B</span>
                  <span className="font-mono font-bold text-sky-300">
                    {params.seqQ2InitMicroC >= 0 ? '+' : ''}
                    {params.seqQ2InitMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={1}
                  value={params.seqQ2InitMicroC}
                  onChange={e => setParams(prev => ({ ...prev, seqQ2InitMicroC: Number(e.target.value) }))}
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Initial Q_C</span>
                  <span className="font-mono font-bold text-amber-300">
                    {params.seqQ3InitMicroC >= 0 ? '+' : ''}
                    {params.seqQ3InitMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={1}
                  value={params.seqQ3InitMicroC}
                  onChange={e => setParams(prev => ({ ...prev, seqQ3InitMicroC: Number(e.target.value) }))}
                  className="w-full accent-amber-400"
                />
              </label>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setParams(prev => ({ ...prev, seqR1M: 0.5, seqR2M: 0.5, seqR3M: 0.5 }))}
                  className="py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-[10.5px] font-semibold text-slate-200"
                >
                  Identical Radii
                </button>
                <button
                  type="button"
                  onClick={() => setParams(prev => ({ ...prev, seqR1M: 0.35, seqR2M: 0.55, seqR3M: 0.7 }))}
                  className="py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-[10.5px] font-semibold text-slate-200"
                >
                  Unequal (R_A &lt; R_C)
                </button>
              </div>
            </div>
          )}

          {/* MODE 3 CONTROLS: GROUNDING & CHARGING BY INDUCTION */}
          {params.mode === 'grounding_induction' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setParams(prev => ({
                      ...prev,
                      indSubMode: 'charging_by_induction',
                      indStage: 2,
                      indWrongOrder: false,
                    }))
                  }
                  className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-bold transition-colors ${
                    params.indSubMode === 'charging_by_induction'
                      ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                      : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-400'
                  }`}
                >
                  Charging by Induction
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setParams(prev => ({
                      ...prev,
                      indSubMode: 'isolated_grounding',
                      indStage: 2,
                      indWrongOrder: false,
                    }))
                  }
                  className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-bold transition-colors ${
                    params.indSubMode === 'isolated_grounding'
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                      : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-400'
                  }`}
                >
                  Isolated Grounding
                </button>
              </div>

              {params.indSubMode === 'charging_by_induction' ? (
                <>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { st: 1, text: '1. Polarize' },
                        { st: 2, text: '2. Ground (V=0)' },
                        { st: 3, text: '3. Open Switch' },
                        { st: 4, text: '4. Remove Rod' },
                      ] as const
                    ).map(item => (
                      <button
                        key={item.st}
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setParams(prev => ({ ...prev, indStage: item.st, indWrongOrder: false }));
                        }}
                        className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-bold transition-colors ${
                          params.indStage === item.st && !params.indWrongOrder
                            ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                            : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {item.text}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setParams(prev => ({
                        ...prev,
                        indStage: 4,
                        indWrongOrder: !prev.indWrongOrder,
                      }));
                    }}
                    className={`w-full py-1.5 px-2.5 rounded-lg border text-[10.5px] font-bold transition-colors ${
                      params.indWrongOrder
                        ? 'bg-rose-500/20 border-rose-400/60 text-rose-200'
                        : 'bg-[var(--surface-canvas)] border-slate-700 text-slate-300 hover:border-rose-400/40'
                    }`}
                  >
                    {params.indWrongOrder
                      ? 'Wrong Order Active: Rod Removed First (Q = 0!)'
                      : 'Test Mistake: Remove Rod Before Ground'}
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setParams(prev => ({ ...prev, indStage: 1 }))}
                    className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-bold ${
                      params.indStage === 1
                        ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                        : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-400'
                    }`}
                  >
                    Switch OPEN
                  </button>
                  <button
                    type="button"
                    onClick={() => setParams(prev => ({ ...prev, indStage: 2 }))}
                    className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-bold ${
                      params.indStage >= 2
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                        : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-400'
                    }`}
                  >
                    Connect to Ground
                  </button>
                </div>
              )}

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">
                    {params.indSubMode === 'charging_by_induction' ? 'External Rod Charge Q_ext' : 'Initial Conductor Q'}
                  </span>
                  <span className="font-mono font-bold text-rose-300">
                    {params.indSourceQMicroC >= 0 ? '+' : ''}
                    {params.indSourceQMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={params.indSourceQMicroC}
                  onChange={e => setParams(prev => ({ ...prev, indSourceQMicroC: Number(e.target.value) }))}
                  className="w-full accent-rose-400"
                />
              </label>

              {params.indSubMode === 'charging_by_induction' && (
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300">Source Distance d</span>
                    <span className="font-mono font-bold text-sky-300">{params.indDistanceM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={1.2}
                    max={2.8}
                    step={0.1}
                    value={params.indDistanceM}
                    onChange={e => setParams(prev => ({ ...prev, indDistanceM: Number(e.target.value) }))}
                    className="w-full accent-sky-400"
                  />
                </label>
              )}

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Conductor Radius R</span>
                  <span className="font-mono font-bold text-amber-300">{params.indConductorRM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={0.35}
                  max={0.8}
                  step={0.05}
                  value={params.indConductorRM}
                  onChange={e => setParams(prev => ({ ...prev, indConductorRM: Number(e.target.value) }))}
                  className="w-full accent-amber-400"
                />
              </label>
            </div>
          )}

          {/* MODE 4 CONTROLS: CONCENTRIC SHELL GROUNDING */}
          {params.mode === 'concentric_grounding' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'isolated', text: 'Isolated' },
                    { id: 'wire_inner_outer', text: 'Wire a ↔ b' },
                    { id: 'ground_outer', text: 'Ground Outer' },
                    { id: 'ground_inner', text: 'Ground Inner' },
                  ] as { id: ConcentricSwitchState; text: string }[]
                ).map(sw => (
                  <button
                    key={sw.id}
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setParams(prev => ({ ...prev, concSwitchState: sw.id }));
                    }}
                    className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-bold transition-colors ${
                      params.concSwitchState === sw.id
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                        : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {sw.text}
                  </button>
                ))}
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Initial Inner Charge Q_a</span>
                  <span className="font-mono font-bold text-rose-300">
                    {params.concQInnerInitMicroC >= 0 ? '+' : ''}
                    {params.concQInnerInitMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-10}
                  max={10}
                  step={0.5}
                  value={params.concQInnerInitMicroC}
                  onChange={e => setParams(prev => ({ ...prev, concQInnerInitMicroC: Number(e.target.value) }))}
                  className="w-full accent-rose-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Initial Shell Charge Q_b</span>
                  <span className="font-mono font-bold text-sky-300">
                    {params.concQOuterInitMicroC >= 0 ? '+' : ''}
                    {params.concQOuterInitMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-10}
                  max={10}
                  step={0.5}
                  value={params.concQOuterInitMicroC}
                  onChange={e => setParams(prev => ({ ...prev, concQOuterInitMicroC: Number(e.target.value) }))}
                  className="w-full accent-sky-400"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-slate-300">Inner a</span>
                    <span className="font-mono font-bold text-amber-300">{params.concInnerRM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.25}
                    max={0.52}
                    step={0.03}
                    value={params.concInnerRM}
                    onChange={e => setParams(prev => ({ ...prev, concInnerRM: Number(e.target.value) }))}
                    className="w-full accent-amber-400"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-slate-300">Outer b</span>
                    <span className="font-mono font-bold text-sky-300">{params.concOuterRM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.78}
                    max={1.12}
                    step={0.04}
                    value={params.concOuterRM}
                    onChange={e => setParams(prev => ({ ...prev, concOuterRM: Number(e.target.value) }))}
                    className="w-full accent-sky-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* 3D Visual Overlays */}
          <div className="pt-2 border-t border-slate-800/80 space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              3D Visual Overlays
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { key: 'showElectronFlow', label: 'Electron Flow' },
                  { key: 'showForceArrows', label: 'Force Arrows' },
                  { key: 'showPotentialBars', label: 'Potential Bars' },
                  { key: 'showFieldLines', label: 'Field Lines' },
                ] as const
              ).map(ov => {
                const on = params[ov.key];
                return (
                  <button
                    key={ov.key}
                    type="button"
                    onClick={() => setParams(prev => ({ ...prev, [ov.key]: !prev[ov.key] }))}
                    className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                      on
                        ? 'bg-sky-500/18 border-sky-400/50 text-sky-200'
                        : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {ov.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Play / Reset / Step Bar */}
        <div className="grid grid-cols-3 gap-2 px-3.5 py-2.5 border-t border-sky-400/15 bg-[var(--surface-canvas)]">
          <button
            type="button"
            onClick={handlePlayToggle}
            className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition-colors"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleStep}
            className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 font-semibold text-xs transition-colors"
          >
            <StepForward className="w-3.5 h-3.5" />
            <span>Step</span>
          </button>
        </div>
      </aside>

      {/* Right AP Analysis Panel (w-[348px]) */}
      <Redistribution102AnalysisPanel
        params={params}
        evaluation={evaluation}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onLoadPreset={handleLoadPreset}
      />

      {/* Bottom Live Physics Insight Strip */}
      <div className="pointer-events-auto fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[740px] px-4 py-2 rounded-full bg-[var(--surface-elevated)]/95 border border-sky-400/25 shadow-[0_8px_24px_rgba(2,6,23,0.7)] flex items-center gap-2 text-[11px] text-slate-200">
        <Info className="w-3.5 h-3.5 text-sky-400 shrink-0" />
        <span className="truncate">{evaluation.insightSummary}</span>
      </div>

      {/* AP Physics C CED 10.2 Reference Modal */}
      {showCedModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="AP Physics C Topic 10.2 Course Requirements"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-[var(--surface-elevated)] border border-sky-400/35 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-sky-400/20 bg-[var(--surface-canvas)]">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-sky-400" />
                <h2 className="text-sm font-bold text-slate-100">
                  AP Physics C: E&amp;M — Topic 10.2 Redistribution of Charge Between Conductors
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowCedModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs text-slate-200">
              <div className="rounded-xl bg-[var(--surface-canvas)] border border-sky-400/25 p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-1">
                  Learning Objective 10.2.A
                </div>
                <p className="text-slate-100 leading-relaxed">
                  Describe the movement of charge and the resulting interactions when conductors physically contact each other.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="rounded-xl bg-[var(--surface-canvas)] border border-slate-800 p-3 space-y-1">
                  <div className="font-mono text-[10.5px] font-bold text-sky-300">10.2.A.1</div>
                  <p className="text-slate-300 leading-relaxed">
                    When conductors are in electrical contact, charges redistribute until the surfaces of each conductor reach the same electric potential (V₁ = V₂).
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--surface-canvas)] border border-slate-800 p-3 space-y-1">
                  <div className="font-mono text-[10.5px] font-bold text-emerald-300">10.2.A.2</div>
                  <p className="text-slate-300 leading-relaxed">
                    Ground is an idealized reference point at V = 0 that can absorb or supply an infinite amount of charge without changing its electric potential.
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--surface-canvas)] border border-slate-800 p-3 space-y-1">
                  <div className="font-mono text-[10.5px] font-bold text-amber-300">10.2.A.3</div>
                  <p className="text-slate-300 leading-relaxed">
                    Charge can be permanently induced on a conductor by grounding it in the presence of an external electric field and opening ground before removing the field.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                <span>Suggested AP Skills Integrated:</span>
                <span className="font-mono font-bold text-sky-300">1.A · 2.A · 2.C · 3.B</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Redistribution102Workbench;
