'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useState } from 'react';
import {
  BookOpen,
  CircleDot,
  Compass,
  Magnet,
  Minus,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  X,
  Zap,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_MAG123_PARAMS,
  computeMag123State,
  type Mag123Mode,
  type Mag123Params,
  type WireForceScenarioId,
} from '@/lib/physics/mag-12-3';
import { Mag123Viewport } from './mag123/Mag123Viewport';
import { Mag123AnalysisPanel } from './mag123/Mag123AnalysisPanel';

export interface Mag123WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

export function Mag123Workbench({
  externalViewMode = '3d',
}: Mag123WorkbenchProps) {
  const [params, setParams] = useState<Mag123Params>(DEFAULT_MAG123_PARAMS);

  useSceneSnapshotBridge(
    'mag123',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetSimNonce, setResetSimNonce] = useState<number>(0);

  const result = useMemo(() => computeMag123State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof Mag123Params>(key: K, value: Mag123Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<Mag123Params>) => {
    setResetSimNonce((n) => n + 1);
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const handleReset = useCallback(() => {
    setParams(DEFAULT_MAG123_PARAMS);
    setResetSimNonce((n) => n + 1);
  }, []);

  const modeButtons: Array<{ id: Mag123Mode; label: string; icon: React.ReactNode }> = [
    { id: 'straight_bisector', label: 'Wire Bisector', icon: <Minus className="w-3.5 h-3.5" /> },
    { id: 'circular_arc_center', label: 'Loop / Arc O', icon: <CircleDot className="w-3.5 h-3.5" /> },
    { id: 'loop_axial_field', label: 'Loop Axis B_x', icon: <Orbit className="w-3.5 h-3.5" /> },
    { id: 'wire_force_integral', label: 'Wire Force F_B', icon: <Zap className="w-3.5 h-3.5" /> },
  ];

  const liveProofText = useMemo(() => {
    if (params.mode === 'straight_bisector') {
      const s = result.straight;
      return `B_exact = ${Math.abs(s.bExactMicroT).toFixed(2)} µT (${(s.fractionOfInfinite * 100).toFixed(1)}% of ∞-wire ${Math.abs(s.bInfiniteLimitMicroT).toFixed(2)} µT)  |  Riemann Err = ${s.riemannErrorPct.toFixed(2)}%`;
    }
    if (params.mode === 'circular_arc_center') {
      const a = result.arc;
      return `B_center = ${Math.abs(a.bNetMicroT).toFixed(2)} µT (${a.bNetMicroT >= 0 ? '⊙ +z' : '⊗ −z'})  |  Radial Leads = 0.00 µT  |  Full Loop μ₀I/(2R) = ${Math.abs(a.fullLoopRefMicroT).toFixed(2)} µT`;
    }
    if (params.mode === 'loop_axial_field') {
      const ax = result.axial;
      return `B_x(${ax.axialXM.toFixed(2)} m) = ${Math.abs(ax.bExactAxialMicroT).toFixed(2)} µT (${(Math.abs(ax.ratioToCenter) * 100).toFixed(1)}% B_0)  |  Twin dB_⊥ Sum = 0.00 µT`;
    }
    const wf = result.wireForce;
    return params.forceScenario === 'parallel_wires'
      ? `${wf.forceDirectionLabel}  |  F/L = μ₀I₁I₂/(2πd) = ${(wf.forcePerLengthNM * 1e4).toFixed(2)}×10⁻⁴ N/m`
      : `F_B = ∫I(dℓ×B) = ${wf.fNetExactN.toFixed(2)} N  |  ${wf.forceDirectionLabel}`;
  }, [params.mode, params.forceScenario, result]);

  const bottomInsight = useMemo(() => {
    if (params.mode === 'straight_bisector') {
      return `EK 12.3.A.1–2: Every segment dℓ⃗ yields dB⃗ = (μ₀/4π)I(dℓ⃗×r̂)/r² strictly tangent to concentric circles around the wire (zero radial or parallel component); as L ≫ a, B → μ₀I/(2πa)!`;
    }
    if (params.mode === 'circular_arc_center') {
      return `EK 12.3.A.3 & Boundary Case #3: Straight radial extensions aimed at center O have dℓ⃗ ∥ r̂ ⇒ B = 0; only the circular arc contributes B = μ₀Iθ/(4πR), reducing to μ₀I/(2R) for a full 360° loop!`;
    }
    if (params.mode === 'loop_axial_field') {
      return `Boundary Case #2: Along a circular loop’s central axis, diametrically opposite elements cancel radial dB_⊥ identically, leaving pure axial B_x = μ₀NIR²/[2(R²+x²)^(3/2)]!`;
    }
    if (params.forceScenario === 'semicircle_in_b') {
      return `EK 12.3.B.1: Integrating F⃗_B = ∫I(dℓ⃗×B⃗) in uniform B⃗ depends ONLY on the net displacement L⃗_eff between endpoints — so a semicircle of radius R feels the exact same force I(2R)B as its straight diameter!`;
    }
    if (params.forceScenario === 'parallel_wires') {
      return `LO 12.3.A + 12.3.B: Parallel currents in the SAME direction attract while OPPOSITE currents repel with equal Newton’s-3rd-Law force per length F/L = μ₀I₁I₂/(2πd)!`;
    }
    return `EK 12.3.B.1: For a straight wire in uniform B⃗, F_B = I L B sinθ peaks at θ = 90° and drops to zero when the wire is parallel to B⃗ (θ = 0°).`;
  }, [params.mode, params.forceScenario]);

  return (
    <div
      data-testid="mag123-workbench"
      className="relative w-full h-screen overflow-hidden bg-[var(--surface-canvas)] text-slate-100 select-none"
    >
      <Mag123Viewport
        params={params}
        result={result}
        viewMode={externalViewMode}
        resetSimNonce={resetSimNonce}
      />

      {/* Top-Center Header */}
      <header className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/30 shadow-xl">
        <div className="flex items-center gap-2">
          <Magnet className="w-4 h-4 text-sky-400" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-sky-200 whitespace-nowrap">
            Topic 12.3 • Wires &amp; Biot–Savart Law
          </span>
        </div>
        <div className="h-4 w-px bg-sky-500/25" />
        <MathFormula formulaKey="sim-mag123-header" className="text-sky-100 text-xs" />
        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/40 text-[10px] font-mono text-sky-200 hover:bg-sky-500/25 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-3 h-3" />
          <span>CED 12.3</span>
        </button>
      </header>

      {/* Live Proof Strip */}
      <div className="fixed top-[110px] left-1/2 -translate-x-1/2 z-20 px-3.5 py-1 rounded-lg bg-[var(--surface-elevated)]/95 border border-sky-400/35 shadow-lg text-[11px] font-mono font-semibold text-sky-200 whitespace-nowrap">
        {liveProofText}
      </div>

      {/* Left Controls Dock */}
      <aside
        aria-label="Topic 12.3 Biot-Savart Controls"
        className="fixed left-4 top-[68px] bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden text-slate-100"
      >
        <div className="px-3.5 py-2.5 border-b border-sky-500/20 bg-[var(--surface-elevated)] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-200">
              Biot–Savart Lab
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => updateParam('isPlaying', !params.isPlaying)}
              title={params.isPlaying ? 'Pause' : 'Play'}
              className="p-1.5 rounded-md bg-[var(--surface-elevated)] hover:bg-sky-950/60 border border-sky-500/25 text-sky-300"
            >
              {params.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Reset lab & camera"
              className="p-1.5 rounded-md bg-[var(--surface-elevated)] hover:bg-sky-950/60 border border-sky-500/25 text-sky-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 4 Interactive Mode Tabs */}
        <div className="p-2.5 border-b border-sky-500/20 bg-[var(--surface-elevated)]">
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
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[10.5px] font-bold border transition-colors ${
                    active
                      ? 'bg-sky-500/25 border-sky-400 text-sky-50 shadow-inner'
                      : 'bg-[var(--surface-elevated)] border-sky-500/20 text-sky-200/75 hover:border-sky-400/45 hover:text-sky-50'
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
          {/* Shared Current Control */}
          <div className="space-y-1">
            <div className="flex justify-between text-[11px]">
              <span>Wire Current I</span>
              <span className="font-mono text-amber-300 font-bold">
                {params.currentReversed ? '−' : '+'}{params.currentA} A
              </span>
            </div>
            <input type="range" min={1} max={25} step={1} value={params.currentA} onChange={(e) => updateParam('currentA', Number(e.target.value))} className="w-full accent-amber-400" />
            <button
              type="button"
              onClick={() => updateParam('currentReversed', !params.currentReversed)}
              className="w-full py-1 rounded-md bg-[var(--surface-elevated)] border border-sky-500/25 text-[10px] font-bold text-sky-200 hover:bg-sky-500/20"
            >
              Reverse Current Direction ({params.currentReversed ? 'Flipped' : 'Standard'})
            </button>
          </div>

          {/* MODE 1: Straight Wire Bisector */}
          {params.mode === 'straight_bisector' && (
            <div className="space-y-2.5 pt-1 border-t border-sky-500/20">
              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Wire Length L</span>
                  <span className="font-mono text-sky-300 font-bold">{params.wireLengthM.toFixed(1)} m</span>
                </div>
                <input type="range" min={0.2} max={4.0} step={0.1} value={params.wireLengthM} onChange={(e) => updateParam('wireLengthM', Number(e.target.value))} className="w-full accent-sky-400" />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Bisector Distance a</span>
                  <span className="font-mono text-emerald-300 font-bold">{params.bisectorDistAM.toFixed(2)} m</span>
                </div>
                <input type="range" min={0.05} max={0.8} step={0.05} value={params.bisectorDistAM} onChange={(e) => updateParam('bisectorDistAM', Number(e.target.value))} className="w-full accent-emerald-400" />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Inspect Element dℓ_k</span>
                  <span className="font-mono text-amber-300">{(params.highlightSegmentFrac * 100).toFixed(0)}%</span>
                </div>
                <input type="range" min={0.05} max={0.95} step={0.05} value={params.highlightSegmentFrac} onChange={(e) => updateParam('highlightSegmentFrac', Number(e.target.value))} className="w-full accent-amber-400" />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Riemann Segments N</span>
                  <span className="font-mono text-slate-300">{params.riemannSegments}</span>
                </div>
                <input type="range" min={6} max={48} step={2} value={params.riemannSegments} onChange={(e) => updateParam('riemannSegments', Number(e.target.value))} className="w-full accent-sky-400" />
              </div>
            </div>
          )}

          {/* MODE 2: Circular Loop & Arc Center */}
          {params.mode === 'circular_arc_center' && (
            <div className="space-y-2.5 pt-1 border-t border-sky-500/20">
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => updateParam('arcGeometry', 'single_arc')}
                  className={`py-1 rounded-md border text-[10px] font-bold ${
                    params.arcGeometry === 'single_arc'
                      ? 'bg-sky-500/25 border-sky-400 text-sky-50'
                      : 'bg-[var(--surface-elevated)] border-sky-500/20 text-slate-400'
                  }`}
                >
                  Single Arc / Loop
                </button>
                <button
                  type="button"
                  onClick={() => updateParam('arcGeometry', 'concentric_hairpin')}
                  className={`py-1 rounded-md border text-[10px] font-bold ${
                    params.arcGeometry === 'concentric_hairpin'
                      ? 'bg-sky-500/25 border-sky-400 text-sky-50'
                      : 'bg-[var(--surface-elevated)] border-sky-500/20 text-slate-400'
                  }`}
                >
                  Dual-Arc Hairpin
                </button>
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Arc Angle θ</span>
                  <span className="font-mono text-emerald-300 font-bold">{params.arcAngleDeg}°</span>
                </div>
                <input type="range" min={30} max={360} step={15} value={params.arcAngleDeg} onChange={(e) => updateParam('arcAngleDeg', Number(e.target.value))} className="w-full accent-emerald-400" />
                <div className="grid grid-cols-4 gap-1 pt-0.5">
                  {[90, 180, 270, 360].map((deg) => (
                    <button key={deg} type="button" onClick={() => updateParam('arcAngleDeg', deg)} className="py-0.5 rounded bg-[var(--surface-elevated)] border border-sky-500/25 text-[9.5px] font-mono text-sky-200 hover:bg-sky-500/20">
                      {deg}°
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>{params.arcGeometry === 'concentric_hairpin' ? 'Inner Radius R₁' : 'Radius R'}</span>
                  <span className="font-mono text-amber-300 font-bold">{params.arcRadius1M.toFixed(2)} m</span>
                </div>
                <input type="range" min={0.08} max={0.45} step={0.02} value={params.arcRadius1M} onChange={(e) => updateParam('arcRadius1M', Number(e.target.value))} className="w-full accent-amber-400" />
              </div>

              {params.arcGeometry === 'concentric_hairpin' && (
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span>Outer Radius R₂</span>
                    <span className="font-mono text-sky-300 font-bold">{params.arcRadius2M.toFixed(2)} m</span>
                  </div>
                  <input type="range" min={0.16} max={0.65} step={0.02} value={params.arcRadius2M} onChange={(e) => updateParam('arcRadius2M', Number(e.target.value))} className="w-full accent-sky-400" />
                </div>
              )}
            </div>
          )}

          {/* MODE 3: Circular Loop Central Axis */}
          {params.mode === 'loop_axial_field' && (
            <div className="space-y-2.5 pt-1 border-t border-sky-500/20">
              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Axial Position x</span>
                  <span className="font-mono text-emerald-300 font-bold">{params.axialPosXM >= 0 ? '+' : ''}{params.axialPosXM.toFixed(2)} m</span>
                </div>
                <input type="range" min={-1.0} max={1.0} step={0.05} value={params.axialPosXM} onChange={(e) => updateParam('axialPosXM', Number(e.target.value))} className="w-full accent-emerald-400" />
                <button type="button" onClick={() => updateParam('axialPosXM', 0)} className="w-full py-0.5 rounded bg-[var(--surface-elevated)] border border-sky-500/25 text-[9.5px] font-mono text-emerald-200">
                  Snap to Center (x = 0 ⇒ B = μ₀NI / 2R)
                </button>
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Loop Radius R</span>
                  <span className="font-mono text-sky-300 font-bold">{params.loopRadiusM.toFixed(2)} m</span>
                </div>
                <input type="range" min={0.1} max={0.5} step={0.05} value={params.loopRadiusM} onChange={(e) => updateParam('loopRadiusM', Number(e.target.value))} className="w-full accent-sky-400" />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Coil Turns N</span>
                  <span className="font-mono text-amber-300 font-bold">{params.loopTurnsN}</span>
                </div>
                <input type="range" min={1} max={10} step={1} value={params.loopTurnsN} onChange={(e) => updateParam('loopTurnsN', Number(e.target.value))} className="w-full accent-amber-400" />
              </div>
            </div>
          )}

          {/* MODE 4: Wire Force Integral */}
          {params.mode === 'wire_force_integral' && (
            <div className="space-y-2.5 pt-1 border-t border-sky-500/20">
              <div className="space-y-1">
                {(
                  [
                    { id: 'semicircle_in_b', label: 'Semicircle ∫I(dℓ×B)' },
                    { id: 'straight_in_b', label: 'Straight Wire I(L×B)' },
                    { id: 'parallel_wires', label: 'Two Parallel Wires' },
                  ] as Array<{ id: WireForceScenarioId; label: string }>
                ).map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => updateParam('forceScenario', sc.id)}
                    className={`w-full py-1.5 px-2.5 rounded-lg border text-[10.5px] font-bold text-left ${
                      params.forceScenario === sc.id
                        ? 'bg-sky-500/25 border-sky-400 text-sky-50'
                        : 'bg-[var(--surface-elevated)] border-sky-500/20 text-slate-300'
                    }`}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>

              {params.forceScenario !== 'parallel_wires' ? (
                <>
                  <div className="space-y-0.5">
                    <div className="flex justify-between text-[11px]">
                      <span>External Field B</span>
                      <span className="font-mono text-sky-300 font-bold">{params.extFieldBT.toFixed(2)} T</span>
                    </div>
                    <input type="range" min={0.05} max={1.0} step={0.05} value={params.extFieldBT} onChange={(e) => updateParam('extFieldBT', Number(e.target.value))} className="w-full accent-sky-400" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex justify-between text-[11px]">
                      <span>{params.forceScenario === 'semicircle_in_b' ? 'Chord Diameter 2R' : 'Wire Length L'}</span>
                      <span className="font-mono text-amber-300 font-bold">{params.forceWireLengthM.toFixed(2)} m</span>
                    </div>
                    <input type="range" min={0.2} max={1.5} step={0.1} value={params.forceWireLengthM} onChange={(e) => updateParam('forceWireLengthM', Number(e.target.value))} className="w-full accent-amber-400" />
                  </div>
                  {params.forceScenario === 'straight_in_b' && (
                    <div className="space-y-0.5">
                      <div className="flex justify-between text-[11px]">
                        <span>Angle θ (I to B⃗)</span>
                        <span className="font-mono text-emerald-300 font-bold">{params.wireAngleDeg}°</span>
                      </div>
                      <input type="range" min={0} max={90} step={5} value={params.wireAngleDeg} onChange={(e) => updateParam('wireAngleDeg', Number(e.target.value))} className="w-full accent-emerald-400" />
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => updateParam('parallelSameDir', true)}
                      className={`py-1 rounded border text-[10px] font-bold ${
                        params.parallelSameDir
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                          : 'bg-[var(--surface-elevated)] border-sky-500/20 text-slate-400'
                      }`}
                    >
                      Same Dir (Attract)
                    </button>
                    <button
                      type="button"
                      onClick={() => updateParam('parallelSameDir', false)}
                      className={`py-1 rounded border text-[10px] font-bold ${
                        !params.parallelSameDir
                          ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                          : 'bg-[var(--surface-elevated)] border-sky-500/20 text-slate-400'
                      }`}
                    >
                      Opposite (Repel)
                    </button>
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex justify-between text-[11px]">
                      <span>Wire 2 Current I₂</span>
                      <span className="font-mono text-amber-300 font-bold">{params.secondCurrentA} A</span>
                    </div>
                    <input type="range" min={1} max={25} step={1} value={params.secondCurrentA} onChange={(e) => updateParam('secondCurrentA', Number(e.target.value))} className="w-full accent-amber-400" />
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex justify-between text-[11px]">
                      <span>Wire Separation d</span>
                      <span className="font-mono text-sky-300 font-bold">{(params.parallelDistDM * 100).toFixed(0)} cm</span>
                    </div>
                    <input type="range" min={0.04} max={0.4} step={0.02} value={params.parallelDistDM} onChange={(e) => updateParam('parallelDistDM', Number(e.target.value))} className="w-full accent-sky-400" />
                  </div>
                </>
              )}
            </div>
          )}

          {/* Visual Overlays */}
          <div className="pt-2 border-t border-sky-500/20 space-y-1.5">
            <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
              {[
                { key: 'showElementVectors' as const, label: 'dℓ & dB Vecs', color: 'accent-amber-400' },
                { key: 'showConcentricCircles' as const, label: 'B Circles', color: 'accent-sky-400' },
                { key: 'showTwinCancellation' as const, label: 'Twin dB_⊥', color: 'accent-rose-400' },
              ].map((t) => (
                <label key={t.key} className="flex items-center gap-1.5 px-2 py-1 rounded bg-[var(--surface-elevated)] border border-sky-500/15 cursor-pointer">
                  <input type="checkbox" checked={params[t.key]} onChange={(e) => updateParam(t.key, e.target.checked)} className={t.color} />
                  <span>{t.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Right AP Skills Analysis Panel */}
      <Mag123AnalysisPanel
        params={params}
        result={result}
        onUpdateParam={updateParam}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Dynamic EK Insight Bar */}
      <footer className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-20 max-w-[820px] px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/30 shadow-xl text-[11px] text-sky-100 text-center">
        {bottomInsight}
      </footer>

      {/* CED 12.3 Course Framework Modal */}
      {showCedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl rounded-2xl bg-[var(--surface-elevated)] border border-sky-400/40 shadow-2xl overflow-hidden text-slate-100">
            <div className="px-5 py-3.5 border-b border-sky-500/25 bg-[var(--surface-elevated)] flex items-center justify-between">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-sky-400">
                  AP Physics C: E&amp;M • Unit 12 • CED V.1 pp. 91–92
                </div>
                <h2 className="text-base font-bold text-slate-50">
                  Topic 12.3: Magnetic Fields of Current-Carrying Wires &amp; Biot–Savart Law
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-lg bg-[var(--surface-elevated)] border border-sky-500/25 text-sky-200 hover:bg-sky-500/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs leading-relaxed">
              <div className="p-3 rounded-lg bg-[var(--surface-elevated)] border border-sky-500/25 space-y-1">
                <div className="font-mono font-bold text-sky-300">LO 12.3.A — Field of a Current-Carrying Wire</div>
                <p>
                  <span className="font-mono text-amber-300 font-bold">12.3.A.1:</span> Biot–Savart law: <span className="font-mono text-sky-200">dB⃗ = (μ₀ / 4π) I (dℓ⃗ × r̂) / r²</span>.
                </p>
                <p>
                  <span className="font-mono text-amber-300 font-bold">12.3.A.2:</span> Magnetic field vectors around a wire segment are tangent to concentric circles centered on the wire (no radial or parallel component).
                </p>
                <p>
                  <span className="font-mono text-amber-300 font-bold">12.3.A.3:</span> Center of circular loop: <span className="font-mono text-sky-200">B_center of loop = μ₀ I / (2 R)</span>.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[var(--surface-elevated)] border border-sky-500/25 space-y-1">
                <div className="font-mono font-bold text-sky-300">LO 12.3.B — Magnetic Force on Current-Carrying Wires</div>
                <p>
                  <span className="font-mono text-amber-300 font-bold">12.3.B.1:</span> <span className="font-mono text-sky-200">F⃗_B = ∫ I (dℓ⃗ × B⃗)</span>.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[var(--surface-elevated)] border border-amber-400/35 space-y-1">
                <div className="font-mono font-bold text-amber-300">Boundary Statement (CED p. 92)</div>
                <p>
                  Quantitative Biot–Savart cases: (1) perpendicular bisector of a straight conductor, (2) central axis of a circular loop, and (3) center of a segment of a circular loop.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
