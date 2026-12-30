'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BatteryCharging,
  BookOpen,
  GitBranch,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
  X,
  Zap,
} from 'lucide-react';
import {
  DEFAULT_RC_118_PARAMS,
  type CapNetworkTopology,
  type Rc118Mode,
  type Rc118Params,
  type Rc118SkillTab,
  type RecordedRcTrial,
  computeRc118,
  generateDefaultDischargeTrials,
} from '@/lib/physics/rc-circuits-11-8';
import { MathFormula } from '@/components/ui/MathFormula';
import { Rc118Viewport } from './rc118/Rc118Viewport';
import { Rc118AnalysisPanel } from './rc118/Rc118AnalysisPanel';

interface Rc118WorkbenchProps {
  viewMode?: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
}

const MODE_BUTTONS: Array<{ id: Rc118Mode; label: string; icon: React.ReactNode }> = [
  { id: 'rc_charging', label: 'RC Charging', icon: <BatteryCharging className="w-3.5 h-3.5" /> },
  { id: 'rc_discharging', label: 'RC Discharge', icon: <Zap className="w-3.5 h-3.5" /> },
  { id: 'cap_networks', label: 'C_eq Networks', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'compound_rc', label: 'Multi-Branch', icon: <GitBranch className="w-3.5 h-3.5" /> },
];

const TOPOLOGY_OPTIONS: Array<{ id: CapNetworkTopology; label: string }> = [
  { id: 'series', label: 'Series' },
  { id: 'parallel', label: 'Parallel' },
  { id: 'mixed', label: 'Mixed' },
];

export default function Rc118Workbench({
  viewMode = '3d',
}: Rc118WorkbenchProps) {
  const [params, setParams] = useState<Rc118Params>(DEFAULT_RC_118_PARAMS);
  const [activeSkillTab, setActiveSkillTab] = useState<Rc118SkillTab>('1.B');
  const [showCedModal, setShowCedModal] = useState(false);
  const [resetNonce, setResetNonce] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [trials, setTrials] = useState<RecordedRcTrial[]>(() =>
    generateDefaultDischargeTrials(12.0, 4.0, 500).slice(0, 3),
  );

  useSceneSnapshotBridge(
    'rc118',
    () => ({ params, activeSkillTab, trials }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
      if (typeof saved.activeSkillTab === 'string') setActiveSkillTab(() => saved.activeSkillTab as typeof activeSkillTab);
      if (Array.isArray(saved.trials)) setTrials(() => saved.trials as typeof trials);
    }
  );

  const result = useMemo(() => computeRc118(params), [params]);
  const maxTimeS = Math.max(1, Number((5 * result.activeTauS).toFixed(2)));

  // Smooth 10Hz transient clock sweep when user clicks Play Timer
  useEffect(() => {
    if (!isTimerRunning) return;
    const id = window.setInterval(() => {
      setParams((prev) => {
        const res = computeRc118(prev);
        const cap = 5 * res.activeTauS;
        const step = Math.max(0.05, res.activeTauS * 0.08);
        const next = prev.timeS + step;
        if (next >= cap) {
          setIsTimerRunning(false);
          return { ...prev, timeS: cap };
        }
        return { ...prev, timeS: Number(next.toFixed(2)) };
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [isTimerRunning]);

  const updateParam = <K extends keyof Rc118Params>(key: K, value: Rc118Params[K]) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const handleModeSwitch = (mode: Rc118Mode) => {
    setIsTimerRunning(false);
    setParams((prev) => {
      const next: Rc118Params = { ...prev, mode };
      const preview = computeRc118(next);
      // Set a meaningful starting time for each mode (1*tau for charging/discharge/compound, 5*tau steady for networks)
      const defaultT = mode === 'cap_networks' ? Number((5 * preview.activeTauS).toFixed(2)) : Number(preview.activeTauS.toFixed(2));
      return { ...next, timeS: defaultT };
    });
  };

  const applyPreset = (patch: Partial<Rc118Params>) => {
    setIsTimerRunning(false);
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const handleReset = () => {
    setIsTimerRunning(false);
    setParams((prev) => ({ ...DEFAULT_RC_118_PARAMS, mode: prev.mode }));
    setResetNonce((n) => n + 1);
  };

  const handleToggleTimer = () => {
    if (!isTimerRunning && params.timeS >= maxTimeS - 0.05) {
      updateParam('timeS', 0);
    }
    setIsTimerRunning((running) => !running);
  };

  const handleRecordTrial = () => {
    const dis = result.discharging;
    setTrials((prev) => [
      ...prev,
      {
        id: prev.length > 0 ? prev[prev.length - 1].id + 1 : 1,
        tS: Number(dis.tS.toFixed(2)),
        vcV: dis.vcV,
        lnVc: Math.log(Math.max(1e-4, dis.vcV)),
        iMA: dis.iMA,
      },
    ]);
  };

  const handleLoadSweepTrials = () => {
    setTrials(generateDefaultDischargeTrials(params.emfV, params.r1KOhm, params.c1UF));
  };

  const handleClearTrials = () => {
    setTrials([]);
  };

  const jumpToTau = (mult: number) => {
    setIsTimerRunning(false);
    updateParam('timeS', Number((mult * result.activeTauS).toFixed(2)));
  };

  return (
    <div className="relative w-full h-screen bg-[var(--surface-canvas)] text-slate-100 overflow-hidden select-none">
      {/* Full-viewport 3D / 2D WebGL Canvas */}
      <div className="absolute inset-0 z-0">
        <Rc118Viewport
          params={params}
          result={result}
          viewMode={viewMode}
          resetNonce={resetNonce}
        />
      </div>

      {/* Top Center Topic Formula & CED Pill */}
      <div className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
        <div className="flex items-center gap-3 px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/30 shadow-xl">
          <div className="flex items-center gap-1.5 text-xs font-bold text-sky-200 whitespace-nowrap">
            <Activity className="w-3.5 h-3.5 text-sky-400" />
            <span>Topic 11.8 · Resistor-Capacitor (RC) Circuits</span>
          </div>
          <span className="h-3.5 w-px bg-sky-500/30" aria-hidden="true" />
          <MathFormula formulaKey="sim-rc118-header" />
          <button
            type="button"
            onClick={() => setShowCedModal(true)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-[11px] font-bold text-sky-100 transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>CED 11.8</span>
          </button>
        </div>
      </div>

      {/* Left Controls Dock */}
      <aside
        aria-label="Resistor-Capacitor Circuits Controls"
        className="fixed left-3 top-[68px] bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden"
      >
        {/* Dock Header */}
        <div className="px-3.5 py-2.5 border-b border-sky-500/20 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Timer className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-extrabold uppercase tracking-wider text-sky-200">
              RC Circuits Lab
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleToggleTimer}
              aria-label={isTimerRunning ? 'Pause Transient Timer' : 'Play Transient Timer'}
              className={`p-1.5 rounded-lg border transition-colors ${
                isTimerRunning
                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                  : 'bg-slate-900 border-slate-700 text-sky-300 hover:border-sky-400/60'
              }`}
            >
              {isTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset RC Circuits Lab"
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:border-sky-400/60"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable Controls Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {/* 4 Apparatus Mode Switcher */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              RC Apparatus
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {MODE_BUTTONS.map((btn) => {
                const active = params.mode === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => handleModeSwitch(btn.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] font-bold border transition-colors ${
                      active
                        ? 'bg-sky-500/25 border-sky-400/70 text-sky-100'
                        : 'bg-slate-900/75 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-600'
                    }`}
                  >
                    {btn.icon}
                    <span className="truncate">{btn.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2x2 Live Telemetry Readouts */}
          <div className="grid grid-cols-2 gap-1.5">
            <div className="rounded-lg bg-slate-950/85 border border-sky-500/20 p-2">
              <div className="text-[10px] text-slate-400">{result.primaryLabel}</div>
              <div className="text-sm font-extrabold font-mono text-sky-300 tabular-nums truncate">
                {result.primaryValue}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/85 border border-sky-500/20 p-2">
              <div className="text-[10px] text-slate-400">{result.secondaryLabel}</div>
              <div className="text-sm font-extrabold font-mono text-emerald-300 tabular-nums truncate">
                {result.secondaryValue}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/85 border border-sky-500/20 p-2">
              <div className="text-[10px] text-slate-400">{result.thirdLabel}</div>
              <div className="text-xs font-bold font-mono text-amber-300 tabular-nums truncate mt-0.5">
                {result.thirdValue}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/85 border border-sky-500/20 p-2">
              <div className="text-[10px] text-slate-400">Regime</div>
              <div className="text-[10.5px] font-bold text-slate-100 truncate mt-0.5">
                {result.statusLabel}
              </div>
            </div>
          </div>

          {/* Transient Time Scrubber + Instant Tau Milestones */}
          <div className="rounded-lg bg-slate-900/80 border border-sky-500/20 p-2.5 space-y-2">
            <label className="block space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-sky-200 font-semibold">Elapsed Time t</span>
                <span className="font-mono text-amber-300 font-bold tabular-nums">
                  {params.timeS.toFixed(2)} s ({(params.timeS / result.activeTauS).toFixed(2)}τ)
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={maxTimeS}
                step={0.05}
                value={Math.min(maxTimeS, params.timeS)}
                onChange={(e) => {
                  setIsTimerRunning(false);
                  updateParam('timeS', parseFloat(e.target.value));
                }}
                className="w-full accent-sky-400"
              />
            </label>
            <div className="grid grid-cols-4 gap-1">
              {[
                { label: 't = 0⁺', mult: 0 },
                { label: '1τ', mult: 1 },
                { label: '2τ', mult: 2 },
                { label: '5τ (∞)', mult: 5 },
              ].map((m) => (
                <button
                  key={m.label}
                  type="button"
                  onClick={() => jumpToTau(m.mult)}
                  className="py-1 rounded-md text-[10px] font-bold bg-slate-950 border border-slate-700 text-slate-300 hover:border-sky-400/70 hover:text-sky-100"
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* MODE 1 & 2 CONTROLS: SINGLE-LOOP RC CHARGING / DISCHARGING */}
          {(params.mode === 'rc_charging' || params.mode === 'rc_discharging') && (
            <div className="space-y-2.5">
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">
                    {params.mode === 'rc_charging' ? 'Source EMF ε' : 'Initial Voltage V₀'}
                  </span>
                  <span className="font-mono text-amber-300 font-bold tabular-nums">{params.emfV.toFixed(1)} V</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={24}
                  step={1}
                  value={params.emfV}
                  onChange={(e) => updateParam('emfV', parseFloat(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Resistance R</span>
                  <span className="font-mono text-rose-300 font-bold tabular-nums">{params.r1KOhm.toFixed(1)} kΩ</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={20}
                  step={0.5}
                  value={params.r1KOhm}
                  onChange={(e) => updateParam('r1KOhm', parseFloat(e.target.value))}
                  className="w-full accent-rose-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Capacitance C</span>
                  <span className="font-mono text-sky-300 font-bold tabular-nums">{params.c1UF.toFixed(0)} μF</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={1200}
                  step={50}
                  value={params.c1UF}
                  onChange={(e) => updateParam('c1UF', parseFloat(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </label>

              {params.mode === 'rc_discharging' && (
                <button
                  type="button"
                  onClick={handleRecordTrial}
                  className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-[11px] font-bold text-emerald-100"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Record (t, V_C) to 1.B Graph ({trials.length})</span>
                </button>
              )}
            </div>
          )}

          {/* MODE 3 CONTROLS: EQUIVALENT CAPACITANCE NETWORKS */}
          {params.mode === 'cap_networks' && (
            <div className="space-y-2.5">
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Network Topology (LO 11.8.A)
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {TOPOLOGY_OPTIONS.map((opt) => {
                    const active = params.networkTopology === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateParam('networkTopology', opt.id)}
                        className={`py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                          active
                            ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {[
                { key: 'c1UF' as const, label: 'Capacitor C₁', color: 'text-rose-300', accent: 'accent-rose-400' },
                { key: 'c2UF' as const, label: 'Capacitor C₂', color: 'text-violet-300', accent: 'accent-violet-400' },
                { key: 'c3UF' as const, label: 'Capacitor C₃', color: 'text-emerald-300', accent: 'accent-emerald-400' },
              ].map((item) => (
                <label key={item.key} className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">{item.label}</span>
                    <span className={`font-mono font-bold tabular-nums ${item.color}`}>
                      {params[item.key].toFixed(0)} μF
                    </span>
                  </div>
                  <input
                    type="range"
                    min={100}
                    max={1200}
                    step={50}
                    value={params[item.key]}
                    onChange={(e) => updateParam(item.key, parseFloat(e.target.value))}
                    className={`w-full ${item.accent}`}
                  />
                </label>
              ))}

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Source EMF ε</span>
                  <span className="font-mono text-amber-300 font-bold tabular-nums">{params.emfV.toFixed(1)} V</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={24}
                  step={1}
                  value={params.emfV}
                  onChange={(e) => updateParam('emfV', parseFloat(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </label>
            </div>
          )}

          {/* MODE 4 CONTROLS: MULTI-BRANCH COMPOUND RC CIRCUIT */}
          {params.mode === 'compound_rc' && (
            <div className="space-y-2.5">
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Battery Switch S₁ (EK 11.8.B.3)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyPreset({ compoundBatteryConnected: true, timeS: 0 })}
                    className={`py-1.5 rounded-lg text-[10.5px] font-bold border transition-colors ${
                      params.compoundBatteryConnected
                        ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    S₁ Closed (Charge)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset({ compoundBatteryConnected: false, timeS: 0 })}
                    className={`py-1.5 rounded-lg text-[10.5px] font-bold border transition-colors ${
                      !params.compoundBatteryConnected
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    S₁ Open (Discharge)
                  </button>
                </div>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Trunk Resistor R₁</span>
                  <span className="font-mono text-rose-300 font-bold tabular-nums">{params.r1KOhm.toFixed(1)} kΩ</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={20}
                  step={0.5}
                  value={params.r1KOhm}
                  onChange={(e) => updateParam('r1KOhm', parseFloat(e.target.value))}
                  className="w-full accent-rose-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Parallel Resistor R₂</span>
                  <span className="font-mono text-violet-300 font-bold tabular-nums">{params.r2KOhm.toFixed(1)} kΩ</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={20}
                  step={0.5}
                  value={params.r2KOhm}
                  onChange={(e) => updateParam('r2KOhm', parseFloat(e.target.value))}
                  className="w-full accent-violet-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Capacitor C</span>
                  <span className="font-mono text-sky-300 font-bold tabular-nums">{params.c1UF.toFixed(0)} μF</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={1200}
                  step={50}
                  value={params.c1UF}
                  onChange={(e) => updateParam('c1UF', parseFloat(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </label>
            </div>
          )}

          {/* Visual Layer Toggles */}
          <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800">
            <button
              type="button"
              onClick={() => updateParam('showEField', !params.showEField)}
              className={`py-1.5 rounded-lg text-[10.5px] font-bold border transition-colors ${
                params.showEField
                  ? 'bg-sky-500/20 border-sky-400/60 text-sky-100'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              Plate E-Field
            </button>
            <button
              type="button"
              onClick={() => updateParam('showChargeFlow', !params.showChargeFlow)}
              className={`py-1.5 rounded-lg text-[10.5px] font-bold border transition-colors ${
                params.showChargeFlow
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              Charge Flow
            </button>
          </div>
        </div>
      </aside>

      {/* Right AP Skills Panel (1.B, 2.A, 2.D, 3.A, 3.C) */}
      <Rc118AnalysisPanel
        params={params}
        result={result}
        activeTab={activeSkillTab}
        onTabChange={setActiveSkillTab}
        onSelectScaling={(id) => updateParam('scalingId', id)}
        onApplyPreset={applyPreset}
        trials={trials}
        onRecordTrial={handleRecordTrial}
        onLoadSweepTrials={handleLoadSweepTrials}
        onClearTrials={handleClearTrials}
      />

      {/* Bottom Live Physics Insight Strip */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[700px] px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-xl text-center">
        <p className="text-[11px] text-sky-100/95 leading-snug">{result.insightText}</p>
      </div>

      {/* CED 11.8 Reference Modal */}
      {showCedModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="AP Physics C Topic 11.8 Course Requirements"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
        >
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-[var(--surface-elevated)] border border-sky-400/40 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-sky-500/20">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                  AP Physics C: Electricity &amp; Magnetism · Unit 11
                </div>
                <h2 className="text-base font-extrabold text-white">
                  Topic 11.8 · Resistor-Capacitor (RC) Circuits
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                aria-label="Close CED 11.8 Modal"
                className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs text-slate-200 leading-relaxed">
              <div className="rounded-xl bg-slate-900/80 border border-sky-500/25 p-3.5 space-y-2">
                <div className="font-bold text-sky-300">
                  Learning Objective 11.8.A · Equivalent Capacitance of Multiple Capacitors
                </div>
                <p>
                  <strong className="text-white">11.8.A.1:</strong> A collection of capacitors may be analyzed as a
                  single equivalent capacitor <span className="font-mono text-sky-200">C_eq</span>. In series,{' '}
                  <span className="font-mono text-amber-300">1/C_eq,s = Σ(1/C_i)</span> is always strictly less than the
                  smallest individual capacitor. In parallel,{' '}
                  <span className="font-mono text-amber-300">C_eq,p = Σ C_i</span>.
                </p>
                <p>
                  <strong className="text-white">11.8.A.2:</strong> By conservation of charge, each capacitor in series
                  must carry the exact same magnitude of charge on each plate.
                </p>
              </div>

              <div className="rounded-xl bg-slate-900/80 border border-sky-500/25 p-3.5 space-y-2">
                <div className="font-bold text-sky-300">
                  Learning Objective 11.8.B · Transient &amp; Steady-State Behavior of RC Circuits
                </div>
                <p>
                  <strong className="text-white">11.8.B.1:</strong> Charge and current follow the Kirchhoff’s loop rule
                  differential equation <span className="font-mono text-amber-300">ε = (dq/dt)R + q/C</span>.
                </p>
                <p>
                  <strong className="text-white">11.8.B.2:</strong> The time constant{' '}
                  <span className="font-mono text-amber-300">τ = R_eq C_eq</span> measures how fast the capacitor
                  charges (reaching ≈ 63% of final charge at 1τ) or discharges (falling to ≈ 37% of initial charge at
                  1τ).
                </p>
                <p>
                  <strong className="text-white">11.8.B.3:</strong> Immediately at <span className="font-mono">t = 0⁺</span>,
                  an uncharged capacitor acts like an ideal wire; after a long time (<span className="font-mono">t ≫ τ</span>),
                  a charging capacitor reaches steady state with zero branch current (acting like an open switch).
                </p>
              </div>

              <div className="rounded-xl bg-slate-900/80 border border-amber-500/25 p-3.5 space-y-1.5">
                <div className="font-bold text-amber-300">Suggested AP Physics C Skills (Topic 11.8)</div>
                <ul className="space-y-1 text-slate-300">
                  <li><strong className="text-white">1.B:</strong> Create quantitative graphs with appropriate scales and units, including plotting data.</li>
                  <li><strong className="text-white">2.A:</strong> Derive a symbolic expression from known quantities via a logical mathematical pathway.</li>
                  <li><strong className="text-white">2.D:</strong> Predict new values or factors of change using functional dependence between variables.</li>
                  <li><strong className="text-white">3.A:</strong> Create experimental procedures appropriate for a given scientific question.</li>
                  <li><strong className="text-white">3.C:</strong> Justify or support a claim using evidence from experimental data, physical representations, or laws.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
