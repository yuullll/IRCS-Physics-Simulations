'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BatteryCharging,
  BookOpen,
  Boxes,
  Compass,
  Info,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  StepForward,
  X,
  Zap,
} from 'lucide-react';
import {
  BoundaryGeometryId,
  Capacitor103Mode,
  Capacitors103Params,
  DEFAULT_CAPACITORS_103_PARAMS,
  DeflectionParticleId,
  evaluateCapacitors103,
} from '@/lib/physics/capacitors-10-3';
import MathFormula from '@/components/ui/MathFormula';
import Capacitors103Viewport from './capacitors103/Capacitors103Viewport';
import Capacitors103AnalysisPanel, { AnalysisTab103 } from './capacitors103/Capacitors103AnalysisPanel';

interface Capacitors103WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
  onToast?: (msg: string) => void;
  onTelemetryUpdate?: (summary: string) => void;
}

const MODE_META: {
  id: Capacitor103Mode;
  label: string;
  ek: string;
  icon: React.ReactNode;
}[] = [
  { id: 'parallel_plate', label: 'Parallel Plate', ek: '10.3.A.1–3', icon: <Zap className="w-3.5 h-3.5" /> },
  { id: 'particle_deflection', label: 'Plate Projectile', ek: '10.3.A.3.iii', icon: <Compass className="w-3.5 h-3.5" /> },
  { id: 'energy_work', label: 'Energy & Work', ek: '10.3.A.4–5', icon: <BatteryCharging className="w-3.5 h-3.5" /> },
  { id: 'geometries_boundary', label: '3 Geometries', ek: 'Boundary', icon: <Boxes className="w-3.5 h-3.5" /> },
];

export const Capacitors103Workbench: React.FC<Capacitors103WorkbenchProps> = ({
  externalViewMode = '3d',
  onToast,
  onTelemetryUpdate,
}) => {
  const [params, setParams] = useState<Capacitors103Params>(DEFAULT_CAPACITORS_103_PARAMS);
  const [activeTab, setActiveTab] = useState<AnalysisTab103>('sketches');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  useSceneSnapshotBridge(
    'capacitors103',
    () => ({ params, activeTab, isPlaying }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
      if (typeof saved.activeTab === 'string') setActiveTab(() => saved.activeTab as typeof activeTab);
      if (typeof saved.isPlaying === 'boolean') setIsPlaying(saved.isPlaying);
    }
  );
  const [flowPhase, setFlowPhase] = useState<number>(0);
  const [showCedModal, setShowCedModal] = useState<boolean>(false);

  const viewMode: '3d' | '2d' = externalViewMode;
  const evaluation = useMemo(() => evaluateCapacitors103(params), [params]);

  const onTelemetryRef = useRef(onTelemetryUpdate);
  useEffect(() => {
    onTelemetryRef.current = onTelemetryUpdate;
  }, [onTelemetryUpdate]);

  useEffect(() => {
    onTelemetryRef.current?.(evaluation.insightSummary);
  }, [evaluation.insightSummary]);

  // Smooth rAF playback loop across all 4 modes
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTime = performance.now();
    let stepAccum = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;
      stepAccum += dt;

      setFlowPhase(prev => (prev + dt * 0.85) % 1);

      if (params.mode === 'parallel_plate') {
        setParams(prev => {
          const nextD = prev.separationMm + dt * 1.15;
          if (nextD >= 5.0) {
            setIsPlaying(false);
            return { ...prev, separationMm: 5.0 };
          }
          return { ...prev, separationMm: Number(nextD.toFixed(2)) };
        });
      } else if (params.mode === 'particle_deflection') {
        setParams(prev => {
          const nextPct = prev.particleProgressPct + dt * 42;
          if (nextPct >= 100) {
            setIsPlaying(false);
            return { ...prev, particleProgressPct: 100 };
          }
          return { ...prev, particleProgressPct: Number(nextPct.toFixed(1)) };
        });
      } else if (params.mode === 'energy_work') {
        setParams(prev => {
          if (prev.energySubMode === 'charging_integral') {
            const nextPct = prev.chargeProgressPct + dt * 38;
            if (nextPct >= 100) {
              setIsPlaying(false);
              return { ...prev, chargeProgressPct: 100 };
            }
            return { ...prev, chargeProgressPct: Number(nextPct.toFixed(1)) };
          }
          const nextPull = prev.pullFactor + dt * 0.65;
          if (nextPull >= 3.0) {
            setIsPlaying(false);
            return { ...prev, pullFactor: 3.0 };
          }
          return { ...prev, pullFactor: Number(nextPull.toFixed(2)) };
        });
      } else if (params.mode === 'geometries_boundary') {
        if (stepAccum >= 1.55) {
          stepAccum = 0;
          const order: BoundaryGeometryId[] = ['parallel', 'cylindrical', 'spherical'];
          setParams(prev => {
            const idx = order.indexOf(prev.geometryId);
            return { ...prev, geometryId: order[(idx + 1) % order.length] };
          });
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, params.mode]);

  const handleReset = () => {
    setIsPlaying(false);
    setFlowPhase(0);
    setParams(prev => ({
      ...DEFAULT_CAPACITORS_103_PARAMS,
      mode: prev.mode,
    }));
    onToast?.('Reset Topic 10.3 Capacitors lab to default values.');
  };

  const handleStep = () => {
    setIsPlaying(false);
    setFlowPhase(prev => (prev + 0.25) % 1);
    setParams(prev => {
      if (prev.mode === 'parallel_plate') {
        const nextD = prev.separationMm >= 4.9 ? 1.0 : Number(Math.min(5.0, prev.separationMm + 1.0).toFixed(1));
        return { ...prev, separationMm: nextD };
      }
      if (prev.mode === 'particle_deflection') {
        const nextPct = prev.particleProgressPct >= 100 ? 0 : Math.min(100, prev.particleProgressPct + 20);
        return { ...prev, particleProgressPct: nextPct };
      }
      if (prev.mode === 'energy_work') {
        if (prev.energySubMode === 'charging_integral') {
          const nextPct = prev.chargeProgressPct >= 100 ? 0 : Math.min(100, prev.chargeProgressPct + 20);
          return { ...prev, chargeProgressPct: nextPct };
        }
        const nextPull = prev.pullFactor >= 2.95 ? 1.0 : Number(Math.min(3.0, prev.pullFactor + 0.5).toFixed(1));
        return { ...prev, pullFactor: nextPull };
      }
      const order: BoundaryGeometryId[] = ['parallel', 'cylindrical', 'spherical'];
      return { ...prev, geometryId: order[(order.indexOf(prev.geometryId) + 1) % order.length] };
    });
  };

  const handlePlayToggle = () => {
    if (!isPlaying) {
      if (params.mode === 'parallel_plate' && params.separationMm >= 4.9) {
        setParams(prev => ({ ...prev, separationMm: 1.0 }));
      } else if (params.mode === 'particle_deflection' && params.particleProgressPct >= 99) {
        setParams(prev => ({ ...prev, particleProgressPct: 0 }));
      } else if (params.mode === 'energy_work') {
        if (params.energySubMode === 'charging_integral' && params.chargeProgressPct >= 99) {
          setParams(prev => ({ ...prev, chargeProgressPct: 0 }));
        } else if (params.energySubMode === 'plate_pull' && params.pullFactor >= 2.95) {
          setParams(prev => ({ ...prev, pullFactor: 1.0 }));
        }
      }
    }
    setIsPlaying(p => !p);
  };

  const handleLoadPreset = (preset: Partial<Capacitors103Params>) => {
    setIsPlaying(false);
    setParams(prev => ({ ...prev, ...preset }));
    onToast?.('Loaded Topic 10.3 scenario into 3D stage.');
  };

  return (
    <div
      data-testid="capacitors103-workbench"
      className="relative w-full h-screen overflow-hidden bg-[var(--surface-canvas)] text-slate-100 select-none"
    >
      {/* Full-Bleed 3D / 2D Interactive Capacitor Stage */}
      <div className="absolute inset-0 z-0">
        <Capacitors103Viewport
          params={params}
          evaluation={evaluation}
          viewMode={viewMode}
          flowPhase={flowPhase}
        />
      </div>

      {/* Top-Center Formula & CED 10.3 Reference Pill */}
      <div className="fixed top-[72px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-full bg-[var(--surface-elevated)]/92 border border-sky-400/25 shadow-xl">
        <span className="px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/40 text-[10px] font-bold tracking-wider text-sky-300 whitespace-nowrap">
          TOPIC 10.3
        </span>
        <span className="text-xs font-bold text-slate-100 whitespace-nowrap">
          Capacitors
        </span>
        <div className="hidden sm:flex items-center text-sky-200 border-l border-sky-400/20 pl-3 text-[11px]">
          <MathFormula formulaKey="sim-capacitors103-header" />
        </div>
        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-sky-400/30 text-[10px] font-semibold text-sky-200 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-3 h-3" />
          <span>CED 10.3</span>
        </button>
      </div>

      {/* Left Control Dock */}
      <aside className="fixed top-[72px] left-4 bottom-16 z-20 w-[304px] flex flex-col rounded-2xl bg-[var(--surface-elevated)]/95 border border-sky-400/25 shadow-2xl overflow-hidden">
        <div className="px-3.5 py-2.5 border-b border-sky-400/15 bg-[var(--surface-canvas)] flex items-center gap-2">
          <Sliders className="w-4 h-4 text-sky-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-100 leading-tight">10.3 Capacitors Lab</div>
            <div className="text-[10px] font-mono text-sky-300/90">
              {MODE_META.find(m => m.id === params.mode)?.ek ?? '10.3.A'}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3.5 text-xs">
          {/* 4 Mode Selector Grid */}
          <div className="grid grid-cols-2 gap-1.5">
            {MODE_META.map(m => {
              const active = params.mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setParams(prev => ({ ...prev, mode: m.id }));
                  }}
                  className={`flex flex-col items-start gap-0.5 px-2.5 py-2 rounded-xl border text-left transition-colors ${
                    active
                      ? 'bg-sky-500/18 border-sky-400/60 text-sky-100'
                      : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-bold">
                    <span className={active ? 'text-sky-300' : 'text-slate-500'}>{m.icon}</span>
                    <span>{m.label}</span>
                  </div>
                  <span className="text-[9.5px] font-mono text-slate-400">{m.ek}</span>
                </button>
              );
            })}
          </div>

          {/* MODE 1 CONTROLS: PARALLEL-PLATE LAB */}
          {params.mode === 'parallel_plate' && (
            <div className="space-y-3">
              {/* Battery vs Isolated Toggle */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setParams(prev => ({
                      ...prev,
                      constraint: 'battery_const_v',
                    }))
                  }
                  className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-bold transition-colors ${
                    params.constraint === 'battery_const_v'
                      ? 'bg-sky-500/20 border-sky-400/60 text-sky-100'
                      : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Battery (ΔV const)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setParams(prev => ({
                      ...prev,
                      constraint: 'isolated_const_q',
                      isolatedChargeNc: Number(evaluation.parallel.chargeNc.toFixed(2)),
                    }))
                  }
                  className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-bold transition-colors ${
                    params.constraint === 'isolated_const_q'
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                      : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Isolated (Q const)
                </button>
              </div>

              {/* Dielectric Quick Material Presets */}
              <div className="grid grid-cols-4 gap-1">
                {[
                  { label: 'Air 1.0', k: 1.0 },
                  { label: 'Teflon 2.1', k: 2.1 },
                  { label: 'Paper 3.8', k: 3.8 },
                  { label: 'Glass 5.0', k: 5.0 },
                ].map(mat => (
                  <button
                    key={mat.label}
                    type="button"
                    onClick={() => setParams(prev => ({ ...prev, dielectricKappa: mat.k }))}
                    className={`py-1 px-1 rounded-md border text-[9.5px] font-semibold whitespace-nowrap ${
                      Math.abs(params.dielectricKappa - mat.k) < 0.05
                        ? 'bg-sky-500/20 border-sky-400/60 text-sky-100'
                        : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {mat.label}
                  </button>
                ))}
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Plate Separation d</span>
                  <span className="font-mono font-bold text-amber-300">{params.separationMm.toFixed(1)} mm</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={5.0}
                  step={0.1}
                  value={params.separationMm}
                  onChange={e => setParams(prev => ({ ...prev, separationMm: Number(e.target.value) }))}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Plate Area A</span>
                  <span className="font-mono font-bold text-sky-300">
                    {params.areaCm2} cm² ({(params.areaCm2 * 1e-4).toFixed(2)} m²)
                  </span>
                </div>
                <input
                  type="range"
                  min={200}
                  max={2500}
                  step={50}
                  value={params.areaCm2}
                  onChange={e => setParams(prev => ({ ...prev, areaCm2: Number(e.target.value) }))}
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Dielectric Constant κ</span>
                  <span className="font-mono font-bold text-emerald-300">{params.dielectricKappa.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={6.0}
                  step={0.1}
                  value={params.dielectricKappa}
                  onChange={e => setParams(prev => ({ ...prev, dielectricKappa: Number(e.target.value) }))}
                  className="w-full accent-emerald-400"
                />
              </label>

              {params.constraint === 'battery_const_v' ? (
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300">Battery Voltage ΔV</span>
                    <span className="font-mono font-bold text-rose-300">{params.sourceVoltageV.toFixed(1)} V</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={24}
                    step={0.5}
                    value={params.sourceVoltageV}
                    onChange={e => setParams(prev => ({ ...prev, sourceVoltageV: Number(e.target.value) }))}
                    className="w-full accent-rose-400"
                  />
                </label>
              ) : (
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300">Fixed Plate Charge Q</span>
                    <span className="font-mono font-bold text-rose-300">{params.isolatedChargeNc.toFixed(1)} nC</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={30}
                    step={0.5}
                    value={params.isolatedChargeNc}
                    onChange={e => setParams(prev => ({ ...prev, isolatedChargeNc: Number(e.target.value) }))}
                    className="w-full accent-rose-400"
                  />
                </label>
              )}

              {/* 3D Overlay Toggles */}
              <div className="space-y-1.5 pt-1 border-t border-slate-800/80">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  3D Visual Overlays
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { key: 'showFieldArrows' as const, label: 'Field Arrows' },
                    { key: 'showFringing' as const, label: 'Edge Fringing' },
                    { key: 'showGaussianPillbox' as const, label: 'Gauss Pillbox' },
                    { key: 'showChargeMarkers' as const, label: 'Surface ±Q' },
                  ].map(ov => {
                    const on = params[ov.key];
                    return (
                      <button
                        key={ov.key}
                        type="button"
                        onClick={() => setParams(prev => ({ ...prev, [ov.key]: !prev[ov.key] }))}
                        className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                          on
                            ? 'bg-sky-500/20 border-sky-400/50 text-sky-100'
                            : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {ov.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* MODE 2 CONTROLS: PARTICLE DEFLECTION PROJECTILE */}
          {params.mode === 'particle_deflection' && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'electron', label: 'Electron e⁻' },
                    { id: 'proton', label: 'Proton p⁺' },
                    { id: 'alpha', label: 'Alpha He²⁺' },
                  ] as { id: DeflectionParticleId; label: string }[]
                ).map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setParams(prev => ({ ...prev, particleId: p.id }))}
                    className={`py-1.5 px-1.5 rounded-lg border text-[10px] font-bold whitespace-nowrap ${
                      params.particleId === p.id
                        ? 'bg-sky-500/20 border-sky-400/60 text-sky-100'
                        : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Plate Voltage ΔV</span>
                  <span className="font-mono font-bold text-rose-300">{params.deflectVoltageV} V</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={600}
                  step={10}
                  value={params.deflectVoltageV}
                  onChange={e => setParams(prev => ({ ...prev, deflectVoltageV: Number(e.target.value) }))}
                  className="w-full accent-rose-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Launch Speed v₀</span>
                  <span className="font-mono font-bold text-sky-300">
                    {params.particleId === 'electron'
                      ? `${params.launchSpeedScaled.toFixed(1)}×10⁶ m/s`
                      : `${(params.launchSpeedScaled * 0.25).toFixed(2)}×10⁵ m/s`}
                  </span>
                </div>
                <input
                  type="range"
                  min={6}
                  max={24}
                  step={0.5}
                  value={params.launchSpeedScaled}
                  onChange={e => setParams(prev => ({ ...prev, launchSpeedScaled: Number(e.target.value) }))}
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Plate Separation d</span>
                  <span className="font-mono font-bold text-amber-300">{params.deflectSeparationCm.toFixed(1)} cm</span>
                </div>
                <input
                  type="range"
                  min={2.0}
                  max={8.0}
                  step={0.5}
                  value={params.deflectSeparationCm}
                  onChange={e => setParams(prev => ({ ...prev, deflectSeparationCm: Number(e.target.value) }))}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Plate Length L</span>
                  <span className="font-mono font-bold text-emerald-300">{params.deflectLengthCm.toFixed(1)} cm</span>
                </div>
                <input
                  type="range"
                  min={6.0}
                  max={16.0}
                  step={0.5}
                  value={params.deflectLengthCm}
                  onChange={e => setParams(prev => ({ ...prev, deflectLengthCm: Number(e.target.value) }))}
                  className="w-full accent-emerald-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Particle Flight Progress</span>
                  <span className="font-mono font-bold text-sky-200">{params.particleProgressPct.toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={params.particleProgressPct}
                  onChange={e => setParams(prev => ({ ...prev, particleProgressPct: Number(e.target.value) }))}
                  className="w-full accent-sky-400"
                />
              </label>
            </div>
          )}

          {/* MODE 3 CONTROLS: ENERGY & MECHANICAL WORK */}
          {params.mode === 'energy_work' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setParams(prev => ({ ...prev, energySubMode: 'charging_integral' }))}
                  className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-bold ${
                    params.energySubMode === 'charging_integral'
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                      : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Charging ∫V dq
                </button>
                <button
                  type="button"
                  onClick={() => setParams(prev => ({ ...prev, energySubMode: 'plate_pull' }))}
                  className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-bold ${
                    params.energySubMode === 'plate_pull'
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                      : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Mechanical Pull
                </button>
              </div>

              {params.energySubMode === 'charging_integral' ? (
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300">Charge Transferred q/Q</span>
                    <span className="font-mono font-bold text-amber-300">{params.chargeProgressPct.toFixed(0)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={params.chargeProgressPct}
                    onChange={e => setParams(prev => ({ ...prev, chargeProgressPct: Number(e.target.value) }))}
                    className="w-full accent-amber-400"
                  />
                </label>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setParams(prev => ({ ...prev, energyConstraint: 'isolated_const_q' }))}
                      className={`py-1.5 px-2 rounded-lg border text-[10px] font-bold ${
                        params.energyConstraint === 'isolated_const_q'
                          ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                          : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Isolated (Q const)
                    </button>
                    <button
                      type="button"
                      onClick={() => setParams(prev => ({ ...prev, energyConstraint: 'battery_const_v' }))}
                      className={`py-1.5 px-2 rounded-lg border text-[10px] font-bold ${
                        params.energyConstraint === 'battery_const_v'
                          ? 'bg-sky-500/20 border-sky-400/60 text-sky-100'
                          : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Battery (ΔV const)
                    </button>
                  </div>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-300">Separation Ratio d / d₀</span>
                      <span className="font-mono font-bold text-emerald-300">{params.pullFactor.toFixed(2)}×</span>
                    </div>
                    <input
                      type="range"
                      min={1.0}
                      max={3.0}
                      step={0.05}
                      value={params.pullFactor}
                      onChange={e => setParams(prev => ({ ...prev, pullFactor: Number(e.target.value) }))}
                      className="w-full accent-emerald-400"
                    />
                  </label>
                </>
              )}

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Base Capacitance C₀</span>
                  <span className="font-mono font-bold text-sky-300">{params.energyBaseCapNf.toFixed(1)} nF</span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={10.0}
                  step={0.5}
                  value={params.energyBaseCapNf}
                  onChange={e => setParams(prev => ({ ...prev, energyBaseCapNf: Number(e.target.value) }))}
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Base Potential ΔV₀</span>
                  <span className="font-mono font-bold text-rose-300">{params.energyBaseVoltageV.toFixed(0)} V</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={params.energyBaseVoltageV}
                  onChange={e => setParams(prev => ({ ...prev, energyBaseVoltageV: Number(e.target.value) }))}
                  className="w-full accent-rose-400"
                />
              </label>
            </div>
          )}

          {/* MODE 4 CONTROLS: 3 BOUNDARY STATEMENT GEOMETRIES */}
          {params.mode === 'geometries_boundary' && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'parallel', label: 'Parallel' },
                    { id: 'cylindrical', label: 'Coaxial Cyl' },
                    { id: 'spherical', label: 'Spherical' },
                  ] as { id: BoundaryGeometryId; label: string }[]
                ).map(g => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setParams(prev => ({ ...prev, geometryId: g.id }))}
                    className={`py-1.5 px-1.5 rounded-lg border text-[10px] font-bold whitespace-nowrap ${
                      params.geometryId === g.id
                        ? 'bg-sky-500/20 border-sky-400/60 text-sky-100'
                        : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Inner Radius a</span>
                  <span className="font-mono font-bold text-amber-300">{params.geomInnerRadiusMm} mm</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={18}
                  step={1}
                  value={params.geomInnerRadiusMm}
                  onChange={e => {
                    const nextA = Number(e.target.value);
                    setParams(prev => ({
                      ...prev,
                      geomInnerRadiusMm: nextA,
                      geomOuterRadiusMm: Math.max(prev.geomOuterRadiusMm, nextA + 4),
                    }));
                  }}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Outer Radius b</span>
                  <span className="font-mono font-bold text-sky-300">{params.geomOuterRadiusMm} mm</span>
                </div>
                <input
                  type="range"
                  min={Math.max(12, params.geomInnerRadiusMm + 4)}
                  max={40}
                  step={1}
                  value={params.geomOuterRadiusMm}
                  onChange={e => setParams(prev => ({ ...prev, geomOuterRadiusMm: Number(e.target.value) }))}
                  className="w-full accent-sky-400"
                />
              </label>

              {params.geometryId !== 'spherical' && (
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300">
                      {params.geometryId === 'cylindrical' ? 'Cylinder Length L' : 'Plate Length L'}
                    </span>
                    <span className="font-mono font-bold text-emerald-300">{params.geomLengthCm} cm</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={40}
                    step={1}
                    value={params.geomLengthCm}
                    onChange={e => setParams(prev => ({ ...prev, geomLengthCm: Number(e.target.value) }))}
                    className="w-full accent-emerald-400"
                  />
                </label>
              )}

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Dielectric κ</span>
                  <span className="font-mono font-bold text-sky-200">{params.geomKappa.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={6.0}
                  step={0.1}
                  value={params.geomKappa}
                  onChange={e => setParams(prev => ({ ...prev, geomKappa: Number(e.target.value) }))}
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Applied Voltage ΔV</span>
                  <span className="font-mono font-bold text-rose-300">{params.geomVoltageV} V</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={120}
                  step={5}
                  value={params.geomVoltageV}
                  onChange={e => setParams(prev => ({ ...prev, geomVoltageV: Number(e.target.value) }))}
                  className="w-full accent-rose-400"
                />
              </label>
            </div>
          )}
        </div>

        {/* Bottom Playback Controls */}
        <div className="px-3.5 py-2.5 border-t border-sky-400/15 bg-[var(--surface-canvas)] grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handlePlayToggle}
            className={`py-2 px-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-colors ${
              isPlaying
                ? 'bg-amber-400 text-slate-950'
                : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleStep}
            className="py-2 px-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
          >
            <StepForward className="w-3.5 h-3.5" />
            <span>Step</span>
          </button>
        </div>
      </aside>

      {/* Right AP Skills Analysis Panel */}
      <Capacitors103AnalysisPanel
        params={params}
        evaluation={evaluation}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onLoadPreset={handleLoadPreset}
      />

      {/* Bottom Live Insight Bar */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[740px] px-4 py-1.5 rounded-full bg-[var(--surface-elevated)]/92 border border-sky-400/25 shadow-xl flex items-center gap-2 text-[11px] text-slate-200">
        <Info className="w-3.5 h-3.5 text-sky-400 shrink-0" />
        <span className="truncate">{evaluation.insightSummary}</span>
      </div>

      {/* CED 10.3 Course Requirements Modal */}
      {showCedModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-[var(--surface-elevated)] border border-sky-400/35 shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-sky-400/20 flex items-center justify-between bg-[var(--surface-canvas)]">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-sky-400" />
                <h2 className="text-sm font-bold text-slate-100">
                  AP Physics C: E&amp;M — Topic 10.3 Capacitors
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close CED modal"
                onClick={() => setShowCedModal(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-slate-200">
              <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3.5 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  Learning Objective 10.3.A
                </div>
                <p className="text-slate-100 leading-relaxed">
                  Describe the physical properties of a parallel-plate capacitor, including capacitance, uniform electric field, charged-particle projectile motion, and stored electrostatic energy.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-[var(--surface-elevated)] border border-slate-800 p-3 space-y-1">
                  <div className="font-mono text-[10px] font-bold text-sky-300">10.3.A.1–2</div>
                  <p className="text-slate-300 leading-relaxed">
                    Equal and opposite plate charges (±Q) define C = Q/ΔV = κε₀A/d, depending solely on geometry and dielectric material.
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--surface-elevated)] border border-slate-800 p-3 space-y-1">
                  <div className="font-mono text-[10px] font-bold text-emerald-300">10.3.A.3</div>
                  <p className="text-slate-300 leading-relaxed">
                    Uniform interior field E = Q/(ε₀A) (except near edges) gives charged particles constant acceleration and parabolic projectile motion.
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--surface-elevated)] border border-slate-800 p-3 space-y-1">
                  <div className="font-mono text-[10px] font-bold text-amber-300">10.3.A.4–5</div>
                  <p className="text-slate-300 leading-relaxed">
                    Stored energy U_C = ½QΔV equals the external work required to separate charge on the capacitor plates.
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-3 text-[11px] text-amber-100">
                <span className="font-bold text-amber-300">Boundary Statement: </span>
                Quantitative analysis covers parallel-plate, coaxial cylindrical, and concentric spherical capacitors.
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-[11px]">
                <span className="text-slate-400">Suggested AP Skills Integrated:</span>
                <span className="font-mono font-bold text-sky-300">1.C · 2.A · 2.D · 3.B</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Capacitors103Workbench;
