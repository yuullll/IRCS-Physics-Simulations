'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useState } from 'react';
import {
  BookOpen,
  Globe,
  Orbit,
  Pause,
  Play,
  Rocket,
  RotateCcw,
  Waypoints,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  CENTRAL_BODIES,
  DEFAULT_ORBITS66_PARAMS,
  computeOrbits66State,
  type CentralBodyId,
  type Orbits66Mode,
  type Orbits66Params,
} from '@/lib/physics/orbits-6-6';
import { Orbits66Viewport } from './orbits66/Orbits66Viewport';
import { Orbits66AnalysisPanel } from './orbits66/Orbits66AnalysisPanel';

export interface Orbits66WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

const BODY_IDS: CentralBodyId[] = ['earth', 'mars', 'moon', 'super_earth'];

export function Orbits66Workbench({
  externalViewMode = '3d',
}: Orbits66WorkbenchProps) {
  const [params, setParams] = useState<Orbits66Params>(DEFAULT_ORBITS66_PARAMS);

  useSceneSnapshotBridge(
    'orbits66',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetSimNonce, setResetSimNonce] = useState<number>(0);

  const result = useMemo(() => computeOrbits66State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof Orbits66Params>(key: K, value: Orbits66Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<Orbits66Params>) => {
    setResetSimNonce((n) => n + 1);
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const handleReset = useCallback(() => {
    setParams(DEFAULT_ORBITS66_PARAMS);
    setResetSimNonce((n) => n + 1);
  }, []);

  const modeButtons: Array<{
    id: Orbits66Mode;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'circular_orbit_energy', label: 'Circular E', icon: <Globe className="w-3.5 h-3.5" /> },
    { id: 'elliptical_conservation', label: 'Elliptical', icon: <Orbit className="w-3.5 h-3.5" /> },
    { id: 'escape_trajectory', label: 'Escape v_esc', icon: <Rocket className="w-3.5 h-3.5" /> },
    { id: 'hohmann_transfer', label: 'Orbit Shift', icon: <Waypoints className="w-3.5 h-3.5" /> },
  ];

  const liveProofText = useMemo(() => {
    if (params.mode === 'circular_orbit_energy') {
      const c = result.circular;
      return `K = +${c.kGJ.toFixed(2)} GJ  ≡  −½ U (${c.uGJ.toFixed(2)} GJ)  |  E_tot = ½ U = ${c.eTotalGJ.toFixed(2)} GJ  |  v_circ = ${c.speedKmS.toFixed(2)} km/s`;
    }
    if (params.mode === 'elliptical_conservation') {
      const el = result.elliptical;
      return `L = m r_p v_p ≡ m r_a v_a (CONST)  |  v_p / v_a = ${el.speedRatioVpToVa.toFixed(2)}×  |  E_tot = ${el.eTotalGJ.toFixed(2)} GJ (CONST)`;
    }
    if (params.mode === 'escape_trajectory') {
      const es = result.escape;
      return `v₀ = ${es.vLaunchKmS.toFixed(2)} km/s (${es.speedRatioToCirc.toFixed(2)} v_c)  |  v_esc = ${es.vEscKmS.toFixed(2)} km/s  |  E_tot = ${es.eTotalGJ.toFixed(2)} GJ  |  v_∞ = ${es.vInfinityKmS.toFixed(2)} km/s`;
    }
    const tr = result.transfer;
    return `Δv₁ = +${tr.deltaV1KmS.toFixed(2)}, Δv₂ = +${tr.deltaV2KmS.toFixed(2)} km/s  ⇒  ΔE = +${tr.workTotalNeededGJ.toFixed(2)} GJ  while  v: ${tr.vCirc1KmS.toFixed(2)} → ${tr.vCirc2KmS.toFixed(2)} km/s`;
  }, [params.mode, result]);

  const bottomInsight = useMemo(() => {
    if (params.mode === 'circular_orbit_energy') {
      const c = result.circular;
      return `EK 6.6.A.2.i & 6.6.A.3: In a circular orbit, K, U, E_total, and L are all constant with K = −½U and E_total = ½U = −GMm/(2r). Central recoil is negligible (m/M = ${c.massRatioMtoM.toExponential(1)}).`;
    }
    if (params.mode === 'elliptical_conservation') {
      const el = result.elliptical;
      return `EK 6.6.A.2.ii: Along an ellipse (e = ${el.eccentricity.toFixed(2)}), central gravity exerts zero torque so L is constant and E_total = −GMm/(2a) is constant, while K swaps from ${el.kPeriGJ.toFixed(1)} GJ at periapsis to ${el.kApoGJ.toFixed(1)} GJ at apoapsis!`;
    }
    if (params.mode === 'escape_trajectory') {
      const es = result.escape;
      return es.isExactEscape
        ? `EK 6.6.A.4.i–ii: At v₀ = v_esc = √(2GM/r) = √2 · v_circ, E_total = 0 exactly — the satellite escapes to infinity, slowing until v → 0 as r → ∞!`
        : es.isBound
          ? `EK 6.6.A.2.ii: Since v₀ < v_esc, total mechanical energy is negative (E = ${es.eTotalGJ.toFixed(2)} GJ < 0), keeping the satellite trapped in a bound orbit.`
          : `EK 6.6.A.4: Since v₀ > v_esc, E_total = +${es.eTotalGJ.toFixed(2)} GJ > 0, so the satellite escapes on a hyperbola with residual speed v_∞ = ${es.vInfinityKmS.toFixed(2)} km/s!`;
    }
    const tr = result.transfer;
    return `EK 6.6.A.3 Paradox Resolved: Raising circular orbit from ${params.transferR1InR0.toFixed(1)}R to ${params.transferR2InR0.toFixed(1)}R requires TWO forward thruster burns (+${tr.workTotalNeededGJ.toFixed(2)} GJ) yet slows final circular speed from ${tr.vCirc1KmS.toFixed(2)} to ${tr.vCirc2KmS.toFixed(2)} km/s!`;
  }, [params, result]);

  return (
    <div
      data-testid="orbits66-workbench"
      className="relative w-full h-screen overflow-hidden bg-[var(--surface-canvas)] text-emerald-50 select-none"
    >
      <Orbits66Viewport
        params={params}
        result={result}
        viewMode={externalViewMode}
        resetSimNonce={resetSimNonce}
      />

      {/* Top-Center Header */}
      <header className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/30 shadow-xl">
        <div className="flex items-center gap-2">
          <Orbit className="w-4 h-4 text-emerald-400" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-emerald-300 whitespace-nowrap">
            Topic 6.6 • Motion of Orbiting Satellites
          </span>
        </div>
        <div className="h-4 w-px bg-emerald-500/25" />
        <MathFormula formulaKey="sim-orbits66-header" className="text-emerald-100 text-xs" />
        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/25 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-3 h-3" />
          <span>CED 6.6</span>
        </button>
      </header>

      {/* Live Proof Strip */}
      <div className="fixed top-[110px] left-1/2 -translate-x-1/2 z-20 px-3.5 py-1 rounded-lg bg-[var(--surface-elevated)]/95 border border-emerald-400/35 shadow-lg text-[11px] font-mono font-semibold text-emerald-300 whitespace-nowrap">
        {liveProofText}
      </div>

      {/* Left Controls Dock */}
      <aside
        aria-label="Topic 6.6 Orbiting Satellites Controls"
        className="fixed left-4 top-[68px] bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
      >
        <div className="px-3.5 py-2.5 border-b border-emerald-500/20 bg-[var(--surface-elevated)] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Orbit className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Orbital Mechanics Lab
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => updateParam('isPlaying', !params.isPlaying)}
              title={params.isPlaying ? 'Pause' : 'Play'}
              className="p-1.5 rounded-md bg-[var(--surface-canvas)] hover:bg-emerald-950/60 border border-emerald-500/25 text-emerald-300"
            >
              {params.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Reset lab & camera"
              className="p-1.5 rounded-md bg-[var(--surface-canvas)] hover:bg-emerald-950/60 border border-emerald-500/25 text-emerald-200"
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
          {/* Central Body & Satellite Mass shared controls */}
          <div className="space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Central Body M (m ≪ M)</div>
            <div className="grid grid-cols-2 gap-1">
              {BODY_IDS.map((bid) => (
                <button
                  key={bid}
                  type="button"
                  onClick={() => updateParam('centralBody', bid)}
                  className={`py-1 px-2 rounded-lg border text-[10.5px] font-bold ${
                    params.centralBody === bid
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                      : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                  }`}
                >
                  {CENTRAL_BODIES[bid].name}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-0.5">
            <div className="flex justify-between text-[11px]">
              <span>Satellite Mass m</span>
              <span className="font-mono text-amber-300 font-bold">{params.satelliteMassKg} kg</span>
            </div>
            <input type="range" min={200} max={5000} step={200} value={params.satelliteMassKg} onChange={(e) => updateParam('satelliteMassKg', Number(e.target.value))} className="w-full accent-amber-400" />
          </div>

          {/* MODE 1: Circular Orbit Energy */}
          {params.mode === 'circular_orbit_energy' && (
            <>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Circular Radius r</span>
                  <span className="font-mono text-sky-300 font-bold">{params.circRadiusInR0.toFixed(2)} R₀</span>
                </div>
                <input type="range" min={1.2} max={5.0} step={0.1} value={params.circRadiusInR0} onChange={(e) => updateParam('circRadiusInR0', Number(e.target.value))} className="w-full accent-sky-400" />
              </div>

              <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-1 font-mono text-[10.5px]">
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Circular v_circ:</span><span className="text-sky-300 font-bold">{result.circular.speedKmS.toFixed(2)} km/s</span></div>
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Escape v_esc (√2 v_c):</span><span className="text-amber-300">{result.circular.escapeSpeedAtRKmS.toFixed(2)} km/s</span></div>
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Orbital Period T:</span><span className="text-emerald-300">{result.circular.periodMin.toFixed(0)} min</span></div>
              </div>
            </>
          )}

          {/* MODE 2: Elliptical Conservation */}
          {params.mode === 'elliptical_conservation' && (
            <>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Periapsis Distance r_p</span>
                  <span className="font-mono text-amber-300 font-bold">{params.ellipPeriapsisInR0.toFixed(2)} R₀</span>
                </div>
                <input type="range" min={1.2} max={2.8} step={0.1} value={params.ellipPeriapsisInR0} onChange={(e) => updateParam('ellipPeriapsisInR0', Number(e.target.value))} className="w-full accent-amber-400" />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Eccentricity e</span>
                  <span className="font-mono text-emerald-300 font-bold">{params.ellipEccentricity.toFixed(2)}</span>
                </div>
                <input type="range" min={0} max={0.72} step={0.02} value={params.ellipEccentricity} onChange={(e) => updateParam('ellipEccentricity', Number(e.target.value))} className="w-full accent-emerald-400" />
              </div>

              <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-1 font-mono text-[10.5px]">
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Periapsis v_p:</span><span className="text-amber-300 font-bold">{result.elliptical.vPeriKmS.toFixed(2)} km/s</span></div>
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Apoapsis v_a:</span><span className="text-sky-300 font-bold">{result.elliptical.vApoKmS.toFixed(2)} km/s</span></div>
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Ratio v_p / v_a:</span><span className="text-emerald-300 font-bold">{result.elliptical.speedRatioVpToVa.toFixed(2)}×</span></div>
              </div>
            </>
          )}

          {/* MODE 3: Escape Velocity Conic Lab */}
          {params.mode === 'escape_trajectory' && (
            <>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Launch Radius r₀</span>
                  <span className="font-mono text-sky-300 font-bold">{params.launchRadiusInR0.toFixed(2)} R₀</span>
                </div>
                <input type="range" min={1.2} max={3.0} step={0.1} value={params.launchRadiusInR0} onChange={(e) => updateParam('launchRadiusInR0', Number(e.target.value))} className="w-full accent-sky-400" />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Launch Speed v₀ / v_circ</span>
                  <span className="font-mono text-amber-300 font-bold">{params.launchSpeedRatioToCirc.toFixed(3)}×</span>
                </div>
                <input type="range" min={0.75} max={1.75} step={0.01} value={params.launchSpeedRatioToCirc} onChange={(e) => updateParam('launchSpeedRatioToCirc', Number(e.target.value))} className="w-full accent-amber-400" />
              </div>

              <div className="grid grid-cols-3 gap-1">
                <button type="button" onClick={() => handleApplyPreset({ launchSpeedRatioToCirc: 1.0 })} className="py-1 rounded bg-[var(--surface-canvas)] border border-emerald-500/30 text-[9.5px] font-bold text-emerald-300">Circle (1.0)</button>
                <button type="button" onClick={() => handleApplyPreset({ launchSpeedRatioToCirc: Math.SQRT2 })} className="py-1 rounded bg-amber-500/20 border border-amber-400 text-[9.5px] font-bold text-amber-200">Escape (√2)</button>
                <button type="button" onClick={() => handleApplyPreset({ launchSpeedRatioToCirc: 1.65 })} className="py-1 rounded bg-[var(--surface-canvas)] border border-sky-500/30 text-[9.5px] font-bold text-sky-300">Hyper (1.65)</button>
              </div>
            </>
          )}

          {/* MODE 4: Hohmann Transfer Orbit */}
          {params.mode === 'hohmann_transfer' && (
            <>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Inner Circular r₁</span>
                  <span className="font-mono text-sky-300 font-bold">{params.transferR1InR0.toFixed(1)} R₀</span>
                </div>
                <input type="range" min={1.3} max={2.5} step={0.1} value={params.transferR1InR0} onChange={(e) => updateParam('transferR1InR0', Number(e.target.value))} className="w-full accent-sky-400" />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Outer Circular r₂</span>
                  <span className="font-mono text-emerald-300 font-bold">{params.transferR2InR0.toFixed(1)} R₀</span>
                </div>
                <input type="range" min={2.6} max={5.5} step={0.1} value={params.transferR2InR0} onChange={(e) => updateParam('transferR2InR0', Number(e.target.value))} className="w-full accent-emerald-400" />
              </div>

              <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-1 font-mono text-[10.5px]">
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Burn 1 + Burn 2:</span><span className="text-amber-300 font-bold">+{result.transfer.totalDeltaVKmS.toFixed(2)} km/s</span></div>
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Work ΔE Needed:</span><span className="text-emerald-300 font-bold">+{result.transfer.workTotalNeededGJ.toFixed(2)} GJ</span></div>
              </div>
            </>
          )}

          {/* Visual Overlays */}
          <div className="pt-1 border-t border-emerald-500/20">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-1.5">3D Visual Overlays</div>
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" onClick={() => updateParam('showVectors', !params.showVectors)} className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold ${params.showVectors ? 'bg-sky-500/20 border-sky-400 text-sky-100' : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'}`}>v &amp; F_g Arrows</button>
              <button type="button" onClick={() => updateParam('showAreaSweep', !params.showAreaSweep)} className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold ${params.showAreaSweep ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100' : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'}`}>Area Sweep</button>
              <button type="button" onClick={() => updateParam('showEnergyBars', !params.showEnergyBars)} className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold ${params.showEnergyBars ? 'bg-amber-500/20 border-amber-400 text-amber-100' : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'}`}>Energy Bars</button>
              <button type="button" onClick={() => updateParam('showLabels', !params.showLabels)} className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold ${params.showLabels ? 'bg-violet-500/20 border-violet-400 text-violet-100' : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'}`}>3D Labels</button>
            </div>
          </div>
        </div>
      </aside>

      {/* Right AP Skills Panel (1.C, 2.A, 3.C) */}
      <Orbits66AnalysisPanel
        params={params}
        result={result}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Key Insight Bar */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[660px] w-[calc(100%-690px)] min-w-[340px] px-4 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-xl text-[11.5px] text-emerald-100 leading-snug text-center">
        {bottomInsight}
      </div>

      {/* AP Physics C: Mechanics CED Topic 6.6 Course Framework Modal */}
      {showCedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="AP Physics C Mechanics Topic 6.6 Course Requirements"
        >
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-[var(--surface-elevated)] border border-emerald-500/35 shadow-2xl overflow-hidden text-emerald-50">
            <div className="px-5 py-3.5 border-b border-emerald-500/25 bg-[var(--surface-elevated)] flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  AP Physics C: Mechanics · Unit 6 · Pages 118–119
                </div>
                <h2 className="text-base font-extrabold text-white">
                  Topic 6.6: Motion of Orbiting Satellites
                </h2>
              </div>
              <button type="button" onClick={() => setShowCedModal(false)} className="p-1.5 rounded-lg bg-[var(--surface-canvas)] hover:bg-emerald-950 border border-emerald-500/30 text-emerald-200" aria-label="Close CED 6.6 modal">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs leading-relaxed">
              <div className="rounded-xl bg-emerald-950/45 border border-emerald-500/30 p-3.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-1">Learning Objective 6.6.A</div>
                <p className="font-semibold">Describe the motions of a system consisting of two objects or systems interacting only via gravitational forces.</p>
              </div>

              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Essential Knowledge — 6.6.A</div>
                <ul className="space-y-1.5 text-slate-200 list-disc pl-4">
                  <li><strong>6.6.A.1:</strong> When satellite mass is negligible compared to the central object&apos;s mass (m ≪ M), motion of the central object is negligible.</li>
                  <li><strong>6.6.A.2.i:</strong> In <strong>circular orbits</strong>, E_total, U_g, L, and K are all constant.</li>
                  <li><strong>6.6.A.2.ii:</strong> In <strong>elliptical orbits</strong>, E_total and L are constant, while U_g and K each change.</li>
                  <li><strong>6.6.A.2.iii:</strong> Gravitational potential energy is defined as zero at infinity: <strong>U_g = −G m₁ m₂ / r</strong>.</li>
                  <li><strong>6.6.A.3:</strong> Circular orbit energy identities: <strong>K = −½ U</strong> and <strong>E_total = ½ U = −G M m / (2 r)</strong>.</li>
                  <li><strong>6.6.A.4.i–ii:</strong> Escape velocity corresponds to <strong>E_total = 0</strong> (v → 0 as r → ∞): <strong>v_esc = √(2 G M / r)</strong>.</li>
                </ul>
              </div>

              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <div className="rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 p-2"><strong className="text-emerald-300">1.C:</strong> Qualitative sketches of orbital graphs.</div>
                <div className="rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 p-2"><strong className="text-emerald-300">2.A:</strong> Derive symbolic orbital expressions.</div>
                <div className="rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 p-2"><strong className="text-emerald-300">3.C:</strong> Justify claims with laws &amp; evidence.</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
