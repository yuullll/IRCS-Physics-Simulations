'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useState } from 'react';
import {
  BatteryCharging,
  BookOpen,
  Cpu,
  Gauge,
  GitBranch,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_COMPOUND115_PARAMS,
  computeCompound115State,
  formatOhm,
  type Compound115Mode,
  type Compound115Params,
  type CompoundTopologyId,
  type MeterWiringMode,
  type SeriesParallelKind,
} from '@/lib/physics/compound-dc-11-5';
import { Compound115Viewport } from './compound115/Compound115Viewport';
import { Compound115AnalysisPanel } from './compound115/Compound115AnalysisPanel';

export interface Compound115WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

const COMPOUND_TOPOLOGY_OPTIONS: Array<{ id: CompoundTopologyId; label: string; sub: string }> = [
  { id: 'series_then_parallel', label: 'R₁+(R₂∥R₃)+R₄', sub: 'Bridge Bank' },
  { id: 'parallel_of_series', label: '(R₁+R₂)∥(R₃+R₄)', sub: 'Twin Branches' },
  { id: 'nested_ladder', label: 'R₁+[R₂∥(R₃+R₄)]', sub: 'Nested Ladder' },
];

export function Compound115Workbench({
  externalViewMode = '3d',
}: Compound115WorkbenchProps) {
  const [params, setParams] = useState<Compound115Params>(DEFAULT_COMPOUND115_PARAMS);

  useSceneSnapshotBridge(
    'compound115',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetNonce, setResetNonce] = useState<number>(0);

  const result = useMemo(() => computeCompound115State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof Compound115Params>(key: K, value: Compound115Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<Compound115Params>) => {
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const handleReset = useCallback(() => {
    setParams(DEFAULT_COMPOUND115_PARAMS);
    setResetNonce((n) => n + 1);
  }, []);

  const handleRecordTerminal = useCallback(() => {
    setParams((prev) => {
      const bw = computeCompound115State(prev).batteryWire;
      const next = [
        ...prev.recordedTerminalPoints.filter(
          (pt) => Math.abs(pt.currentA - bw.currentA) > 0.08,
        ),
        {
          currentA: bw.currentA,
          terminalVoltageV: bw.terminalVoltageV,
          loadROhm: bw.loadROhm,
        },
      ].slice(-12);
      return { ...prev, recordedTerminalPoints: next };
    });
  }, []);

  const modeButtons: Array<{
    id: Compound115Mode;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'series_parallel', label: 'Series / Par', icon: <GitBranch className="w-3.5 h-3.5" /> },
    { id: 'compound_reduction', label: 'Reduce R_eq', icon: <Cpu className="w-3.5 h-3.5" /> },
    { id: 'nonideal_battery_wires', label: 'Real Bat / Wire', icon: <BatteryCharging className="w-3.5 h-3.5" /> },
    { id: 'meters_lab', label: 'A & V Meters', icon: <Gauge className="w-3.5 h-3.5" /> },
  ];

  const bottomInsight = useMemo(() => {
    if (params.mode === 'series_parallel') {
      const sp = result.seriesParallel;
      return sp.kind === 'series'
        ? `EK 11.5.A.1.i & 11.5.A.2.i: Series elements carry identical current I = ${sp.totalCurrentA.toFixed(2)} A. Adding a 3rd resistor raises R_eq,s by ${sp.deltaReqPctOnThird.toFixed(0)}% to ${formatOhm(sp.rEqOhm)}.`
        : `EK 11.5.A.1.ii & 11.5.A.2.iii: Parallel branches share ΔV = ${sp.emfV} V. Current ${sp.count === 3 ? '3-branch' : '2-branch'} R_eq,p = ${formatOhm(sp.rEqOhm)} is strictly less than the smallest resistor (${formatOhm(sp.minIndividualROhm)})!`;
    }
    if (params.mode === 'compound_reduction') {
      const c = result.compound;
      return `LO 11.5.A: Regardless of visual reduction step (Step ${c.step}/2), total battery current stays invariant at I_tot = ℰ/R_eq = ${c.totalCurrentA.toFixed(2)} A (R_eq = ${c.rEqOhm.toFixed(2)} Ω).`;
    }
    if (params.mode === 'nonideal_battery_wires') {
      const bw = result.batteryWire;
      if (!bw.switchClosed) {
        return `EK 11.5.B.1.iii: Open circuit (I = 0) means zero internal drop Ir = 0, so terminal potential difference equals the battery's emf ΔV_term = ℰ = ${bw.emfV.toFixed(1)} V.`;
      }
      return bw.wireNegligible
        ? `EK 11.5.B.3: Closed current I = ${bw.currentA.toFixed(2)} A lowers terminal voltage to ΔV_term = ℰ − Ir = ${bw.terminalVoltageV.toFixed(2)} V; wire drop (${bw.wireDropV.toFixed(2)} V) is negligible (<5%).`
        : `EK 11.5.B.1.ii Alert: Wire drop ΔV_wire = ${bw.wireDropV.toFixed(2)} V is ${bw.wireFractionPct.toFixed(1)}% of total opposition — wire resistance CANNOT be neglected here!`;
    }
    const ml = result.meters;
    if (ml.faultSeverity === 'short_circuit_hazard') {
      return `EK 11.5.C.1 Hazard: Wiring an ammeter in PARALLEL across R₂ creates a low-resistance short (ΔV₂ = ${ml.measuredV2V.toFixed(2)} V, I_A spikes to ${ml.measuredCurrentA.toFixed(1)} A)!`;
    }
    if (ml.faultSeverity === 'open_circuit_block') {
      return `EK 11.5.C.2 Fault: Wiring a high-R voltmeter in SERIES blocks loop current (I = ${ml.measuredCurrentA.toFixed(3)} A) while reading nearly full supply ℰ = ${ml.measuredV2V.toFixed(1)} V!`;
    }
    return ml.metersIdeal
      ? `EK 11.5.C Ideal Meters: R_A = 0 Ω (series) and R_V = ∞ (parallel) introduce 0.0% disturbance — true I = ${ml.trueCurrentA.toFixed(3)} A and ΔV₂ = ${ml.trueV2V.toFixed(2)} V.`
      : `EK 11.5.C.3 Loading: Real R_A = ${ml.effectiveAmmeterROhm} Ω & R_V = ${ml.effectiveVoltmeterROhm} Ω perturb circuit: I error ${ml.currentErrorPct.toFixed(1)}%, ΔV₂ error ${ml.voltageErrorPct.toFixed(1)}%.`;
  }, [params, result]);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[var(--surface-canvas)] text-slate-100 select-none">
      <Compound115Viewport
        params={params}
        result={result}
        viewMode={externalViewMode}
        resetNonce={resetNonce}
      />

      {/* Top-Center Header */}
      <header className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-xl">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-sky-400" />
          <span className="text-xs font-extrabold tracking-wide text-sky-200 whitespace-nowrap">
            Topic 11.5 • Compound DC Circuits
          </span>
        </div>

        <div className="h-4 w-px bg-sky-500/25" />

        <div className="text-xs text-amber-200 whitespace-nowrap">
          <MathFormula formulaKey="sim-compound115-header" />
        </div>

        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/45 text-[11px] font-bold text-sky-100 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>CED 11.5</span>
        </button>
      </header>

      {/* Left Controls Dock */}
      <aside
        aria-label="Topic 11.5 Compound Circuits Controls"
        className="fixed top-[68px] left-4 bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden"
      >
        <div className="px-3.5 py-2.5 border-b border-sky-500/20 bg-[var(--surface-elevated)] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
              Compound DC Lab
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => updateParam('isPlaying', !params.isPlaying)}
              title={params.isPlaying ? 'Pause animation' : 'Play animation'}
              className="p-1.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-300 transition-colors"
            >
              {params.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Reset lab & camera"
              className="p-1.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 4 Interactive Mode Tabs */}
        <div className="p-2.5 border-b border-sky-500/20 bg-[var(--surface-elevated)]">
          <div className="grid grid-cols-2 gap-1.5">
            {modeButtons.map((btn) => {
              const active = params.mode === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => updateParam('mode', btn.id)}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors ${
                    active
                      ? 'bg-sky-500/25 border-sky-400/70 text-sky-100 shadow-inner'
                      : 'bg-slate-900/75 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-600'
                  }`}
                >
                  {btn.icon}
                  <span>{btn.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Mode Parameters */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3 custom-scrollbar text-xs">
          {/* MODE 1: Series vs Parallel */}
          {params.mode === 'series_parallel' && (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'series', label: 'Series', sub: 'R_eq = ∑R_i' },
                    { id: 'parallel', label: 'Parallel', sub: '1/R_eq = ∑1/R_i' },
                  ] as Array<{ id: SeriesParallelKind; label: string; sub: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateParam('spKind', opt.id)}
                    className={`p-2 rounded-lg border text-left transition-colors ${
                      params.spKind === opt.id
                        ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                        : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="text-[11px] font-bold">{opt.label}</div>
                    <div className="text-[9.5px] font-mono text-amber-300/90">{opt.sub}</div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {([2, 3] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => updateParam('spCount', cnt)}
                    className={`py-1.5 rounded-lg border text-[11px] font-bold transition-colors ${
                      params.spCount === cnt
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    {cnt} Resistors
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Battery EMF ℰ</span>
                  <span className="font-mono text-sky-300 font-bold">{params.spEmfV} V</span>
                </div>
                <input type="range" min={4} max={24} step={1} value={params.spEmfV} onChange={(e) => updateParam('spEmfV', Number(e.target.value))} className="w-full accent-sky-400" />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Resistor R₁</span>
                  <span className="font-mono text-amber-300 font-bold">{params.spR1Ohm} Ω</span>
                </div>
                <input type="range" min={2} max={24} step={1} value={params.spR1Ohm} onChange={(e) => updateParam('spR1Ohm', Number(e.target.value))} className="w-full accent-amber-400" />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Resistor R₂</span>
                  <span className="font-mono text-sky-300 font-bold">{params.spR2Ohm} Ω</span>
                </div>
                <input type="range" min={2} max={24} step={1} value={params.spR2Ohm} onChange={(e) => updateParam('spR2Ohm', Number(e.target.value))} className="w-full accent-sky-400" />
              </div>

              {params.spCount === 3 && (
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300 font-semibold">Resistor R₃</span>
                    <span className="font-mono text-emerald-300 font-bold">{params.spR3Ohm} Ω</span>
                  </div>
                  <input type="range" min={2} max={24} step={1} value={params.spR3Ohm} onChange={(e) => updateParam('spR3Ohm', Number(e.target.value))} className="w-full accent-emerald-400" />
                </div>
              )}

              <div className="rounded-lg border border-sky-500/25 bg-slate-950/80 p-2.5 space-y-1 font-mono text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Equivalent R_eq:</span>
                  <span className="text-emerald-300 font-bold">{formatOhm(result.seriesParallel.rEqOhm)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Total Current I_tot:</span>
                  <span className="text-amber-300 font-bold">{result.seriesParallel.totalCurrentA.toFixed(2)} A</span>
                </div>
              </div>
            </>
          )}

          {/* MODE 2: Compound Network Reduction */}
          {params.mode === 'compound_reduction' && (
            <>
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">Network Topology</div>
                <div className="space-y-1">
                  {COMPOUND_TOPOLOGY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateParam('compoundTopology', opt.id)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-left transition-colors ${
                        params.compoundTopology === opt.id
                          ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                          : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span className="font-mono text-[10.5px] font-bold">{opt.label}</span>
                      <span className="text-[9.5px] text-amber-300">{opt.sub}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">3D Visual Reduction Step</div>
                <div className="grid grid-cols-3 gap-1">
                  {([0, 1, 2] as const).map((step) => (
                    <button
                      key={step}
                      type="button"
                      onClick={() => updateParam('reductionStep', step)}
                      className={`py-1.5 rounded-lg border text-[10.5px] font-bold transition-colors ${
                        params.reductionStep === step
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      {step === 0 ? '0: Full' : step === 1 ? '1: Cluster' : '2: R_eq'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Battery EMF ℰ</span>
                  <span className="font-mono text-sky-300 font-bold">{params.compEmfV} V</span>
                </div>
                <input type="range" min={4} max={24} step={1} value={params.compEmfV} onChange={(e) => updateParam('compEmfV', Number(e.target.value))} className="w-full accent-sky-400" />
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { key: 'cR1Ohm', label: 'R₁', val: params.cR1Ohm },
                    { key: 'cR2Ohm', label: 'R₂', val: params.cR2Ohm },
                    { key: 'cR3Ohm', label: 'R₃', val: params.cR3Ohm },
                    { key: 'cR4Ohm', label: 'R₄', val: params.cR4Ohm },
                  ] as const
                ).map((item) => (
                  <div key={item.key} className="space-y-0.5">
                    <div className="flex justify-between text-[10.5px]">
                      <span className="text-slate-300 font-semibold">{item.label}</span>
                      <span className="font-mono text-amber-300 font-bold">{item.val} Ω</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={24}
                      step={1}
                      value={item.val}
                      onChange={(e) => updateParam(item.key, Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </div>
                ))}
              </div>

              <div className="rounded-lg border border-sky-500/25 bg-slate-950/80 p-2.5 space-y-1 font-mono text-[10.5px]">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Equivalent R_eq:</span>
                  <span className="text-emerald-300 font-bold">{formatOhm(result.compound.rEqOhm)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Total Current I_tot:</span>
                  <span className="text-amber-300 font-bold">{result.compound.totalCurrentA.toFixed(2)} A</span>
                </div>
              </div>
            </>
          )}

          {/* MODE 3: Nonideal Battery & Resistive Wires */}
          {params.mode === 'nonideal_battery_wires' && (
            <>
              <button
                type="button"
                onClick={() => updateParam('switchClosed', !params.switchClosed)}
                className={`w-full py-2 rounded-lg font-bold text-[11px] border transition-colors ${
                  params.switchClosed
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-rose-500/20 border-rose-400 text-rose-200'
                }`}
              >
                {params.switchClosed
                  ? 'Loop Switch: CLOSED (Click to Open → I=0)'
                  : 'Loop Switch: OPEN (I=0 → ΔV_term = ℰ)'}
              </button>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Battery EMF ℰ</span>
                  <span className="font-mono text-sky-300 font-bold">{params.batEmfV} V</span>
                </div>
                <input type="range" min={4} max={24} step={1} value={params.batEmfV} onChange={(e) => updateParam('batEmfV', Number(e.target.value))} className="w-full accent-sky-400" />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Internal Resistance r</span>
                  <span className="font-mono text-rose-300 font-bold">{params.internalROhm.toFixed(1)} Ω</span>
                </div>
                <input type="range" min={0} max={8} step={0.25} value={params.internalROhm} onChange={(e) => updateParam('internalROhm', Number(e.target.value))} className="w-full accent-rose-400" />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Wire Resistance R_wire</span>
                  <span className="font-mono text-orange-300 font-bold">{params.wireROhm.toFixed(2)} Ω</span>
                </div>
                <input type="range" min={0} max={4} step={0.1} value={params.wireROhm} onChange={(e) => updateParam('wireROhm', Number(e.target.value))} className="w-full accent-orange-400" />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Load Resistor R_load</span>
                  <span className="font-mono text-amber-300 font-bold">{params.loadROhm.toFixed(1)} Ω</span>
                </div>
                <input type="range" min={0} max={30} step={0.5} value={params.loadROhm} onChange={(e) => updateParam('loadROhm', Number(e.target.value))} className="w-full accent-amber-400" />
              </div>

              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={handleRecordTerminal}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-[11px] font-bold text-emerald-200"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Plot (I, ΔV_t) ({params.recordedTerminalPoints.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateParam('recordedTerminalPoints', [])}
                  disabled={params.recordedTerminalPoints.length === 0}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 disabled:opacity-40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          )}

          {/* MODE 4: Ammeter & Voltmeter Lab */}
          {params.mode === 'meters_lab' && (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => updateParam('metersIdeal', true)}
                  className={`py-1.5 rounded-lg border text-[11px] font-bold ${
                    params.metersIdeal
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  Ideal Meters
                </button>
                <button
                  type="button"
                  onClick={() => updateParam('metersIdeal', false)}
                  className={`py-1.5 rounded-lg border text-[11px] font-bold ${
                    !params.metersIdeal
                      ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  Nonideal Meters
                </button>
              </div>

              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">Meter Wiring Configuration</div>
                <div className="space-y-1">
                  {(
                    [
                      { id: 'correct', label: 'Correct: A Series, V Parallel' },
                      { id: 'ammeter_parallel_fault', label: 'Fault: Ammeter in Parallel!' },
                      { id: 'voltmeter_series_fault', label: 'Fault: Voltmeter in Series!' },
                    ] as Array<{ id: MeterWiringMode; label: string }>
                  ).map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => updateParam('meterWiring', w.id)}
                      className={`w-full px-2.5 py-1.5 rounded-lg border text-left text-[10.5px] font-bold transition-colors ${
                        params.meterWiring === w.id
                          ? w.id === 'correct'
                            ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                            : 'bg-rose-500/25 border-rose-400 text-rose-100'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              {!params.metersIdeal && (
                <>
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300 font-semibold">Ammeter Resistance R_A</span>
                      <span className="font-mono text-emerald-300 font-bold">{params.ammeterROhm.toFixed(1)} Ω</span>
                    </div>
                    <input type="range" min={0} max={10} step={0.5} value={params.ammeterROhm} onChange={(e) => updateParam('ammeterROhm', Number(e.target.value))} className="w-full accent-emerald-400" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300 font-semibold">Voltmeter Resistance R_V</span>
                      <span className="font-mono text-sky-300 font-bold">{params.voltmeterROhm.toFixed(0)} Ω</span>
                    </div>
                    <input type="range" min={5} max={200} step={5} value={params.voltmeterROhm} onChange={(e) => updateParam('voltmeterROhm', Number(e.target.value))} className="w-full accent-sky-400" />
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-slate-300 font-semibold">R₁</span>
                    <span className="font-mono text-amber-300 font-bold">{params.meterR1Ohm} Ω</span>
                  </div>
                  <input type="range" min={2} max={24} step={1} value={params.meterR1Ohm} onChange={(e) => updateParam('meterR1Ohm', Number(e.target.value))} className="w-full accent-amber-400" />
                </div>
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-slate-300 font-semibold">R₂</span>
                    <span className="font-mono text-sky-300 font-bold">{params.meterR2Ohm} Ω</span>
                  </div>
                  <input type="range" min={2} max={24} step={1} value={params.meterR2Ohm} onChange={(e) => updateParam('meterR2Ohm', Number(e.target.value))} className="w-full accent-sky-400" />
                </div>
              </div>
            </>
          )}

          {/* Shared Visual Overlay Toggles */}
          <div className="pt-1 border-t border-sky-500/20">
            <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-1.5">
              3D Visual Overlays
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => updateParam('showCurrentFlow', !params.showCurrentFlow)}
                className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold transition-colors ${
                  params.showCurrentFlow
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                Current Flow
              </button>
              <button
                type="button"
                onClick={() => updateParam('showLabels', !params.showLabels)}
                className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold transition-colors ${
                  params.showLabels
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                3D Labels
              </button>
              <button
                type="button"
                onClick={() => updateParam('showEquivalentGhost', !params.showEquivalentGhost)}
                className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold transition-colors ${
                  params.showEquivalentGhost
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                Eq. Resistor
              </button>
              <button
                type="button"
                onClick={() => updateParam('showNodePotentials', !params.showNodePotentials)}
                className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold transition-colors ${
                  params.showNodePotentials
                    ? 'bg-violet-500/20 border-violet-400/60 text-violet-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                Node Voltage
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Right AP Skills Panel (1.A, 2.A, 2.C, 3.C) */}
      <Compound115AnalysisPanel
        params={params}
        result={result}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Key Insight Bar */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[660px] w-[calc(100%-690px)] min-w-[340px] px-4 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-xl text-[11.5px] text-slate-200 leading-snug text-center">
        {bottomInsight}
      </div>

      {/* AP Physics C: E&M CED Topic 11.5 Course Framework Modal */}
      {showCedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="AP Physics C E&M Topic 11.5 Course Requirements"
        >
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-[var(--surface-elevated)] border border-sky-500/35 shadow-2xl overflow-hidden text-slate-100">
            <div className="px-5 py-3.5 border-b border-sky-500/25 bg-[var(--surface-elevated)] flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                  AP Physics C: Electricity &amp; Magnetism · Unit 11 · Pages 72–74
                </div>
                <h2 className="text-base font-extrabold text-white">
                  Topic 11.5: Compound Direct Current Circuits
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300"
                aria-label="Close CED 11.5 modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs leading-relaxed">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-sky-950/40 border border-sky-500/30 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-1">LO 11.5.A</div>
                  <p className="text-slate-100 font-semibold">Describe equivalent resistance of multiple resistors connected in a circuit.</p>
                </div>
                <div className="rounded-xl bg-amber-950/35 border border-amber-500/30 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-1">LO 11.5.B</div>
                  <p className="text-slate-100 font-semibold">Describe a circuit with resistive wires and a battery with internal resistance.</p>
                </div>
                <div className="rounded-xl bg-emerald-950/35 border border-emerald-500/30 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-1">LO 11.5.C</div>
                  <p className="text-slate-100 font-semibold">Describe the measurement of current and potential difference in a circuit.</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">Essential Knowledge Highlights</div>
                <ul className="space-y-1 text-slate-200 list-disc pl-4">
                  <li><strong>11.5.A.1–2:</strong> Series shares I (<strong>R_eq,s = ∑ R_i</strong>); Parallel shares ΔV (<strong>1/R_eq,p = ∑ 1/R_i</strong>), and adding parallel paths decreases R_eq.</li>
                  <li><strong>11.5.B.1–3:</strong> Ideal wires/batteries unless stated; open-circuit terminal voltage equals <strong>ℰ</strong>; internal resistance r acts in series so <strong>ΔV_terminal = ℰ − I r</strong>.</li>
                  <li><strong>11.5.C.1–3:</strong> Ammeters wire in <strong>series</strong> (ideal R_A = 0); Voltmeters wire in <strong>parallel</strong> (ideal R_V = ∞); nonideal meters alter circuit properties.</li>
                </ul>
              </div>

              <div className="rounded-xl bg-orange-950/35 border border-orange-500/35 p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-orange-300 mb-1">Boundary Statement</div>
                <p className="text-slate-200">
                  Unless otherwise stated, all batteries, wires, and meters are assumed to be ideal. Circuits with batteries of different potential differences connected in parallel will not be assessed.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2"><strong className="text-sky-300">1.A:</strong> Diagrams, tables, charts, &amp; schematics.</div>
                <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2"><strong className="text-sky-300">2.A:</strong> Derive symbolic expressions cleanly.</div>
                <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2"><strong className="text-sky-300">2.C:</strong> Compare quantities across scenarios.</div>
                <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2"><strong className="text-sky-300">3.C:</strong> Justify claims with data &amp; laws.</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
