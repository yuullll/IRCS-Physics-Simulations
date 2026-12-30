'use client';

import React, { useState } from 'react';
import {
  Activity,
  Calculator,
  Compass,
  FlaskConical,
  LineChart,
  Scale,
} from 'lucide-react';
import {
  SKILL_75_QUESTIONS,
  SYMBOLIC_DERIVATIONS,
  type DerivationTopicId,
  type Shm75ComputedState,
  type Shm75Params,
} from '@/lib/physics/shm-7-5';

export interface Shm75AnalysisPanelProps {
  params: Shm75Params;
  result: Shm75ComputedState;
  onUpdateParam: <K extends keyof Shm75Params>(key: K, value: Shm75Params[K]) => void;
  onApplyPreset: (preset: Partial<Shm75Params>) => void;
}

type SkillTabId = '1B' | '2A' | '2B' | '3A' | '3B';

export function Shm75AnalysisPanel({
  params,
  result,
  onUpdateParam,
  onApplyPreset,
}: Shm75AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<SkillTabId>('1B');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});

  const pickAnswer = (qId: string, idx: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [qId]: idx }));
  };

  const renderQuestionBlock = (skillFilter: '2.A' | '2.B' | '3.A' | '3.B') => {
    const qs = SKILL_75_QUESTIONS.filter((q) => q.skill === skillFilter);
    return (
      <div className="space-y-2">
        {qs.map((q, qIdx) => {
          const sel = selectedAnswers[q.id];
          return (
            <div key={q.id} className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-bold uppercase tracking-wider text-amber-300">
                  Skill {q.skill} Check #{qIdx + 1}
                </span>
                <span className="font-mono text-emerald-300/80">{q.cedRef}</span>
              </div>
              <p className="text-[11px] text-emerald-50 leading-relaxed">{q.prompt}</p>
              {q.applyPreset && (
                <button
                  type="button"
                  onClick={() => onApplyPreset(q.applyPreset!)}
                  className="w-full py-1 px-2 rounded bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-bold text-emerald-200 hover:bg-emerald-500/25"
                >
                  Inspect Setup Live in 3D
                </button>
              )}
              <div className="space-y-1">
                {q.choices.map((c, idx) => {
                  const style =
                    sel === undefined
                      ? 'bg-[var(--surface-elevated)] border-emerald-500/20 hover:border-emerald-400/50 text-slate-200'
                      : idx === q.correctIndex
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : sel === idx
                          ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/10 text-slate-500';
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => pickAnswer(q.id, idx)}
                      className={`w-full text-left px-2 py-1.5 rounded-md border text-[10.5px] leading-snug ${style}`}
                    >
                      <span className="font-mono font-bold mr-1.5">{String.fromCharCode(65 + idx)}.</span>
                      {c}
                    </button>
                  );
                })}
              </div>
              {sel !== undefined && (
                <div className="p-2 rounded bg-[var(--surface-elevated)] border border-emerald-400/35 text-[10.5px] leading-relaxed">
                  <span className="font-mono font-bold text-emerald-300">
                    {sel === q.correctIndex ? 'Correct! ' : 'Review: '}
                  </span>
                  <span className="text-emerald-100/90">{q.explanation}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // --- SVG Chart 1: Period T(d) vs Pivot Distance d (Mode 1) ---
  const tdW = 308;
  const tdH = 114;
  const tdPts = result.periodVsPivot;
  const dMinPlot = tdPts[0]?.dM ?? 0.1;
  const dMaxPlot = tdPts[tdPts.length - 1]?.dM ?? 1.0;
  const tMinPlot = Math.min(...tdPts.map((p) => p.periodSec)) * 0.9;
  const tMaxPlot = Math.min(Math.max(...tdPts.map((p) => p.periodSec)), tMinPlot * 2.4);
  const mapTdX = (d: number) => 34 + ((d - dMinPlot) / Math.max(1e-5, dMaxPlot - dMinPlot)) * (tdW - 48);
  const mapTdY = (t: number) => tdH - 20 - ((Math.min(t, tMaxPlot) - tMinPlot) / Math.max(1e-5, tMaxPlot - tMinPlot)) * (tdH - 34);
  const tdPath = tdPts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapTdX(p.dM).toFixed(1)} ${mapTdY(p.periodSec).toFixed(1)}`)
    .join(' ');

  // --- SVG Chart 2: Restoring Torque τ(θ) vs θ ---
  const tqW = 308;
  const tqH = 110;
  const tqCx = tqW / 2;
  const tqCy = tqH / 2;
  const tqPts = result.torqueCurve;
  const maxRad = Math.max(0.2, ...tqPts.map((p) => Math.abs(p.thetaRad)));
  const maxTau = Math.max(0.5, ...tqPts.map((p) => Math.max(Math.abs(p.tauExactNM), Math.abs(p.tauLinearNM))));
  const mapTqX = (rad: number) => tqCx + (rad / maxRad) * (tqW * 0.4);
  const mapTqY = (tau: number) => tqCy - (tau / maxTau) * (tqH * 0.39);
  const tqExactPath = tqPts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapTqX(p.thetaRad).toFixed(1)} ${mapTqY(p.tauExactNM).toFixed(1)}`)
    .join(' ');
  const tqLinPath = tqPts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapTqX(p.thetaRad).toFixed(1)} ${mapTqY(p.tauLinearNM).toFixed(1)}`)
    .join(' ');

  // --- SVG Chart 3: Mode 4 Linearized Experimental Plot ---
  const exp = result.experiment;
  const exW = 308;
  const exH = 128;
  const expMaxX = Math.max(0.1, ...exp.trials.map((t) => t.plotX)) * 1.12;
  const expMaxY = Math.max(0.1, ...exp.trials.map((t) => t.plotY)) * 1.15;
  const mapExpX = (xv: number) => 36 + (xv / expMaxX) * (exW - 50);
  const mapExpY = (yv: number) => exH - 22 - (yv / expMaxY) * (exH - 34);
  const fitX0 = 0;
  const fitY0 = Math.max(0, exp.intercept);
  const fitX1 = expMaxX * 0.96;
  const fitY1 = exp.slope * fitX1 + exp.intercept;

  const activeDeriv = SYMBOLIC_DERIVATIONS[params.derivationTopic];

  return (
    <aside
      aria-label="Topic 7.5 AP Physics C Skills Analysis Panel"
      className="fixed right-4 top-[68px] bottom-14 w-[360px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-emerald-500/20 bg-[var(--surface-elevated)] flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            AP Skills Analysis (7.5)
          </span>
        </div>
        <span className="text-[9.5px] font-mono text-emerald-300/80">1.B·2.A·2.B·3.A·3.B</span>
      </div>

      {/* Exact 5 CED Suggested Skill Tabs */}
      <div className="grid grid-cols-5 gap-1 p-1.5 border-b border-emerald-500/20 bg-[var(--surface-elevated)]">
        {[
          { id: '1B' as const, label: '1.B', icon: <LineChart className="w-3 h-3" /> },
          { id: '2A' as const, label: '2.A', icon: <Compass className="w-3 h-3" /> },
          { id: '2B' as const, label: '2.B', icon: <Calculator className="w-3 h-3" /> },
          { id: '3A' as const, label: '3.A', icon: <FlaskConical className="w-3 h-3" /> },
          { id: '3B' as const, label: '3.B', icon: <Scale className="w-3 h-3" /> },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[10.5px] font-bold border transition-colors ${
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
        {/* SKILL 1.B: Quantitative Graphs with Scales, Units & Data         */}
        {/* ================================================================ */}
        {activeTab === '1B' && (
          <>
            {params.mode === 'experimental_lab' ? (
              <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-1.5">
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="font-bold text-emerald-300">Linearized Data Plot (Skill 1.B)</span>
                  <span className="font-mono text-[9.5px] text-amber-300">R² = {exp.rSquared.toFixed(4)}</span>
                </div>
                <svg viewBox={`0 0 ${exW} ${exH}`} className="w-full h-[128px] overflow-visible">
                  <line x1="36" y1={exH - 22} x2={exW - 10} y2={exH - 22} stroke="#475569" strokeWidth="1" />
                  <line x1="36" y1="10" x2="36" y2={exH - 22} stroke="#475569" strokeWidth="1" />
                  {/* Best-fit regression line */}
                  <line
                    x1={mapExpX(fitX0)}
                    y1={mapExpY(fitY0)}
                    x2={mapExpX(fitX1)}
                    y2={mapExpY(fitY1)}
                    stroke="#34d399"
                    strokeWidth="1.8"
                  />
                  {/* Trial data points */}
                  {exp.trials.map((tr) => (
                    <circle
                      key={tr.trial}
                      cx={mapExpX(tr.plotX)}
                      cy={mapExpY(tr.plotY)}
                      r="4"
                      fill="#fbbf24"
                      stroke="#04100d"
                      strokeWidth="1.2"
                    />
                  ))}
                  {/* Scaled numeric ticks */}
                  <text x="32" y="16" textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">{expMaxY.toFixed(1)}</text>
                  <text x="32" y={exH - 20} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">0</text>
                  <text x={exW - 12} y={exH - 10} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">{expMaxX.toFixed(2)}</text>
                  <text x={exW / 2 + 12} y={exH - 2} textAnchor="middle" fill="#a7f3d0" fontSize="8.5" fontFamily="sans-serif">{exp.xAxisLabel}</text>
                  <text x="12" y={exH / 2 - 8} fill="#7dd3fc" fontSize="8" fontFamily="sans-serif" transform={`rotate(-90 12 ${exH / 2 - 8})`}>{exp.yAxisLabel.split(' ')[0]}</text>
                </svg>
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                  <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/20">
                    <div className="text-slate-400">Slope ({exp.slopeUnits})</div>
                    <div className="text-emerald-300 font-bold">{exp.slope.toFixed(3)}</div>
                  </div>
                  <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-amber-500/20">
                    <div className="text-slate-400">{exp.extractedName} ({exp.extractedUnits})</div>
                    <div className="text-amber-300 font-bold">{exp.extractedValue.toFixed(3)}</div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Graph A: Period T(d) vs Pivot Distance d (Mode 1 & Mode 2) */}
                {params.mode !== 'torsion_pendulum' && (
                  <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-1">
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="font-bold text-emerald-300">Period T(d) vs. Pivot Distance d</span>
                      <span className="font-mono text-[9.5px] text-amber-300">
                        T_min @ d = {result.physical.dMinPeriodM.toFixed(2)} m
                      </span>
                    </div>
                    <svg viewBox={`0 0 ${tdW} ${tdH}`} className="w-full h-[112px] overflow-visible">
                      <line x1="34" y1={tdH - 20} x2={tdW - 12} y2={tdH - 20} stroke="#475569" strokeWidth="1" />
                      <line x1="34" y1="10" x2="34" y2={tdH - 20} stroke="#475569" strokeWidth="1" />
                      <path d={tdPath} fill="none" stroke="#34d399" strokeWidth="2.1" />
                      {/* Minimum period star marker */}
                      {result.physical.dMinPeriodM <= dMaxPlot && (
                        <circle
                          cx={mapTdX(result.physical.dMinPeriodM)}
                          cy={mapTdY(result.physical.tMinPeriodSec)}
                          r="4"
                          fill="#38bdf8"
                          stroke="#fff"
                          strokeWidth="1.2"
                        />
                      )}
                      {/* Active pivot marker */}
                      <circle
                        cx={mapTdX(result.physical.pivotDistDM)}
                        cy={mapTdY(result.physical.periodShmSec)}
                        r="4.5"
                        fill="#fbbf24"
                        stroke="#fff"
                        strokeWidth="1.4"
                      />
                      <text x="30" y="16" textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">{tMaxPlot.toFixed(1)}s</text>
                      <text x="30" y={tdH - 20} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">{tMinPlot.toFixed(1)}s</text>
                      <text x="36" y={tdH - 8} fill="#94a3b8" fontSize="8" fontFamily="monospace">{dMinPlot.toFixed(2)}m</text>
                      <text x={tdW - 12} y={tdH - 8} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">{dMaxPlot.toFixed(2)}m</text>
                      <text x={tdW / 2 + 12} y={tdH - 1} textAnchor="middle" fill="#a7f3d0" fontSize="8.5">Pivot distance d (m)</text>
                    </svg>
                  </div>
                )}

                {/* Graph B: Restoring Torque τ(θ) vs θ */}
                <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-1">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-bold text-sky-300">
                      {params.mode === 'torsion_pendulum' ? 'Torsion Torque τ = −kΔθ' : 'Torque τ(θ) vs. Linear −mgdθ'}
                    </span>
                    <span className="font-mono text-[9.5px] text-slate-400">N·m vs. rad</span>
                  </div>
                  <svg viewBox={`0 0 ${tqW} ${tqH}`} className="w-full h-[108px] overflow-visible">
                    <line x1="16" y1={tqCy} x2={tqW - 16} y2={tqCy} stroke="#475569" strokeWidth="1" />
                    <line x1={tqCx} y1="10" x2={tqCx} y2={tqH - 10} stroke="#475569" strokeWidth="1" />
                    <path d={tqLinPath} fill="none" stroke="#34d399" strokeWidth="1.5" strokeDasharray="4 2.5" />
                    <path
                      d={tqExactPath}
                      fill="none"
                      stroke={params.mode === 'torsion_pendulum' ? '#34d399' : '#fbbf24'}
                      strokeWidth="2.1"
                    />
                    <text x={tqW - 14} y={tqCy - 4} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">+{maxRad.toFixed(2)} rad</text>
                    <text x={tqCx + 4} y="15" fill="#94a3b8" fontSize="8" fontFamily="monospace">+{maxTau.toFixed(1)} N·m</text>
                  </svg>
                  <div className="text-[10px] text-emerald-200/80 leading-snug">
                    {params.mode === 'torsion_pendulum'
                      ? 'Wire torque τ = −kΔθ is strictly linear even at large angles — exact rotational SHM with zero small-angle error!'
                      : `At θ₀ = ${params.releaseAngleDeg}°, exact −mgd sinθ deviates ${result.physical.smallAngleTorqueErrPct.toFixed(2)}% from linear −mgdθ (dashed).`}
                  </div>
                </div>
              </>
            )}

            {/* Quick Mode Telemetry Table */}
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 grid grid-cols-2 gap-1.5 font-mono text-[10px]">
              <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
                <div className="text-slate-400 font-sans">SHM Period T</div>
                <div className="text-emerald-300 font-bold">
                  {(params.mode === 'torsion_pendulum' ? result.torsion.periodSec : result.physical.periodShmSec).toFixed(3)} s
                </div>
              </div>
              <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-amber-500/15">
                <div className="text-slate-400 font-sans">
                  {params.mode === 'torsion_pendulum' ? 'Total Inertia I' : 'Exact RK4 Period'}
                </div>
                <div className="text-amber-300 font-bold">
                  {params.mode === 'torsion_pendulum'
                    ? `${result.torsion.iTotalKgM2.toFixed(3)} kg·m²`
                    : `${result.physical.periodExactSec.toFixed(3)} s`}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ================================================================ */}
        {/* SKILL 2.A: Symbolic Derivation Pathways                          */}
        {/* ================================================================ */}
        {activeTab === '2A' && (
          <>
            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-2">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-300">
                CED Symbolic Derivations (Skill 2.A)
              </div>
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    { id: 'physical_ode', label: 'Physical ODE' },
                    { id: 'simple_special_case', label: 'Simple Limit' },
                    { id: 'parallel_axis_min', label: 'Rod & d_min' },
                    { id: 'torsion_shm', label: 'Torsion SHM' },
                  ] as Array<{ id: DerivationTopicId; label: string }>
                ).map((dBtn) => (
                  <button
                    key={dBtn.id}
                    type="button"
                    onClick={() => onUpdateParam('derivationTopic', dBtn.id)}
                    className={`py-1 px-2 rounded-md border text-[10px] font-bold ${
                      params.derivationTopic === dBtn.id
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-50'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                    }`}
                  >
                    {dBtn.label}
                  </button>
                ))}
              </div>

              <div className="text-[10px] font-mono text-sky-300 flex justify-between">
                <span>{activeDeriv.title}</span>
                <span>{activeDeriv.cedRef}</span>
              </div>

              <div className="space-y-1.5">
                {activeDeriv.steps.map((st) => (
                  <div key={st.label} className="p-2 rounded bg-[var(--surface-elevated)] border border-emerald-500/15 space-y-0.5">
                    <div className="text-[10px] font-bold text-emerald-300">{st.label}</div>
                    <div className="font-mono text-[10.5px] text-amber-200">{st.math}</div>
                    <div className="text-[10px] text-slate-400">{st.note}</div>
                  </div>
                ))}
              </div>

              <div className="p-1.5 rounded bg-emerald-500/20 border border-emerald-400/45 font-mono text-[11px] font-bold text-emerald-100 text-center">
                {activeDeriv.finalResult}
              </div>
            </div>

            {renderQuestionBlock('2.A')}
          </>
        )}

        {/* ================================================================ */}
        {/* SKILL 2.B: Numerical Pathway with SI Units                       */}
        {/* ================================================================ */}
        {activeTab === '2B' && (
          <>
            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-1.5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-300">
                Live Quantitative Calculation (SI Units)
              </div>

              {params.mode === 'torsion_pendulum' ? (
                <div className="space-y-1.5 font-mono text-[10.2px]">
                  <div className="p-2 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
                    <div className="text-slate-400 font-sans">1. Total Rotational Inertia I = I_rotor + 2 m_add r²</div>
                    <div className="text-amber-200">
                      {result.torsion.iBaseKgM2.toFixed(3)} + {result.torsion.iAddedKgM2.toFixed(3)} ={' '}
                      <span className="text-emerald-300 font-bold">{result.torsion.iTotalKgM2.toFixed(3)} kg·m²</span>
                    </div>
                  </div>
                  <div className="p-2 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
                    <div className="text-slate-400 font-sans">2. Angular Frequency ω = √(k / I)</div>
                    <div className="text-sky-300 font-bold">
                      √({result.torsion.torsionK.toFixed(2)} / {result.torsion.iTotalKgM2.toFixed(3)}) = {result.torsion.omegaRadS.toFixed(2)} rad/s
                    </div>
                  </div>
                  <div className="p-2 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
                    <div className="text-slate-400 font-sans">3. Period T_tors = 2π √(I / k)</div>
                    <div className="text-emerald-300 font-bold">T = {result.torsion.periodSec.toFixed(3)} s</div>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5 font-mono text-[10.2px]">
                  <div className="p-2 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
                    <div className="text-slate-400 font-sans">1. Parallel-Axis Inertia I = I_cm + m d²</div>
                    <div className="text-amber-200">
                      {result.physical.iCmKgM2.toFixed(3)} + ({result.physical.massKg.toFixed(1)})({result.physical.pivotDistDM.toFixed(2)})² ={' '}
                      <span className="text-emerald-300 font-bold">{result.physical.iPivotKgM2.toFixed(3)} kg·m²</span>
                    </div>
                  </div>
                  <div className="p-2 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
                    <div className="text-slate-400 font-sans">2. Equivalent Simple Length ℓ_eq = I / (m d)</div>
                    <div className="text-sky-300 font-bold">ℓ_eq = {result.physical.eqSimpleLengthM.toFixed(3)} m</div>
                  </div>
                  <div className="p-2 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
                    <div className="text-slate-400 font-sans">3. Period T_phys = 2π √(I / (m g d))</div>
                    <div className="text-emerald-300 font-bold">
                      T_SHM = {result.physical.periodShmSec.toFixed(3)} s (RK4 = {result.physical.periodExactSec.toFixed(3)} s)
                    </div>
                  </div>
                </div>
              )}
            </div>

            {renderQuestionBlock('2.B')}
          </>
        )}

        {/* ================================================================ */}
        {/* SKILL 3.A: Experimental Procedure Designer                       */}
        {/* ================================================================ */}
        {activeTab === '3A' && (
          <>
            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-300">
                  {exp.title}
                </span>
              </div>
              <p className="text-[10.5px] text-sky-200 leading-snug">{exp.scientificQuestion}</p>

              <div className="p-2 rounded bg-[var(--surface-elevated)] border border-emerald-500/20 font-mono text-[10.5px] text-amber-200 text-center">
                {exp.linearEquation}
              </div>

              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase text-emerald-300">Procedure Protocol</div>
                {exp.procedureSteps.map((step, i) => (
                  <div key={step} className="text-[10.5px] text-slate-200 leading-snug pl-2 border-l-2 border-emerald-500/35">
                    <span className="font-mono text-emerald-300 font-bold mr-1">{i + 1}.</span>
                    {step}
                  </div>
                ))}
              </div>

              <table className="w-full text-[9.8px] font-mono border-collapse">
                <thead>
                  <tr className="text-slate-400 border-b border-emerald-500/20">
                    <th className="py-1 text-left">#</th>
                    <th className="py-1 text-left">Setting</th>
                    <th className="py-1 text-right">T (s)</th>
                    <th className="py-1 text-right">Plot Y</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-500/10">
                  {exp.trials.map((tr) => (
                    <tr key={tr.trial}>
                      <td className="py-1 text-slate-400">{tr.trial}</td>
                      <td className="py-1 text-emerald-200">{tr.independentLabel}</td>
                      <td className="py-1 text-right text-sky-200">{tr.measuredPeriodSec.toFixed(3)}</td>
                      <td className="py-1 text-right text-amber-200">{tr.plotY.toFixed(3)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="p-2 rounded bg-emerald-500/15 border border-emerald-400/40 font-mono text-[10px] flex justify-between">
                <span className="text-emerald-200">
                  {exp.extractedName} = {exp.extractedValue.toFixed(3)} {exp.extractedUnits}
                </span>
                <span className="text-amber-300">Err: {exp.percentError.toFixed(2)}%</span>
              </div>

              {params.mode !== 'experimental_lab' && (
                <button
                  type="button"
                  onClick={() => onUpdateParam('mode', 'experimental_lab')}
                  className="w-full py-1 px-2 rounded bg-sky-500/15 border border-sky-400/35 text-[10.5px] font-bold text-sky-200 hover:bg-sky-500/25"
                >
                  Open Experimental Lab Mode
                </button>
              )}
            </div>

            {renderQuestionBlock('3.A')}
          </>
        )}

        {/* ================================================================ */}
        {/* SKILL 3.B: Apply Laws & Models to Make Claims                    */}
        {/* ================================================================ */}
        {activeTab === '3B' && (
          <>
            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-1.5 text-[10.5px]">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-300">
                Active Model Key Claims (LO 7.5.A)
              </div>
              <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
                <span className="text-emerald-300 font-bold">Mass Independence (Gravity Pendulums):</span>{' '}
                Both I ∝ m and τ ∝ m, so mass m cancels out of T_phys = 2π√(I/(mgd)) and T_p = 2π√(ℓ/g)!
              </div>
              <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-sky-500/15">
                <span className="text-sky-300 font-bold">Torsion Contrast (EK 7.5.A.4):</span>{' '}
                Wire torque τ = −kΔθ does NOT depend on g and needs NO small-angle approximation, while increasing mass/inertia I directly slows T_tors = 2π√(I/k)!
              </div>
            </div>

            {renderQuestionBlock('3.B')}
          </>
        )}
      </div>
    </aside>
  );
}
