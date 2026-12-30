'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Axis3d,
  BookOpen,
  Eye,
  Pause,
  Play,
  RotateCcw,
  Scale,
  Sliders,
  Wrench,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  BEAM_LENGTH_M,
  DEFAULT_TORQUE_53_PARAMS,
  evaluateTorque53,
  type RigidBeamForceInput,
  type Torque53Mode,
  type Torque53Params,
  type Vec3,
} from '@/lib/physics/torque-5-3';
import { Torque53Viewport } from './torque53/Torque53Viewport';
import { Torque53AnalysisPanel } from './torque53/Torque53AnalysisPanel';

export interface Torque53WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

export function Torque53Workbench({
  externalViewMode = '3d',
}: Torque53WorkbenchProps) {
  const [params, setParams] = useState<Torque53Params>(DEFAULT_TORQUE_53_PARAMS);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [selectedForceIdx, setSelectedForceIdx] = useState<0 | 1 | 2>(1);

  useSceneSnapshotBridge(
    'torque53',
    () => ({ params, isPlaying, selectedForceIdx }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
      if (typeof saved.isPlaying === 'boolean') setIsPlaying(saved.isPlaying);
      if (typeof saved.selectedForceIdx === 'number' && Number.isFinite(saved.selectedForceIdx)) setSelectedForceIdx(Math.max(0, Math.min(2, Math.round(saved.selectedForceIdx))) as 0 | 1 | 2);
    }
  );

  const evaluation = useMemo(() => evaluateTorque53(params), [params]);

  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  // Smooth rotational response loop when Play is active in Wrench & Lever Arm mode
  useEffect(() => {
    if (!isPlaying || params.mode !== 'lever_arm') {
      lastTsRef.current = null;
      return;
    }
    const tick = (ts: number) => {
      if (lastTsRef.current === null) lastTsRef.current = ts;
      const dt = Math.min((ts - lastTsRef.current) / 1000, 0.05);
      lastTsRef.current = ts;
      setParams((prev) => {
        const sinT = Math.sin((prev.wrenchAngleDeg * Math.PI) / 180);
        const tau = prev.wrenchRadiusM * prev.wrenchForceN * sinT;
        const omegaDegS = Math.max(-130, Math.min(130, tau * 1.15));
        const nextDeg = (prev.wrenchRotationDeg + omegaDegS * dt + 360) % 360;
        return { ...prev, wrenchRotationDeg: nextDeg };
      });
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying, params.mode]);

  const updateParam = useCallback(
    <K extends keyof Torque53Params>(key: K, value: Torque53Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<Torque53Params>) => {
    setIsPlaying(false);
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const updateBeamForce = useCallback(
    <K extends keyof RigidBeamForceInput>(
      index: 0 | 1 | 2,
      key: K,
      value: RigidBeamForceInput[K],
    ) => {
      setParams((prev) => {
        const nextForces: [RigidBeamForceInput, RigidBeamForceInput, RigidBeamForceInput] = [
          { ...prev.beamForces[0] },
          { ...prev.beamForces[1] },
          { ...prev.beamForces[2] },
        ];
        nextForces[index] = { ...nextForces[index], [key]: value };
        return { ...prev, beamForces: nextForces };
      });
    },
    [],
  );

  const updateVec3 = useCallback(
    (which: 'vecR' | 'vecF', axis: keyof Vec3, value: number) => {
      setParams((prev) => ({
        ...prev,
        [which]: { ...prev[which], [axis]: value },
      }));
    },
    [],
  );

  const modeButtons: Array<{ id: Torque53Mode; label: string; icon: React.ReactNode }> = [
    { id: 'lever_arm', label: 'Wrench & r_⊥', icon: <Wrench className="w-3.5 h-3.5" /> },
    { id: 'force_diagram', label: 'Force Diagram', icon: <Sliders className="w-3.5 h-3.5" /> },
    { id: 'cross_product_3d', label: '3D r × F & RHR', icon: <Axis3d className="w-3.5 h-3.5" /> },
    { id: 'balance_challenge', label: 'Balance Lab', icon: <Scale className="w-3.5 h-3.5" /> },
  ];

  const la = evaluation.leverArm;
  const fd = evaluation.forceDiagram;
  const c3 = evaluation.cross3D;
  const bal = evaluation.balance;
  const activeBeamForce = params.beamForces[selectedForceIdx];

  const bottomInsight =
    params.mode === 'lever_arm'
      ? `EK 5.3.A: τ = r·F_⊥ = (${la.radiusM.toFixed(2)})(${la.fPerpSignedN.toFixed(1)}) = r_⊥·F = ${la.torqueZNm >= 0 ? '+' : ''}${la.torqueZNm.toFixed(1)} N·m (${la.directionShort}).`
      : params.mode === 'force_diagram'
      ? fd.isPureCouple
        ? `EK 5.3.B.1.ii: Pure couple! |ΣF| = 0 N yet Στ = ${fd.netTorqueZNm.toFixed(1)} N·m (${fd.directionShort}) — application points matter.`
        : `EK 5.3.B.1: Rigid Force Diagram tracks exact force locations about x=${fd.pivotPositionM.toFixed(1)} m ⇒ Στ = ${fd.netTorqueZNm >= 0 ? '+' : ''}${fd.netTorqueZNm.toFixed(1)} N·m.`
      : params.mode === 'cross_product_3d'
      ? `EK 5.3.B.2: |${c3.labelA}×${c3.labelB}| = ${c3.crossMag.toFixed(2)} N·m = parallelogram area; normal to both ${c3.labelA} & ${c3.labelB} via RHR.`
      : bal.isBalanced
      ? `LO 5.3.B: Rotational equilibrium achieved (Στ ≈ 0 N·m) about fulcrum x = ${bal.pivotM.toFixed(2)} m.`
      : `LO 5.3.B: Unbalanced Στ = ${bal.netTorqueZNm >= 0 ? '+' : ''}${bal.netTorqueZNm.toFixed(1)} N·m (${bal.directionShort}); adjust F_app, angle, or lever arm.`;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)] select-none">
      {/* Full-Bleed 3D / 2D WebGL Viewport */}
      <Torque53Viewport
        params={params}
        evaluation={evaluation}
        viewMode={externalViewMode}
        isPlaying={isPlaying}
      />

      {/* Top Center Topic 5.3 Equation & CED Badge */}
      <div
        data-testid="torque53-header-badge"
        className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/92 border border-emerald-500/30 shadow-xl"
      >
        <div className="flex items-center gap-2">
          <Wrench className="w-4 h-4 text-emerald-400" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-emerald-300">
            Topic 5.3 • Torque
          </span>
        </div>
        <div className="h-4 w-px bg-emerald-500/25" />
        <MathFormula formulaKey="sim-torque53-header" className="text-emerald-100 text-xs" />
        <button
          type="button"
          data-testid="torque53-ced-btn"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/25 transition-colors"
        >
          <BookOpen className="w-3 h-3" />
          CED 5.3
        </button>
      </div>

      {/* Left Controls Dock */}
      <aside
        data-testid="torque53-controls-dock"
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
                    data-testid={`torque53-mode-${mb.id}`}
                    onClick={() => {
                      setIsPlaying(false);
                      updateParam('mode', mb.id);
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
                {params.mode === 'cross_product_3d' ? '|A × B|' : 'Net Torque τ'}
              </div>
              <div
                data-testid="torque53-tau-readout"
                className="text-[13px] font-mono font-bold text-amber-300 tabular-nums"
              >
                {params.mode === 'cross_product_3d'
                  ? `${c3.crossMag.toFixed(2)} N·m`
                  : `${evaluation.activeTorqueSignedNm >= 0 ? '+' : ''}${evaluation.activeTorqueSignedNm.toFixed(1)} N·m`}
              </div>
            </div>
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] px-2.5 py-1.5">
              <div className="text-[9.5px] font-mono text-emerald-300/80">
                {params.mode === 'cross_product_3d' ? 'Unit Normal n̂' : 'Direction (RHR)'}
              </div>
              <div
                data-testid="torque53-dir-readout"
                className="text-[12px] font-mono font-bold text-violet-300 tabular-nums truncate"
              >
                {evaluation.activeDirectionShort}
              </div>
            </div>
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] px-2.5 py-1.5">
              <div className="text-[9.5px] font-mono text-emerald-300/80">
                {params.mode === 'force_diagram'
                  ? 'Net Force |ΣF|'
                  : params.mode === 'cross_product_3d'
                  ? 'Angle θ'
                  : 'Lever Arm r_⊥'}
              </div>
              <div className="text-[13px] font-mono font-bold text-sky-300 tabular-nums">
                {params.mode === 'force_diagram'
                  ? `${fd.netForceMagN.toFixed(1)} N`
                  : params.mode === 'cross_product_3d'
                  ? `${c3.thetaDeg.toFixed(1)}°`
                  : `${evaluation.activeLeverArmM.toFixed(2)} m`}
              </div>
            </div>
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] px-2.5 py-1.5">
              <div className="text-[9.5px] font-mono text-emerald-300/80">
                {params.mode === 'cross_product_3d'
                  ? 'τ·r & τ·F'
                  : params.mode === 'balance_challenge'
                  ? 'Req. F_app'
                  : 'Perp. Force F_⊥'}
              </div>
              <div className="text-[13px] font-mono font-bold text-emerald-300 tabular-nums">
                {params.mode === 'cross_product_3d'
                  ? '0.00 (⊥)'
                  : params.mode === 'balance_challenge'
                  ? bal.requiredCounterForceN !== null
                    ? `${bal.requiredCounterForceN.toFixed(1)} N`
                    : 'Flip θ/x'
                  : `${evaluation.activeFPerpMagN.toFixed(1)} N`}
              </div>
            </div>
          </div>

          {/* MODE 1: Wrench & Lever Arm Controls */}
          {params.mode === 'lever_arm' && (
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/85">
                  Wrench Parameters
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-testid="torque53-play-toggle"
                    onClick={() => setIsPlaying((v) => !v)}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-mono ${
                      isPlaying
                        ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                        : 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                    }`}
                  >
                    {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    {isPlaying ? 'Stop' : 'Turn'}
                  </button>
                  <button
                    type="button"
                    data-testid="torque53-reset-btn"
                    onClick={() => {
                      setIsPlaying(false);
                      updateParam('wrenchRotationDeg', 0);
                    }}
                    className="p-1 rounded border border-emerald-500/25 bg-[var(--surface-canvas)] text-emerald-200 hover:border-emerald-400/55"
                    title="Reset wrench angle"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10.5px] font-mono tabular-nums">
                  <span className="text-sky-300">Grip Distance r</span>
                  <span>{params.wrenchRadiusM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={2.2}
                  step={0.05}
                  value={params.wrenchRadiusM}
                  onChange={(e) => updateParam('wrenchRadiusM', Number(e.target.value))}
                  className="w-full accent-sky-400 h-1.5 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10.5px] font-mono tabular-nums">
                  <span className="text-emerald-300">Force Magnitude F</span>
                  <span>{params.wrenchForceN.toFixed(0)} N</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  step={1}
                  value={params.wrenchForceN}
                  onChange={(e) => updateParam('wrenchForceN', Number(e.target.value))}
                  className="w-full accent-emerald-400 h-1.5 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10.5px] font-mono tabular-nums">
                  <span className="text-amber-300">Force Angle θ</span>
                  <span>{params.wrenchAngleDeg.toFixed(0)}°</span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={5}
                  value={params.wrenchAngleDeg}
                  onChange={(e) => updateParam('wrenchAngleDeg', Number(e.target.value))}
                  className="w-full accent-amber-400 h-1.5 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-3 gap-1 pt-1">
                <button
                  type="button"
                  onClick={() => handleApplyPreset({ wrenchAngleDeg: 90, wrenchRotationDeg: 0 })}
                  className="py-1 rounded border border-emerald-500/25 bg-[var(--surface-canvas)] text-[9.5px] font-mono text-emerald-200 hover:border-emerald-400/55"
                >
                  90° Max
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyPreset({ wrenchAngleDeg: 30, wrenchRotationDeg: 0 })}
                  className="py-1 rounded border border-emerald-500/25 bg-[var(--surface-canvas)] text-[9.5px] font-mono text-amber-200 hover:border-amber-400/55"
                >
                  30° Half
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyPreset({ wrenchAngleDeg: 0, wrenchRotationDeg: 0 })}
                  className="py-1 rounded border border-emerald-500/25 bg-[var(--surface-canvas)] text-[9.5px] font-mono text-rose-200 hover:border-rose-400/55"
                >
                  0° Radial
                </button>
              </div>
            </div>
          )}

          {/* MODE 2: Rigid Force Diagram Controls */}
          {params.mode === 'force_diagram' && (
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/85">
                  Pivot & Applied Forces
                </span>
                <button
                  type="button"
                  data-testid="torque53-couple-preset"
                  onClick={() =>
                    handleApplyPreset({
                      pivotPositionM: 2.0,
                      showPointMassFbd: true,
                      beamForces: [
                        { id: 'F1', label: 'F₁', color: '#38bdf8', positionM: 0.5, magnitudeN: 45, angleDeg: 90 },
                        { id: 'F2', label: 'F₂', color: '#34d399', positionM: 3.5, magnitudeN: 45, angleDeg: -90 },
                        { id: 'F3', label: 'F₃', color: '#fb7185', positionM: 2.0, magnitudeN: 0, angleDeg: -90 },
                      ],
                    })
                  }
                  className="px-2 py-0.5 rounded border border-amber-400/40 bg-amber-500/15 text-[9.5px] font-mono text-amber-200 hover:bg-amber-500/25"
                >
                  Pure Couple
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10.5px] font-mono tabular-nums">
                  <span className="text-amber-300">Chosen Pivot x_pivot</span>
                  <span>{params.pivotPositionM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={BEAM_LENGTH_M}
                  step={0.1}
                  value={params.pivotPositionM}
                  onChange={(e) => updateParam('pivotPositionM', Number(e.target.value))}
                  className="w-full accent-amber-400 h-1.5 cursor-pointer"
                />
              </div>

              {/* Force Selector Pills */}
              <div className="grid grid-cols-3 gap-1 pt-1 border-t border-emerald-500/15">
                {params.beamForces.map((bf, i) => {
                  const idx = i as 0 | 1 | 2;
                  const active = selectedForceIdx === idx;
                  return (
                    <button
                      key={bf.id}
                      type="button"
                      onClick={() => setSelectedForceIdx(idx)}
                      className={`py-1 rounded border text-[10.5px] font-mono font-bold transition-colors ${
                        active
                          ? 'bg-emerald-500/22 border-emerald-400 text-white'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/70'
                      }`}
                      style={active ? { borderColor: bf.color, color: bf.color } : undefined}
                    >
                      {bf.label} ({bf.magnitudeN}N)
                    </button>
                  );
                })}
              </div>

              <div className="space-y-2">
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10px] font-mono tabular-nums">
                    <span className="text-emerald-100/85">Location x ({activeBeamForce.label})</span>
                    <span>{activeBeamForce.positionM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={BEAM_LENGTH_M}
                    step={0.1}
                    value={activeBeamForce.positionM}
                    onChange={(e) =>
                      updateBeamForce(selectedForceIdx, 'positionM', Number(e.target.value))
                    }
                    className="w-full accent-sky-400 h-1.5 cursor-pointer"
                  />
                </div>
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10px] font-mono tabular-nums">
                    <span className="text-emerald-100/85">Magnitude ({activeBeamForce.label})</span>
                    <span>{activeBeamForce.magnitudeN.toFixed(0)} N</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={80}
                    step={2}
                    value={activeBeamForce.magnitudeN}
                    onChange={(e) =>
                      updateBeamForce(selectedForceIdx, 'magnitudeN', Number(e.target.value))
                    }
                    className="w-full accent-emerald-400 h-1.5 cursor-pointer"
                  />
                </div>
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10px] font-mono tabular-nums">
                    <span className="text-emerald-100/85">Angle φ ({activeBeamForce.label})</span>
                    <span>{activeBeamForce.angleDeg.toFixed(0)}°</span>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={5}
                    value={activeBeamForce.angleDeg}
                    onChange={(e) =>
                      updateBeamForce(selectedForceIdx, 'angleDeg', Number(e.target.value))
                    }
                    className="w-full accent-amber-400 h-1.5 cursor-pointer"
                  />
                </div>
              </div>

              <button
                type="button"
                data-testid="torque53-fbd-compare-toggle"
                onClick={() => updateParam('showPointMassFbd', !params.showPointMassFbd)}
                className={`w-full py-1.5 px-2 rounded-lg border text-[10.5px] font-mono transition-colors ${
                  params.showPointMassFbd
                    ? 'bg-amber-500/22 border-amber-400 text-amber-100 font-semibold'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/25 text-emerald-200 hover:border-emerald-400/50'
                }`}
              >
                {params.showPointMassFbd
                  ? 'Hide Point-Mass FBD Overlay'
                  : 'Compare vs Point-Mass FBD'}
              </button>
            </div>
          )}

          {/* MODE 3: 3D Cross Product & RHR Controls */}
          {params.mode === 'cross_product_3d' && (
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/85">
                  3D Vector Components
                </span>
                <button
                  type="button"
                  data-testid="torque53-swap-cross"
                  onClick={() => updateParam('swapCrossOrder', !params.swapCrossOrder)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[9.5px] font-mono font-semibold ${
                    params.swapCrossOrder
                      ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                      : 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                  }`}
                >
                  <ArrowLeftRight className="w-3 h-3" />
                  {params.swapCrossOrder ? 'F × r (Swapped)' : 'r × F (Torque)'}
                </button>
              </div>

              {/* Vector r components */}
              <div className="space-y-1">
                <div className="text-[10px] font-mono text-sky-300 font-semibold">
                  Position r = ({params.vecR.x.toFixed(1)}, {params.vecR.y.toFixed(1)}, {params.vecR.z.toFixed(1)}) m
                </div>
                {(['x', 'y', 'z'] as const).map((axis) => (
                  <div key={`r-${axis}`} className="flex items-center gap-2 text-[10px] font-mono">
                    <span className="w-6 text-sky-300">r_{axis}</span>
                    <input
                      type="range"
                      min={-2.4}
                      max={2.4}
                      step={0.2}
                      value={params.vecR[axis]}
                      onChange={(e) => updateVec3('vecR', axis, Number(e.target.value))}
                      className="flex-1 accent-sky-400 h-1.5 cursor-pointer"
                    />
                    <span className="w-8 text-right tabular-nums">{params.vecR[axis].toFixed(1)}</span>
                  </div>
                ))}
              </div>

              {/* Vector F components */}
              <div className="space-y-1 pt-1 border-t border-emerald-500/15">
                <div className="text-[10px] font-mono text-emerald-300 font-semibold">
                  Force F = ({params.vecF.x.toFixed(1)}, {params.vecF.y.toFixed(1)}, {params.vecF.z.toFixed(1)}) N
                </div>
                {(['x', 'y', 'z'] as const).map((axis) => (
                  <div key={`f-${axis}`} className="flex items-center gap-2 text-[10px] font-mono">
                    <span className="w-6 text-emerald-300">F_{axis}</span>
                    <input
                      type="range"
                      min={-2.4}
                      max={2.4}
                      step={0.2}
                      value={params.vecF[axis]}
                      onChange={(e) => updateVec3('vecF', axis, Number(e.target.value))}
                      className="flex-1 accent-emerald-400 h-1.5 cursor-pointer"
                    />
                    <span className="w-8 text-right tabular-nums">{params.vecF[axis].toFixed(1)}</span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-1 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    handleApplyPreset({
                      vecR: { x: 2.0, y: 0.0, z: 0.0 },
                      vecF: { x: 0.0, y: 2.0, z: 0.0 },
                      swapCrossOrder: false,
                    })
                  }
                  className="py-1 rounded border border-emerald-500/25 bg-[var(--surface-canvas)] text-[9.5px] font-mono text-emerald-200 hover:border-emerald-400/55"
                >
                  î × ĵ = +k̂
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleApplyPreset({
                      vecR: { x: 1.8, y: 0.6, z: -0.6 },
                      vecF: { x: 0.4, y: 1.8, z: 1.2 },
                      swapCrossOrder: false,
                    })
                  }
                  className="py-1 rounded border border-emerald-500/25 bg-[var(--surface-canvas)] text-[9.5px] font-mono text-sky-200 hover:border-sky-400/55"
                >
                  3D Tilted Plane
                </button>
              </div>
            </div>
          )}

          {/* MODE 4: Pivot & Balance Lab Controls */}
          {params.mode === 'balance_challenge' && (
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/85">
                  Seesaw Balance Lab
                </span>
                <button
                  type="button"
                  data-testid="torque53-snap-balance"
                  onClick={() => {
                    if (bal.requiredCounterForceN !== null) {
                      updateParam(
                        'counterForceN',
                        Math.max(0, Math.min(120, Math.round(bal.requiredCounterForceN * 10) / 10)),
                      );
                    }
                  }}
                  disabled={bal.requiredCounterForceN === null || bal.requiredCounterForceN > 120}
                  className="px-2 py-0.5 rounded border border-emerald-400/50 bg-emerald-500/20 text-[9.5px] font-mono text-emerald-100 hover:bg-emerald-500/30 disabled:opacity-40"
                >
                  Snap Στ = 0
                </button>
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-amber-300">Fulcrum x_pivot</span>
                  <span>{params.balancePivotM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={3.4}
                  step={0.1}
                  value={params.balancePivotM}
                  onChange={(e) => updateParam('balancePivotM', Number(e.target.value))}
                  className="w-full accent-amber-400 h-1.5 cursor-pointer"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-sky-300">Hanging Load m₁</span>
                  <span>{params.load1MassKg.toFixed(1)} kg ({(params.load1MassKg * 9.8).toFixed(0)} N)</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={12}
                  step={0.5}
                  value={params.load1MassKg}
                  onChange={(e) => updateParam('load1MassKg', Number(e.target.value))}
                  className="w-full accent-sky-400 h-1.5 cursor-pointer"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-emerald-300">Counter-Force F_app</span>
                  <span>{params.counterForceN.toFixed(1)} N</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={120}
                  step={1}
                  value={params.counterForceN}
                  onChange={(e) => updateParam('counterForceN', Number(e.target.value))}
                  className="w-full accent-emerald-400 h-1.5 cursor-pointer"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-emerald-200">F_app Location x</span>
                  <span>{params.counterPosM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={3.8}
                  step={0.1}
                  value={params.counterPosM}
                  onChange={(e) => updateParam('counterPosM', Number(e.target.value))}
                  className="w-full accent-emerald-400 h-1.5 cursor-pointer"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-amber-200">F_app Angle φ</span>
                  <span>{params.counterAngleDeg.toFixed(0)}°</span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={5}
                  value={params.counterAngleDeg}
                  onChange={(e) => updateParam('counterAngleDeg', Number(e.target.value))}
                  className="w-full accent-amber-400 h-1.5 cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* Visual Guides Toggle Grid */}
          <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/85">
              <Eye className="w-3 h-3" />
              <span>Visual Guides</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[10.5px] font-mono">
              <button
                type="button"
                onClick={() => updateParam('showForceComponents', !params.showForceComponents)}
                className={`py-1 px-2 rounded border transition-colors ${
                  params.showForceComponents
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-300/60'
                }`}
              >
                F_⊥ & F_∥
              </button>
              <button
                type="button"
                onClick={() => updateParam('showLeverArm', !params.showLeverArm)}
                className={`py-1 px-2 rounded border transition-colors ${
                  params.showLeverArm
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-300/60'
                }`}
              >
                Lever r_⊥
              </button>
              <button
                type="button"
                onClick={() => updateParam('showTorqueNormal', !params.showTorqueNormal)}
                className={`py-1 px-2 rounded border transition-colors ${
                  params.showTorqueNormal
                    ? 'bg-violet-500/20 border-violet-400/60 text-violet-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-300/60'
                }`}
              >
                Torque τ
              </button>
              <button
                type="button"
                onClick={() => updateParam('showAngleArc', !params.showAngleArc)}
                className={`py-1 px-2 rounded border transition-colors ${
                  params.showAngleArc
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-300/60'
                }`}
              >
                Angle & RHR
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Analysis & AP Skills Panel */}
      <Torque53AnalysisPanel
        params={params}
        evaluation={evaluation}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Key Insight Strip */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[740px] px-4 py-1.5 rounded-lg bg-[var(--surface-elevated)]/92 border border-emerald-500/25 text-[11px] font-mono text-emerald-100/95 shadow-lg truncate">
        {bottomInsight}
      </div>

      {/* AP Physics C CED 5.3 Reference Modal */}
      {showCedModal && (
        <div
          data-testid="torque53-ced-modal"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-xl rounded-2xl bg-[var(--surface-elevated)] border border-emerald-500/35 shadow-2xl overflow-hidden text-emerald-50">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-emerald-500/20 bg-emerald-950/50">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-emerald-300">
                  AP Physics C: Mechanics • Unit 5
                </div>
                <h2 className="text-base font-bold text-white">
                  Topic 5.3: Torque
                </h2>
              </div>
              <button
                type="button"
                data-testid="torque53-ced-close"
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-lg bg-emerald-950/60 border border-emerald-500/30 text-emerald-200 hover:bg-emerald-800/40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs leading-relaxed max-h-[75vh] overflow-y-auto">
              <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/25 p-3.5 space-y-2">
                <div className="text-[10.5px] font-mono uppercase tracking-wider text-emerald-300 font-bold">
                  Learning Objectives 5.3.A & 5.3.B
                </div>
                <p className="text-emerald-50/90">
                  <strong>5.3.A:</strong> Identify the torques exerted on a rigid system.{' '}
                  <strong>5.3.B:</strong> Describe the torques exerted on a rigid system about a
                  chosen pivot point using force diagrams and the vector cross product.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <MathFormula formulaKey="sim-torque53-cross" className="text-emerald-200 text-xs" />
                  <MathFormula formulaKey="sim-torque53-lever" className="text-amber-200 text-xs" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10.5px] font-mono uppercase tracking-wider text-emerald-300 font-bold">
                  Essential Knowledge
                </div>
                <ul className="space-y-1.5 text-emerald-100/85 list-disc pl-4">
                  <li>
                    <strong className="text-emerald-200">5.3.A.1:</strong> Torque results only from
                    the force component perpendicular to the position vector from the axis of
                    rotation to the point of application (<span className="font-mono">F_⊥ = F sin θ</span>).
                  </li>
                  <li>
                    <strong className="text-emerald-200">5.3.A.2:</strong> The lever arm is the
                    perpendicular distance from the axis of rotation to the line of action of the
                    exerted force (<span className="font-mono">r_⊥ = r sin θ</span>).
                  </li>
                  <li>
                    <strong className="text-emerald-200">5.3.B.1 (i–ii):</strong> Force diagrams
                    represent relative force magnitudes, directions, AND the exact location where
                    each force is exerted on the extended rigid system relative to the axis.
                  </li>
                  <li>
                    <strong className="text-emerald-200">5.3.B.2 (i–iii):</strong>{' '}
                    <span className="font-mono">τ = r × F</span> has magnitude{' '}
                    <span className="font-mono">rF sin θ</span>, is perpendicular (normal) to the
                    plane spanned by <span className="font-mono">r</span> and{' '}
                    <span className="font-mono">F</span>, and its direction is determined by the
                    right-hand rule.
                  </li>
                </ul>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg bg-emerald-950/35 border border-emerald-500/20 p-2">
                  <span className="font-mono text-emerald-300 font-bold">1.A</span> — Diagrams,
                  tables, charts, or schematics.
                </div>
                <div className="rounded-lg bg-emerald-950/35 border border-emerald-500/20 p-2">
                  <span className="font-mono text-emerald-300 font-bold">2.B</span> — Calculate
                  unknown quantity with units.
                </div>
                <div className="rounded-lg bg-emerald-950/35 border border-emerald-500/20 p-2">
                  <span className="font-mono text-emerald-300 font-bold">2.C</span> — Compare
                  physical quantities across scenarios.
                </div>
                <div className="rounded-lg bg-emerald-950/35 border border-emerald-500/20 p-2">
                  <span className="font-mono text-emerald-300 font-bold">3.C</span> — Justify or
                  support a claim with evidence.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
