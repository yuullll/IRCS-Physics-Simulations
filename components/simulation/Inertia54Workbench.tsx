'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useState } from 'react';
import {
  Axis3d,
  BookOpen,
  CircleDot,
  Disc,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Sigma,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_INERTIA54_PARAMS,
  computeInertia54State,
  type DiscreteMassItem,
  type Inertia54Mode,
  type Inertia54Params,
  type ParallelAxisShape,
  type RodDensityProfile,
} from '@/lib/physics/rotational-inertia-5-4';
import { Inertia54Viewport } from './inertia54/Inertia54Viewport';
import { Inertia54AnalysisPanel } from './inertia54/Inertia54AnalysisPanel';

export interface Inertia54WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

export function Inertia54Workbench({
  externalViewMode = '3d',
}: Inertia54WorkbenchProps) {
  const [params, setParams] = useState<Inertia54Params>(DEFAULT_INERTIA54_PARAMS);
  const [selectedMassIdx, setSelectedMassIdx] = useState<0 | 1 | 2>(1);

  useSceneSnapshotBridge(
    'inertia54',
    () => ({ params, selectedMassIdx }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
      if (typeof saved.selectedMassIdx === 'number' && Number.isFinite(saved.selectedMassIdx)) setSelectedMassIdx(Math.max(0, Math.min(2, Math.round(saved.selectedMassIdx))) as 0 | 1 | 2);
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetSpinNonce, setResetSpinNonce] = useState<number>(0);

  const result = useMemo(() => computeInertia54State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof Inertia54Params>(key: K, value: Inertia54Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<Inertia54Params>) => {
    setResetSpinNonce((n) => n + 1);
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const updateDiscreteMass = useCallback(
    <K extends keyof DiscreteMassItem>(
      index: 0 | 1 | 2,
      key: K,
      value: DiscreteMassItem[K],
    ) => {
      setParams((prev) => {
        const next: [DiscreteMassItem, DiscreteMassItem, DiscreteMassItem] = [
          { ...prev.masses[0] },
          { ...prev.masses[1] },
          { ...prev.masses[2] },
        ];
        next[index] = { ...next[index], [key]: value };
        return { ...prev, masses: next };
      });
    },
    [],
  );

  const modeButtons: Array<{ id: Inertia54Mode; label: string; icon: React.ReactNode }> = [
    { id: 'discrete_system', label: 'Discrete Σmr²', icon: <Orbit className="w-3.5 h-3.5" /> },
    { id: 'rod_integral', label: 'Rod ∫r²dm', icon: <Sigma className="w-3.5 h-3.5" /> },
    { id: 'coaxial_rings', label: 'Disk & Hoop', icon: <Disc className="w-3.5 h-3.5" /> },
    { id: 'parallel_axis', label: 'Parallel Axis', icon: <Axis3d className="w-3.5 h-3.5" /> },
  ];

  const activeMass = params.masses[selectedMassIdx];

  const bottomInsight =
    params.mode === 'discrete_system'
      ? `EK 5.4.A.2–3: I_tot = Σmᵢrᵢ² = ${result.discrete.totalInertiaKgM2.toFixed(2)} kg·m²; larger r² resists spin (α = ${result.discrete.angularAccelRadS2.toFixed(2)} rad/s²).`
      : params.mode === 'rod_integral'
      ? `EK 5.4.A.4: Thin rod ∫r²dm = ${result.rod.exactInertiaKgM2.toFixed(3)} kg·m² (${result.rod.dimensionlessFactor.toFixed(3)}ML²); ${params.rodSlicesN}-slice err ${result.rod.riemannErrorPercent.toFixed(2)}%.`
      : params.mode === 'coaxial_rings'
      ? `Boundary 5.4: Same M & R₂ ⇒ Hoop MR² (${result.coaxial.hoopInertiaKgM2.toFixed(2)}) = 2× Solid Disk ½MR² (${result.coaxial.diskInertiaKgM2.toFixed(2)}).`
      : result.parallel.isAtMinimum
      ? `EK 5.4.B.1: Axis passes through CM (d = 0) ⇒ global minimum I_min = I_cm = ${result.parallel.icmKgM2.toFixed(2)} kg·m².`
      : `EK 5.4.B.2: I' = I_cm + Md² = ${result.parallel.icmKgM2.toFixed(2)} + ${result.parallel.shiftMd2KgM2.toFixed(2)} = ${result.parallel.iParallelKgM2.toFixed(2)} kg·m² (${result.parallel.ratioToIcm.toFixed(2)}× I_cm).`;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)] select-none">
      {/* Full-Bleed 3D / 2D WebGL Viewport */}
      <Inertia54Viewport
        params={params}
        result={result}
        viewMode={externalViewMode}
        resetSpinNonce={resetSpinNonce}
      />

      {/* Top Center Topic 5.4 Equation & CED Badge */}
      <div
        data-testid="inertia54-header-badge"
        className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/92 border border-emerald-500/30 shadow-xl"
      >
        <div className="flex items-center gap-2">
          <CircleDot className="w-4 h-4 text-emerald-400" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-emerald-300">
            Topic 5.4 • Rotational Inertia
          </span>
        </div>
        <div className="h-4 w-px bg-emerald-500/25" />
        <MathFormula formulaKey="sim-inertia54-header" className="text-emerald-100 text-xs" />
        <button
          type="button"
          data-testid="inertia54-ced-btn"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/25 transition-colors"
        >
          <BookOpen className="w-3 h-3" />
          CED 5.4
        </button>
      </div>

      {/* Left Controls Dock */}
      <aside
        data-testid="inertia54-controls-dock"
        className="fixed left-4 top-[68px] bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/92 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
      >
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {/* Mode Selector (2x2) */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-emerald-300/85">
              Interactive Apparatus
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {modeButtons.map((mb) => {
                const active = params.mode === mb.id;
                return (
                  <button
                    key={mb.id}
                    type="button"
                    data-testid={`inertia54-mode-${mb.id}`}
                    onClick={() => {
                      setResetSpinNonce((n) => n + 1);
                      setParams((prev) => ({ ...prev, mode: mb.id, isPlaying: false }));
                    }}
                    className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-emerald-500/22 border-emerald-400 text-emerald-50 shadow-sm'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/45 hover:text-emerald-50'
                    }`}
                  >
                    <span className="text-emerald-300">{mb.icon}</span>
                    <span className="truncate">{mb.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Telemetry Readouts (2x2 Tabular Grid) */}
          <div className="grid grid-cols-2 gap-1.5">
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] px-2.5 py-1.5">
              <div className="text-[9.5px] font-mono text-emerald-300/80">
                {params.mode === 'parallel_axis' ? "Parallel I'" : 'Inertia I'}
              </div>
              <div
                data-testid="inertia54-i-readout"
                className="text-[13px] font-mono font-bold text-amber-300 tabular-nums"
              >
                {result.activeInertiaKgM2.toFixed(2)} kg·m²
              </div>
            </div>
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] px-2.5 py-1.5">
              <div className="text-[9.5px] font-mono text-emerald-300/80">Angular Accel α</div>
              <div
                data-testid="inertia54-alpha-readout"
                className="text-[13px] font-mono font-bold text-emerald-300 tabular-nums"
              >
                {result.activeAngularAccelRadS2.toFixed(2)} rad/s²
              </div>
            </div>
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] px-2.5 py-1.5">
              <div className="text-[9.5px] font-mono text-emerald-300/80">Total Mass M</div>
              <div className="text-[12.5px] font-mono font-bold text-sky-300 tabular-nums">
                {result.activeMassKg.toFixed(2)} kg
              </div>
            </div>
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] px-2.5 py-1.5">
              <div className="text-[9.5px] font-mono text-emerald-300/80">
                {params.mode === 'parallel_axis' ? 'Ratio I′/I_cm' : 'Gyration r_g'}
              </div>
              <div className="text-[12.5px] font-mono font-bold text-violet-300 tabular-nums">
                {params.mode === 'parallel_axis'
                  ? `${result.parallel.ratioToIcm.toFixed(2)}×`
                  : `${result.radiusOfGyrationM.toFixed(2)} m`}
              </div>
            </div>
          </div>

          {/* Spin Resistance Test Strip (Shared Across Modes) */}
          <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/85">
                Spin Resistance Test
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  data-testid="inertia54-play-toggle"
                  onClick={() => updateParam('isPlaying', !params.isPlaying)}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-mono ${
                    params.isPlaying
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                      : 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                  }`}
                >
                  {params.isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  {params.isPlaying ? 'Pause' : 'Spin'}
                </button>
                <button
                  type="button"
                  data-testid="inertia54-reset-spin"
                  onClick={() => {
                    updateParam('isPlaying', false);
                    setResetSpinNonce((n) => n + 1);
                  }}
                  className="p-1 rounded border border-emerald-500/25 bg-[var(--surface-canvas)] text-emerald-200 hover:border-emerald-400/55"
                  aria-label="Reset spin angle"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            </div>

            <div className="space-y-0.5">
              <div className="flex justify-between text-[10px] font-mono tabular-nums">
                <span className="text-amber-300">Applied Torque τ</span>
                <span>{params.appliedTorqueNm.toFixed(1)} N·m</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={12.0}
                step={0.5}
                value={params.appliedTorqueNm}
                onChange={(e) => updateParam('appliedTorqueNm', Number(e.target.value))}
                className="w-full accent-amber-400 h-1.5 cursor-pointer"
                aria-label="Applied torque in newton meters"
              />
            </div>
          </div>

          {/* MODE 1: Discrete Masses Σmr² Controls */}
          {params.mode === 'discrete_system' && (
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/85">
                Point Masses on Rigid Frame
              </div>

              <div className="grid grid-cols-3 gap-1">
                {params.masses.map((m, idx) => {
                  const i = idx as 0 | 1 | 2;
                  const active = selectedMassIdx === i;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMassIdx(i)}
                      className={`py-1 rounded border text-[10.5px] font-mono font-bold transition-colors ${
                        active
                          ? 'bg-emerald-500/22 border-emerald-400 text-white'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75'
                      }`}
                      style={active ? { borderColor: m.color, color: m.color } : undefined}
                    >
                      {m.label} ({m.massKg.toFixed(1)}kg)
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10.5px] font-mono tabular-nums">
                  <span className="text-sky-300">Mass {activeMass.label}</span>
                  <span>{activeMass.massKg.toFixed(1)} kg</span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={5.0}
                  step={0.2}
                  value={activeMass.massKg}
                  onChange={(e) => updateDiscreteMass(selectedMassIdx, 'massKg', Number(e.target.value))}
                  className="w-full accent-sky-400 h-1.5 cursor-pointer"
                  aria-label="Selected discrete mass"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10.5px] font-mono tabular-nums">
                  <span className="text-emerald-300">Radius r ({activeMass.label})</span>
                  <span>{activeMass.radiusM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={2.0}
                  step={0.05}
                  value={activeMass.radiusM}
                  onChange={(e) => updateDiscreteMass(selectedMassIdx, 'radiusM', Number(e.target.value))}
                  className="w-full accent-emerald-400 h-1.5 cursor-pointer"
                  aria-label="Selected discrete mass radius"
                />
              </div>

              <div className="grid grid-cols-2 gap-1 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    handleApplyPreset({
                      masses: [
                        { id: 'm1', label: 'm₁', color: '#38bdf8', massKg: 2.0, radiusM: 0.6, angleDeg: 0 },
                        { id: 'm2', label: 'm₂', color: '#34d399', massKg: 2.0, radiusM: 0.6, angleDeg: 120 },
                        { id: 'm3', label: 'm₃', color: '#fbbf24', massKg: 2.0, radiusM: 0.6, angleDeg: 240 },
                      ],
                    })
                  }
                  className="py-1 rounded border border-emerald-500/25 bg-[var(--surface-canvas)] text-[9.5px] font-mono text-sky-200 hover:border-sky-400/55"
                >
                  Compact (r=0.6)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleApplyPreset({
                      masses: [
                        { id: 'm1', label: 'm₁', color: '#38bdf8', massKg: 2.0, radiusM: 1.2, angleDeg: 0 },
                        { id: 'm2', label: 'm₂', color: '#34d399', massKg: 2.0, radiusM: 1.2, angleDeg: 120 },
                        { id: 'm3', label: 'm₃', color: '#fbbf24', massKg: 2.0, radiusM: 1.2, angleDeg: 240 },
                      ],
                    })
                  }
                  className="py-1 rounded border border-emerald-500/25 bg-[var(--surface-canvas)] text-[9.5px] font-mono text-amber-200 hover:border-amber-400/55"
                >
                  2× r ⇒ 4× I
                </button>
              </div>
            </div>
          )}

          {/* MODE 2: Rod Calculus ∫r²dm Controls */}
          {params.mode === 'rod_integral' && (
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/85">
                Linear Density Profile λ(x)
              </div>

              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    ['uniform', 'Uniform M/L'],
                    ['linear', 'Linear αx'],
                    ['quadratic', 'Quadratic βx²'],
                    ['edge_heavy', 'Edge-Heavy'],
                  ] as Array<[RodDensityProfile, string]>
                ).map(([prof, label]) => (
                  <button
                    key={prof}
                    type="button"
                    onClick={() => updateParam('rodDensityProfile', prof)}
                    className={`py-1 px-1.5 rounded border text-[10px] font-mono transition-colors ${
                      params.rodDensityProfile === prof
                        ? 'bg-emerald-500/22 border-emerald-400 text-white'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75 hover:border-emerald-400/45'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-amber-300">Axis Location x₀ / L</span>
                  <span>
                    {result.rod.axisXM.toFixed(2)} m ({Math.round(params.rodAxisFraction * 100)}%)
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={params.rodAxisFraction}
                  onChange={(e) => updateParam('rodAxisFraction', Number(e.target.value))}
                  className="w-full accent-amber-400 h-1.5 cursor-pointer"
                  aria-label="Rod axis location fraction"
                />
                <div className="grid grid-cols-3 gap-1 pt-0.5">
                  <button
                    type="button"
                    onClick={() => updateParam('rodAxisFraction', 0)}
                    className="py-0.5 rounded border border-emerald-500/20 bg-[var(--surface-canvas)] text-[9.5px] font-mono text-emerald-200 hover:border-emerald-400/50"
                  >
                    Left (0)
                  </button>
                  <button
                    type="button"
                    onClick={() => updateParam('rodAxisFraction', result.rod.cmXM / result.rod.lengthM)}
                    className="py-0.5 rounded border border-sky-400/35 bg-sky-500/15 text-[9.5px] font-mono text-sky-200 hover:bg-sky-500/25"
                  >
                    Snap CM
                  </button>
                  <button
                    type="button"
                    onClick={() => updateParam('rodAxisFraction', 1)}
                    className="py-0.5 rounded border border-emerald-500/20 bg-[var(--surface-canvas)] text-[9.5px] font-mono text-emerald-200 hover:border-emerald-400/50"
                  >
                    Right (L)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[9.5px] font-mono tabular-nums">
                    <span className="text-sky-300">Mass M</span>
                    <span>{params.rodMassKg.toFixed(1)} kg</span>
                  </div>
                  <input
                    type="range"
                    min={1.0}
                    max={8.0}
                    step={0.5}
                    value={params.rodMassKg}
                    onChange={(e) => updateParam('rodMassKg', Number(e.target.value))}
                    className="w-full accent-sky-400 h-1.5 cursor-pointer"
                    aria-label="Rod mass"
                  />
                </div>
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[9.5px] font-mono tabular-nums">
                    <span className="text-emerald-300">Length L</span>
                    <span>{params.rodLengthM.toFixed(1)} m</span>
                  </div>
                  <input
                    type="range"
                    min={1.2}
                    max={3.6}
                    step={0.2}
                    value={params.rodLengthM}
                    onChange={(e) => updateParam('rodLengthM', Number(e.target.value))}
                    className="w-full accent-emerald-400 h-1.5 cursor-pointer"
                    aria-label="Rod length"
                  />
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-emerald-200">Riemann Slices N</span>
                  <span>
                    {params.rodSlicesN} (err {result.rod.riemannErrorPercent.toFixed(2)}%)
                  </span>
                </div>
                <input
                  type="range"
                  min={6}
                  max={36}
                  step={2}
                  value={params.rodSlicesN}
                  onChange={(e) => updateParam('rodSlicesN', Number(e.target.value))}
                  className="w-full accent-emerald-400 h-1.5 cursor-pointer"
                  aria-label="Number of differential rod slices"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-amber-200">Inspect Slice dm</span>
                  <span>#{result.rod.activeSlice.index + 1}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, params.rodSlicesN - 1)}
                  step={1}
                  value={Math.min(params.rodActiveSliceIndex, params.rodSlicesN - 1)}
                  onChange={(e) => updateParam('rodActiveSliceIndex', Number(e.target.value))}
                  className="w-full accent-amber-400 h-1.5 cursor-pointer"
                  aria-label="Active differential rod slice"
                />
              </div>
            </div>
          )}

          {/* MODE 3: Coaxial Disk, Hoop & Annulus Controls */}
          {params.mode === 'coaxial_rings' && (
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/85">
                Coaxial Ring / Annulus Geometry
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-sky-300">Shared Mass M</span>
                  <span>{params.ringTotalMassKg.toFixed(1)} kg</span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={8.0}
                  step={0.5}
                  value={params.ringTotalMassKg}
                  onChange={(e) => updateParam('ringTotalMassKg', Number(e.target.value))}
                  className="w-full accent-sky-400 h-1.5 cursor-pointer"
                  aria-label="Total mass of disk hoop and annulus"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-emerald-300">Outer Radius R₂</span>
                  <span>{params.ringOuterRadiusM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={0.7}
                  max={1.6}
                  step={0.05}
                  value={params.ringOuterRadiusM}
                  onChange={(e) => {
                    const nextOuter = Number(e.target.value);
                    setParams((prev) => ({
                      ...prev,
                      ringOuterRadiusM: nextOuter,
                      ringInnerRadiusM: Math.min(prev.ringInnerRadiusM, nextOuter - 0.08),
                    }));
                  }}
                  className="w-full accent-emerald-400 h-1.5 cursor-pointer"
                  aria-label="Outer radius R2"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-amber-300">Annulus Inner R₁</span>
                  <span>{result.coaxial.innerRadiusM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0.1, params.ringOuterRadiusM - 0.08)}
                  step={0.05}
                  value={result.coaxial.innerRadiusM}
                  onChange={(e) => updateParam('ringInnerRadiusM', Number(e.target.value))}
                  className="w-full accent-amber-400 h-1.5 cursor-pointer"
                  aria-label="Inner radius R1"
                />
              </div>

              <div className="space-y-1 pt-0.5">
                <div className="text-[9.5px] font-mono text-emerald-200/80">
                  Radial Surface Density σ(r)
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      [0, 'Uniform'],
                      [1, 'σ ∝ r'],
                      [2, 'σ ∝ r²'],
                    ] as Array<[0 | 1 | 2, string]>
                  ).map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => updateParam('ringDensityExponent', k)}
                      className={`py-1 rounded border text-[10px] font-mono ${
                        params.ringDensityExponent === k
                          ? 'bg-emerald-500/22 border-emerald-400 text-white'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-amber-200">Highlight Shell dm</span>
                  <span>
                    r = {result.coaxial.activeSlice.rMidM.toFixed(2)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, params.ringSlicesN - 1)}
                  step={1}
                  value={Math.min(params.ringActiveSliceIndex, params.ringSlicesN - 1)}
                  onChange={(e) => updateParam('ringActiveSliceIndex', Number(e.target.value))}
                  className="w-full accent-amber-400 h-1.5 cursor-pointer"
                  aria-label="Active coaxial ring shell"
                />
              </div>
            </div>
          )}

          {/* MODE 4: Parallel Axis Theorem Controls */}
          {params.mode === 'parallel_axis' && (
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/85">
                Rigid Body & Parallel Offset d
              </div>

              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    ['rod', 'Thin Rod'],
                    ['disk', 'Solid Disk'],
                    ['hoop', 'Thin Hoop'],
                    ['plate', 'Rect. Plate'],
                  ] as Array<[ParallelAxisShape, string]>
                ).map(([sh, lbl]) => (
                  <button
                    key={sh}
                    type="button"
                    onClick={() => updateParam('parallelShape', sh)}
                    className={`py-1 rounded border text-[10px] font-mono ${
                      params.parallelShape === sh
                        ? 'bg-emerald-500/22 border-emerald-400 text-white'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75 hover:border-emerald-400/45'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[10.5px] font-mono tabular-nums">
                  <span className="text-amber-300">Axis Offset d</span>
                  <span>{params.parallelOffsetDM >= 0 ? '+' : ''}{params.parallelOffsetDM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={-1.5}
                  max={1.5}
                  step={0.05}
                  value={params.parallelOffsetDM}
                  onChange={(e) => updateParam('parallelOffsetDM', Number(e.target.value))}
                  className="w-full accent-amber-400 h-1.5 cursor-pointer"
                  aria-label="Parallel axis offset distance d"
                />
                <div className="grid grid-cols-2 gap-1 pt-0.5">
                  <button
                    type="button"
                    data-testid="inertia54-snap-cm"
                    onClick={() => updateParam('parallelOffsetDM', 0)}
                    className="py-1 rounded border border-sky-400/40 bg-sky-500/15 text-[9.5px] font-mono text-sky-200 hover:bg-sky-500/25"
                  >
                    Snap d = 0 (Min)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateParam(
                        'parallelOffsetDM',
                        params.parallelShape === 'rod'
                          ? Number((params.parallelDimM / 2).toFixed(2))
                          : Number((params.parallelDimM * 0.5).toFixed(2)),
                      )
                    }
                    className="py-1 rounded border border-emerald-500/25 bg-[var(--surface-canvas)] text-[9.5px] font-mono text-emerald-200 hover:border-emerald-400/50"
                  >
                    Snap Rim / End
                  </button>
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-sky-300">Body Mass M</span>
                  <span>{params.parallelMassKg.toFixed(1)} kg</span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={8.0}
                  step={0.5}
                  value={params.parallelMassKg}
                  onChange={(e) => updateParam('parallelMassKg', Number(e.target.value))}
                  className="w-full accent-sky-400 h-1.5 cursor-pointer"
                  aria-label="Rigid body mass"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-emerald-300">
                    {params.parallelShape === 'rod'
                      ? 'Length L'
                      : params.parallelShape === 'plate'
                      ? 'Width a'
                      : 'Diameter 2R'}
                  </span>
                  <span>{params.parallelDimM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={3.0}
                  step={0.1}
                  value={params.parallelDimM}
                  onChange={(e) => updateParam('parallelDimM', Number(e.target.value))}
                  className="w-full accent-emerald-400 h-1.5 cursor-pointer"
                  aria-label="Rigid body size dimension"
                />
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Right Analysis & AP CED Suggested Skills Panel */}
      <Inertia54AnalysisPanel
        params={params}
        result={result}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Key Insight Strip */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[740px] px-4 py-1.5 rounded-lg bg-[var(--surface-elevated)]/92 border border-emerald-500/25 text-[11px] font-mono text-emerald-100/95 shadow-lg truncate">
        {bottomInsight}
      </div>

      {/* AP Physics C CED 5.4 Reference Modal */}
      {showCedModal && (
        <div
          data-testid="inertia54-ced-modal"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-xl rounded-2xl bg-[var(--surface-elevated)] border border-emerald-500/35 shadow-2xl overflow-hidden text-emerald-50">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-emerald-500/20 bg-emerald-950/50">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-emerald-300">
                  AP Physics C: Mechanics • Unit 5
                </div>
                <h2 className="text-base font-bold text-white">
                  Topic 5.4: Rotational Inertia
                </h2>
              </div>
              <button
                type="button"
                data-testid="inertia54-ced-close"
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-lg bg-emerald-950/60 border border-emerald-500/30 text-emerald-200 hover:bg-emerald-800/40"
                aria-label="Close CED reference modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs leading-relaxed max-h-[76vh] overflow-y-auto">
              <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/25 p-3.5 space-y-2">
                <div className="text-[10.5px] font-mono uppercase tracking-wider text-emerald-300 font-bold">
                  Learning Objectives 5.4.A & 5.4.B
                </div>
                <p className="text-emerald-50/90">
                  <strong>5.4.A:</strong> Describe the rotational inertia of a rigid system relative
                  to a given axis of rotation.{' '}
                  <strong>5.4.B:</strong> Describe the rotational inertia of a rigid system rotating
                  about an axis that does not pass through the system&apos;s center of mass.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <MathFormula formulaKey="sim-inertia54-int" className="text-emerald-200 text-xs" />
                  <MathFormula formulaKey="sim-inertia54-pat" className="text-amber-200 text-xs" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10.5px] font-mono uppercase tracking-wider text-emerald-300 font-bold">
                  Essential Knowledge
                </div>
                <ul className="space-y-1.5 text-emerald-100/85 list-disc pl-4">
                  <li>
                    <strong className="text-emerald-200">5.4.A.1–3:</strong> Rotational inertia
                    measures resistance to changes in rotation based on mass and its distribution
                    relative to the axis (<span className="font-mono">I = mr²</span> and{' '}
                    <span className="font-mono">I_tot = Σmᵢrᵢ²</span>).
                  </li>
                  <li>
                    <strong className="text-emerald-200">5.4.A.4:</strong> For a continuous solid
                    composed of differential masses <span className="font-mono">dm</span>,{' '}
                    <span className="font-mono">I = ∫r² dm</span> where{' '}
                    <span className="font-mono">r</span> is perpendicular distance to the axis.
                  </li>
                  <li>
                    <strong className="text-emerald-200">5.4.B.1:</strong> Rotational inertia in a
                    given plane is strictly at a minimum when the axis passes through the center of
                    mass.
                  </li>
                  <li>
                    <strong className="text-emerald-200">5.4.B.2:</strong> Parallel axis theorem:{' '}
                    <span className="font-mono">I′ = I_cm + Md²</span> for any axis parallel to an
                    axis through the center of mass separated by distance{' '}
                    <span className="font-mono">d</span>.
                  </li>
                </ul>
              </div>

              <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-3 space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300 font-bold">
                  AP Calculus Boundary Statement
                </div>
                <p className="text-[11px] text-amber-100/90">
                  Calculus derivations are scoped to thin rods of uniform or nonuniform density
                  about an arbitrary perpendicular axis, and thin cylindrical shells, solid disks,
                  or coaxial rings (e.g., annular rings) about their central axis, plus qualitative
                  mass-distribution comparisons such as a hoop vs. a solid puck of equal mass and
                  radius.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg bg-emerald-950/35 border border-emerald-500/20 p-2">
                  <span className="font-mono text-emerald-300 font-bold">1.B</span> — Quantitative
                  graphs with scales, units, and plotted data.
                </div>
                <div className="rounded-lg bg-emerald-950/35 border border-emerald-500/20 p-2">
                  <span className="font-mono text-emerald-300 font-bold">2.A</span> — Derive
                  symbolic expressions via logical pathways.
                </div>
                <div className="rounded-lg bg-emerald-950/35 border border-emerald-500/20 p-2">
                  <span className="font-mono text-emerald-300 font-bold">2.C</span> — Compare
                  physical quantities across scenarios.
                </div>
                <div className="rounded-lg bg-emerald-950/35 border border-emerald-500/20 p-2">
                  <span className="font-mono text-emerald-300 font-bold">3.A / 3.B</span> — Design
                  experimental procedures & apply laws to make claims.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
