'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  Crosshair,
  Disc,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Shield,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_ANGCONS64_PARAMS,
  computeAngCons64State,
  formatSigned,
  type AngCons64Mode,
  type AngCons64Params,
  type ClutchSystemSelection,
  type RodSupportMode,
  type TurntableBoundarySelection,
} from '@/lib/physics/ang-cons-6-4';
import { AngCons64Viewport } from './angcons64/AngCons64Viewport';
import { AngCons64AnalysisPanel } from './angcons64/AngCons64AnalysisPanel';

export interface AngCons64WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

export function AngCons64Workbench({
  externalViewMode = '3d',
}: AngCons64WorkbenchProps) {
  const [params, setParams] = useState<AngCons64Params>(DEFAULT_ANGCONS64_PARAMS);

  useSceneSnapshotBridge(
    'angcons64',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetSimNonce, setResetSimNonce] = useState<number>(0);

  const result = useMemo(() => computeAngCons64State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof AngCons64Params>(key: K, value: AngCons64Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<AngCons64Params>) => {
    setResetSimNonce((n) => n + 1);
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const handleReset = useCallback(() => {
    setParams(DEFAULT_ANGCONS64_PARAMS);
    setResetSimNonce((n) => n + 1);
  }, []);

  const modeButtons: Array<{
    id: AngCons64Mode;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'nonrigid_skater', label: 'Shape I₀ω₀', icon: <Disc className="w-3.5 h-3.5" /> },
    { id: 'clutch_disks', label: 'Clutch Drop', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'dart_rod_collision', label: 'Dart–Rod', icon: <Crosshair className="w-3.5 h-3.5" /> },
    { id: 'system_boundary_torque', label: 'Boundary', icon: <Shield className="w-3.5 h-3.5" /> },
  ];

  const liveProofText = useMemo(() => {
    if (params.mode === 'nonrigid_skater') {
      const s = result.skater;
      return s.isIsolated
        ? `∑τ_ext = 0 ⇒ I₀ω₀ (${s.lInitKgM2S.toFixed(1)}) ≡ I_fω_f (${s.lFinalKgM2S.toFixed(1)}) kg·m²/s  |  ω_f = ${s.omegaFinalRadS.toFixed(2)} rad/s,  ΔK = ${formatSigned(s.deltaKJ, 1)} J`
        : `∑τ_ext = ${params.skaterExtTorqueNm.toFixed(1)} N·m ⇒ ΔL = J_ext = ${formatSigned(s.deltaLKgM2S, 1)} kg·m²/s  |  ω_f = ${s.omegaFinalRadS.toFixed(2)} rad/s`;
    }
    if (params.mode === 'clutch_disks') {
      const c = result.clutch;
      return `L_sys = I₁ω₁ + I₂ω₂ = ${c.lSysInitKgM2S.toFixed(1)} kg·m²/s (CONSERVED)  |  J₂→₁ = ${formatSigned(c.impulseOn1Nms, 1)} ≡ −J₁→₂ (${formatSigned(c.impulseOn2Nms, 1)})`;
    }
    if (params.mode === 'dart_rod_collision') {
      const dr = result.dartRod;
      return dr.support === 'pinned_end'
        ? `About Pin O (τ_pin = 0): L_i = L_f = ${dr.lFinalAboutPivotKgM2S.toFixed(2)} kg·m²/s  |  ω_f = ${dr.omegaFinalRadS.toFixed(2)} rad/s,  J_pin = ${formatSigned(dr.pivotLinearImpulseNs, 2)} N·s`
        : `Free Table: BOTH p = ${dr.pFinalKgMS.toFixed(2)} kg·m/s AND L_cm = ${dr.lFinalAboutPivotKgM2S.toFixed(2)} kg·m²/s CONSERVED!`;
    }
    const tt = result.turntable;
    return `Selected (${params.turntableBoundary.replace(/_/g, ' ')}): ΔL = ${formatSigned(tt.selectedDeltaLKgM2S, 1)} kg·m²/s  |  Turntable ω_f = ${formatSigned(tt.omegaFinalRadS, 2)} rad/s`;
  }, [params, result]);

  const bottomInsight = useMemo(() => {
    if (params.mode === 'nonrigid_skater') {
      const s = result.skater;
      return s.isIsolated
        ? `EK 6.4.A.2.iii: Moving mass from ${params.skaterRadiusInitM.toFixed(2)} m to ${params.skaterRadiusFinalM.toFixed(2)} m changes I (${s.inertiaRatio.toFixed(2)}×) and ω (${s.omegaRatio.toFixed(2)}×) with L constant — internal radial work changes K_rot by ${formatSigned(s.deltaKJ, 1)} J!`
        : `EK 6.4.A.2.iv & 6.4.B.3: External torque τ_ext = ${params.skaterExtTorqueNm.toFixed(1)} N·m transfers J_ext = ${formatSigned(s.externalImpulseNms, 1)} N·m·s between the rotor and environment.`;
    }
    if (params.mode === 'clutch_disks') {
      const c = result.clutch;
      return c.selectedIsConserved
        ? `EK 6.4.A.2.i–ii: For {Both Disks}, internal friction delivers equal and opposite impulses (${formatSigned(c.impulseOn1Nms, 1)} vs ${formatSigned(c.impulseOn2Nms, 1)} N·m·s), conserving L_sys = ${c.lSysFinalKgM2S.toFixed(1)} kg·m²/s while converting ${c.deltaKThermalLossJ.toFixed(1)} J to heat.`
        : `LO 6.4.B (Boundary Effect): Selecting only one disk makes friction from the other disk an EXTERNAL torque, changing its L by ${formatSigned(c.selectedDeltaLKgM2S, 1)} kg·m²/s!`;
    }
    if (params.mode === 'dart_rod_collision') {
      const dr = result.dartRod;
      return dr.support === 'pinned_end'
        ? dr.isPercussionSweetSpot
          ? `Center of Percussion (d ≈ ⅔ L = ${dr.percussionDistM.toFixed(2)} m): The hinge pin exerts ZERO horizontal reaction impulse (J_pin ≈ 0), so both L_O and p are conserved!`
          : `EK 6.4.B.2–3: About pivot O, pin force has zero lever arm (τ_pin = 0) so L_O is strictly conserved, while horizontal pin impulse J_pin = ${formatSigned(dr.pivotLinearImpulseNs, 2)} N·s alters linear momentum.`
        : `EK 6.4.B.2: On a frictionless table with no pin, net external force and torque both vanish — conserving both linear momentum p and angular momentum L_cm!`;
    }
    const tt = result.turntable;
    return tt.isEnvironmentIsolated
      ? `LO 6.4.B: With zero ground torque, {Disk + Walker} keeps L_sys = ${tt.lSysFinalKgM2S.toFixed(1)} kg·m²/s constant (disk recoils at ${formatSigned(tt.omegaFinalRadS, 2)} rad/s), while single-component boundaries experience internal shoe-friction transfer.`
      : `EK 6.4.B.3: Engaging external ground brake torque τ_ext = ${params.turntableExtTorqueNm} N·m transfers ΔL = ${formatSigned(tt.externalImpulseNms, 1)} kg·m²/s between the turntable system and Earth.`;
  }, [params, result]);

  return (
    <div
      data-testid="angcons64-workbench"
      className="relative w-full h-screen overflow-hidden bg-[var(--surface-canvas)] text-emerald-50 select-none"
    >
      <AngCons64Viewport
        params={params}
        result={result}
        viewMode={externalViewMode}
        resetSimNonce={resetSimNonce}
      />

      {/* Top Center Topic 6.4 Badge */}
      <header className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/30 shadow-xl">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-emerald-400" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-emerald-300 whitespace-nowrap">
            Topic 6.4 • Conservation of Angular Momentum
          </span>
        </div>
        <div className="h-4 w-px bg-emerald-500/25" />
        <MathFormula formulaKey="sim-angcons64-header" className="text-emerald-100 text-xs" />
        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/25 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-3 h-3" />
          <span>CED 6.4</span>
        </button>
      </header>

      {/* Live Conservation Proof Strip */}
      <div className="fixed top-[110px] left-1/2 -translate-x-1/2 z-20 px-3.5 py-1 rounded-lg bg-[var(--surface-elevated)]/95 border border-emerald-400/35 shadow-lg text-[11px] font-mono font-semibold text-emerald-300 whitespace-nowrap">
        {liveProofText}
      </div>

      {/* Left Controls Dock */}
      <aside
        aria-label="Topic 6.4 Conservation of Angular Momentum Controls"
        className="fixed left-4 top-[68px] bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
      >
        <div className="px-3.5 py-2.5 border-b border-emerald-500/20 bg-[var(--surface-elevated)] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Disc className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Angular Conservation
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => updateParam('isPlaying', !params.isPlaying)}
              title={params.isPlaying ? 'Pause' : 'Play'}
              className="p-1.5 rounded-md bg-[var(--surface-canvas)] hover:bg-emerald-950/60 border border-emerald-500/25 text-emerald-300 transition-colors"
            >
              {params.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Reset lab & camera"
              className="p-1.5 rounded-md bg-[var(--surface-canvas)] hover:bg-emerald-950/60 border border-emerald-500/25 text-emerald-200 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 4 Interactive Mode Tabs */}
        <div className="p-2.5 border-b border-emerald-500/20 bg-[var(--surface-elevated)]">
          <div className="grid grid-cols-2 gap-1.5">
            {modeButtons.map((btn) => {
              const active = params.mode === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => {
                    setResetSimNonce((n) => n + 1);
                    updateParam('mode', btn.id);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors ${
                    active
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-50 shadow-inner'
                      : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75 hover:border-emerald-400/45 hover:text-emerald-50'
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
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3 custom-scrollbar text-xs">
          {/* MODE 1: Nonrigid Shape-Change Rotor */}
          {params.mode === 'nonrigid_skater' && (
            <>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-emerald-100 font-semibold">Initial Radius r₀</span>
                  <span className="font-mono text-sky-300 font-bold">{params.skaterRadiusInitM.toFixed(2)} m</span>
                </div>
                <input type="range" min={0.3} max={1.8} step={0.05} value={params.skaterRadiusInitM} onChange={(e) => updateParam('skaterRadiusInitM', Number(e.target.value))} className="w-full accent-sky-400" />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-emerald-100 font-semibold">Final Radius r_f</span>
                  <span className="font-mono text-amber-300 font-bold">{params.skaterRadiusFinalM.toFixed(2)} m</span>
                </div>
                <input type="range" min={0.2} max={1.8} step={0.05} value={params.skaterRadiusFinalM} onChange={(e) => updateParam('skaterRadiusFinalM', Number(e.target.value))} className="w-full accent-amber-400" />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-emerald-100 font-semibold">Initial Spin ω₀</span>
                  <span className="font-mono text-emerald-300 font-bold">{params.skaterOmegaInitRadS.toFixed(1)} rad/s</span>
                </div>
                <input type="range" min={1.0} max={8.0} step={0.2} value={params.skaterOmegaInitRadS} onChange={(e) => updateParam('skaterOmegaInitRadS', Number(e.target.value))} className="w-full accent-emerald-400" />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10.5px]">
                    <span>I_core</span>
                    <span className="font-mono text-emerald-300">{params.skaterCoreInertiaKgM2.toFixed(1)}</span>
                  </div>
                  <input type="range" min={0.5} max={4.0} step={0.5} value={params.skaterCoreInertiaKgM2} onChange={(e) => updateParam('skaterCoreInertiaKgM2', Number(e.target.value))} className="w-full accent-emerald-400" />
                </div>
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10.5px]">
                    <span>Mass m (×2)</span>
                    <span className="font-mono text-amber-300">{params.skaterMassEachKg.toFixed(1)} kg</span>
                  </div>
                  <input type="range" min={0.5} max={5.0} step={0.5} value={params.skaterMassEachKg} onChange={(e) => updateParam('skaterMassEachKg', Number(e.target.value))} className="w-full accent-amber-400" />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-emerald-100 font-semibold">External Torque τ_ext</span>
                  <span className={`font-mono font-bold ${params.skaterExtTorqueNm === 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {formatSigned(params.skaterExtTorqueNm, 1)} N·m
                  </span>
                </div>
                <input type="range" min={-3.0} max={3.0} step={0.5} value={params.skaterExtTorqueNm} onChange={(e) => updateParam('skaterExtTorqueNm', Number(e.target.value))} className="w-full accent-rose-400" />
              </div>

              <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-1 font-mono text-[10.5px]">
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Final ω_f:</span><span className="text-sky-300 font-bold">{result.skater.omegaFinalRadS.toFixed(2)} rad/s</span></div>
                <div className="flex justify-between"><span className="text-slate-400 font-sans">L₀ → L_f:</span><span className="text-emerald-300 font-bold">{result.skater.lInitKgM2S.toFixed(1)} → {result.skater.lFinalKgM2S.toFixed(1)}</span></div>
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Energy ΔK:</span><span className="text-amber-300 font-bold">{formatSigned(result.skater.deltaKJ, 1)} J</span></div>
              </div>
            </>
          )}

          {/* MODE 2: Coaxial Clutch Disk Drop */}
          {params.mode === 'clutch_disks' && (
            <>
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">System Boundary (LO 6.4.B)</div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'both_disks', label: 'Both Disks' },
                      { id: 'disk1_only', label: 'Disk 1 Only' },
                      { id: 'disk2_only', label: 'Disk 2 Only' },
                    ] as Array<{ id: ClutchSystemSelection; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateParam('clutchSelectedSystem', opt.id)}
                      className={`py-1.5 px-1 rounded-lg border text-[10px] font-bold transition-colors ${
                        params.clutchSelectedSystem === opt.id
                          ? opt.id === 'both_disks'
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                            : 'bg-rose-500/25 border-rose-400 text-rose-100'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Disk 1: I₁ = {params.clutchI1KgM2} kg·m²</span>
                  <span className="font-mono text-emerald-300 font-bold">ω₁ = {formatSigned(params.clutchOmega1RadS, 1)}</span>
                </div>
                <input type="range" min={-8} max={8} step={0.5} value={params.clutchOmega1RadS} onChange={(e) => updateParam('clutchOmega1RadS', Number(e.target.value))} className="w-full accent-emerald-400" />
                <input type="range" min={1} max={8} step={0.5} value={params.clutchI1KgM2} onChange={(e) => updateParam('clutchI1KgM2', Number(e.target.value))} className="w-full accent-sky-400" />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Disk 2: I₂ = {params.clutchI2KgM2} kg·m²</span>
                  <span className="font-mono text-amber-300 font-bold">ω₂ = {formatSigned(params.clutchOmega2RadS, 1)}</span>
                </div>
                <input type="range" min={-8} max={8} step={0.5} value={params.clutchOmega2RadS} onChange={(e) => updateParam('clutchOmega2RadS', Number(e.target.value))} className="w-full accent-amber-400" />
                <input type="range" min={1} max={8} step={0.5} value={params.clutchI2KgM2} onChange={(e) => updateParam('clutchI2KgM2', Number(e.target.value))} className="w-full accent-amber-400" />
              </div>

              <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-1 font-mono text-[10.5px]">
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Locked ω_f:</span><span className="text-emerald-300 font-bold">{formatSigned(result.clutch.omegaFinalRadS, 2)} rad/s</span></div>
                <div className="flex justify-between"><span className="text-slate-400 font-sans">J₂→₁ / J₁→₂:</span><span className="text-sky-300">{formatSigned(result.clutch.impulseOn1Nms, 1)} / {formatSigned(result.clutch.impulseOn2Nms, 1)}</span></div>
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Slip Heat Loss:</span><span className="text-amber-300">−{result.clutch.deltaKThermalLossJ.toFixed(1)} J</span></div>
              </div>
            </>
          )}

          {/* MODE 3: Dart–Rod Rotational Collision */}
          {params.mode === 'dart_rod_collision' && (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'pinned_end', label: 'Pinned End O', sub: 'L_O Conserved' },
                    { id: 'free_table', label: 'Free Table', sub: 'Both p & L_cm' },
                  ] as Array<{ id: RodSupportMode; label: string; sub: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setResetSimNonce((n) => n + 1);
                      updateParam('rodSupport', opt.id);
                    }}
                    className={`p-2 rounded-lg border text-left transition-colors ${
                      params.rodSupport === opt.id
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                    }`}
                  >
                    <div className="text-[11px] font-bold">{opt.label}</div>
                    <div className="text-[9.5px] font-mono text-amber-300">{opt.sub}</div>
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-emerald-100 font-semibold">Impact Location d / L</span>
                  <span className="font-mono text-sky-300 font-bold">{params.impactFraction.toFixed(2)} ({result.dartRod.impactDistM.toFixed(2)} m)</span>
                </div>
                <input type="range" min={0.2} max={1.0} step={0.01} value={params.impactFraction} onChange={(e) => updateParam('impactFraction', Number(e.target.value))} className="w-full accent-sky-400" />
              </div>

              {params.rodSupport === 'pinned_end' && (
                <button
                  type="button"
                  onClick={() => updateParam('impactFraction', Number((2 / 3).toFixed(3)))}
                  className="w-full py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-[10.5px] font-bold text-sky-200"
                >
                  Snap to Center of Percussion (d = ⅔L → J_pin = 0!)
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10.5px]"><span>Dart m</span><span className="font-mono text-amber-300">{params.dartMassKg} kg</span></div>
                  <input type="range" min={0.2} max={3.0} step={0.1} value={params.dartMassKg} onChange={(e) => updateParam('dartMassKg', Number(e.target.value))} className="w-full accent-amber-400" />
                </div>
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10.5px]"><span>Speed v₀</span><span className="font-mono text-emerald-300">{params.dartSpeedMs} m/s</span></div>
                  <input type="range" min={2} max={16} step={1} value={params.dartSpeedMs} onChange={(e) => updateParam('dartSpeedMs', Number(e.target.value))} className="w-full accent-emerald-400" />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Restitution e (0=Stick, 1=Elastic)</span>
                  <span className="font-mono text-amber-300 font-bold">{params.collisionElasticity.toFixed(1)}</span>
                </div>
                <input type="range" min={0} max={1} step={0.5} value={params.collisionElasticity} onChange={(e) => updateParam('collisionElasticity', Number(e.target.value))} className="w-full accent-amber-400" />
              </div>

              <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-1 font-mono text-[10.5px]">
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Post-Hit ω_f:</span><span className="text-emerald-300 font-bold">{formatSigned(result.dartRod.omegaFinalRadS, 2)} rad/s</span></div>
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Pivot J_pin:</span><span className={Math.abs(result.dartRod.pivotLinearImpulseNs) < 0.05 ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>{formatSigned(result.dartRod.pivotLinearImpulseNs, 2)} N·s</span></div>
              </div>
            </>
          )}

          {/* MODE 4: System Boundary & Turntable Walker */}
          {params.mode === 'system_boundary_torque' && (
            <>
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Selected System Boundary (LO 6.4.B)</div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'disk_and_walker', label: 'Disk+Walker' },
                      { id: 'disk_only', label: 'Disk Only' },
                      { id: 'walker_only', label: 'Walker Only' },
                    ] as Array<{ id: TurntableBoundarySelection; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateParam('turntableBoundary', opt.id)}
                      className={`py-1.5 px-1 rounded-lg border text-[10px] font-bold transition-colors ${
                        params.turntableBoundary === opt.id
                          ? result.turntable.selectedIsConserved
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                            : 'bg-rose-500/25 border-rose-400 text-rose-100'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-emerald-100 font-semibold">Walker Speed v_rel</span>
                  <span className="font-mono text-amber-300 font-bold">{formatSigned(params.walkerRelSpeedMs, 1)} m/s</span>
                </div>
                <input type="range" min={-3} max={3} step={0.2} value={params.walkerRelSpeedMs} onChange={(e) => updateParam('walkerRelSpeedMs', Number(e.target.value))} className="w-full accent-amber-400" />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-emerald-100 font-semibold">Ground Brake τ_ext</span>
                  <span className={`font-mono font-bold ${params.turntableExtTorqueNm === 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {formatSigned(params.turntableExtTorqueNm, 0)} N·m
                  </span>
                </div>
                <input type="range" min={-15} max={15} step={1} value={params.turntableExtTorqueNm} onChange={(e) => updateParam('turntableExtTorqueNm', Number(e.target.value))} className="w-full accent-rose-400" />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10.5px]"><span>I_disk</span><span className="font-mono text-sky-300">{params.turntableInertiaKgM2}</span></div>
                  <input type="range" min={4} max={24} step={2} value={params.turntableInertiaKgM2} onChange={(e) => updateParam('turntableInertiaKgM2', Number(e.target.value))} className="w-full accent-sky-400" />
                </div>
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10.5px]"><span>Walker m</span><span className="font-mono text-emerald-300">{params.walkerMassKg} kg</span></div>
                  <input type="range" min={20} max={90} step={5} value={params.walkerMassKg} onChange={(e) => updateParam('walkerMassKg', Number(e.target.value))} className="w-full accent-emerald-400" />
                </div>
              </div>

              <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-1 font-mono text-[10.5px]">
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Turntable ω_f:</span><span className="text-sky-300 font-bold">{formatSigned(result.turntable.omegaFinalRadS, 2)} rad/s</span></div>
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Selected ΔL:</span><span className={result.turntable.selectedIsConserved ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>{formatSigned(result.turntable.selectedDeltaLKgM2S, 1)}</span></div>
              </div>
            </>
          )}

          {/* Shared Visual Overlay Toggles */}
          <div className="pt-1 border-t border-emerald-500/20">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-1.5">
              3D Visual Overlays
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => updateParam('showLVector', !params.showLVector)}
                className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold transition-colors ${
                  params.showLVector ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100' : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                }`}
              >
                L Vector
              </button>
              <button
                type="button"
                onClick={() => updateParam('showSystemBoundary', !params.showSystemBoundary)}
                className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold transition-colors ${
                  params.showSystemBoundary ? 'bg-sky-500/20 border-sky-400 text-sky-100' : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                }`}
              >
                Sys Boundary
              </button>
              <button
                type="button"
                onClick={() => updateParam('showLabels', !params.showLabels)}
                className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold transition-colors col-span-2 ${
                  params.showLabels ? 'bg-amber-500/20 border-amber-400 text-amber-100' : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                }`}
              >
                3D Floating Telemetry Labels
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Right AP Skills Panel (1.C, 2.B, 3.B, 3.C) */}
      <AngCons64AnalysisPanel
        params={params}
        result={result}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Key Insight Bar */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[660px] w-[calc(100%-690px)] min-w-[340px] px-4 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-xl text-[11.5px] text-emerald-100 leading-snug text-center">
        {bottomInsight}
      </div>

      {/* AP Physics C: Mechanics CED Topic 6.4 Course Framework Modal */}
      {showCedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="AP Physics C Mechanics Topic 6.4 Course Requirements"
        >
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-[var(--surface-elevated)] border border-emerald-500/35 shadow-2xl overflow-hidden text-emerald-50">
            <div className="px-5 py-3.5 border-b border-emerald-500/25 bg-[var(--surface-elevated)] flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  AP Physics C: Mechanics · Unit 6 · Pages 115–116
                </div>
                <h2 className="text-base font-extrabold text-white">
                  Topic 6.4: Conservation of Angular Momentum
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-lg bg-[var(--surface-canvas)] hover:bg-emerald-950 border border-emerald-500/30 text-emerald-200"
                aria-label="Close CED 6.4 modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs leading-relaxed">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-emerald-950/45 border border-emerald-500/30 p-3.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-1">Learning Objective 6.4.A</div>
                  <p className="text-emerald-50 font-semibold">Describe the behavior of a system using conservation of angular momentum.</p>
                </div>
                <div className="rounded-xl bg-amber-950/35 border border-amber-500/30 p-3.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-1">Learning Objective 6.4.B</div>
                  <p className="text-emerald-50 font-semibold">Describe how the selection of a system determines whether the angular momentum of that system changes.</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Essential Knowledge — 6.4.A</div>
                <ul className="space-y-1.5 text-slate-200 list-disc pl-4">
                  <li><strong>6.4.A.1:</strong> Total angular momentum of a system about an axis is the sum of the angular momenta of its constituent parts.</li>
                  <li><strong>6.4.A.2.i:</strong> Equal and opposite angular impulses between interacting objects/systems (direct result of Newton&apos;s third law).</li>
                  <li><strong>6.4.A.2.ii:</strong> A system may be selected so that the total angular momentum of that system is constant.</li>
                  <li><strong>6.4.A.2.iii:</strong> Angular speed of a nonrigid system may change without angular momentum changing if mass moves closer to or farther from the rotational axis.</li>
                  <li><strong>6.4.A.2.iv:</strong> Any change in total angular momentum equals the external angular impulse exerted on the system.</li>
                </ul>
              </div>

              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">Essential Knowledge — 6.4.B</div>
                <ul className="space-y-1.5 text-slate-200 list-disc pl-4">
                  <li><strong>6.4.B.1:</strong> Angular momentum is conserved in all interactions.</li>
                  <li><strong>6.4.B.2:</strong> If the net external torque exerted on a selected object or rigid system is zero, its total angular momentum is constant.</li>
                  <li><strong>6.4.B.3:</strong> If the net external torque is nonzero, angular momentum is transferred between the system and the environment.</li>
                </ul>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 p-2"><strong className="text-emerald-300">1.C:</strong> Qualitative sketches of model/system graphs.</div>
                <div className="rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 p-2"><strong className="text-emerald-300">2.B:</strong> Calculate unknown quantities with units.</div>
                <div className="rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 p-2"><strong className="text-emerald-300">3.B:</strong> Apply law or model to make a claim.</div>
                <div className="rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 p-2"><strong className="text-emerald-300">3.C:</strong> Justify claims with data &amp; principles.</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
