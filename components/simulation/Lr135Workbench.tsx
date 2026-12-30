'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Compass,
  Flame,
  GitBranch,
  Pause,
  Play,
  RotateCcw,
  Scale,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_LR135_PARAMS,
  computeLr135State,
  type CompoundSwitchState,
  type Lr135Mode,
  type Lr135Params,
} from '@/lib/physics/lr-13-5';
import { Lr135Viewport } from './lr135/Lr135Viewport';
import { Lr135AnalysisPanel } from './lr135/Lr135AnalysisPanel';
import { MathText } from './unit13/MathText';

export interface Lr135WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
}

export function Lr135Workbench({
  externalViewMode = '3d',
  onViewModeChange,
}: Lr135WorkbenchProps) {
  const [params, setParams] = useState<Lr135Params>(DEFAULT_LR135_PARAMS);

  useSceneSnapshotBridge(
    'lr135',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetSimNonce, setResetSimNonce] = useState<number>(0);

  const result = useMemo(() => computeLr135State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof Lr135Params>(key: K, value: Lr135Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const applyPreset = useCallback((patch: Partial<Lr135Params>) => {
    setParams((prev) => ({ ...prev, ...patch, simTimeTauUnits: 0 }));
  }, []);

  // Smooth continuous advancement of dimensionless t/τ cursor when playing
  useEffect(() => {
    if (!params.isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      rafId = requestAnimationFrame(step);
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      setParams((prev) => {
        const next = prev.simTimeTauUnits + dt * 0.72;
        return {
          ...prev,
          simTimeTauUnits: next > 5.5 ? 0 : Number(next.toFixed(3)),
        };
      });
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [params.isPlaying]);

  const handleReset = useCallback(() => {
    setParams((prev) => ({
      ...DEFAULT_LR135_PARAMS,
      mode: prev.mode,
      simTimeTauUnits: 0,
    }));
    setResetSimNonce((n) => n + 1);
  }, []);

  const proofPills = useMemo(() => {
    if (params.mode === 'series_energize') {
      const en = result.energize;
      return [
        { label: 'τ = L/R', value: `${en.tauMs.toFixed(1)} ms`, tone: 'text-cyan-300' },
        { label: 'I(t)', value: `${en.iNowA.toFixed(2)} A (${en.pctOfMax.toFixed(0)}%)`, tone: 'text-emerald-300' },
        { label: 'V_R + V_L', value: `${en.vRNowV.toFixed(1)} + ${en.vLNowV.toFixed(1)} = ${en.kirchhoffSumV.toFixed(1)} V`, tone: 'text-amber-300' },
        { label: 'U_L', value: `${en.uLNowMJ.toFixed(1)} mJ`, tone: 'text-sky-300' },
      ];
    }
    if (params.mode === 'series_decay') {
      const dec = result.decay;
      return [
        { label: 'τ = L/R', value: `${dec.tauMs.toFixed(1)} ms`, tone: 'text-cyan-300' },
        { label: 'I(t)', value: `${dec.iNowA.toFixed(2)} A (${dec.pctOfInitial.toFixed(0)}%)`, tone: 'text-emerald-300' },
        { label: 'U_L(t)', value: `${dec.uLNowMJ.toFixed(1)} mJ`, tone: 'text-sky-300' },
        { label: 'E_thermal', value: `${dec.eThermalNowMJ.toFixed(1)} mJ`, tone: 'text-orange-300' },
      ];
    }
    if (params.mode === 'compound_lr') {
      const cmp = result.compound;
      return [
        { label: 'R_eq', value: `${cmp.activeReqOhm.toFixed(2)} Ω`, tone: 'text-cyan-300' },
        { label: 'τ = L/R_eq', value: `${cmp.activeTauMs.toFixed(1)} ms`, tone: 'text-sky-300' },
        { label: 'I_L', value: `${cmp.iLNowA.toFixed(2)} A`, tone: 'text-amber-300' },
        { label: 'I₂ (R₂)', value: `${cmp.i2NowA.toFixed(2)} A`, tone: cmp.i2NowA < 0 ? 'text-rose-300' : 'text-emerald-300' },
      ];
    }
    const du = result.dual;
    return [
      { label: 'τ_A / τ_B', value: `${du.tauAMs.toFixed(0)} / ${du.tauBMs.toFixed(0)} ms`, tone: 'text-cyan-300' },
      { label: 'I_max A/B', value: `${du.iMaxA.toFixed(1)} / ${du.iMaxB.toFixed(1)} A`, tone: 'text-sky-300' },
      { label: '(dI/dt)_0 A/B', value: `${du.dIdt0A.toFixed(0)} / ${du.dIdt0B.toFixed(0)} A/s`, tone: 'text-amber-300' },
      { label: 'U_B / U_A', value: `${du.uMaxRatioBtoA.toFixed(2)}×`, tone: 'text-emerald-300' },
    ];
  }, [params.mode, result]);

  return (
    <div
      data-testid="lr135-workbench"
      className="w-full h-full flex flex-col bg-[var(--surface-canvas)] text-slate-100 pt-[70px] overflow-hidden select-none"
    >
      {/* Top Workbench Header + Proof Strip */}
      <header className="shrink-0 px-4 py-2 bg-[var(--surface-elevated)]/95 border-b border-sky-500/25 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/35 text-[10px] font-mono font-bold text-sky-300">
              13.5
            </span>
            <h1 className="text-sm font-bold tracking-tight text-white truncate">
              Circuits with Resistors and Inductors (LR Circuits)
            </h1>
          </div>
          <div className="hidden xl:flex items-center rounded-lg bg-[var(--surface-canvas)] border border-sky-500/25 px-2.5 py-1 text-sky-200 text-xs">
            <MathFormula formulaKey="sim-lr135-header" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {proofPills.map((pill) => (
            <div
              key={pill.label}
              className="flex items-center gap-1.5 rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20 px-2.5 py-1 text-[11px]"
            >
              <span className="text-slate-400"><MathText text={pill.label} />:</span>
              <span className={`font-mono font-semibold tabular-nums ${pill.tone}`}>{pill.value}</span>
            </div>
          ))}
          <button
            onClick={() => setShowCedModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 px-2.5 py-1 text-[11px] font-semibold text-sky-200 transition"
          >
            <BookOpen className="w-3.5 h-3.5" />
            CED 13.5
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
                  title={params.isPlaying ? 'Pause' : 'Play'}
                >
                  {params.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={handleReset}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition"
                  title="Restart t = 0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'series_energize', label: 'LR Energize', sub: '63% at τ · Rise', icon: Activity },
                  { id: 'series_decay', label: 'LR Decay', sub: '37% at τ · Heat', icon: Flame },
                  { id: 'compound_lr', label: 'Compound LR', sub: 'R_1, R_2, R_3 + L', icon: GitBranch },
                  { id: 'dual_lr_compare', label: 'Dual A vs B', sub: 'Compare τ & I_max', icon: Scale },
                ] as { id: Lr135Mode; label: string; sub: string; icon: React.ComponentType<{ className?: string }> }[]
              ).map((m) => {
                const Icon = m.icon;
                const active = params.mode === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => {
                      updateParam('mode', m.id);
                      updateParam('simTimeTauUnits', 0);
                    }}
                    className={`rounded-xl p-2 text-left border transition ${
                      active
                        ? 'bg-sky-500/20 border-sky-400/55 text-white shadow-sm'
                        : 'bg-white/[0.02] border-white/10 text-slate-400 hover:bg-white/[0.05] hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-sky-300' : 'text-slate-500'}`} />
                      <span className="truncate">{m.label}</span>
                    </div>
                    <div className="text-[9.5px] text-sky-300/80 mt-0.5 truncate"><MathText text={m.sub} /></div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* UNIVERSAL TIME SCRUBBER + LANDMARKS */}
          <div className="border-t border-white/10 pt-3 space-y-2 text-[11px]">
            <label className="block space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-300">Time Cursor (t / τ)</span>
                <span className="font-mono text-cyan-300">{params.simTimeTauUnits.toFixed(2)} τ</span>
              </div>
              <input
                type="range"
                min={0}
                max={5.5}
                step={0.05}
                value={params.simTimeTauUnits}
                onChange={(e) => {
                  updateParam('isPlaying', false);
                  updateParam('simTimeTauUnits', Number(e.target.value));
                }}
                className="w-full accent-cyan-400"
              />
            </label>
            <div className="grid grid-cols-4 gap-1">
              {[
                { label: 't = 0⁺', val: 0 },
                { label: 't = τ', val: 1.0 },
                { label: 't = 2τ', val: 2.0 },
                { label: 't = 5τ', val: 5.0 },
              ].map((lm) => (
                <button
                  key={lm.label}
                  onClick={() => {
                    updateParam('isPlaying', false);
                    updateParam('simTimeTauUnits', lm.val);
                  }}
                  className="rounded-lg bg-[var(--surface-canvas)] hover:bg-sky-500/15 border border-white/10 py-1 text-[9.5px] font-mono text-sky-200 transition"
                >
                  {lm.label}
                </button>
              ))}
            </div>
          </div>

          {/* MODE 1 & 2 CONTROLS: SERIES LR */}
          {(params.mode === 'series_energize' || params.mode === 'series_decay') && (
            <div className="space-y-2.5 border-t border-white/10 pt-3 text-[11px]">
              {params.mode === 'series_energize' ? (
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Battery EMF ℰ</span>
                    <span className="font-mono text-emerald-300">{params.emfV} V</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={24}
                    step={1}
                    value={params.emfV}
                    onChange={(e) => updateParam('emfV', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>
              ) : (
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Initial Current I₀</span>
                    <span className="font-mono text-emerald-300">{params.decayI0A.toFixed(1)} A</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    step={0.5}
                    value={params.decayI0A}
                    onChange={(e) => updateParam('decayI0A', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>
              )}

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Inductance L</span>
                  <span className="font-mono text-amber-300">{params.inductanceMH} mH</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={500}
                  step={10}
                  value={params.inductanceMH}
                  onChange={(e) => updateParam('inductanceMH', Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Resistance R (τ = L/R)</span>
                  <span className="font-mono text-orange-300">{params.resistanceOhm.toFixed(1)} Ω</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={20}
                  step={0.5}
                  value={params.resistanceOhm}
                  onChange={(e) => updateParam('resistanceOhm', Number(e.target.value))}
                  className="w-full accent-orange-400"
                />
              </label>
            </div>
          )}

          {/* MODE 3 CONTROLS: COMPOUND MULTI-RESISTOR LR */}
          {params.mode === 'compound_lr' && (
            <div className="space-y-2.5 border-t border-white/10 pt-3 text-[11px]">
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'closed_energize', label: 'Close Switch S' },
                    { id: 'opened_decay', label: 'Open Switch S' },
                  ] as { id: CompoundSwitchState; label: string }[]
                ).map((sw) => (
                  <button
                    key={sw.id}
                    onClick={() => {
                      updateParam('compoundSwitch', sw.id);
                      updateParam('simTimeTauUnits', 0);
                    }}
                    className={`rounded-lg py-1.5 text-[10.5px] font-semibold border transition ${
                      params.compoundSwitch === sw.id
                        ? sw.id === 'closed_energize'
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
                          : 'bg-rose-500/20 border-rose-400/50 text-rose-100'
                        : 'bg-[var(--surface-canvas)] border-white/10 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {sw.label}
                  </button>
                ))}
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Battery ℰ</span>
                  <span className="font-mono text-emerald-300">{params.compEmfV} V</span>
                </div>
                <input
                  type="range"
                  min={6}
                  max={24}
                  step={1}
                  value={params.compEmfV}
                  onChange={(e) => updateParam('compEmfV', Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Trunk R₁ / Parallel R₂</span>
                  <span className="font-mono text-sky-300">{params.compR1Ohm} Ω / {params.compR2Ohm} Ω</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="range"
                    min={1}
                    max={15}
                    step={0.5}
                    value={params.compR1Ohm}
                    onChange={(e) => updateParam('compR1Ohm', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                  <input
                    type="range"
                    min={1}
                    max={20}
                    step={0.5}
                    value={params.compR2Ohm}
                    onChange={(e) => updateParam('compR2Ohm', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </div>
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Inductor Branch R₃ / L</span>
                  <span className="font-mono text-amber-300">{params.compR3Ohm} Ω / {params.compL_mH} mH</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="range"
                    min={1}
                    max={15}
                    step={0.5}
                    value={params.compR3Ohm}
                    onChange={(e) => updateParam('compR3Ohm', Number(e.target.value))}
                    className="w-full accent-orange-400"
                  />
                  <input
                    type="range"
                    min={40}
                    max={400}
                    step={20}
                    value={params.compL_mH}
                    onChange={(e) => updateParam('compL_mH', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </div>
              </label>
            </div>
          )}

          {/* MODE 4 CONTROLS: DUAL LR COMPARE */}
          {params.mode === 'dual_lr_compare' && (
            <div className="space-y-2.5 border-t border-white/10 pt-3 text-[10.5px]">
              <div className="rounded-xl bg-sky-950/30 border border-sky-500/25 p-2 space-y-1.5">
                <div className="font-mono text-[9.5px] text-sky-300 uppercase">Circuit A (Left · Sky)</div>
                <div className="flex justify-between">
                  <span><MathText text={`ℰ_A: ${params.dualEmfA_V} V`} /></span>
                  <span><MathText text={`L_A: ${params.dualL_A_mH} mH`} /></span>
                  <span><MathText text={`R_A: ${params.dualR_A_Ohm} Ω`} /></span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <input type="range" min={4} max={24} step={2} value={params.dualEmfA_V} onChange={(e) => updateParam('dualEmfA_V', Number(e.target.value))} className="w-full accent-sky-400" />
                  <input type="range" min={50} max={400} step={25} value={params.dualL_A_mH} onChange={(e) => updateParam('dualL_A_mH', Number(e.target.value))} className="w-full accent-sky-400" />
                  <input type="range" min={2} max={16} step={1} value={params.dualR_A_Ohm} onChange={(e) => updateParam('dualR_A_Ohm', Number(e.target.value))} className="w-full accent-sky-400" />
                </div>
              </div>

              <div className="rounded-xl bg-amber-950/25 border border-amber-500/25 p-2 space-y-1.5">
                <div className="font-mono text-[9.5px] text-amber-300 uppercase">Circuit B (Right · Gold)</div>
                <div className="flex justify-between">
                  <span><MathText text={`ℰ_B: ${params.dualEmfB_V} V`} /></span>
                  <span><MathText text={`L_B: ${params.dualL_B_mH} mH`} /></span>
                  <span><MathText text={`R_B: ${params.dualR_B_Ohm} Ω`} /></span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <input type="range" min={4} max={24} step={2} value={params.dualEmfB_V} onChange={(e) => updateParam('dualEmfB_V', Number(e.target.value))} className="w-full accent-amber-400" />
                  <input type="range" min={50} max={400} step={25} value={params.dualL_B_mH} onChange={(e) => updateParam('dualL_B_mH', Number(e.target.value))} className="w-full accent-amber-400" />
                  <input type="range" min={2} max={16} step={1} value={params.dualR_B_Ohm} onChange={(e) => updateParam('dualR_B_Ohm', Number(e.target.value))} className="w-full accent-amber-400" />
                </div>
              </div>
            </div>
          )}

          {/* Visual Overlays */}
          <div className="border-t border-white/10 pt-3 space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Visual Layers
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => updateParam('showInitialTangent', !params.showInitialTangent)}
                className={`rounded-lg py-1.5 text-[10.5px] font-medium border transition ${
                  params.showInitialTangent
                    ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                    : 'bg-[var(--surface-canvas)] border-white/10 text-slate-500'
                }`}
              >
                Tangent @ τ
              </button>
              <button
                onClick={() => updateParam('showEnergyBars', !params.showEnergyBars)}
                className={`rounded-lg py-1.5 text-[10.5px] font-medium border transition ${
                  params.showEnergyBars
                    ? 'bg-sky-500/20 border-sky-400/40 text-sky-200'
                    : 'bg-[var(--surface-canvas)] border-white/10 text-slate-500'
                }`}
              >
                3D Meters
              </button>
            </div>
          </div>
        </aside>

        {/* CENTER 3D / 2D VIEWPORT */}
        <main className="flex-1 min-w-0 h-full relative">
          <Lr135Viewport
            params={params}
            result={result}
            viewMode={externalViewMode}
            onViewModeChange={onViewModeChange}
            resetSimNonce={resetSimNonce}
          />
        </main>

        {/* RIGHT AP SKILLS PANEL */}
        <Lr135AnalysisPanel
          params={params}
          result={result}
          onApplyDualPreset={applyPreset}
        />
      </div>

      {/* BOTTOM DYNAMIC EK INSIGHT BAR */}
      <footer className="shrink-0 px-4 py-2 bg-[var(--surface-elevated)]/95 border-t border-sky-500/25 flex items-center gap-3 text-xs">
        <span className="shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/35 text-[10px] font-mono font-bold text-sky-300">
          <Compass className="w-3 h-3" />
          {result.activeEkBadge}
        </span>
        <p className="text-slate-200 truncate"><MathText text={result.activeInsight} /></p>
      </footer>

      {/* CED 13.5 COURSE REQUIREMENTS MODAL */}
      {showCedModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[var(--surface-elevated)] border border-sky-500/35 shadow-2xl p-6 space-y-4 text-xs text-slate-200">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-sky-400">
                  AP Physics C: Electricity &amp; Magnetism · Course Framework V.1 (pp. 107–108)
                </div>
                <h2 className="text-lg font-bold text-white mt-0.5">
                  Topic 13.5: Circuits with Resistors and Inductors (LR Circuits)
                </h2>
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
                <div className="font-mono text-[10px] text-sky-300 uppercase">Learning Objective 13.5.A</div>
                <p className="mt-0.5 text-slate-100">
                  Describe the physical and electrical properties of a circuit containing a combination of resistors and a single inductor.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="font-mono text-[10px] text-cyan-300 uppercase">Essential Knowledge</div>
                <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                  <li><strong>13.5.A.1:</strong> A resistor dissipates energy stored in an inductor as the current changes.</li>
                  <li><strong>13.5.A.2:</strong> <MathText text="Kirchhoff’s loop rule on a series LR circuit yields the ODE: ℰ = I R + L (dI / dt)." /></li>
                  <li><strong>13.5.A.3.i–iv:</strong> <MathText text="Time constant τ = L / R_eq is the time to reach steady state at the initial rate of change, reaching ~63% when rising from zero or ~37% when decaying from I_0." /></li>
                  <li><strong>13.5.A.4.i–iii:</strong> <MathText text="Immediately when a switch closes/opens, induced emf equals and opposes the applied potential difference; V_L(t), I(t), and U_L(t) are exponential with asymptotes; for t ≫ τ the inductor acts like a zero-resistance conducting wire." /></li>
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] font-mono text-slate-400 mr-1">Suggested AP Skills:</span>
                {['1.C Qualitative Graphs', '2.A Symbolic Derivations', '2.C Compare Scenarios', '3.C Justify Claims'].map((s) => (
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
