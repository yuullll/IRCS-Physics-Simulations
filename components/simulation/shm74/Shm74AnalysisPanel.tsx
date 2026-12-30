'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  Calculator,
  ClipboardCheck,
  LineChart,
  TrendingUp,
} from 'lucide-react';
import {
  SKILL_2B_QUESTIONS,
  SKILL_2D_QUESTIONS,
  SKILL_3C_QUESTIONS,
  evaluateShm74AtTime,
  type Shm74ComputedState,
  type Shm74Params,
  type SolverTargetId,
} from '@/lib/physics/shm-7-4';

export interface Shm74AnalysisPanelProps {
  params: Shm74Params;
  result: Shm74ComputedState;
  simTimeRef: React.MutableRefObject<number>;
  onUpdateParam: <K extends keyof Shm74Params>(key: K, value: Shm74Params[K]) => void;
  onApplyPreset: (preset: Partial<Shm74Params>) => void;
}

type SkillTabId = '1C' | '2B' | '2D' | '3C';

export function Shm74AnalysisPanel({
  params,
  result,
  simTimeRef,
  onUpdateParam,
  onApplyPreset,
}: Shm74AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<SkillTabId>('1C');
  const [sampleTime, setSampleTime] = useState<number>(0);

  // Interactive practice indices & selections for Skills 2.B, 2.D, 3.C
  const [q2bIdx, setQ2bIdx] = useState<number>(0);
  const [q2bSel, setQ2bSel] = useState<number | null>(null);
  const [q2dIdx, setQ2dIdx] = useState<number>(0);
  const [q2dSel, setQ2dSel] = useState<number | null>(null);
  const [q3cIdx, setQ3cIdx] = useState<number>(0);
  const [q3cSel, setQ3cSel] = useState<number | null>(null);

  useEffect(() => {
    if (!params.isPlaying) return;
    const id = window.setInterval(() => {
      setSampleTime(simTimeRef.current);
    }, 85);
    return () => window.clearInterval(id);
  }, [params.isPlaying, simTimeRef]);

  const effectiveTime = params.isPlaying
    ? sampleTime
    : (params.phaseDeg / 360) * result.periodSec;
  const liveSnap = evaluateShm74AtTime(params, effectiveTime);

  // Build SVG paths for Energy vs Position x (Skill 1.C)
  const exW = 306;
  const exH = 122;
  const exCx = exW / 2;
  const exBaseY = exH - 18;
  const exTopY = 16;
  const minEPlot = Math.min(0, result.uMinJ);
  const maxEPlot = Math.max(0.5, result.eTotalJ * 1.12, result.perturbation.eBeforeJ * 1.05);
  const eSpan = Math.max(0.5, maxEPlot - minEPlot);

  const mapExX = (xNorm: number) => exCx + xNorm * (exW * 0.4);
  const mapExY = (eVal: number) => exBaseY - ((eVal - minEPlot) / eSpan) * (exBaseY - exTopY);

  const uVsXPath = result.energyVsX
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapExX(p.xNorm).toFixed(1)} ${mapExY(p.uJ).toFixed(1)}`)
    .join(' ');
  const kVsXPath = result.energyVsX
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapExX(p.xNorm).toFixed(1)} ${mapExY(p.kJ).toFixed(1)}`)
    .join(' ');
  const eCeilingY = mapExY(result.eTotalJ);
  const liveXNorm = Math.max(-1, Math.min(1, liveSnap.x / Math.max(1e-5, result.activeAmplitudeM)));

  // Build SVG paths for Energy vs Time t (Skill 1.C)
  const etW = 306;
  const etH = 98;
  const etBaseY = etH - 16;
  const etTopY = 12;
  const mapEtX = (tNorm: number) => 16 + tNorm * (etW - 28);
  const mapEtY = (eVal: number) => etBaseY - ((eVal - minEPlot) / eSpan) * (etBaseY - etTopY);

  const uVsTPath = result.energyVsT
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapEtX(p.tNorm).toFixed(1)} ${mapEtY(p.uJ).toFixed(1)}`)
    .join(' ');
  const kVsTPath = result.energyVsT
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapEtX(p.tNorm).toFixed(1)} ${mapEtY(p.kJ).toFixed(1)}`)
    .join(' ');
  const eVsTPath = result.energyVsT
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapEtX(p.tNorm).toFixed(1)} ${mapEtY(p.eTotalJ).toFixed(1)}`)
    .join(' ');

  const isDamped =
    params.mode === 'energy_perturbation' &&
    params.perturbationKind === 'damped_friction' &&
    params.perturbationApplied;
  const tSpan = isDamped ? result.periodSec * 3.0 : result.periodSec;
  const activeTNorm =
    tSpan > 1e-5 ? (((effectiveTime % tSpan) + tSpan) % tSpan) / tSpan : 0;

  const q2b = SKILL_2B_QUESTIONS[q2bIdx];
  const q2d = SKILL_2D_QUESTIONS[q2dIdx];
  const q3c = SKILL_3C_QUESTIONS[q3cIdx];

  return (
    <aside
      aria-label="Topic 7.4 AP Physics C Skills Analysis Panel"
      className="fixed right-4 top-[68px] bottom-14 w-[356px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
    >
      {/* Panel Header */}
      <div className="px-3.5 py-2.5 border-b border-emerald-500/20 bg-[var(--surface-elevated)] flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            AP Skills Analysis (7.4)
          </span>
        </div>
        <span className="text-[10px] font-mono text-emerald-300/80">1.C · 2.B · 2.D · 3.C</span>
      </div>

      {/* Exact 4 CED Suggested Skill Tabs */}
      <div className="grid grid-cols-4 gap-1 p-2 border-b border-emerald-500/20 bg-[var(--surface-elevated)]">
        {[
          { id: '1C' as const, label: '1.C Graph', icon: <LineChart className="w-3 h-3" /> },
          { id: '2B' as const, label: '2.B Calc', icon: <Calculator className="w-3 h-3" /> },
          { id: '2D' as const, label: '2.D Scale', icon: <TrendingUp className="w-3 h-3" /> },
          { id: '3C' as const, label: '3.C Proof', icon: <ClipboardCheck className="w-3 h-3" /> },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center gap-1 py-1.5 px-1 rounded-lg text-[10.5px] font-bold border transition-colors ${
                active
                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-50'
                  : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/70 hover:border-emerald-400/45'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar text-xs">
        {/* ================================================================ */}
        {/* SKILL 1.C: Qualitative & Quantitative Energy Graphs              */}
        {/* ================================================================ */}
        {activeTab === '1C' && (
          <>
            {/* Live Conservation Strip */}
            <div className="grid grid-cols-3 gap-1.5 font-mono text-[10.5px]">
              <div className="p-1.5 rounded-lg bg-[var(--surface-canvas)] border border-amber-400/30 text-center">
                <div className="text-[9.5px] text-amber-300 font-sans">Potential U</div>
                <div className="font-bold text-amber-200">{liveSnap.uJ.toFixed(2)} J</div>
              </div>
              <div className="p-1.5 rounded-lg bg-[var(--surface-canvas)] border border-sky-400/30 text-center">
                <div className="text-[9.5px] text-sky-300 font-sans">Kinetic K</div>
                <div className="font-bold text-sky-200">{liveSnap.kJ.toFixed(2)} J</div>
              </div>
              <div className="p-1.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-400/40 text-center">
                <div className="text-[9.5px] text-emerald-300 font-sans">E = U + K</div>
                <div className="font-bold text-emerald-200">{liveSnap.eTotalJ.toFixed(2)} J</div>
              </div>
            </div>

            {/* Graph 1: Energy vs. Position x */}
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-1">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="font-bold text-emerald-300">Energy vs. Position E(x)</span>
                <span className="font-mono text-[9.5px] text-slate-400">U = K at ±A/√2</span>
              </div>
              <svg viewBox={`0 0 ${exW} ${exH}`} className="w-full h-[122px] overflow-visible">
                {/* Axes */}
                <line x1="16" y1={exBaseY} x2={exW - 14} y2={exBaseY} stroke="#334155" strokeWidth="1" />
                <line x1={exCx} y1="10" x2={exCx} y2={exBaseY} stroke="#334155" strokeWidth="1" />
                {/* ±A/sqrt(2) vertical crossing guides */}
                {[-1 / Math.SQRT2, 1 / Math.SQRT2].map((xn) => (
                  <line
                    key={xn}
                    x1={mapExX(xn)}
                    y1={exTopY}
                    x2={mapExX(xn)}
                    y2={exBaseY}
                    stroke="#334155"
                    strokeDasharray="2.5 2.5"
                    strokeWidth="0.9"
                  />
                ))}
                {/* Constant E_total horizontal line */}
                <line
                  x1={mapExX(-1)}
                  y1={eCeilingY}
                  x2={mapExX(1)}
                  y2={eCeilingY}
                  stroke="#34d399"
                  strokeWidth="1.7"
                  strokeDasharray="4 2.5"
                />
                {/* U(x) upward parabola (amber) */}
                <path d={uVsXPath} fill="none" stroke="#f59e0b" strokeWidth="2.1" />
                {/* K(x) downward arch (sky) */}
                <path d={kVsXPath} fill="none" stroke="#38bdf8" strokeWidth="2.1" />

                {/* Live moving markers */}
                <circle cx={mapExX(liveXNorm)} cy={mapExY(liveSnap.uJ)} r="4" fill="#fbbf24" stroke="#fff" strokeWidth="1.2" />
                <circle cx={mapExX(liveXNorm)} cy={mapExY(liveSnap.kJ)} r="4" fill="#38bdf8" stroke="#fff" strokeWidth="1.2" />

                {/* Labels */}
                <text x={mapExX(-1)} y={exH - 4} textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">−A</text>
                <text x={exCx} y={exH - 4} textAnchor="middle" fill="#34d399" fontSize="9" fontFamily="monospace">0</text>
                <text x={mapExX(1)} y={exH - 4} textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">+A</text>
                <text x={mapExX(1) + 4} y={eCeilingY + 3} fill="#34d399" fontSize="9" fontFamily="monospace">E</text>
              </svg>
            </div>

            {/* Graph 2: Energy vs. Time t (frequency = 2f!) */}
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-1">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="font-bold text-sky-300">Energy vs. Time E(t)</span>
                <span className="font-mono text-[9.5px] text-amber-300">
                  T_E = T/2 = {result.energyPeriodSec.toFixed(2)} s (2f!)
                </span>
              </div>
              <svg viewBox={`0 0 ${etW} ${etH}`} className="w-full h-[96px] overflow-visible">
                <line x1="16" y1={etBaseY} x2={etW - 12} y2={etBaseY} stroke="#334155" strokeWidth="1" />
                <line x1="16" y1="8" x2="16" y2={etBaseY} stroke="#334155" strokeWidth="1" />
                <path d={eVsTPath} fill="none" stroke="#34d399" strokeWidth="1.6" strokeDasharray="4 2.5" />
                <path d={uVsTPath} fill="none" stroke="#f59e0b" strokeWidth="1.9" />
                <path d={kVsTPath} fill="none" stroke="#38bdf8" strokeWidth="1.9" />
                <line
                  x1={mapEtX(activeTNorm)}
                  y1={etTopY}
                  x2={mapEtX(activeTNorm)}
                  y2={etBaseY}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                  opacity="0.45"
                />
                <circle cx={mapEtX(activeTNorm)} cy={mapEtY(liveSnap.uJ)} r="3.6" fill="#fbbf24" />
                <circle cx={mapEtX(activeTNorm)} cy={mapEtY(liveSnap.kJ)} r="3.6" fill="#38bdf8" />
                <text x={mapEtX(0.5)} y={etH - 3} textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                  {isDamped ? '3T (Damped Decay)' : 'T/2 (1 Energy Cycle)'}
                </text>
                <text x={mapEtX(1)} y={etH - 3} textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                  {isDamped ? '' : 'T'}
                </text>
              </svg>
              <div className="text-[10px] text-emerald-200/80 leading-snug">
                Notice: <span className="text-amber-300 font-bold">U(t)</span> and{' '}
                <span className="text-sky-300 font-bold">K(t)</span> complete <strong>two</strong> full cycles in one position period <em>T</em> while always summing to the flat emerald line{' '}
                <span className="text-emerald-300 font-bold">E_total</span>!
              </div>
            </div>
          </>
        )}

        {/* ================================================================ */}
        {/* SKILL 2.B: Calculate Unknown Quantities with Units               */}
        {/* ================================================================ */}
        {activeTab === '2B' && (
          <>
            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-2">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-300">
                Step-by-Step Energy Solver (Live Lab Values)
              </div>
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    { id: 'total_and_vmax', label: 'E_tot & v_max' },
                    { id: 'speed_at_x', label: 'Speed |v(x)|' },
                    { id: 'position_for_fraction', label: '|x| for U/E %' },
                    { id: 'amplitude_from_energy', label: 'Amp A from E' },
                  ] as Array<{ id: SolverTargetId; label: string }>
                ).map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => onUpdateParam('solverTarget', btn.id)}
                    className={`py-1 px-2 rounded-md border text-[10.5px] font-bold ${
                      params.solverTarget === btn.id
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-50'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              {params.solverTarget === 'speed_at_x' && (
                <div className="space-y-0.5 pt-1">
                  <div className="flex justify-between text-[10.5px]">
                    <span>Query Position x / A</span>
                    <span className="font-mono text-amber-300 font-bold">
                      {(params.queryPositionFrac * 100).toFixed(0)}% A ({(params.queryPositionFrac * result.activeAmplitudeM).toFixed(2)} m)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-1}
                    max={1}
                    step={0.05}
                    value={params.queryPositionFrac}
                    onChange={(e) => onUpdateParam('queryPositionFrac', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </div>
              )}

              {params.solverTarget === 'position_for_fraction' && (
                <div className="space-y-0.5 pt-1">
                  <div className="flex justify-between text-[10.5px]">
                    <span>Target Potential Share U / E</span>
                    <span className="font-mono text-sky-300 font-bold">{(params.queryUFraction * 100).toFixed(0)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={0.9}
                    step={0.05}
                    value={params.queryUFraction}
                    onChange={(e) => onUpdateParam('queryUFraction', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </div>
              )}

              <div className="space-y-1.5 pt-1">
                {result.solverPathway.steps.map((st) => (
                  <div key={st.title} className="p-2 rounded bg-[var(--surface-elevated)] border border-emerald-500/15 space-y-0.5">
                    <div className="text-[10px] font-bold text-emerald-300">{st.title}</div>
                    <div className="font-mono text-[10px] text-slate-300">{st.formula}</div>
                    <div className="font-mono text-[10px] text-amber-200/90">= {st.substitution}</div>
                    <div className="font-mono text-[10.5px] font-bold text-sky-300">⇒ {st.result}</div>
                  </div>
                ))}
              </div>

              <div className="px-2.5 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/45 font-mono text-[11px] font-bold text-emerald-100 text-center">
                {result.solverPathway.finalValueWithUnits}
              </div>
            </div>

            {/* Skill 2.B Quick Calculation Practice */}
            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-amber-300">
                  Skill 2.B Practice ({q2bIdx + 1}/{SKILL_2B_QUESTIONS.length})
                </span>
                <div className="flex gap-1">
                  {SKILL_2B_QUESTIONS.map((q, idx) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setQ2bIdx(idx);
                        setQ2bSel(null);
                      }}
                      className={`w-5 h-5 rounded text-[10px] font-mono font-bold border ${
                        idx === q2bIdx
                          ? 'bg-emerald-500/30 border-emerald-400 text-emerald-100'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[11px] text-emerald-50 leading-relaxed">{q2b.prompt}</p>
              {q2b.applyPreset && (
                <button
                  type="button"
                  onClick={() => onApplyPreset(q2b.applyPreset!)}
                  className="w-full py-1 px-2 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10.5px] font-bold text-emerald-200 hover:bg-emerald-500/25"
                >
                  Load Setup in 3D Viewport
                </button>
              )}
              <div className="grid grid-cols-2 gap-1.5">
                {q2b.choices.map((c, idx) => {
                  const style =
                    q2bSel === null
                      ? 'bg-[var(--surface-elevated)] border-emerald-500/20 hover:border-emerald-400/50 text-slate-200'
                      : idx === q2b.correctIndex
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : q2bSel === idx
                          ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/10 text-slate-500';
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setQ2bSel(idx)}
                      className={`p-1.5 rounded-lg border text-[10.5px] font-mono font-bold ${style}`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
              {q2bSel !== null && (
                <div className="p-2 rounded-lg bg-[var(--surface-elevated)] border border-emerald-400/35 text-[10.5px] leading-relaxed">
                  <div className="font-mono text-[10px] font-bold text-emerald-300 mb-0.5">
                    {q2bSel === q2b.correctIndex ? 'Correct!' : 'Check Pathway:'} ({q2b.cedRef})
                  </div>
                  <p className="text-emerald-100/90">{q2b.explanation}</p>
                </div>
              )}
            </div>
          </>
        )}

        {/* ================================================================ */}
        {/* SKILL 2.D: Predict Factors of Change (Functional Dependence)     */}
        {/* ================================================================ */}
        {activeTab === '2D' && (
          <>
            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-2">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-300">
                Functional Dependence Predictor (E = ½ k A²)
              </div>

              <div className="space-y-1.5">
                <div>
                  <div className="flex justify-between text-[10.5px]">
                    <span>Amplitude Factor (A₂ / A₁)</span>
                    <span className="font-mono text-amber-300 font-bold">{params.scaleA.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={params.scaleA}
                    onChange={(e) => onUpdateParam('scaleA', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10.5px]">
                    <span>Stiffness Factor (k₂ / k₁)</span>
                    <span className="font-mono text-emerald-300 font-bold">{params.scaleK.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={params.scaleK}
                    onChange={(e) => onUpdateParam('scaleK', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10.5px]">
                    <span>Mass Factor (m₂ / m₁)</span>
                    <span className="font-mono text-sky-300 font-bold">{params.scaleM.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={params.scaleM}
                    onChange={(e) => onUpdateParam('scaleM', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/20">
                  <div className="text-slate-400">E_total ∝ k·A²·m⁰</div>
                  <div className="text-emerald-300 font-bold text-xs">{result.scaling.ratioE.toFixed(2)}×</div>
                </div>
                <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-amber-500/20">
                  <div className="text-slate-400">U_max & K_max</div>
                  <div className="text-amber-300 font-bold text-xs">{result.scaling.ratioUMax.toFixed(2)}×</div>
                </div>
                <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-sky-500/20">
                  <div className="text-slate-400">v_max ∝ A√(k/m)</div>
                  <div className="text-sky-300 font-bold text-xs">{result.scaling.ratioVMax.toFixed(2)}×</div>
                </div>
                <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/20">
                  <div className="text-slate-400">Period T ∝ √(m/k)</div>
                  <div className="text-emerald-200 font-bold text-xs">{result.scaling.ratioPeriod.toFixed(2)}×</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onUpdateParam('mode', 'amplitude_scaling')}
                className="w-full py-1 px-2 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10.5px] font-bold text-emerald-200 hover:bg-emerald-500/25"
              >
                Compare Dual Oscillators Side-by-Side in 3D
              </button>
            </div>

            {/* Skill 2.D Prediction Practice */}
            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
                  Skill 2.D Predictions ({q2dIdx + 1}/{SKILL_2D_QUESTIONS.length})
                </span>
                <div className="flex gap-1">
                  {SKILL_2D_QUESTIONS.map((q, idx) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setQ2dIdx(idx);
                        setQ2dSel(null);
                      }}
                      className={`w-5 h-5 rounded text-[10px] font-mono font-bold border ${
                        idx === q2dIdx
                          ? 'bg-sky-500/30 border-sky-400 text-sky-100'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[11px] text-emerald-50 leading-relaxed">{q2d.prompt}</p>
              <div className="space-y-1.5">
                {q2d.choices.map((c, idx) => {
                  const style =
                    q2dSel === null
                      ? 'bg-[var(--surface-elevated)] border-emerald-500/20 hover:border-sky-400/50 text-slate-200'
                      : idx === q2d.correctIndex
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : q2dSel === idx
                          ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/10 text-slate-500';
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setQ2dSel(idx)}
                      className={`w-full text-left p-2 rounded-lg border text-[10.5px] leading-snug ${style}`}
                    >
                      <span className="font-mono font-bold mr-1.5">{String.fromCharCode(65 + idx)}.</span>
                      {c}
                    </button>
                  );
                })}
              </div>
              {q2dSel !== null && (
                <div className="p-2 rounded-lg bg-[var(--surface-elevated)] border border-emerald-400/35 text-[10.5px] leading-relaxed">
                  <div className="font-mono text-[10px] font-bold text-emerald-300 mb-0.5">
                    {q2dSel === q2d.correctIndex ? 'Exact Scaling!' : 'Review Functional Law:'} ({q2d.cedRef})
                  </div>
                  <p className="text-emerald-100/90">{q2d.explanation}</p>
                </div>
              )}
            </div>
          </>
        )}

        {/* ================================================================ */}
        {/* SKILL 3.C: Justify Claims with Conservation Evidence             */}
        {/* ================================================================ */}
        {activeTab === '3C' && (
          <>
            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-300">
                  6-Station Energy Audit (U + K ≡ E_total)
                </span>
                <span className="font-mono text-[10px] text-emerald-300">
                  E = {result.eTotalJ.toFixed(2)} J
                </span>
              </div>

              <table className="w-full text-[9.8px] font-mono border-collapse">
                <thead>
                  <tr className="text-slate-400 border-b border-emerald-500/20">
                    <th className="py-1 text-left font-sans">Station</th>
                    <th className="py-1 text-right text-amber-300">U (J)</th>
                    <th className="py-1 text-right text-sky-300">K (J)</th>
                    <th className="py-1 text-right text-emerald-300">U+K</th>
                    <th className="py-1 text-right">U%/K%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-500/10">
                  {result.auditStations.map((st) => (
                    <tr key={st.label}>
                      <td className="py-1 text-slate-200">{st.label}</td>
                      <td className="py-1 text-right text-amber-200">{st.uJ.toFixed(2)}</td>
                      <td className="py-1 text-right text-sky-200">{st.kJ.toFixed(2)}</td>
                      <td className="py-1 text-right text-emerald-300 font-bold">{st.eSumJ.toFixed(2)}</td>
                      <td className="py-1 text-right text-slate-300">
                        {st.uPct.toFixed(0)}/{st.kPct.toFixed(0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="p-2 rounded bg-[var(--surface-elevated)] border border-emerald-500/20 text-[10.5px] leading-relaxed text-emerald-100/90">
                <span className="font-bold text-emerald-300">Evidence Note: </span>
                Notice that at <span className="font-mono text-amber-200">±½A</span>, energy is split{' '}
                <span className="font-mono font-bold text-amber-300">25% U / 75% K</span> (NOT 50/50!), whereas equal split occurs at{' '}
                <span className="font-mono font-bold text-sky-300">±A/√2 ≈ ±0.707 A</span>!
              </div>
            </div>

            {/* Skill 3.C Evidence Justification Practice */}
            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
                  Skill 3.C Evidence Check ({q3cIdx + 1}/{SKILL_3C_QUESTIONS.length})
                </span>
                <div className="flex gap-1">
                  {SKILL_3C_QUESTIONS.map((q, idx) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setQ3cIdx(idx);
                        setQ3cSel(null);
                      }}
                      className={`w-5 h-5 rounded text-[10px] font-mono font-bold border ${
                        idx === q3cIdx
                          ? 'bg-sky-500/30 border-sky-400 text-sky-100'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              {q3c.claim && (
                <div className="p-2 rounded bg-[var(--surface-elevated)] border border-sky-400/25 text-[10.5px]">
                  <span className="font-bold text-sky-300">Claim: </span>
                  <span className="text-emerald-50">{q3c.claim}</span>
                </div>
              )}
              <p className="text-[11px] text-slate-200 leading-relaxed">{q3c.prompt}</p>

              {q3c.applyPreset && (
                <button
                  type="button"
                  onClick={() => onApplyPreset(q3c.applyPreset!)}
                  className="w-full py-1 px-2 rounded-md bg-sky-500/15 border border-sky-400/35 text-[10.5px] font-bold text-sky-200 hover:bg-sky-500/25"
                >
                  Inspect Evidence Live in 3D
                </button>
              )}

              <div className="space-y-1.5">
                {q3c.choices.map((c, idx) => {
                  const style =
                    q3cSel === null
                      ? 'bg-[var(--surface-elevated)] border-emerald-500/20 hover:border-sky-400/50 text-slate-200'
                      : idx === q3c.correctIndex
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : q3cSel === idx
                          ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/10 text-slate-500';
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setQ3cSel(idx)}
                      className={`w-full text-left p-2 rounded-lg border text-[10.5px] leading-snug ${style}`}
                    >
                      <span className="font-mono font-bold mr-1.5">{String.fromCharCode(65 + idx)}.</span>
                      {c}
                    </button>
                  );
                })}
              </div>

              {q3cSel !== null && (
                <div className="p-2 rounded-lg bg-[var(--surface-elevated)] border border-emerald-400/35 text-[10.5px] leading-relaxed">
                  <div className="font-mono text-[10px] font-bold text-emerald-300 mb-0.5">
                    {q3cSel === q3c.correctIndex ? 'Rigorous Proof!' : 'Review Evidence:'} ({q3c.cedRef})
                  </div>
                  <p className="text-emerald-100/90">{q3c.explanation}</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
