'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Compass,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_FORCE133_PARAMS,
  computeForce133State,
  type Force133Mode,
  type Force133Params,
} from '@/lib/physics/force-13-3';
import { Force133Viewport } from './force133/Force133Viewport';
import { Force133AnalysisPanel } from './force133/Force133AnalysisPanel';
import { MathText } from './unit13/MathText';

export interface Force133WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
}

export function Force133Workbench({
  externalViewMode = '3d',
  onViewModeChange,
}: Force133WorkbenchProps) {
  const [params, setParams] = useState<Force133Params>(DEFAULT_FORCE133_PARAMS);

  useSceneSnapshotBridge(
    'force133',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetSimNonce, setResetSimNonce] = useState<number>(0);

  const result = useMemo(() => computeForce133State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof Force133Params>(key: K, value: Force133Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  // Smooth continuous clock advancing loop transit or Newton's 2nd law ODEs
  useEffect(() => {
    if (!params.isPlaying) return;
    if (params.mode === 'loop_transit' && !params.autoTransit) return;

    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      rafId = requestAnimationFrame(step);
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      setParams((prev) => {
        if (prev.mode === 'loop_transit') {
          const maxPos = prev.zoneLengthCm + prev.loopLengthCm + 12;
          const nextPos = prev.transitPosCm + prev.transitSpeedMs * dt * 8.5;
          return {
            ...prev,
            transitPosCm: nextPos > maxPos ? -10 : Number(nextPos.toFixed(2)),
          };
        }
        return {
          ...prev,
          simTimeSec: Number(((prev.simTimeSec + dt * 0.75) % 1000).toFixed(3)),
        };
      });
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [params.isPlaying, params.mode, params.autoTransit]);

  const handleReset = useCallback(() => {
    setParams((prev) => ({
      ...DEFAULT_FORCE133_PARAMS,
      mode: prev.mode,
      simTimeSec: 0,
    }));
    setResetSimNonce((n) => n + 1);
  }, []);

  const proofPills = useMemo(() => {
    if (params.mode === 'loop_transit') {
      const tr = result.transit;
      return [
        { label: 'Phase', value: tr.phase.replace('_', ' '), tone: 'text-sky-300' },
        { label: 'I_ind', value: `${tr.currentA.toFixed(2)} A (${tr.currentDirLabel})`, tone: tr.currentA >= 0 ? 'text-emerald-300' : 'text-rose-300' },
        { label: 'Net F_x', value: `${tr.netForceXN.toFixed(3)} N`, tone: 'text-rose-300' },
        { label: 'P = I²R', value: `${tr.powerW.toFixed(3)} W`, tone: 'text-amber-300' },
      ];
    }
    if (params.mode === 'coasting_ode') {
      const co = result.coasting;
      return [
        { label: 'v(t)', value: `${co.vNowMs.toFixed(2)} m/s`, tone: 'text-emerald-300' },
        { label: 'F_B(t)', value: `${co.fBrakeNowN.toFixed(3)} N`, tone: 'text-rose-300' },
        { label: 'τ = mR/(B²w²)', value: `${co.tauSec.toFixed(2)} s`, tone: 'text-cyan-300' },
        { label: 'x_max', value: `${co.xMaxM.toFixed(2)} m`, tone: 'text-amber-300' },
      ];
    }
    if (params.mode === 'falling_terminal') {
      const fl = result.falling;
      return [
        { label: 'v(t)', value: `${fl.vNowMs.toFixed(2)} m/s`, tone: 'text-sky-300' },
        { label: 'v_T', value: `${fl.vTerminalMs.toFixed(2)} m/s`, tone: 'text-emerald-300' },
        { label: 'F_B / mg', value: `${fl.fBrakeUpN.toFixed(2)} / ${fl.mgN.toFixed(2)} N`, tone: 'text-rose-300' },
        { label: 'a(t)', value: `${fl.aNowMs2.toFixed(2)} m/s²`, tone: 'text-amber-300' },
      ];
    }
    const rt = result.rotational;
    return [
      { label: 'ω(t)', value: `${rt.omegaNowRadS.toFixed(2)} rad/s`, tone: 'text-sky-300' },
      { label: 'F_arm', value: `${rt.armForceMagN.toFixed(3)} N`, tone: 'text-rose-300' },
      { label: 'τ_brake', value: `${rt.torqueBrakeNm.toFixed(4)} N·m`, tone: 'text-amber-300' },
      { label: 'E_thermal', value: `${rt.eThermalJ.toFixed(4)} J`, tone: 'text-emerald-300' },
    ];
  }, [params.mode, result]);

  return (
    <div
      data-testid="force133-workbench"
      className="w-full h-full flex flex-col bg-[var(--surface-canvas)] text-slate-100 pt-[70px] overflow-hidden select-none"
    >
      {/* Top Workbench Header + Proof Strip */}
      <header className="shrink-0 px-4 py-2 bg-[var(--surface-elevated)]/95 border-b border-sky-500/25 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/35 text-[10px] font-mono font-bold text-sky-300">
              13.3
            </span>
            <h1 className="text-sm font-bold tracking-tight text-white truncate">
              Induced Currents and Magnetic Forces
            </h1>
          </div>
          <div className="hidden xl:flex items-center rounded-lg bg-[var(--surface-canvas)] border border-sky-500/25 px-2.5 py-1 text-sky-200 text-xs">
            <MathFormula formulaKey="sim-force133-header" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {proofPills.map((pill) => (
            <div
              key={pill.label}
              className="flex items-center gap-1.5 rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20 px-2.5 py-1 text-[11px]"
            >
              <span className="text-slate-400"><MathText text={pill.label} />:</span>
              <span className={`font-mono font-semibold tabular-nums ${pill.tone}`}>{pill.value}</span>
            </div>
          ))}
          <button
            onClick={() => setShowCedModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 px-2.5 py-1 text-[11px] font-semibold text-sky-200 transition"
          >
            <BookOpen className="w-3.5 h-3.5" />
            CED 13.3
          </button>
        </div>
      </header>

      {/* Main 3-Column Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* LEFT CONTROLS DOCK */}
        <aside className="w-[300px] shrink-0 h-full overflow-y-auto bg-[var(--surface-elevated)]/95 border-r border-sky-500/25 p-3 space-y-3">
          {/* Mode Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
                Lab Mode
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => updateParam('isPlaying', !params.isPlaying)}
                  className="p-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-200 transition"
                  title={params.isPlaying ? 'Pause' : 'Play'}
                >
                  {params.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={handleReset}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition"
                  title="Relaunch / Reset"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'loop_transit', label: 'Loop Transit', sub: 'In-Field Segments', icon: ArrowRight },
                  { id: 'coasting_ode', label: 'Coasting ODE', sub: 'Magnetic Braking', icon: Gauge },
                  { id: 'falling_terminal', label: 'Falling Loop', sub: 'Terminal Speed v_T', icon: ArrowDown },
                  { id: 'rotational_torque', label: 'Spin Torque', sub: 'Braking Couple τ', icon: RotateCw },
                ] as { id: Force133Mode; label: string; sub: string; icon: React.ComponentType<{ className?: string }> }[]
              ).map((m) => {
                const Icon = m.icon;
                const active = params.mode === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => {
                      updateParam('mode', m.id);
                      updateParam('simTimeSec', 0);
                    }}
                    className={`rounded-xl p-2 text-left border transition ${
                      active
                        ? 'bg-sky-500/20 border-sky-400/55 text-white shadow-sm'
                        : 'bg-white/[0.02] border-white/10 text-slate-400 hover:bg-white/[0.05] hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-sky-300' : 'text-slate-500'}`} />
                      <span className="truncate">{m.label}</span>
                    </div>
                    <div className="text-[9.5px] text-sky-300/80 mt-0.5 truncate"><MathText text={m.sub} /></div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* MODE-SPECIFIC PARAMETERS */}
          <div className="space-y-2.5 border-t border-white/10 pt-3 text-[11px]">
            {params.mode === 'loop_transit' && (
              <>
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Leading Edge x</span>
                    <span className="font-mono text-amber-300">{params.transitPosCm.toFixed(1)} cm</span>
                  </div>
                  <input
                    type="range"
                    min={-10}
                    max={params.zoneLengthCm + params.loopLengthCm + 10}
                    step={0.5}
                    value={params.transitPosCm}
                    onChange={(e) => {
                      updateParam('autoTransit', false);
                      updateParam('transitPosCm', Number(e.target.value));
                    }}
                    className="w-full accent-amber-400"
                  />
                </label>

                <div className="grid grid-cols-3 gap-1">
                  {[
                    { label: 'Enter', val: 9 },
                    { label: 'Inside', val: 30 },
                    { label: 'Exit', val: 52 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      onClick={() => {
                        updateParam('autoTransit', false);
                        updateParam('transitPosCm', p.val);
                      }}
                      className="rounded-lg bg-[var(--surface-canvas)] hover:bg-sky-500/15 border border-white/10 py-1 text-[10px] font-mono text-cyan-200 transition"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Transit Velocity v</span>
                    <span className="font-mono text-emerald-300">{params.transitSpeedMs.toFixed(1)} m/s</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={6.0}
                    step={0.5}
                    value={params.transitSpeedMs}
                    onChange={(e) => updateParam('transitSpeedMs', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>
              </>
            )}

            {params.mode === 'coasting_ode' && (
              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Launch Velocity v₀</span>
                  <span className="font-mono text-emerald-300">{params.coastV0Ms.toFixed(1)} m/s</span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={12.0}
                  step={0.5}
                  value={params.coastV0Ms}
                  onChange={(e) => updateParam('coastV0Ms', Number(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </label>
            )}

            {params.mode === 'falling_terminal' && (
              <>
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Release Speed v₀</span>
                    <span className="font-mono text-emerald-300">{params.fallV0Ms.toFixed(1)} m/s</span>
                  </div>
                  <input
                    type="range"
                    min={0.0}
                    max={12.0}
                    step={0.5}
                    value={params.fallV0Ms}
                    onChange={(e) => updateParam('fallV0Ms', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    onClick={() => {
                      updateParam('fallV0Ms', 0);
                      updateParam('simTimeSec', 0);
                    }}
                    className="rounded-lg bg-[var(--surface-canvas)] hover:bg-sky-500/15 border border-white/10 py-1 text-[10px] font-mono text-sky-200 transition"
                  >
                    Drop Rest (0)
                  </button>
                  <button
                    onClick={() => {
                      updateParam('fallV0Ms', Number(Math.min(12, result.falling.vTerminalMs * 1.6).toFixed(1)));
                      updateParam('simTimeSec', 0);
                    }}
                    className="rounded-lg bg-[var(--surface-canvas)] hover:bg-rose-500/15 border border-white/10 py-1 text-[10px] font-mono text-rose-200 transition"
                  >
                    <MathText text="Fast (v_0 > v_T)" />
                  </button>
                </div>
              </>
            )}

            {params.mode === 'rotational_torque' && (
              <>
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Initial Spin ω₀</span>
                    <span className="font-mono text-emerald-300">{params.rotOmega0RadS.toFixed(1)} rad/s</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={15}
                    step={0.5}
                    value={params.rotOmega0RadS}
                    onChange={(e) => updateParam('rotOmega0RadS', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">Coil Turns N</span>
                    <span className="font-mono text-amber-300">{params.rotTurnsN} turns</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={30}
                    step={1}
                    value={params.rotTurnsN}
                    onChange={(e) => updateParam('rotTurnsN', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300"><MathText text="Rotational Inertia I_rot" /></span>
                    <span className="font-mono text-cyan-300">{params.rotInertiaGm2.toFixed(1)} g·m²</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={10.0}
                    step={0.5}
                    value={params.rotInertiaGm2}
                    onChange={(e) => updateParam('rotInertiaGm2', Number(e.target.value))}
                    className="w-full accent-cyan-400"
                  />
                </label>
              </>
            )}

            {/* Shared Core Physics Sliders */}
            <label className="block space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-300">Magnetic Field B</span>
                <span className="font-mono text-sky-300">{params.fieldB_T.toFixed(2)} T</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={2.0}
                step={0.05}
                value={params.fieldB_T}
                onChange={(e) => updateParam('fieldB_T', Number(e.target.value))}
                className="w-full accent-sky-400"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-300">Active Edge Width w</span>
                <span className="font-mono text-cyan-300">{params.loopWidthCm} cm</span>
              </div>
              <input
                type="range"
                min={10}
                max={40}
                step={1}
                value={params.loopWidthCm}
                onChange={(e) => updateParam('loopWidthCm', Number(e.target.value))}
                className="w-full accent-cyan-400"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-300">Loop Resistance R</span>
                <span className="font-mono text-amber-300">{params.resistanceOhm.toFixed(1)} Ω</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={6.0}
                step={0.2}
                value={params.resistanceOhm}
                onChange={(e) => updateParam('resistanceOhm', Number(e.target.value))}
                className="w-full accent-amber-400"
              />
            </label>

            {(params.mode === 'coasting_ode' || params.mode === 'falling_terminal') && (
              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">Conductor Mass m</span>
                  <span className="font-mono text-slate-200">{params.massGrams} g</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={250}
                  step={5}
                  value={params.massGrams}
                  onChange={(e) => updateParam('massGrams', Number(e.target.value))}
                  className="w-full accent-slate-400"
                />
              </label>
            )}
          </div>

          {/* Visual Overlay Toggles */}
          <div className="border-t border-white/10 pt-3 space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Visual Overlays
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => updateParam('showSegmentForces', !params.showSegmentForces)}
                className={`rounded-lg py-1.5 text-[10.5px] font-medium border transition ${
                  params.showSegmentForces
                    ? 'bg-rose-500/20 border-rose-400/40 text-rose-200'
                    : 'bg-[var(--surface-canvas)] border-white/10 text-slate-500'
                }`}
              >
                <MathText text="Segment \vec{F}_B" />
              </button>
              <button
                onClick={() => updateParam('showVelocityAndFbd', !params.showVelocityAndFbd)}
                className={`rounded-lg py-1.5 text-[10.5px] font-medium border transition ${
                  params.showVelocityAndFbd
                    ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                    : 'bg-[var(--surface-canvas)] border-white/10 text-slate-500'
                }`}
              >
                <MathText text="\vec{v} & FBD" />
              </button>
            </div>
          </div>
        </aside>

        {/* CENTER 3D / 2D VIEWPORT */}
        <main className="flex-1 min-w-0 h-full relative">
          <Force133Viewport
            params={params}
            result={result}
            viewMode={externalViewMode}
            onViewModeChange={onViewModeChange}
            resetSimNonce={resetSimNonce}
          />
        </main>

        {/* RIGHT AP SKILLS PANEL */}
        <Force133AnalysisPanel params={params} result={result} />
      </div>

      {/* BOTTOM DYNAMIC EK INSIGHT BAR */}
      <footer className="shrink-0 px-4 py-2 bg-[var(--surface-elevated)]/95 border-t border-sky-500/25 flex items-center gap-3 text-xs">
        <span className="shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/35 text-[10px] font-mono font-bold text-sky-300">
          <Compass className="w-3 h-3" />
          {result.activeEkBadge}
        </span>
        <p className="text-slate-200 truncate"><MathText text={result.activeInsight} /></p>
      </footer>

      {/* CED 13.3 COURSE REQUIREMENTS MODAL */}
      {showCedModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[var(--surface-elevated)] border border-sky-500/35 shadow-2xl p-6 space-y-4 text-xs text-slate-200">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-sky-400">
                  AP Physics C: Electricity &amp; Magnetism · Course Framework V.1 (p. 104)
                </div>
                <h2 className="text-lg font-bold text-white mt-0.5">
                  Topic 13.3: Induced Currents and Magnetic Forces
                </h2>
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
                <div className="font-mono text-[10px] text-sky-300 uppercase">Learning Objective 13.3.A</div>
                <p className="mt-0.5 text-slate-100">
                  Describe the force exerted on a conductor due to the interaction between an external magnetic field and an induced current within that conductor.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="font-mono text-[10px] text-cyan-300 uppercase">Essential Knowledge</div>
                <ul className="list-disc pl-4 space-y-1.5 text-slate-300">
                  <li><strong>13.3.A.1:</strong> <MathText text="When an induced current is created in a conductive loop, the already-present magnetic field exerts a magnetic force on the moving charge carriers: \vec{F}_B = ∫ I (d\vec{ℓ} × \vec{B})." /></li>
                  <li><strong>13.3.A.2:</strong> Magnetic forces are ONLY exerted on the segments of the loop that are within the external magnetic field, and may cause translational or rotational acceleration.</li>
                  <li><strong>13.3.A.3:</strong> <MathText text="The force on a conducting loop is proportional to the induced current, which depends on dΦ_B/dt, loop resistance R, and loop velocity v." /></li>
                  <li><strong>13.3.A.4:</strong> Newton’s second law can be applied to a conducting loop moving in a magnetic field as it experiences an induced emf.</li>
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] font-mono text-slate-400 mr-1">Suggested AP Skills:</span>
                {['1.A Diagrams & Tables', '2.B Quantitative Calculations', '2.D Functional Scaling', '3.B Apply Law / Claims'].map((s) => (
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
