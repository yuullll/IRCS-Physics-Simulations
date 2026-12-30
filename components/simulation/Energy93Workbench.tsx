'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  Compass,
  Eye,
  Flag,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  StepForward,
  X,
  Zap,
} from 'lucide-react';
import {
  DEFAULT_ENERGY93_PARAMS,
  Energy93Mode,
  Energy93Params,
  RACE_PRESET_CONFIGS,
  RacePreset93,
  clamp93,
  evaluateEnergy93,
  evaluateTrackDerivativeKVPerM,
} from '@/lib/physics/electric-energy-conservation-9-3';
import MathFormula from '@/components/ui/MathFormula';
import Energy93Viewport from './energy93/Energy93Viewport';
import Energy93AnalysisPanel, { AnalysisTab93 } from './energy93/Energy93AnalysisPanel';

interface Energy93WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
  onToast?: (msg: string) => void;
}

const MODE_META: Array<{
  id: Energy93Mode;
  short: string;
  ek: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'plate_accelerator', short: 'Plate Accel', ek: '9.3.A.1–2', icon: Zap },
  { id: 'particle_race', short: 'Particle Race', ek: 'Skills 2.C/2.D', icon: Flag },
  { id: 'point_scattering', short: 'Coulomb r_min', ek: 'Closest Appr.', icon: Orbit },
  { id: 'equipotential_track', short: 'Energy Track', ek: 'Turning Pts', icon: Activity },
];

export const Energy93Workbench: React.FC<Energy93WorkbenchProps> = ({
  externalViewMode,
  onToast,
}) => {
  const [params, setParams] = useState<Energy93Params>(DEFAULT_ENERGY93_PARAMS);
  const [activeTab, setActiveTab] = useState<AnalysisTab93>('charts');
  const [isPlaying, setIsPlaying] = useState(false);

  useSceneSnapshotBridge(
    'energy93',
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
  const evaluation = useMemo(() => evaluateEnergy93(params), [params]);

  // Direction state for smooth bounce/reversal at turning points in playback
  const dirRef = useRef<number>(1);
  const trackVelRef = useRef<number>(2.4);

  const updateParams = useCallback((patch: Partial<Energy93Params>) => {
    setParams(prev => ({ ...prev, ...patch }));
  }, []);

  const handleModeSwitch = useCallback((mode: Energy93Mode) => {
    setIsPlaying(false);
    dirRef.current = 1;
    setParams(prev => ({ ...prev, mode }));
  }, []);

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    dirRef.current = 1;
    setParams(prev => ({
      ...DEFAULT_ENERGY93_PARAMS,
      mode: prev.mode,
    }));
    onToast?.('Reset Topic 9.3 Conservation of Electric Energy controls.');
  }, [onToast]);

  const handleStep = useCallback(() => {
    setIsPlaying(false);
    setParams(prev => {
      if (prev.mode === 'plate_accelerator') {
        const next = prev.plateProgress + 0.1;
        return { ...prev, plateProgress: next > 1 ? 0.0 : next };
      }
      if (prev.mode === 'particle_race') {
        const maxT = Math.max(0.5, evaluation.race.maxRaceDurationS);
        const next = prev.raceTimeS + 0.16;
        return { ...prev, raceTimeS: next > maxT + 0.2 ? 0 : next };
      }
      if (prev.mode === 'point_scattering') {
        const next = prev.scatProgress + 0.1;
        return { ...prev, scatProgress: next > 1 ? 0.0 : next };
      }
      const nextX = prev.trackXCurrentM + 0.28;
      return { ...prev, trackXCurrentM: nextX > 2.2 ? -2.2 : nextX };
    });
  }, [evaluation.race.maxRaceDurationS]);

  const handleApplyPreset = useCallback(
    (preset: Partial<Energy93Params>, toastText: string) => {
      setIsPlaying(false);
      dirRef.current = 1;
      setParams(prev => ({ ...prev, ...preset }));
      onToast?.(toastText);
    },
    [onToast],
  );

  // Real-time physically-paced animation loop across all 4 modes
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      setParams(prev => {
        if (prev.mode === 'plate_accelerator') {
          const ev = evaluateEnergy93(prev);
          const rate = 0.42;
          if (ev.plate.hasTurningPoint) {
            let nextP = prev.plateProgress + dirRef.current * dt * rate;
            if (nextP >= 1.0) {
              nextP = 1.0;
              dirRef.current = -1;
            } else if (nextP <= 0.0) {
              nextP = 0.0;
              dirRef.current = 1;
            }
            return { ...prev, plateProgress: nextP };
          }
          const nextP = prev.plateProgress + dt * rate;
          return { ...prev, plateProgress: nextP > 1.0 ? 0.0 : nextP };
        }

        if (prev.mode === 'particle_race') {
          const ev = evaluateEnergy93(prev);
          const nextT = prev.raceTimeS + dt * 0.72;
          const wrapT = ev.race.maxRaceDurationS + 0.45;
          return { ...prev, raceTimeS: nextT > wrapT ? 0.0 : nextT };
        }

        if (prev.mode === 'point_scattering') {
          const ev = evaluateEnergy93(prev);
          const rate = 0.44;
          if (ev.scattering.isRepulsive) {
            let nextP = prev.scatProgress + dirRef.current * dt * rate;
            if (nextP >= 1.0) {
              nextP = 1.0;
              dirRef.current = -1;
            } else if (nextP <= 0.0) {
              nextP = 0.0;
              dirRef.current = 1;
            }
            return { ...prev, scatProgress: nextP };
          }
          const nextP = prev.scatProgress + dt * rate;
          return { ...prev, scatProgress: nextP > 1.0 ? 0.0 : nextP };
        }

        // equipotential_track: real force F = -q dV/dx integration with turning-point reflection!
        const ev = evaluateEnergy93(prev);
        const trk = ev.track;
        if (trk.isCurrentForbidden) {
          return { ...prev, trackXCurrentM: prev.trackXStartM };
        }
        const dVdx = evaluateTrackDerivativeKVPerM(prev.trackXCurrentM, prev.trackVScaleKV);
        const accel = (-prev.trackQMicroC * dVdx) / Math.max(0.4, prev.trackMassG);
        let vx = trackVelRef.current + accel * dt * 0.45;
        // Keep kinetic speed consistent with conservation E_tot = K + U_E
        const speedMag = Math.max(0.25, trk.speedCurrentMS * 0.45);
        vx = (vx >= 0 ? 1 : -1) * speedMag;
        let nextX = prev.trackXCurrentM + vx * dt;

        // Reflect cleanly at track ends or forbidden barrier
        if (nextX > 2.25) {
          nextX = 2.25;
          vx = -Math.abs(vx);
        } else if (nextX < -2.25) {
          nextX = -2.25;
          vx = Math.abs(vx);
        } else {
          const probeEv = evaluateEnergy93({ ...prev, trackXCurrentM: nextX });
          if (probeEv.track.isCurrentForbidden) {
            vx = -vx;
            nextX = clamp93(prev.trackXCurrentM + vx * dt, -2.25, 2.25);
          }
        }
        trackVelRef.current = vx;
        return { ...prev, trackXCurrentM: nextX };
      });

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)] text-slate-100">
      {/* Full-Bleed Three.js 3D/2D Viewport */}
      <Energy93Viewport params={params} evaluation={evaluation} viewMode={viewMode} />

      {/* Top-Center AP Header Pill (Positioned cleanly at top-[72px] below global nav pods) */}
      <div className="pointer-events-none absolute top-[72px] left-1/2 -translate-x-1/2 z-20 max-w-[calc(100vw-690px)] hidden lg:flex items-center">
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-sky-400/30 bg-[var(--surface-elevated)]/95 px-3.5 py-1.5 shadow-xl">
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/40 text-sky-300 text-[10px] font-bold tracking-wider uppercase">
              Topic 9.3
            </span>
            <span className="text-xs font-bold text-slate-100 whitespace-nowrap">
              Conservation of Electric Energy
            </span>
          </div>
          <div className="h-4 w-px bg-sky-400/25 shrink-0" />
          <div className="text-sky-200 text-xs whitespace-nowrap">
            <MathFormula formulaKey="sim-energy93-header" />
          </div>
          <button
            type="button"
            onClick={() => setShowCedModal(true)}
            className="ml-0.5 inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/20 hover:bg-sky-500/30 px-2.5 py-1 text-[10px] font-bold text-sky-100 transition-colors shrink-0"
          >
            <BookOpen className="w-3 h-3" />
            CED 9.3
          </button>
        </div>
      </div>

      {/* Left Floating Controls Dock */}
      <aside className="pointer-events-auto absolute top-20 left-3 bottom-16 z-20 w-[304px] max-w-[calc(100vw-24px)] flex flex-col rounded-2xl border border-sky-400/25 bg-[var(--surface-elevated)]/95 shadow-2xl overflow-hidden">
        {/* Dock Header */}
        <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-sky-400/20 bg-[var(--surface-elevated)] shrink-0">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-sky-400" />
            <div>
              <div className="text-[11px] font-bold text-slate-100 leading-tight">
                9.3 Energy Controls
              </div>
              <div className="text-[9.5px] font-mono text-sky-400">
                {MODE_META.find(m => m.id === params.mode)?.ek}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowCedModal(true)}
            className="lg:hidden inline-flex items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2 py-1 text-[10px] font-bold text-sky-200"
          >
            <BookOpen className="w-3 h-3" />
            CED 9.3
          </button>
        </div>

        {/* Scrollable Controls Body */}
        <div className="flex-1 overflow-y-auto px-3.5 py-3 pb-6 space-y-3.5 text-xs">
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
                  className={`flex flex-col items-start gap-1 rounded-xl border p-2 text-left transition-colors ${
                    active
                      ? 'border-sky-400/60 bg-sky-500/20 text-sky-100'
                      : 'border-slate-700/70 bg-[var(--surface-elevated)] text-slate-300 hover:border-sky-400/35 hover:text-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-sky-300' : 'text-slate-400'}`} />
                    <span className="text-[10.5px] font-bold leading-tight">{m.short}</span>
                  </div>
                  <span className="text-[9px] font-mono text-sky-400/90">{m.ek}</span>
                </button>
              );
            })}
          </div>

          {/* ========================================================== */}
          {/* MODE 1: PARALLEL-PLATE ACCELERATOR / BRAKING CHAMBER       */}
          {/* ========================================================== */}
          {params.mode === 'plate_accelerator' && (
            <div className="space-y-3">
              {/* Quick Scenario Presets */}
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() =>
                    updateParams({
                      plateVaKV: 8,
                      plateVbKV: 2,
                      plateQMicroC: 2,
                      plateV0MS: 2,
                      plateProgress: 0.45,
                    })
                  }
                  className="py-1.5 px-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 text-emerald-200 text-[10px] font-bold hover:bg-emerald-500/25"
                >
                  Accelerate +q
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateParams({
                      plateVaKV: 0,
                      plateVbKV: 10,
                      plateQMicroC: 2,
                      plateMassG: 1.5,
                      plateV0MS: 4.0,
                      plateProgress: 0.72,
                    })
                  }
                  className="py-1.5 px-1.5 rounded-lg border border-rose-400/40 bg-rose-500/15 text-rose-200 text-[10px] font-bold hover:bg-rose-500/25"
                >
                  Turning Pt
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateParams({
                      plateVaKV: 1,
                      plateVbKV: 9,
                      plateQMicroC: -2,
                      plateV0MS: 1.0,
                      plateProgress: 0.55,
                    })
                  }
                  className="py-1.5 px-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 text-sky-200 text-[10px] font-bold hover:bg-sky-500/25"
                >
                  Accel −q
                </button>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Plate A Potential V_A</span>
                  <span className="font-mono text-rose-300 font-semibold">
                    {params.plateVaKV >= 0 ? '+' : ''}
                    {params.plateVaKV.toFixed(1)} kV
                  </span>
                </div>
                <input
                  type="range"
                  min={-10}
                  max={10}
                  step={0.5}
                  value={params.plateVaKV}
                  onChange={e => updateParams({ plateVaKV: parseFloat(e.target.value) })}
                  className="w-full accent-rose-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Plate B Potential V_B</span>
                  <span className="font-mono text-sky-300 font-semibold">
                    {params.plateVbKV >= 0 ? '+' : ''}
                    {params.plateVbKV.toFixed(1)} kV
                  </span>
                </div>
                <input
                  type="range"
                  min={-10}
                  max={10}
                  step={0.5}
                  value={params.plateVbKV}
                  onChange={e => updateParams({ plateVbKV: parseFloat(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Particle Charge q</span>
                  <span className="font-mono text-amber-300 font-semibold">
                    {params.plateQMicroC >= 0 ? '+' : ''}
                    {params.plateQMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-4}
                  max={4}
                  step={0.5}
                  value={params.plateQMicroC}
                  onChange={e => updateParams({ plateQMicroC: parseFloat(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Mass m / Launch Speed v₀</span>
                  <span className="font-mono text-emerald-300 font-semibold">
                    {params.plateMassG.toFixed(1)} g · {params.plateV0MS.toFixed(1)} m/s
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="range"
                    min={0.5}
                    max={6.0}
                    step={0.5}
                    value={params.plateMassG}
                    onChange={e => updateParams({ plateMassG: parseFloat(e.target.value) })}
                    className="w-full accent-sky-400"
                    aria-label="Particle Mass"
                  />
                  <input
                    type="range"
                    min={0}
                    max={8}
                    step={0.5}
                    value={params.plateV0MS}
                    onChange={e => updateParams({ plateV0MS: parseFloat(e.target.value) })}
                    className="w-full accent-emerald-400"
                    aria-label="Launch Speed"
                  />
                </div>
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Position Scrub x</span>
                  <span className="font-mono text-emerald-300 font-semibold">
                    {evaluation.plate.xM.toFixed(2)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={params.plateProgress}
                  onChange={e => updateParams({ plateProgress: parseFloat(e.target.value) })}
                  className="w-full accent-emerald-400"
                />
              </label>
            </div>
          )}

          {/* ========================================================== */}
          {/* MODE 2: DUAL-PARTICLE RACE (SKILLS 2.C & 2.D)              */}
          {/* ========================================================== */}
          {params.mode === 'particle_race' && (
            <div className="space-y-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400 mb-1.5">
                  AP Comparison Presets (Identical ΔV)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(Object.keys(RACE_PRESET_CONFIGS) as RacePreset93[]).map(key => {
                    const cfg = RACE_PRESET_CONFIGS[key];
                    const active = params.racePreset === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          updateParams({
                            racePreset: key,
                            raceQaMicroC: cfg.qa,
                            raceMaG: cfg.ma,
                            raceQbMicroC: cfg.qb,
                            raceMbG: cfg.mb,
                            raceTimeS: 0.72,
                          })
                        }
                        className={`py-1.5 px-2 rounded-lg border text-[10px] font-semibold text-left transition-colors ${
                          active
                            ? 'border-sky-400/60 bg-sky-500/20 text-sky-100'
                            : 'border-slate-700/80 bg-[var(--surface-elevated)] text-slate-300 hover:border-sky-400/35'
                        }`}
                      >
                        {cfg.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Shared Potential Drop |ΔV|</span>
                  <span className="font-mono text-amber-300 font-semibold">
                    {params.raceDeltaVKV.toFixed(1)} kV
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={12}
                  step={0.5}
                  value={params.raceDeltaVKV}
                  onChange={e => updateParams({ raceDeltaVKV: parseFloat(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-sky-300">Lane A: q_A / m_A</span>
                  <span className="font-mono text-sky-200 font-semibold">
                    +{params.raceQaMicroC.toFixed(1)}μC / {params.raceMaG.toFixed(1)}g
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="range"
                    min={0.5}
                    max={4.0}
                    step={0.5}
                    value={params.raceQaMicroC}
                    onChange={e => updateParams({ raceQaMicroC: parseFloat(e.target.value) })}
                    className="w-full accent-sky-400"
                    aria-label="Lane A Charge"
                  />
                  <input
                    type="range"
                    min={0.5}
                    max={6.0}
                    step={0.5}
                    value={params.raceMaG}
                    onChange={e => updateParams({ raceMaG: parseFloat(e.target.value) })}
                    className="w-full accent-sky-400"
                    aria-label="Lane A Mass"
                  />
                </div>
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-rose-300">Lane B: q_B / m_B</span>
                  <span className="font-mono text-rose-200 font-semibold">
                    +{params.raceQbMicroC.toFixed(1)}μC / {params.raceMbG.toFixed(1)}g
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="range"
                    min={0.5}
                    max={4.0}
                    step={0.5}
                    value={params.raceQbMicroC}
                    onChange={e => updateParams({ raceQbMicroC: parseFloat(e.target.value) })}
                    className="w-full accent-rose-400"
                    aria-label="Lane B Charge"
                  />
                  <input
                    type="range"
                    min={0.5}
                    max={6.0}
                    step={0.5}
                    value={params.raceMbG}
                    onChange={e => updateParams({ raceMbG: parseFloat(e.target.value) })}
                    className="w-full accent-rose-400"
                    aria-label="Lane B Mass"
                  />
                </div>
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Elapsed Time t</span>
                  <span className="font-mono text-emerald-300 font-semibold">
                    {params.raceTimeS.toFixed(2)} s
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1.8, evaluation.race.maxRaceDurationS + 0.15)}
                  step={0.02}
                  value={params.raceTimeS}
                  onChange={e => updateParams({ raceTimeS: parseFloat(e.target.value) })}
                  className="w-full accent-emerald-400"
                />
              </label>
            </div>
          )}

          {/* ========================================================== */}
          {/* MODE 3: COULOMB SCATTERING & DISTANCE OF CLOSEST APPROACH  */}
          {/* ========================================================== */}
          {params.mode === 'point_scattering' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updateParams({
                      scatSourceQMicroC: 4.0,
                      scatProjQMicroC: 1.5,
                      scatV0MS: 6.5,
                      scatProgress: 0.72,
                    })
                  }
                  className="py-1.5 px-2 rounded-lg border border-rose-400/45 bg-rose-500/15 text-rose-200 text-[10px] font-bold hover:bg-rose-500/25"
                >
                  Repulsive r_min
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateParams({
                      scatSourceQMicroC: 4.0,
                      scatProjQMicroC: -1.5,
                      scatV0MS: 4.5,
                      scatProgress: 0.55,
                    })
                  }
                  className="py-1.5 px-2 rounded-lg border border-sky-400/45 bg-sky-500/15 text-sky-200 text-[10px] font-bold hover:bg-sky-500/25"
                >
                  Attractive Well
                </button>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Fixed Target Charge Q</span>
                  <span className="font-mono text-rose-300 font-semibold">
                    {params.scatSourceQMicroC >= 0 ? '+' : ''}
                    {params.scatSourceQMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-6}
                  max={6}
                  step={0.5}
                  value={params.scatSourceQMicroC}
                  onChange={e => updateParams({ scatSourceQMicroC: parseFloat(e.target.value) })}
                  className="w-full accent-rose-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Projectile Charge q</span>
                  <span className="font-mono text-sky-300 font-semibold">
                    {params.scatProjQMicroC >= 0 ? '+' : ''}
                    {params.scatProjQMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-3.5}
                  max={3.5}
                  step={0.5}
                  value={params.scatProjQMicroC}
                  onChange={e => updateParams({ scatProjQMicroC: parseFloat(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Launch Speed v₀ (at r₀)</span>
                  <span className="font-mono text-emerald-300 font-semibold">
                    {params.scatV0MS.toFixed(1)} m/s
                  </span>
                </div>
                <input
                  type="range"
                  min={1.5}
                  max={11.5}
                  step={0.5}
                  value={params.scatV0MS}
                  onChange={e => updateParams({ scatV0MS: parseFloat(e.target.value) })}
                  className="w-full accent-emerald-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Approach Progress (r₀ → r_min)</span>
                  <span className="font-mono text-amber-300 font-semibold">
                    r = {evaluation.scattering.rM.toFixed(2)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={params.scatProgress}
                  onChange={e => updateParams({ scatProgress: parseFloat(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </label>
            </div>
          )}

          {/* ========================================================== */}
          {/* MODE 4: POTENTIAL LANDSCAPE U_E(x) = qV(x) & SIGN FLIP     */}
          {/* ========================================================== */}
          {params.mode === 'equipotential_track' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updateParams({
                      trackQMicroC: Math.abs(params.trackQMicroC) || 1.5,
                      trackXCurrentM: -0.75,
                    })
                  }
                  className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-bold transition-colors ${
                    params.trackQMicroC >= 0
                      ? 'border-rose-400/60 bg-rose-500/20 text-rose-100'
                      : 'border-slate-700/80 bg-[var(--surface-elevated)] text-slate-300'
                  }`}
                >
                  Positive +q
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateParams({
                      trackQMicroC: -(Math.abs(params.trackQMicroC) || 1.5),
                      trackXCurrentM: 1.22,
                    })
                  }
                  className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-bold transition-colors ${
                    params.trackQMicroC < 0
                      ? 'border-sky-400/60 bg-sky-500/20 text-sky-100'
                      : 'border-slate-700/80 bg-[var(--surface-elevated)] text-slate-300'
                  }`}
                >
                  Flip to −q (Invert!)
                </button>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Landscape Voltage V_scale</span>
                  <span className="font-mono text-rose-300 font-semibold">
                    {params.trackVScaleKV.toFixed(1)} kV
                  </span>
                </div>
                <input
                  type="range"
                  min={1.5}
                  max={9.0}
                  step={0.5}
                  value={params.trackVScaleKV}
                  onChange={e => updateParams({ trackVScaleKV: parseFloat(e.target.value) })}
                  className="w-full accent-rose-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Test Charge q</span>
                  <span className="font-mono text-sky-300 font-semibold">
                    {params.trackQMicroC >= 0 ? '+' : ''}
                    {params.trackQMicroC.toFixed(1)} μC
                  </span>
                </div>
                <input
                  type="range"
                  min={-3.0}
                  max={3.0}
                  step={0.3}
                  value={params.trackQMicroC}
                  onChange={e => updateParams({ trackQMicroC: parseFloat(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Initial Kinetic Energy K₀</span>
                  <span className="font-mono text-amber-300 font-semibold">
                    {params.trackK0MJ.toFixed(1)} mJ
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={14.0}
                  step={0.5}
                  value={params.trackK0MJ}
                  onChange={e => updateParams({ trackK0MJ: parseFloat(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">Particle Position x</span>
                  <span className="font-mono text-emerald-300 font-semibold">
                    {params.trackXCurrentM >= 0 ? '+' : ''}
                    {params.trackXCurrentM.toFixed(2)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={-2.25}
                  max={2.25}
                  step={0.05}
                  value={params.trackXCurrentM}
                  onChange={e => updateParams({ trackXCurrentM: parseFloat(e.target.value) })}
                  className="w-full accent-emerald-400"
                />
              </label>
            </div>
          )}

          {/* 3D Visual Overlay Toggles */}
          <div className="pt-1 border-t border-sky-400/15 space-y-2">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <Eye className="w-3 h-3 text-sky-400" />
              3D Visual Overlays
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { key: 'showEnergyPlinth', label: 'Energy Plinth' },
                  { key: 'showVectors', label: 'v & F_E Vectors' },
                  { key: 'showEquipotentials', label: 'Equipotentials' },
                  { key: 'showTrajectoryTrail', label: 'Motion Trail' },
                ] as const
              ).map(item => {
                const on = params[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => updateParams({ [item.key]: !on })}
                    className={`px-2 py-1.5 rounded-lg border text-[10px] font-semibold transition-colors ${
                      on
                        ? 'border-sky-400/50 bg-sky-500/20 text-sky-100'
                        : 'border-slate-700/70 bg-[var(--surface-elevated)] text-slate-400'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Transport Bar (Play / Pause / Reset / Step) */}
        <div className="grid grid-cols-3 gap-1.5 p-2.5 border-t border-sky-400/20 bg-[var(--surface-elevated)] shrink-0">
          <button
            type="button"
            onClick={() => setIsPlaying(p => !p)}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-[11px] font-bold transition-colors ${
              isPlaying
                ? 'bg-amber-500/25 border border-amber-400/50 text-amber-200'
                : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl border border-slate-600/80 bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 text-[11px] font-semibold transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={handleStep}
            className="inline-flex items-center justify-center gap-1 py-2 px-2 rounded-xl border border-emerald-400/45 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 text-[11px] font-bold transition-colors"
          >
            <StepForward className="w-3.5 h-3.5" />
            Step
          </button>
        </div>
      </aside>

      {/* Right AP 5-Skill Analysis Panel */}
      <Energy93AnalysisPanel
        params={params}
        evaluation={evaluation}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Key Insight Strip */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex justify-center">
        <div className="pointer-events-auto max-w-[920px] w-full flex items-center gap-2.5 rounded-xl border border-sky-400/25 bg-[var(--surface-elevated)]/95 px-3.5 py-2 shadow-xl">
          <Compass className="w-4 h-4 text-sky-400 shrink-0" />
          <p className="text-[11.5px] text-slate-200 leading-snug truncate">
            {evaluation.headlineInsight}
          </p>
        </div>
      </div>

      {/* AP Physics C CED Topic 9.3 Alignment Modal */}
      {showCedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-2xl max-h-[86vh] flex flex-col rounded-2xl border border-sky-400/35 bg-[var(--surface-elevated)] text-slate-100 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-sky-400/20 bg-[var(--surface-elevated)]">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                  AP Physics C: Electricity & Magnetism · Unit 9
                </div>
                <h2 className="text-base font-bold text-slate-50">
                  Topic 9.3 Conservation of Electric Energy — CED Alignment
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                aria-label="Close CED modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs leading-relaxed">
              <div className="rounded-xl border border-sky-400/25 bg-[var(--surface-elevated)] p-3.5 space-y-2">
                <div className="font-bold text-sky-300">
                  Learning Objective 9.3.A — Changes in a System Due to Potential Difference
                </div>
                <p className="text-slate-300">
                  Describe changes in a system due to a difference in electric potential between two locations.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <div className="rounded-lg border border-sky-400/20 bg-[var(--surface-canvas)] p-2.5">
                    <div className="text-[10px] font-bold uppercase text-rose-300 mb-1">
                      Essential Knowledge 9.3.A.1
                    </div>
                    <div className="text-sky-100 mb-1">
                      <MathFormula formulaKey="sim-energy93-du" />
                    </div>
                    <p className="text-[11px] text-slate-300">
                      Moving charge q across electric potential difference ΔV changes electric potential energy by ΔU_E = qΔV.
                    </p>
                  </div>
                  <div className="rounded-lg border border-emerald-400/20 bg-[var(--surface-canvas)] p-2.5">
                    <div className="text-[10px] font-bold uppercase text-emerald-300 mb-1">
                      Essential Knowledge 9.3.A.2
                    </div>
                    <div className="text-sky-100 mb-1">
                      <MathFormula formulaKey="sim-energy93-cons" />
                    </div>
                    <p className="text-[11px] text-slate-300">
                      By energy conservation, ΔK + ΔU_E = 0 so kinetic energy changes by ΔK = −qΔV (K_i + qV_i = K_f + qV_f).
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-400/25 bg-emerald-950/20 p-3.5 space-y-1.5">
                <div className="font-bold text-emerald-300">
                  All 5 CED Topic 9.3 Suggested Skills Embedded in This Workbench
                </div>
                <p className="text-slate-300">
                  • <strong>1.A Charts & Tables:</strong> Live K, U_E, E_tot energy curves, 3D signed plinth, and quantitative state table.
                </p>
                <p className="text-slate-300">
                  • <strong>2.C Compare Quantities:</strong> Dual-Particle Race comparing Proton vs. Alpha, 1q vs. 2q, and 1m vs. 4m across identical ΔV.
                </p>
                <p className="text-slate-300">
                  • <strong>2.D Predict Scaling:</strong> Interactive multiplier tool predicting ΔK and v_f = √(2|qΔV|/m) factor changes.
                </p>
                <p className="text-slate-300">
                  • <strong>3.A Experimental Procedures:</strong> Interactive AP lab procedure builder & linearizing slope rubric (v_f² vs |ΔV|).
                </p>
                <p className="text-slate-300">
                  • <strong>3.C Justify Claims:</strong> Evidence-backed AP claim cards with one-click 3D verification presets.
                </p>
              </div>
            </div>

            <div className="flex justify-end px-5 py-3 border-t border-sky-400/20 bg-[var(--surface-elevated)]">
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition-colors"
              >
                Return to 9.3 Lab
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Energy93Workbench;
