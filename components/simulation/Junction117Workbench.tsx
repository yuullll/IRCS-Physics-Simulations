'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  FlaskConical,
  GitBranch,
  Network,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Split,
  X,
} from 'lucide-react';
import {
  DEFAULT_JUNCTION_117_PARAMS,
  type BranchFlowDir,
  type Junction117Mode,
  type Junction117SkillTab,
  type KirchhoffJunction117Params,
  type RecordedJunctionTrial,
  computeKirchhoffJunction117,
  generateDefaultAmmeterTrials,
} from '@/lib/physics/kirchhoff-junction-11-7';
import { MathFormula } from '@/components/ui/MathFormula';
import { Junction117Viewport } from './junction117/Junction117Viewport';
import { Junction117AnalysisPanel } from './junction117/Junction117AnalysisPanel';

interface Junction117WorkbenchProps {
  viewMode?: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
}

const MODE_BUTTONS: Array<{ id: Junction117Mode; label: string; icon: React.ReactNode }> = [
  { id: 'parallel_divider', label: 'Current Divider', icon: <Split className="w-3.5 h-3.5" /> },
  { id: 'multi_branch_node', label: '5-Way Node', icon: <Network className="w-3.5 h-3.5" /> },
  { id: 'coupled_network', label: 'Two-Battery', icon: <GitBranch className="w-3.5 h-3.5" /> },
  { id: 'ammeter_lab', label: 'Ammeter Lab', icon: <FlaskConical className="w-3.5 h-3.5" /> },
];

export default function Junction117Workbench({
  viewMode = '3d',
}: Junction117WorkbenchProps) {
  const [params, setParams] = useState<KirchhoffJunction117Params>(DEFAULT_JUNCTION_117_PARAMS);
  const [activeSkillTab, setActiveSkillTab] = useState<Junction117SkillTab>('1.B');
  const [showCedModal, setShowCedModal] = useState(false);
  const [resetNonce, setResetNonce] = useState(0);
  const [trials, setTrials] = useState<RecordedJunctionTrial[]>(() =>
    generateDefaultAmmeterTrials(12.0, 4.0).slice(0, 3),
  );

  useSceneSnapshotBridge(
    'junction117',
    () => ({ params, activeSkillTab, trials }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
      if (typeof saved.activeSkillTab === 'string') setActiveSkillTab(() => saved.activeSkillTab as typeof activeSkillTab);
      if (Array.isArray(saved.trials)) setTrials(() => saved.trials as typeof trials);
    }
  );

  const result = useMemo(() => computeKirchhoffJunction117(params), [params]);

  const updateParam = <K extends keyof KirchhoffJunction117Params>(
    key: K,
    value: KirchhoffJunction117Params[K],
  ) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const applyPreset = (patch: Partial<KirchhoffJunction117Params>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const handleReset = () => {
    setParams((prev) => ({ ...DEFAULT_JUNCTION_117_PARAMS, mode: prev.mode }));
    setResetNonce((n) => n + 1);
  };

  const handleRecordTrial = () => {
    if (result.ammeterLab.isShortFault) return;
    setTrials((prev) => [
      ...prev,
      {
        id: prev.length > 0 ? prev[prev.length - 1].id + 1 : 1,
        ...result.ammeterLab.currentTrial,
      },
    ]);
  };

  const handleLoadSweepTrials = () => {
    setTrials(generateDefaultAmmeterTrials(params.emf1V, params.r1Ohm));
  };

  const handleClearTrials = () => {
    setTrials([]);
  };

  const toggleBranchDir = (
    key: 'branch1Dir' | 'branch2Dir' | 'branch3Dir' | 'branch4Dir',
    current: BranchFlowDir,
  ) => {
    updateParam(key, current === 'in' ? 'out' : 'in');
  };

  return (
    <div className="relative w-full h-screen bg-[var(--surface-canvas)] text-slate-100 overflow-hidden select-none">
      {/* Full-viewport 3D / 2D WebGL Canvas */}
      <div className="absolute inset-0 z-0">
        <Junction117Viewport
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
            <span>Topic 11.7 · Kirchhoff’s Junction Rule</span>
          </div>
          <span className="h-3.5 w-px bg-sky-500/30" aria-hidden="true" />
          <MathFormula formulaKey="sim-junction117-header" />
          <button
            type="button"
            onClick={() => setShowCedModal(true)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-[11px] font-bold text-sky-100 transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>CED 11.7</span>
          </button>
        </div>
      </div>

      {/* Left Controls Dock */}
      <aside
        aria-label="Kirchhoff's Junction Rule Controls"
        className="fixed left-3 top-[68px] bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden"
      >
        {/* Dock Header */}
        <div className="px-3.5 py-2.5 border-b border-sky-500/20 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <GitBranch className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-extrabold uppercase tracking-wider text-sky-200">
              Junction Rule Lab
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => updateParam('isPlaying', !params.isPlaying)}
              aria-label={params.isPlaying ? 'Pause Charge Flow' : 'Play Charge Flow'}
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-sky-300 hover:border-sky-400/60"
            >
              {params.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset Junction Lab"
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
              Junction Apparatus
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {MODE_BUTTONS.map((btn) => {
                const active = params.mode === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => updateParam('mode', btn.id)}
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
              <div className="text-[10px] text-slate-400">Status</div>
              <div
                className={`text-[11px] font-bold truncate mt-0.5 ${
                  result.ammeterLab.isShortFault && params.mode === 'ammeter_lab'
                    ? 'text-rose-300'
                    : 'text-slate-100'
                }`}
              >
                {result.statusLabel}
              </div>
            </div>
          </div>

          {/* MODE 1 CONTROLS: Parallel 3-Branch Current Divider */}
          {params.mode === 'parallel_divider' && (
            <div className="space-y-2.5">
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Source EMF ε</span>
                  <span className="font-mono text-amber-300 font-bold tabular-nums">{params.emf1V.toFixed(1)} V</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={24}
                  step={1}
                  value={params.emf1V}
                  onChange={(e) => updateParam('emf1V', parseFloat(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Top Branch R₁</span>
                  <span className="font-mono text-rose-300 font-bold tabular-nums">
                    {params.r1Ohm.toFixed(1)} Ω · {result.parallel.i1A.toFixed(2)} A
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={24}
                  step={1}
                  value={params.r1Ohm}
                  onChange={(e) => updateParam('r1Ohm', parseFloat(e.target.value))}
                  className="w-full accent-rose-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Mid Branch R₂</span>
                  <span className="font-mono text-violet-300 font-bold tabular-nums">
                    {params.r2Ohm.toFixed(1)} Ω · {result.parallel.i2A.toFixed(2)} A
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={24}
                  step={1}
                  value={params.r2Ohm}
                  onChange={(e) => updateParam('r2Ohm', parseFloat(e.target.value))}
                  className="w-full accent-violet-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Bottom Branch R₃</span>
                  <span className="font-mono text-emerald-300 font-bold tabular-nums">
                    {params.r3Ohm.toFixed(1)} Ω · {result.parallel.i3A.toFixed(2)} A
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={24}
                  step={1}
                  value={params.r3Ohm}
                  onChange={(e) => updateParam('r3Ohm', parseFloat(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Charge Window Δt</span>
                  <span className="font-mono text-sky-300 font-bold tabular-nums">
                    {params.windowSeconds.toFixed(1)} s · {result.parallel.deltaQInC.toFixed(1)} C
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={params.windowSeconds}
                  onChange={(e) => updateParam('windowSeconds', parseFloat(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </label>
            </div>
          )}

          {/* MODE 2 CONTROLS: 5-Way Multi-Branch Node Solver */}
          {params.mode === 'multi_branch_node' && (
            <div className="space-y-2.5">
              <div className="rounded-lg bg-emerald-950/45 border border-emerald-500/35 px-2.5 py-2 flex items-center justify-between text-[11px]">
                <span className="font-bold text-emerald-200">Unknown Branch Iₓ</span>
                <span className="font-mono font-extrabold text-emerald-300 tabular-nums">
                  {result.multiBranch.unknownSummary}
                </span>
              </div>

              {(
                [
                  { label: 'Branch I₁', valKey: 'branch1A', dirKey: 'branch1Dir', accent: 'accent-sky-400', col: 'text-sky-300' },
                  { label: 'Branch I₂', valKey: 'branch2A', dirKey: 'branch2Dir', accent: 'accent-amber-400', col: 'text-amber-300' },
                  { label: 'Branch I₃', valKey: 'branch3A', dirKey: 'branch3Dir', accent: 'accent-rose-400', col: 'text-rose-300' },
                  { label: 'Branch I₄', valKey: 'branch4A', dirKey: 'branch4Dir', accent: 'accent-violet-400', col: 'text-violet-300' },
                ] as const
              ).map((item) => {
                const dir = params[item.dirKey];
                return (
                  <div key={item.valKey} className="rounded-lg bg-slate-950/75 border border-slate-800 p-2 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className={`font-bold ${item.col}`}>
                        {item.label}: {params[item.valKey].toFixed(1)} A
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleBranchDir(item.dirKey, dir)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          dir === 'in'
                            ? 'bg-sky-500/25 border-sky-400/60 text-sky-100'
                            : 'bg-amber-500/20 border-amber-400/50 text-amber-100'
                        }`}
                      >
                        {dir === 'in' ? '→ Into Node' : '← Out of Node'}
                      </button>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={8}
                      step={0.5}
                      value={params[item.valKey]}
                      onChange={(e) => updateParam(item.valKey, parseFloat(e.target.value))}
                      className={`w-full ${item.accent}`}
                    />
                  </div>
                );
              })}
            </div>
          )}

          {/* MODE 3 CONTROLS: Coupled Two-Battery Junction & Reversal Lab */}
          {params.mode === 'coupled_network' && (
            <div className="space-y-2.5">
              <div className="rounded-lg bg-slate-950/85 border border-amber-400/30 px-2.5 py-2 text-[11px] flex items-center justify-between">
                <span className="text-amber-200 font-semibold">I₃ Reversal Threshold</span>
                <span className="font-mono text-amber-300 font-bold tabular-nums">
                  ε₂ = {result.coupled.emf2ReversalV.toFixed(1)} V
                </span>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Left Battery ε₁</span>
                  <span className="font-mono text-amber-300 font-bold tabular-nums">{params.emf1V.toFixed(1)} V</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={24}
                  step={1}
                  value={params.emf1V}
                  onChange={(e) => updateParam('emf1V', parseFloat(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Right Battery ε₂ (Sweep!)</span>
                  <span className="font-mono text-sky-300 font-bold tabular-nums">{params.emf2V.toFixed(1)} V</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  step={0.5}
                  value={params.emf2V}
                  onChange={(e) => updateParam('emf2V', parseFloat(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Center Branch R₂</span>
                  <span className="font-mono text-violet-300 font-bold tabular-nums">{params.r2Ohm.toFixed(1)} Ω</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={18}
                  step={1}
                  value={params.r2Ohm}
                  onChange={(e) => updateParam('r2Ohm', parseFloat(e.target.value))}
                  className="w-full accent-violet-400"
                />
              </label>

              <div className="grid grid-cols-3 gap-1">
                {[
                  { label: 'I₃ Out', v2: 3 },
                  { label: 'I₃ = 0', v2: Number(result.coupled.emf2ReversalV.toFixed(1)) },
                  { label: 'I₃ In', v2: 14 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => updateParam('emf2V', preset.v2)}
                    className="py-1.5 rounded-lg text-[10px] font-bold bg-slate-900 border border-slate-700 text-sky-200 hover:border-sky-400"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* MODE 4 CONTROLS: Experimental Ammeter Verification Lab */}
          {params.mode === 'ammeter_lab' && (
            <div className="space-y-2.5">
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Ammeter A₂ Wiring (Skill 3.A)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateParam('ammeterPlacement', 'series_valid')}
                    className={`py-1.5 rounded-lg text-[11px] font-bold border ${
                      params.ammeterPlacement === 'series_valid'
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    Series (Valid)
                  </button>
                  <button
                    type="button"
                    onClick={() => updateParam('ammeterPlacement', 'parallel_short')}
                    className={`py-1.5 rounded-lg text-[11px] font-bold border ${
                      params.ammeterPlacement === 'parallel_short'
                        ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    Parallel (Fault)
                  </button>
                </div>
              </div>

              {result.ammeterLab.isShortFault && (
                <div className="rounded-lg bg-rose-950/60 border border-rose-500/50 p-2 text-[10px] text-rose-100 flex items-start gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>Parallel ammeter shorts R₂! Switch back to Series (Valid) to record clean trials.</span>
                </div>
              )}

              <div className="flex items-center justify-between rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-2">
                <span className="text-[11px] font-semibold text-slate-200">Branch 2 Switch S₂</span>
                <button
                  type="button"
                  onClick={() => updateParam('switch2Closed', !params.switch2Closed)}
                  className={`px-2.5 py-1 rounded text-[11px] font-bold border ${
                    params.switch2Closed
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                      : 'bg-rose-500/20 border-rose-400 text-rose-100'
                  }`}
                >
                  {params.switch2Closed ? 'Closed (On)' : 'Open (I₂=0)'}
                </button>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Rheostat R₂ (Vary!)</span>
                  <span className="font-mono text-emerald-300 font-bold tabular-nums">{params.r2Ohm.toFixed(1)} Ω</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={24}
                  step={0.5}
                  value={params.r2Ohm}
                  onChange={(e) => updateParam('r2Ohm', parseFloat(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Source EMF ε</span>
                  <span className="font-mono text-amber-300 font-bold tabular-nums">{params.emf1V.toFixed(1)} V</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={24}
                  step={1}
                  value={params.emf1V}
                  onChange={(e) => updateParam('emf1V', parseFloat(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </label>

              <button
                type="button"
                disabled={result.ammeterLab.isShortFault}
                onClick={handleRecordTrial}
                className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] font-bold bg-emerald-500/25 border border-emerald-400/60 text-emerald-100 hover:bg-emerald-500/35 disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Record Trial to 1.B Graph ({trials.length})</span>
              </button>
            </div>
          )}

          {/* Visual Layer Toggles */}
          <div className="pt-2 border-t border-slate-800 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => updateParam('showFluxConduits', !params.showFluxConduits)}
              className={`py-1.5 rounded-lg text-[11px] font-bold border ${
                params.showFluxConduits
                  ? 'bg-sky-500/20 border-sky-400/60 text-sky-100'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              Flux Conduits
            </button>
            <button
              type="button"
              onClick={() => updateParam('showChargePackets', !params.showChargePackets)}
              className={`py-1.5 rounded-lg text-[11px] font-bold border ${
                params.showChargePackets
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              Charge Flow
            </button>
          </div>
        </div>
      </aside>

      {/* Right AP Physics C Skills Analysis Panel */}
      <Junction117AnalysisPanel
        params={params}
        result={result}
        activeTab={activeSkillTab}
        onTabChange={setActiveSkillTab}
        onApplyPreset={applyPreset}
        trials={trials}
        onRecordTrial={handleRecordTrial}
        onLoadSweepTrials={handleLoadSweepTrials}
        onClearTrials={handleClearTrials}
      />

      {/* Bottom Live Physics Insight Strip */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[700px] w-[calc(100vw-690px)] min-w-[320px] pointer-events-auto">
        <div className="rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 px-4 py-2 text-[11px] text-slate-200 text-center shadow-xl">
          {result.insightBanner}
        </div>
      </div>

      {/* AP Physics C CED Topic 11.7 Requirements Modal */}
      {showCedModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="AP Physics C Topic 11.7 Course Requirements"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-[var(--surface-elevated)] border border-sky-500/35 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-sky-500/20">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                  AP Physics C: Electricity & Magnetism · Unit 11
                </div>
                <h2 className="text-base font-extrabold text-white">
                  Topic 11.7 — Kirchhoff’s Junction Rule (CED Alignment)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                aria-label="Close CED Modal"
                className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs text-slate-200 max-h-[75vh] overflow-y-auto">
              <div className="rounded-xl bg-slate-950/90 border border-sky-500/25 p-3.5 space-y-2">
                <div className="font-bold text-sky-300">Learning Objective 11.7.A</div>
                <p>Describe a circuit or elements of a circuit by applying Kirchhoff’s junction rule.</p>
              </div>
              <div className="space-y-2.5">
                <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 space-y-1">
                  <div className="font-mono font-bold text-amber-300">11.7.A.1</div>
                  <p>Kirchhoff’s junction rule is a consequence of the conservation of electric charge.</p>
                </div>
                <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 space-y-1">
                  <div className="font-mono font-bold text-amber-300">11.7.A.2</div>
                  <p>
                    Kirchhoff’s junction rule states that the total amount of charge entering a junction per
                    unit time must equal the total amount of charge exiting that junction per unit time:{' '}
                    <span className="font-mono text-sky-300 font-bold">Σ I_in = Σ I_out</span>.
                  </p>
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/80 border border-sky-500/20 p-3.5 space-y-1.5">
                <div className="font-bold text-sky-300">Suggested AP Physics C Skills (Topic 11.7)</div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div><strong className="text-sky-200">1.B:</strong> Create quantitative graphs with scales, units, and plotted data.</div>
                  <div><strong className="text-sky-200">2.B:</strong> Calculate unknown branch current with units from knowns.</div>
                  <div><strong className="text-sky-200">3.A:</strong> Create experimental procedures with series ammeters.</div>
                  <div><strong className="text-sky-200">3.B:</strong> Apply conservation of charge to evaluate claims.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
