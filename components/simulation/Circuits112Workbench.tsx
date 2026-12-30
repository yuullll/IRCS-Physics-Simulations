'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Cpu,
  GitBranch,
  Layers,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  X,
  Zap,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  CED_CIRCUIT_SYMBOLS,
  DEFAULT_CIRCUITS112_PARAMS,
  computeCircuits112State,
  type ArrangementId,
  type CedSymbolId,
  type Circuits112Mode,
  type Circuits112Params,
  type HighlightedLoopId,
  type LoopStateId,
  type MeterWiringId,
} from '@/lib/physics/simple-circuits-11-2';
import { Circuits112Viewport } from './circuits112/Circuits112Viewport';
import {
  CedSymbolGlyphSvg,
  Circuits112AnalysisPanel,
} from './circuits112/Circuits112AnalysisPanel';

export interface Circuits112WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

const LOOP_STATE_OPTIONS: Array<{ id: LoopStateId; label: string; tag: string }> = [
  { id: 'closed', label: 'Closed Loop', tag: 'I > 0' },
  { id: 'open_switch', label: 'Open Switch', tag: 'I = 0' },
  { id: 'short_b2', label: 'Short B₂', tag: 'ΔV₂=0' },
  { id: 'short_battery', label: 'Direct Short', tag: 'Surge' },
];

const LOOP_HIGHLIGHT_OPTIONS: Array<{ id: HighlightedLoopId; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'loop1', label: 'Loop 1' },
  { id: 'loop2', label: 'Loop 2' },
  { id: 'outer', label: 'Outer' },
];

const ARRANGEMENT_OPTIONS: Array<{ id: ArrangementId; label: string; sub: string }> = [
  { id: 'series', label: 'Series', sub: '1 Path' },
  { id: 'parallel', label: 'Parallel', sub: '2 Loops' },
  { id: 'series_parallel', label: 'Combo', sub: 'B₁+B₂∥B₃' },
  { id: 'meter_lab', label: 'Meter Lab', sub: 'A & V' },
];

const METER_WIRING_OPTIONS: Array<{ id: MeterWiringId; label: string }> = [
  { id: 'correct', label: 'Correct (A Series, V Parallel)' },
  { id: 'ammeter_parallel', label: 'Fault: Ammeter in Parallel' },
  { id: 'voltmeter_series', label: 'Fault: Voltmeter in Series' },
];

const CED_SYMBOL_LIST: CedSymbolId[] = [
  'battery',
  'bulb',
  'switch',
  'capacitor',
  'resistor',
  'ammeter',
  'voltmeter',
  'inductor',
];

export function Circuits112Workbench({
  externalViewMode = '3d',
}: Circuits112WorkbenchProps) {
  const [params, setParams] = useState<Circuits112Params>(DEFAULT_CIRCUITS112_PARAMS);

  useSceneSnapshotBridge(
    'circuits112',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetNonce, setResetNonce] = useState<number>(0);

  const result = useMemo(() => computeCircuits112State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof Circuits112Params>(key: K, value: Circuits112Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<Circuits112Params>) => {
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const handleReset = useCallback(() => {
    setParams(DEFAULT_CIRCUITS112_PARAMS);
    setResetNonce((n) => n + 1);
  }, []);

  const modeButtons: Array<{
    id: Circuits112Mode;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'loop_states', label: 'Loop States', icon: <Zap className="w-3.5 h-3.5" /> },
    { id: 'multi_loop_shared', label: 'Multi-Loop', icon: <GitBranch className="w-3.5 h-3.5" /> },
    { id: 'arrangement_compare', label: 'Arrangements', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'schematic_symbols', label: 'CED Symbols', icon: <Cpu className="w-3.5 h-3.5" /> },
  ];

  const bottomInsight = useMemo(() => {
    if (params.mode === 'loop_states') {
      const ls = result.loopStates;
      if (params.loopState === 'open_switch') {
        return `EK 11.2.A.2.ii: Switch S₁ is open — no closed electrical loop exists, so I = 0 A everywhere and full emf ℰ = ${params.emfV.toFixed(1)} V appears across the open switch gap.`;
      }
      if (params.loopState === 'short_b2') {
        return `EK 11.2.A.2.iii: Bypass wire shorts Bulb B₂ so charge flows around it with ΔV₂ = 0.00 V; B₂ goes dark while main current jumps to ${ls.batteryCurrentA.toFixed(2)} A and B₁ flares to ${ls.pBulb1W.toFixed(1)} W.`;
      }
      if (params.loopState === 'short_battery') {
        return `EK 11.2.A.2.iii: Direct short across battery terminals drops external ΔV to 0.00 V and causes a dangerous ${ls.batteryCurrentA.toFixed(1)} A surge limited only by internal resistance r = 0.5 Ω.`;
      }
      return `EK 11.2.A.2.i: Closed electrical loop conducts steady conventional current I = ${ls.batteryCurrentA.toFixed(2)} A (+ → −) through both bulbs (ΔV₁ = ${ls.vBulb1V.toFixed(1)} V, ΔV₂ = ${ls.vBulb2V.toFixed(1)} V).`;
    }
    if (params.mode === 'multi_loop_shared') {
      const ml = result.multiLoop;
      return params.switchS2Closed
        ? `EK 11.2.A.3: Shared Bulb R_c belongs simultaneously to Loop 1 and Loop 2! Main current ${ml.iMainA.toFixed(2)} A splits at the junction into I_c = ${ml.iSharedCenterA.toFixed(2)} A and I₂ = ${ml.iRightBranchA.toFixed(2)} A.`
        : `EK 11.2.A.3: Opening S₂ breaks Loop 2 & Outer Loop, leaving only Loop 1 active — I_main drops to ${ml.iMainA.toFixed(2)} A while shared R_c gets brighter with full ${ml.iSharedCenterA.toFixed(2)} A!`;
    }
    if (params.mode === 'arrangement_compare') {
      const arr = result.arrangement;
      if (arr.faultWarning) return `EK 11.2.A.4.i: ${arr.faultWarning}`;
      if (params.arrangement === 'parallel') {
        return `EK 11.2.A.4.i: Parallel wiring gives every bulb full ℰ = ${params.arrEmfV.toFixed(0)} V — drawing ${arr.batteryCurrentA.toFixed(2)} A total (4× series current) and glowing 4× brighter per bulb!`;
      }
      if (params.arrangement === 'series') {
        return `EK 11.2.A.4.i: Series wiring shares ℰ equally (${arr.vB1V.toFixed(1)} V each) along a single loop (I = ${arr.batteryCurrentA.toFixed(2)} A); try unscrewing B₂ to break the path!`;
      }
      return `EK 11.2.A.4.i: ${arr.arrangementLabel} — Battery current I = ${arr.batteryCurrentA.toFixed(2)} A, Voltmeter = ${arr.voltmeterReadingV.toFixed(1)} V.`;
    }
    return `EK 11.2.A.4.ii: ${result.symbolLab.testStateNote}`;
  }, [params, result]);

  const currentSymbolMeta = CED_CIRCUIT_SYMBOLS[params.selectedSymbol];

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[var(--surface-canvas)] text-slate-100 select-none">
      {/* 3D / 2D Interactive Circuit Lab Viewport */}
      <Circuits112Viewport
        params={params}
        result={result}
        viewMode={externalViewMode}
        resetNonce={resetNonce}
      />

      {/* Top-Center Header Pill */}
      <header className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-xl">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-sky-400" />
          <span className="text-xs font-extrabold tracking-wide text-sky-200 whitespace-nowrap">
            Topic 11.2 • Simple Circuits
          </span>
        </div>

        <div className="h-4 w-px bg-sky-500/25" />

        <div className="text-xs text-amber-200 whitespace-nowrap">
          <MathFormula formulaKey="sim-circuits112-header" />
        </div>

        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/45 text-[11px] font-bold text-sky-100 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>CED 11.2</span>
        </button>
      </header>

      {/* Left Controls & Telemetry Dock */}
      <aside
        aria-label="Topic 11.2 Circuit Controls"
        className="fixed top-[68px] left-4 bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden"
      >
        <div className="px-3.5 py-2.5 border-b border-sky-500/20 bg-[var(--surface-elevated)] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
              Circuit Workbench
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => updateParam('isPlaying', !params.isPlaying)}
              title={params.isPlaying ? 'Pause current animation' : 'Play current animation'}
              className="p-1.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-300 transition-colors"
            >
              {params.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Reset apparatus & camera"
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
              Lab Apparatus
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {modeButtons.map((btn) => {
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

          {/* 2x2 Live Telemetry Readout */}
          <div className="grid grid-cols-2 gap-1.5">
            <div className="rounded-lg bg-slate-950/85 border border-sky-500/20 p-2">
              <div className="text-[10px] uppercase tracking-wide text-slate-400">
                Current <span className="normal-case">I</span>
              </div>
              <div className="text-sm font-extrabold font-mono text-amber-300">
                {result.activeCurrentA.toFixed(2)} A
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/85 border border-sky-500/20 p-2">
              <div className="text-[10px] uppercase tracking-wide text-slate-400">
                Potential <span className="normal-case">ΔV</span>
              </div>
              <div className="text-sm font-extrabold font-mono text-sky-300">
                {result.activeVoltageV.toFixed(2)} V
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/85 border border-sky-500/20 p-2">
              <div className="text-[10px] uppercase tracking-wide text-slate-400">
                <span className="normal-case">{result.activeThirdLabel}</span>
              </div>
              <div className="text-xs font-bold font-mono text-emerald-300 truncate">
                {result.activeThirdValue}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/85 border border-sky-500/20 p-2">
              <div className="text-[10px] uppercase tracking-wide text-slate-400">Circuit State</div>
              <div className="text-[11px] font-bold text-slate-100 truncate">
                {result.activeStateLabel}
              </div>
            </div>
          </div>

          {/* MODE 1 CONTROLS: Closed, Open & Short Circuits */}
          {params.mode === 'loop_states' && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Loop Continuity State
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {LOOP_STATE_OPTIONS.map((opt) => {
                    const active = params.loopState === opt.id;
                    const isDanger = opt.id === 'short_b2' || opt.id === 'short_battery';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateParam('loopState', opt.id)}
                        className={`px-2 py-1.5 rounded-lg border text-left transition-colors ${
                          active
                            ? isDanger
                              ? 'bg-rose-500/25 border-rose-400/70 text-rose-100'
                              : 'bg-sky-500/25 border-sky-400/70 text-sky-100'
                            : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="text-[11px] font-bold">{opt.label}</div>
                        <div className="text-[9.5px] font-mono opacity-80">{opt.tag}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {result.loopStates.isShortAlert && (
                <div className="flex items-start gap-2 rounded-lg bg-rose-950/60 border border-rose-500/40 p-2 text-[11px] text-rose-200 leading-snug">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>
                    Short circuit active: charges bypass load with <strong>ΔV = 0.00 V</strong>!
                  </span>
                </div>
              )}

              <div className="space-y-2.5 pt-1">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Battery emf ℰ</span>
                    <span className="font-mono text-sky-300 font-bold">{params.emfV.toFixed(1)} V</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={12}
                    step={0.5}
                    value={params.emfV}
                    onChange={(e) => updateParam('emfV', parseFloat(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Bulb B₁ Resistance</span>
                    <span className="font-mono text-amber-300 font-bold">{params.bulb1Ohm.toFixed(0)} Ω</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={12}
                    step={1}
                    value={params.bulb1Ohm}
                    onChange={(e) => updateParam('bulb1Ohm', parseFloat(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Bulb B₂ Resistance</span>
                    <span className="font-mono text-amber-300 font-bold">{params.bulb2Ohm.toFixed(0)} Ω</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={12}
                    step={1}
                    value={params.bulb2Ohm}
                    onChange={(e) => updateParam('bulb2Ohm', parseFloat(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* MODE 2 CONTROLS: Multi-Loop & Shared Elements */}
          {params.mode === 'multi_loop_shared' && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Highlight Electrical Loop
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {LOOP_HIGHLIGHT_OPTIONS.map((opt) => {
                    const active = params.highlightedLoop === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateParam('highlightedLoop', opt.id)}
                        className={`py-1.5 rounded-md text-[10.5px] font-bold border transition-colors ${
                          active
                            ? 'bg-amber-500/25 border-amber-400/70 text-amber-100'
                            : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => updateParam('switchS2Closed', !params.switchS2Closed)}
                className={`w-full py-2 px-3 rounded-lg border text-xs font-bold flex items-center justify-between transition-colors ${
                  params.switchS2Closed
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                    : 'bg-rose-500/20 border-rose-400/60 text-rose-100'
                }`}
              >
                <span>Right-Branch Switch S₂</span>
                <span className="font-mono">{params.switchS2Closed ? 'CLOSED' : 'OPEN'}</span>
              </button>

              <div className="space-y-2.5">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Battery emf ℰ</span>
                    <span className="font-mono text-sky-300 font-bold">{params.multiEmfV.toFixed(0)} V</span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={18}
                    step={1}
                    value={params.multiEmfV}
                    onChange={(e) => updateParam('multiEmfV', parseFloat(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Shared Bulb R_c</span>
                    <span className="font-mono text-amber-300 font-bold">{params.sharedRcOhm.toFixed(0)} Ω</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={12}
                    step={1}
                    value={params.sharedRcOhm}
                    onChange={(e) => updateParam('sharedRcOhm', parseFloat(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Right Bulb R₂</span>
                    <span className="font-mono text-amber-300 font-bold">{params.sharedR2Ohm.toFixed(0)} Ω</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={12}
                    step={1}
                    value={params.sharedR2Ohm}
                    onChange={(e) => updateParam('sharedR2Ohm', parseFloat(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* MODE 3 CONTROLS: Physical Arrangement & Meter Placement */}
          {params.mode === 'arrangement_compare' && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Physical Arrangement
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {ARRANGEMENT_OPTIONS.map((opt) => {
                    const active = params.arrangement === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateParam('arrangement', opt.id)}
                        className={`px-2 py-1.5 rounded-lg border text-left transition-colors ${
                          active
                            ? 'bg-sky-500/25 border-sky-400/70 text-sky-100'
                            : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="text-[11px] font-bold">{opt.label}</div>
                        <div className="text-[9.5px] font-mono opacity-75">{opt.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {params.arrangement !== 'meter_lab' ? (
                <button
                  type="button"
                  onClick={() => updateParam('unscrewBulb2', !params.unscrewBulb2)}
                  className={`w-full py-2 px-3 rounded-lg border text-xs font-bold flex items-center justify-between transition-colors ${
                    params.unscrewBulb2
                      ? 'bg-rose-500/20 border-rose-400/60 text-rose-100'
                      : 'bg-slate-900/85 border-slate-700 text-slate-200 hover:border-sky-500/50'
                  }`}
                >
                  <span>Bulb B₂ Socket</span>
                  <span className="font-mono">{params.unscrewBulb2 ? 'UNSCREWED' : 'INSTALLED'}</span>
                </button>
              ) : (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Ammeter &amp; Voltmeter Wiring
                  </div>
                  <div className="space-y-1">
                    {METER_WIRING_OPTIONS.map((opt) => {
                      const active = params.meterWiring === opt.id;
                      const isFault = opt.id !== 'correct';
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateParam('meterWiring', opt.id)}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                            active
                              ? isFault
                                ? 'bg-rose-500/25 border-rose-400/70 text-rose-100'
                                : 'bg-emerald-500/25 border-emerald-400/70 text-emerald-100'
                              : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Battery emf ℰ</span>
                    <span className="font-mono text-sky-300 font-bold">{params.arrEmfV.toFixed(0)} V</span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={12}
                    step={1}
                    value={params.arrEmfV}
                    onChange={(e) => updateParam('arrEmfV', parseFloat(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Identical Bulb R</span>
                    <span className="font-mono text-amber-300 font-bold">{params.arrBulbOhm.toFixed(0)} Ω</span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={12}
                    step={1}
                    value={params.arrBulbOhm}
                    onChange={(e) => updateParam('arrBulbOhm', parseFloat(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* MODE 4 CONTROLS: CED Schematic Symbols & Variable Elements */}
          {params.mode === 'schematic_symbols' && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Select Official CED Element
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {CED_SYMBOL_LIST.map((symId) => {
                    const active = params.selectedSymbol === symId;
                    return (
                      <button
                        key={symId}
                        type="button"
                        onClick={() => updateParam('selectedSymbol', symId)}
                        className={`px-2 py-1.5 rounded-md border text-[11px] font-bold transition-colors ${
                          active
                            ? 'bg-sky-500/25 border-sky-400/70 text-sky-100'
                            : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {CED_CIRCUIT_SYMBOLS[symId].name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {currentSymbolMeta.supportsVariable && (
                <div className="space-y-2 rounded-lg bg-slate-950/75 border border-amber-500/25 p-2.5">
                  <button
                    type="button"
                    onClick={() => updateParam('isVariableElement', !params.isVariableElement)}
                    className={`w-full py-1.5 px-2.5 rounded-md border text-[11px] font-bold flex items-center justify-between transition-colors ${
                      params.isVariableElement
                        ? 'bg-amber-500/25 border-amber-400/70 text-amber-100'
                        : 'bg-slate-900 border-slate-700 text-slate-300'
                    }`}
                  >
                    <span>Variable Diagonal Arrow ↗</span>
                    <span className="font-mono">{params.isVariableElement ? 'ON' : 'OFF'}</span>
                  </button>

                  {params.isVariableElement && (
                    <label className="block space-y-1 pt-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-300 font-semibold">
                          {currentSymbolMeta.variableName}
                        </span>
                        <span className="font-mono text-amber-300 font-bold">
                          {result.symbolLab.liveParameterDisplay}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={params.variableDialNorm}
                        onChange={(e) => updateParam('variableDialNorm', parseFloat(e.target.value))}
                        className="w-full accent-amber-400"
                      />
                    </label>
                  )}
                </div>
              )}

              {params.selectedSymbol === 'switch' && (
                <button
                  type="button"
                  onClick={() => updateParam('symbolSwitchClosed', !params.symbolSwitchClosed)}
                  className={`w-full py-2 px-3 rounded-lg border text-xs font-bold flex items-center justify-between ${
                    params.symbolSwitchClosed
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                      : 'bg-rose-500/20 border-rose-400/60 text-rose-100'
                  }`}
                >
                  <span>Toggle Test Switch</span>
                  <span className="font-mono">{params.symbolSwitchClosed ? 'CLOSED' : 'OPEN'}</span>
                </button>
              )}

              <div className="rounded-lg bg-slate-950/75 border border-sky-500/20 p-2.5 text-[11px] space-y-1">
                <div className="font-bold text-sky-300">{currentSymbolMeta.role}</div>
                <p className="text-slate-300 leading-snug">{currentSymbolMeta.physicalBehavior}</p>
              </div>
            </div>
          )}

          {/* Visual Overlays Toggle Strip */}
          <div className="pt-2 border-t border-sky-500/15 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => updateParam('showConventionalFlow', !params.showConventionalFlow)}
              className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold transition-colors ${
                params.showConventionalFlow
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              Flow + → −
            </button>
            <button
              type="button"
              onClick={() => updateParam('showPotentialLabels', !params.showPotentialLabels)}
              className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold transition-colors ${
                params.showPotentialLabels
                  ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              Labels ΔV / Ω
            </button>
          </div>
        </div>
      </aside>

      {/* Right AP Skills Panel (1.A, 2.C, 3.B, 3.C) */}
      <Circuits112AnalysisPanel
        params={params}
        result={result}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Key Insight Strip */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[660px] w-[calc(100%-690px)] min-w-[340px] px-4 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-xl text-[11.5px] text-slate-200 leading-snug text-center">
        {bottomInsight}
      </div>

      {/* AP Physics C: E&M CED Topic 11.2 Course Framework Modal */}
      {showCedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="AP Physics C E&M Topic 11.2 Course Requirements"
        >
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-[var(--surface-elevated)] border border-sky-500/35 shadow-2xl overflow-hidden text-slate-100">
            <div className="px-5 py-3.5 border-b border-sky-500/25 bg-[var(--surface-elevated)] flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                  AP Physics C: Electricity &amp; Magnetism · Unit 11
                </div>
                <h2 className="text-base font-extrabold text-white">
                  Topic 11.2: Simple Circuits — Course Framework
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300"
                aria-label="Close CED 11.2 modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs leading-relaxed">
              <div className="rounded-xl bg-sky-950/40 border border-sky-500/30 p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-1">
                  Learning Objective 11.2.A
                </div>
                <p className="text-slate-100 font-semibold">
                  Describe the behavior of a circuit.
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Essential Knowledge (11.2.A.1 – 11.2.A.4.ii)
                </div>
                <ul className="space-y-1.5 text-slate-200 list-disc pl-4">
                  <li>
                    <strong>11.2.A.1:</strong> A circuit is composed of electrical loops, which can include wires, batteries, resistors, lightbulbs, capacitors, inductors, switches, ammeters, and voltmeters.
                  </li>
                  <li>
                    <strong>11.2.A.2:</strong> A closed electrical loop is a closed path through which charges may flow:
                    <ul className="list-circle pl-4 mt-1 space-y-0.5 text-slate-300">
                      <li><strong>11.2.A.2.i Closed circuit:</strong> charges would be able to flow.</li>
                      <li><strong>11.2.A.2.ii Open circuit:</strong> charges would not be able to flow.</li>
                      <li><strong>11.2.A.2.iii Short circuit:</strong> charges would be able to flow with no change in potential difference (ΔV = 0).</li>
                    </ul>
                  </li>
                  <li>
                    <strong>11.2.A.3:</strong> A single circuit element may be part of multiple electrical loops.
                  </li>
                  <li>
                    <strong>11.2.A.4 &amp; 11.2.A.4.i:</strong> Circuit schematics represent and analyze circuits; circuit properties depend on the physical arrangement of constituent elements.
                  </li>
                  <li>
                    <strong>11.2.A.4.ii:</strong> Circuit elements have common schematic symbols; variable elements are indicated by a diagonal strikethrough arrow across the standard symbol.
                  </li>
                </ul>
              </div>

              {/* Official CED 8-Symbol Quick Reference Grid */}
              <div className="rounded-xl bg-slate-950/80 border border-sky-500/20 p-3.5 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  Official CED Schematic Symbols (Page 68)
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {CED_SYMBOL_LIST.map((symId) => (
                    <div
                      key={symId}
                      className="flex flex-col items-center p-2 rounded-lg bg-slate-900/90 border border-slate-800"
                    >
                      <svg viewBox="0 0 56 32" className="w-14 h-8">
                        <CedSymbolGlyphSvg symbol={symId} cx={28} cy={16} />
                      </svg>
                      <span className="text-[10.5px] font-semibold text-slate-200 mt-1">
                        {CED_CIRCUIT_SYMBOLS[symId].name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-amber-950/35 border border-amber-500/35 p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-1">
                  Boundary Statement
                </div>
                <p className="text-amber-100">
                  Unless otherwise specified, all circuit schematic diagrams will be drawn using <strong>conventional current</strong>.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5">
                  <strong className="text-sky-300">1.A:</strong> Create diagrams, tables, charts, or schematics.
                </div>
                <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5">
                  <strong className="text-sky-300">2.C:</strong> Compare physical quantities across scenarios or locations.
                </div>
                <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5">
                  <strong className="text-sky-300">3.B:</strong> Apply a law, definition, or model to make a claim.
                </div>
                <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5">
                  <strong className="text-sky-300">3.C:</strong> Justify a claim using evidence or physical principles.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
