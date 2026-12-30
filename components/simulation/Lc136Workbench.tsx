'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  Compass,
  FlaskConical,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Scale,
  X,
} from 'lucide-react';
import {
  CapComboTopology,
  DEFAULT_LC136_PARAMS,
  ExperimentTrial,
  Lc136Mode,
  Lc136Params,
  MYSTERY_COILS_136,
  MysteryCoilId,
  evaluateComboCaps,
  evaluateDualLcCompare,
  evaluateLcState,
  simulateLcExperimentTrial,
} from '@/lib/physics/lc-13-6';
import { MathFormula } from '@/components/ui/MathFormula';
import { MathText } from './unit13/MathText';
import { Lc136Viewport } from './lc136/Lc136Viewport';
import { Lc136AnalysisPanel } from './lc136/Lc136AnalysisPanel';

interface Lc136WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
}

export function Lc136Workbench({
  externalViewMode = '3d',
  onViewModeChange,
}: Lc136WorkbenchProps) {
  const [params, setParams] = useState<Lc136Params>(DEFAULT_LC136_PARAMS);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [trials, setTrials] = useState<ExperimentTrial[]>([]);

  useSceneSnapshotBridge(
    'lc136',
    () => ({ params, isPlaying, playbackSpeed, trials }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
      if (typeof saved.isPlaying === 'boolean') setIsPlaying(saved.isPlaying);
      if (typeof saved.playbackSpeed === 'number' && Number.isFinite(saved.playbackSpeed)) setPlaybackSpeed(saved.playbackSpeed);
      if (Array.isArray(saved.trials)) setTrials(() => saved.trials as typeof trials);
    }
  );
  const [revealMystery, setRevealMystery] = useState<boolean>(false);
  const [resetSimNonce, setResetSimNonce] = useState<number>(0);

  const paramsRef = useRef(params);
  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  // Effective reference period T (ms) for comfortable 4-second visual oscillation at 1x
  const refPeriodMs = useMemo(() => {
    if (params.mode === 'combo_caps') {
      return evaluateComboCaps(params).state.periodMs;
    }
    if (params.mode === 'exp_design_lab') {
      const spec = MYSTERY_COILS_136[params.mysteryCoilId];
      return evaluateLcState(spec.trueInductanceMH, params.expCapUF, params.initialVoltageV, 0, 0).periodMs;
    }
    return evaluateLcState(params.inductanceMH, params.capacitanceUF, params.initialVoltageV, 0, 0).periodMs;
  }, [params]);

  const refPeriodRef = useRef(refPeriodMs);
  useEffect(() => {
    refPeriodRef.current = refPeriodMs;
  }, [refPeriodMs]);

  useEffect(() => {
    if (!isPlaying) return;
    let lastTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dtWall = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      // 1 full reference period every 4.0 wall seconds at 1x speed
      const dtSimMs = (refPeriodRef.current / 4.0) * dtWall * playbackSpeed;
      setParams((prev) => {
        const loopMax = refPeriodRef.current * 2;
        const nextT = prev.timeMs + dtSimMs;
        return { ...prev, timeMs: nextT >= loopMax ? nextT - loopMax : nextT };
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, playbackSpeed]);

  const updateParams = (patch: Partial<Lc136Params>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const handleAcquireTrial = () => {
    const tr = simulateLcExperimentTrial(params.mysteryCoilId, params.expCapUF, params.initialVoltageV);
    setTrials((prev) => {
      const filtered = prev.filter((item) => Math.abs(item.capacitanceUF - tr.capacitanceUF) > 0.5);
      return [...filtered, tr].sort((a, b) => a.capacitanceUF - b.capacitanceUF);
    });
  };

  const handleRunSweep = () => {
    const sweepCaps = [20, 45, 75, 110, 150];
    const batch = sweepCaps.map((c) =>
      simulateLcExperimentTrial(params.mysteryCoilId, c, params.initialVoltageV)
    );
    setTrials(batch);
  };

  const handleClearTrials = () => {
    setTrials([]);
    setRevealMystery(false);
  };

  // Current active readout for the live proof strip and bottom insight bar
  const liveSummary = useMemo(() => {
    if (params.mode === 'combo_caps') {
      const snap = evaluateComboCaps(params);
      return {
        state: snap.state,
        combo: snap,
        dual: null,
      };
    }
    if (params.mode === 'dual_lc_compare') {
      const dual = evaluateDualLcCompare(params);
      return {
        state: dual.circuitA,
        combo: null,
        dual,
      };
    }
    if (params.mode === 'exp_design_lab') {
      const spec = MYSTERY_COILS_136[params.mysteryCoilId];
      const st = evaluateLcState(spec.trueInductanceMH, params.expCapUF, params.initialVoltageV, params.timeMs, 0);
      return {
        state: st,
        combo: null,
        dual: null,
      };
    }
    return {
      state: evaluateLcState(
        params.inductanceMH,
        params.capacitanceUF,
        params.initialVoltageV,
        params.timeMs,
        params.initialCurrentA
      ),
      combo: null,
      dual: null,
    };
  }, [params]);

  const dynamicInsight = useMemo(() => {
    if (params.mode === 'combo_caps' && liveSummary.combo) {
      const { topology, cEqUF, branches } = liveSummary.combo;
      if (topology === 'parallel') {
        return `LO 13.6.A (Parallel Bank): C_eq = C₁ + C₂ = ${cEqUF.toFixed(1)} µF increases capacitance, lowering ω = 1/√(L C_eq) while both capacitors share identical voltage V_bank(t) = ${branches[0].voltageV.toFixed(2)} V.`;
      }
      if (topology === 'series') {
        return `LO 13.6.A (Series Bank): C_eq = ${cEqUF.toFixed(1)} µF decreases capacitance, raising ω; both capacitors share identical charge q(t) = ${branches[0].chargeMC.toFixed(3)} mC, so the smaller capacitor carries the larger voltage and electric energy.`;
      }
      return `LO 13.6.A (Mixed Bank): C₁ is in series with (C₂ ∥ C₃), giving C_eq = ${cEqUF.toFixed(1)} µF; sum of branch energies (${liveSummary.combo.sumBranchEnergyMJ.toFixed(2)} mJ) + U_L (${liveSummary.state.energyLMJ.toFixed(2)} mJ) ≡ U_total (${liveSummary.state.energyTotalMJ.toFixed(2)} mJ).`;
    }
    if (params.mode === 'dual_lc_compare' && liveSummary.dual) {
      const d = liveSummary.dual;
      return `Skill 2.C Comparison: ω_B/ω_A = ${d.omegaRatioBtoA.toFixed(2)}× (T_B/T_A = ${d.periodRatioBtoA.toFixed(2)}×), peak current ratio I_max,B/I_max,A = ${d.iMaxRatioBtoA.toFixed(2)}×, and conserved energy ratio U_B/U_A = ${d.energyRatioBtoA.toFixed(2)}×.`;
    }
    if (params.mode === 'exp_design_lab') {
      return `Skill 3.A & 1.B Lab: Varying known capacitance C and measuring period T on the oscilloscope lets you plot T² = (4π² L_x) C — a straight line whose slope divided by 4π² recovers the sealed inductance L_x.`;
    }
    const st = liveSummary.state;
    if (st.energyFracC > 0.92) {
      return `EK 13.6.A.1–2 (Electric Peak): Nearly 100% of total energy (${st.energyTotalMJ.toFixed(2)} mJ) resides in the capacitor’s electric field; current is near zero while |dI/dt| = |V_C|/L = ${Math.abs(st.dIdtAS).toFixed(0)} A/s is maximum.`;
    }
    if (st.energyFracL > 0.92) {
      return `EK 13.6.A.1–2 (Magnetic Peak): Nearly 100% of energy resides in the inductor’s magnetic field (|I| ≈ I_max = ${st.iMaxA.toFixed(3)} A); q ≈ 0 so V_L = L dI/dt ≈ 0 and current momentarily stops accelerating.`;
    }
    if (Math.abs(st.energyFracC - 0.5) < 0.08) {
      return `EK 13.6.A.1 (Equal Partition near T/8): Electric energy U_C (${st.energyCMJ.toFixed(2)} mJ) equals magnetic energy U_L (${st.energyLMJ.toFixed(2)} mJ) when |q| = Q_max/√2 and |I| = I_max/√2.`;
    }
    return `EK 13.6.A.2–3 (SHM Exchange): Charge obeys d²q/dt² = −(1/LC)q with ω = ${st.omegaRadS.toFixed(1)} rad/s — exact analog of a block-spring oscillator (m ↔ L, k ↔ 1/C) conserving U_C + U_L = ${st.energyTotalMJ.toFixed(2)} mJ.`;
  }, [params.mode, liveSummary]);

  const modes: { id: Lc136Mode; label: string; sub: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'ideal_lc', label: 'Ideal LC', sub: 'SHM & Energy', icon: Activity },
    { id: 'combo_caps', label: 'Cap Banks', sub: 'C_eq + Single L', icon: Layers },
    { id: 'dual_lc_compare', label: 'Dual A vs B', sub: 'Compare ω & I_max', icon: Scale },
    { id: 'exp_design_lab', label: 'Inductance Lab', sub: 'T² vs C Fit', icon: FlaskConical },
  ];

  const proofPills = [
    { label: 'ω = 1/√(LC)', value: `${liveSummary.state.omegaRadS.toFixed(1)} rad/s`, tone: 'text-sky-300' },
    { label: 'T', value: `${liveSummary.state.periodMs.toFixed(2)} ms`, tone: 'text-cyan-300' },
    { label: 'I_max', value: `${liveSummary.state.iMaxA.toFixed(3)} A`, tone: 'text-emerald-300' },
    {
      label: 'U_C + U_L',
      value: `${(liveSummary.state.energyCMJ + liveSummary.state.energyLMJ).toFixed(2)} mJ`,
      tone: 'text-amber-300',
    },
  ];

  return (
    <div
      data-testid="lc136-workbench"
      className="w-full h-full flex flex-col bg-[var(--surface-canvas)] text-slate-100 pt-[70px] overflow-hidden select-none"
    >
      {/* Unified Single-Row Top Header + Proof Strip (matching 13.1–13.5) */}
      <header className="shrink-0 px-4 py-2 bg-[var(--surface-elevated)]/95 border-b border-sky-500/25 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/35 text-[10px] font-mono font-bold text-sky-300">
              13.6
            </span>
            <h1 className="text-sm font-bold tracking-tight text-white truncate">
              Circuits with Capacitors and Inductors (LC Circuits)
            </h1>
          </div>
          <div className="hidden xl:flex items-center rounded-lg bg-[var(--surface-canvas)] border border-sky-500/25 px-2.5 py-1 text-sky-200 text-xs">
            <MathFormula formulaKey="sim-lc136-header" />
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
            CED 13.6
          </button>
        </div>
      </header>

      {/* Main 3-Column Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Controls Dock */}
        <aside className="w-[300px] shrink-0 bg-[var(--surface-elevated)]/95 border-r border-sky-500/25 overflow-y-auto p-3 space-y-3 text-xs">
          {/* Mode Selector (matching 13.1–13.5) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
                Lab Mode
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setIsPlaying((p) => !p)}
                  className="p-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 text-sky-200 transition"
                  title={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={() => {
                    setParams((prev) => ({ ...DEFAULT_LC136_PARAMS, mode: prev.mode }));
                    setResetSimNonce((n) => n + 1);
                  }}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 transition"
                  title="Reset parameters"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {modes.map((m) => {
                const Icon = m.icon;
                const active = params.mode === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => updateParams({ mode: m.id, timeMs: 0 })}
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

          {/* Playback Speed & Phase Jumpers */}
          <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-500/20 p-2.5 space-y-2">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setIsPlaying((p) => !p)}
                className={`flex-1 rounded-lg py-1.5 font-semibold text-[11px] border transition ${
                  isPlaying
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                    : 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                }`}
              >
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                onClick={() => {
                  setIsPlaying(false);
                  updateParams({ timeMs: 0 });
                }}
                className="rounded-lg bg-[var(--surface-canvas)] hover:bg-sky-500/15 border border-sky-500/25 px-2.5 py-1.5 text-[11px] text-slate-200"
              >
                t = 0
              </button>
            </div>

            <div className="flex items-center justify-between text-[10px]">
              <span className="text-slate-400">Playback Speed</span>
              <div className="flex gap-1">
                {[0.25, 0.5, 1, 2].map((sp) => (
                  <button
                    key={sp}
                    onClick={() => setPlaybackSpeed(sp)}
                    className={`px-1.5 py-0.5 rounded font-mono ${
                      playbackSpeed === sp
                        ? 'bg-sky-500/30 text-sky-100 font-bold'
                        : 'bg-[var(--surface-canvas)] text-slate-400'
                    }`}
                  >
                    {sp}×
                  </button>
                ))}
              </div>
            </div>

            {/* Time Scrubber */}
            <div>
              <div className="flex justify-between text-[10px] mb-0.5">
                <span className="text-slate-400">Time t</span>
                <span className="font-mono text-sky-300">
                  {params.timeMs.toFixed(2)} ms ({(params.timeMs / Math.max(1e-6, refPeriodMs)).toFixed(2)} T)
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={refPeriodMs * 2}
                step={Math.max(0.01, refPeriodMs / 200)}
                value={Math.min(params.timeMs, refPeriodMs * 2)}
                onChange={(e) => {
                  setIsPlaying(false);
                  updateParams({ timeMs: parseFloat(e.target.value) });
                }}
                className="w-full accent-sky-400"
              />
            </div>

            {/* Quarter-Cycle Jumpers */}
            <div>
              <div className="text-[9.5px] uppercase tracking-wider text-slate-400 mb-1">
                Snap to Phase Checkpoint
              </div>
              <div className="grid grid-cols-6 gap-1">
                {[
                  { lbl: '0', f: 0 },
                  { lbl: 'T/8', f: 0.125 },
                  { lbl: 'T/4', f: 0.25 },
                  { lbl: 'T/2', f: 0.5 },
                  { lbl: '3T/4', f: 0.75 },
                  { lbl: 'T', f: 1.0 },
                ].map((j) => (
                  <button
                    key={j.lbl}
                    onClick={() => {
                      setIsPlaying(false);
                      updateParams({ timeMs: j.f * refPeriodMs });
                    }}
                    className="rounded bg-[var(--surface-canvas)] hover:bg-sky-500/20 border border-sky-500/25 py-1 text-[9.5px] font-mono text-sky-200"
                  >
                    {j.lbl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* MODE 1: IDEAL LC CONTROLS */}
          {params.mode === 'ideal_lc' && (
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-500/20 p-2.5 space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Ideal LC Circuit Parameters
              </div>

              <div>
                <div className="flex justify-between text-[10.5px]">
                  <span className="text-slate-300">Inductance L</span>
                  <span className="font-mono text-amber-300">{params.inductanceMH.toFixed(0)} mH</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={200}
                  step={5}
                  value={params.inductanceMH}
                  onChange={(e) => updateParams({ inductanceMH: parseFloat(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-[10.5px]">
                  <span className="text-slate-300">Capacitance C</span>
                  <span className="font-mono text-emerald-300">{params.capacitanceUF.toFixed(0)} µF</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={200}
                  step={5}
                  value={params.capacitanceUF}
                  onChange={(e) => updateParams({ capacitanceUF: parseFloat(e.target.value) })}
                  className="w-full accent-emerald-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-[10.5px]">
                  <span className="text-slate-300">Initial Capacitor Voltage V₀</span>
                  <span className="font-mono text-sky-300">{params.initialVoltageV.toFixed(1)} V</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={30}
                  step={1}
                  value={params.initialVoltageV}
                  onChange={(e) => updateParams({ initialVoltageV: parseFloat(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-[10.5px]">
                  <span className="text-slate-300">Initial Inductor Current I₀</span>
                  <span className="font-mono text-sky-200">{params.initialCurrentA.toFixed(2)} A</span>
                </div>
                <input
                  type="range"
                  min={-1}
                  max={1}
                  step={0.05}
                  value={params.initialCurrentA}
                  onChange={(e) => updateParams({ initialCurrentA: parseFloat(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </div>

              <label className="flex items-center justify-between pt-1 border-t border-slate-800 cursor-pointer">
                <span className="text-[10.5px] text-emerald-200">Show 3D Mechanical SHM Twin</span>
                <input
                  type="checkbox"
                  checked={params.showShmTwin}
                  onChange={(e) => updateParams({ showShmTwin: e.target.checked })}
                  className="accent-emerald-400"
                />
              </label>
            </div>
          )}

          {/* MODE 2: CAPACITOR COMBINATIONS CONTROLS (LO 13.6.A) */}
          {params.mode === 'combo_caps' && liveSummary.combo && (
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-500/20 p-2.5 space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Capacitor Network + Single Inductor
              </div>

              <div className="grid grid-cols-3 gap-1">
                {(['parallel', 'series', 'mixed'] as CapComboTopology[]).map((top) => (
                  <button
                    key={top}
                    onClick={() => updateParams({ comboTopology: top, timeMs: 0 })}
                    className={`rounded-lg py-1.5 text-[10px] font-semibold capitalize border transition ${
                      params.comboTopology === top
                        ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                        : 'bg-[var(--surface-canvas)] border-slate-700 text-slate-400'
                    }`}
                  >
                    {top === 'mixed' ? 'C₁+(C₂∥C₃)' : top}
                  </button>
                ))}
              </div>

              <div>
                <div className="flex justify-between text-[10.5px]">
                  <span className="text-emerald-300">C₁</span>
                  <span className="font-mono">{params.c1UF.toFixed(0)} µF</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={200}
                  step={10}
                  value={params.c1UF}
                  onChange={(e) => updateParams({ c1UF: parseFloat(e.target.value) })}
                  className="w-full accent-emerald-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-[10.5px]">
                  <span className="text-teal-300">C₂</span>
                  <span className="font-mono">{params.c2UF.toFixed(0)} µF</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={200}
                  step={10}
                  value={params.c2UF}
                  onChange={(e) => updateParams({ c2UF: parseFloat(e.target.value) })}
                  className="w-full accent-teal-400"
                />
              </div>

              {params.comboTopology === 'mixed' && (
                <div>
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-violet-300">C₃</span>
                    <span className="font-mono">{params.c3UF.toFixed(0)} µF</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={200}
                    step={10}
                    value={params.c3UF}
                    onChange={(e) => updateParams({ c3UF: parseFloat(e.target.value) })}
                    className="w-full accent-violet-400"
                  />
                </div>
              )}

              <div>
                <div className="flex justify-between text-[10.5px]">
                  <span className="text-amber-300">Single Inductor L</span>
                  <span className="font-mono">{params.inductanceMH.toFixed(0)} mH</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={200}
                  step={5}
                  value={params.inductanceMH}
                  onChange={(e) => updateParams({ inductanceMH: parseFloat(e.target.value) })}
                  className="w-full accent-amber-400"
                />
              </div>

              <div>
                <div className="flex justify-between text-[10.5px]">
                  <span className="text-sky-300">Initial Bank Voltage V₀</span>
                  <span className="font-mono">{params.initialVoltageV.toFixed(0)} V</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={24}
                  step={1}
                  value={params.initialVoltageV}
                  onChange={(e) => updateParams({ initialVoltageV: parseFloat(e.target.value) })}
                  className="w-full accent-sky-400"
                />
              </div>

              {/* Equivalent Capacitance & Live Branch Breakdown */}
              <div className="rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20 p-2 space-y-1">
                <div className="flex justify-between text-[10px]">
                  <span className="text-slate-400"><MathText text={liveSummary.combo.formulaText} /></span>
                  <span className="font-mono font-bold text-emerald-300">
                    {liveSummary.combo.cEqUF.toFixed(1)} µF
                  </span>
                </div>
                <div className="grid grid-cols-4 text-[9px] text-slate-400 border-b border-slate-800 pt-1 pb-0.5">
                  <span>Cap</span>
                  <span className="text-right">V (V)</span>
                  <span className="text-right">q (mC)</span>
                  <span className="text-right">U (mJ)</span>
                </div>
                {liveSummary.combo.branches.map((b) => (
                  <div key={b.id} className="grid grid-cols-4 font-mono text-[9.5px] text-slate-200">
                    <span className="text-sky-300">{b.id}</span>
                    <span className="text-right">{b.voltageV.toFixed(2)}</span>
                    <span className="text-right">{b.chargeMC.toFixed(2)}</span>
                    <span className="text-right text-emerald-300">{b.energyMJ.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* MODE 3: DUAL LC COMPARATOR CONTROLS */}
          {params.mode === 'dual_lc_compare' && (
            <div className="space-y-2.5">
              <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/35 p-2.5 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  Circuit A (Sky · Left)
                </div>
                <div>
                  <div className="flex justify-between text-[10px]">
                    <span><MathText text="L_A" /></span>
                    <span className="font-mono">{params.inductanceMH} mH</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={200}
                    step={5}
                    value={params.inductanceMH}
                    onChange={(e) => updateParams({ inductanceMH: parseFloat(e.target.value) })}
                    className="w-full accent-sky-400"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px]">
                    <span><MathText text="C_A" /></span>
                    <span className="font-mono">{params.capacitanceUF} µF</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={200}
                    step={5}
                    value={params.capacitanceUF}
                    onChange={(e) => updateParams({ capacitanceUF: parseFloat(e.target.value) })}
                    className="w-full accent-sky-400"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px]">
                    <span><MathText text="V_0A" /></span>
                    <span className="font-mono">{params.initialVoltageV} V</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={24}
                    step={1}
                    value={params.initialVoltageV}
                    onChange={(e) => updateParams({ initialVoltageV: parseFloat(e.target.value) })}
                    className="w-full accent-sky-400"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-[var(--surface-elevated)] border border-amber-400/35 p-2.5 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Circuit B (Amber · Right)
                </div>
                <div>
                  <div className="flex justify-between text-[10px]">
                    <span><MathText text="L_B" /></span>
                    <span className="font-mono">{params.inductanceBMH} mH</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={200}
                    step={5}
                    value={params.inductanceBMH}
                    onChange={(e) => updateParams({ inductanceBMH: parseFloat(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px]">
                    <span><MathText text="C_B" /></span>
                    <span className="font-mono">{params.capacitanceBUF} µF</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={200}
                    step={5}
                    value={params.capacitanceBUF}
                    onChange={(e) => updateParams({ capacitanceBUF: parseFloat(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10px]">
                    <span><MathText text="V_0B" /></span>
                    <span className="font-mono">{params.initialVoltageBV} V</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={24}
                    step={1}
                    value={params.initialVoltageBV}
                    onChange={(e) => updateParams({ initialVoltageBV: parseFloat(e.target.value) })}
                    className="w-full accent-amber-400"
                  />
                </div>
              </div>
            </div>
          )}

          {/* MODE 4: EXPERIMENTAL DESIGN LAB CONTROLS */}
          {params.mode === 'exp_design_lab' && (
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-500/20 p-2.5 space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Bench Equipment (Skill 3.A)
              </div>

              <div className="grid grid-cols-3 gap-1">
                {(['coil_alpha', 'coil_beta', 'coil_gamma'] as MysteryCoilId[]).map((cid) => (
                  <button
                    key={cid}
                    onClick={() => {
                      updateParams({ mysteryCoilId: cid, timeMs: 0 });
                      handleClearTrials();
                    }}
                    className={`rounded-lg py-1.5 text-[10px] font-semibold border ${
                      params.mysteryCoilId === cid
                        ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                        : 'bg-[var(--surface-canvas)] border-slate-700 text-slate-400'
                    }`}
                  >
                    {MYSTERY_COILS_136[cid].label.replace('Mystery ', '')}
                  </button>
                ))}
              </div>
              <div className="text-[10px] text-slate-400">
                {MYSTERY_COILS_136[params.mysteryCoilId].subtitle}
              </div>

              <div>
                <div className="flex justify-between text-[10.5px]">
                  <span className="text-emerald-300">Decade Box C</span>
                  <span className="font-mono">{params.expCapUF.toFixed(0)} µF</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={180}
                  step={5}
                  value={params.expCapUF}
                  onChange={(e) => updateParams({ expCapUF: parseFloat(e.target.value) })}
                  className="w-full accent-emerald-400"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <button
                  onClick={handleAcquireTrial}
                  className="w-full rounded-lg bg-sky-500/25 hover:bg-sky-500/35 border border-sky-400/60 py-1.5 font-semibold text-[11px] text-sky-100"
                >
                  Acquire Trial (C = {params.expCapUF} µF)
                </button>
                <button
                  onClick={handleRunSweep}
                  className="w-full rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 py-1.5 font-semibold text-[11px] text-emerald-100"
                >
                  Auto-Run 5-Trial Sweep
                </button>
                <button
                  onClick={() => setRevealMystery((r) => !r)}
                  className="w-full rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 py-1.5 font-semibold text-[11px] text-amber-200"
                >
                  <MathText text={revealMystery ? 'Close Sealed Lid' : 'Lift Lid & Reveal True L_x'} />
                </button>
              </div>
            </div>
          )}
        </aside>

        {/* Center 3D/2D Viewport */}
        <main className="flex-1 min-w-0 relative">
          <Lc136Viewport
            params={params}
            viewMode={externalViewMode}
            onViewModeChange={onViewModeChange}
            resetSimNonce={resetSimNonce}
            revealMystery={revealMystery}
          />
        </main>

        {/* Right AP Skills Analysis Panel */}
        <Lc136AnalysisPanel
          params={params}
          onUpdateParams={updateParams}
          trials={trials}
          onAcquireTrial={handleAcquireTrial}
          onRunSweep={handleRunSweep}
          onClearTrials={handleClearTrials}
          revealMystery={revealMystery}
          onToggleRevealMystery={() => setRevealMystery((r) => !r)}
        />
      </div>

      {/* Bottom Dynamic EK Insight Bar */}
      <footer className="shrink-0 px-4 py-2 bg-[var(--surface-elevated)]/95 border-t border-sky-500/25 flex items-center gap-3 text-xs">
        <span className="shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/35 text-[10px] font-mono font-bold text-sky-300">
          <Compass className="w-3 h-3" />
          EK 13.6.A
        </span>
        <p className="text-slate-200 truncate"><MathText text={dynamicInsight} /></p>
      </footer>

      {/* CED 13.6 Course Requirements Modal */}
      {showCedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
          onClick={() => setShowCedModal(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl bg-[var(--surface-elevated)] border border-sky-400/40 shadow-2xl p-5 space-y-3.5 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  AP Physics C: Electricity &amp; Magnetism · Unit 13 · CED p. 109
                </div>
                <h2 className="text-base font-bold text-white mt-0.5">
                  Topic 13.6: Circuits with Capacitors and Inductors (LC Circuits)
                </h2>
              </div>
              <button
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-[var(--surface-canvas)] border border-sky-500/25 p-3">
              <div className="text-[10px] font-bold uppercase text-sky-300 mb-1">
                Learning Objective 13.6.A
              </div>
              <p className="text-slate-200 leading-relaxed">
                Describe the physical and electrical properties of a circuit containing a combination of capacitors and a single inductor.
              </p>
            </div>

            <div className="space-y-2">
              <div className="rounded-xl bg-[var(--surface-canvas)] border border-emerald-500/25 p-3">
                <div className="font-bold text-emerald-300 text-[10.5px]">EK 13.6.A.1 · Conservation of Energy</div>
                <p className="text-slate-300 mt-0.5">
                  <MathText text="In circuits containing only a charged capacitor and an inductor (LC circuits), the maximum current in the inductor can be determined using conservation of energy: ½ C V_0² = Q_0²/(2C) = ½ L I_max²." />
                </p>
              </div>
              <div className="rounded-xl bg-[var(--surface-canvas)] border border-sky-500/25 p-3">
                <div className="font-bold text-sky-300 text-[10.5px]">EK 13.6.A.2 · Simple Harmonic Motion Model</div>
                <p className="text-slate-300 mt-0.5">
                  <MathText text="The time dependence of the charge stored in the capacitor is modeled as simple harmonic motion via the derived differential equation: d²q/dt² = −(1 / LC) q." />
                </p>
              </div>
              <div className="rounded-xl bg-[var(--surface-canvas)] border border-amber-500/25 p-3">
                <div className="font-bold text-amber-300 text-[10.5px]">EK 13.6.A.3 · Angular Frequency</div>
                <p className="text-slate-300 mt-0.5">
                  <MathText text="Derived directly from the SHM differential equation: ω = 1 / √(LC), with period T = 2π√(LC)." />
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[var(--surface-canvas)] border border-sky-500/20 p-3">
              <div className="text-[10px] font-bold uppercase text-sky-300 mb-1.5">
                Suggested Skills Mapped to Right Panel Tabs
              </div>
              <div className="grid grid-cols-5 gap-1.5 text-center text-[10px]">
                {[
                  ['1.B', 'Quantitative Graphs'],
                  ['2.B', 'Calculate w/ Units'],
                  ['2.C', 'Compare Scenarios'],
                  ['3.A', 'Exp. Procedures'],
                  ['3.B', 'Make Claims'],
                ].map(([code, desc]) => (
                  <div key={code} className="rounded-lg bg-[var(--surface-elevated)] border border-sky-500/25 p-1.5">
                    <div className="font-bold text-sky-300">{code}</div>
                    <div className="text-[9px] text-slate-400 mt-0.5 leading-tight">{desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
