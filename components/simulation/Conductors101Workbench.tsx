'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  Info,
  Layers,
  Magnet,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sliders,
  Sparkles,
  StepForward,
  X,
  Zap,
} from 'lucide-react';
import {
  Conductors101Mode,
  Conductors101Params,
  DEFAULT_CONDUCTORS101_PARAMS,
  clamp101,
  evaluateConductors101,
} from '@/lib/physics/conductors-10-1';
import MathFormula from '@/components/ui/MathFormula';
import Conductors101Viewport from './conductors101/Conductors101Viewport';
import Conductors101AnalysisPanel, { AnalysisTab101 } from './conductors101/Conductors101AnalysisPanel';

interface Conductors101WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
  onToast?: (msg: string) => void;
}

const MODE_META: Array<{
  id: Conductors101Mode;
  short: string;
  ek: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'equilibrium_relaxation', short: 'Equilibrium', ek: '10.1.A.1–5', icon: Zap },
  { id: 'curvature_density', short: 'Sharp & Spheres', ek: '10.1.A.3.iii', icon: Sparkles },
  { id: 'external_polarization', short: 'Polarization', ek: '10.1.A.6', icon: Magnet },
  { id: 'faraday_shielding', short: 'Faraday Shield', ek: '10.1.A.7', icon: Shield },
];

export const Conductors101Workbench: React.FC<Conductors101WorkbenchProps> = ({
  externalViewMode,
  onToast,
}) => {
  const [params, setParams] = useState<Conductors101Params>(DEFAULT_CONDUCTORS101_PARAMS);
  const [activeTab, setActiveTab] = useState<AnalysisTab101>('charts');
  const [isPlaying, setIsPlaying] = useState(false);

  useSceneSnapshotBridge(
    'conductors101',
    () => ({ params, activeTab, isPlaying }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
      if (typeof saved.activeTab === 'string') setActiveTab(() => saved.activeTab as typeof activeTab);
      if (typeof saved.isPlaying === 'boolean') setIsPlaying(saved.isPlaying);
    }
  );
  const [showCedModal, setShowCedModal] = useState(false);

  const viewMode: '3d' | '2d' = externalViewMode ?? '3d';
  const evaluation = useMemo(() => evaluateConductors101(params), [params]);

  const updateParams = useCallback((patch: Partial<Conductors101Params>) => {
    setParams(prev => ({ ...prev, ...patch }));
  }, []);

  const handleModeSwitch = useCallback((mode: Conductors101Mode) => {
    setIsPlaying(false);
    setParams(prev => ({ ...prev, mode }));
  }, []);

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    setParams(prev => ({
      ...DEFAULT_CONDUCTORS101_PARAMS,
      mode: prev.mode,
    }));
    onToast?.('Reset Topic 10.1 Electrostatics with Conductors controls.');
  }, [onToast]);

  const handleStep = useCallback(() => {
    setIsPlaying(false);
    setParams(prev => {
      if (prev.mode === 'equilibrium_relaxation') {
        const nextPct = prev.eqRelaxationPct >= 100 ? 0 : clamp101(prev.eqRelaxationPct + 12.5, 0, 100);
        return { ...prev, eqRelaxationPct: nextPct };
      }
      if (prev.mode === 'curvature_density') {
        if (prev.curvSubMode === 'pear_conductor') {
          const nextSharp = prev.curvSharpness >= 4.9 ? 1.6 : clamp101(prev.curvSharpness + 0.5, 1.5, 5.0);
          return { ...prev, curvSharpness: nextSharp };
        }
        return { ...prev, curvWireConnected: !prev.curvWireConnected };
      }
      if (prev.mode === 'external_polarization') {
        const nextE = prev.polarExtFieldKVPerM >= 11.5 ? -10 : clamp101(prev.polarExtFieldKVPerM + 2.5, -12, 12);
        return { ...prev, polarExtFieldKVPerM: nextE };
      }
      const nextProbe = prev.shieldProbeRM >= 2.0 ? 0.2 : clamp101(prev.shieldProbeRM + 0.22, 0.16, 2.15);
      return { ...prev, shieldProbeRM: nextProbe };
    });
  }, []);

  // Real-time animation playback loop (throttled smoothly at 30 Hz)
  useEffect(() => {
    if (!isPlaying) return;
    let lastTime = performance.now();
    let timerId = 0;

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.06, (now - lastTime) / 1000);
      lastTime = now;

      setParams(prev => {
        if (prev.mode === 'equilibrium_relaxation') {
          const next = prev.eqRelaxationPct + dt * 42;
          if (next >= 100) {
            setIsPlaying(false);
            return { ...prev, eqRelaxationPct: 100 };
          }
          return { ...prev, eqRelaxationPct: next };
        }
        if (prev.mode === 'curvature_density') {
          if (prev.curvSubMode === 'pear_conductor') {
            const next = prev.curvSharpness + dt * 1.1;
            return { ...prev, curvSharpness: next > 5.0 ? 1.5 : next };
          }
          const nextR1 = prev.curvR1M + dt * 0.25;
          return { ...prev, curvR1M: nextR1 > 0.88 ? 0.28 : nextR1 };
        }
        if (prev.mode === 'external_polarization') {
          const nextE = prev.polarExtFieldKVPerM + dt * 5.2;
          return { ...prev, polarExtFieldKVPerM: nextE > 12 ? -12 : nextE };
        }
        // Faraday shield: sweep probe smoothly through Cavity -> Metal Wall -> Exterior
        const nextProbe = prev.shieldProbeRM + dt * 0.52;
        return { ...prev, shieldProbeRM: nextProbe > 2.15 ? 0.18 : nextProbe };
      });

      timerId = window.setTimeout(tick, 33);
    };

    timerId = window.setTimeout(tick, 33);
    return () => window.clearTimeout(timerId);
  }, [isPlaying]);

  const handleTogglePlay = useCallback(() => {
    setParams(prev => {
      if (!isPlaying && prev.mode === 'equilibrium_relaxation' && prev.eqRelaxationPct >= 99) {
        return { ...prev, eqRelaxationPct: 0 };
      }
      return prev;
    });
    setIsPlaying(p => !p);
  }, [isPlaying]);

  const handleApplyPreset = useCallback(
    (patch: Partial<Conductors101Params>, note: string) => {
      setIsPlaying(false);
      setParams(prev => ({ ...prev, ...patch }));
      onToast?.(note);
    },
    [onToast],
  );

  return (
    <div
      data-testid="conductors101-workbench"
      data-mode={params.mode}
      className="relative w-full h-screen overflow-hidden bg-[var(--surface-canvas)] text-slate-100 select-none"
    >
      {/* Full-Bleed 3D / 2D Interactive Conductor Stage */}
      <div className="absolute inset-0 z-0">
        <Conductors101Viewport params={params} evaluation={evaluation} viewMode={viewMode} />
      </div>

      {/* Top-Center Header Pill (Strictly positioned below global top nav bar at top-[72px]) */}
      <div className="pointer-events-auto fixed top-[72px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-full bg-[var(--surface-elevated)]/95 border border-sky-400/25 shadow-[0_10px_30px_rgba(2,6,23,0.65)]">
        <span className="px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/35 text-[10px] font-bold tracking-wider text-sky-300 uppercase whitespace-nowrap">
          Topic 10.1
        </span>
        <span className="text-xs font-bold text-slate-100 whitespace-nowrap">
          Electrostatics with Conductors
        </span>
        <span className="hidden xl:inline-flex items-center text-[11px] text-sky-200 border-l border-slate-700 pl-3 whitespace-nowrap">
          <MathFormula formulaKey="sim-conductors101-header" />
        </span>
        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-800/90 hover:bg-sky-500/20 border border-sky-400/30 text-[10.5px] font-semibold text-sky-200 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-3 h-3" />
          <span>CED 10.1</span>
        </button>
      </div>

      {/* Left Control Dock (w-[304px]) */}
      <aside
        aria-label="Topic 10.1 Conductor Controls"
        className="pointer-events-auto fixed top-[74px] left-4 bottom-16 w-[304px] z-20 flex flex-col rounded-2xl bg-[var(--surface-elevated)]/95 border border-sky-400/20 shadow-[0_18px_50px_rgba(2,6,23,0.7)] overflow-hidden"
      >
        <div className="flex items-center gap-2.5 px-3.5 py-2.5 border-b border-sky-400/15 bg-[var(--surface-canvas)]">
          <Sliders className="w-4 h-4 text-sky-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-100 leading-tight">10.1 Conductor Controls</div>
            <div className="text-[10px] font-mono text-sky-300/90">
              {MODE_META.find(m => m.id === params.mode)?.ek ?? '10.1.A'}
            </div>
          </div>
        </div>

        {/* Scrollable Controls Content */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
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
                  className={`flex flex-col items-start gap-0.5 px-2.5 py-2 rounded-xl border text-left transition-colors ${
                    active
                      ? 'bg-sky-500/18 border-sky-400/70 text-sky-100'
                      : 'bg-[var(--surface-elevated)] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5 w-full">
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-sky-300' : 'text-slate-400'}`} />
                    <span className="text-[11px] font-semibold truncate">{m.short}</span>
                  </div>
                  <span className="text-[9.5px] font-mono text-sky-300/80 pl-5">{m.ek}</span>
                </button>
              );
            })}
          </div>

          {/* MODE 1 CONTROLS: EQUILIBRIUM & RELAXATION */}
          {params.mode === 'equilibrium_relaxation' && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => updateParams({ eqChargeMicroC: 6.0, eqRelaxationPct: 100, eqProbeRM: 0.4 })}
                  className={`py-1.5 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                    params.eqChargeMicroC > 0 && params.eqRelaxationPct >= 99
                      ? 'bg-rose-500/20 border-rose-400/60 text-rose-200'
                      : 'bg-[var(--surface-elevated)] border-slate-700/80 text-slate-300 hover:border-rose-400/40'
                  }`}
                >
                  +Q Deficit
                </button>
                <button
                  type="button"
                  onClick={() => updateParams({ eqChargeMicroC: -6.0, eqRelaxationPct: 100, eqProbeRM: 0.4 })}
                  className={`py-1.5 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                    params.eqChargeMicroC < 0 && params.eqRelaxationPct >= 99
                      ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                      : 'bg-[var(--surface-elevated)] border-slate-700/80 text-slate-300 hover:border-sky-400/40'
                  }`}
                >
                  −Q Electrons
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateParams({ eqRelaxationPct: 0, eqProbeRM: 0.45 });
                    setIsPlaying(true);
                  }}
                  className="py-1.5 rounded-lg border bg-amber-500/15 border-amber-400/50 text-amber-200 hover:bg-amber-500/25 text-[10.5px] font-semibold transition-colors"
                >
                  Relax 0→100%
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Net Excess Charge Q</span>
                  <span className="font-mono font-bold text-rose-300">
                    {params.eqChargeMicroC >= 0 ? '+' : ''}
                    {params.eqChargeMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-10}
                  max={10}
                  step={0.5}
                  value={params.eqChargeMicroC}
                  onChange={e => updateParams({ eqChargeMicroC: parseFloat(e.target.value) })}
                  className="w-full accent-rose-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Conductor Radius R</span>
                  <span className="font-mono font-bold text-sky-300">{params.eqRadiusM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={0.45}
                  max={1.15}
                  step={0.05}
                  value={params.eqRadiusM}
                  onChange={e => updateParams({ eqRadiusM: parseFloat(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Relaxation Time-Lapse</span>
                  <span className="font-mono font-bold text-amber-300">{params.eqRelaxationPct.toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={params.eqRelaxationPct}
                  onChange={e => updateParams({ eqRelaxationPct: parseFloat(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Probe Radius r</span>
                  <span className="font-mono font-bold text-emerald-300">{params.eqProbeRM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={2.2}
                  step={0.05}
                  value={params.eqProbeRM}
                  onChange={e => updateParams({ eqProbeRM: parseFloat(e.target.value) })}
                  className="w-full accent-emerald-400"
                />
              </div>

              <button
                type="button"
                onClick={() => updateParams({ eqCutaway: !params.eqCutaway })}
                className={`w-full py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                  params.eqCutaway
                    ? 'bg-sky-500/18 border-sky-400/55 text-sky-200'
                    : 'bg-[var(--surface-elevated)] border-slate-700 text-slate-400'
                }`}
              >
                {params.eqCutaway ? 'Cutaway Interior: ON (Inspect E_in = 0)' : 'Cutaway Interior: OFF'}
              </button>
            </div>
          )}

          {/* MODE 2 CONTROLS: CURVATURE & CONNECTED SPHERES */}
          {params.mode === 'curvature_density' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => updateParams({ curvSubMode: 'pear_conductor' })}
                  className={`py-1.5 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                    params.curvSubMode === 'pear_conductor'
                      ? 'bg-sky-500/20 border-sky-400/65 text-sky-100'
                      : 'bg-[var(--surface-elevated)] border-slate-700/80 text-slate-300'
                  }`}
                >
                  Sharp Pear Body
                </button>
                <button
                  type="button"
                  onClick={() => updateParams({ curvSubMode: 'connected_spheres' })}
                  className={`py-1.5 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                    params.curvSubMode === 'connected_spheres'
                      ? 'bg-amber-500/20 border-amber-400/65 text-amber-100'
                      : 'bg-[var(--surface-elevated)] border-slate-700/80 text-slate-300'
                  }`}
                >
                  2 Wired Spheres
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Total Charge Q_tot</span>
                  <span className="font-mono font-bold text-rose-300">
                    {params.curvTotalQMicroC >= 0 ? '+' : ''}
                    {params.curvTotalQMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={params.curvTotalQMicroC}
                  onChange={e => updateParams({ curvTotalQMicroC: parseFloat(e.target.value) })}
                  className="w-full accent-rose-400"
                />
              </div>

              {params.curvSubMode === 'pear_conductor' ? (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300">Tip Sharpness (R_blunt / R_tip)</span>
                    <span className="font-mono font-bold text-amber-300">{params.curvSharpness.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min={1.5}
                    max={5.0}
                    step={0.1}
                    value={params.curvSharpness}
                    onChange={e => updateParams({ curvSharpness: parseFloat(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </div>
              ) : (
                <>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-300">Left Sphere Radius R₁</span>
                      <span className="font-mono font-bold text-sky-300">{params.curvR1M.toFixed(2)} m</span>
                    </div>
                    <input
                      type="range"
                      min={0.25}
                      max={0.9}
                      step={0.05}
                      value={params.curvR1M}
                      onChange={e => updateParams({ curvR1M: parseFloat(e.target.value) })}
                      className="w-full accent-sky-400"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-300">Right Sphere Radius R₂</span>
                      <span className="font-mono font-bold text-rose-300">{params.curvR2M.toFixed(2)} m</span>
                    </div>
                    <input
                      type="range"
                      min={0.25}
                      max={0.9}
                      step={0.05}
                      value={params.curvR2M}
                      onChange={e => updateParams({ curvR2M: parseFloat(e.target.value) })}
                      className="w-full accent-rose-400"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => updateParams({ curvWireConnected: !params.curvWireConnected })}
                    className={`w-full py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                      params.curvWireConnected
                        ? 'bg-emerald-500/18 border-emerald-400/55 text-emerald-200'
                        : 'bg-rose-500/15 border-rose-400/50 text-rose-200'
                    }`}
                  >
                    {params.curvWireConnected ? 'Conducting Wire: CONNECTED (V₁ = V₂)' : 'Conducting Wire: OPEN (Equal Split)'}
                  </button>
                </>
              )}
            </div>
          )}

          {/* MODE 3 CONTROLS: POLARIZATION IN EXTERNAL FIELD */}
          {params.mode === 'external_polarization' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => updateParams({ polarGeometry: 'sphere' })}
                  className={`py-1.5 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                    params.polarGeometry === 'sphere'
                      ? 'bg-sky-500/20 border-sky-400/65 text-sky-100'
                      : 'bg-[var(--surface-elevated)] border-slate-700/80 text-slate-300'
                  }`}
                >
                  Conducting Sphere
                </button>
                <button
                  type="button"
                  onClick={() => updateParams({ polarGeometry: 'slab' })}
                  className={`py-1.5 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                    params.polarGeometry === 'slab'
                      ? 'bg-sky-500/20 border-sky-400/65 text-sky-100'
                      : 'bg-[var(--surface-elevated)] border-slate-700/80 text-slate-300'
                  }`}
                >
                  Conducting Slab
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">External Field E_ext</span>
                  <span className="font-mono font-bold text-sky-300">
                    {params.polarExtFieldKVPerM >= 0 ? '+' : ''}
                    {params.polarExtFieldKVPerM.toFixed(1)} kV/m
                  </span>
                </div>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={params.polarExtFieldKVPerM}
                  onChange={e => updateParams({ polarExtFieldKVPerM: parseFloat(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Net Charge on Conductor Q</span>
                  <span className="font-mono font-bold text-amber-300">
                    {params.polarNetQMicroC >= 0 ? '+' : ''}
                    {params.polarNetQMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-6}
                  max={6}
                  step={0.5}
                  value={params.polarNetQMicroC}
                  onChange={e => updateParams({ polarNetQMicroC: parseFloat(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </div>

              <button
                type="button"
                onClick={() => updateParams({ polarShowDecomp: !params.polarShowDecomp })}
                className={`w-full py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                  params.polarShowDecomp
                    ? 'bg-emerald-500/18 border-emerald-400/55 text-emerald-200'
                    : 'bg-[var(--surface-elevated)] border-slate-700 text-slate-400'
                }`}
              >
                {params.polarShowDecomp ? 'Interior E_ext + E_ind = 0: SHOWN' : 'Interior E_ext + E_ind = 0: HIDDEN'}
              </button>
            </div>
          )}

          {/* MODE 4 CONTROLS: FARADAY CAGE & HOLLOW SHELL */}
          {params.mode === 'faraday_shielding' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updateParams({
                      shieldCavityQMicroC: 0,
                      shieldShellQMicroC: 0,
                      shieldExtFieldKVPerM: 12,
                      shieldProbeRM: 0.28,
                    })
                  }
                  className={`py-1.5 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                    Math.abs(params.shieldCavityQMicroC) < 0.05 && params.shieldExtFieldKVPerM > 1
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                      : 'bg-[var(--surface-elevated)] border-slate-700/80 text-slate-300'
                  }`}
                >
                  Pure Faraday Cage
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateParams({
                      shieldCavityQMicroC: 3.0,
                      shieldShellQMicroC: 2.0,
                      shieldExtFieldKVPerM: 0,
                      shieldProbeRM: 0.82,
                    })
                  }
                  className={`py-1.5 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                    Math.abs(params.shieldCavityQMicroC) >= 0.5
                      ? 'bg-rose-500/20 border-rose-400/60 text-rose-200'
                      : 'bg-[var(--surface-elevated)] border-slate-700/80 text-slate-300'
                  }`}
                >
                  Cavity Charge +q
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">External Field E_ext</span>
                  <span className="font-mono font-bold text-sky-300">{params.shieldExtFieldKVPerM.toFixed(1)} kV/m</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={12}
                  step={0.5}
                  value={params.shieldExtFieldKVPerM}
                  onChange={e => updateParams({ shieldExtFieldKVPerM: parseFloat(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Cavity Charge q_cav</span>
                  <span className="font-mono font-bold text-rose-300">
                    {params.shieldCavityQMicroC >= 0 ? '+' : ''}
                    {params.shieldCavityQMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-6}
                  max={6}
                  step={0.5}
                  value={params.shieldCavityQMicroC}
                  onChange={e => updateParams({ shieldCavityQMicroC: parseFloat(e.target.value) })}
                  className="w-full accent-rose-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Net Shell Charge Q_shell</span>
                  <span className="font-mono font-bold text-amber-300">
                    {params.shieldShellQMicroC >= 0 ? '+' : ''}
                    {params.shieldShellQMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-6}
                  max={6}
                  step={0.5}
                  value={params.shieldShellQMicroC}
                  onChange={e => updateParams({ shieldShellQMicroC: parseFloat(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Probe Radius r</span>
                  <span className="font-mono font-bold text-emerald-300">{params.shieldProbeRM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={0.18}
                  max={2.15}
                  step={0.04}
                  value={params.shieldProbeRM}
                  onChange={e => updateParams({ shieldProbeRM: parseFloat(e.target.value) })}
                  className="w-full accent-emerald-400"
                />
              </div>
            </div>
          )}

          {/* Shared 3D Visual Overlays */}
          <div className="pt-2 border-t border-slate-800/90 space-y-2">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <Layers className="w-3.5 h-3.5 text-sky-400" />
              <span>3D Visual Overlays</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { key: 'showFieldVectors', label: 'E⊥ Field Arrows' },
                  { key: 'showChargeCarriers', label: 'Surface Charges' },
                  { key: 'showEquipotentials', label: 'Equipotentials' },
                  { key: 'showGaussianShell', label: 'Gaussian Shell' },
                ] as const
              ).map(ov => {
                const on = params[ov.key];
                return (
                  <button
                    key={ov.key}
                    type="button"
                    onClick={() => updateParams({ [ov.key]: !on })}
                    className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                      on
                        ? 'bg-sky-500/18 border-sky-400/55 text-sky-200'
                        : 'bg-[var(--surface-elevated)] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {ov.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Transport Controls */}
        <div className="grid grid-cols-3 gap-1.5 px-3 py-2.5 border-t border-sky-400/15 bg-[var(--surface-canvas)]">
          <button
            type="button"
            onClick={handleTogglePlay}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl font-semibold text-xs transition-colors ${
              isPlaying
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleStep}
            className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 font-semibold text-xs transition-colors"
          >
            <StepForward className="w-3.5 h-3.5" />
            <span>Step</span>
          </button>
        </div>
      </aside>

      {/* Right AP Analysis Panel (w-[348px]) */}
      <Conductors101AnalysisPanel
        params={params}
        evaluation={evaluation}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Live Insight Strip */}
      <div className="pointer-events-auto fixed bottom-3 left-1/2 -translate-x-1/2 max-w-[760px] z-20 flex items-center gap-2.5 px-4 py-2 rounded-full bg-[var(--surface-elevated)]/95 border border-sky-400/25 shadow-lg">
        <Compass className="w-4 h-4 text-sky-400 shrink-0" />
        <span className="text-[11px] text-slate-200 truncate">{evaluation.insight}</span>
      </div>

      {/* CED 10.1 Curriculum Alignment Modal */}
      {showCedModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="AP Physics C Topic 10.1 Course Requirements"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
        >
          <div className="w-full max-w-2xl rounded-2xl bg-[var(--surface-elevated)] border border-sky-400/35 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-sky-400/20 bg-[var(--surface-canvas)]">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-sky-400" />
                <h2 className="text-sm font-bold text-slate-100">
                  AP Physics C: E&amp;M — Topic 10.1 Electrostatics with Conductors
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                aria-label="Close CED 10.1 Reference"
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs text-slate-200 max-h-[75vh] overflow-y-auto">
              <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-1">
                  Learning Objective 10.1.A
                </div>
                <p className="text-slate-100 font-medium">
                  Describe the charge distribution within a conductor.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-[var(--surface-elevated)] border border-slate-800 p-3 space-y-1">
                  <div className="font-mono text-[10px] text-sky-300">10.1.A.1 &amp; 10.1.A.2</div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Ideal conductors allow electrons to move freely. Mutual repulsion forces excess electrons (−Q) or electron deficiency (+Q) entirely onto the outer surface.
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--surface-elevated)] border border-slate-800 p-3 space-y-1">
                  <div className="font-mono text-[10px] text-amber-300">10.1.A.3.i–iii</div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Equilibrium is reached almost instantaneously (~10⁻¹⁸ s). The entire conductor becomes an equipotential surface, with higher charge density σ at sharp points or edges.
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--surface-elevated)] border border-slate-800 p-3 space-y-1">
                  <div className="font-mono text-[10px] text-emerald-300">10.1.A.4 &amp; 10.1.A.5</div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    There is zero net charge and zero electric field inside the conductor (E_in = 0). Just outside the surface, the electric field is strictly perpendicular (E⊥ = |σ|/ε₀).
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--surface-elevated)] border border-slate-800 p-3 space-y-1">
                  <div className="font-mono text-[10px] text-rose-300">10.1.A.6 &amp; 10.1.A.7</div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    External fields polarize conductors so E_ind = −E_ext preserves an equipotential interior. Closed conducting shells create Faraday-shielded regions free of external electric fields.
                  </p>
                </div>
              </div>
              <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3 flex items-center justify-between">
                <span className="text-[11px] text-slate-300">Suggested AP Skills Integrated:</span>
                <span className="font-mono text-[11px] font-bold text-sky-300">1.A · 2.C · 3.B · 3.C</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Conductors101Workbench;
