'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sliders,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import {
  DEFAULT_POTENTIAL91_PARAMS,
  PotentialEnergy91Mode,
  PotentialEnergy91Params,
  PotentialEnergy91Trial,
  clamp91,
  evaluatePotentialEnergy91,
} from '@/lib/physics/electric-potential-energy-9-1';
import { MathFormula } from '@/components/ui/MathFormula';
import { Potential91Viewport } from './potential91/Potential91Viewport';
import { Potential91AnalysisPanel } from './potential91/Potential91AnalysisPanel';

interface Potential91WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
  onToast?: (msg: string) => void;
}

const MODE_META: Array<{
  id: PotentialEnergy91Mode;
  label: string;
  shortTag: string;
}> = [
  { id: 'work_from_inf', label: 'Work from ∞', shortTag: '9.1.A.1' },
  { id: 'two_charge_well', label: '2-Charge Well', shortTag: '9.1.A.2' },
  { id: 'multi_pair_sum', label: 'Pair Sum ΣU', shortTag: '9.1.A.3' },
  { id: 'axis_landscape', label: 'Axis U(x)', shortTag: 'F = −dU/dx' },
];

export const Potential91Workbench: React.FC<Potential91WorkbenchProps> = ({
  externalViewMode = '3d',
  onToast,
}) => {
  const [params, setParams] = useState<PotentialEnergy91Params>(DEFAULT_POTENTIAL91_PARAMS);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLeftCollapsed, setIsLeftCollapsed] = useState(false);
  const [isRightCollapsed, setIsRightCollapsed] = useState(false);
  const [showCedModal, setShowCedModal] = useState(false);
  const [trials, setTrials] = useState<PotentialEnergy91Trial[]>([]);

  useSceneSnapshotBridge(
    'potential91',
    () => ({ params, isPlaying, trials }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
      if (typeof saved.isPlaying === 'boolean') setIsPlaying(saved.isPlaying);
      if (Array.isArray(saved.trials)) setTrials(() => saved.trials as typeof trials);
    }
  );

  const nextTrialIdRef = useRef(1);
  const animStateRef = useRef({
    infHoldSec: 0,
    wellVel: 0,
    pairAccumSec: 0,
    axisPhase: 0.3,
  });

  const evaluation = useMemo(() => evaluatePotentialEnergy91(params), [params]);

  const updateParams = useCallback((patch: Partial<PotentialEnergy91Params>) => {
    setParams(prev => ({ ...prev, ...patch }));
  }, []);

  const handleModeSwitch = useCallback((mode: PotentialEnergy91Mode) => {
    setIsPlaying(false);
    animStateRef.current = {
      infHoldSec: 0,
      wellVel: 0,
      pairAccumSec: 0,
      axisPhase: 0.3,
    };
    setParams(prev => {
      if (mode === 'two_charge_well') {
        return { ...prev, mode, wellCurrentRM: prev.wellR0M };
      }
      return { ...prev, mode };
    });
  }, []);

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    animStateRef.current = {
      infHoldSec: 0,
      wellVel: 0,
      pairAccumSec: 0,
      axisPhase: 0.3,
    };
    setParams(prev => ({
      ...DEFAULT_POTENTIAL91_PARAMS,
      mode: prev.mode,
    }));
    onToast?.('Reset Topic 9.1 workbench to baseline parameters.');
  }, [onToast]);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying(prev => {
      const next = !prev;
      if (next) {
        animStateRef.current.wellVel = 0;
        animStateRef.current.infHoldSec = 0;
        animStateRef.current.pairAccumSec = 0;
        setParams(p => {
          if (p.mode === 'work_from_inf' && p.infTargetRM <= 0.85) {
            return { ...p, infTargetRM: 3.6 };
          }
          if (p.mode === 'two_charge_well') {
            const qProd = p.wellQ1MicroC * p.wellQ2MicroC;
            if (qProd > 0 && p.wellCurrentRM >= 3.95) {
              return { ...p, wellCurrentRM: p.wellR0M };
            }
            if (qProd < 0 && p.wellCurrentRM <= 0.65) {
              return { ...p, wellCurrentRM: p.wellR0M };
            }
          }
          return p;
        });
      }
      return next;
    });
  }, []);

  const handleApplyPreset = useCallback(
    (preset: Partial<PotentialEnergy91Params>) => {
      setIsPlaying(false);
      animStateRef.current.wellVel = 0;
      setParams(prev => ({ ...prev, ...preset }));
      onToast?.('Loaded AP claim verification scenario in 3D lab.');
    },
    [onToast],
  );

  const handleLogTrial = useCallback(() => {
    const id = nextTrialIdRef.current++;
    let trial: PotentialEnergy91Trial;

    if (params.mode === 'work_from_inf') {
      const w = evaluation.workInf;
      trial = {
        id,
        mode: params.mode,
        label: `Work ∞→r (q₁=${w.q1MicroC >= 0 ? '+' : ''}${w.q1MicroC.toFixed(1)}, q₂=${w.q2MicroC >= 0 ? '+' : ''}${w.q2MicroC.toFixed(1)} μC)`,
        rOrX: w.rM,
        uMj: w.uExactMj,
        invariantVal: w.uTimesRMjM,
        note: `W_ext=${w.wExtExactMj >= 0 ? '+' : ''}${w.wExtExactMj.toFixed(1)} mJ, W_E=${w.wFieldExactMj >= 0 ? '+' : ''}${w.wFieldExactMj.toFixed(1)} mJ`,
      };
    } else if (params.mode === 'two_charge_well') {
      const w = evaluation.well;
      trial = {
        id,
        mode: params.mode,
        label: `Release r₀=${w.r0M.toFixed(2)}m (${w.regime})`,
        rOrX: w.rCurrentM,
        uMj: w.uCurrentMj,
        invariantVal: w.totalEnergyMj,
        note: `K=${w.kineticMj.toFixed(1)} mJ, E_tot=${w.totalEnergyMj >= 0 ? '+' : ''}${w.totalEnergyMj.toFixed(1)} mJ`,
      };
    } else if (params.mode === 'multi_pair_sum') {
      const m = evaluation.multiPair;
      trial = {
        id,
        mode: params.mode,
        label: `${m.geometry} (${m.activeStep}/${m.chargeCount}, ${m.order})`,
        rOrX: params.pairSpacingM,
        uMj: m.uActiveSystemMj,
        invariantVal: m.uFullSystemMj,
        note: `${m.pairs.filter(p => p.active).length}/${m.pairCount} active pairs`,
      };
    } else {
      const a = evaluation.axis;
      trial = {
        id,
        mode: params.mode,
        label: `Axis q₃=${a.q3MicroC >= 0 ? '+' : ''}${a.q3MicroC.toFixed(1)} μC`,
        rOrX: a.probeXM,
        uMj: a.uTotalSystemMj,
        invariantVal: a.fNetXN,
        note: `U_probe=${a.uProbeInteractionMj >= 0 ? '+' : ''}${a.uProbeInteractionMj.toFixed(1)} mJ, F_x=${a.fNetXN >= 0 ? '+' : ''}${a.fNetXN.toFixed(3)} N`,
      };
    }

    setTrials(prev => [trial, ...prev].slice(0, 14));
    onToast?.(`Logged Trial #${id} (${trial.uMj >= 0 ? '+' : ''}${trial.uMj.toFixed(1)} mJ) to 3.C Evidence.`);
  }, [evaluation, onToast, params.mode, params.pairSpacingM]);

  // Live animation loop across all 4 Topic 9.1 modes
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      setParams(prev => {
        if (prev.mode === 'work_from_inf') {
          const st = animStateRef.current;
          if (st.infHoldSec > 0) {
            st.infHoldSec -= dt;
            if (st.infHoldSec <= 0) {
              return { ...prev, infTargetRM: 3.6 };
            }
            return prev;
          }
          const nextR = prev.infTargetRM - 0.62 * dt;
          if (nextR <= 0.72) {
            st.infHoldSec = 0.65;
            return { ...prev, infTargetRM: 0.72 };
          }
          return { ...prev, infTargetRM: Number(nextR.toFixed(3)) };
        }

        if (prev.mode === 'two_charge_well') {
          const qProd = prev.wellQ1MicroC * prev.wellQ2MicroC;
          if (Math.abs(qProd) < 0.02) return prev;
          const r = Math.max(0.55, prev.wellCurrentRM);
          // Visual acceleration scaled cleanly from Coulomb force F ~ q1*q2/r^2
          const fScaled = (qProd / (r * r)) * (0.28 / Math.max(0.5, prev.wellMassG * 0.5));
          const st = animStateRef.current;
          st.wellVel = clamp91(st.wellVel + fScaled * dt, -2.6, 2.6);
          if (Math.abs(st.wellVel) < 0.14) {
            st.wellVel = qProd > 0 ? 0.18 : -0.18;
          }
          let nextR = prev.wellCurrentRM + st.wellVel * dt;
          if (qProd > 0 && nextR >= 4.05) {
            nextR = prev.wellR0M;
            st.wellVel = 0;
          } else if (qProd < 0 && nextR <= 0.58) {
            nextR = prev.wellR0M;
            st.wellVel = 0;
          }
          return { ...prev, wellCurrentRM: Number(clamp91(nextR, 0.55, 4.1).toFixed(3)) };
        }

        if (prev.mode === 'multi_pair_sum') {
          const st = animStateRef.current;
          st.pairAccumSec += dt;
          if (st.pairAccumSec < 1.35) return prev;
          st.pairAccumSec = 0;
          const maxStep = prev.pairGeometry === 'square' ? 4 : 3;
          const nextStep = prev.assemblyStep >= maxStep ? 1 : prev.assemblyStep + 1;
          return { ...prev, assemblyStep: nextStep };
        }

        // Mode 4: axis_landscape smooth sweep across inter-charge rail
        const st = animStateRef.current;
        st.axisPhase += dt * 1.15;
        const maxX = prev.axisHalfSpanM * 0.68;
        const nextX = Math.sin(st.axisPhase) * maxX;
        return { ...prev, axisProbeXM: Number(nextX.toFixed(3)) };
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const maxAssemblyStep = params.pairGeometry === 'square' ? 4 : 3;
  const maxAxisX = Number((params.axisHalfSpanM * 0.72).toFixed(2));

  return (
    <div className="relative w-full h-full bg-[var(--surface-canvas)] overflow-hidden select-none">
      {/* Full-bleed 3D / 2D Interactive WebGL Canvas */}
      <div className="absolute inset-0">
        <Potential91Viewport
          params={params}
          evaluation={evaluation}
          viewMode={externalViewMode}
        />
      </div>

      {/* Top-Center AP Physics C Header Pill */}
      <div className="absolute top-[68px] left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
        <div className="flex items-center gap-3 px-4 py-1.5 rounded-2xl bg-[var(--surface-elevated)]/95 border border-sky-400/30 shadow-2xl">
          <div className="flex items-center gap-2">
            <Zap className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="text-xs font-extrabold text-white tracking-tight whitespace-nowrap">
              9.1 Electric Potential Energy
            </span>
          </div>
          <span className="h-3.5 w-px bg-sky-400/25" />
          <div className="text-[11px] text-sky-200 whitespace-nowrap">
            <MathFormula formulaKey="sim-potential91-header" />
          </div>
          <span className="h-3.5 w-px bg-sky-400/25" />
          <button
            onClick={() => setShowCedModal(true)}
            className="flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-sky-400/15 hover:bg-sky-400/25 border border-sky-400/35 text-[10px] font-bold text-sky-200 transition whitespace-nowrap"
          >
            <BookOpen className="w-3 h-3" />
            <span>CED 9.1</span>
          </button>
        </div>
      </div>

      {/* Left Controls Dock */}
      {isLeftCollapsed ? (
        <button
          onClick={() => setIsLeftCollapsed(false)}
          className="absolute top-[116px] left-4 z-20 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-400/30 text-xs font-semibold text-sky-200 hover:bg-[var(--surface-elevated)] shadow-xl transition"
          title="Expand Controls"
        >
          <Sliders className="w-3.5 h-3.5 text-sky-400" />
          <span>Controls</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      ) : (
        <aside className="absolute top-[116px] left-4 bottom-4 w-[304px] z-20 flex flex-col rounded-2xl bg-[var(--surface-elevated)]/95 border border-sky-400/25 shadow-2xl overflow-hidden">
          {/* Dock Header */}
          <div className="px-3.5 py-2.5 border-b border-sky-400/20 flex items-center justify-between bg-[var(--surface-elevated)]/85">
            <div className="flex items-center gap-2">
              <Sliders className="w-3.5 h-3.5 text-sky-400" />
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-100">
                9.1 System Controls
              </span>
            </div>
            <button
              onClick={() => setIsLeftCollapsed(true)}
              className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition"
              title="Collapse Controls"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 pb-6 space-y-3 custom-scrollbar">
            {/* Mode Switcher */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Compass className="w-3 h-3 text-sky-400" />
                <span>Investigation Mode</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {MODE_META.map(m => {
                  const active = params.mode === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => handleModeSwitch(m.id)}
                      className={`px-2.5 py-1.5 rounded-xl border text-left transition ${
                        active
                          ? 'bg-sky-400/20 border-sky-400/60 text-white shadow-inner'
                          : 'bg-[var(--surface-elevated)]/85 border-white/10 text-slate-300 hover:border-sky-400/35 hover:text-white'
                      }`}
                    >
                      <div className="text-[11px] font-bold leading-tight">{m.label}</div>
                      <div className="text-[9px] font-mono text-sky-300/80 mt-0.5">{m.shortTag}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Transport & Trial Logger */}
            <div className="grid grid-cols-3 gap-1.5">
              <button
                onClick={handleTogglePlay}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                  isPlaying
                    ? 'bg-amber-400/20 border-amber-400/50 text-amber-200'
                    : 'bg-sky-400 text-slate-950 border-sky-300 hover:bg-sky-300'
                }`}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                onClick={handleReset}
                className="flex items-center justify-center gap-1 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-200 transition"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
              <button
                onClick={handleLogTrial}
                className="flex items-center justify-center gap-1 py-1.5 rounded-xl bg-emerald-400/15 hover:bg-emerald-400/25 border border-emerald-400/40 text-[11px] font-bold text-emerald-200 transition"
                title="Log current system state to 3.C Evidence table"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Log</span>
              </button>
            </div>

            {/* MODE 1: Work from Infinity */}
            {params.mode === 'work_from_inf' && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() =>
                      updateParams({ infQ1MicroC: 4.0, infQ2MicroC: 3.0, infTargetRM: 1.4 })
                    }
                    className={`py-1.5 px-2 rounded-lg text-[10px] font-bold border transition ${
                      evaluation.workInf.regime === 'repulsive'
                        ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    +q₂ Repulsive (+U)
                  </button>
                  <button
                    onClick={() =>
                      updateParams({ infQ1MicroC: 4.0, infQ2MicroC: -3.0, infTargetRM: 1.4 })
                    }
                    className={`py-1.5 px-2 rounded-lg text-[10px] font-bold border transition ${
                      evaluation.workInf.regime === 'attractive'
                        ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    −q₂ Attractive (−U)
                  </button>
                </div>

                <SliderRow
                  label="Fixed Charge q₁"
                  value={`${params.infQ1MicroC >= 0 ? '+' : ''}${params.infQ1MicroC.toFixed(1)} μC`}
                  min={-6}
                  max={6}
                  step={0.5}
                  raw={params.infQ1MicroC}
                  onChange={v => updateParams({ infQ1MicroC: v })}
                  accent="rose"
                />
                <SliderRow
                  label="Moved Charge q₂"
                  value={`${params.infQ2MicroC >= 0 ? '+' : ''}${params.infQ2MicroC.toFixed(1)} μC`}
                  min={-6}
                  max={6}
                  step={0.5}
                  raw={params.infQ2MicroC}
                  onChange={v => updateParams({ infQ2MicroC: v })}
                  accent="sky"
                />
                <SliderRow
                  label="Final Separation r"
                  value={`${params.infTargetRM.toFixed(2)} m`}
                  min={0.55}
                  max={3.8}
                  step={0.05}
                  raw={params.infTargetRM}
                  onChange={v => updateParams({ infTargetRM: v })}
                  accent="amber"
                />
                <SliderRow
                  label="Finite Start Ref r₀"
                  value={`${params.infStartRM.toFixed(1)} m`}
                  min={2.5}
                  max={8.0}
                  step={0.5}
                  raw={params.infStartRM}
                  onChange={v => updateParams({ infStartRM: v })}
                  accent="cyan"
                />

                <div className="p-2.5 rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">W_ext (∞ → r) = U_E</span>
                    <span
                      className={`font-mono font-bold ${
                        evaluation.workInf.uExactMj >= 0 ? 'text-amber-300' : 'text-sky-300'
                      }`}
                    >
                      {evaluation.workInf.uExactMj >= 0 ? '+' : ''}
                      {evaluation.workInf.uExactMj.toFixed(2)} mJ
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">Field Work W_E = −U_E</span>
                    <span className="font-mono font-semibold text-slate-200">
                      {evaluation.workInf.wFieldExactMj >= 0 ? '+' : ''}
                      {evaluation.workInf.wFieldExactMj.toFixed(2)} mJ
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">Quasi-static |F_ext| = |F_E|</span>
                    <span className="font-mono font-semibold text-sky-200">
                      {Math.abs(evaluation.workInf.fExternalN).toFixed(3)} N
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* MODE 2: Two-Charge Well & Release */}
            {params.mode === 'two_charge_well' && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => {
                      setIsPlaying(false);
                      animStateRef.current.wellVel = 0;
                      updateParams({
                        wellQ1MicroC: 4.0,
                        wellQ2MicroC: 3.0,
                        wellR0M: 1.0,
                        wellCurrentRM: 1.0,
                      });
                    }}
                    className={`py-1.5 px-2 rounded-lg text-[10px] font-bold border transition ${
                      evaluation.well.regime === 'repulsive'
                        ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    Like (+/+) Hill
                  </button>
                  <button
                    onClick={() => {
                      setIsPlaying(false);
                      animStateRef.current.wellVel = 0;
                      updateParams({
                        wellQ1MicroC: 4.0,
                        wellQ2MicroC: -3.0,
                        wellR0M: 2.8,
                        wellCurrentRM: 2.8,
                      });
                    }}
                    className={`py-1.5 px-2 rounded-lg text-[10px] font-bold border transition ${
                      evaluation.well.regime === 'attractive'
                        ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                        : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    Opposite (+/−) Well
                  </button>
                </div>

                <SliderRow
                  label="Fixed Charge q₁"
                  value={`${params.wellQ1MicroC >= 0 ? '+' : ''}${params.wellQ1MicroC.toFixed(1)} μC`}
                  min={-6}
                  max={6}
                  step={0.5}
                  raw={params.wellQ1MicroC}
                  onChange={v => updateParams({ wellQ1MicroC: v })}
                  accent="rose"
                />
                <SliderRow
                  label="Mobile Charge q₂"
                  value={`${params.wellQ2MicroC >= 0 ? '+' : ''}${params.wellQ2MicroC.toFixed(1)} μC`}
                  min={-6}
                  max={6}
                  step={0.5}
                  raw={params.wellQ2MicroC}
                  onChange={v => updateParams({ wellQ2MicroC: v })}
                  accent="sky"
                />
                <SliderRow
                  label="Release Separation r₀"
                  value={`${params.wellR0M.toFixed(2)} m`}
                  min={0.65}
                  max={3.4}
                  step={0.05}
                  raw={params.wellR0M}
                  onChange={v => {
                    animStateRef.current.wellVel = 0;
                    updateParams({ wellR0M: v, wellCurrentRM: v });
                  }}
                  accent="amber"
                />
                <SliderRow
                  label="Live Separation r"
                  value={`${params.wellCurrentRM.toFixed(2)} m`}
                  min={0.55}
                  max={4.1}
                  step={0.05}
                  raw={params.wellCurrentRM}
                  onChange={v => updateParams({ wellCurrentRM: v })}
                  accent="cyan"
                />
                <SliderRow
                  label="Mobile Mass m"
                  value={`${params.wellMassG.toFixed(1)} g`}
                  min={0.5}
                  max={10.0}
                  step={0.5}
                  raw={params.wellMassG}
                  onChange={v => updateParams({ wellMassG: v })}
                  accent="emerald"
                />

                <div className="p-2.5 rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">U_E(r) / K(r)</span>
                    <span className="font-mono font-bold text-white">
                      {evaluation.well.uCurrentMj >= 0 ? '+' : ''}
                      {evaluation.well.uCurrentMj.toFixed(1)} / +{evaluation.well.kineticMj.toFixed(1)} mJ
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">Conserved E_tot = U_E(r₀)</span>
                    <span className="font-mono font-bold text-amber-300">
                      {evaluation.well.totalEnergyMj >= 0 ? '+' : ''}
                      {evaluation.well.totalEnergyMj.toFixed(1)} mJ
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">Instantaneous Speed v</span>
                    <span className="font-mono font-semibold text-emerald-300">
                      {evaluation.well.speedMs.toFixed(2)} m/s
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* MODE 3: Multi-Charge Pairwise Sum */}
            {params.mode === 'multi_pair_sum' && (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-1.5">
                  {(['triangle', 'line', 'square'] as const).map(geom => {
                    const active = params.pairGeometry === geom;
                    const countLabel = geom === 'square' ? '6 pairs' : '3 pairs';
                    return (
                      <button
                        key={geom}
                        onClick={() =>
                          updateParams({
                            pairGeometry: geom,
                            assemblyStep: geom === 'square' ? 4 : 3,
                          })
                        }
                        className={`py-1.5 px-1.5 rounded-lg border text-center transition ${
                          active
                            ? 'bg-sky-400/20 border-sky-400/60 text-white'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                        }`}
                      >
                        <div className="text-[10px] font-bold capitalize">{geom}</div>
                        <div className="text-[9px] font-mono text-sky-300/80">{countLabel}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Assembly Step & Order Controls */}
                <div className="p-2 rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-300">Assembly Step</span>
                    <div className="flex gap-1">
                      {Array.from({ length: maxAssemblyStep }, (_, idx) => idx + 1).map(step => (
                        <button
                          key={step}
                          onClick={() => updateParams({ assemblyStep: step })}
                          className={`w-6 h-6 rounded-md text-[10px] font-mono font-bold border transition ${
                            params.assemblyStep === step
                              ? 'bg-sky-400 text-slate-950 border-sky-300'
                              : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                          }`}
                        >
                          {step}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1">
                    <button
                      onClick={() => updateParams({ assemblyOrder: 'forward' })}
                      className={`py-1 rounded-lg text-[10px] font-semibold border transition ${
                        params.assemblyOrder === 'forward'
                          ? 'bg-cyan-400/20 border-cyan-400/50 text-cyan-200'
                          : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      Order q₁ → q{maxAssemblyStep}
                    </button>
                    <button
                      onClick={() => updateParams({ assemblyOrder: 'reverse' })}
                      className={`py-1 rounded-lg text-[10px] font-semibold border transition ${
                        params.assemblyOrder === 'reverse'
                          ? 'bg-cyan-400/20 border-cyan-400/50 text-cyan-200'
                          : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      Order q{maxAssemblyStep} → q₁
                    </button>
                  </div>
                </div>

                <SliderRow
                  label="Geometry Spacing L"
                  value={`${params.pairSpacingM.toFixed(2)} m`}
                  min={0.8}
                  max={2.6}
                  step={0.1}
                  raw={params.pairSpacingM}
                  onChange={v => updateParams({ pairSpacingM: v })}
                  accent="amber"
                />
                <SliderRow
                  label="Charge q₁"
                  value={`${params.pairQ1MicroC >= 0 ? '+' : ''}${params.pairQ1MicroC.toFixed(1)} μC`}
                  min={-6}
                  max={6}
                  step={0.5}
                  raw={params.pairQ1MicroC}
                  onChange={v => updateParams({ pairQ1MicroC: v })}
                  accent="rose"
                />
                <SliderRow
                  label="Charge q₂"
                  value={`${params.pairQ2MicroC >= 0 ? '+' : ''}${params.pairQ2MicroC.toFixed(1)} μC`}
                  min={-6}
                  max={6}
                  step={0.5}
                  raw={params.pairQ2MicroC}
                  onChange={v => updateParams({ pairQ2MicroC: v })}
                  accent="sky"
                />
                <SliderRow
                  label="Charge q₃"
                  value={`${params.pairQ3MicroC >= 0 ? '+' : ''}${params.pairQ3MicroC.toFixed(1)} μC`}
                  min={-6}
                  max={6}
                  step={0.5}
                  raw={params.pairQ3MicroC}
                  onChange={v => updateParams({ pairQ3MicroC: v })}
                  accent="cyan"
                />
                {params.pairGeometry === 'square' && (
                  <SliderRow
                    label="Charge q₄"
                    value={`${params.pairQ4MicroC >= 0 ? '+' : ''}${params.pairQ4MicroC.toFixed(1)} μC`}
                    min={-6}
                    max={6}
                    step={0.5}
                    raw={params.pairQ4MicroC}
                    onChange={v => updateParams({ pairQ4MicroC: v })}
                    accent="emerald"
                  />
                )}

                <div className="p-2.5 rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">Active ΣU_ij (Step {evaluation.multiPair.activeStep})</span>
                    <span className="font-mono font-bold text-amber-300">
                      {evaluation.multiPair.uActiveSystemMj >= 0 ? '+' : ''}
                      {evaluation.multiPair.uActiveSystemMj.toFixed(2)} mJ
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">Full Forward = Reverse</span>
                    <span className="font-mono font-semibold text-emerald-300">
                      {evaluation.multiPair.uFullSystemMj >= 0 ? '+' : ''}
                      {evaluation.multiPair.uFullSystemMj.toFixed(2)} mJ
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* MODE 4: 3-Charge Axis Landscape */}
            {params.mode === 'axis_landscape' && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() =>
                      updateParams({
                        axisQ1MicroC: 4.0,
                        axisQ2MicroC: 4.0,
                        axisQ3MicroC: 2.0,
                        axisProbeXM: 0.35,
                      })
                    }
                    className="py-1.5 px-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-[10px] font-bold text-rose-200 transition"
                  >
                    Twin (+,+) Valley
                  </button>
                  <button
                    onClick={() =>
                      updateParams({
                        axisQ1MicroC: 4.0,
                        axisQ2MicroC: -4.0,
                        axisQ3MicroC: 2.0,
                        axisProbeXM: 0.0,
                      })
                    }
                    className="py-1.5 px-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-[10px] font-bold text-sky-200 transition"
                  >
                    Dipole (+,−) Slope
                  </button>
                </div>

                <SliderRow
                  label="Left Source q₁ (−a)"
                  value={`${params.axisQ1MicroC >= 0 ? '+' : ''}${params.axisQ1MicroC.toFixed(1)} μC`}
                  min={-6}
                  max={6}
                  step={0.5}
                  raw={params.axisQ1MicroC}
                  onChange={v => updateParams({ axisQ1MicroC: v })}
                  accent="rose"
                />
                <SliderRow
                  label="Right Source q₂ (+a)"
                  value={`${params.axisQ2MicroC >= 0 ? '+' : ''}${params.axisQ2MicroC.toFixed(1)} μC`}
                  min={-6}
                  max={6}
                  step={0.5}
                  raw={params.axisQ2MicroC}
                  onChange={v => updateParams({ axisQ2MicroC: v })}
                  accent="sky"
                />
                <SliderRow
                  label="Probe Charge q₃"
                  value={`${params.axisQ3MicroC >= 0 ? '+' : ''}${params.axisQ3MicroC.toFixed(1)} μC`}
                  min={-5}
                  max={5}
                  step={0.5}
                  raw={params.axisQ3MicroC}
                  onChange={v => updateParams({ axisQ3MicroC: v })}
                  accent="amber"
                />
                <SliderRow
                  label="Half-Span a"
                  value={`${params.axisHalfSpanM.toFixed(2)} m`}
                  min={0.9}
                  max={2.2}
                  step={0.1}
                  raw={params.axisHalfSpanM}
                  onChange={v =>
                    updateParams({
                      axisHalfSpanM: v,
                      axisProbeXM: clamp91(params.axisProbeXM, -v * 0.72, v * 0.72),
                    })
                  }
                  accent="cyan"
                />
                <SliderRow
                  label="Probe Position x"
                  value={`${params.axisProbeXM >= 0 ? '+' : ''}${params.axisProbeXM.toFixed(2)} m`}
                  min={-maxAxisX}
                  max={maxAxisX}
                  step={0.05}
                  raw={clamp91(params.axisProbeXM, -maxAxisX, maxAxisX)}
                  onChange={v => updateParams({ axisProbeXM: v })}
                  accent="emerald"
                />

                <div className="p-2.5 rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">U_sys = U₁₂ + U₁₃ + U₂₃</span>
                    <span className="font-mono font-bold text-amber-300">
                      {evaluation.axis.uTotalSystemMj >= 0 ? '+' : ''}
                      {evaluation.axis.uTotalSystemMj.toFixed(1)} mJ
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">Force F_x = −dU_E/dx</span>
                    <span className="font-mono font-semibold text-emerald-300">
                      {evaluation.axis.fNetXN >= 0 ? '+' : ''}
                      {evaluation.axis.fNetXN.toFixed(3)} N
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Visual Overlays */}
            <div className="pt-1 border-t border-white/10 space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Layers className="w-3 h-3 text-sky-400" />
                <span>3D Stage Overlays</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <OverlayToggle
                  label="Energy Bars"
                  active={params.showEnergyPillars}
                  onClick={() => updateParams({ showEnergyPillars: !params.showEnergyPillars })}
                />
                <OverlayToggle
                  label="Force Vecs"
                  active={params.showForceVectors}
                  onClick={() => updateParams({ showForceVectors: !params.showForceVectors })}
                />
                <OverlayToggle
                  label="U(r) Curve"
                  active={params.showEnergyCurves}
                  onClick={() => updateParams({ showEnergyCurves: !params.showEnergyCurves })}
                />
                <OverlayToggle
                  label="Ref Guides"
                  active={params.showRefGuides}
                  onClick={() => updateParams({ showRefGuides: !params.showRefGuides })}
                />
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Right AP Analysis & Skill Drawer */}
      {isRightCollapsed ? (
        <button
          onClick={() => setIsRightCollapsed(false)}
          className="absolute top-[116px] right-4 z-20 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-400/30 text-xs font-semibold text-sky-200 hover:bg-[var(--surface-elevated)] shadow-xl transition"
          title="Expand AP Skills & Graphs"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>AP Skills</span>
        </button>
      ) : (
        <aside className="absolute top-[116px] right-4 bottom-4 w-[348px] z-20 flex flex-col rounded-2xl bg-[var(--surface-elevated)]/95 border border-sky-400/25 shadow-2xl overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-sky-400/20 flex items-center justify-between bg-[var(--surface-elevated)]/85">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-sky-400" />
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-100">
                AP Physics C · 1.C / 2.C / 3.B / 3.C
              </span>
            </div>
            <button
              onClick={() => setIsRightCollapsed(true)}
              className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition"
              title="Collapse AP Skills Panel"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-hidden">
            <Potential91AnalysisPanel
              params={params}
              evaluation={evaluation}
              trials={trials}
              onClearTrials={() => setTrials([])}
              onApplyPreset={handleApplyPreset}
            />
          </div>
        </aside>
      )}

      {/* Bottom Center Key Insight Strip */}
      <div
        className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-10 pointer-events-none transition-all ${
          isLeftCollapsed || isRightCollapsed ? 'max-w-[720px]' : 'max-w-[540px]'
        } w-[calc(100%-700px)] min-w-[300px]`}
      >
        <div className="px-4 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-400/30 shadow-xl text-center">
          <p className="text-[11px] font-medium text-sky-100 leading-snug">
            {evaluation.headlineInsight}
          </p>
        </div>
      </div>

      {/* AP Physics C CED 9.1 Alignment Modal */}
      {showCedModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4"
          onClick={() => setShowCedModal(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-[var(--surface-elevated)] border border-sky-400/35 shadow-2xl overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-sky-400/20 flex items-center justify-between bg-[var(--surface-elevated)]">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-sky-400">
                  AP Physics C: Electricity &amp; Magnetism · Unit 9
                </div>
                <h2 className="text-base font-extrabold text-white">
                  Topic 9.1: Electric Potential Energy — CED Reference
                </h2>
              </div>
              <button
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition"
                aria-label="Close CED 9.1 modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs text-slate-200">
              <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-400/30">
                <div className="text-[10px] font-mono font-bold text-sky-300 uppercase">
                  Learning Objective 9.1.A
                </div>
                <p className="mt-1 font-semibold text-white">
                  Describe the electric potential energy of a system.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="p-3 rounded-xl bg-[var(--surface-elevated)] border border-white/10 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-amber-300">
                      9.1.A.1 · Work from Infinity
                    </span>
                    <div className="text-sky-200">
                      <MathFormula formulaKey="sim-potential91-work" />
                    </div>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    The electric potential energy of a system of two point charges equals the
                    work required for an external force to bring the charges to their current
                    positions from infinitely far away (zero reference at r → ∞).
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[var(--surface-elevated)] border border-white/10 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-sky-300">
                      9.1.A.2 · Two-Charge Form
                    </span>
                    <div className="text-sky-200">
                      <MathFormula formulaKey="sim-potential91-pair" />
                    </div>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Scalar potential energy depends on the algebraic product q₁q₂ and inversely
                    on separation r (positive for like-charge repulsion, negative for
                    opposite-charge attraction).
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[var(--surface-elevated)] border border-white/10 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-emerald-300">
                      9.1.A.3 · Multi-Charge Pairwise Sum
                    </span>
                    <div className="text-sky-200">
                      <MathFormula formulaKey="sim-potential91-sum" />
                    </div>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    The total electric potential energy of a multi-charge system equals the scalar
                    sum of U_E over every unique pair (i &lt; j) and is independent of the order in
                    which the charges are assembled.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {[
                  { code: '1.C', name: 'Qualitative Graphs' },
                  { code: '2.C', name: 'Compare Scenarios' },
                  { code: '3.B', name: 'Apply Laws / Claims' },
                  { code: '3.C', name: 'Evidence & Justification' },
                ].map(skill => (
                  <div
                    key={skill.code}
                    className="p-2 rounded-xl bg-white/[0.04] border border-sky-400/20 text-center"
                  >
                    <div className="text-[11px] font-mono font-bold text-sky-300">{skill.code}</div>
                    <div className="text-[10px] text-slate-300 mt-0.5">{skill.name}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-5 py-3 border-t border-white/10 bg-[var(--surface-elevated)] flex justify-end">
              <button
                onClick={() => setShowCedModal(false)}
                className="px-4 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-bold transition"
              >
                Return to 9.1 Lab
              </button>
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
  raw: number;
  onChange: (v: number) => void;
  accent: 'rose' | 'sky' | 'amber' | 'cyan' | 'emerald';
}

const ACCENT_MAP: Record<SliderRowProps['accent'], string> = {
  rose: 'accent-rose-400 text-rose-300',
  sky: 'accent-sky-400 text-sky-300',
  amber: 'accent-amber-400 text-amber-300',
  cyan: 'accent-cyan-400 text-cyan-300',
  emerald: 'accent-emerald-400 text-emerald-300',
};

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  value,
  min,
  max,
  step,
  raw,
  onChange,
  accent,
}) => {
  const accentCls = ACCENT_MAP[accent];
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[10px]">
        <span className="text-slate-300 font-medium">{label}</span>
        <span className={`font-mono font-bold ${accentCls.split(' ')[1]}`}>{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={raw}
        onChange={e => onChange(parseFloat(e.target.value))}
        className={`w-full h-1.5 rounded-lg bg-slate-800 cursor-pointer ${accentCls.split(' ')[0]}`}
      />
    </div>
  );
};

const OverlayToggle: React.FC<{
  label: string;
  active: boolean;
  onClick: () => void;
}> = ({ label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-[10px] font-semibold transition ${
      active
        ? 'bg-sky-400/15 border-sky-400/45 text-sky-100'
        : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-slate-200'
    }`}
  >
    <span>{label}</span>
    {active ? <Eye className="w-3 h-3 text-sky-400" /> : <EyeOff className="w-3 h-3 text-slate-500" />}
  </button>
);
