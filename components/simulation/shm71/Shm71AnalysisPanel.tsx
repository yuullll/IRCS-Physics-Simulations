'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ClipboardCheck,
  GitCompare,
  LineChart,
  Scale,
  XCircle,
} from 'lucide-react';
import {
  SKILL_3B_QUESTIONS,
  SKILL_3C_QUESTIONS,
  evaluateShm71AtTime,
  type LandmarkKey,
  type Shm71ComputedState,
  type Shm71Params,
} from '@/lib/physics/shm-7-1';

export interface Shm71AnalysisPanelProps {
  params: Shm71Params;
  result: Shm71ComputedState;
  simTimeRef: React.MutableRefObject<number>;
  onUpdateParam: <K extends keyof Shm71Params>(key: K, value: Shm71Params[K]) => void;
  onApplyPreset: (preset: Partial<Shm71Params>) => void;
}

type SkillTabId = '1A' | '2C' | '3B' | '3C';

const LANDMARK_OPTIONS: Array<{ key: LandmarkKey; label: string }> = [
  { key: 'pos_amp', label: '+A (Turn)' },
  { key: 'pos_half', label: '+½A' },
  { key: 'eq_left', label: '0 (←)' },
  { key: 'neg_amp', label: '−A (Turn)' },
  { key: 'eq_right', label: '0 (→)' },
];

export function Shm71AnalysisPanel({
  params,
  result,
  simTimeRef,
  onUpdateParam,
  onApplyPreset,
}: Shm71AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<SkillTabId>('1A');
  const [sampleTime, setSampleTime] = useState<number>(0);

  // Quiz states for Skills 3.B and 3.C
  const [q3bIdx, setQ3bIdx] = useState<number>(0);
  const [q3bSelected, setQ3bSelected] = useState<number | null>(null);
  const [q3cIdx, setQ3cIdx] = useState<number>(0);
  const [q3cSelected, setQ3cSelected] = useState<number | null>(null);

  // Sync live cursor smoothly (~12 Hz) while playing so the F(Δx) and x(t) dots glide live
  useEffect(() => {
    if (!params.isPlaying) {
      return;
    }
    const id = window.setInterval(() => {
      setSampleTime(simTimeRef.current);
    }, 85);
    return () => window.clearInterval(id);
  }, [params.isPlaying, simTimeRef]);

  const effectiveTime = params.isPlaying
    ? sampleTime
    : result.criteria.periodSec !== null
      ? (params.phaseDeg / 360) * result.criteria.periodSec
      : (params.phaseDeg / 360) * 1.2;

  const liveSnap = evaluateShm71AtTime(params, effectiveTime, result.waveform);

  // Build SVG coordinates for F_x vs Δx graph
  const curve = result.forceCurve;
  const maxDxPlot = Math.max(0.15, ...curve.map((p) => Math.abs(p.dx)));
  const maxFPlot = Math.max(
    4,
    ...curve.map((p) => Math.max(Math.abs(p.forceActual), Math.abs(p.forceLinearRef))),
  );
  const fxW = 306;
  const fxH = 128;
  const fxCx = fxW / 2;
  const fxCy = fxH / 2;
  const fxMapX = (dx: number) => fxCx + (dx / maxDxPlot) * (fxW * 0.42);
  const fxMapY = (f: number) => fxCy - (f / maxFPlot) * (fxH * 0.41);

  const actualForcePath = curve
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${fxMapX(p.dx).toFixed(1)} ${fxMapY(p.forceActual).toFixed(1)}`)
    .join(' ');
  const refLinearPath = curve
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${fxMapX(p.dx).toFixed(1)} ${fxMapY(p.forceLinearRef).toFixed(1)}`)
    .join(' ');

  // Build SVG coordinates for 1-period x(t) waveform vs SHM cosine ghost
  const wf = result.waveform;
  const wfMaxDx = Math.max(0.15, ...wf.map((p) => Math.max(Math.abs(p.dx), Math.abs(p.dxShmRef))));
  const wfW = 306;
  const wfH = 92;
  const wfMapX = (tNorm: number) => 16 + tNorm * (wfW - 28);
  const wfMapY = (dx: number) => wfH / 2 - (dx / wfMaxDx) * (wfH * 0.39);

  const wfActualPath = wf
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${wfMapX(p.tNorm).toFixed(1)} ${wfMapY(p.dx).toFixed(1)}`)
    .join(' ');
  const wfShmPath = wf
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${wfMapX(p.tNorm).toFixed(1)} ${wfMapY(p.dxShmRef).toFixed(1)}`)
    .join(' ');

  const activeTNorm =
    result.criteria.periodSec && result.criteria.periodSec > 1e-5
      ? (((effectiveTime % result.criteria.periodSec) + result.criteria.periodSec) % result.criteria.periodSec) /
        result.criteria.periodSec
      : Math.min(1, (effectiveTime % 1.5) / 1.5);

  const toneBadgeClass =
    result.criteria.classificationTone === 'emerald'
      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
      : result.criteria.classificationTone === 'sky'
        ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
        : result.criteria.classificationTone === 'amber'
          ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
          : 'bg-rose-500/20 border-rose-400/50 text-rose-200';

  const q3b = SKILL_3B_QUESTIONS[q3bIdx];
  const q3c = SKILL_3C_QUESTIONS[q3cIdx];

  return (
    <aside
      aria-label="Topic 7.1 AP Physics C Skills Analysis Panel"
      className="fixed right-4 top-[68px] bottom-14 w-[356px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
    >
      {/* Panel Header */}
      <div className="px-3.5 py-2.5 border-b border-emerald-500/20 bg-[var(--surface-elevated)] flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            AP Skills Analysis (7.1)
          </span>
        </div>
        <span className="text-[10px] font-mono text-emerald-300/80">1.A · 2.C · 3.B · 3.C</span>
      </div>

      {/* Exact 4 CED Suggested Skill Tabs */}
      <div className="grid grid-cols-4 gap-1 p-2 border-b border-emerald-500/20 bg-[var(--surface-elevated)]">
        {[
          { id: '1A' as const, label: '1.A Charts', icon: <LineChart className="w-3 h-3" /> },
          { id: '2C' as const, label: '2.C Comp', icon: <GitCompare className="w-3 h-3" /> },
          { id: '3B' as const, label: '3.B Claim', icon: <Scale className="w-3 h-3" /> },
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

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar text-xs">
        {/* ================================================================ */}
        {/* SKILL 1.A: Create Diagrams, Tables, Charts & Schematics         */}
        {/* ================================================================ */}
        {activeTab === '1A' && (
          <>
            {/* Classification Banner */}
            <div className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold flex items-center justify-between ${toneBadgeClass}`}>
              <span>{result.criteria.classificationLabel}</span>
              <span className="font-mono text-[10px]">
                R² = {result.criteria.rSquaredLinearity.toFixed(3)}
              </span>
            </div>

            {/* Graph 1: F_x vs Δx Linearity Signature */}
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="font-bold text-emerald-300">Restoring Force F_x vs. Δx</span>
                <span className="font-mono text-[10px] text-slate-400">Dashed = Ideal SHM (−kΔx)</span>
              </div>
              <svg viewBox={`0 0 ${fxW} ${fxH}`} className="w-full h-[126px] overflow-visible">
                {/* Axes */}
                <line x1="12" y1={fxCy} x2={fxW - 12} y2={fxCy} stroke="#334155" strokeWidth="1" />
                <line x1={fxCx} y1="8" x2={fxCx} y2={fxH - 8} stroke="#334155" strokeWidth="1" />
                {/* Quadrant labels */}
                <text x={fxW - 10} y={fxCy - 4} textAnchor="end" fill="#64748b" fontSize="9" fontFamily="monospace">+Δx</text>
                <text x="14" y={fxCy - 4} fill="#64748b" fontSize="9" fontFamily="monospace">−Δx</text>
                <text x={fxCx + 5} y="15" fill="#64748b" fontSize="9" fontFamily="monospace">+F_x</text>
                <text x={fxCx + 5} y={fxH - 6} fill="#64748b" fontSize="9" fontFamily="monospace">−F_x</text>

                {/* Ideal SHM Reference Line F = -k dx */}
                <path
                  d={refLinearPath}
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="1.4"
                  strokeDasharray="4 3"
                  opacity="0.7"
                />

                {/* Actual System Force Curve */}
                <path
                  d={actualForcePath}
                  fill="none"
                  stroke={result.criteria.isExactShm ? '#34d399' : result.criteria.isRestoringForce ? '#fbbf24' : '#fb7185'}
                  strokeWidth="2.2"
                />

                {/* Equilibrium origin highlight (0, 0) */}
                <circle cx={fxCx} cy={fxCy} r="3.2" fill="#04100d" stroke="#34d399" strokeWidth="1.5" />

                {/* Live moving state marker */}
                <circle
                  cx={fxMapX(Math.max(-maxDxPlot, Math.min(maxDxPlot, liveSnap.dx)))}
                  cy={fxMapY(Math.max(-maxFPlot, Math.min(maxFPlot, liveSnap.fNet)))}
                  r="4.5"
                  fill="#fb7185"
                  stroke="#fff"
                  strokeWidth="1.4"
                />
              </svg>
              <div className="flex justify-between font-mono text-[10px] text-slate-300">
                <span>Eq: ΣF = 0 at Δx = 0</span>
                <span className="text-emerald-300">{result.criteria.equationDisplay}</span>
              </div>
            </div>

            {/* Graph 2: Displacement Waveform x(t) vs Ideal SHM Cosine */}
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="font-bold text-sky-300">Waveform Δx(t) vs. Ideal SHM</span>
                <span className="font-mono text-[10px] text-slate-400">
                  {result.criteria.periodSec !== null ? `T = ${result.criteria.periodSec.toFixed(2)} s` : 'Runaway (No T)'}
                </span>
              </div>
              <svg viewBox={`0 0 ${wfW} ${wfH}`} className="w-full h-[90px] overflow-visible">
                <line x1="16" y1={wfH / 2} x2={wfW - 12} y2={wfH / 2} stroke="#334155" strokeWidth="1" />
                <line x1="16" y1="8" x2="16" y2={wfH - 8} stroke="#334155" strokeWidth="1" />
                {/* SHM Ghost reference cosine */}
                <path
                  d={wfShmPath}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="1.3"
                  strokeDasharray="3 3"
                  opacity="0.65"
                />
                {/* Actual waveform */}
                <path
                  d={wfActualPath}
                  fill="none"
                  stroke={result.criteria.isExactShm ? '#34d399' : '#fbbf24'}
                  strokeWidth="2.1"
                />
                {/* Live time cursor */}
                <circle
                  cx={wfMapX(activeTNorm)}
                  cy={wfMapY(Math.max(-wfMaxDx, Math.min(wfMaxDx, liveSnap.dx)))}
                  r="4"
                  fill="#34d399"
                  stroke="#fff"
                  strokeWidth="1.3"
                />
              </svg>
            </div>

            {/* Live Tabular Representation (Skill 1.A Table) */}
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-1.5">
              <div className="text-[10.5px] font-bold text-emerald-300 uppercase tracking-wider">
                Live Vector & State Table (Skill 1.A)
              </div>
              <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
                <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15 flex justify-between">
                  <span className="text-emerald-300">Δx:</span>
                  <span>{liveSnap.dx >= 0 ? '+' : ''}{liveSnap.dx.toFixed(2)} m</span>
                </div>
                <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-rose-500/15 flex justify-between">
                  <span className="text-rose-300">F_net:</span>
                  <span>{liveSnap.fNet >= 0 ? '+' : ''}{liveSnap.fNet.toFixed(1)} N</span>
                </div>
                <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-sky-500/15 flex justify-between">
                  <span className="text-sky-300">v_x:</span>
                  <span>{liveSnap.v >= 0 ? '+' : ''}{liveSnap.v.toFixed(2)} m/s</span>
                </div>
                <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-amber-500/15 flex justify-between">
                  <span className="text-amber-300">a_x:</span>
                  <span>{liveSnap.a >= 0 ? '+' : ''}{liveSnap.a.toFixed(1)} m/s²</span>
                </div>
              </div>
              <div className="text-[10px] font-mono flex items-center justify-between pt-1 border-t border-emerald-500/15">
                <span className="text-slate-400">Opposition check (Δx · F_net ≤ 0):</span>
                <span className={liveSnap.isOppositeDirection ? 'text-emerald-300 font-bold' : 'text-rose-400 font-bold'}>
                  {liveSnap.isOppositeDirection ? 'OPPOSITE ✓' : 'SAME DIR ✗'}
                </span>
              </div>
            </div>
          </>
        )}

        {/* ================================================================ */}
        {/* SKILL 2.C: Compare Physical Quantities (Locations & Scenarios)  */}
        {/* ================================================================ */}
        {activeTab === '2C' && (
          <>
            {/* Part A: Compare Two Locations Within One Oscillation */}
            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-2">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-300">
                1. Compare Two Locations in One Cycle
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] text-amber-300 font-bold">Location A</label>
                  <select
                    value={params.compareLocA}
                    onChange={(e) => onUpdateParam('compareLocA', e.target.value as LandmarkKey)}
                    className="w-full rounded-md bg-[var(--surface-elevated)] border border-amber-400/35 px-2 py-1 text-[10.5px] text-emerald-50"
                  >
                    {LANDMARK_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-sky-300 font-bold">Location B</label>
                  <select
                    value={params.compareLocB}
                    onChange={(e) => onUpdateParam('compareLocB', e.target.value as LandmarkKey)}
                    className="w-full rounded-md bg-[var(--surface-elevated)] border border-sky-400/35 px-2 py-1 text-[10.5px] text-emerald-50"
                  >
                    {LANDMARK_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <table className="w-full text-[10.5px] font-mono border-collapse">
                <thead>
                  <tr className="text-slate-400 border-b border-emerald-500/20">
                    <th className="py-1 text-left font-sans">Qty</th>
                    <th className="py-1 text-right text-amber-300">Loc A</th>
                    <th className="py-1 text-right text-sky-300">Loc B</th>
                    <th className="py-1 text-right text-emerald-300">|A|/|B|</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-500/10">
                  <tr>
                    <td className="py-1 text-slate-300">Δx (m)</td>
                    <td className="py-1 text-right">{result.comparison.locA.dx.toFixed(2)}</td>
                    <td className="py-1 text-right">{result.comparison.locB.dx.toFixed(2)}</td>
                    <td className="py-1 text-right text-emerald-200">{result.comparison.ratioAbsDx}</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-rose-300">F_x (N)</td>
                    <td className="py-1 text-right">{result.comparison.locA.fNet.toFixed(1)}</td>
                    <td className="py-1 text-right">{result.comparison.locB.fNet.toFixed(1)}</td>
                    <td className="py-1 text-right text-emerald-200">{result.comparison.ratioAbsF}</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-amber-300">a_x (m/s²)</td>
                    <td className="py-1 text-right">{result.comparison.locA.a.toFixed(1)}</td>
                    <td className="py-1 text-right">{result.comparison.locB.a.toFixed(1)}</td>
                    <td className="py-1 text-right text-emerald-200">{result.comparison.ratioAbsA}</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-sky-300">v_x (m/s)</td>
                    <td className="py-1 text-right">{result.comparison.locA.v.toFixed(2)}</td>
                    <td className="py-1 text-right">{result.comparison.locB.v.toFixed(2)}</td>
                    <td className="py-1 text-right text-emerald-200">{result.comparison.ratioAbsV}</td>
                  </tr>
                </tbody>
              </table>
              <p className="text-[10.5px] text-emerald-200/80 leading-relaxed">
                Notice: wherever |Δx| doubles, |F_x| and |a_x| double in exact SHM, while speed |v_x| peaks at equilibrium where F_x = 0!
              </p>
            </div>

            {/* Part B: Compare Two Scenarios Side-by-Side (Amplitude & Stiffness Scaling) */}
            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-2">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
                2. Compare Two Scenarios (A & k Scaling)
              </div>

              <div className="space-y-1.5">
                <div>
                  <div className="flex justify-between text-[10.5px]">
                    <span>Scenario B Amplitude Scale</span>
                    <span className="font-mono text-amber-300 font-bold">{params.scenarioBAmplitudeScale.toFixed(1)}× A₁</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={params.scenarioBAmplitudeScale}
                    onChange={(e) => onUpdateParam('scenarioBAmplitudeScale', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[10.5px]">
                    <span>Scenario B Stiffness Scale</span>
                    <span className="font-mono text-sky-300 font-bold">{params.scenarioBStiffnessScale.toFixed(1)}× k₁</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={params.scenarioBStiffnessScale}
                    onChange={(e) => onUpdateParam('scenarioBStiffnessScale', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px]">
                <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15 text-center">
                  <div className="text-slate-400">F_max (B/A)</div>
                  <div className="text-rose-300 font-bold text-xs">{result.comparison.fMaxRatioBtoA.toFixed(2)}×</div>
                </div>
                <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15 text-center">
                  <div className="text-slate-400">a_max (B/A)</div>
                  <div className="text-amber-300 font-bold text-xs">{result.comparison.aMaxRatioBtoA.toFixed(2)}×</div>
                </div>
                <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15 text-center">
                  <div className="text-slate-400">Period T_B/T_A</div>
                  <div className="text-emerald-300 font-bold text-xs">
                    {result.comparison.periodRatioBtoA !== null ? `${result.comparison.periodRatioBtoA.toFixed(2)}×` : 'N/A'}
                  </div>
                </div>
              </div>

              <div className="text-[10.5px] text-slate-300 bg-[var(--surface-elevated)] p-2 rounded border border-emerald-500/20 leading-relaxed">
                <span className="text-emerald-300 font-bold">Period-Amplitude Check:</span>{' '}
                {result.criteria.amplitudeDependsOnA}
              </div>
            </div>
          </>
        )}

        {/* ================================================================ */}
        {/* SKILL 3.B: Apply Law / Definition to Make a Claim               */}
        {/* ================================================================ */}
        {activeTab === '3B' && (
          <>
            {/* 4-Gate SHM Definition Matrix */}
            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-1.5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-300">
                CED Topic 7.1 Definition Checklist
              </div>
              {[
                {
                  pass: result.criteria.isPeriodic,
                  code: '7.1.A.1',
                  text: 'Periodic motion (repeats over fixed cycle)',
                },
                {
                  pass: result.criteria.hasEquilibriumZeroNetForce,
                  code: '7.1.A.2.ii',
                  text: 'Equilibrium position exists where ΣF = 0',
                },
                {
                  pass: result.criteria.isRestoringForce,
                  code: '7.1.A.2.i',
                  text: 'Restoring force always opposes Δx',
                },
                {
                  pass: result.criteria.isLinearProportional,
                  code: '7.1.A.2',
                  text: 'Linear proportionality: F_x = −k Δx',
                },
              ].map((gate) => (
                <div
                  key={gate.code}
                  className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-[var(--surface-elevated)] border border-emerald-500/15"
                >
                  <div className="flex items-center gap-1.5">
                    {gate.pass ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    )}
                    <span className="text-[10.5px] text-slate-200">{gate.text}</span>
                  </div>
                  <span className="font-mono text-[9.5px] text-emerald-300/80 shrink-0">{gate.code}</span>
                </div>
              ))}
              <div className={`mt-1 px-2 py-1 rounded border text-[10.5px] font-bold text-center ${toneBadgeClass}`}>
                Claim: {result.criteria.classificationLabel}
              </div>
            </div>

            {/* Interactive Skill 3.B Claim Practice */}
            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-amber-300">
                  Skill 3.B Claim Practice ({q3bIdx + 1}/{SKILL_3B_QUESTIONS.length})
                </span>
                <div className="flex gap-1">
                  {SKILL_3B_QUESTIONS.map((q, idx) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setQ3bIdx(idx);
                        setQ3bSelected(null);
                      }}
                      className={`w-5 h-5 rounded text-[10px] font-mono font-bold border ${
                        idx === q3bIdx
                          ? 'bg-emerald-500/30 border-emerald-400 text-emerald-100'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-[11px] text-emerald-50 leading-relaxed">{q3b.prompt}</p>

              {q3b.applyPreset && (
                <button
                  type="button"
                  onClick={() => onApplyPreset(q3b.applyPreset!)}
                  className="w-full py-1 px-2 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10.5px] font-bold text-emerald-200 hover:bg-emerald-500/25 transition-colors"
                >
                  Load This Scenario in 3D Viewport
                </button>
              )}

              <div className="space-y-1.5">
                {q3b.choices.map((choice, idx) => {
                  const chosen = q3bSelected === idx;
                  const isCorrect = idx === q3b.correctIndex;
                  const style =
                    q3bSelected === null
                      ? 'bg-[var(--surface-elevated)] border-emerald-500/20 hover:border-emerald-400/50 text-slate-200'
                      : isCorrect
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : chosen
                          ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/10 text-slate-500';
                  return (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => setQ3bSelected(idx)}
                      className={`w-full text-left p-2 rounded-lg border text-[10.5px] leading-snug transition-colors ${style}`}
                    >
                      <span className="font-mono font-bold mr-1.5">{String.fromCharCode(65 + idx)}.</span>
                      {choice}
                    </button>
                  );
                })}
              </div>

              {q3bSelected !== null && (
                <div className="p-2 rounded-lg bg-[var(--surface-elevated)] border border-emerald-400/35 text-[10.5px] leading-relaxed">
                  <div className="font-mono text-[10px] font-bold text-emerald-300 mb-0.5">
                    {q3bSelected === q3b.correctIndex ? 'Correct Claim!' : 'Review Definition:'} ({q3b.cedRef})
                  </div>
                  <p className="text-emerald-100/90">{q3b.explanation}</p>
                </div>
              )}
            </div>
          </>
        )}

        {/* ================================================================ */}
        {/* SKILL 3.C: Justify Claims with Experimental Evidence            */}
        {/* ================================================================ */}
        {activeTab === '3C' && (
          <>
            {/* Live Experimental Linearity Evidence Table */}
            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-300">
                  Experimental k_eff = −F_net / Δx Audit
                </span>
                <span className="font-mono text-[10px] text-amber-300">
                  Max Err: {result.criteria.maxLinearErrorPct.toFixed(1)}%
                </span>
              </div>

              <table className="w-full text-[10px] font-mono border-collapse">
                <thead>
                  <tr className="text-slate-400 border-b border-emerald-500/20">
                    <th className="py-1 text-left">Δx (m)</th>
                    <th className="py-1 text-right">F_net (N)</th>
                    <th className="py-1 text-right">−F/Δx</th>
                    <th className="py-1 text-right">Opp?</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-500/10">
                  {result.evidenceRows.map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-1 text-emerald-200">
                        {row.dxM >= 0 ? '+' : ''}{row.dxM.toFixed(2)}
                      </td>
                      <td className="py-1 text-right text-rose-200">
                        {row.fNetN >= 0 ? '+' : ''}{row.fNetN.toFixed(1)}
                      </td>
                      <td className="py-1 text-right text-sky-200">
                        {row.ratioNegFOverDx === null ? 'Eq (0/0)' : `${row.ratioNegFOverDx.toFixed(1)}`}
                      </td>
                      <td className="py-1 text-right">
                        {row.opposesDisplacement ? (
                          <span className="text-emerald-400">✓</span>
                        ) : (
                          <span className="text-rose-400">✗</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="p-2 rounded bg-[var(--surface-elevated)] border border-emerald-500/20 text-[10.5px] leading-relaxed text-emerald-100/90">
                <span className="font-bold text-emerald-300">Synthesized Justification: </span>
                {result.criteria.isExactShm
                  ? `Across all nonzero displacements, −F_net/Δx stays constant at ${result.criteria.effectiveK.toFixed(1)} N/m with F_net opposite Δx and ΣF = 0 at Δx = 0 — proving exact SHM (EK 7.1.A.2).`
                  : result.criteria.isApproximateShm
                    ? `For θ₀ = ${params.pendulumAngleDeg}°, −F_t/s varies by only ${result.criteria.maxLinearErrorPct.toFixed(2)}% (sinθ ≈ θ), justifying the small-angle SHM model.`
                    : !result.criteria.isRestoringForce
                      ? `Since F_net does NOT oppose Δx throughout the motion (see ✗ entries above), the system violates EK 7.1.A.2.i and cannot be SHM.`
                      : `Because the ratio −F_net/Δx is NOT constant across displacements (max error ${result.criteria.maxLinearErrorPct.toFixed(0)}%), force is not proportional to Δx — proving periodic non-SHM motion (EK 7.1.A.1–2).`}
              </div>
            </div>

            {/* Interactive Skill 3.C Justification Practice */}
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
                        setQ3cSelected(null);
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

              <div className="p-2 rounded bg-[var(--surface-elevated)] border border-sky-400/25 text-[10.5px]">
                <span className="font-bold text-sky-300">Claim: </span>
                <span className="text-emerald-50">{q3c.claim}</span>
              </div>
              <p className="text-[11px] text-slate-200 leading-relaxed">{q3c.prompt}</p>

              {q3c.applyPreset && (
                <button
                  type="button"
                  onClick={() => onApplyPreset(q3c.applyPreset!)}
                  className="w-full py-1 px-2 rounded-md bg-sky-500/15 border border-sky-400/35 text-[10.5px] font-bold text-sky-200 hover:bg-sky-500/25 transition-colors"
                >
                  Inspect Evidence Live in 3D
                </button>
              )}

              <div className="space-y-1.5">
                {q3c.choices.map((choice, idx) => {
                  const chosen = q3cSelected === idx;
                  const isCorrect = idx === q3c.correctIndex;
                  const style =
                    q3cSelected === null
                      ? 'bg-[var(--surface-elevated)] border-emerald-500/20 hover:border-sky-400/50 text-slate-200'
                      : isCorrect
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : chosen
                          ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/10 text-slate-500';
                  return (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => setQ3cSelected(idx)}
                      className={`w-full text-left p-2 rounded-lg border text-[10.5px] leading-snug transition-colors ${style}`}
                    >
                      <span className="font-mono font-bold mr-1.5">{String.fromCharCode(65 + idx)}.</span>
                      {choice}
                    </button>
                  );
                })}
              </div>

              {q3cSelected !== null && (
                <div className="p-2 rounded-lg bg-[var(--surface-elevated)] border border-emerald-400/35 text-[10.5px] leading-relaxed">
                  <div className="font-mono text-[10px] font-bold text-emerald-300 mb-0.5">
                    {q3cSelected === q3c.correctIndex ? 'Rigorous Justification!' : 'Stronger Evidence Needed:'} ({q3c.cedRef})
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
