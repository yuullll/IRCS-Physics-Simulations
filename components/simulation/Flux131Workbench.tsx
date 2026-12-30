'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Box,
  Compass,
  Grid2x2,
  Pause,
  Play,
  RotateCcw,
  Scale,
  Sliders,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_FLUX131_PARAMS,
  computeFlux131State,
  type ClosedShapeId,
  type Flux131Mode,
  type Flux131Params,
  type NonuniformPresetId,
  type PlanarShapeId,
} from '@/lib/physics/flux-13-1';
import { Flux131Viewport } from './flux131/Flux131Viewport';
import { Flux131AnalysisPanel } from './flux131/Flux131AnalysisPanel';
import { MathText } from './unit13/MathText';

export interface Flux131WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
}

export function Flux131Workbench({
  externalViewMode = '3d',
  onViewModeChange,
}: Flux131WorkbenchProps) {
  const [params, setParams] = useState<Flux131Params>(DEFAULT_FLUX131_PARAMS);

  useSceneSnapshotBridge(
    'flux131',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetSimNonce, setResetSimNonce] = useState<number>(0);
  const tiltAngleRef = useRef<number>(params.tiltAngleDeg);

  useEffect(() => {
    tiltAngleRef.current = params.tiltAngleDeg;
  }, [params.tiltAngleDeg]);

  const result = useMemo(() => computeFlux131State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof Flux131Params>(key: K, value: Flux131Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const applyPreset = useCallback((patch: Partial<Flux131Params>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  }, []);

  // Optional smooth auto-rotation sweep in Mode 1 so θ(t) sweeps 0° → 180° → 0° cleanly
  useEffect(() => {
    if (params.mode !== 'uniform_tilt' || !params.autoRotateLoop || !params.isPlaying) {
      return;
    }
    let rafId = 0;
    let lastTs = performance.now();
    let phase = (tiltAngleRef.current * Math.PI) / 180;

    const step = (now: number) => {
      rafId = requestAnimationFrame(step);
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      phase = (phase + dt * 0.72) % (Math.PI * 2);
      const angleDeg = Math.round(((1 - Math.cos(phase)) * 0.5) * 180);
      setParams((prev) =>
        prev.tiltAngleDeg === angleDeg ? prev : { ...prev, tiltAngleDeg: angleDeg }
      );
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [params.mode, params.autoRotateLoop, params.isPlaying]);

  const handleReset = useCallback(() => {
    setParams((prev) => ({
      ...DEFAULT_FLUX131_PARAMS,
      mode: prev.mode,
    }));
    setResetSimNonce((n) => n + 1);
  }, []);

  const proofPills = useMemo(() => {
    if (params.mode === 'uniform_tilt') {
      const u = result.uniform;
      return [
        {
          label: 'Φ_B = \\vec{B}·\\vec{A}',
          value: `${u.fluxMicroWb > 0 ? '+' : ''}${u.fluxMicroWb.toFixed(2)} μWb`,
          tone:
            u.signStatus === 'positive'
              ? 'text-emerald-300'
              : u.signStatus === 'negative'
              ? 'text-rose-300'
              : 'text-slate-300',
        },
        { label: 'θ (Normal)', value: `${u.normalAngleDeg.toFixed(0)}°`, tone: 'text-amber-300' },
        { label: 'cos θ', value: u.cosTheta.toFixed(3), tone: 'text-cyan-300' },
        { label: 'A_⊥', value: `${u.effectiveAreaCm2.toFixed(1)} cm²`, tone: 'text-sky-300' },
      ];
    }
    if (params.mode === 'nonuniform_integral') {
      const ni = result.nonuniform;
      return [
        { label: 'Exact ∫ \\vec{B}·d\\vec{A}', value: `${ni.exactFluxMicroWb.toFixed(3)} μWb`, tone: 'text-emerald-300' },
        { label: `Riemann (${params.riemannStrips})`, value: `${ni.riemannFluxMicroWb.toFixed(3)} μWb`, tone: 'text-cyan-300' },
        { label: 'Error', value: `${ni.errorPct.toFixed(2)}%`, tone: 'text-amber-300' },
        { label: '⟨B⟩', value: `${ni.averageFieldMT.toFixed(2)} mT`, tone: 'text-sky-300' },
      ];
    }
    if (params.mode === 'closed_surface') {
      const cl = result.closed;
      return [
        { label: 'Φ_out (+)', value: `+${cl.fluxExitingMicroWb.toFixed(1)} μWb`, tone: 'text-emerald-300' },
        { label: 'Φ_in (−)', value: `${cl.fluxEnteringMicroWb.toFixed(1)} μWb`, tone: 'text-rose-300' },
        { label: '∮ \\vec{B}·d\\vec{A}', value: `${cl.netFluxMicroWb.toFixed(2)} μWb`, tone: 'text-cyan-300' },
        { label: 'Faces', value: `${cl.faces.length}`, tone: 'text-sky-300' },
      ];
    }
    const cmp = result.compare;
    return [
      { label: 'Φ_A', value: `${cmp.fluxAMicroWb.toFixed(1)} μWb`, tone: 'text-sky-300' },
      { label: 'Φ_B', value: `${cmp.fluxBMicroWb.toFixed(1)} μWb`, tone: 'text-amber-300' },
      {
        label: 'Φ_B / Φ_A',
        value: cmp.ratioBtoA !== null ? `${cmp.ratioBtoA.toFixed(2)}×` : '∞',
        tone: 'text-cyan-300',
      },
      { label: 'Sign', value: cmp.sameSign ? 'Same' : 'Opposite', tone: cmp.sameSign ? 'text-emerald-300' : 'text-rose-300' },
    ];
  }, [params.mode, params.riemannStrips, result]);

  return (
    <div
      data-testid="flux131-workbench"
      className="w-full h-full flex flex-col bg-[var(--surface-canvas)] text-slate-100 pt-[70px] overflow-hidden select-none"
    >
      {/* Top Header + Live Proof Strip */}
      <header className="shrink-0 px-4 py-2 bg-[var(--surface-elevated)]/95 border-b border-sky-500/25 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/35 text-[10px] font-mono font-bold text-sky-300">
              13.1
            </span>
            <h1 className="text-sm font-bold tracking-tight text-white truncate">
              Magnetic Flux
            </h1>
          </div>
          <div className="hidden xl:flex items-center rounded-lg bg-[var(--surface-canvas)] border border-sky-500/25 px-2.5 py-1 text-sky-200 text-xs">
            <MathFormula formulaKey="sim-flux131-header" />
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
            CED 13.1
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
                  title={params.isPlaying ? 'Pause motion' : 'Play motion'}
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
                  { id: 'uniform_tilt', label: 'Uniform & Tilt', sub: '\\vec{B}·\\vec{A} = BA cos θ', icon: Sliders },
                  { id: 'nonuniform_integral', label: 'Surface Integral', sub: '∫ \\vec{B}·d\\vec{A} Strips', icon: Grid2x2 },
                  { id: 'closed_surface', label: 'Closed Surface', sub: 'Outward ∮ = 0', icon: Box },
                  { id: 'dual_compare', label: 'Dual Compare', sub: 'Scenario A vs. B', icon: Scale },
                ] as { id: Flux131Mode; label: string; sub: string; icon: React.ComponentType<{ className?: string }> }[]
              ).map((m) => {
                const Icon = m.icon;
                const active = params.mode === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => updateParam('mode', m.id)}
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

          {/* MODE 1 CONTROLS: UNIFORM & TILT */}
          {params.mode === 'uniform_tilt' && (
            <div className="space-y-3 border-t border-white/10 pt-3">
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Geometric Shape (LO 13.1.A)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'rectangle', label: 'Rectangle' },
                      { id: 'circle', label: 'Circle' },
                      { id: 'triangle', label: 'Triangle' },
                      { id: 'semicircle', label: 'Semicircle' },
                    ] as { id: PlanarShapeId; label: string }[]
                  ).map((sh) => (
                    <button
                      key={sh.id}
                      onClick={() => updateParam('planarShape', sh.id)}
                      className={`rounded-lg py-1.5 px-2 text-[10.5px] font-semibold border transition ${
                        params.planarShape === sh.id
                          ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-100'
                          : 'bg-[var(--surface-canvas)] border-white/10 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {sh.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 text-[11px]">
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300"><MathText text="Normal Angle θ (\vec{B} to \vec{A})" /></span>
                    <span className="font-mono text-amber-300">{params.tiltAngleDeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={180}
                    step={1}
                    value={params.tiltAngleDeg}
                    onChange={(e) => {
                      updateParam('autoRotateLoop', false);
                      updateParam('tiltAngleDeg', Number(e.target.value));
                    }}
                    className="w-full accent-amber-400"
                  />
                  <div className="flex justify-between text-[9.5px] font-mono text-slate-400">
                    <span>0° (+max)</span>
                    <span>90° (0)</span>
                    <span>180° (−max)</span>
                  </div>
                </label>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => updateParam('flipNormal', !params.flipNormal)}
                    className={`rounded-lg py-1.5 px-2 text-[10.5px] font-semibold border transition ${
                      params.flipNormal
                        ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                        : 'bg-[var(--surface-canvas)] border-white/10 text-slate-300 hover:border-sky-400/40'
                    }`}
                  >
                    Flip Normal (−n̂)
                  </button>
                  <button
                    onClick={() => updateParam('autoRotateLoop', !params.autoRotateLoop)}
                    className={`rounded-lg py-1.5 px-2 text-[10.5px] font-semibold border transition ${
                      params.autoRotateLoop
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                        : 'bg-[var(--surface-canvas)] border-white/10 text-slate-300 hover:border-sky-400/40'
                    }`}
                  >
                    {params.autoRotateLoop ? 'Spinning θ(t)' : 'Auto-Sweep θ'}
                  </button>
                </div>

                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Magnetic Field B</span>
                    <span className="font-mono text-sky-300">{params.uniformFieldMT} mT</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={120}
                    step={5}
                    value={params.uniformFieldMT}
                    onChange={(e) => updateParam('uniformFieldMT', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">
                      {params.planarShape === 'circle' || params.planarShape === 'semicircle'
                        ? 'Diameter 2R'
                        : 'Width w'}
                    </span>
                    <span className="font-mono text-cyan-300">{params.shapeWidthCm} cm</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={20}
                    step={1}
                    value={params.shapeWidthCm}
                    onChange={(e) => updateParam('shapeWidthCm', Number(e.target.value))}
                    className="w-full accent-cyan-400"
                  />
                </label>

                {(params.planarShape === 'rectangle' || params.planarShape === 'triangle') && (
                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Height h</span>
                      <span className="font-mono text-cyan-300">{params.shapeHeightCm} cm</span>
                    </div>
                    <input
                      type="range"
                      min={4}
                      max={20}
                      step={1}
                      value={params.shapeHeightCm}
                      onChange={(e) => updateParam('shapeHeightCm', Number(e.target.value))}
                      className="w-full accent-cyan-400"
                    />
                  </label>
                )}
              </div>
            </div>
          )}

          {/* MODE 2 CONTROLS: NONUNIFORM SURFACE INTEGRAL */}
          {params.mode === 'nonuniform_integral' && (
            <div className="space-y-3 border-t border-white/10 pt-3">
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Spatial Field Distribution B(x)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'wire_rect', label: 'Wire + Rect.' },
                      { id: 'linear_rect', label: 'Linear Rect.' },
                      { id: 'linear_triangle', label: 'Linear Tri.' },
                      { id: 'quadratic_rect', label: 'Quadratic B(x²)' },
                    ] as { id: NonuniformPresetId; label: string }[]
                  ).map((pr) => (
                    <button
                      key={pr.id}
                      onClick={() => updateParam('nonuniformPreset', pr.id)}
                      className={`rounded-lg py-1.5 px-2 text-[10.5px] font-semibold border transition ${
                        params.nonuniformPreset === pr.id
                          ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-100'
                          : 'bg-[var(--surface-canvas)] border-white/10 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {pr.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 text-[11px]">
                {params.nonuniformPreset === 'wire_rect' ? (
                  <>
                    <label className="block space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-300">Wire Current I</span>
                        <span className="font-mono text-emerald-300">{params.wireCurrentA} A</span>
                      </div>
                      <input
                        type="range"
                        min={-30}
                        max={30}
                        step={1}
                        value={params.wireCurrentA}
                        onChange={(e) => updateParam('wireCurrentA', Number(e.target.value))}
                        className="w-full accent-emerald-400"
                      />
                    </label>
                    <label className="block space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-300">Inner Edge Distance d</span>
                        <span className="font-mono text-amber-300">{params.loopDistanceCm} cm</span>
                      </div>
                      <input
                        type="range"
                        min={2}
                        max={12}
                        step={0.5}
                        value={params.loopDistanceCm}
                        onChange={(e) => updateParam('loopDistanceCm', Number(e.target.value))}
                        className="w-full accent-amber-400"
                      />
                    </label>
                  </>
                ) : (
                  <>
                    <label className="block space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-300">Base Field B₀</span>
                        <span className="font-mono text-sky-300">{params.gradientB0MT} mT</span>
                      </div>
                      <input
                        type="range"
                        min={-30}
                        max={60}
                        step={5}
                        value={params.gradientB0MT}
                        onChange={(e) => updateParam('gradientB0MT', Number(e.target.value))}
                        className="w-full accent-sky-400"
                      />
                    </label>
                    <label className="block space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-300">Gradient Slope α</span>
                        <span className="font-mono text-amber-300">{params.gradientSlopeMTPerM} mT/m</span>
                      </div>
                      <input
                        type="range"
                        min={-400}
                        max={600}
                        step={25}
                        value={params.gradientSlopeMTPerM}
                        onChange={(e) => updateParam('gradientSlopeMTPerM', Number(e.target.value))}
                        className="w-full accent-amber-400"
                      />
                    </label>
                  </>
                )}

                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Loop Width w / Height h</span>
                    <span className="font-mono text-cyan-300">
                      {params.integralWidthCm} × {params.integralHeightCm} cm
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="range"
                      min={4}
                      max={16}
                      step={1}
                      value={params.integralWidthCm}
                      onChange={(e) => updateParam('integralWidthCm', Number(e.target.value))}
                      className="w-full accent-cyan-400"
                    />
                    <input
                      type="range"
                      min={4}
                      max={16}
                      step={1}
                      value={params.integralHeightCm}
                      onChange={(e) => updateParam('integralHeightCm', Number(e.target.value))}
                      className="w-full accent-cyan-400"
                    />
                  </div>
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Riemann Strips N</span>
                    <span className="font-mono text-sky-300">{params.riemannStrips} strips</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={48}
                    step={2}
                    value={params.riemannStrips}
                    onChange={(e) => updateParam('riemannStrips', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Inspect Strip #</span>
                    <span className="font-mono text-amber-300">
                      #{Math.min(params.selectedStripIndex, params.riemannStrips - 1) + 1}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, params.riemannStrips - 1)}
                    step={1}
                    value={Math.min(params.selectedStripIndex, params.riemannStrips - 1)}
                    onChange={(e) => updateParam('selectedStripIndex', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Loop Tilt Angle θ</span>
                    <span className="font-mono text-slate-300">{params.integralTiltDeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={180}
                    step={5}
                    value={params.integralTiltDeg}
                    onChange={(e) => updateParam('integralTiltDeg', Number(e.target.value))}
                    className="w-full accent-slate-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* MODE 3 CONTROLS: CLOSED 3D SURFACES */}
          {params.mode === 'closed_surface' && (
            <div className="space-y-3 border-t border-white/10 pt-3">
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'triangular_prism', label: 'Wedge' },
                    { id: 'tilted_cube', label: 'Cube' },
                    { id: 'hemisphere_cap', label: 'Dome' },
                  ] as { id: ClosedShapeId; label: string }[]
                ).map((cs) => (
                  <button
                    key={cs.id}
                    onClick={() => updateParam('closedShape', cs.id)}
                    className={`rounded-lg py-1.5 text-[10.5px] font-semibold border transition ${
                      params.closedShape === cs.id
                        ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-100'
                        : 'bg-[var(--surface-canvas)] border-white/10 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {cs.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5 text-[11px]">
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Uniform Field B</span>
                    <span className="font-mono text-sky-300">{params.closedFieldMT} mT</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    step={5}
                    value={params.closedFieldMT}
                    onChange={(e) => updateParam('closedFieldMT', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Characteristic Size L</span>
                    <span className="font-mono text-cyan-300">{params.closedScaleCm} cm</span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={16}
                    step={1}
                    value={params.closedScaleCm}
                    onChange={(e) => updateParam('closedScaleCm', Number(e.target.value))}
                    className="w-full accent-cyan-400"
                  />
                </label>

                {params.closedShape === 'triangular_prism' && (
                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Wedge Slant Angle α</span>
                      <span className="font-mono text-amber-300">{params.prismAngleDeg}°</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={70}
                      step={1}
                      value={params.prismAngleDeg}
                      onChange={(e) => updateParam('prismAngleDeg', Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </label>
                )}

                {params.closedShape === 'tilted_cube' && (
                  <>
                    <label className="block space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-300">Cube Yaw</span>
                        <span className="font-mono text-amber-300">{params.cubeYawDeg}°</span>
                      </div>
                      <input
                        type="range"
                        min={-60}
                        max={60}
                        step={2}
                        value={params.cubeYawDeg}
                        onChange={(e) => updateParam('cubeYawDeg', Number(e.target.value))}
                        className="w-full accent-amber-400"
                      />
                    </label>
                    <label className="block space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-300">Cube Pitch</span>
                        <span className="font-mono text-amber-300">{params.cubePitchDeg}°</span>
                      </div>
                      <input
                        type="range"
                        min={-45}
                        max={45}
                        step={2}
                        value={params.cubePitchDeg}
                        onChange={(e) => updateParam('cubePitchDeg', Number(e.target.value))}
                        className="w-full accent-amber-400"
                      />
                    </label>
                  </>
                )}
              </div>
            </div>
          )}

          {/* MODE 4 CONTROLS: DUAL COMPARISON */}
          {params.mode === 'dual_compare' && (
            <div className="space-y-3 border-t border-white/10 pt-3 text-[11px]">
              {/* Loop A */}
              <div className="rounded-xl bg-sky-950/30 border border-sky-500/25 p-2 space-y-1.5">
                <div className="text-[10px] font-mono uppercase text-sky-300">Scenario A (Left)</div>
                <div className="grid grid-cols-4 gap-1">
                  {(['circle', 'rectangle', 'triangle', 'semicircle'] as PlanarShapeId[]).map((sh) => (
                    <button
                      key={`a-${sh}`}
                      onClick={() => updateParam('compShapeA', sh)}
                      className={`rounded py-0.5 text-[9.5px] border capitalize ${
                        params.compShapeA === sh
                          ? 'bg-sky-500/25 border-sky-400/50 text-white'
                          : 'bg-[var(--surface-canvas)] border-white/10 text-slate-400'
                      }`}
                    >
                      {sh.slice(0, 4)}
                    </button>
                  ))}
                </div>
                <label className="block">
                  <div className="flex justify-between text-[10px]">
                    <span><MathText text={`B_A: ${params.compFieldAMT} mT`} /></span>
                    <span>Size: {params.compSizeACm} cm</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={5}
                      value={params.compFieldAMT}
                      onChange={(e) => updateParam('compFieldAMT', Number(e.target.value))}
                      className="w-full accent-sky-400"
                    />
                    <input
                      type="range"
                      min={4}
                      max={18}
                      step={1}
                      value={params.compSizeACm}
                      onChange={(e) => updateParam('compSizeACm', Number(e.target.value))}
                      className="w-full accent-sky-400"
                    />
                  </div>
                </label>
                <label className="block">
                  <div className="flex justify-between text-[10px]">
                    <span><MathText text="Tilt θ_A" /></span>
                    <span className="font-mono text-sky-300">{params.compTiltADeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={180}
                    step={5}
                    value={params.compTiltADeg}
                    onChange={(e) => updateParam('compTiltADeg', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>
              </div>

              {/* Loop B */}
              <div className="rounded-xl bg-amber-950/25 border border-amber-500/25 p-2 space-y-1.5">
                <div className="text-[10px] font-mono uppercase text-amber-300">Scenario B (Right)</div>
                <div className="grid grid-cols-4 gap-1">
                  {(['circle', 'rectangle', 'triangle', 'semicircle'] as PlanarShapeId[]).map((sh) => (
                    <button
                      key={`b-${sh}`}
                      onClick={() => updateParam('compShapeB', sh)}
                      className={`rounded py-0.5 text-[9.5px] border capitalize ${
                        params.compShapeB === sh
                          ? 'bg-amber-500/25 border-amber-400/50 text-white'
                          : 'bg-[var(--surface-canvas)] border-white/10 text-slate-400'
                      }`}
                    >
                      {sh.slice(0, 4)}
                    </button>
                  ))}
                </div>
                <label className="block">
                  <div className="flex justify-between text-[10px]">
                    <span><MathText text={`B_B: ${params.compFieldBMT} mT`} /></span>
                    <span>Size: {params.compSizeBCm} cm</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={5}
                      value={params.compFieldBMT}
                      onChange={(e) => updateParam('compFieldBMT', Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                    <input
                      type="range"
                      min={4}
                      max={18}
                      step={1}
                      value={params.compSizeBCm}
                      onChange={(e) => updateParam('compSizeBCm', Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </div>
                </label>
                <label className="block">
                  <div className="flex justify-between text-[10px]">
                    <span><MathText text="Tilt θ_B" /></span>
                    <span className="font-mono text-amber-300">{params.compTiltBDeg}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={180}
                    step={5}
                    value={params.compTiltBDeg}
                    onChange={(e) => updateParam('compTiltBDeg', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Visual Overlays */}
          <div className="border-t border-white/10 pt-3 space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Visual Layers
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                onClick={() => updateParam('showFieldLines', !params.showFieldLines)}
                className={`rounded-lg py-1.5 text-[10px] font-medium border transition ${
                  params.showFieldLines
                    ? 'bg-sky-500/20 border-sky-400/40 text-sky-200'
                    : 'bg-[var(--surface-canvas)] border-white/10 text-slate-500'
                }`}
              >
                <MathText text="\vec{B} Lines" />
              </button>
              <button
                onClick={() => updateParam('showNormals', !params.showNormals)}
                className={`rounded-lg py-1.5 text-[10px] font-medium border transition ${
                  params.showNormals
                    ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                    : 'bg-[var(--surface-canvas)] border-white/10 text-slate-500'
                }`}
              >
                <MathText text="Normal \vec{A}" />
              </button>
              <button
                onClick={() => updateParam('showProjectedShadow', !params.showProjectedShadow)}
                className={`rounded-lg py-1.5 text-[10px] font-medium border transition ${
                  params.showProjectedShadow
                    ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200'
                    : 'bg-[var(--surface-canvas)] border-white/10 text-slate-500'
                }`}
              >
                <MathText text="Shadow A_⊥" />
              </button>
            </div>
          </div>
        </aside>

        {/* CENTER 3D / 2D VIEWPORT */}
        <main className="flex-1 min-w-0 h-full relative">
          <Flux131Viewport
            params={params}
            result={result}
            viewMode={externalViewMode}
            onViewModeChange={onViewModeChange}
            resetSimNonce={resetSimNonce}
          />
        </main>

        {/* RIGHT AP SKILLS PANEL */}
        <Flux131AnalysisPanel
          params={params}
          result={result}
          onApplyComparePreset={applyPreset}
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

      {/* CED 13.1 COURSE REQUIREMENTS MODAL */}
      {showCedModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[var(--surface-elevated)] border border-sky-500/35 shadow-2xl p-6 space-y-4 text-xs text-slate-200">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-sky-400">
                  AP Physics C: Electricity &amp; Magnetism · Course Framework V.1 (p. 101)
                </div>
                <h2 className="text-lg font-bold text-white mt-0.5">Topic 13.1: Magnetic Flux</h2>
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
                <div className="font-mono text-[10px] text-sky-300 uppercase">Learning Objective 13.1.A</div>
                <p className="mt-0.5 text-slate-100">
                  Describe the magnetic flux through an arbitrary area or geometric shape.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="font-mono text-[10px] text-cyan-300 uppercase">Essential Knowledge</div>
                <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                  <li><strong>13.1.A.1:</strong> <MathText text="For a magnetic field \vec{B} that is constant across an area \vec{A}, the magnetic flux is Φ_B = \vec{B} · \vec{A} = B A cos θ." /></li>
                  <li><strong>13.1.A.1.i:</strong> The area vector is defined as perpendicular to the plane of the surface and outward from a closed surface.</li>
                  <li><strong>13.1.A.1.ii:</strong> The sign of flux is given by the dot product of the magnetic field vector and the area vector.</li>
                  <li><strong>13.1.A.2:</strong> <MathText text="The total magnetic flux passing through a surface is defined by the surface integral Φ_B = ∫ \vec{B} · d\vec{A}." /></li>
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] font-mono text-slate-400 mr-1">Suggested AP Skills:</span>
                {['1.A Diagrams & Tables', '2.A Symbolic Derivations', '2.C Compare Scenarios', '3.B Apply Law / Claims'].map((s) => (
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
