'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  GitMerge,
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
  CONDUCTOR_MATERIALS,
  DEFAULT_CURRENT111_PARAMS,
  cleanZero,
  computeCurrent111State,
  type ConductorMaterialId,
  type Current111Mode,
  type Current111Params,
  type DensityProfileId,
  type Waveform111Id,
} from '@/lib/physics/electric-current-11-1';
import { Current111Viewport } from './current111/Current111Viewport';
import { Current111AnalysisPanel } from './current111/Current111AnalysisPanel';

export interface Current111WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

const MATERIAL_LIST: ConductorMaterialId[] = ['copper', 'aluminum', 'nichrome', 'silicon'];

const WAVEFORM_OPTIONS: Array<{ id: Waveform111Id; label: string; tag: string }> = [
  { id: 'steady_dc', label: 'Steady DC', tag: 'q = It' },
  { id: 'rc_decay', label: 'RC Decay', tag: 'e^(−t/τ)' },
  { id: 'quadratic_ramp', label: 'Ramp', tag: 'q ∝ t²' },
  { id: 'ac_pulse', label: 'AC Pulse', tag: 'sin ωt' },
];

const DENSITY_PROFILES: Array<{ id: DensityProfileId; label: string; factor: string }> = [
  { id: 'uniform', label: 'Uniform', factor: '1' },
  { id: 'linear_skin', label: 'Linear r/R', factor: '2/3' },
  { id: 'parabolic_core', label: 'Parabolic', factor: '1/2' },
  { id: 'quadratic_edge', label: 'Edge r²/R²', factor: '1/2' },
  { id: 'hollow_shell', label: 'Hollow Shell', factor: '1−a²' },
];

function formatSigned(val: number, decimals = 2): string {
  const cleaned = cleanZero(val, decimals >= 2 ? 0.005 : 0.05);
  if (cleaned === 0) return (0).toFixed(decimals);
  return `${cleaned > 0 ? '+' : ''}${cleaned.toFixed(decimals)}`;
}

export function Current111Workbench({
  externalViewMode = '3d',
}: Current111WorkbenchProps) {
  const [params, setParams] = useState<Current111Params>(DEFAULT_CURRENT111_PARAMS);

  useSceneSnapshotBridge(
    'current111',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetSimNonce, setResetSimNonce] = useState<number>(0);

  const result = useMemo(() => computeCurrent111State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof Current111Params>(key: K, value: Current111Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<Current111Params>) => {
    setResetSimNonce((n) => n + 1);
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  // Gently advance probe time t in Mode 2 (dq/dt) when playing so the student sees
  // the real-time flux pulses and the I(t) curve dot evolve together.
  useEffect(() => {
    if (params.mode !== 'charge_rate_dqdt' || !params.isPlaying) return;
    const timer = window.setInterval(() => {
      setParams((prev) => {
        if (prev.mode !== 'charge_rate_dqdt' || !prev.isPlaying) return prev;
        const nextT = prev.probeTimeS + 0.12;
        return {
          ...prev,
          probeTimeS: nextT > 6.0 ? 0.0 : Number(nextT.toFixed(2)),
        };
      });
    }, 360);
    return () => window.clearInterval(timer);
  }, [params.mode, params.isPlaying]);

  const modeButtons: Array<{
    id: Current111Mode;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'microscopic_drift', label: 'Drift & E=ρJ', icon: <Zap className="w-3.5 h-3.5" /> },
    { id: 'charge_rate_dqdt', label: 'Charge dq/dt', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'nonuniform_density', label: 'Density ∫J·dA', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'scalar_junction_step', label: 'Scalar & Step', icon: <GitMerge className="w-3.5 h-3.5" /> },
  ];

  const bottomInsight = useMemo(() => {
    if (params.mode === 'microscopic_drift') {
      const d = result.drift;
      if (d.isZeroCurrent) {
        return `EK 11.1.A.1.iii: At ℰ = 0 V, net current I = 0 A and drift v_d = 0, yet individual carriers still zip thermally at ~${(d.thermalSpeedMps / 1e5).toFixed(2)}×10⁵ m/s in random directions.`;
      }
      return params.carrierSign === 'electrons'
        ? `EK 11.1.A.1–4: Internal E = ${d.electricFieldVPerM.toFixed(2)} V/m drives J = E/ρ (${d.conventionalDirLabel}); negative electrons drift opposite to I at |v_d| = ${result.activeDriftOrSlopeValue}.`
        : `EK 11.1.A.4.i: Positive charge carriers (+q) drift in the same direction as E, J, and conventional current I (${d.conventionalDirLabel}) at |v_d| = ${result.activeDriftOrSlopeValue}.`;
    }
    if (params.mode === 'charge_rate_dqdt') {
      const c = result.chargeRate;
      return `EK 11.1.A.1: At t = ${c.probeTimeS.toFixed(1)} s, instantaneous current I = dq/dt = ${c.iAtProbeA.toFixed(2)} A, and total charge crossing the gate is q(t) = ∫ I dt = ${c.qAtProbeC.toFixed(2)} C.`;
    }
    if (params.mode === 'nonuniform_density') {
      const den = result.density;
      return `EK 11.1.A.2–3: Integrating ${den.formulaJ} over concentric rings dA = 2πr dr${params.planeTiltDeg > 0 ? ` tilted by φ = ${params.planeTiltDeg}°` : ''} yields I_tot = ${den.totalCurrentA.toFixed(2)} A (${(den.analyticFactor * den.cosPhi * 100).toFixed(0)}% of uniform J₀πR²).`;
    }
    const js = result.junctionStep;
    if (params.mode4SubView === 'scalar_junction') {
      return `EK 11.1.A.4: Current is a scalar — even at θ = ${js.angleDeg.toFixed(0)}°, outgoing I_out = ${js.i1A.toFixed(1)} + ${js.i2A.toFixed(1)} = ${js.scalarSumA.toFixed(1)} A, never the vector sum (${js.wrongVectorSumA.toFixed(2)} A).`;
    }
    return `EK 11.1.A.1.i & 11.1.A.2.iii: Series current I = ${js.seriesCurrentA.toFixed(1)} A is identical in both wires, so narrowing R₁ → R₂ multiplies J, |v_d|, and E by (R₁/R₂)² = ${js.vdRatioVd2ToVd1.toFixed(2)}×.`;
  }, [params.carrierSign, params.mode, params.mode4SubView, params.planeTiltDeg, result]);

  return (
    <div
      data-testid="current111-workbench"
      className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)] text-slate-100 select-none"
    >
      {/* Full-bleed 3D/2D WebGL Canvas */}
      <div className="absolute inset-0">
        <Current111Viewport
          params={params}
          result={result}
          viewMode={externalViewMode}
          resetSimNonce={resetSimNonce}
        />
      </div>

      {/* Top Center Equation Header */}
      <div className="pointer-events-none fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
        <div className="pointer-events-auto flex items-center gap-3 px-3.5 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/30 shadow-lg">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
              Topic 11.1
            </span>
            <span className="text-slate-600">•</span>
            <span className="text-[11px] font-semibold text-slate-200">
              Electric Current
            </span>
          </div>
          <div className="h-4 w-px bg-slate-700/80" />
          <div className="text-xs text-sky-200">
            <MathFormula formulaKey="sim-current111-header" />
          </div>
          <button
            type="button"
            data-testid="current111-ced-btn"
            onClick={() => setShowCedModal(true)}
            className="ml-1 flex items-center gap-1 px-2 py-1 rounded-md bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-[10px] font-semibold text-sky-200 transition-colors cursor-pointer"
          >
            <BookOpen className="w-3 h-3" />
            CED 11.1
          </button>
        </div>
      </div>

      {/* Left Controls Dock */}
      <aside className="fixed top-[68px] left-4 bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden">
        {/* Mode Switcher */}
        <div className="p-2.5 border-b border-sky-500/20 bg-slate-950/60">
          <div className="flex items-center justify-between mb-1.5 px-0.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1">
              <SlidersHorizontal className="w-3 h-3" />
              Apparatus
            </span>
            <span className="text-[9px] font-mono text-slate-400">
              LO 11.1.A • {externalViewMode.toUpperCase()}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {modeButtons.map((btn) => {
              const active = params.mode === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  data-testid={`current111-mode-${btn.id}`}
                  onClick={() => {
                    setResetSimNonce((n) => n + 1);
                    updateParam('mode', btn.id);
                  }}
                  className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[10.5px] font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-sky-500/20 border-sky-400/70 text-sky-200'
                      : 'bg-slate-900/75 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  {btn.icon}
                  <span className="truncate">{btn.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Telemetry Readout */}
        <div className="px-2.5 py-2 border-b border-sky-500/20 bg-slate-950/40 grid grid-cols-2 gap-1.5">
          <div className="rounded-lg bg-slate-900/80 border border-slate-800 px-2 py-1.5">
            <div className="text-[9px] font-bold uppercase text-slate-400">
              Current <span className="normal-case text-amber-300">I</span>
            </div>
            <div
              data-testid="current111-readout-i"
              className="text-xs font-mono font-bold text-amber-300"
            >
              {formatSigned(result.activeCurrentA, 2)} A
            </div>
          </div>
          <div className="rounded-lg bg-slate-900/80 border border-slate-800 px-2 py-1.5">
            <div className="text-[9px] font-bold uppercase text-slate-400">
              Density <span className="normal-case text-sky-300">J</span>
            </div>
            <div
              data-testid="current111-readout-j"
              className="text-xs font-mono font-bold text-sky-300"
            >
              {formatSigned(result.activeDensityMAm2, 2)} MA/m²
            </div>
          </div>
          <div className="rounded-lg bg-slate-900/80 border border-slate-800 px-2 py-1.5">
            <div className="text-[9px] font-bold uppercase text-slate-400 truncate">
              <span className="normal-case">{result.activeDriftOrSlopeLabel}</span>
            </div>
            <div
              data-testid="current111-readout-metric"
              className="text-[11px] font-mono font-bold text-cyan-300 truncate"
            >
              {result.activeDriftOrSlopeValue}
            </div>
          </div>
          <div className="rounded-lg bg-slate-900/80 border border-slate-800 px-2 py-1.5">
            <div className="text-[9px] font-bold uppercase text-slate-400">
              State (11.1.A)
            </div>
            <div
              data-testid="current111-readout-state"
              className="text-[10px] font-bold truncate text-emerald-300"
            >
              {result.activeStateLabel}
            </div>
          </div>
        </div>

        {/* Scrollable Mode Parameters */}
        <div className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-3 text-xs">
          {/* Playback Bar */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="current111-play-toggle"
              onClick={() => updateParam('isPlaying', !params.isPlaying)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg font-semibold text-[11px] border transition-colors cursor-pointer ${
                params.isPlaying
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                  : 'bg-sky-500/20 border-sky-400/60 text-sky-200'
              }`}
            >
              {params.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {params.isPlaying ? 'Pause Motion' : 'Run Motion'}
            </button>
            <button
              type="button"
              data-testid="current111-reset-btn"
              onClick={() => {
                setResetSimNonce((n) => n + 1);
                setParams({
                  ...DEFAULT_CURRENT111_PARAMS,
                  mode: params.mode,
                  mode4SubView: params.mode4SubView,
                });
              }}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 transition-colors cursor-pointer"
              title="Reset mode parameters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* MODE 1: MICROSCOPIC DRIFT & E = ρJ */}
          {params.mode === 'microscopic_drift' && (
            <>
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Quick Scenarios (11.1.A.1 & 11.1.A.4)
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    data-testid="current111-preset-zero-emf"
                    onClick={() =>
                      handleApplyPreset({
                        emfV: 0,
                        isPlaying: true,
                      })
                    }
                    className={`py-1 px-1 rounded-md text-[10px] font-semibold border cursor-pointer transition-colors ${
                      result.drift.isZeroCurrent
                        ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    Zero EMF
                  </button>
                  <button
                    type="button"
                    data-testid="current111-preset-reverse-emf"
                    onClick={() =>
                      handleApplyPreset({
                        emfV: params.emfV === 0 ? -2.0 : -params.emfV,
                        isPlaying: true,
                      })
                    }
                    className="py-1 px-1 rounded-md text-[10px] font-semibold border bg-slate-900 border-slate-800 text-slate-300 hover:border-sky-400/60 hover:text-sky-200 cursor-pointer transition-colors"
                  >
                    Flip ±ℰ
                  </button>
                  <button
                    type="button"
                    data-testid="current111-preset-silicon"
                    onClick={() =>
                      handleApplyPreset({
                        materialId: 'silicon',
                        emfV: 6.0,
                        isPlaying: true,
                      })
                    }
                    className={`py-1 px-1 rounded-md text-[10px] font-semibold border cursor-pointer transition-colors ${
                      params.materialId === 'silicon'
                        ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-200'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    Low-n Si
                  </button>
                </div>
              </div>

              {/* Conductor Material */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Conductor Material (<span className="normal-case">ρ, n</span>)
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {MATERIAL_LIST.map((matId) => {
                    const mat = CONDUCTOR_MATERIALS[matId];
                    const active = params.materialId === matId;
                    return (
                      <button
                        key={matId}
                        type="button"
                        onClick={() => updateParam('materialId', matId)}
                        className={`px-2 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-sky-500/20 border-sky-400/70 text-sky-200'
                            : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <div className="text-[10.5px] font-semibold truncate">{mat.label}</div>
                        <div className="text-[9px] font-mono text-slate-400">
                          ρ = {mat.resistivityOhmM.toExponential(1)} Ω·m
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Carrier Sign Toggle (EK 11.1.A.4.i-ii) */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Charge Carrier Model (11.1.A.4)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    data-testid="current111-carrier-electrons"
                    onClick={() => updateParam('carrierSign', 'electrons')}
                    className={`py-1.5 px-2 rounded-lg text-[10.5px] font-semibold border cursor-pointer transition-colors ${
                      params.carrierSign === 'electrons'
                        ? 'bg-sky-500/20 border-sky-400/70 text-sky-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Electrons (e⁻)
                  </button>
                  <button
                    type="button"
                    data-testid="current111-carrier-positive"
                    onClick={() => updateParam('carrierSign', 'positive')}
                    className={`py-1.5 px-2 rounded-lg text-[10.5px] font-semibold border cursor-pointer transition-colors ${
                      params.carrierSign === 'positive'
                        ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Positive (+q)
                  </button>
                </div>
              </div>

              {/* Sliders */}
              <div className="space-y-2.5 pt-0.5">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-300 font-medium">Battery EMF (ℰ)</span>
                    <span className="font-mono font-bold text-amber-300">
                      {formatSigned(params.emfV, 1)} V
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={params.emfV}
                    onChange={(e) => updateParam('emfV', parseFloat(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-300 font-medium">Wire Length (L)</span>
                    <span className="font-mono font-bold text-sky-300">
                      {params.wireLengthM.toFixed(1)} m
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={5.0}
                    step={0.1}
                    value={params.wireLengthM}
                    onChange={(e) => updateParam('wireLengthM', parseFloat(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-300 font-medium">Wire Radius (R)</span>
                    <span className="font-mono font-bold text-cyan-300">
                      {params.wireRadiusMm.toFixed(1)} mm
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={3.0}
                    step={0.1}
                    value={params.wireRadiusMm}
                    onChange={(e) => updateParam('wireRadiusMm', parseFloat(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>
              </div>

              {/* Direction & Thermal Speed Box */}
              <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-2 space-y-1 text-[10.5px]">
                <div className="flex justify-between">
                  <span className="text-slate-400">Field E = ℰ/L:</span>
                  <span className="font-mono font-semibold text-emerald-300">
                    {formatSigned(result.drift.electricFieldVPerM, 2)} V/m
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Conv. Current I:</span>
                  <span className="font-mono font-semibold text-amber-300">
                    {result.drift.conventionalDirLabel}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Carrier Drift v_d:</span>
                  <span className="font-mono font-semibold text-sky-300">
                    {result.drift.carrierDirLabel}
                  </span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-800">
                  <span className="text-slate-400">Thermal Speed v_th:</span>
                  <span className="font-mono font-semibold text-violet-300">
                    {(result.drift.thermalSpeedMps / 1e5).toFixed(2)}×10⁵ m/s
                  </span>
                </div>
              </div>
            </>
          )}

          {/* MODE 2: CHARGE FLOW RATE I = dq/dt */}
          {params.mode === 'charge_rate_dqdt' && (
            <>
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Current Waveform (EK 11.1.A.1)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {WAVEFORM_OPTIONS.map((wf) => {
                    const active = params.waveformId === wf.id;
                    return (
                      <button
                        key={wf.id}
                        type="button"
                        onClick={() => updateParam('waveformId', wf.id)}
                        className={`px-2 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-sky-500/20 border-sky-400/70 text-sky-200'
                            : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <div className="text-[10.5px] font-semibold">{wf.label}</div>
                        <div className="text-[9px] font-mono text-slate-400">{wf.tag}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-300 font-medium">Probe Time (t)</span>
                    <span className="font-mono font-bold text-amber-300">
                      {params.probeTimeS.toFixed(2)} s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={6}
                    step={0.05}
                    value={params.probeTimeS}
                    onChange={(e) => {
                      updateParam('isPlaying', false);
                      updateParam('probeTimeS', parseFloat(e.target.value));
                    }}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-300 font-medium">Amplitude Scale (I₀)</span>
                    <span className="font-mono font-bold text-sky-300">
                      {params.waveformAmp.toFixed(1)} A
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    step={0.5}
                    value={params.waveformAmp}
                    onChange={(e) => updateParam('waveformAmp', parseFloat(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-300 font-medium">Time Scale (τ)</span>
                    <span className="font-mono font-bold text-cyan-300">
                      {params.waveformTauS.toFixed(1)} s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={4.0}
                    step={0.1}
                    value={params.waveformTauS}
                    onChange={(e) => updateParam('waveformTauS', parseFloat(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-2 space-y-1 text-[10.5px]">
                <div className="font-mono text-sky-200">{result.chargeRate.formulaQ}</div>
                <div className="font-mono text-amber-300">{result.chargeRate.formulaI}</div>
                <div className="flex justify-between pt-1 border-t border-slate-800 text-slate-300">
                  <span>Avg I = q(t)/t:</span>
                  <span className="font-mono font-bold text-cyan-300">
                    {result.chargeRate.avgCurrentA.toFixed(2)} A
                  </span>
                </div>
              </div>
            </>
          )}

          {/* MODE 3: NONUNIFORM CURRENT DENSITY ∫J(r)·dA */}
          {params.mode === 'nonuniform_density' && (
            <>
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Radial Profile <span className="normal-case">J(r)</span> (EK 11.1.A.3)
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {DENSITY_PROFILES.map((prof) => {
                    const active = params.densityProfile === prof.id;
                    return (
                      <button
                        key={prof.id}
                        type="button"
                        onClick={() => updateParam('densityProfile', prof.id)}
                        className={`px-2 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-sky-500/20 border-sky-400/70 text-sky-200'
                            : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <div className="text-[10.5px] font-semibold">{prof.label}</div>
                        <div className="text-[9px] font-mono text-slate-400">
                          Factor: {prof.factor}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-300 font-medium">Peak Density (J₀)</span>
                    <span className="font-mono font-bold text-sky-300">
                      {params.j0MAm2.toFixed(1)} MA/m²
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={5.0}
                    step={0.1}
                    value={params.j0MAm2}
                    onChange={(e) => updateParam('j0MAm2', parseFloat(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-300 font-medium">Outer Radius (R)</span>
                    <span className="font-mono font-bold text-cyan-300">
                      {params.densityRadiusMm.toFixed(1)} mm
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1.0}
                    max={5.0}
                    step={0.1}
                    value={params.densityRadiusMm}
                    onChange={(e) => updateParam('densityRadiusMm', parseFloat(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>

                {params.densityProfile === 'hollow_shell' && (
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-300 font-medium">Inner Hole (R_in / R)</span>
                      <span className="font-mono font-bold text-violet-300">
                        {params.innerRadiusFrac.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={0.75}
                      step={0.05}
                      value={params.innerRadiusFrac}
                      onChange={(e) => updateParam('innerRadiusFrac', parseFloat(e.target.value))}
                      className="w-full accent-violet-400 cursor-pointer"
                    />
                  </div>
                )}

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-300 font-medium">Probe Ring (r / R)</span>
                    <span className="font-mono font-bold text-amber-300">
                      {params.probeRadiusFrac.toFixed(2)} ({result.density.probeRadiusMm.toFixed(2)} mm)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1.0}
                    step={0.05}
                    value={params.probeRadiusFrac}
                    onChange={(e) => updateParam('probeRadiusFrac', parseFloat(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-300 font-medium">Plane Tilt (φ for J·dA)</span>
                    <span className="font-mono font-bold text-emerald-300">
                      {params.planeTiltDeg}° (cos φ = {result.density.cosPhi.toFixed(2)})
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    step={5}
                    value={params.planeTiltDeg}
                    onChange={(e) => updateParam('planeTiltDeg', parseInt(e.target.value, 10))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-2 space-y-1 text-[10.5px]">
                <div className="font-mono text-sky-200">{result.density.formulaJ}</div>
                <div className="font-mono text-amber-300">{result.density.analyticFormula}</div>
                <div className="flex justify-between pt-1 border-t border-slate-800">
                  <span className="text-slate-400">I_enc(r):</span>
                  <span className="font-mono font-bold text-cyan-300">
                    {result.density.enclosedCurrentAtProbeA.toFixed(2)} / {result.density.totalCurrentA.toFixed(2)} A
                  </span>
                </div>
              </div>
            </>
          )}

          {/* MODE 4: SCALAR JUNCTION & SERIES STEP WIRE */}
          {params.mode === 'scalar_junction_step' && (
            <>
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Sub-Experiment
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    data-testid="current111-subview-junction"
                    onClick={() => updateParam('mode4SubView', 'scalar_junction')}
                    className={`py-1.5 px-2 rounded-lg text-[10.5px] font-semibold border cursor-pointer transition-colors ${
                      params.mode4SubView === 'scalar_junction'
                        ? 'bg-sky-500/20 border-sky-400/70 text-sky-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Scalar Junction
                  </button>
                  <button
                    type="button"
                    data-testid="current111-subview-step"
                    onClick={() => updateParam('mode4SubView', 'series_step')}
                    className={`py-1.5 px-2 rounded-lg text-[10.5px] font-semibold border cursor-pointer transition-colors ${
                      params.mode4SubView === 'series_step'
                        ? 'bg-sky-500/20 border-sky-400/70 text-sky-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Series Step Wire
                  </button>
                </div>
              </div>

              {params.mode4SubView === 'scalar_junction' ? (
                <>
                  <div className="space-y-2.5">
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-slate-300 font-medium">Incoming Branch I₁</span>
                        <span className="font-mono font-bold text-sky-300">
                          {params.junctionI1A.toFixed(1)} A
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={10}
                        step={0.5}
                        value={params.junctionI1A}
                        onChange={(e) => updateParam('junctionI1A', parseFloat(e.target.value))}
                        className="w-full accent-sky-400 cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-slate-300 font-medium">Incoming Branch I₂</span>
                        <span className="font-mono font-bold text-cyan-300">
                          {params.junctionI2A.toFixed(1)} A
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={10}
                        step={0.5}
                        value={params.junctionI2A}
                        onChange={(e) => updateParam('junctionI2A', parseFloat(e.target.value))}
                        className="w-full accent-cyan-400 cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-slate-300 font-medium">Wire Angle (θ)</span>
                        <span className="font-mono font-bold text-amber-300">
                          {params.junctionAngleDeg}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={160}
                        step={5}
                        value={params.junctionAngleDeg}
                        onChange={(e) => updateParam('junctionAngleDeg', parseInt(e.target.value, 10))}
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-2 space-y-1 text-[10.5px]">
                    <div className="flex justify-between">
                      <span className="text-slate-400">True Scalar I_out:</span>
                      <span className="font-mono font-bold text-emerald-300">
                        {result.junctionStep.scalarSumA.toFixed(2)} A
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Wrong Vector Sum:</span>
                      <span className="font-mono font-bold text-rose-300">
                        {result.junctionStep.wrongVectorSumA.toFixed(2)} A
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-2.5">
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-slate-300 font-medium">Series Current (I)</span>
                        <span className="font-mono font-bold text-amber-300">
                          {params.stepCurrentA.toFixed(1)} A
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={12}
                        step={0.5}
                        value={params.stepCurrentA}
                        onChange={(e) => updateParam('stepCurrentA', parseFloat(e.target.value))}
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-slate-300 font-medium">Left Radius (R₁)</span>
                        <span className="font-mono font-bold text-sky-300">
                          {params.stepRadius1Mm.toFixed(1)} mm
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1.0}
                        max={3.0}
                        step={0.1}
                        value={params.stepRadius1Mm}
                        onChange={(e) => updateParam('stepRadius1Mm', parseFloat(e.target.value))}
                        className="w-full accent-sky-400 cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-slate-300 font-medium">Right Radius (R₂)</span>
                        <span className="font-mono font-bold text-cyan-300">
                          {params.stepRadius2Mm.toFixed(1)} mm
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.5}
                        max={3.0}
                        step={0.1}
                        value={params.stepRadius2Mm}
                        onChange={(e) => updateParam('stepRadius2Mm', parseFloat(e.target.value))}
                        className="w-full accent-cyan-400 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-2 space-y-1 text-[10.5px]">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Ratio (R₁/R₂)²:</span>
                      <span className="font-mono font-bold text-amber-300">
                        {result.junctionStep.vdRatioVd2ToVd1.toFixed(2)}×
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">J₁ → J₂:</span>
                      <span className="font-mono font-semibold text-sky-300">
                        {result.junctionStep.j1MAm2.toFixed(2)} → {result.junctionStep.j2MAm2.toFixed(2)} MA/m²
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">v_d1 → v_d2:</span>
                      <span className="font-mono font-semibold text-cyan-300">
                        {result.junctionStep.vd1MmPerS.toFixed(3)} → {result.junctionStep.vd2MmPerS.toFixed(3)} mm/s
                      </span>
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {/* Shared Visual Guides */}
          <div className="pt-2 border-t border-slate-800 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Visual Guides
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => updateParam('showFieldVectors', !params.showFieldVectors)}
                className={`py-1 rounded-md text-[10px] font-semibold border cursor-pointer transition-colors ${
                  params.showFieldVectors
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                Fields E
              </button>
              <button
                type="button"
                onClick={() =>
                  updateParam('showConventionalArrows', !params.showConventionalArrows)
                }
                className={`py-1 rounded-md text-[10px] font-semibold border cursor-pointer transition-colors ${
                  params.showConventionalArrows
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                I vs v_d
              </button>
              <button
                type="button"
                onClick={() => updateParam('showThermalTrails', !params.showThermalTrails)}
                className={`py-1 rounded-md text-[10px] font-semibold border cursor-pointer transition-colors ${
                  params.showThermalTrails
                    ? 'bg-violet-500/20 border-violet-400/60 text-violet-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                Thermal
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Right AP Skills Analysis Panel (1.A, 2.A, 2.D, 3.B) */}
      <Current111AnalysisPanel
        params={params}
        result={result}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Key Insight Strip */}
      <div className="pointer-events-none fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[660px] w-[calc(100%-690px)] min-w-[340px]">
        <div className="px-3.5 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-lg text-center">
          <p className="text-[11px] text-slate-200 leading-snug">{bottomInsight}</p>
        </div>
      </div>

      {/* AP Physics C: E&M CED Topic 11.1 Reference Modal */}
      {showCedModal && (
        <div
          data-testid="current111-ced-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
        >
          <div className="w-full max-w-2xl max-h-[86vh] flex flex-col rounded-2xl bg-[var(--surface-elevated)] border border-sky-500/40 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-sky-500/25 bg-slate-950/70">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-sky-300">
                  AP Physics C: Electricity &amp; Magnetism — Unit 11: Electric Circuits
                </div>
                <h2 className="text-base font-bold text-white">
                  Topic 11.1 — Electric Current (Required Course Content)
                </h2>
              </div>
              <button
                type="button"
                data-testid="current111-ced-close"
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs text-slate-200 leading-relaxed">
              {/* Learning Objective */}
              <div className="rounded-xl bg-sky-500/10 border border-sky-400/35 p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-1">
                  Learning Objective 11.1.A
                </div>
                <p className="font-semibold text-white">
                  Describe the movement of electric charges through a medium.
                </p>
              </div>

              {/* Relevant Equations */}
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Core Equations (CED 11.1)
                </div>
                <div className="text-sm text-sky-200 flex flex-wrap items-center justify-center gap-4">
                  <MathFormula formulaKey="sim-current111" />
                  <span className="font-mono text-xs text-emerald-300">
                    J⃗ = n q v⃗_d &nbsp;|&nbsp; E⃗ = ρ J⃗
                  </span>
                </div>
              </div>

              {/* Essential Knowledge */}
              <div className="space-y-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  Essential Knowledge
                </div>
                <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3 space-y-1.5">
                  <div className="font-bold text-sky-200">11.1.A.1 — Rate of Charge Flow</div>
                  <p>
                    Current is the rate at which charge passes through a cross-sectional area of a wire (I = dq/dt).
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-300">
                    <li>
                      <span className="font-semibold text-white">11.1.A.1.i:</span> Current within a conductor consists of charge carriers traveling through the conductor with an average drift velocity (I = n q v_d A).
                    </li>
                    <li>
                      <span className="font-semibold text-white">11.1.A.1.ii:</span> Electric charge moves in a circuit in response to an electric potential difference, sometimes referred to as electromotive force, or emf (ℰ).
                    </li>
                    <li>
                      <span className="font-semibold text-white">11.1.A.1.iii:</span> If the current is zero in a section of wire, the net motion of charge carriers in the wire is also zero, although individual charge carriers will not have zero speed.
                    </li>
                  </ul>
                </div>

                <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3 space-y-1.5">
                  <div className="font-bold text-sky-200">11.1.A.2 &amp; 11.1.A.3 — Current Density Vector &amp; Area Integral</div>
                  <p>
                    Current density is the flow of charge per unit area (I = ∫ J⃗ · dA⃗).
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-300">
                    <li>
                      <span className="font-semibold text-white">11.1.A.2.i–ii:</span> Current density is a vector quantity related to carrier motion by J⃗ = n q v⃗_d.
                    </li>
                    <li>
                      <span className="font-semibold text-white">11.1.A.2.iii:</span> A potential difference across a conductor creates an electric field within the conductor proportional to resistivity and current density (E⃗ = ρ J⃗).
                    </li>
                    <li>
                      <span className="font-semibold text-white">11.1.A.3:</span> If a function of current density is given, total current is determined by integrating current density over the area (I_tot = ∫ J⃗(r) · dA⃗).
                    </li>
                  </ul>
                </div>

                <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3 space-y-1.5">
                  <div className="font-bold text-sky-200">11.1.A.4 — Scalar Nature &amp; Conventional Direction</div>
                  <p>
                    Although current is a scalar quantity, it does have a direction. Because its direction is relative to the current carrier and not space, current does not obey the laws of vector addition and has no vector components.
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-300">
                    <li>
                      <span className="font-semibold text-white">11.1.A.4.i:</span> The direction of conventional current is chosen to be the direction in which positive charge would move.
                    </li>
                    <li>
                      <span className="font-semibold text-white">11.1.A.4.ii:</span> In common circuits, the current is actually due to the movement of electrons (negative charge carriers).
                    </li>
                  </ul>
                </div>
              </div>

              {/* Suggested Skills */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  Suggested Science Practices (Interactive Right Panel)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2">
                    <span className="font-bold text-sky-300">1.A</span> — Create diagrams, tables, charts, or schematics to represent physical situations.
                  </div>
                  <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2">
                    <span className="font-bold text-sky-300">2.A</span> — Derive a symbolic expression from known quantities by following a logical pathway.
                  </div>
                  <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2">
                    <span className="font-bold text-sky-300">2.D</span> — Predict new values or factors of change using functional dependence between variables.
                  </div>
                  <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2">
                    <span className="font-bold text-sky-300">3.B</span> — Apply an appropriate law, definition, theoretical relationship, or model to make a claim.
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
export default Current111Workbench;
