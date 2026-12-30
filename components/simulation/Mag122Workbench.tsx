'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useState } from 'react';
import {
  Atom,
  BookOpen,
  Compass,
  Cpu,
  Crosshair,
  Magnet,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_MAG122_PARAMS,
  HALL_MATERIALS,
  PARTICLE_SPECIES,
  computeMag122State,
  type HallMaterialId,
  type Mag122Mode,
  type Mag122Params,
  type ParticleSpeciesId,
} from '@/lib/physics/mag-12-2';
import { Mag122Viewport } from './mag122/Mag122Viewport';
import { Mag122AnalysisPanel } from './mag122/Mag122AnalysisPanel';

export interface Mag122WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

const SPECIES_IDS: ParticleSpeciesId[] = ['proton', 'neg_hydride', 'deuteron', 'alpha', 'electron'];
const MATERIAL_IDS: HallMaterialId[] = ['n_silicon', 'p_silicon', 'indium_arsenide', 'copper'];

export function Mag122Workbench({
  externalViewMode = '3d',
}: Mag122WorkbenchProps) {
  const [params, setParams] = useState<Mag122Params>(DEFAULT_MAG122_PARAMS);

  useSceneSnapshotBridge(
    'mag122',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetSimNonce, setResetSimNonce] = useState<number>(0);

  const result = useMemo(() => computeMag122State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof Mag122Params>(key: K, value: Mag122Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<Mag122Params>) => {
    setResetSimNonce((n) => n + 1);
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const handleReset = useCallback(() => {
    setParams(DEFAULT_MAG122_PARAMS);
    setResetSimNonce((n) => n + 1);
  }, []);

  const modeButtons: Array<{ id: Mag122Mode; label: string; icon: React.ReactNode }> = [
    { id: 'moving_charge_field', label: 'Moving q → B⃗', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'lorentz_orbit', label: 'F_B = q(v×B)', icon: <Atom className="w-3.5 h-3.5" /> },
    { id: 'crossed_eb_selector', label: 'E & B Selector', icon: <Crosshair className="w-3.5 h-3.5" /> },
    { id: 'hall_effect', label: 'Hall Effect', icon: <Cpu className="w-3.5 h-3.5" /> },
  ];

  const liveProofText = useMemo(() => {
    if (params.mode === 'moving_charge_field') {
      const mc = result.movingCharge;
      return `|B⃗| = ${mc.bMagMicroT.toFixed(2)} µT (${(mc.ratioToMax * 100).toFixed(0)}% B_max)  |  Dir: ${mc.directionLabel}  |  B⃗·v⃗ = 0 & B⃗·r⃗ = 0`;
    }
    if (params.mode === 'lorentz_orbit') {
      const pA = result.orbit.primary;
      const rStr = pA.radiusM !== null ? `r = ${(pA.radiusM * 100).toFixed(2)} cm` : 'Straight (v ∥ B)';
      const tStr = pA.periodNs !== null ? `T = ${pA.periodNs.toFixed(1)} ns` : '';
      return `${pA.species.symbol}: ${rStr}  |  ${tStr}  |  Sense: ${pA.rotationSense}  |  P_B = F⃗_B·v⃗ ≡ 0 W`;
    }
    if (params.mode === 'crossed_eb_selector') {
      const c = result.crossedEB;
      return `v_sel = E/B = ${(c.vSelectedMS / 1e5).toFixed(1)}×10⁵ m/s  |  v₀ = ${(c.vLaunchMS / 1e5).toFixed(1)}×10⁵ m/s  |  ${c.passesSlit ? `PASSES SLIT ⇒ D = ${(c.specImpactDiameterM * 100).toFixed(1)} cm` : `DEFLECTS ${c.deflectionVerdict.toUpperCase()}`}`;
    }
    const h = result.hall;
    return `${h.material.name} (${h.material.carrierSign > 0 ? '+e' : '−e'})  |  B_⊥ = ${h.bPerpT.toFixed(2)} T  |  Top Face: ${h.topFaceChargeSign}  |  ΔV_H = ${h.deltaVHallDisplay}`;
  }, [params.mode, result]);

  const bottomInsight = useMemo(() => {
    if (params.mode === 'moving_charge_field') {
      return `EK 12.2.A.1.i–iii: A moving charge generates B⃗ ∝ q(v⃗ × r̂)/r² perpendicular to both v⃗ and r⃗ (RHR) — reaching B_max at φ = 90° and vanishing along the line of motion (φ = 0°, 180°)!`;
    }
    if (params.mode === 'lorentz_orbit') {
      return `EK 12.2.B.1: Magnetic force F⃗_B = q(v⃗ × B⃗) is always perpendicular to velocity v⃗, so it performs ZERO work (speed & K stay constant) and bends perpendicular motion into a circle of radius r = mv/(|q|B)!`;
    }
    if (params.mode === 'crossed_eb_selector') {
      return `EK 12.2.B.2: Electric force qE⃗ and magnetic force q(v⃗ × B⃗) act independently; at v = E/B they cancel identically for BOTH positive and negative charges of ANY mass!`;
    }
    return `EK 12.2.B.3: For rightward conventional current I, negative electrons drift LEFT while positive holes drift RIGHT — yet B_⊥ deflects BOTH to the TOP edge, giving opposite Hall voltage signs (ΔV_H = ${result.hall.deltaVHallDisplay})!`;
  }, [params.mode, result.hall.deltaVHallDisplay]);

  return (
    <div
      data-testid="mag122-workbench"
      className="relative w-full h-screen overflow-hidden bg-[var(--surface-canvas)] text-slate-100 select-none"
    >
      <Mag122Viewport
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
            Topic 12.2 • Magnetism & Moving Charges
          </span>
        </div>
        <div className="h-4 w-px bg-sky-500/25" />
        <MathFormula formulaKey="sim-mag122-header" className="text-sky-100 text-xs" />
        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/40 text-[10px] font-mono text-sky-200 hover:bg-sky-500/25 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-3 h-3" />
          <span>CED 12.2</span>
        </button>
      </header>

      {/* Live Proof Strip */}
      <div className="fixed top-[110px] left-1/2 -translate-x-1/2 z-20 px-3.5 py-1 rounded-lg bg-[var(--surface-elevated)]/95 border border-sky-400/35 shadow-lg text-[11px] font-mono font-semibold text-sky-200 whitespace-nowrap">
        {liveProofText}
      </div>

      {/* Left Controls Dock */}
      <aside
        aria-label="Topic 12.2 Magnetism and Moving Charges Controls"
        className="fixed left-4 top-[68px] bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden text-slate-100"
      >
        <div className="px-3.5 py-2.5 border-b border-sky-500/20 bg-[var(--surface-elevated)] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Magnet className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-200">
              Moving Charges Lab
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
          {/* MODE 1: Moving Charge B-Field */}
          {params.mode === 'moving_charge_field' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Single Moving Charge (EK 12.2.A.1)
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Charge q</span>
                  <span className={`font-mono font-bold ${params.sourceChargeMicroC >= 0 ? 'text-rose-300' : 'text-sky-300'}`}>
                    {params.sourceChargeMicroC >= 0 ? '+' : ''}{params.sourceChargeMicroC.toFixed(1)} µC
                  </span>
                </div>
                <input
                  type="range"
                  min={-10}
                  max={10}
                  step={1}
                  value={params.sourceChargeMicroC}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    updateParam('sourceChargeMicroC', v === 0 ? 1 : v);
                  }}
                  className="w-full accent-rose-400"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Velocity v (+x)</span>
                  <span className="font-mono text-sky-300 font-bold">{params.sourceSpeedKmS} km/s</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={1000}
                  step={50}
                  value={params.sourceSpeedKmS}
                  onChange={(e) => updateParam('sourceSpeedKmS', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Probe Distance r</span>
                  <span className="font-mono text-amber-300 font-bold">{params.probeDistM.toFixed(2)} m</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={0.6}
                  step={0.05}
                  value={params.probeDistM}
                  onChange={(e) => updateParam('probeDistM', Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Angle φ (v⃗ to r⃗)</span>
                  <span className="font-mono text-emerald-300 font-bold">{params.probeAngleDeg}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={180}
                  step={5}
                  value={params.probeAngleDeg}
                  onChange={(e) => updateParam('probeAngleDeg', Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
                <div className="grid grid-cols-4 gap-1 pt-0.5">
                  {[
                    { deg: 0, label: '0° (0)' },
                    { deg: 30, label: '30° (½)' },
                    { deg: 90, label: '90° Max' },
                    { deg: 180, label: '180° (0)' },
                  ].map((sn) => (
                    <button
                      key={sn.deg}
                      type="button"
                      onClick={() => updateParam('probeAngleDeg', sn.deg)}
                      className="py-0.5 rounded bg-[var(--surface-elevated)] border border-sky-500/25 text-[9.5px] font-mono text-sky-200 hover:bg-sky-500/20"
                    >
                      {sn.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* MODE 2: Lorentz Force & Cyclotron / Helical Orbits */}
          {params.mode === 'lorentz_orbit' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Particle A & Comparison Particle B
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <div>
                  <label className="text-[10px] text-rose-300 font-bold">Primary A</label>
                  <select
                    value={params.particleA}
                    onChange={(e) => updateParam('particleA', e.target.value as ParticleSpeciesId)}
                    className="w-full mt-0.5 rounded-md bg-[var(--surface-elevated)] border border-rose-400/35 px-2 py-1 text-[10.5px] text-slate-100"
                  >
                    {SPECIES_IDS.map((sid) => (
                      <option key={sid} value={sid}>
                        {PARTICLE_SPECIES[sid].name} ({PARTICLE_SPECIES[sid].symbol})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-emerald-300 font-bold">Compare B</label>
                  <select
                    value={params.particleB}
                    onChange={(e) => updateParam('particleB', e.target.value as ParticleSpeciesId)}
                    className="w-full mt-0.5 rounded-md bg-[var(--surface-elevated)] border border-emerald-400/35 px-2 py-1 text-[10.5px] text-slate-100"
                  >
                    {SPECIES_IDS.map((sid) => (
                      <option key={sid} value={sid}>
                        {PARTICLE_SPECIES[sid].name} ({PARTICLE_SPECIES[sid].symbol})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 px-2 py-1 rounded bg-[var(--surface-elevated)] border border-sky-500/20 cursor-pointer text-[10.5px]">
                <input
                  type="checkbox"
                  checked={params.showCompareParticle}
                  onChange={(e) => updateParam('showCompareParticle', e.target.checked)}
                  className="accent-emerald-400"
                />
                <span>Show Particle B Side-by-Side (Skill 2.C)</span>
              </label>

              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => updateParam('bFieldDirection', 'into')}
                  className={`py-1 rounded-md border text-[10px] font-bold ${
                    params.bFieldDirection === 'into'
                      ? 'bg-sky-500/25 border-sky-400 text-sky-50'
                      : 'bg-[var(--surface-elevated)] border-sky-500/20 text-slate-400'
                  }`}
                >
                  B⃗ Into Page (⊗ −z)
                </button>
                <button
                  type="button"
                  onClick={() => updateParam('bFieldDirection', 'out')}
                  className={`py-1 rounded-md border text-[10px] font-bold ${
                    params.bFieldDirection === 'out'
                      ? 'bg-sky-500/25 border-sky-400 text-sky-50'
                      : 'bg-[var(--surface-elevated)] border-sky-500/20 text-slate-400'
                  }`}
                >
                  B⃗ Out of Page (⊙ +z)
                </button>
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Launch Speed v₀</span>
                  <span className="font-mono text-sky-300 font-bold">{params.orbitSpeed10e5MS}×10⁵ m/s</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={40}
                  step={1}
                  value={params.orbitSpeed10e5MS}
                  onChange={(e) => updateParam('orbitSpeed10e5MS', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Magnetic Field |B⃗|</span>
                  <span className="font-mono text-amber-300 font-bold">{params.orbitFieldT.toFixed(2)} T</span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={0.6}
                  step={0.05}
                  value={params.orbitFieldT}
                  onChange={(e) => updateParam('orbitFieldT', Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Pitch Angle θ (v⃗ to B⃗)</span>
                  <span className="font-mono text-emerald-300 font-bold">
                    {params.orbitPitchDeg}° {params.orbitPitchDeg === 90 ? '(Circle)' : params.orbitPitchDeg === 0 ? '(Line)' : '(Helix)'}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={90}
                  step={5}
                  value={params.orbitPitchDeg}
                  onChange={(e) => updateParam('orbitPitchDeg', Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </div>
            </div>
          )}

          {/* MODE 3: Crossed E & B Velocity Selector */}
          {params.mode === 'crossed_eb_selector' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Velocity Selector & Mass Spectrometer
              </div>

              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => updateParam('selectorChargeSign', 1)}
                  className={`py-1 rounded-md border text-[10.5px] font-bold ${
                    params.selectorChargeSign > 0
                      ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                      : 'bg-[var(--surface-elevated)] border-sky-500/20 text-slate-400'
                  }`}
                >
                  Positive (+e)
                </button>
                <button
                  type="button"
                  onClick={() => updateParam('selectorChargeSign', -1)}
                  className={`py-1 rounded-md border text-[10.5px] font-bold ${
                    params.selectorChargeSign < 0
                      ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                      : 'bg-[var(--surface-elevated)] border-sky-500/20 text-slate-400'
                  }`}
                >
                  Negative (−e)
                </button>
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Electric Field E (Down)</span>
                  <span className="font-mono text-cyan-300 font-bold">{params.selectorEFieldKVm} kV/m</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={400}
                  step={10}
                  value={params.selectorEFieldKVm}
                  onChange={(e) => updateParam('selectorEFieldKVm', Number(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Selector B₁ (Into −z)</span>
                  <span className="font-mono text-amber-300 font-bold">{params.selectorBFieldT.toFixed(2)} T</span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={0.3}
                  step={0.01}
                  value={params.selectorBFieldT}
                  onChange={(e) => updateParam('selectorBFieldT', Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Launch Speed v₀</span>
                  <span className="font-mono text-emerald-300 font-bold">{params.selectorLaunchSpeed10e5MS}×10⁵ m/s</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={40}
                  step={1}
                  value={params.selectorLaunchSpeed10e5MS}
                  onChange={(e) => updateParam('selectorLaunchSpeed10e5MS', Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateParam(
                      'selectorLaunchSpeed10e5MS',
                      Math.max(5, Math.min(40, Math.round(result.crossedEB.vSelectedMS / 1e5))),
                    )
                  }
                  className="w-full mt-1 py-1 rounded bg-emerald-500/20 border border-emerald-400/45 text-[10px] font-mono font-bold text-emerald-200 hover:bg-emerald-500/30"
                >
                  Match Selected Speed v₀ = E / B
                </button>
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Stage-2 Spectrometer B₂</span>
                  <span className="font-mono text-sky-300 font-bold">{params.spectrometerB2T.toFixed(2)} T</span>
                </div>
                <input
                  type="range"
                  min={0.08}
                  max={0.4}
                  step={0.02}
                  value={params.spectrometerB2T}
                  onChange={(e) => updateParam('spectrometerB2T', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>
            </div>
          )}

          {/* MODE 4: Hall Effect in a Conductor */}
          {params.mode === 'hall_effect' && (
            <div className="space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Conductor Material & Carrier Sign (12.2.B.3)
              </div>
              <div className="grid grid-cols-2 gap-1">
                {MATERIAL_IDS.map((mid) => {
                  const m = HALL_MATERIALS[mid];
                  return (
                    <button
                      key={mid}
                      type="button"
                      onClick={() => updateParam('hallMaterial', mid)}
                      className={`py-1.5 px-1.5 rounded-lg border text-[10px] font-bold ${
                        params.hallMaterial === mid
                          ? 'bg-sky-500/25 border-sky-400 text-sky-50'
                          : 'bg-[var(--surface-elevated)] border-sky-500/20 text-slate-400'
                      }`}
                    >
                      {m.name} ({m.carrierSign > 0 ? '+' : '−'})
                    </button>
                  );
                })}
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Current I (+x)</span>
                  <span className="font-mono text-emerald-300 font-bold">{params.hallCurrentA.toFixed(1)} A</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={10.0}
                  step={0.5}
                  value={params.hallCurrentA}
                  onChange={(e) => updateParam('hallCurrentA', Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>External Field |B⃗|</span>
                  <span className="font-mono text-amber-300 font-bold">{params.hallBFieldT.toFixed(2)} T</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.05}
                  value={params.hallBFieldT}
                  onChange={(e) => updateParam('hallBFieldT', Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex justify-between text-[11px]">
                  <span>Field Tilt Angle θ_B (B_⊥ = B sinθ)</span>
                  <span className="font-mono text-sky-300 font-bold">{params.hallFieldAngleDeg}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={90}
                  step={5}
                  value={params.hallFieldAngleDeg}
                  onChange={(e) => updateParam('hallFieldAngleDeg', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10px]">
                    <span>Width w</span>
                    <span className="font-mono text-slate-300">{params.hallWidthMm} mm</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={20}
                    step={2}
                    value={params.hallWidthMm}
                    onChange={(e) => updateParam('hallWidthMm', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </div>
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10px]">
                    <span>Thick t</span>
                    <span className="font-mono text-amber-300">{params.hallThicknessMm.toFixed(1)} mm</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={2.0}
                    step={0.2}
                    value={params.hallThicknessMm}
                    onChange={(e) => updateParam('hallThicknessMm', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Shared Playback & Visual Overlays */}
          <div className="pt-2 border-t border-sky-500/20 space-y-2">
            <div className="space-y-0.5">
              <div className="flex justify-between text-[11px]">
                <span>Playback Speed</span>
                <span className="font-mono text-slate-300">{params.simSpeed.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={0.25}
                max={2.0}
                step={0.25}
                value={params.simSpeed}
                onChange={(e) => updateParam('simSpeed', Number(e.target.value))}
                className="w-full accent-sky-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
              {[
                { key: 'showVectors' as const, label: 'Force/Field Vecs', color: 'accent-rose-400' },
                { key: 'showFieldGrid' as const, label: 'Field Arrows', color: 'accent-sky-400' },
                { key: 'showRhrRings' as const, label: 'RHR B-Rings', color: 'accent-emerald-400' },
              ].map((t) => (
                <label
                  key={t.key}
                  className="flex items-center gap-1.5 px-2 py-1 rounded bg-[var(--surface-elevated)] border border-sky-500/15 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={params[t.key]}
                    onChange={(e) => updateParam(t.key, e.target.checked)}
                    className={t.color}
                  />
                  <span>{t.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Right AP Skills Analysis Panel */}
      <Mag122AnalysisPanel
        params={params}
        result={result}
        onUpdateParam={updateParam}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Dynamic EK Insight Bar */}
      <footer className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-20 max-w-[820px] px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/30 shadow-xl text-[11px] text-sky-100 text-center">
        {bottomInsight}
      </footer>

      {/* CED 12.2 Course Framework Modal */}
      {showCedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl rounded-2xl bg-[var(--surface-elevated)] border border-sky-400/40 shadow-2xl overflow-hidden text-slate-100">
            <div className="px-5 py-3.5 border-b border-sky-500/25 bg-[var(--surface-elevated)] flex items-center justify-between">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-sky-400">
                  AP Physics C: E&amp;M • Unit 12 (Magnetic Fields &amp; Electromagnetism) • CED V.1 pp. 89–90
                </div>
                <h2 className="text-base font-bold text-slate-50">
                  Topic 12.2: Magnetism and Moving Charges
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
                <div className="font-mono font-bold text-sky-300">LO 12.2.A — Magnetic Field of a Moving Charge</div>
                <p>
                  <span className="font-mono text-amber-300 font-bold">12.2.A.1.i–iii:</span> A single moving charge produces a magnetic field depending on velocity and distance; direction is perpendicular to both <span className="font-mono">v⃗</span> and <span className="font-mono">r⃗</span> (right-hand rule), and magnitude is maximum when <span className="font-mono">v⃗ ⊥ r⃗</span>.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[var(--surface-elevated)] border border-sky-500/25 space-y-1.5">
                <div className="font-mono font-bold text-sky-300">LO 12.2.B — Magnetic Force on Moving Charges</div>
                <p>
                  <span className="font-mono text-amber-300 font-bold">12.2.B.1:</span> Cross-product Lorentz magnetic force: <span className="font-mono text-sky-200">F⃗_B = q(v⃗ × B⃗)</span>.
                </p>
                <p>
                  <span className="font-mono text-amber-300 font-bold">12.2.B.2:</span> In a region with both <span className="font-mono">E⃗</span> and <span className="font-mono">B⃗</span>, a moving charge experiences independent forces from each field.
                </p>
                <p>
                  <span className="font-mono text-amber-300 font-bold">12.2.B.3:</span> The Hall effect creates a transverse potential difference in a conductor due to an external magnetic field component perpendicular to charge motion.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[var(--surface-elevated)] border border-sky-500/25">
                <div className="font-mono font-bold text-sky-300 mb-1">Suggested AP Skills</div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <div><span className="font-mono text-sky-300 font-bold">1.B</span> Quantitative graphs with scales/units</div>
                  <div><span className="font-mono text-sky-300 font-bold">2.A</span> Derive symbolic expressions</div>
                  <div><span className="font-mono text-sky-300 font-bold">2.C</span> Compare quantities/scenarios</div>
                  <div><span className="font-mono text-sky-300 font-bold">3.A</span> Create experimental procedures</div>
                  <div><span className="font-mono text-sky-300 font-bold">3.B</span> Apply laws/models to make claims</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
