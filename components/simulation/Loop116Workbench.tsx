'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  BatteryCharging,
  BookOpen,
  GitBranch,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import {
  computeKirchhoffLoop116State,
  DEFAULT_KIRCHHOFF_LOOP_116_PARAMS,
  type EmfArrangement,
  type KirchhoffLoop116Mode,
  type KirchhoffLoop116Params,
  type MultiLoopChoice,
  type TraversalDirection,
} from '@/lib/physics/kirchhoff-loop-11-6';
import { MathFormula } from '@/components/ui/MathFormula';
import { Loop116Viewport } from './loop116/Loop116Viewport';
import { Loop116AnalysisPanel } from './loop116/Loop116AnalysisPanel';

export interface Loop116WorkbenchProps {
  viewMode: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
}

const MODE_BUTTONS: Array<{
  id: KirchhoffLoop116Mode;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'single_loop_elevation', label: 'Single Loop', icon: <Activity className="w-3.5 h-3.5" /> },
  { id: 'opposing_emfs', label: 'Opposing EMFs', icon: <BatteryCharging className="w-3.5 h-3.5" /> },
  { id: 'multi_loop_selector', label: 'Two-Loop', icon: <GitBranch className="w-3.5 h-3.5" /> },
  { id: 'energy_conservation', label: 'Energy ΔU', icon: <Sparkles className="w-3.5 h-3.5" /> },
];

export default function Loop116Workbench({ viewMode }: Loop116WorkbenchProps) {
  const [params, setParams] = useState<KirchhoffLoop116Params>(DEFAULT_KIRCHHOFF_LOOP_116_PARAMS);

  useSceneSnapshotBridge(
    'loop116',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [resetNonce, setResetNonce] = useState(0);
  const [showCedModal, setShowCedModal] = useState(false);

  const result = useMemo(() => computeKirchhoffLoop116State(params), [params]);

  const updateParam = <K extends keyof KirchhoffLoop116Params>(
    key: K,
    value: KirchhoffLoop116Params[K],
  ) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const applyPreset = (patch: Partial<KirchhoffLoop116Params>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const handleReset = () => {
    setParams(DEFAULT_KIRCHHOFF_LOOP_116_PARAMS);
    setResetNonce((n) => n + 1);
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[var(--surface-canvas)] text-slate-100">
      {/* 3D / 2D Interactive Potential Elevation Viewport */}
      <Loop116Viewport
        params={params}
        result={result}
        viewMode={viewMode}
        resetNonce={resetNonce}
      />

      {/* Top Center Topic & Formula Banner */}
      <header className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/30 shadow-xl">
        <div className="flex items-center gap-2">
          <Zap className="w-3.5 h-3.5 text-sky-400" />
          <span className="text-xs font-extrabold tracking-wide text-sky-200 whitespace-nowrap">
            Topic 11.6 • Kirchhoff&apos;s Loop Rule
          </span>
        </div>

        <div className="h-4 w-px bg-sky-500/25" />

        <div className="text-xs text-amber-200 whitespace-nowrap">
          <MathFormula formulaKey="sim-loop116-header" />
        </div>

        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/45 text-[11px] font-bold text-sky-100 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>CED 11.6</span>
        </button>
      </header>

      {/* Left Controls & Telemetry Dock */}
      <aside
        aria-label="Topic 11.6 Loop Rule Controls"
        className="fixed top-[68px] left-4 bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden"
      >
        <div className="px-3.5 py-2.5 border-b border-sky-500/20 bg-[var(--surface-elevated)] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
              Loop Rule Lab
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => updateParam('isPlaying', !params.isPlaying)}
              title={params.isPlaying ? 'Pause animation' : 'Play animation'}
              aria-label={params.isPlaying ? 'Pause animation' : 'Play animation'}
              className="p-1.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-300 transition-colors"
            >
              {params.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Reset apparatus and camera"
              aria-label="Reset apparatus and camera"
              className="p-1.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 custom-scrollbar">
          {/* 2x2 Apparatus Switcher */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Loop Apparatus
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
              <div className="text-[10px] text-slate-400">{result.activePrimaryLabel}</div>
              <div className="text-sm font-extrabold font-mono text-emerald-300 tabular-nums truncate">
                {result.activePrimaryValue}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/85 border border-sky-500/20 p-2">
              <div className="text-[10px] text-slate-400">{result.activeSecondaryLabel}</div>
              <div className="text-sm font-extrabold font-mono text-amber-300 tabular-nums truncate">
                {result.activeSecondaryValue}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/85 border border-sky-500/20 p-2">
              <div className="text-[10px] text-slate-400">{result.activeThirdLabel}</div>
              <div className="text-xs font-bold font-mono text-sky-300 tabular-nums truncate mt-0.5">
                {result.activeThirdValue}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/85 border border-sky-500/20 p-2">
              <div className="text-[10px] text-slate-400">State</div>
              <div className="text-[11px] font-bold text-slate-100 truncate mt-0.5">
                {result.activeStatusLabel}
              </div>
            </div>
          </div>

          {/* Universal Loop Walk Probe Slider */}
          <div className="rounded-lg bg-slate-950/80 border border-amber-400/25 p-2.5 space-y-1">
            <label className="block space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-amber-200 font-semibold">Loop Walk Probe s</span>
                <span className="font-mono text-amber-300 font-bold tabular-nums">
                  {(params.probePosition * 100).toFixed(0)}% · {result.activeWalk.probeV.toFixed(2)} V
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={params.probePosition}
                onChange={(e) => updateParam('probePosition', parseFloat(e.target.value))}
                className="w-full accent-amber-400"
              />
            </label>
          </div>

          {/* MODE 1 CONTROLS: Single Loop Potential Elevation */}
          {params.mode === 'single_loop_elevation' && (
            <div className="space-y-2.5">
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Battery EMF ε</span>
                  <span className="font-mono text-amber-300 font-bold tabular-nums">{params.emf1V.toFixed(1)} V</span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={24}
                  step={1}
                  value={params.emf1V}
                  onChange={(e) => updateParam('emf1V', parseFloat(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Internal Resistance r</span>
                  <span className="font-mono text-orange-300 font-bold tabular-nums">{params.internalR1Ohm.toFixed(1)} Ω</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4}
                  step={0.5}
                  value={params.internalR1Ohm}
                  onChange={(e) => updateParam('internalR1Ohm', parseFloat(e.target.value))}
                  className="w-full accent-orange-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Resistor R₁</span>
                  <span className="font-mono text-rose-300 font-bold tabular-nums">{params.r1Ohm.toFixed(1)} Ω</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={12}
                  step={0.5}
                  value={params.r1Ohm}
                  onChange={(e) => updateParam('r1Ohm', parseFloat(e.target.value))}
                  className="w-full accent-rose-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Resistor R₂</span>
                  <span className="font-mono text-violet-300 font-bold tabular-nums">{params.r2Ohm.toFixed(1)} Ω</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={12}
                  step={0.5}
                  value={params.r2Ohm}
                  onChange={(e) => updateParam('r2Ohm', parseFloat(e.target.value))}
                  className="w-full accent-violet-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Resistor R₃</span>
                  <span className="font-mono text-emerald-300 font-bold tabular-nums">{params.r3Ohm.toFixed(1)} Ω</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={12}
                  step={0.5}
                  value={params.r3Ohm}
                  onChange={(e) => updateParam('r3Ohm', parseFloat(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </label>
            </div>
          )}

          {/* MODE 2 CONTROLS: Opposing / Aiding EMFs + CW / CCW Walk */}
          {params.mode === 'opposing_emfs' && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Battery Polarity &amp; Walk Direction
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['opposing', 'aiding'] as EmfArrangement[]).map((arr) => (
                    <button
                      key={arr}
                      type="button"
                      onClick={() => updateParam('emfArrangement', arr)}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors ${
                        params.emfArrangement === arr
                          ? 'bg-sky-500/25 border-sky-400/70 text-sky-100'
                          : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {arr === 'opposing' ? 'Opposing (ε₁−ε₂)' : 'Aiding (ε₁+ε₂)'}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['cw', 'ccw'] as TraversalDirection[]).map((dir) => (
                    <button
                      key={dir}
                      type="button"
                      onClick={() => updateParam('traversalDir', dir)}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors ${
                        params.traversalDir === dir
                          ? 'bg-amber-500/25 border-amber-400/70 text-amber-100'
                          : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {dir === 'cw' ? 'Walk CW ↻' : 'Walk CCW ↺'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Left Battery ε₁</span>
                    <span className="font-mono text-amber-300 font-bold tabular-nums">{params.emf1V.toFixed(1)} V</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={20}
                    step={1}
                    value={params.emf1V}
                    onChange={(e) => updateParam('emf1V', parseFloat(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Right Battery ε₂</span>
                    <span className="font-mono text-sky-300 font-bold tabular-nums">{params.emf2V.toFixed(1)} V</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={20}
                    step={1}
                    value={params.emf2V}
                    onChange={(e) => updateParam('emf2V', parseFloat(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Internal r₁ / r₂</span>
                    <span className="font-mono text-orange-300 font-bold tabular-nums">
                      {params.internalR1Ohm.toFixed(1)} / {params.internalR2Ohm.toFixed(1)} Ω
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={3}
                    step={0.5}
                    value={params.internalR2Ohm}
                    onChange={(e) => updateParam('internalR2Ohm', parseFloat(e.target.value))}
                    className="w-full accent-orange-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* MODE 3 CONTROLS: Multi-Loop Selector */}
          {params.mode === 'multi_loop_selector' && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Select Closed Loop to Trace
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'left', label: 'Loop 1' },
                      { id: 'right', label: 'Loop 2' },
                      { id: 'outer', label: 'Outer' },
                    ] as Array<{ id: MultiLoopChoice; label: string }>
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => updateParam('activeLoop', item.id)}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors ${
                        params.activeLoop === item.id
                          ? 'bg-amber-500/25 border-amber-400/70 text-amber-100'
                          : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Left EMF ε₁</span>
                    <span className="font-mono text-amber-300 font-bold tabular-nums">{params.emf1V.toFixed(1)} V</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={20}
                    step={1}
                    value={params.emf1V}
                    onChange={(e) => updateParam('emf1V', parseFloat(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Right EMF ε₂</span>
                    <span className="font-mono text-sky-300 font-bold tabular-nums">{params.emf2V.toFixed(1)} V</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={20}
                    step={1}
                    value={params.emf2V}
                    onChange={(e) => updateParam('emf2V', parseFloat(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Shared Center R₂</span>
                    <span className="font-mono text-violet-300 font-bold tabular-nums">{params.r2Ohm.toFixed(1)} Ω</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={12}
                    step={0.5}
                    value={params.r2Ohm}
                    onChange={(e) => updateParam('r2Ohm', parseFloat(e.target.value))}
                    className="w-full accent-violet-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* MODE 4 CONTROLS: Energy Conservation ΔU_E = qΔV & Ground Shift */}
          {params.mode === 'energy_conservation' && (
            <div className="space-y-2.5">
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Test Charge q</span>
                  <span className="font-mono text-amber-300 font-bold tabular-nums">{params.testChargeC.toFixed(1)} C</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={6.0}
                  step={0.5}
                  value={params.testChargeC}
                  onChange={(e) => updateParam('testChargeC', parseFloat(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Ground Reference V₀</span>
                  <span className="font-mono text-sky-300 font-bold tabular-nums">{params.groundRefV.toFixed(1)} V</span>
                </div>
                <input
                  type="range"
                  min={-6}
                  max={6}
                  step={1}
                  value={params.groundRefV}
                  onChange={(e) => updateParam('groundRefV', parseFloat(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Battery EMF ε</span>
                  <span className="font-mono text-emerald-300 font-bold tabular-nums">{params.emf1V.toFixed(1)} V</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={20}
                  step={1}
                  value={params.emf1V}
                  onChange={(e) => updateParam('emf1V', parseFloat(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Top Resistor R₁</span>
                  <span className="font-mono text-rose-300 font-bold tabular-nums">{params.r1Ohm.toFixed(1)} Ω</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={params.r1Ohm}
                  onChange={(e) => updateParam('r1Ohm', parseFloat(e.target.value))}
                  className="w-full accent-rose-400"
                />
              </label>
            </div>
          )}

          {/* Visual Overlay Toggles */}
          <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800/90">
            <button
              type="button"
              onClick={() => updateParam('showPotentialRibbon', !params.showPotentialRibbon)}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors ${
                params.showPotentialRibbon
                  ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                  : 'bg-slate-900/75 border-slate-800 text-slate-400'
              }`}
            >
              V(s) Ribbon
            </button>
            <button
              type="button"
              onClick={() => updateParam('showChargeFlow', !params.showChargeFlow)}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors ${
                params.showChargeFlow
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                  : 'bg-slate-900/75 border-slate-800 text-slate-400'
              }`}
            >
              Charge Flow
            </button>
          </div>
        </div>
      </aside>

      {/* Right AP Physics C Topic 11.6 Suggested Skills Panel */}
      <Loop116AnalysisPanel params={params} result={result} onApplyPreset={applyPreset} />

      {/* Bottom Contextual Insight Strip */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[700px] px-4 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 text-center shadow-lg">
        <p className="text-[11px] text-slate-200 leading-snug">{result.insightText}</p>
      </div>

      {/* AP Physics C: E&M CED Topic 11.6 Reference Modal */}
      {showCedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ced-11-6-title"
        >
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[var(--surface-elevated)] border border-sky-400/40 shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-sky-500/20 pb-3">
              <div>
                <div className="text-[11px] font-mono font-bold text-sky-400 uppercase tracking-wider">
                  AP Physics C: Electricity &amp; Magnetism · Unit 11
                </div>
                <h2 id="ced-11-6-title" className="text-lg font-extrabold text-white mt-0.5">
                  Topic 11.6: Kirchhoff&apos;s Loop Rule
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                aria-label="Close CED 11.6 Modal"
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-200 leading-relaxed">
              <div className="rounded-xl bg-slate-950/80 border border-sky-500/25 p-3.5 space-y-1">
                <div className="font-mono text-[11px] font-bold text-amber-300">LEARNING OBJECTIVE 11.6.A</div>
                <p>Describe a circuit or elements of a circuit by applying Kirchhoff&apos;s loop rule.</p>
              </div>

              <div className="rounded-xl bg-slate-950/80 border border-sky-500/25 p-3.5 space-y-2.5">
                <div className="font-mono text-[11px] font-bold text-sky-300">ESSENTIAL KNOWLEDGE</div>
                <div>
                  <span className="font-mono font-bold text-amber-200">11.6.A.1 — </span>
                  Energy changes in simple electrical circuits may be represented in terms of charges moving through
                  electric potential differences within circuit elements:{' '}
                  <span className="font-mono text-sky-200 font-bold">ΔU_E = qΔV</span>.
                </div>
                <div>
                  <span className="font-mono font-bold text-amber-200">11.6.A.2 — </span>
                  Kirchhoff&apos;s loop rule is a consequence of the conservation of energy.
                </div>
                <div className="pl-3 space-y-1.5 text-slate-300">
                  <div>
                    <span className="font-mono font-bold text-sky-300">11.6.A.2.i — </span>
                    Kirchhoff&apos;s loop rule states that the sum of potential differences across all circuit elements
                    in a single closed loop must equal zero:{' '}
                    <span className="font-mono text-emerald-300 font-bold">ΣΔV = 0</span>.
                  </div>
                  <div>
                    <span className="font-mono font-bold text-sky-300">11.6.A.2.ii — </span>
                    The values of electric potential at points in a circuit can be represented by a graph of electric
                    potential as a function of position within a loop.
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-slate-950/80 border border-sky-500/25 p-3.5 space-y-1.5">
                <div className="font-mono text-[11px] font-bold text-emerald-300">SUGGESTED SKILLS</div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div><strong className="font-mono text-sky-300">1.C</strong> Qualitative graphs of models &amp; V(s)</div>
                  <div><strong className="font-mono text-sky-300">2.A</strong> Derive symbolic loop-rule expressions</div>
                  <div><strong className="font-mono text-sky-300">2.C</strong> Compare quantities across loops/scenarios</div>
                  <div><strong className="font-mono text-sky-300">3.B</strong> Apply law/model to make a claim</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
