'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Disc,
  Eye,
  GitFork,
  Layers,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Ruler,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_LINROT_52_PARAMS,
  MAX_WHEEL_RADIUS_M,
  MIN_WHEEL_RADIUS_M,
  TOTAL_WINDOW_52_S,
  evaluateLinRot52,
  type LinRot52Mode,
  type LinRot52Params,
} from '@/lib/physics/linear-rotational-5-2';
import { LinRot52Viewport } from './linrot52/LinRot52Viewport';
import { LinRot52AnalysisPanel } from './linrot52/LinRot52AnalysisPanel';

export interface LinRot52WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

export function LinRot52Workbench({
  externalViewMode = '3d',
}: LinRot52WorkbenchProps) {
  const [params, setParams] = useState<LinRot52Params>(DEFAULT_LINROT_52_PARAMS);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);

  useSceneSnapshotBridge(
    'linrot52',
    () => ({ params, isPlaying }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
      if (typeof saved.isPlaying === 'boolean') setIsPlaying(saved.isPlaying);
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);

  const evaluation = useMemo(() => evaluateLinRot52(params), [params]);

  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isPlaying) {
      lastTsRef.current = null;
      return;
    }
    const tick = (ts: number) => {
      if (lastTsRef.current === null) {
        lastTsRef.current = ts;
      }
      const dt = Math.min((ts - lastTsRef.current) / 1000, 0.05);
      lastTsRef.current = ts;
      setParams((prev) => {
        const nextT = prev.simTimeS + dt;
        return {
          ...prev,
          simTimeS: nextT > TOTAL_WINDOW_52_S ? nextT - TOTAL_WINDOW_52_S : nextT,
        };
      });
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying]);

  const updateParam = useCallback(
    <K extends keyof LinRot52Params>(key: K, value: LinRot52Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<LinRot52Params>) => {
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    setParams((prev) => ({ ...prev, simTimeS: 0 }));
  }, []);

  const modeButtons: Array<{ id: LinRot52Mode; label: string; icon: React.ReactNode }> = [
    { id: 'arc_unroller', label: 'Arc & Ribbon', icon: <Ruler className="w-3.5 h-3.5" /> },
    { id: 'multi_radius', label: 'Rigid Multi-r', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'total_accel', label: 'a_T & a_c Lab', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'coupled_pulleys', label: 'Belt Pulleys', icon: <GitFork className="w-3.5 h-3.5" /> },
  ];

  const pt = evaluation.primaryPoint;
  const { pulley1, pulley2, radiusRatioR1OverR2 } = evaluation.coupled;

  const bottomInsight =
    params.mode === 'arc_unroller'
      ? `EK 5.2.A.1: Unwound ribbon equals rim arc: Δs = r·Δθ = (${pt.radiusM.toFixed(2)} m)(${Math.abs(evaluation.deltaThetaSignedRad).toFixed(2)} rad) = ${pt.arcLengthMagM.toFixed(2)} m.`
      : params.mode === 'multi_radius'
      ? `EK 5.2.A.3: Rigid probes share ω = ${Math.abs(evaluation.omegaSignedRadS).toFixed(2)} rad/s (${evaluation.omegaSense}), while linear speed scales as v = rω.`
      : params.mode === 'total_accel'
      ? `EK 5.2.A.2: Orthogonal a_T = rα (${pt.tangentialAccelMagMS2.toFixed(2)}) & a_c = rω² (${pt.centripetalAccelMS2.toFixed(2)}) give |a_net| = ${pt.totalAccelMagMS2.toFixed(2)} m/s².`
      : `LO 5.2.A: Shared belt speed v = ${pulley1.linearSpeedMagMS.toFixed(2)} m/s couples pulleys via ω₂ = (R₁/R₂)ω₁ = ${radiusRatioR1OverR2.toFixed(2)}·ω₁.`;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)] select-none">
      {/* Full-Bleed 3D / 2D WebGL Viewport */}
      <LinRot52Viewport
        params={params}
        evaluation={evaluation}
        viewMode={externalViewMode}
      />

      {/* Top Center Topic 5.2 Equation & CED Badge */}
      <div
        data-testid="linrot52-header-badge"
        className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/92 border border-emerald-500/30 shadow-xl"
      >
        <div className="flex items-center gap-2">
          <Disc className="w-4 h-4 text-emerald-400" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-emerald-300">
            Topic 5.2 • Linear ↔ Rotational
          </span>
        </div>
        <div className="h-4 w-px bg-emerald-500/25" />
        <MathFormula formulaKey="sim-linrot52-header" className="text-emerald-100 text-xs" />
        <button
          type="button"
          data-testid="linrot52-ced-btn"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/25 transition-colors"
        >
          <BookOpen className="w-3 h-3" />
          CED 5.2
        </button>
      </div>

      {/* Left Controls Dock */}
      <aside
        data-testid="linrot52-controls-dock"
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
                    data-testid={`linrot52-mode-${mb.id}`}
                    onClick={() => updateParam('mode', mb.id)}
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

          {/* Boundary Statement CW / CCW Positive Sign Convention */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-emerald-300/85">
              <span>Positive Rotation (+)</span>
              <span className="text-emerald-400/80">CW / CCW Only</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="linrot52-sign-ccw"
                onClick={() => updateParam('signConvention', 'ccw_pos')}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-[11px] font-mono transition-colors ${
                  params.signConvention === 'ccw_pos'
                    ? 'bg-emerald-500/22 border-emerald-400 text-emerald-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-300/75 hover:border-emerald-400/45'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                CCW = +
              </button>
              <button
                type="button"
                data-testid="linrot52-sign-cw"
                onClick={() => updateParam('signConvention', 'cw_pos')}
                className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-[11px] font-mono transition-colors ${
                  params.signConvention === 'cw_pos'
                    ? 'bg-emerald-500/22 border-emerald-400 text-emerald-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-300/75 hover:border-emerald-400/45'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5" />
                CW = +
              </button>
            </div>
          </div>

          {/* Playback Controls + Time Scrubber */}
          <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="linrot52-play-toggle"
                onClick={() => setIsPlaying((p) => !p)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-[11px] font-mono font-semibold transition-colors ${
                  isPlaying
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-100 hover:bg-amber-500/30'
                    : 'bg-emerald-500/22 border-emerald-400 text-emerald-100 hover:bg-emerald-500/30'
                }`}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                data-testid="linrot52-reset-btn"
                onClick={handleReset}
                className="px-2.5 py-1.5 rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] text-[11px] font-mono text-emerald-200 hover:border-emerald-400/55"
                title="Reset time to 0 s"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] font-mono text-emerald-200/85 tabular-nums">
                <span>Time t</span>
                <span data-testid="linrot52-time-readout" className="text-emerald-300 font-semibold">
                  {evaluation.timeS.toFixed(2)} s
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={TOTAL_WINDOW_52_S}
                step={0.05}
                value={params.simTimeS}
                onChange={(e) => {
                  setIsPlaying(false);
                  updateParam('simTimeS', Number(e.target.value));
                }}
                className="w-full accent-emerald-400 h-1.5 cursor-pointer"
              />
            </div>
          </div>

          {/* Live Telemetry Readouts (2x2 Tabular Grid) */}
          <div className="grid grid-cols-2 gap-1.5">
            {params.mode === 'coupled_pulleys' ? (
              <>
                <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] px-2.5 py-1.5">
                  <div className="text-[9.5px] font-mono text-emerald-300/80">Belt Speed |v|</div>
                  <div className="text-[13px] font-mono font-bold text-sky-300 tabular-nums">
                    {pulley1.linearSpeedMagMS.toFixed(2)} m/s
                  </div>
                </div>
                <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] px-2.5 py-1.5">
                  <div className="text-[9.5px] font-mono text-emerald-300/80">Ratio R₁ / R₂</div>
                  <div className="text-[13px] font-mono font-bold text-amber-300 tabular-nums">
                    {radiusRatioR1OverR2.toFixed(2)}×
                  </div>
                </div>
                <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] px-2.5 py-1.5">
                  <div className="text-[9.5px] font-mono text-emerald-300/80">
                    ω₁ ({pulley1.omegaSense})
                  </div>
                  <div className="text-[13px] font-mono font-bold text-emerald-300 tabular-nums">
                    {pulley1.omegaSignedRadS.toFixed(2)} rad/s
                  </div>
                </div>
                <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] px-2.5 py-1.5">
                  <div className="text-[9.5px] font-mono text-emerald-300/80">
                    ω₂ ({pulley2.omegaSense})
                  </div>
                  <div className="text-[13px] font-mono font-bold text-sky-200 tabular-nums">
                    {pulley2.omegaSignedRadS.toFixed(2)} rad/s
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] px-2.5 py-1.5">
                  <div className="text-[9.5px] font-mono text-emerald-300/80">Arc Δs = rΔθ</div>
                  <div
                    data-testid="linrot52-arc-readout"
                    className="text-[13px] font-mono font-bold text-emerald-300 tabular-nums"
                  >
                    {pt.arcLengthMagM.toFixed(2)} m
                  </div>
                </div>
                <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] px-2.5 py-1.5">
                  <div className="text-[9.5px] font-mono text-emerald-300/80">
                    Speed v = rω ({evaluation.omegaSense})
                  </div>
                  <div className="text-[13px] font-mono font-bold text-sky-300 tabular-nums">
                    {pt.linearSpeedMagMS.toFixed(2)} m/s
                  </div>
                </div>
                <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] px-2.5 py-1.5">
                  <div className="text-[9.5px] font-mono text-emerald-300/80">
                    Tangential a_T ({evaluation.alphaSense})
                  </div>
                  <div className="text-[13px] font-mono font-bold text-amber-300 tabular-nums">
                    {pt.tangentialAccelMagMS2.toFixed(2)} m/s²
                  </div>
                </div>
                <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] px-2.5 py-1.5">
                  <div className="text-[9.5px] font-mono text-emerald-300/80">
                    Centripetal a_c = rω²
                  </div>
                  <div className="text-[13px] font-mono font-bold text-rose-300 tabular-nums">
                    {pt.centripetalAccelMS2.toFixed(2)} m/s²
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Rotational Kinematics Sliders */}
          <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2.5">
            <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/85">
              Rotational Drive Parameters
            </div>

            {/* Initial angular velocity omega0 */}
            <div className="space-y-1">
              <div className="flex justify-between text-[10.5px] font-mono tabular-nums">
                <span className="text-emerald-100/90">Initial ω₀</span>
                <span className="text-sky-300">{params.omega0RadS.toFixed(2)} rad/s</span>
              </div>
              <input
                type="range"
                min={-2.5}
                max={2.5}
                step={0.05}
                value={params.omega0RadS}
                onChange={(e) => updateParam('omega0RadS', Number(e.target.value))}
                className="w-full accent-sky-400 h-1.5 cursor-pointer"
              />
            </div>

            {/* Angular acceleration alpha */}
            <div className="space-y-1">
              <div className="flex justify-between text-[10.5px] font-mono tabular-nums">
                <span className="text-emerald-100/90">Angular α</span>
                <span className="text-amber-300">{params.alphaRadS2.toFixed(2)} rad/s²</span>
              </div>
              <input
                type="range"
                min={-1.2}
                max={1.2}
                step={0.05}
                value={params.alphaRadS2}
                onChange={(e) => updateParam('alphaRadS2', Number(e.target.value))}
                className="w-full accent-amber-400 h-1.5 cursor-pointer"
              />
            </div>

            {/* Mode-Specific Geometry Sliders */}
            {(params.mode === 'arc_unroller' || params.mode === 'total_accel') && (
              <div className="space-y-1 pt-1 border-t border-emerald-500/15">
                <div className="flex justify-between text-[10.5px] font-mono tabular-nums">
                  <span className="text-emerald-100/90">Distance from Axis r</span>
                  <span className="text-emerald-300">{params.radiusM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={MIN_WHEEL_RADIUS_M}
                  max={MAX_WHEEL_RADIUS_M}
                  step={0.05}
                  value={params.radiusM}
                  onChange={(e) => updateParam('radiusM', Number(e.target.value))}
                  className="w-full accent-emerald-400 h-1.5 cursor-pointer"
                />
                <div className="flex gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      handleApplyPreset({ omega0RadS: 1.5, alphaRadS2: 0, simTimeS: 2.0 })
                    }
                    className="flex-1 py-1 rounded border border-emerald-500/25 bg-[var(--surface-canvas)] text-[10px] font-mono text-emerald-200 hover:border-emerald-400/55"
                  >
                    Const. ω (α=0)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleApplyPreset({ omega0RadS: 1.8, alphaRadS2: -0.65, simTimeS: 1.2 })
                    }
                    className="flex-1 py-1 rounded border border-emerald-500/25 bg-[var(--surface-canvas)] text-[10px] font-mono text-amber-200 hover:border-amber-400/55"
                  >
                    Braking
                  </button>
                </div>
              </div>
            )}

            {params.mode === 'multi_radius' && (
              <div className="space-y-2 pt-1 border-t border-emerald-500/15">
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10px] font-mono tabular-nums">
                    <span className="text-sky-300">Inner Probe r₁</span>
                    <span>{params.probe1RadiusM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.25}
                    max={1.45}
                    step={0.05}
                    value={params.probe1RadiusM}
                    onChange={(e) => updateParam('probe1RadiusM', Number(e.target.value))}
                    className="w-full accent-sky-400 h-1.5 cursor-pointer"
                  />
                </div>
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10px] font-mono tabular-nums">
                    <span className="text-amber-300">Mid Probe r₂</span>
                    <span>{params.probe2RadiusM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.25}
                    max={1.45}
                    step={0.05}
                    value={params.probe2RadiusM}
                    onChange={(e) => updateParam('probe2RadiusM', Number(e.target.value))}
                    className="w-full accent-amber-400 h-1.5 cursor-pointer"
                  />
                </div>
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10px] font-mono tabular-nums">
                    <span className="text-emerald-300">Outer Probe r₃</span>
                    <span>{params.probe3RadiusM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.25}
                    max={1.45}
                    step={0.05}
                    value={params.probe3RadiusM}
                    onChange={(e) => updateParam('probe3RadiusM', Number(e.target.value))}
                    className="w-full accent-emerald-400 h-1.5 cursor-pointer"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleApplyPreset({
                      probe1RadiusM: 0.45,
                      probe2RadiusM: 0.9,
                      probe3RadiusM: 1.35,
                    })
                  }
                  className="w-full py-1 rounded border border-emerald-500/25 bg-[var(--surface-canvas)] text-[10px] font-mono text-emerald-200 hover:border-emerald-400/55"
                >
                  Snap 1 : 2 : 3 Radius Ratio
                </button>
              </div>
            )}

            {params.mode === 'coupled_pulleys' && (
              <div className="space-y-2 pt-1 border-t border-emerald-500/15">
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10.5px] font-mono tabular-nums">
                    <span className="text-emerald-300">Drive Pulley R₁</span>
                    <span>{params.pulley1RadiusM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.35}
                    max={1.3}
                    step={0.05}
                    value={params.pulley1RadiusM}
                    onChange={(e) => updateParam('pulley1RadiusM', Number(e.target.value))}
                    className="w-full accent-emerald-400 h-1.5 cursor-pointer"
                  />
                </div>
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10.5px] font-mono tabular-nums">
                    <span className="text-sky-300">Driven Pulley R₂</span>
                    <span>{params.pulley2RadiusM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.35}
                    max={1.3}
                    step={0.05}
                    value={params.pulley2RadiusM}
                    onChange={(e) => updateParam('pulley2RadiusM', Number(e.target.value))}
                    className="w-full accent-sky-400 h-1.5 cursor-pointer"
                  />
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleApplyPreset({ pulley1RadiusM: 1.0, pulley2RadiusM: 0.5 })
                    }
                    className="flex-1 py-1 rounded border border-emerald-500/25 bg-[var(--surface-canvas)] text-[10px] font-mono text-emerald-200 hover:border-emerald-400/55"
                  >
                    2:1 Speed-Up
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleApplyPreset({ pulley1RadiusM: 0.5, pulley2RadiusM: 1.0 })
                    }
                    className="flex-1 py-1 rounded border border-emerald-500/25 bg-[var(--surface-canvas)] text-[10px] font-mono text-sky-200 hover:border-sky-400/55"
                  >
                    1:2 Gear-Down
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Visual Guides Toggle Row */}
          <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/85">
              <Eye className="w-3 h-3" />
              <span>Visual Guides</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[10.5px] font-mono">
              <button
                type="button"
                onClick={() => updateParam('showVelocityVectors', !params.showVelocityVectors)}
                className={`py-1 px-2 rounded border transition-colors ${
                  params.showVelocityVectors
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-300/60'
                }`}
              >
                Tangent v
              </button>
              <button
                type="button"
                onClick={() => updateParam('showAccelVectors', !params.showAccelVectors)}
                className={`py-1 px-2 rounded border transition-colors ${
                  params.showAccelVectors
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-300/60'
                }`}
              >
                Accel a_T, a_c
              </button>
              <button
                type="button"
                onClick={() => updateParam('showArcRibbon', !params.showArcRibbon)}
                className={`py-1 px-2 rounded border transition-colors ${
                  params.showArcRibbon
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-300/60'
                }`}
              >
                Arc / Ribbon
              </button>
              <button
                type="button"
                onClick={() => updateParam('showSpeedProfile', !params.showSpeedProfile)}
                className={`py-1 px-2 rounded border transition-colors ${
                  params.showSpeedProfile
                    ? 'bg-violet-500/20 border-violet-400/60 text-violet-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-300/60'
                }`}
              >
                v(r) Profile
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Analysis & AP Skills Panel */}
      <LinRot52AnalysisPanel
        params={params}
        evaluation={evaluation}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Key Insight Strip */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[740px] px-4 py-1.5 rounded-lg bg-[var(--surface-elevated)]/92 border border-emerald-500/25 text-[11px] font-mono text-emerald-100/95 shadow-lg truncate">
        {bottomInsight}
      </div>

      {/* AP Physics C CED 5.2 Reference Modal */}
      {showCedModal && (
        <div
          data-testid="linrot52-ced-modal"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-xl rounded-2xl bg-[var(--surface-elevated)] border border-emerald-500/35 shadow-2xl overflow-hidden text-emerald-50">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-emerald-500/20 bg-emerald-950/50">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-emerald-300">
                  AP Physics C: Mechanics • Unit 5
                </div>
                <h2 className="text-base font-bold text-white">
                  Topic 5.2: Connecting Linear and Rotational Motion
                </h2>
              </div>
              <button
                type="button"
                data-testid="linrot52-ced-close"
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-lg bg-emerald-950/60 border border-emerald-500/30 text-emerald-200 hover:bg-emerald-800/40"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs leading-relaxed max-h-[75vh] overflow-y-auto">
              <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/25 p-3.5 space-y-2">
                <div className="text-[10.5px] font-mono uppercase tracking-wider text-emerald-300 font-bold">
                  Learning Objective 5.2.A
                </div>
                <p className="text-emerald-50/90">
                  Describe the linear motion of a point on a rotating rigid system that corresponds
                  to the rotational motion of that point, and vice versa.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <MathFormula formulaKey="sim-linrot52-arc" className="text-emerald-200 text-xs" />
                  <MathFormula formulaKey="sim-linrot52-rates" className="text-sky-200 text-xs" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10.5px] font-mono uppercase tracking-wider text-emerald-300 font-bold">
                  Essential Knowledge
                </div>
                <ul className="space-y-1.5 text-emerald-100/85 list-disc pl-4">
                  <li>
                    <strong className="text-emerald-200">5.2.A.1:</strong> For a point at distance{' '}
                    <span className="font-mono">r</span> from a fixed axis of rotation, linear
                    distance <span className="font-mono">Δs = rΔθ</span>.
                  </li>
                  <li>
                    <strong className="text-emerald-200">5.2.A.2:</strong> Derived linear velocity
                    and tangential acceleration relations:{' '}
                    <span className="font-mono">s = rθ</span>,{' '}
                    <span className="font-mono">v = rω</span>,{' '}
                    <span className="font-mono">a_T = rα</span> (with inward{' '}
                    <span className="font-mono">a_c = v²/r = rω²</span>).
                  </li>
                  <li>
                    <strong className="text-emerald-200">5.2.A.3:</strong> For a rigid system, all
                    points within that system have the same angular velocity{' '}
                    <span className="font-mono">ω</span> and angular acceleration{' '}
                    <span className="font-mono">α</span>.
                  </li>
                </ul>
              </div>

              <div className="rounded-xl bg-amber-950/30 border border-amber-500/30 p-3 space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300 font-bold">
                  Boundary Statement
                </div>
                <p className="text-amber-100/90 text-[11.5px]">
                  Rotational directions for a point or rigid body are strictly described as{' '}
                  <strong>clockwise (CW)</strong> or <strong>counterclockwise (CCW)</strong> with
                  respect to the fixed axis of rotation. Right-hand-rule axial vector directions are
                  not assessed on the exam.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg bg-emerald-950/35 border border-emerald-500/20 p-2">
                  <span className="font-mono text-emerald-300 font-bold">1.C</span> — Qualitative
                  graph sketches of model features.
                </div>
                <div className="rounded-lg bg-emerald-950/35 border border-emerald-500/20 p-2">
                  <span className="font-mono text-emerald-300 font-bold">2.A</span> — Symbolic
                  derivation from known quantities.
                </div>
                <div className="rounded-lg bg-emerald-950/35 border border-emerald-500/20 p-2">
                  <span className="font-mono text-emerald-300 font-bold">2.C</span> — Compare
                  physical quantities across locations/scenarios.
                </div>
                <div className="rounded-lg bg-emerald-950/35 border border-emerald-500/20 p-2">
                  <span className="font-mono text-emerald-300 font-bold">3.B</span> — Apply laws &
                  definitions to evaluate claims.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
