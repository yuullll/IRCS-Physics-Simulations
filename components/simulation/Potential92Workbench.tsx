'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Eye,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Route,
  Sliders,
  Sparkles,
  TrendingDown,
  X,
} from 'lucide-react';
import {
  ContinuousDist92,
  DEFAULT_POTENTIAL92_PARAMS,
  GradientProfile92,
  PathShape92,
  PlottedPoint92,
  Potential92Mode,
  Potential92Params,
  SuperpositionPreset92,
  clamp92,
  evaluatePotential92,
} from '@/lib/physics/electric-potential-9-2';
import MathFormula from '@/components/ui/MathFormula';
import Potential92Viewport from './potential92/Potential92Viewport';
import Potential92AnalysisPanel, { AnalysisTab92 } from './potential92/Potential92AnalysisPanel';

interface Potential92WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
  onToast?: (msg: string) => void;
}

const MODE_META: Array<{
  id: Potential92Mode;
  label: string;
  short: string;
  ek: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'scalar_superposition',
    label: 'Scalar V & Isolines',
    short: 'Superposition',
    ek: '9.2.A.1–2 · 9.2.B.3',
    icon: Sparkles,
  },
  {
    id: 'continuous_integral',
    label: 'Continuous ∫ dq/r',
    short: 'Calculus Dist.',
    ek: '9.2.A.2 · Boundary',
    icon: Layers,
  },
  {
    id: 'gradient_e_from_v',
    label: 'Gradient E = −dV/dx',
    short: 'E from V & Batt.',
    ek: '9.2.A.4 · 9.2.B.1',
    icon: TrendingDown,
  },
  {
    id: 'line_integral_path',
    label: 'Path −∫ E·dr',
    short: 'Path Integral',
    ek: '9.2.A.3 · 9.2.B.2',
    icon: Route,
  },
];

const CONTINUOUS_DIST_OPTIONS: Array<{ id: ContinuousDist92; label: string }> = [
  { id: 'ring_axis', label: 'Thin Ring (Axis)' },
  { id: 'arc_center', label: 'Circular Arc (Center)' },
  { id: 'rod_bisector', label: 'Finite Rod (Bisector)' },
  { id: 'rod_collinear', label: 'Finite Rod (Collinear)' },
  { id: 'infinite_line', label: 'Infinite Wire (Ref r₀)' },
];

export const Potential92Workbench: React.FC<Potential92WorkbenchProps> = ({
  externalViewMode,
  onToast,
}) => {
  const [params, setParams] = useState<Potential92Params>(DEFAULT_POTENTIAL92_PARAMS);
  const [activeTab, setActiveTab] = useState<AnalysisTab92>('graph');
  const [isPlaying, setIsPlaying] = useState(false);
  const [showCedModal, setShowCedModal] = useState(false);
  const [plottedPoints, setPlottedPoints] = useState<PlottedPoint92[]>([]);

  useSceneSnapshotBridge(
    'potential92',
    () => ({ params, activeTab, isPlaying, plottedPoints }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
      if (typeof saved.activeTab === 'string') setActiveTab(() => saved.activeTab as typeof activeTab);
      if (typeof saved.isPlaying === 'boolean') setIsPlaying(saved.isPlaying);
      if (Array.isArray(saved.plottedPoints)) setPlottedPoints(() => saved.plottedPoints as typeof plottedPoints);
    }
  );
  const nextPlotIdRef = useRef(1);

  const viewMode: '3d' | '2d' = externalViewMode ?? '3d';
  const evaluation = useMemo(() => evaluatePotential92(params), [params]);

  const updateParams = useCallback((patch: Partial<Potential92Params>) => {
    setParams(prev => ({ ...prev, ...patch }));
  }, []);

  const handleModeSwitch = useCallback((mode: Potential92Mode) => {
    setIsPlaying(false);
    setParams(prev => ({ ...prev, mode }));
  }, []);

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    setParams(prev => ({
      ...DEFAULT_POTENTIAL92_PARAMS,
      mode: prev.mode,
    }));
    onToast?.('Reset Topic 9.2 lab parameters to default values.');
  }, [onToast]);

  const handlePlotCurrent = useCallback(() => {
    const id = nextPlotIdRef.current++;
    let xLabel = 'x (m)';
    let xVal = 0;
    let yVal = 0;
    let summary = '';

    if (params.mode === 'scalar_superposition') {
      xLabel = 'x (m)';
      xVal = evaluation.superposition.probeX;
      yVal = evaluation.superposition.vTotalKV;
      summary = `y=${evaluation.superposition.probeY.toFixed(2)} m · |E|=${evaluation.superposition.eMagKVPerM.toFixed(1)} kV/m`;
    } else if (params.mode === 'continuous_integral') {
      xLabel = params.contDist === 'ring_axis' ? 'z (m)' : 'r (m)';
      xVal = params.contProbeDistM;
      yVal = evaluation.continuous.vExactKV;
      summary = `${evaluation.continuous.distLabel} · N=${params.contSegmentsN}`;
    } else if (params.mode === 'gradient_e_from_v') {
      xLabel = 'x (m)';
      xVal = evaluation.gradient.probeXM;
      yVal = evaluation.gradient.vAtProbeKV;
      summary = `E_x = ${evaluation.gradient.exKVPerM >= 0 ? '+' : ''}${evaluation.gradient.exKVPerM.toFixed(2)} kV/m`;
    } else {
      xLabel = 's (%)';
      xVal = params.pathProgress * 100;
      yVal = evaluation.pathIntegral.cumDeltaVCurrentKV;
      summary = `${params.pathShape} · ΔU_E = ${evaluation.pathIntegral.deltaUCurrentMj.toFixed(1)} mJ`;
    }

    setPlottedPoints(prev => [
      { id, mode: params.mode, xLabel, xVal, yVal, summary },
      ...prev.slice(0, 14),
    ]);
    setActiveTab('graph');
    onToast?.(`Plotted point #${id} (${xLabel}=${xVal.toFixed(2)}, ${yVal.toFixed(2)} kV) on 1.B Graph.`);
  }, [params, evaluation, onToast]);

  const handleApplyPreset = useCallback(
    (preset: Partial<Potential92Params>, toastText: string) => {
      setIsPlaying(false);
      setParams(prev => ({ ...prev, ...preset }));
      onToast?.(toastText);
    },
    [onToast],
  );

  // Smooth interactive playback loop across all 4 modes
  const phaseRef = useRef(0);
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      phaseRef.current += dt;

      setParams(prev => {
        if (prev.mode === 'scalar_superposition') {
          const nextX = prev.supProbeXM + dt * 0.95;
          const wrappedX = nextX > 2.2 ? -2.2 : nextX;
          return { ...prev, supProbeXM: wrappedX };
        }
        if (prev.mode === 'continuous_integral') {
          if (prev.contDist === 'arc_center') {
            const nextDeg = prev.contArcDeg + dt * 42;
            return { ...prev, contArcDeg: nextDeg > 360 ? 45 : nextDeg };
          }
          const nextD = prev.contProbeDistM + dt * 0.55;
          return { ...prev, contProbeDistM: nextD > 3.0 ? 0.45 : nextD };
        }
        if (prev.mode === 'gradient_e_from_v') {
          const half = clamp92(prev.gradSpanM, 1.6, 4.4) * 0.45;
          const nextX = prev.gradProbeXM + dt * 0.82;
          return { ...prev, gradProbeXM: nextX > half ? -half : nextX };
        }
        // line_integral_path
        const nextP = prev.pathProgress + dt * 0.24;
        return { ...prev, pathProgress: nextP > 1.0 ? 0.0 : nextP };
      });

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)] text-slate-100">
      {/* Full-Bleed Three.js 3D/2D Viewport */}
      <Potential92Viewport params={params} evaluation={evaluation} viewMode={viewMode} />

      {/* Top-Center AP Physics C Header Pill (Positioned cleanly below global nav pods) */}
      <div className="pointer-events-none absolute top-[72px] left-1/2 -translate-x-1/2 z-20 max-w-[calc(100vw-690px)] hidden lg:flex items-center">
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-sky-400/30 bg-[var(--surface-elevated)]/95 px-3.5 py-1.5 shadow-xl">
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/40 text-sky-300 text-[10px] font-bold tracking-wider uppercase">
              Topic 9.2
            </span>
            <span className="text-xs font-bold text-slate-100 whitespace-nowrap">
              Electric Potential
            </span>
          </div>
          <div className="h-4 w-px bg-sky-400/25 shrink-0" />
          <div className="text-sky-200 text-xs whitespace-nowrap">
            <MathFormula formulaKey="sim-potential92-header" />
          </div>
          <button
            type="button"
            onClick={() => setShowCedModal(true)}
            className="ml-0.5 inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/20 hover:bg-sky-500/30 px-2.5 py-1 text-[10px] font-bold text-sky-100 transition-colors shrink-0"
          >
            <BookOpen className="w-3 h-3" />
            CED 9.2
          </button>
        </div>
      </div>

      {/* Left Floating Controls Dock */}
      <aside className="pointer-events-auto absolute top-20 left-3 bottom-16 z-20 w-[304px] max-w-[calc(100vw-24px)] flex flex-col rounded-2xl border border-sky-400/25 bg-[var(--surface-elevated)]/95 shadow-2xl overflow-hidden">
        {/* Dock Header */}
        <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-sky-400/20 bg-[var(--surface-elevated)] shrink-0">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-sky-400" />
            <div>
              <div className="text-[11px] font-bold text-slate-100 leading-tight">
                9.2 Potential Controls
              </div>
              <div className="text-[9.5px] font-mono text-sky-400">
                {MODE_META.find(m => m.id === params.mode)?.ek}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowCedModal(true)}
            className="md:hidden inline-flex items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2 py-1 text-[10px] font-bold text-sky-200"
          >
            <BookOpen className="w-3 h-3" />
            CED
          </button>
        </div>

        {/* Scrollable Controls Content */}
        <div className="flex-1 overflow-y-auto px-3.5 py-3 pb-6 space-y-3.5 text-xs">
          {/* 4-Mode Selector Grid */}
          <div className="grid grid-cols-2 gap-1.5">
            {MODE_META.map(m => {
              const Icon = m.icon;
              const active = params.mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleModeSwitch(m.id)}
                  className={`flex flex-col items-start gap-1 rounded-xl border p-2 text-left transition-colors ${
                    active
                      ? 'border-sky-400/60 bg-sky-500/20 text-sky-100'
                      : 'border-slate-700/70 bg-[var(--surface-elevated)] text-slate-300 hover:border-sky-400/35 hover:text-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-sky-300' : 'text-slate-400'}`} />
                    <span className="text-[10.5px] font-bold leading-tight">{m.short}</span>
                  </div>
                  <span className="text-[9px] font-mono text-sky-400/90">{m.ek}</span>
                </button>
              );
            })}
          </div>

          {/* ========================================================== */}
          {/* MODE 1 CONTROLS: SCALAR SUPERPOSITION & ISOLINES            */}
          {/* ========================================================== */}
          {params.mode === 'scalar_superposition' && (
            <div className="space-y-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400 mb-1.5">
                  Charge Configuration
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'single', label: 'Single Point q₁' },
                      { id: 'dipole', label: 'Dipole (+q, −q)' },
                      { id: 'twin', label: 'Twin (+q, +q)' },
                      { id: 'quadrupole', label: 'Quadrupole (4q)' },
                    ] as Array<{ id: SuperpositionPreset92; label: string }>
                  ).map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        if (opt.id === 'dipole') {
                          updateParams({ supPreset: opt.id, supQ1MicroC: 4.0, supQ2MicroC: -4.0 });
                        } else if (opt.id === 'twin') {
                          updateParams({ supPreset: opt.id, supQ1MicroC: 4.0, supQ2MicroC: 4.0 });
                        } else {
                          updateParams({ supPreset: opt.id });
                        }
                      }}
                      className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                        params.supPreset === opt.id
                          ? 'border-sky-400/55 bg-sky-500/20 text-sky-100'
                          : 'border-slate-700/80 bg-[var(--surface-elevated)] text-slate-300 hover:border-sky-400/30'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Source Charge q₁</span>
                  <span className="font-mono text-rose-300 font-semibold">
                    {params.supQ1MicroC >= 0 ? '+' : ''}
                    {params.supQ1MicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-8}
                  max={8}
                  step={0.5}
                  value={params.supQ1MicroC}
                  onChange={e => updateParams({ supQ1MicroC: parseFloat(e.target.value) })}
                  className="w-full accent-rose-400"
                />
              </label>

              {(params.supPreset === 'dipole' || params.supPreset === 'twin') && (
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300">Source Charge q₂</span>
                    <span className="font-mono text-sky-300 font-semibold">
                      {params.supQ2MicroC >= 0 ? '+' : ''}
                      {params.supQ2MicroC.toFixed(1)} μC
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-8}
                    max={8}
                    step={0.5}
                    value={params.supQ2MicroC}
                    onChange={e => updateParams({ supQ2MicroC: parseFloat(e.target.value) })}
                    className="w-full accent-sky-400"
                  />
                </label>
              )}

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Probe Position x</span>
                  <span className="font-mono text-emerald-300 font-semibold">
                    {params.supProbeXM >= 0 ? '+' : ''}
                    {params.supProbeXM.toFixed(2)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={-2.3}
                  max={2.3}
                  step={0.05}
                  value={params.supProbeXM}
                  onChange={e => updateParams({ supProbeXM: parseFloat(e.target.value) })}
                  className="w-full accent-emerald-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Probe Position y</span>
                  <span className="font-mono text-emerald-300 font-semibold">
                    {params.supProbeYM >= 0 ? '+' : ''}
                    {params.supProbeYM.toFixed(2)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={-1.7}
                  max={1.7}
                  step={0.05}
                  value={params.supProbeYM}
                  onChange={e => updateParams({ supProbeYM: parseFloat(e.target.value) })}
                  className="w-full accent-emerald-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Test Charge q₀ (U_E = q₀V)</span>
                  <span className="font-mono text-amber-300 font-semibold">
                    {params.supTestQMicroC >= 0 ? '+' : ''}
                    {params.supTestQMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-5}
                  max={5}
                  step={0.5}
                  value={params.supTestQMicroC}
                  onChange={e => updateParams({ supTestQMicroC: parseFloat(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </label>
            </div>
          )}

          {/* ========================================================== */}
          {/* MODE 2 CONTROLS: ALL 5 CED CONTINUOUS DISTRIBUTIONS         */}
          {/* ========================================================== */}
          {params.mode === 'continuous_integral' && (
            <div className="space-y-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400 mb-1.5">
                  CED Boundary Statement Geometries
                </div>
                <div className="space-y-1">
                  {CONTINUOUS_DIST_OPTIONS.map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateParams({ contDist: opt.id })}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                        params.contDist === opt.id
                          ? 'border-sky-400/60 bg-sky-500/20 text-sky-100'
                          : 'border-slate-700/80 bg-[var(--surface-elevated)] text-slate-300 hover:border-sky-400/35'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">
                    {params.contDist === 'infinite_line' ? 'Linear Density λ' : 'Total Charge Q'}
                  </span>
                  <span className="font-mono text-rose-300 font-semibold">
                    {params.contQMicroC >= 0 ? '+' : ''}
                    {params.contQMicroC.toFixed(1)}{' '}
                    {params.contDist === 'infinite_line' ? 'μC/m' : 'μC'}
                  </span>
                </div>
                <input
                  type="range"
                  min={-10}
                  max={10}
                  step={0.5}
                  value={params.contQMicroC}
                  onChange={e => updateParams({ contQMicroC: parseFloat(e.target.value) })}
                  className="w-full accent-rose-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">
                    {params.contDist === 'infinite_line'
                      ? 'Reference Radius r₀'
                      : params.contDist === 'ring_axis' || params.contDist === 'arc_center'
                      ? 'Radius R'
                      : 'Rod Scale L'}
                  </span>
                  <span className="font-mono text-sky-300 font-semibold">
                    {params.contGeomSizeM.toFixed(2)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={2.2}
                  step={0.05}
                  value={params.contGeomSizeM}
                  onChange={e => updateParams({ contGeomSizeM: parseFloat(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </label>

              {params.contDist === 'arc_center' ? (
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300">Arc Angle θ (Fixed Q!)</span>
                    <span className="font-mono text-amber-300 font-semibold">
                      {params.contArcDeg.toFixed(0)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={360}
                    step={5}
                    value={params.contArcDeg}
                    onChange={e => updateParams({ contArcDeg: parseFloat(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </label>
              ) : (
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300">
                      {params.contDist === 'ring_axis'
                        ? 'Axis Distance z'
                        : params.contDist === 'rod_bisector'
                        ? 'Bisector Height y'
                        : params.contDist === 'rod_collinear'
                        ? 'End Distance d'
                        : 'Radial Distance r'}
                    </span>
                    <span className="font-mono text-emerald-300 font-semibold">
                      {params.contProbeDistM.toFixed(2)} m
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={3.1}
                    step={0.05}
                    value={params.contProbeDistM}
                    onChange={e => updateParams({ contProbeDistM: parseFloat(e.target.value) })}
                    className="w-full accent-emerald-400"
                  />
                </label>
              )}

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Riemann Segments N</span>
                  <span className="font-mono text-sky-300 font-semibold">{params.contSegmentsN}</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={40}
                  step={2}
                  value={params.contSegmentsN}
                  onChange={e => updateParams({ contSegmentsN: parseInt(e.target.value, 10) })}
                  className="w-full accent-sky-400"
                />
              </label>
            </div>
          )}

          {/* ========================================================== */}
          {/* MODE 3 CONTROLS: GRADIENT E_x = -dV/dx & BATTERY            */}
          {/* ========================================================== */}
          {params.mode === 'gradient_e_from_v' && (
            <div className="space-y-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400 mb-1.5">
                  Potential Profile V(x)
                </div>
                <div className="space-y-1">
                  {(
                    [
                      { id: 'battery_plates', label: 'Battery Parallel Plates (Linear V)' },
                      { id: 'gaussian_hill', label: 'Gaussian Potential Hill V(x)' },
                      { id: 'dipole_wave', label: 'Bipolar Wave (Peaks & Valley)' },
                    ] as Array<{ id: GradientProfile92; label: string }>
                  ).map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateParams({ gradProfile: opt.id })}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                        params.gradProfile === opt.id
                          ? 'border-sky-400/60 bg-sky-500/20 text-sky-100'
                          : 'border-slate-700/80 bg-[var(--surface-elevated)] text-slate-300 hover:border-sky-400/35'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">
                    {params.gradProfile === 'battery_plates' ? 'Battery EMF ΔV' : 'Peak Potential V₀'}
                  </span>
                  <span className="font-mono text-amber-300 font-semibold">
                    {params.gradVPeakKV.toFixed(1)} kV
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={12}
                  step={0.5}
                  value={params.gradVPeakKV}
                  onChange={e => updateParams({ gradVPeakKV: parseFloat(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Plate Spacing / Span L</span>
                  <span className="font-mono text-sky-300 font-semibold">
                    {params.gradSpanM.toFixed(1)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={1.8}
                  max={4.2}
                  step={0.2}
                  value={params.gradSpanM}
                  onChange={e => updateParams({ gradSpanM: parseFloat(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Probe Position x</span>
                  <span className="font-mono text-emerald-300 font-semibold">
                    {params.gradProbeXM >= 0 ? '+' : ''}
                    {params.gradProbeXM.toFixed(2)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={-params.gradSpanM * 0.45}
                  max={params.gradSpanM * 0.45}
                  step={0.05}
                  value={clamp92(params.gradProbeXM, -params.gradSpanM * 0.45, params.gradSpanM * 0.45)}
                  onChange={e => updateParams({ gradProbeXM: parseFloat(e.target.value) })}
                  className="w-full accent-emerald-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Test Charge q₀</span>
                  <span className="font-mono text-rose-300 font-semibold">
                    {params.gradTestQMicroC >= 0 ? '+' : ''}
                    {params.gradTestQMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-5}
                  max={5}
                  step={0.5}
                  value={params.gradTestQMicroC}
                  onChange={e => updateParams({ gradTestQMicroC: parseFloat(e.target.value) })}
                  className="w-full accent-rose-400"
                />
              </label>
            </div>
          )}

          {/* ========================================================== */}
          {/* MODE 4 CONTROLS: LINE INTEGRAL ΔV = -∫ E·dr                 */}
          {/* ========================================================== */}
          {params.mode === 'line_integral_path' && (
            <div className="space-y-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400 mb-1.5">
                  Electrostatic Field Source
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateParams({ pathFieldKind: 'uniform_battery' })}
                    className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                      params.pathFieldKind === 'uniform_battery'
                        ? 'border-sky-400/60 bg-sky-500/20 text-sky-100'
                        : 'border-slate-700/80 bg-[var(--surface-elevated)] text-slate-300'
                    }`}
                  >
                    Battery Uniform E
                  </button>
                  <button
                    type="button"
                    onClick={() => updateParams({ pathFieldKind: 'radial_point' })}
                    className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                      params.pathFieldKind === 'radial_point'
                        ? 'border-sky-400/60 bg-sky-500/20 text-sky-100'
                        : 'border-slate-700/80 bg-[var(--surface-elevated)] text-slate-300'
                    }`}
                  >
                    Radial Point +Q
                  </button>
                </div>
              </div>

              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400 mb-1.5">
                  Integration Path A → B
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'direct', label: 'Direct' },
                      { id: 'step_iso', label: 'Step ⊥,∥' },
                      { id: 'curved_detour', label: 'Detour' },
                    ] as Array<{ id: PathShape92; label: string }>
                  ).map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateParams({ pathShape: opt.id })}
                      className={`py-1.5 px-1.5 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                        params.pathShape === opt.id
                          ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100'
                          : 'border-slate-700/80 bg-[var(--surface-elevated)] text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Path Progress s (A → B)</span>
                  <span className="font-mono text-emerald-300 font-semibold">
                    {(params.pathProgress * 100).toFixed(0)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={params.pathProgress}
                  onChange={e => updateParams({ pathProgress: parseFloat(e.target.value) })}
                  className="w-full accent-emerald-400"
                />
              </label>

              {params.pathFieldKind === 'uniform_battery' ? (
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300">Battery Plate Voltage</span>
                    <span className="font-mono text-amber-300 font-semibold">
                      {params.pathBatteryKV.toFixed(1)} kV
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={14}
                    step={0.5}
                    value={params.pathBatteryKV}
                    onChange={e => updateParams({ pathBatteryKV: parseFloat(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </label>
              ) : (
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300">Source Charge Q</span>
                    <span className="font-mono text-rose-300 font-semibold">
                      {params.pathSourceQMicroC >= 0 ? '+' : ''}
                      {params.pathSourceQMicroC.toFixed(1)} μC
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-8}
                    max={8}
                    step={0.5}
                    value={params.pathSourceQMicroC}
                    onChange={e => updateParams({ pathSourceQMicroC: parseFloat(e.target.value) })}
                    className="w-full accent-rose-400"
                  />
                </label>
              )}

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Moved Test Charge q₀</span>
                  <span className="font-mono text-sky-300 font-semibold">
                    {params.pathTestQMicroC >= 0 ? '+' : ''}
                    {params.pathTestQMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-5}
                  max={5}
                  step={0.5}
                  value={params.pathTestQMicroC}
                  onChange={e => updateParams({ pathTestQMicroC: parseFloat(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </label>
            </div>
          )}

          {/* Visual Layer Toggles */}
          <div className="pt-1 border-t border-sky-400/15 space-y-2">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <Eye className="w-3 h-3 text-sky-400" />
              3D Visual Overlays
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { key: 'showSurfaceOrCurves', label: 'V Surface / Rays' },
                  { key: 'showIsolines', label: 'Isolines (V=const)' },
                  { key: 'showFieldVectors', label: 'E Field Vectors' },
                  { key: 'showVoltagePlinth', label: 'Signed V Plinth' },
                ] as const
              ).map(item => {
                const on = params[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => updateParams({ [item.key]: !on })}
                    className={`px-2 py-1.5 rounded-lg border text-[10px] font-semibold transition-colors ${
                      on
                        ? 'border-sky-400/50 bg-sky-500/20 text-sky-100'
                        : 'border-slate-700/70 bg-[var(--surface-elevated)] text-slate-400'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Transport Bar (Play / Reset / + Plot) */}
        <div className="grid grid-cols-3 gap-1.5 p-2.5 border-t border-sky-400/20 bg-[var(--surface-elevated)] shrink-0">
          <button
            type="button"
            onClick={() => setIsPlaying(p => !p)}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-[11px] font-bold transition-colors ${
              isPlaying
                ? 'bg-amber-500/25 border border-amber-400/50 text-amber-200'
                : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl border border-slate-600/80 bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 text-[11px] font-semibold transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={handlePlotCurrent}
            className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl border border-emerald-400/45 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 text-[11px] font-bold transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Plot
          </button>
        </div>
      </aside>

      {/* Right AP Skills Analysis Panel */}
      <Potential92AnalysisPanel
        params={params}
        evaluation={evaluation}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        plottedPoints={plottedPoints}
        onClearPlotted={() => setPlottedPoints([])}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Key Insight Strip */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex justify-center">
        <div className="pointer-events-auto max-w-[920px] w-full flex items-center gap-2.5 rounded-xl border border-sky-400/25 bg-[var(--surface-elevated)]/95 px-3.5 py-2 shadow-xl">
          <Compass className="w-4 h-4 text-sky-400 shrink-0" />
          <p className="text-[11.5px] text-slate-200 leading-snug truncate">
            {evaluation.headlineInsight}
          </p>
        </div>
      </div>

      {/* AP Physics C CED Topic 9.2 Alignment Modal */}
      {showCedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-2xl max-h-[86vh] flex flex-col rounded-2xl border border-sky-400/35 bg-[var(--surface-elevated)] text-slate-100 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-sky-400/20 bg-[var(--surface-elevated)]">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                  AP Physics C: Electricity & Magnetism · Unit 9
                </div>
                <h2 className="text-base font-bold text-slate-50">
                  Topic 9.2 Electric Potential — CED Alignment
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                aria-label="Close CED modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs leading-relaxed">
              <div className="rounded-xl border border-sky-400/25 bg-[var(--surface-elevated)] p-3.5 space-y-1.5">
                <div className="font-bold text-sky-300">
                  Learning Objective 9.2.A — Electric Potential of Charge Configurations
                </div>
                <p className="text-slate-300">
                  • <strong>9.2.A.1–3:</strong> Potential is potential energy per unit charge (V = U_E/q), obeys scalar superposition V = (1/4πε₀)∑(q_i/r_i) and integration V = (1/4πε₀)∫(dq/r), with ΔV = ΔU_E/q.
                </p>
                <p className="text-slate-300">
                  • <strong>9.2.A.4:</strong> Chemical processes (such as a battery) separate charge to maintain a constant potential difference ΔV across terminals.
                </p>
                <p className="text-amber-200/95">
                  • <strong>Boundary Statement (All 5 Distributions Modeled):</strong> Infinite uniformly charged wire/cylinder, thin ring along axis, semicircular/partial circular arc at center, finite wire at a collinear point, and finite wire on its perpendicular bisector.
                </p>
              </div>

              <div className="rounded-xl border border-sky-400/25 bg-[var(--surface-elevated)] p-3.5 space-y-1.5">
                <div className="font-bold text-sky-300">
                  Learning Objective 9.2.B — Relationship Between V and Electric Field E
                </div>
                <p className="text-slate-300">
                  • <strong>9.2.B.1:</strong> Electric field equals the negative spatial gradient of potential: E_x = −dV/dx.
                </p>
                <p className="text-slate-300">
                  • <strong>9.2.B.2:</strong> Potential difference equals the path-independent line integral ΔV = V_b − V_a = −∫ E · dr.
                </p>
                <p className="text-slate-300">
                  • <strong>9.2.B.3 (i–iv):</strong> Equipotential isolines connect points of equal V, are everywhere perpendicular to E (zero E component along an isoline), and E always points toward decreasing potential.
                </p>
              </div>

              <div className="rounded-xl border border-emerald-400/25 bg-emerald-950/20 p-3.5 space-y-1">
                <div className="font-bold text-emerald-300">
                  CED Suggested Skills Embedded in This Workbench
                </div>
                <p className="text-slate-300">
                  <strong>1.B</strong> Quantitative graphs with scales, units, and plotted data points ·{' '}
                  <strong>2.A</strong> Symbolic derivations from first principles ·{' '}
                  <strong>2.B</strong> Unknown quantity calculations with SI units ·{' '}
                  <strong>3.B</strong> Applying electrostatic laws to verify AP claims directly in 3D.
                </p>
              </div>
            </div>

            <div className="flex justify-end px-5 py-3 border-t border-sky-400/20 bg-[var(--surface-elevated)]">
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition-colors"
              >
                Return to 9.2 Lab
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Potential92Workbench;
