'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useState } from 'react';
import {
  BatteryCharging,
  BookOpen,
  Cog,
  Lightbulb,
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
  DEFAULT_POWER114_PARAMS,
  computePower114State,
  formatEnergyJ,
  formatPowerW,
  type BulbTopology,
  type Power114Mode,
  type Power114Params,
  type SingleControlConstraint,
  type TransferDirection,
} from '@/lib/physics/electric-power-11-4';
import { Power114Viewport } from './power114/Power114Viewport';
import { Power114AnalysisPanel } from './power114/Power114AnalysisPanel';

export interface Power114WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

const TOPOLOGY_OPTIONS: Array<{ id: BulbTopology; label: string; sub: string }> = [
  { id: 'series', label: 'Series', sub: 'Same I → P=I²R' },
  { id: 'parallel', label: 'Parallel', sub: 'Same ΔV → ΔV²/R' },
  { id: 'three_bulb_combo', label: '3-Bulb', sub: 'B1 + (B2 ∥ B3)' },
];

export function Power114Workbench({
  externalViewMode = '3d',
}: Power114WorkbenchProps) {
  const [params, setParams] = useState<Power114Params>(DEFAULT_POWER114_PARAMS);

  useSceneSnapshotBridge(
    'power114',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetNonce, setResetNonce] = useState<number>(0);

  const result = useMemo(() => computePower114State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof Power114Params>(key: K, value: Power114Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<Power114Params>) => {
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const handleReset = useCallback(() => {
    setParams(DEFAULT_POWER114_PARAMS);
    setResetNonce((n) => n + 1);
  }, []);

  const handleRecordPoint = useCallback(() => {
    setParams((prev) => {
      const current = computePower114State(prev).single;
      const next = [
        ...prev.recordedPoints.filter(
          (pt) =>
            Math.abs(pt.deltaVV - current.deltaVV) > 0.2 ||
            Math.abs(pt.resistanceOhm - current.resistanceOhm) > 0.2,
        ),
        {
          deltaVV: current.deltaVV,
          currentA: current.currentA,
          resistanceOhm: current.resistanceOhm,
          powerW: current.powerW,
          constraint: current.constraint,
        },
      ].slice(-12);
      return { ...prev, recordedPoints: next };
    });
  }, []);

  const modeButtons: Array<{
    id: Power114Mode;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'single_element', label: 'P = IΔV Lab', icon: <Zap className="w-3.5 h-3.5" /> },
    { id: 'bulb_brightness', label: 'Bulb Rank', icon: <Lightbulb className="w-3.5 h-3.5" /> },
    { id: 'mech_elec_transfer', label: 'Motor / Gen', icon: <Cog className="w-3.5 h-3.5" /> },
    { id: 'real_battery', label: 'Max Power', icon: <BatteryCharging className="w-3.5 h-3.5" /> },
  ];

  const bottomInsight = useMemo(() => {
    if (params.mode === 'single_element') {
      const s = result.single;
      return s.constraint === 'constant_v'
        ? `EK 11.4.A.1 & 11.4.A.2: At fixed ΔV = ${s.deltaVV.toFixed(1)} V, P = ΔV²/R = ${formatPowerW(s.powerW)} (${s.brightnessLabel}). Doubling R halves power to ${formatPowerW(s.doubleRNewPowerW)}, while doubling ΔV quadruples power!`
        : `EK 11.4.A.1 & 11.4.A.2: At fixed I = ${s.currentA.toFixed(2)} A, P = I²R = ${formatPowerW(s.powerW)} (${s.brightnessLabel}). Because current is held constant, doubling R DOUBLES power to ${formatPowerW(s.doubleRNewPowerW)}!`;
    }
    if (params.mode === 'bulb_brightness') {
      return `EK 11.4.A.2: ${result.bulbs.governingRule} ${result.bulbs.brightestSummary}`;
    }
    if (params.mode === 'mech_elec_transfer') {
      const m = result.mechElec;
      if (m.direction === 'motor_hoist') {
        return m.isStalled
          ? `Boundary Statement Alert: Motor STALLED (m > ${m.maxLiftMassKg.toFixed(2)} kg)! Mechanical power drops to 0 W while 100% of electrical input (${formatPowerW(m.powerInputW)}) dissipates thermally as I²R_arm.`
          : `LO 11.4.A (Electrical → Mechanical): Battery power Iε = ${formatPowerW(m.powerInputW)} splits into mechanical lift mgv = ${formatPowerW(m.powerMechanicalW)} (${m.efficiencyPct.toFixed(0)}%) + winding thermal loss I²R_arm = ${formatPowerW(m.powerThermalW)}.`;
      }
      return `LO 11.4.A (Mechanical → Electrical): Falling mass supplies P_mech = mgv = ${formatPowerW(m.powerInputW)} → lights load bulb with ${formatPowerW(m.powerElectricalUsefulW)} (${m.efficiencyPct.toFixed(0)}%) + coil thermal loss ${formatPowerW(m.powerThermalW)}.`;
    }
    const rb = result.realBattery;
    return rb.isMatchedLoad
      ? `Maximum Power Transfer Peak! At R_L = r = ${rb.internalROhm} Ω, external bulb hits peak P_max = ε²/(4r) = ${formatPowerW(rb.powerLoadW)} with equal internal thermal loss (${formatPowerW(rb.powerInternalW)}, η = 50%).`
      : `LO 11.4.A: Battery delivers ${formatPowerW(rb.powerLoadW)} (${(rb.fractionOfMaxPower * 100).toFixed(0)}% of peak) to R_L = ${rb.loadROhm.toFixed(1)} Ω while dissipating ${formatPowerW(rb.powerInternalW)} internally across r = ${rb.internalROhm} Ω (η = ${rb.efficiencyPct.toFixed(1)}%).`;
  }, [params, result]);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[var(--surface-canvas)] text-slate-100 select-none">
      {/* 3D / 2D Interactive Electric Power Viewport */}
      <Power114Viewport
        params={params}
        result={result}
        viewMode={externalViewMode}
        resetNonce={resetNonce}
      />

      {/* Top-Center Header Bar */}
      <header className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-xl">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-amber-400" />
          <span className="text-xs font-extrabold tracking-wide text-sky-200 whitespace-nowrap">
            Topic 11.4 • Electric Power
          </span>
        </div>

        <div className="h-4 w-px bg-sky-500/25" />

        <div className="text-xs text-amber-200 whitespace-nowrap">
          <MathFormula formulaKey="sim-power114-header" />
        </div>

        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/45 text-[11px] font-bold text-sky-100 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>CED 11.4</span>
        </button>
      </header>

      {/* Left Controls & Telemetry Dock */}
      <aside
        aria-label="Topic 11.4 Electric Power Controls"
        className="fixed top-[68px] left-4 bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden"
      >
        <div className="px-3.5 py-2.5 border-b border-sky-500/20 bg-[var(--surface-elevated)] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
              Electric Power Lab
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

        {/* Scrollable Mode Controls */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 custom-scrollbar text-xs">
          {/* MODE 1: Single-Element Power & Bulb Lab */}
          {params.mode === 'single_element' && (
            <>
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  Source Constraint (Hold Fixed)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'constant_v', label: 'Fixed ΔV', sub: 'P = ΔV² / R' },
                      { id: 'constant_i', label: 'Fixed I', sub: 'P = I² R' },
                    ] as Array<{ id: SingleControlConstraint; label: string; sub: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateParam('singleConstraint', opt.id)}
                      className={`p-2 rounded-lg border text-left transition-colors ${
                        params.singleConstraint === opt.id
                          ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                          : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div className="text-[11px] font-bold">{opt.label}</div>
                      <div className="text-[9.5px] font-mono text-amber-300/90">{opt.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {params.singleConstraint === 'constant_v' ? (
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300 font-semibold">Potential Difference ΔV</span>
                    <span className="font-mono text-sky-300 font-bold">{params.singleVoltageV.toFixed(1)} V</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={24}
                    step={0.5}
                    value={params.singleVoltageV}
                    onChange={(e) => updateParam('singleVoltageV', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300 font-semibold">Controlled Current I</span>
                    <span className="font-mono text-violet-300 font-bold">{params.singleCurrentA.toFixed(2)} A</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={6.0}
                    step={0.25}
                    value={params.singleCurrentA}
                    onChange={(e) => updateParam('singleCurrentA', Number(e.target.value))}
                    className="w-full accent-violet-400"
                  />
                </div>
              )}

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Bulb Resistance R</span>
                  <span className="font-mono text-amber-300 font-bold">{params.singleResistanceOhm.toFixed(1)} Ω</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={30}
                  step={0.5}
                  value={params.singleResistanceOhm}
                  onChange={(e) => updateParam('singleResistanceOhm', Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Time Interval Δt</span>
                  <span className="font-mono text-emerald-300 font-bold">{params.energyIntervalS.toFixed(0)} s</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={60}
                  step={1}
                  value={params.energyIntervalS}
                  onChange={(e) => updateParam('energyIntervalS', Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </div>

              {/* Plot Point Controls */}
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={handleRecordPoint}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-[11px] font-bold text-emerald-200"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Plot Point ({params.recordedPoints.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateParam('recordedPoints', [])}
                  disabled={params.recordedPoints.length === 0}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 disabled:opacity-40"
                  title="Clear plotted points"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Telemetry Summary */}
              <div className="rounded-lg border border-sky-500/25 bg-slate-950/80 p-2.5 space-y-1 font-mono text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Power P = I ΔV:</span>
                  <span className="text-amber-300 font-bold">{formatPowerW(result.single.powerW)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Current I:</span>
                  <span className="text-sky-300">{result.single.currentA.toFixed(2)} A</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Voltage Drop ΔV:</span>
                  <span className="text-sky-200">{result.single.deltaVV.toFixed(2)} V</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Energy ΔE = PΔt:</span>
                  <span className="text-emerald-300">{formatEnergyJ(result.single.energyTransferredJ)}</span>
                </div>
              </div>
            </>
          )}

          {/* MODE 2: Series vs. Parallel & 3-Bulb Combo Brightness */}
          {params.mode === 'bulb_brightness' && (
            <>
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  Circuit Topology
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {TOPOLOGY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateParam('bulbTopology', opt.id)}
                      className={`p-1.5 rounded-lg border text-center transition-colors ${
                        params.bulbTopology === opt.id
                          ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                          : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div className="text-[11px] font-bold">{opt.label}</div>
                      <div className="text-[8.5px] text-amber-300/90 leading-tight">{opt.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Ideal Battery ε</span>
                  <span className="font-mono text-sky-300 font-bold">{params.bulbEmfV.toFixed(0)} V</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={24}
                  step={1}
                  value={params.bulbEmfV}
                  onChange={(e) => updateParam('bulbEmfV', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Bulb 1 Resistance R₁</span>
                  <span className="font-mono text-amber-300 font-bold">{params.bulbR1Ohm.toFixed(0)} Ω</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={24}
                  step={1}
                  value={params.bulbR1Ohm}
                  onChange={(e) => updateParam('bulbR1Ohm', Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Bulb 2 Resistance R₂</span>
                  <span className="font-mono text-sky-300 font-bold">{params.bulbR2Ohm.toFixed(0)} Ω</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={24}
                  step={1}
                  value={params.bulbR2Ohm}
                  onChange={(e) => updateParam('bulbR2Ohm', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>

              {params.bulbTopology === 'three_bulb_combo' && (
                <>
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300 font-semibold">Bulb 3 Resistance R₃</span>
                      <span className="font-mono text-emerald-300 font-bold">{params.bulbR3Ohm.toFixed(0)} Ω</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={24}
                      step={1}
                      value={params.bulbR3Ohm}
                      onChange={(e) => updateParam('bulbR3Ohm', Number(e.target.value))}
                      className="w-full accent-emerald-400"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => updateParam('branch3Closed', !params.branch3Closed)}
                    className={`w-full py-2 rounded-lg font-bold text-[11px] border transition-colors ${
                      params.branch3Closed
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-rose-500/20 border-rose-400 text-rose-200'
                    }`}
                  >
                    {params.branch3Closed
                      ? 'Branch 3 Switch: CLOSED (Click to Open)'
                      : 'Branch 3 Switch: OPEN (Click to Close)'}
                  </button>
                </>
              )}

              {/* Live Bulb Ranking Card */}
              <div className="rounded-lg border border-sky-500/25 bg-slate-950/80 p-2.5 space-y-1.5 text-[11px]">
                <div className="flex justify-between text-[10px] font-bold uppercase text-sky-300">
                  <span>Live Bulb Power Ranking</span>
                  <span className="font-mono text-slate-400">R_eq = {result.bulbs.active.rEqOhm.toFixed(1)} Ω</span>
                </div>
                {result.bulbs.active.bulbs.map((b) => (
                  <div key={b.id} className="flex items-center justify-between font-mono text-[10.5px]">
                    <span className="text-slate-200">
                      {b.id} ({b.resistanceOhm}Ω)
                    </span>
                    <span className="text-amber-300 font-bold">
                      {formatPowerW(b.powerW)} · <span className="text-sky-300">{b.rankLabel}</span>
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* MODE 3: Electrical <-> Mechanical Energy Transfer */}
          {params.mode === 'mech_elec_transfer' && (
            <>
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  Energy Transfer Direction (Boundary Stmt)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'motor_hoist', label: 'DC Motor', sub: 'Elec → Mech' },
                      { id: 'generator_drop', label: 'Generator', sub: 'Mech → Elec' },
                    ] as Array<{ id: TransferDirection; label: string; sub: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateParam('transferDirection', opt.id)}
                      className={`p-2 rounded-lg border text-left transition-colors ${
                        params.transferDirection === opt.id
                          ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                          : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div className="text-[11px] font-bold">{opt.label}</div>
                      <div className="text-[9.5px] font-mono text-emerald-300/90">{opt.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {params.transferDirection === 'motor_hoist' ? (
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300 font-semibold">Supply Voltage ε</span>
                    <span className="font-mono text-sky-300 font-bold">{params.motorEmfV.toFixed(1)} V</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={24}
                    step={1}
                    value={params.motorEmfV}
                    onChange={(e) => updateParam('motorEmfV', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300 font-semibold">External Load Bulb R_L</span>
                    <span className="font-mono text-amber-300 font-bold">{params.generatorLoadROhm.toFixed(1)} Ω</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={24}
                    step={0.5}
                    value={params.generatorLoadROhm}
                    onChange={(e) => updateParam('generatorLoadROhm', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </div>
              )}

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Hanging Mass m</span>
                  <span className="font-mono text-emerald-300 font-bold">{params.loadMassKg.toFixed(1)} kg</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={6.0}
                  step={0.1}
                  value={params.loadMassKg}
                  onChange={(e) => updateParam('loadMassKg', Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Coil Resistance R_arm</span>
                  <span className="font-mono text-orange-300 font-bold">{params.armatureROhm.toFixed(1)} Ω</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={6.0}
                  step={0.25}
                  value={params.armatureROhm}
                  onChange={(e) => updateParam('armatureROhm', Number(e.target.value))}
                  className="w-full accent-orange-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Coupling Constant k_m</span>
                  <span className="font-mono text-sky-200 font-bold">{params.motorConstantKm.toFixed(1)} N/A</span>
                </div>
                <input
                  type="range"
                  min={1.5}
                  max={6.0}
                  step={0.5}
                  value={params.motorConstantKm}
                  onChange={(e) => updateParam('motorConstantKm', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>

              <div className="rounded-lg border border-sky-500/25 bg-slate-950/80 p-2.5 space-y-1 font-mono text-[10.5px]">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Steady Speed v:</span>
                  <span className={result.mechElec.isStalled ? 'text-rose-400 font-bold' : 'text-emerald-300 font-bold'}>
                    {result.mechElec.isStalled ? '0.00 m/s (STALLED)' : `${result.mechElec.speedMs.toFixed(2)} m/s`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Useful Power:</span>
                  <span className="text-emerald-300 font-bold">{formatPowerW(result.mechElec.powerElectricalUsefulW)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Thermal Loss (I²R_arm):</span>
                  <span className="text-orange-300">{formatPowerW(result.mechElec.powerThermalW)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Efficiency η:</span>
                  <span className="text-sky-300 font-bold">{result.mechElec.efficiencyPct.toFixed(1)}%</span>
                </div>
              </div>
            </>
          )}

          {/* MODE 4: Real Battery & Maximum Power Transfer */}
          {params.mode === 'real_battery' && (
            <>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Battery EMF ε</span>
                  <span className="font-mono text-sky-300 font-bold">{params.batteryEmfV.toFixed(0)} V</span>
                </div>
                <input
                  type="range"
                  min={6}
                  max={24}
                  step={1}
                  value={params.batteryEmfV}
                  onChange={(e) => updateParam('batteryEmfV', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">Internal Resistance r</span>
                  <span className="font-mono text-rose-300 font-bold">{params.internalROhm.toFixed(1)} Ω</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={params.internalROhm}
                  onChange={(e) => updateParam('internalROhm', Number(e.target.value))}
                  className="w-full accent-rose-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300 font-semibold">External Load Bulb R_L</span>
                  <span className="font-mono text-amber-300 font-bold">{params.loadROhm.toFixed(1)} Ω</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={25}
                  step={0.5}
                  value={params.loadROhm}
                  onChange={(e) => updateParam('loadROhm', Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>

              <button
                type="button"
                onClick={() => updateParam('loadROhm', params.internalROhm)}
                className="w-full py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 text-[11px] font-bold text-amber-200 transition-colors"
              >
                Snap to Maximum Power (R_L = r = {params.internalROhm} Ω)
              </button>

              <div className="rounded-lg border border-sky-500/25 bg-slate-950/80 p-2.5 space-y-1 font-mono text-[10.5px]">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Load Bulb Power P_L:</span>
                  <span className="text-amber-300 font-bold">{formatPowerW(result.realBattery.powerLoadW)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Internal Heat P_r:</span>
                  <span className="text-rose-300">{formatPowerW(result.realBattery.powerInternalW)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Terminal ΔV_term:</span>
                  <span className="text-sky-200">{result.realBattery.terminalVoltageV.toFixed(2)} V</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Peak Possible P_max:</span>
                  <span className="text-emerald-300">{formatPowerW(result.realBattery.maxPossibleLoadPowerW)}</span>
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
                onClick={() => updateParam('showPowerTowers', !params.showPowerTowers)}
                className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold transition-colors ${
                  params.showPowerTowers
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                Power Bars
              </button>
              <button
                type="button"
                onClick={() => updateParam('showThermalGlow', !params.showThermalGlow)}
                className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold transition-colors ${
                  params.showThermalGlow
                    ? 'bg-orange-500/20 border-orange-400/60 text-orange-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                Thermal Glow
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
            </div>
          </div>
        </div>
      </aside>

      {/* Right AP Skills Panel (1.A, 2.B, 2.C, 3.B) */}
      <Power114AnalysisPanel
        params={params}
        result={result}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Key Insight Bar */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[660px] w-[calc(100%-690px)] min-w-[340px] px-4 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-xl text-[11.5px] text-slate-200 leading-snug text-center">
        {bottomInsight}
      </div>

      {/* AP Physics C: E&M CED Topic 11.4 Course Framework Modal */}
      {showCedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="AP Physics C E&M Topic 11.4 Course Requirements"
        >
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-[var(--surface-elevated)] border border-sky-500/35 shadow-2xl overflow-hidden text-slate-100">
            <div className="px-5 py-3.5 border-b border-sky-500/25 bg-[var(--surface-elevated)] flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                  AP Physics C: Electricity &amp; Magnetism · Unit 11 · Page 71
                </div>
                <h2 className="text-base font-extrabold text-white">
                  Topic 11.4: Electric Power
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300"
                aria-label="Close CED 11.4 modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs leading-relaxed">
              <div className="rounded-xl bg-sky-950/40 border border-sky-500/30 p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-1">
                  Learning Objective 11.4.A
                </div>
                <p className="text-slate-100 font-semibold">
                  Describe the transfer of energy into, out of, or within an electric circuit, in terms of power.
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Essential Knowledge — 11.4.A
                </div>
                <ul className="space-y-2 text-slate-200 list-disc pl-4">
                  <li>
                    <strong>11.4.A.1:</strong> The rate at which energy is transferred, converted, or dissipated by a circuit element depends on the current in the element and the electric potential difference across it.
                    <div className="mt-1 flex flex-wrap gap-3 font-mono text-[11px] text-amber-200">
                      <span>Relevant equation: P = I ΔV</span>
                      <span>Derived equation: P = I²R = ΔV² / R</span>
                    </div>
                  </li>
                  <li>
                    <strong>11.4.A.2:</strong> The brightness of a lightbulb increases with power, so power can be used to qualitatively predict the brightness of lightbulbs in a circuit.
                  </li>
                </ul>
              </div>

              <div className="rounded-xl bg-orange-950/35 border border-orange-500/35 p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-orange-300 mb-1">
                  Boundary Statement
                </div>
                <p className="text-slate-200">
                  AP Physics C: Electricity &amp; Magnetism only expects students to analyze the transfer of mechanical and electrical energy, although students should be aware that electrical energy can also be dissipated in the form of thermal energy.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  Suggested Skills
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5">
                    <strong className="text-sky-300">1.A:</strong> Create diagrams, tables, charts, or schematics to represent physical situations.
                  </div>
                  <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5">
                    <strong className="text-sky-300">2.B:</strong> Calculate or estimate an unknown quantity with units from known quantities, by selecting and following a logical computational pathway.
                  </div>
                  <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5">
                    <strong className="text-sky-300">2.C:</strong> Compare physical quantities between two or more scenarios or at different times and/or locations in a single scenario.
                  </div>
                  <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5">
                    <strong className="text-sky-300">3.B:</strong> Apply an appropriate law, definition, theoretical relationship, or model to make a claim.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
