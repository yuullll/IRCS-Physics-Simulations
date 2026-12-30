'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BatteryCharging,
  BookOpen,
  Compass,
  Flame,
  Magnet,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  CORE_MATERIALS,
  DEFAULT_INDUCT134_PARAMS,
  computeInduct134State,
  type CoreMaterialId,
  type CurrentWaveformId,
  type Induct134Mode,
  type Induct134Params,
} from '@/lib/physics/induct-13-4';
import { Induct134Viewport } from './induct134/Induct134Viewport';
import { Induct134AnalysisPanel } from './induct134/Induct134AnalysisPanel';
import { MathText } from './unit13/MathText';

export interface Induct134WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
}

export function Induct134Workbench({
  externalViewMode = '3d',
  onViewModeChange,
}: Induct134WorkbenchProps) {
  const [params, setParams] = useState<Induct134Params>(DEFAULT_INDUCT134_PARAMS);

  useSceneSnapshotBridge(
    'induct134',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetSimNonce, setResetSimNonce] = useState<number>(0);

  const result = useMemo(() => computeInduct134State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof Induct134Params>(key: K, value: Induct134Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  // Smooth continuous clock for time-varying Modes 2, 3, and 4
  useEffect(() => {
    if (!params.isPlaying || params.mode === 'solenoid_builder') return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      rafId = requestAnimationFrame(step);
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      setParams((prev) => ({
        ...prev,
        simTimeSec: Number(((prev.simTimeSec + dt * 0.72) % 1000).toFixed(3)),
      }));
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [params.isPlaying, params.mode]);

  const handleReset = useCallback(() => {
    setParams((prev) => ({
      ...DEFAULT_INDUCT134_PARAMS,
      mode: prev.mode,
      simTimeSec: 0,
    }));
    setResetSimNonce((n) => n + 1);
  }, []);

  const proofPills = useMemo(() => {
    if (params.mode === 'solenoid_builder') {
      const sol = result.solenoid;
      return [
        { label: 'L_sol', value: `${sol.inductanceMH.toFixed(2)} mH`, tone: 'text-cyan-300' },
        { label: 'μ_core', value: `${sol.muRel} μ₀`, tone: 'text-purple-300' },
        { label: 'B_inside', value: `${sol.bInsideMT.toFixed(1)} mT`, tone: 'text-sky-300' },
        { label: 'U_L = ½LI²', value: `${sol.energyStoredMJ.toFixed(2)} mJ`, tone: 'text-emerald-300' },
      ];
    }
    if (params.mode === 'back_emf_lab') {
      const be = result.backEmf;
      return [
        { label: 'I(t)', value: `${be.iNowA.toFixed(2)} A`, tone: 'text-emerald-300' },
        { label: 'dI/dt', value: `${be.dIdtNowAPerS > 0 ? '+' : ''}${be.dIdtNowAPerS.toFixed(2)} A/s`, tone: 'text-sky-300' },
        { label: 'ℰ_i = −LdI/dt', value: `${be.emfNowV > 0 ? '+' : ''}${be.emfNowV.toFixed(2)} V`, tone: 'text-amber-300' },
        { label: 'U_L(t)', value: `${be.uNowMJ.toFixed(1)} mJ`, tone: 'text-cyan-300' },
      ];
    }
    if (params.mode === 'energy_resistor') {
      const rt = result.resistorTransfer;
      return [
        { label: 'I(t)', value: `${rt.iNowA.toFixed(2)} A`, tone: 'text-emerald-300' },
        { label: 'U_L(t)', value: `${rt.uLNowMJ.toFixed(1)} mJ`, tone: 'text-sky-300' },
        { label: 'E_thermal', value: `${rt.eThermalNowMJ.toFixed(1)} mJ`, tone: 'text-orange-300' },
        { label: 'U_L + E_th', value: `${rt.conservationCheckMJ.toFixed(1)} mJ`, tone: 'text-cyan-300' },
      ];
    }
    const lc = result.capacitorTransfer;
    return [
      { label: 'U_L(t)', value: `${lc.uLNowMJ.toFixed(1)} mJ`, tone: 'text-sky-300' },
      { label: 'U_C(t)', value: `${lc.uCNowMJ.toFixed(1)} mJ`, tone: 'text-amber-300' },
      { label: 'V_cap(t)', value: `${lc.vCapNowV.toFixed(1)} V`, tone: 'text-rose-300' },
      { label: 'U_L + U_C', value: `${lc.uTotalMJ.toFixed(1)} mJ`, tone: 'text-emerald-300' },
    ];
  }, [params.mode, result]);

  return (
    <div
      data-testid="induct134-workbench"
      className="w-full h-full flex flex-col bg-[var(--surface-canvas)] text-slate-100 pt-[70px] overflow-hidden select-none"
    >
      {/* Top Workbench Header + Proof Strip */}
      <header className="shrink-0 px-4 py-2 bg-[var(--surface-elevated)]/95 border-b border-sky-500/25 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/35 text-[10px] font-mono font-bold text-sky-300">
              13.4
            </span>
            <h1 className="text-sm font-bold tracking-tight text-white truncate">
              Inductance
            </h1>
          </div>
          <div className="hidden xl:flex items-center rounded-lg bg-[var(--surface-canvas)] border border-sky-500/25 px-2.5 py-1 text-sky-200 text-xs">
            <MathFormula formulaKey="sim-induct134-header" />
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
            CED 13.4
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
                  title="Reset parameters"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'solenoid_builder', label: 'Solenoid L_sol', sub: 'Turns, Core & Area', icon: Magnet },
                  { id: 'back_emf_lab', label: 'Self-EMF', sub: 'ℰ_i = −L dI/dt', icon: Activity },
                  { id: 'energy_resistor', label: 'Energy → R', sub: 'U_L → Joule Heat', icon: Flame },
                  { id: 'energy_capacitor', label: 'Energy → C', sub: 'U_L ↔ U_C Exchange', icon: BatteryCharging },
                ] as { id: Induct134Mode; label: string; sub: string; icon: React.ComponentType<{ className?: string }> }[]
              ).map((m) => {
                const Icon = m.icon;
                const active = params.mode === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => {
                      updateParam('mode', m.id);
                      updateParam('simTimeSec', 0);
                    }}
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

          {/* MODE 1 CONTROLS: SOLENOID BUILDER */}
          {params.mode === 'solenoid_builder' && (
            <div className="space-y-2.5 border-t border-white/10 pt-3 text-[11px]">
              <div className="space-y-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <MathText text="Core Permeability μ_core" />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(Object.keys(CORE_MATERIALS) as CoreMaterialId[]).map((cid) => (
                    <button
                      key={cid}
                      onClick={() => updateParam('coreMaterial', cid)}
                      className={`rounded-lg py-1.5 px-2 text-left text-[10px] font-semibold border transition ${
                        params.coreMaterial === cid
                          ? 'bg-purple-500/20 border-purple-400/50 text-purple-100'
                          : 'bg-[var(--surface-canvas)] border-white/10 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div className="truncate">{CORE_MATERIALS[cid].label}</div>
                      <div className="text-[9px] font-mono opacity-80">{CORE_MATERIALS[cid].muRel} μ₀</div>
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Total Turns N (L ∝ N²)</span>
                  <span className="font-mono text-amber-300">{params.turnsN} turns</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={600}
                  step={10}
                  value={params.turnsN}
                  onChange={(e) => updateParam('turnsN', Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Solenoid Length ℓ (L ∝ 1/ℓ)</span>
                  <span className="font-mono text-cyan-300">{params.lengthCm} cm</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={30}
                  step={1}
                  value={params.lengthCm}
                  onChange={(e) => updateParam('lengthCm', Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Coil Radius r (A = πr²)</span>
                  <span className="font-mono text-sky-300">{params.radiusCm.toFixed(1)} cm</span>
                </div>
                <input
                  type="range"
                  min={1.5}
                  max={6.0}
                  step={0.5}
                  value={params.radiusCm}
                  onChange={(e) => updateParam('radiusCm', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300"><MathText text="Test Current I (U_L ∝ I²)" /></span>
                  <span className="font-mono text-emerald-300">{params.builderCurrentA.toFixed(1)} A</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={0.5}
                  value={params.builderCurrentA}
                  onChange={(e) => updateParam('builderCurrentA', Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </label>
            </div>
          )}

          {/* MODE 2 CONTROLS: SELF-INDUCED EMF */}
          {params.mode === 'back_emf_lab' && (
            <div className="space-y-2.5 border-t border-white/10 pt-3 text-[11px]">
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'trapezoid', label: 'Trapezoid' },
                    { id: 'sinusoidal', label: 'Sinusoid' },
                    { id: 'switch_off', label: 'Switch Kick' },
                  ] as { id: CurrentWaveformId; label: string }[]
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

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Scrub Time t</span>
                  <span className="font-mono text-amber-300">{result.backEmf.tSec.toFixed(2)} s</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={params.periodSec}
                  step={0.05}
                  value={result.backEmf.tSec}
                  onChange={(e) => {
                    updateParam('isPlaying', false);
                    updateParam('simTimeSec', Number(e.target.value));
                  }}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Inductance L</span>
                  <span className="font-mono text-cyan-300">{params.inductanceMH} mH</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={500}
                  step={10}
                  value={params.inductanceMH}
                  onChange={(e) => updateParam('inductanceMH', Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Peak Current I₀</span>
                  <span className="font-mono text-emerald-300">{params.peakCurrentA.toFixed(1)} A</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={12}
                  step={0.5}
                  value={params.peakCurrentA}
                  onChange={(e) => updateParam('peakCurrentA', Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </label>
            </div>
          )}

          {/* MODE 3 CONTROLS: ENERGY DISSIPATED IN RESISTOR */}
          {params.mode === 'energy_resistor' && (
            <div className="space-y-2.5 border-t border-white/10 pt-3 text-[11px]">
              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Inductance L</span>
                  <span className="font-mono text-cyan-300">{params.dischargeL_mH} mH</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={400}
                  step={10}
                  value={params.dischargeL_mH}
                  onChange={(e) => updateParam('dischargeL_mH', Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Resistor R (τ = L/R)</span>
                  <span className="font-mono text-orange-300">{params.dischargeR_Ohm.toFixed(1)} Ω</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={12.0}
                  step={0.5}
                  value={params.dischargeR_Ohm}
                  onChange={(e) => updateParam('dischargeR_Ohm', Number(e.target.value))}
                  className="w-full accent-orange-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Initial Current I₀</span>
                  <span className="font-mono text-emerald-300">{params.dischargeI0_A.toFixed(1)} A</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={params.dischargeI0_A}
                  onChange={(e) => updateParam('dischargeI0_A', Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </label>
            </div>
          )}

          {/* MODE 4 CONTROLS: ENERGY CHARGING CAPACITOR (LC) */}
          {params.mode === 'energy_capacitor' && (
            <div className="space-y-2.5 border-t border-white/10 pt-3 text-[11px]">
              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Inductance L</span>
                  <span className="font-mono text-cyan-300">{params.lcInductance_mH} mH</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={400}
                  step={10}
                  value={params.lcInductance_mH}
                  onChange={(e) => updateParam('lcInductance_mH', Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Capacitance C</span>
                  <span className="font-mono text-amber-300">{params.lcCapacitance_uF} μF</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={1000}
                  step={50}
                  value={params.lcCapacitance_uF}
                  onChange={(e) => updateParam('lcCapacitance_uF', Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Initial Inductor Current I₀</span>
                  <span className="font-mono text-emerald-300">{params.lcI0_A.toFixed(1)} A</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={params.lcI0_A}
                  onChange={(e) => updateParam('lcI0_A', Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </label>
            </div>
          )}

          {/* Visual Overlays */}
          <div className="border-t border-white/10 pt-3 space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Visual Layers
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => updateParam('showFieldLines', !params.showFieldLines)}
                className={`rounded-lg py-1.5 text-[10.5px] font-medium border transition ${
                  params.showFieldLines
                    ? 'bg-sky-500/20 border-sky-400/40 text-sky-200'
                    : 'bg-[var(--surface-canvas)] border-white/10 text-slate-500'
                }`}
              >
                Field Arrows
              </button>
              <button
                onClick={() => updateParam('showEnergyTowers', !params.showEnergyTowers)}
                className={`rounded-lg py-1.5 text-[10.5px] font-medium border transition ${
                  params.showEnergyTowers
                    ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                    : 'bg-[var(--surface-canvas)] border-white/10 text-slate-500'
                }`}
              >
                Energy Towers
              </button>
            </div>
          </div>
        </aside>

        {/* CENTER 3D / 2D VIEWPORT */}
        <main className="flex-1 min-w-0 h-full relative">
          <Induct134Viewport
            params={params}
            result={result}
            viewMode={externalViewMode}
            onViewModeChange={onViewModeChange}
            resetSimNonce={resetSimNonce}
          />
        </main>

        {/* RIGHT AP SKILLS PANEL */}
        <Induct134AnalysisPanel params={params} result={result} />
      </div>

      {/* BOTTOM DYNAMIC EK INSIGHT BAR */}
      <footer className="shrink-0 px-4 py-2 bg-[var(--surface-elevated)]/95 border-t border-sky-500/25 flex items-center gap-3 text-xs">
        <span className="shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/35 text-[10px] font-mono font-bold text-sky-300">
          <Compass className="w-3 h-3" />
          {result.activeEkBadge}
        </span>
        <p className="text-slate-200 truncate"><MathText text={result.activeInsight} /></p>
      </footer>

      {/* CED 13.4 COURSE REQUIREMENTS MODAL */}
      {showCedModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[var(--surface-elevated)] border border-sky-500/35 shadow-2xl p-6 space-y-4 text-xs text-slate-200">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-sky-400">
                  AP Physics C: Electricity &amp; Magnetism · Course Framework V.1 (pp. 105–106)
                </div>
                <h2 className="text-lg font-bold text-white mt-0.5">Topic 13.4: Inductance</h2>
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
                <div className="font-mono text-[10px] text-sky-300 uppercase">Learning Objective 13.4.A</div>
                <p className="mt-0.5 text-slate-100">
                  Describe the physical and electrical properties of an inductor.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="font-mono text-[10px] text-cyan-300 uppercase">Essential Knowledge</div>
                <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                  <li><strong>13.4.A.1 &amp; i–iii:</strong> <MathText text="Inductance is the tendency of a conductor to oppose a change in current. Straight wires are modeled as L ≈ 0; a solenoid has significant inductance L_sol = μ_core N² A / ℓ." /></li>
                  <li><strong>13.4.A.2 &amp; i–ii:</strong> <MathText text="Inductors store energy in their magnetic field: U_L = ½ L I². Stored magnetic energy can dissipate through a resistor or charge a capacitor while obeying conservation laws." /></li>
                  <li><strong>13.4.A.3:</strong> <MathText text="Applying Faraday’s law to an inductor yields self-induced emf ℰ_i = −L (dI / dt)." /></li>
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] font-mono text-slate-400 mr-1">Suggested AP Skills:</span>
                {['1.C Qualitative Graphs', '2.A Symbolic Derivations', '2.C Compare Scenarios', '3.B Apply Law / Claims'].map((s) => (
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
