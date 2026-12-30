'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useState } from 'react';
import {
  BookOpen,
  CircleDot,
  Compass,
  Layers,
  Magnet,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_MAG124_PARAMS,
  computeMag124State,
  type AmperianLoopShape,
  type CylinderGeometryId,
  type Mag124Mode,
  type Mag124Params,
  type MaxwellChargeState,
  type MaxwellSurfaceChoice,
  type SolenoidSlabGeometryId,
  type SuperpositionPresetId,
} from '@/lib/physics/mag-12-4';
import { Mag124Viewport } from './mag124/Mag124Viewport';
import { Mag124AnalysisPanel } from './mag124/Mag124AnalysisPanel';

export interface Mag124WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

export function Mag124Workbench({
  externalViewMode = '3d',
}: Mag124WorkbenchProps) {
  const [params, setParams] = useState<Mag124Params>(DEFAULT_MAG124_PARAMS);

  useSceneSnapshotBridge(
    'mag124',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetSimNonce, setResetSimNonce] = useState<number>(0);

  const result = useMemo(() => computeMag124State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof Mag124Params>(key: K, value: Mag124Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleReset = useCallback(() => {
    setParams((prev) => ({
      ...DEFAULT_MAG124_PARAMS,
      mode: prev.mode,
    }));
    setResetSimNonce((n) => n + 1);
  }, []);

  // Proof-strip live metrics per mode
  const proofPills = useMemo(() => {
    if (params.mode === 'wire_cylinder') {
      const wc = result.wireCylinder;
      return [
        { label: '∮ B⃗·dℓ⃗ (400-seg)', value: `${wc.circulationNumericMicroTm.toFixed(3)} μT·m`, tone: 'text-cyan-300' },
        { label: 'μ₀ I_enc', value: `${wc.mu0IEncMicroTm.toFixed(3)} μT·m`, tone: 'text-emerald-300' },
        { label: '|B| at Loop', value: `${Math.abs(wc.bAtLoopMicroT).toFixed(2)} μT`, tone: 'text-sky-300' },
        { label: 'Law Error', value: `${wc.circulationErrorPct.toFixed(3)}%`, tone: 'text-amber-300' },
      ];
    }
    if (params.mode === 'solenoid_slab') {
      const ss = result.solenoidSlab;
      return [
        { label: 'I_enc', value: `${ss.iEnclosedA.toFixed(2)} A`, tone: 'text-emerald-300' },
        { label: '∮ B⃗·dℓ⃗', value: `${ss.circulationTotalMicroTm.toFixed(2)} μT·m`, tone: 'text-cyan-300' },
        {
          label: ss.geometry === 'solenoid' ? 'B_sol = μ₀nI' : '|B(y_loop)|',
          value:
            Math.abs(ss.bInsideMicroT) >= 1000
              ? `${(Math.abs(ss.bInsideMicroT) / 1000).toFixed(3)} mT`
              : `${Math.abs(ss.bInsideMicroT).toFixed(2)} μT`,
          tone: 'text-sky-300',
        },
        {
          label: ss.geometry === 'solenoid' ? 'B_outside' : '|B_out| = μ₀Jd',
          value: `${Math.abs(ss.bOutsideMicroT).toFixed(2)} μT`,
          tone: 'text-amber-300',
        },
      ];
    }
    if (params.mode === 'superposition') {
      const sup = result.superposition;
      return [
        { label: '|B_net| Probe', value: `${sup.bNetMagMicroT.toFixed(2)} μT`, tone: 'text-sky-300' },
        { label: 'I_enc (Loop)', value: `${sup.iEnclosedA.toFixed(1)} A`, tone: 'text-emerald-300' },
        { label: '∮ B⃗·dℓ⃗', value: `${sup.circulationNumericMicroTm.toFixed(2)} μT·m`, tone: 'text-cyan-300' },
        { label: 'μ₀ I_enc', value: `${sup.mu0IEncMicroTm.toFixed(2)} μT·m`, tone: 'text-amber-300' },
      ];
    }
    const mx = result.maxwell;
    return [
      { label: 'Surface', value: mx.surface === 'flat_wire' ? 'S₁ (Wire)' : 'S₂ (Gap)', tone: 'text-purple-300' },
      { label: 'Conduction I', value: mx.conductionCurrentA === 0 ? '0 A' : 'Nonzero', tone: 'text-emerald-300' },
      { label: 'dΦ_E / dt', value: mx.displacementCurrentA === 0 ? '0 (None)' : 'Changing E⃗', tone: 'text-amber-300' },
      { label: 'Induced B⃗', value: mx.bInducedQualitativeDir, tone: 'text-sky-300' },
    ];
  }, [params.mode, result]);

  return (
    <div
      data-testid="mag124-workbench"
      className="w-full h-full flex flex-col bg-[var(--surface-canvas)] text-slate-100 pt-[70px] overflow-hidden select-none"
    >
      {/* Top Workbench Header + Proof Strip */}
      <header className="shrink-0 px-4 py-2 bg-[var(--surface-elevated)]/95 border-b border-sky-500/25 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/35 text-[10px] font-mono font-bold text-sky-300">
              12.4
            </span>
            <h1 className="text-sm font-bold tracking-tight text-white truncate">
              Ampère’s Law
            </h1>
          </div>
          <div className="hidden xl:flex items-center rounded-lg bg-[var(--surface-canvas)] border border-sky-500/25 px-2.5 py-1 text-sky-200 text-xs">
            <MathFormula formulaKey="sim-mag124-header" />
          </div>
        </div>

        {/* Live Telemetry Proof Strip */}
        <div className="flex flex-wrap items-center gap-2">
          {proofPills.map((pill) => (
            <div
              key={pill.label}
              className="flex items-center gap-1.5 rounded-lg bg-[var(--surface-canvas)] border border-white/10 px-2.5 py-1 text-[10.5px]"
            >
              <span className="text-slate-400 font-mono">{pill.label}:</span>
              <span className={`font-mono font-bold ${pill.tone}`}>{pill.value}</span>
            </div>
          ))}
          <button
            onClick={() => setShowCedModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 px-2.5 py-1 text-[11px] font-semibold text-sky-200 transition"
          >
            <BookOpen className="w-3.5 h-3.5" />
            CED 12.4
          </button>
        </div>
      </header>

      {/* Main 3-Column Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* LEFT CONTROLS DOCK */}
        <aside className="w-[300px] shrink-0 h-full overflow-y-auto bg-[var(--surface-elevated)]/95 border-r border-sky-500/25 p-3 space-y-3">
          {/* Mode Selector (4 CED Modes) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
                Lab Mode
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => updateParam('isPlaying', !params.isPlaying)}
                  className="p-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-200 transition"
                  title={params.isPlaying ? 'Pause current flow' : 'Play current flow'}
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
                  { id: 'wire_cylinder', label: 'Wire & Cylinder', sub: '12.4.A.1.i · J(r)', icon: CircleDot },
                  { id: 'solenoid_slab', label: 'Solenoid & Slab', sub: '12.4.A.1.ii–iii', icon: Magnet },
                  { id: 'superposition', label: 'Superposition', sub: '12.4.A.3', icon: Layers },
                  { id: 'maxwell_addition', label: 'Maxwell Add.', sub: '12.4.A.4 · Qual.', icon: Sparkles },
                ] as { id: Mag124Mode; label: string; sub: string; icon: React.ComponentType<{ className?: string }> }[]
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
                      <Icon className={`w-3.5 h-3.5 ${active ? 'text-sky-300' : 'text-slate-500'}`} />
                      <span className="truncate">{m.label}</span>
                    </div>
                    <div className="text-[9.5px] font-mono text-sky-400/80 mt-0.5">{m.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* MODE 1 CONTROLS: WIRE & CYLINDERS */}
          {params.mode === 'wire_cylinder' && (
            <div className="space-y-3 border-t border-white/10 pt-3">
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Conductor Geometry (Boundary #1)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'thin_wire', label: 'Thin Wire' },
                      { id: 'solid_uniform', label: 'Solid Unif. J' },
                      { id: 'solid_nonuniform', label: 'Radial J(r)=αr' },
                      { id: 'coaxial_cable', label: 'Coaxial Cable' },
                    ] as { id: CylinderGeometryId; label: string }[]
                  ).map((g) => (
                    <button
                      key={g.id}
                      onClick={() => updateParam('cylinderGeometry', g.id)}
                      className={`rounded-lg py-1.5 px-2 text-[10.5px] font-semibold border transition ${
                        params.cylinderGeometry === g.id
                          ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-100'
                          : 'bg-[var(--surface-canvas)] border-white/10 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              {params.cylinderGeometry === 'thin_wire' && (
                <div className="space-y-1">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
                    Amperian Loop Shape Test (12.4.A.2)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'concentric', label: 'Symmetric ○' },
                        { id: 'shifted', label: 'Off-Center ○' },
                        { id: 'square', label: 'Square □' },
                        { id: 'outside', label: 'Outside (I=0)' },
                      ] as { id: AmperianLoopShape; label: string }[]
                    ).map((sh) => (
                      <button
                        key={sh.id}
                        onClick={() => updateParam('loopShape', sh.id)}
                        className={`rounded-lg py-1 px-2 text-[10.5px] font-medium border transition ${
                          params.loopShape === sh.id
                            ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                            : 'bg-[var(--surface-canvas)] border-white/10 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {sh.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Sliders */}
              <div className="space-y-2.5 text-[11px]">
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Current I (+⊙ / −⊗)</span>
                    <span className="font-mono text-emerald-300">{params.currentA > 0 ? '+' : ''}{params.currentA.toFixed(1)} A</span>
                  </div>
                  <input
                    type="range"
                    min={-20}
                    max={20}
                    step={0.5}
                    value={params.currentA}
                    onChange={(e) => updateParam('currentA', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Amperian Loop Radius r</span>
                    <span className="font-mono text-cyan-300">{params.loopRadiusCm.toFixed(1)} cm</span>
                  </div>
                  <input
                    type="range"
                    min={0.8}
                    max={15.5}
                    step={0.1}
                    value={params.loopRadiusCm}
                    onChange={(e) => updateParam('loopRadiusCm', Number(e.target.value))}
                    className="w-full accent-cyan-400"
                  />
                </label>

                {params.cylinderGeometry !== 'thin_wire' && (
                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300">
                        {params.cylinderGeometry === 'coaxial_cable' ? 'Outer Shield Radius R₃' : 'Cylinder Radius R'}
                      </span>
                      <span className="font-mono text-amber-300">{params.cylinderRadiusCm.toFixed(1)} cm</span>
                    </div>
                    <input
                      type="range"
                      min={2.5}
                      max={10.0}
                      step={0.5}
                      value={params.cylinderRadiusCm}
                      onChange={(e) => updateParam('cylinderRadiusCm', Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </label>
                )}

                {params.cylinderGeometry === 'coaxial_cable' && (
                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Outer Return I_out / I</span>
                      <span className="font-mono text-sky-300">{params.coaxReturnRatio.toFixed(2)}×</span>
                    </div>
                    <input
                      type="range"
                      min={-1.5}
                      max={1.0}
                      step={0.1}
                      value={params.coaxReturnRatio}
                      onChange={(e) => updateParam('coaxReturnRatio', Number(e.target.value))}
                      className="w-full accent-sky-400"
                    />
                  </label>
                )}
              </div>
            </div>
          )}

          {/* MODE 2 CONTROLS: SOLENOID & CONDUCTIVE SLAB */}
          {params.mode === 'solenoid_slab' && (
            <div className="space-y-3 border-t border-white/10 pt-3">
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'solenoid', label: 'Long Solenoid' },
                    { id: 'slab', label: 'Conductive Slab' },
                  ] as { id: SolenoidSlabGeometryId; label: string }[]
                ).map((g) => (
                  <button
                    key={g.id}
                    onClick={() => updateParam('solenoidSlabGeometry', g.id)}
                    className={`rounded-lg py-1.5 px-2 text-[11px] font-semibold border transition ${
                      params.solenoidSlabGeometry === g.id
                        ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-100'
                        : 'bg-[var(--surface-canvas)] border-white/10 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              {params.solenoidSlabGeometry === 'solenoid' ? (
                <div className="space-y-2.5 text-[11px]">
                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Solenoid Current I</span>
                      <span className="font-mono text-emerald-300">{params.solenoidCurrentA.toFixed(1)} A</span>
                    </div>
                    <input
                      type="range"
                      min={-15}
                      max={15}
                      step={0.5}
                      value={params.solenoidCurrentA}
                      onChange={(e) => updateParam('solenoidCurrentA', Number(e.target.value))}
                      className="w-full accent-sky-400"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Turn Density n = N/L</span>
                      <span className="font-mono text-amber-300">{params.solenoidTurnDensity} m⁻¹</span>
                    </div>
                    <input
                      type="range"
                      min={200}
                      max={2500}
                      step={50}
                      value={params.solenoidTurnDensity}
                      onChange={(e) => updateParam('solenoidTurnDensity', Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Solenoid Radius R_sol</span>
                      <span className="font-mono text-slate-300">{params.solenoidRadiusCm.toFixed(1)} cm</span>
                    </div>
                    <input
                      type="range"
                      min={3.0}
                      max={7.5}
                      step={0.5}
                      value={params.solenoidRadiusCm}
                      onChange={(e) => updateParam('solenoidRadiusCm', Number(e.target.value))}
                      className="w-full accent-slate-400"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Loop Axial Width w</span>
                      <span className="font-mono text-cyan-300">{params.rectLoopWidthCm.toFixed(1)} cm</span>
                    </div>
                    <input
                      type="range"
                      min={4.0}
                      max={14.0}
                      step={0.5}
                      value={params.rectLoopWidthCm}
                      onChange={(e) => updateParam('rectLoopWidthCm', Number(e.target.value))}
                      className="w-full accent-cyan-400"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Top Leg Height y_top</span>
                      <span className="font-mono text-sky-300">
                        {params.rectLoopTopCm.toFixed(1)} cm ({result.solenoidSlab.topLegOutside ? 'Outside' : 'Inside'})
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1.5}
                      max={11.0}
                      step={0.5}
                      value={params.rectLoopTopCm}
                      onChange={(e) => updateParam('rectLoopTopCm', Number(e.target.value))}
                      className="w-full accent-sky-400"
                    />
                  </label>
                </div>
              ) : (
                <div className="space-y-2.5 text-[11px]">
                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Current Density J</span>
                      <span className="font-mono text-emerald-300">{params.slabCurrentDensityKA.toFixed(1)} kA/m²</span>
                    </div>
                    <input
                      type="range"
                      min={-15}
                      max={15}
                      step={0.5}
                      value={params.slabCurrentDensityKA}
                      onChange={(e) => updateParam('slabCurrentDensityKA', Number(e.target.value))}
                      className="w-full accent-sky-400"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Slab Half-Thickness d</span>
                      <span className="font-mono text-amber-300">{params.slabHalfThicknessCm.toFixed(1)} cm</span>
                    </div>
                    <input
                      type="range"
                      min={2.0}
                      max={7.0}
                      step={0.5}
                      value={params.slabHalfThicknessCm}
                      onChange={(e) => updateParam('slabHalfThicknessCm', Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Loop Half-Height y_loop</span>
                      <span className="font-mono text-cyan-300">
                        ±{params.rectLoopTopCm.toFixed(1)} cm ({result.solenoidSlab.topLegOutside ? 'Outside' : 'Inside'})
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1.0}
                      max={11.0}
                      step={0.5}
                      value={params.rectLoopTopCm}
                      onChange={(e) => updateParam('rectLoopTopCm', Number(e.target.value))}
                      className="w-full accent-cyan-400"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Loop Width w</span>
                      <span className="font-mono text-sky-300">{params.rectLoopWidthCm.toFixed(1)} cm</span>
                    </div>
                    <input
                      type="range"
                      min={4.0}
                      max={14.0}
                      step={0.5}
                      value={params.rectLoopWidthCm}
                      onChange={(e) => updateParam('rectLoopWidthCm', Number(e.target.value))}
                      className="w-full accent-sky-400"
                    />
                  </label>
                </div>
              )}
            </div>
          )}

          {/* MODE 3 CONTROLS: SUPERPOSITION */}
          {params.mode === 'superposition' && (
            <div className="space-y-3 border-t border-white/10 pt-3">
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'two_wires', label: '2 Wires' },
                    { id: 'three_wires', label: '3 Wires' },
                    { id: 'wire_solenoid', label: 'Wire + Sol.' },
                  ] as { id: SuperpositionPresetId; label: string }[]
                ).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => updateParam('superpositionPreset', p.id)}
                    className={`rounded-lg py-1.5 px-1.5 text-[10.5px] font-semibold border transition ${
                      params.superpositionPreset === p.id
                        ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-100'
                        : 'bg-[var(--surface-canvas)] border-white/10 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="space-y-2 text-[11px]">
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">
                      {params.superpositionPreset === 'wire_solenoid' ? 'Solenoid I₁' : 'Wire 1 Current I₁'}
                    </span>
                    <span className="font-mono text-emerald-300">{params.wire1CurrentA > 0 ? '+' : ''}{params.wire1CurrentA} A</span>
                  </div>
                  <input
                    type="range"
                    min={-15}
                    max={15}
                    step={1}
                    value={params.wire1CurrentA}
                    onChange={(e) => updateParam('wire1CurrentA', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">
                      {params.superpositionPreset === 'wire_solenoid' ? 'Axial Wire I₂' : 'Wire 2 Current I₂'}
                    </span>
                    <span className="font-mono text-rose-300">{params.wire2CurrentA > 0 ? '+' : ''}{params.wire2CurrentA} A</span>
                  </div>
                  <input
                    type="range"
                    min={-15}
                    max={15}
                    step={1}
                    value={params.wire2CurrentA}
                    onChange={(e) => updateParam('wire2CurrentA', Number(e.target.value))}
                    className="w-full accent-rose-400"
                  />
                </label>

                {params.superpositionPreset === 'three_wires' && (
                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Wire 3 Current I₃</span>
                      <span className="font-mono text-amber-300">{params.wire3CurrentA > 0 ? '+' : ''}{params.wire3CurrentA} A</span>
                    </div>
                    <input
                      type="range"
                      min={-15}
                      max={15}
                      step={1}
                      value={params.wire3CurrentA}
                      onChange={(e) => updateParam('wire3CurrentA', Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                  </label>
                )}

                {params.superpositionPreset !== 'wire_solenoid' ? (
                  <>
                    <label className="block space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-300">Probe Position (x, y)</span>
                        <span className="font-mono text-sky-300">
                          ({params.probeXCm.toFixed(1)}, {params.probeYCm.toFixed(1)}) cm
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          type="range"
                          min={-11}
                          max={11}
                          step={0.5}
                          value={params.probeXCm}
                          onChange={(e) => updateParam('probeXCm', Number(e.target.value))}
                          className="w-full accent-sky-400"
                        />
                        <input
                          type="range"
                          min={-9}
                          max={9}
                          step={0.5}
                          value={params.probeYCm}
                          onChange={(e) => updateParam('probeYCm', Number(e.target.value))}
                          className="w-full accent-sky-400"
                        />
                      </div>
                    </label>

                    <label className="block space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-300">Loop Center x_c</span>
                        <span className="font-mono text-cyan-300">{params.supLoopCenterXCm.toFixed(1)} cm</span>
                      </div>
                      <input
                        type="range"
                        min={-8}
                        max={8}
                        step={0.5}
                        value={params.supLoopCenterXCm}
                        onChange={(e) => updateParam('supLoopCenterXCm', Number(e.target.value))}
                        className="w-full accent-cyan-400"
                      />
                    </label>

                    <label className="block space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-300">Loop Radius r_loop</span>
                        <span className="font-mono text-cyan-300">{params.supLoopRadiusCm.toFixed(1)} cm</span>
                      </div>
                      <input
                        type="range"
                        min={2.0}
                        max={12.0}
                        step={0.2}
                        value={params.supLoopRadiusCm}
                        onChange={(e) => updateParam('supLoopRadiusCm', Number(e.target.value))}
                        className="w-full accent-cyan-400"
                      />
                    </label>
                  </>
                ) : (
                  <label className="block space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-300">Probe Radial Distance r</span>
                      <span className="font-mono text-cyan-300">{Math.abs(params.probeYCm).toFixed(1)} cm</span>
                    </div>
                    <input
                      type="range"
                      min={1.0}
                      max={6.0}
                      step={0.2}
                      value={Math.max(1.0, Math.abs(params.probeYCm))}
                      onChange={(e) => updateParam('probeYCm', Number(e.target.value))}
                      className="w-full accent-cyan-400"
                    />
                  </label>
                )}
              </div>
            </div>
          )}

          {/* MODE 4 CONTROLS: MAXWELL'S ADDITION */}
          {params.mode === 'maxwell_addition' && (
            <div className="space-y-3 border-t border-white/10 pt-3">
              <div className="rounded-lg bg-amber-500/10 border border-amber-400/30 p-2 text-[10.5px] text-amber-200 leading-relaxed">
                <strong>Qualitative Boundary (CED p. 94):</strong> AP Physics C E&amp;M does <em>not</em> expect calculations with dΦ_E/dt, but expects you to know a <strong>changing E⃗ creates a B⃗ field</strong>.
              </div>

              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Capacitor State (E⃗(t) Trend)
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'charging', label: 'Charging ↑' },
                      { id: 'steady', label: 'Steady =' },
                      { id: 'discharging', label: 'Disch. ↓' },
                    ] as { id: MaxwellChargeState; label: string }[]
                  ).map((st) => (
                    <button
                      key={st.id}
                      onClick={() => updateParam('maxwellState', st.id)}
                      className={`rounded-lg py-1.5 text-[10.5px] font-semibold border transition ${
                        params.maxwellState === st.id
                          ? 'bg-sky-500/20 border-sky-400/50 text-sky-100'
                          : 'bg-[var(--surface-canvas)] border-white/10 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Spanning Surface Bounded by Loop
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'flat_wire', label: 'Flat S₁ (Wire)' },
                      { id: 'bulging_gap', label: 'Bulging S₂ (Gap)' },
                    ] as { id: MaxwellSurfaceChoice; label: string }[]
                  ).map((sf) => (
                    <button
                      key={sf.id}
                      onClick={() => updateParam('maxwellSurface', sf.id)}
                      className={`rounded-lg py-1.5 text-[10.5px] font-semibold border transition ${
                        params.maxwellSurface === sf.id
                          ? 'bg-purple-500/20 border-purple-400/50 text-purple-100'
                          : 'bg-[var(--surface-canvas)] border-white/10 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {sf.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 text-[11px]">
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Rate of E⃗ Change</span>
                    <span className="font-mono text-purple-300">Level {params.maxwellRateLevel} / 5</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    step={1}
                    value={params.maxwellRateLevel}
                    onChange={(e) => updateParam('maxwellRateLevel', Number(e.target.value))}
                    className="w-full accent-purple-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Amperian Loop Radius</span>
                    <span className="font-mono text-cyan-300">{params.maxwellLoopRadiusCm.toFixed(1)} cm</span>
                  </div>
                  <input
                    type="range"
                    min={2.5}
                    max={9.5}
                    step={0.5}
                    value={params.maxwellLoopRadiusCm}
                    onChange={(e) => updateParam('maxwellLoopRadiusCm', Number(e.target.value))}
                    className="w-full accent-cyan-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Visual Overlay Toggles */}
          <div className="border-t border-white/10 pt-3 space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Visual Layers
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => updateParam('showFieldVectors', !params.showFieldVectors)}
                className={`rounded-lg py-1.5 px-2 text-[10.5px] font-medium border transition ${
                  params.showFieldVectors
                    ? 'bg-sky-500/20 border-sky-400/40 text-sky-200'
                    : 'bg-[var(--surface-canvas)] border-white/10 text-slate-500'
                }`}
              >
                B⃗ Field Lines
              </button>
              <button
                onClick={() => updateParam('showLoopSamples', !params.showLoopSamples)}
                className={`rounded-lg py-1.5 px-2 text-[10.5px] font-medium border transition ${
                  params.showLoopSamples
                    ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                    : 'bg-[var(--surface-canvas)] border-white/10 text-slate-500'
                }`}
              >
                Loop B⃗ & dℓ̂
              </button>
            </div>
          </div>
        </aside>

        {/* CENTER 3D / 2D VIEWPORT */}
        <main className="flex-1 min-w-0 h-full relative">
          <Mag124Viewport
            params={params}
            result={result}
            viewMode={externalViewMode}
            resetSimNonce={resetSimNonce}
          />
        </main>

        {/* RIGHT AP SKILLS PANEL */}
        <Mag124AnalysisPanel params={params} result={result} />
      </div>

      {/* BOTTOM DYNAMIC EK INSIGHT BAR */}
      <footer className="shrink-0 px-4 py-2 bg-[var(--surface-elevated)]/95 border-t border-sky-500/25 flex items-center gap-3 text-xs">
        <span className="shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/35 text-[10px] font-mono font-bold text-sky-300">
          <Compass className="w-3 h-3" />
          {result.activeEkBadge}
        </span>
        <p className="text-slate-200 truncate">{result.activeInsight}</p>
      </footer>

      {/* CED 12.4 COURSE REQUIREMENTS MODAL */}
      {showCedModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[var(--surface-elevated)] border border-sky-500/35 shadow-2xl p-6 space-y-4 text-xs text-slate-200">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-sky-400">
                  AP Physics C: Electricity &amp; Magnetism · Course Framework V.1 (pp. 93–94)
                </div>
                <h2 className="text-lg font-bold text-white mt-0.5">Topic 12.4: Ampère’s Law</h2>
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
                <div className="font-mono text-[10px] text-sky-300 uppercase">Learning Objective 12.4.A</div>
                <p className="mt-0.5 text-slate-100">
                  Use Ampère’s law to describe the magnetic field created by a moving charge carrier.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="font-mono text-[10px] text-cyan-300 uppercase">Essential Knowledge</div>
                <ul className="list-disc pl-4 space-y-1 text-slate-300">
                  <li><strong>12.4.A.1:</strong> Ampère’s law relates magnetic field circulation around a closed imaginary Amperian loop to enclosed current: ∮ B⃗ · dℓ⃗ = μ₀ I_enc.</li>
                  <li><strong>12.4.A.1.i:</strong> Long straight wire derived equation: B_wire = μ₀ I / (2π r).</li>
                  <li><strong>12.4.A.1.ii–iii:</strong> Ideal very long solenoids have uniform interior B_sol = μ₀ n I and negligible external magnetic field.</li>
                  <li><strong>12.4.A.2:</strong> An Amperian loop is a closed path around a current-carrying conductor.</li>
                  <li><strong>12.4.A.3:</strong> Principle of superposition determines the net magnetic field of combinations of conductors, loops, segments, or cylinders.</li>
                  <li><strong>12.4.A.4:</strong> Maxwell’s fourth equation (Ampère–Maxwell law): ∮ B⃗ · dℓ⃗ = μ₀ I + μ₀ ε₀ dΦ_E/dt — both electric current and a changing electric field generate a magnetic field.</li>
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-3">
                  <div className="font-mono text-[10px] text-amber-300 uppercase">Boundary Statement #1</div>
                  <p className="mt-1 text-[11px] text-amber-100/90">
                    Quantitative Ampère’s law is limited to symmetrical magnetic fields: long straight wires, long solenoids, conductive slabs, and cylindrical conductors carrying a current density.
                  </p>
                </div>
                <div className="rounded-xl bg-purple-500/10 border border-purple-400/30 p-3">
                  <div className="font-mono text-[10px] text-purple-300 uppercase">Boundary Statement #2</div>
                  <p className="mt-1 text-[11px] text-purple-100/90">
                    Quantitative use of Maxwell’s fourth equation with a changing electric field is NOT expected; students must understand qualitatively that a changing electric field generates a magnetic field.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] font-mono text-slate-400 mr-1">Suggested AP Skills:</span>
                {['1.A Diagrams & Tables', '2.A Symbolic Derivations', '2.B Quantitative Calculations', '3.B Apply Law / Claims'].map((s) => (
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
