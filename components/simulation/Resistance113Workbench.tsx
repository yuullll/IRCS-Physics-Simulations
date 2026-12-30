'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  FlaskConical,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_RESISTANCE113_PARAMS,
  RESISTOR_MATERIALS,
  UNKNOWN_SAMPLES,
  computeResistance113State,
  formatResistance,
  type Resistance113Mode,
  type Resistance113Params,
  type ResistivityProfileId,
  type ResistorMaterialId,
  type SpecimenTypeId,
  type UnknownSampleId,
} from '@/lib/physics/resistance-ohms-law-11-3';
import { Resistance113Viewport } from './resistance113/Resistance113Viewport';
import { Resistance113AnalysisPanel } from './resistance113/Resistance113AnalysisPanel';

export interface Resistance113WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

const MATERIAL_OPTIONS: ResistorMaterialId[] = [
  'copper',
  'aluminum',
  'tungsten',
  'nichrome',
  'graphite',
];

const PROFILE_OPTIONS: Array<{ id: ResistivityProfileId; label: string; tag: string }> = [
  { id: 'uniform', label: 'Uniform', tag: 'ρ₀' },
  { id: 'linear_gradient', label: 'Linear', tag: '1 + βx/L' },
  { id: 'quadratic_core', label: 'Quadratic', tag: '1 + β(x/L)²' },
  { id: 'exponential_doped', label: 'Exponential', tag: 'e^(βx/L)' },
];

const SPECIMEN_OPTIONS: Array<{ id: SpecimenTypeId; label: string; sub: string }> = [
  { id: 'ohmic_resistor', label: 'Ohmic Resistor', sub: 'Constant R' },
  { id: 'tungsten_filament', label: 'Tungsten Bulb', sub: 'R ↑ with T' },
  { id: 'semiconductor_diode', label: 'Diode / NTC', sub: 'Non-Linear' },
];

const UNKNOWN_OPTIONS: UnknownSampleId[] = ['alloy_x', 'alloy_y', 'alloy_z'];

export function Resistance113Workbench({
  externalViewMode = '3d',
}: Resistance113WorkbenchProps) {
  const [params, setParams] = useState<Resistance113Params>(DEFAULT_RESISTANCE113_PARAMS);

  useSceneSnapshotBridge(
    'resistance113',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetNonce, setResetNonce] = useState<number>(0);

  const result = useMemo(() => computeResistance113State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof Resistance113Params>(key: K, value: Resistance113Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<Resistance113Params>) => {
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const handleReset = useCallback(() => {
    setParams(DEFAULT_RESISTANCE113_PARAMS);
    setResetNonce((n) => n + 1);
  }, []);

  const handleRecordTrial = useCallback(() => {
    setParams((prev) => {
      const currentState = computeResistance113State(prev);
      const next = [
        ...prev.recordedTrials.filter((pt) => Math.abs(pt.deltaVV - prev.deltaVV) > 0.15),
        { deltaVV: prev.deltaVV, currentA: currentState.ohmsLaw.currentA },
      ].sort((a, b) => a.deltaVV - b.deltaVV);
      return { ...prev, recordedTrials: next.slice(0, 12) };
    });
  }, []);

  const modeButtons: Array<{
    id: Resistance113Mode;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'geometry_resistivity', label: 'Geometry R', icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
    { id: 'nonuniform_integral', label: 'Integral ∫ρ', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'ohms_law_iv', label: "Ohm's Law", icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'unknown_lab_3a', label: 'Unknown ρ', icon: <FlaskConical className="w-3.5 h-3.5" /> },
  ];

  const bottomInsight = useMemo(() => {
    if (params.mode === 'geometry_resistivity') {
      const g = result.geometry;
      return `EK 11.3.A.2: ${g.material.name} at ${params.temperatureC}°C gives R = ρℓ/A = ${formatResistance(g.resistanceOhm)} (ℓ = ${params.lengthM.toFixed(2)} m, A = ${g.areaMm2.toFixed(2)} mm²). Raising T increases lattice vibration and metallic ρ(T).`;
    }
    if (params.mode === 'nonuniform_integral') {
      const ig = result.integral;
      return `EK 11.3.A.2.iii: Integrating series differential slices dR = ρ(x)dx/A yields R = ${formatResistance(ig.exactResistanceOhm)} (${ig.integralMultiplier.toFixed(2)}× uniform baseline; ${params.sliceCountN}-slice Riemann error ${ig.percentError.toFixed(2)}%).`;
    }
    if (params.mode === 'ohms_law_iv') {
      const o = result.ohmsLaw;
      return o.isOhmic
        ? `EK 11.3.B.1.i–iv: Ohmic resistor maintains constant R = ${o.effectiveROhm.toFixed(1)} Ω across all ΔV; slope of I vs. ΔV is constant at m = 1/R = ${o.ivSlopeS.toFixed(3)} A/V.`
        : `EK 11.3.B.1.iii: Non-ohmic specimen converts P = ${o.powerW.toFixed(1)} W to thermal energy (T ≈ ${o.estimatedTempC.toFixed(0)}°C), changing resistance dynamically so I vs. ΔV curves nonlinearly!`;
    }
    const ul = result.unknownLab;
    return `Skill 3.A / 2.B: Plotting R = ΔV/I versus probe length ℓ yields linear slope m = ρ/A = ${ul.slopeRvsLOhmPerM.toFixed(2)} Ω/m → inferred resistivity ρ = ${ul.inferredRhoOhmM.toExponential(2)} Ω·m (${ul.sample.closestMaterialHint}).`;
  }, [params, result]);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[var(--surface-canvas)] text-slate-100 select-none">
      {/* 3D / 2D Interactive Resistance & Ohm's Law Viewport */}
      <Resistance113Viewport
        params={params}
        result={result}
        viewMode={externalViewMode}
        resetNonce={resetNonce}
      />

      {/* Top-Center Header Bar */}
      <header className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-xl">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-sky-400" />
          <span className="text-xs font-extrabold tracking-wide text-sky-200 whitespace-nowrap">
            Topic 11.3 • Resistance &amp; Ohm&apos;s Law
          </span>
        </div>

        <div className="h-4 w-px bg-sky-500/25" />

        <div className="text-xs text-amber-200 whitespace-nowrap">
          <MathFormula formulaKey="sim-resistance113-header" />
        </div>

        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/45 text-[11px] font-bold text-sky-100 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>CED 11.3</span>
        </button>
      </header>

      {/* Left Controls & Telemetry Dock */}
      <aside
        aria-label="Topic 11.3 Resistance Controls"
        className="fixed top-[68px] left-4 bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden"
      >
        <div className="px-3.5 py-2.5 border-b border-sky-500/20 bg-[var(--surface-elevated)] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
              Resistance Lab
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
                <span className="normal-case">{result.activePrimaryLabel}</span>
              </div>
              <div className="text-sm font-extrabold font-mono text-amber-300 truncate">
                {result.activePrimaryValue}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/85 border border-sky-500/20 p-2">
              <div className="text-[10px] uppercase tracking-wide text-slate-400">
                <span className="normal-case">{result.activeSecondaryLabel}</span>
              </div>
              <div className="text-xs font-extrabold font-mono text-sky-300 truncate mt-0.5">
                {result.activeSecondaryValue}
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
              <div className="text-[10px] uppercase tracking-wide text-slate-400">State</div>
              <div className="text-[11px] font-bold text-slate-100 truncate">
                {result.activeStatusLabel}
              </div>
            </div>
          </div>

          {/* MODE 1 CONTROLS: Geometry & Resistivity */}
          {params.mode === 'geometry_resistivity' && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Conductor Material (Intrinsic <span className="normal-case">ρ</span>)
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {MATERIAL_OPTIONS.map((matId) => {
                    const active = params.material === matId;
                    return (
                      <button
                        key={matId}
                        type="button"
                        onClick={() => updateParam('material', matId)}
                        className={`px-2 py-1.5 rounded-md border text-[11px] font-bold transition-colors ${
                          active
                            ? 'bg-sky-500/25 border-sky-400/70 text-sky-100'
                            : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        {RESISTOR_MATERIALS[matId].name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Length ℓ</span>
                    <span className="font-mono text-sky-300 font-bold">{params.lengthM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={3.0}
                    step={0.1}
                    value={params.lengthM}
                    onChange={(e) => updateParam('lengthM', parseFloat(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Radius r (A = πr²)</span>
                    <span className="font-mono text-emerald-300 font-bold">{params.radiusMm.toFixed(2)} mm</span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={2.5}
                    step={0.05}
                    value={params.radiusMm}
                    onChange={(e) => updateParam('radiusMm', parseFloat(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Temperature T</span>
                    <span className="font-mono text-amber-300 font-bold">{params.temperatureC} °C</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={400}
                    step={10}
                    value={params.temperatureC}
                    onChange={(e) => updateParam('temperatureC', parseFloat(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* MODE 2 CONTROLS: Nonuniform Resistivity Integral */}
          {params.mode === 'nonuniform_integral' && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Spatial Profile <span className="normal-case">ρ(x)</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {PROFILE_OPTIONS.map((opt) => {
                    const active = params.profile === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateParam('profile', opt.id)}
                        className={`px-2 py-1.5 rounded-lg border text-left transition-colors ${
                          active
                            ? 'bg-sky-500/25 border-sky-400/70 text-sky-100'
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

              <div className="space-y-2.5">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Gradient Factor β</span>
                    <span className="font-mono text-amber-300 font-bold">{params.gradientBeta.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={4.0}
                    step={0.1}
                    value={params.gradientBeta}
                    onChange={(e) => updateParam('gradientBeta', parseFloat(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Riemann Slices N</span>
                    <span className="font-mono text-sky-300 font-bold">{params.sliceCountN}</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={32}
                    step={2}
                    value={params.sliceCountN}
                    onChange={(e) => updateParam('sliceCountN', parseInt(e.target.value, 10))}
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Slice Probe x / L</span>
                    <span className="font-mono text-emerald-300 font-bold">
                      {(params.probeFrac * 100).toFixed(0)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={0.95}
                    step={0.05}
                    value={params.probeFrac}
                    onChange={(e) => updateParam('probeFrac', parseFloat(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* MODE 3 CONTROLS: Ohm's Law & Ohmic vs Non-Ohmic */}
          {params.mode === 'ohms_law_iv' && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Circuit Specimen Under Test
                </div>
                <div className="space-y-1">
                  {SPECIMEN_OPTIONS.map((opt) => {
                    const active = params.specimen === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateParam('specimen', opt.id)}
                        className={`w-full px-2.5 py-1.5 rounded-lg border flex items-center justify-between text-left transition-colors ${
                          active
                            ? 'bg-sky-500/25 border-sky-400/70 text-sky-100'
                            : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <span className="text-[11px] font-bold">{opt.label}</span>
                        <span className="text-[10px] font-mono opacity-80">{opt.sub}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Applied ΔV</span>
                    <span className="font-mono text-amber-300 font-bold">{params.deltaVV.toFixed(1)} V</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={12}
                    step={0.5}
                    value={params.deltaVV}
                    onChange={(e) => updateParam('deltaVV', parseFloat(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Nominal R₀</span>
                    <span className="font-mono text-sky-300 font-bold">{params.nominalROhm.toFixed(0)} Ω</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={20}
                    step={1}
                    value={params.nominalROhm}
                    onChange={(e) => updateParam('nominalROhm', parseFloat(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={handleRecordTrial}
                  className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-[11px] font-bold text-emerald-100"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Plot Point</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateParam('recordedTrials', [])}
                  className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-300"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear ({params.recordedTrials.length})</span>
                </button>
              </div>
            </div>
          )}

          {/* MODE 4 CONTROLS: Unknown Alloy Resistivity Lab */}
          {params.mode === 'unknown_lab_3a' && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Select Unknown Wire Specimen
                </div>
                <div className="space-y-1">
                  {UNKNOWN_OPTIONS.map((id) => {
                    const active = params.unknownSample === id;
                    const meta = UNKNOWN_SAMPLES[id];
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => updateParam('unknownSample', id)}
                        className={`w-full px-2.5 py-1.5 rounded-lg border flex items-center justify-between transition-colors ${
                          active
                            ? 'bg-sky-500/25 border-sky-400/70 text-sky-100'
                            : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <span className="text-[11px] font-bold">{meta.label}</span>
                        <span className="text-[10px] font-mono opacity-80">r = {meta.radiusMm} mm</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Jockey Probe ℓ</span>
                    <span className="font-mono text-amber-300 font-bold">{params.probeLengthM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={2.0}
                    step={0.1}
                    value={params.probeLengthM}
                    onChange={(e) => updateParam('probeLengthM', parseFloat(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Supply ΔV</span>
                    <span className="font-mono text-sky-300 font-bold">{params.labVoltageV.toFixed(1)} V</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={12}
                    step={1}
                    value={params.labVoltageV}
                    onChange={(e) => updateParam('labVoltageV', parseFloat(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Visual Overlays Strip */}
          <div className="pt-2 border-t border-sky-500/15 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => updateParam('showLatticeMotion', !params.showLatticeMotion)}
              className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold transition-colors ${
                params.showLatticeMotion
                  ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              Lattice Ions
            </button>
            <button
              type="button"
              onClick={() => updateParam('showVectorField', !params.showVectorField)}
              className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold transition-colors ${
                params.showVectorField
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                  : 'bg-slate-900 border-slate-800 text-slate-400'
              }`}
            >
              Charge Flow
            </button>
          </div>
        </div>
      </aside>

      {/* Right AP Skills Panel (1.B, 2.B, 2.D, 3.A, 3.B) */}
      <Resistance113AnalysisPanel
        params={params}
        result={result}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Key Insight Bar */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[660px] w-[calc(100%-690px)] min-w-[340px] px-4 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-xl text-[11.5px] text-slate-200 leading-snug text-center">
        {bottomInsight}
      </div>

      {/* AP Physics C: E&M CED Topic 11.3 Course Framework Modal */}
      {showCedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="AP Physics C E&M Topic 11.3 Course Requirements"
        >
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-[var(--surface-elevated)] border border-sky-500/35 shadow-2xl overflow-hidden text-slate-100">
            <div className="px-5 py-3.5 border-b border-sky-500/25 bg-[var(--surface-elevated)] flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                  AP Physics C: Electricity &amp; Magnetism · Unit 11
                </div>
                <h2 className="text-base font-extrabold text-white">
                  Topic 11.3: Resistance, Resistivity, and Ohm&apos;s Law
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300"
                aria-label="Close CED 11.3 modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs leading-relaxed">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-sky-950/40 border border-sky-500/30 p-3.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-1">
                    Learning Objective 11.3.A
                  </div>
                  <p className="text-slate-100 font-semibold">
                    Describe the resistance of an object using physical properties of that object.
                  </p>
                </div>
                <div className="rounded-xl bg-amber-950/35 border border-amber-500/30 p-3.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-1">
                    Learning Objective 11.3.B
                  </div>
                  <p className="text-slate-100 font-semibold">
                    Describe the electrical characteristics of elements of a circuit.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  Essential Knowledge — 11.3.A (Resistance &amp; Resistivity)
                </div>
                <ul className="space-y-1.5 text-slate-200 list-disc pl-4">
                  <li><strong>11.3.A.1:</strong> Resistance measures the degree to which an object opposes electric charge motion.</li>
                  <li><strong>11.3.A.2:</strong> Uniform-geometry resistor follows <strong>R = ρℓ / A</strong>.</li>
                  <li><strong>11.3.A.2.i:</strong> Resistivity ρ is a fundamental material property determined by atomic/molecular structure.</li>
                  <li><strong>11.3.A.2.ii:</strong> Resistivity of a conductor typically increases with temperature.</li>
                  <li><strong>11.3.A.2.iii:</strong> Uniform-geometry resistor with spatially varying resistivity obeys <strong>R = ∫ (ρ(ℓ) dℓ) / A</strong>.</li>
                </ul>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Essential Knowledge — 11.3.B (Ohm&apos;s Law &amp; Circuit Characteristics)
                </div>
                <ul className="space-y-1.5 text-slate-200 list-disc pl-4">
                  <li><strong>11.3.B.1:</strong> Ohm&apos;s law relates current, resistance, and potential difference: <strong>I = ΔV / R</strong>.</li>
                  <li><strong>11.3.B.1.i–ii:</strong> Ohmic materials have constant resistance for all currents and constant resistivity regardless of temperature.</li>
                  <li><strong>11.3.B.1.iii:</strong> Resistors convert electrical energy to thermal energy, potentially changing temperature of the resistor and environment.</li>
                  <li><strong>11.3.B.1.iv:</strong> Resistance of an ohmic element can be determined from the slope of a graph of current I as a function of potential difference ΔV (slope = 1/R).</li>
                </ul>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2">
                  <strong className="text-sky-300">1.B:</strong> Quantitative graphs &amp; plotted data.
                </div>
                <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2">
                  <strong className="text-sky-300">2.B:</strong> Calculate unknown quantities with units.
                </div>
                <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2">
                  <strong className="text-sky-300">2.D:</strong> Predict factors of change via functional dependence.
                </div>
                <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2">
                  <strong className="text-sky-300">3.A:</strong> Create appropriate experimental procedures.
                </div>
                <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2">
                  <strong className="text-sky-300">3.B:</strong> Apply a law or model to make a claim.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
