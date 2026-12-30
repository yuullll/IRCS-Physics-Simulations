'use client';

import React, { useState } from 'react';
import {
  Activity,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  FlaskConical,
  Plus,
  RotateCcw,
  Scale,
  XCircle,
} from 'lucide-react';
import type {
  Junction117SkillTab,
  KirchhoffJunction117Params,
  KirchhoffJunction117Result,
  RecordedJunctionTrial,
} from '@/lib/physics/kirchhoff-junction-11-7';
import { formatSignedA } from '@/lib/physics/kirchhoff-junction-11-7';

interface Junction117AnalysisPanelProps {
  params: KirchhoffJunction117Params;
  result: KirchhoffJunction117Result;
  activeTab: Junction117SkillTab;
  onTabChange: (tab: Junction117SkillTab) => void;
  onApplyPreset: (patch: Partial<KirchhoffJunction117Params>) => void;
  trials: RecordedJunctionTrial[];
  onRecordTrial: () => void;
  onLoadSweepTrials: () => void;
  onClearTrials: () => void;
}

const TABS: Array<{ id: Junction117SkillTab; label: string; icon: React.ReactNode }> = [
  { id: '1.B', label: '1.B', icon: <Activity className="w-3.5 h-3.5" /> },
  { id: '2.B', label: '2.B', icon: <Calculator className="w-3.5 h-3.5" /> },
  { id: '3.A', label: '3.A', icon: <FlaskConical className="w-3.5 h-3.5" /> },
  { id: '3.B', label: '3.B', icon: <Scale className="w-3.5 h-3.5" /> },
];

export function Junction117AnalysisPanel({
  params,
  result,
  activeTab,
  onTabChange,
  onApplyPreset,
  trials,
  onRecordTrial,
  onLoadSweepTrials,
  onClearTrials,
}: Junction117AnalysisPanelProps) {
  const [selectedClaims, setSelectedClaims] = useState<Record<string, 'Supported' | 'Refuted'>>({});

  return (
    <aside
      aria-label="AP Physics C Topic 11.7 Skills Analysis"
      className="fixed right-3 top-[68px] bottom-14 w-[352px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden text-slate-100"
    >
      {/* Header */}
      <div className="px-3.5 pt-3 pb-2 border-b border-sky-500/20">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
            AP Physics C · Topic 11.7 Skills
          </span>
          <span className="text-[10px] font-mono text-amber-300 font-semibold">LO 11.7.A</span>
        </div>

        {/* Exact 4 CED Suggested Skills Tabs */}
        <div className="grid grid-cols-4 gap-1" role="tablist">
          {TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(t.id)}
                className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                  active
                    ? 'bg-sky-500/25 border-sky-400/70 text-sky-100'
                    : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-600'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {/* ============================================================
            SKILL 1.B — QUANTITATIVE GRAPHS WITH SCALES, UNITS & DATA
           ============================================================ */}
        {activeTab === '1.B' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">1.B · Quantitative Current & Charge Graphs</h3>
              <span className="text-[10px] font-mono text-emerald-300">EK 11.7.A.2</span>
            </div>

            {/* MODE 1 QUANTITATIVE GRAPH: Cumulative Charge Q(t) in Coulombs vs t (s) */}
            {params.mode === 'parallel_divider' && (() => {
              const d = result.parallel;
              const qMax = Math.max(10, Math.ceil(d.deltaQInC / 10) * 10);
              const tMax = d.windowSeconds;
              const W = 310;
              const H = 136;
              const pL = 36;
              const pR = 12;
              const pT = 14;
              const pB = 24;
              const mapX = (t: number) => pL + (t / Math.max(1, tMax)) * (W - pL - pR);
              const mapY = (q: number) => H - pB - (q / qMax) * (H - pT - pB);
              const toPath = (getVal: (pt: typeof d.chargeCurve[number]) => number) =>
                d.chargeCurve
                  .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${mapX(pt.tS).toFixed(1)} ${mapY(getVal(pt)).toFixed(1)}`)
                  .join(' ');

              return (
                <>
                  <div className="rounded-lg bg-slate-950/90 border border-sky-500/20 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-sky-300">Cumulative Charge Q (C) vs. Time t (s)</span>
                      <span className="font-mono text-emerald-300">dQ_node/dt = 0</span>
                    </div>
                    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[136px] overflow-visible">
                      {[0, 0.5, 1].map((f) => {
                        const qv = f * qMax;
                        const y = mapY(qv);
                        return (
                          <g key={f}>
                            <line x1={pL} y1={y} x2={W - pR} y2={y} stroke="rgba(148,163,184,0.16)" strokeWidth="1" />
                            <text x={pL - 5} y={y + 3} textAnchor="end" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                              {qv.toFixed(0)}C
                            </text>
                          </g>
                        );
                      })}
                      <line x1={pL} y1={H - pB} x2={W - pR} y2={H - pB} stroke="#475569" strokeWidth="1.2" />
                      <line x1={pL} y1={pT} x2={pL} y2={H - pB} stroke="#475569" strokeWidth="1.2" />
                      <path d={toPath((pt) => pt.qInC)} fill="none" stroke="#fbbf24" strokeWidth="2.4" />
                      <path d={toPath((pt) => pt.q1C)} fill="none" stroke="#fb7185" strokeWidth="1.8" />
                      <path d={toPath((pt) => pt.q2C)} fill="none" stroke="#a78bfa" strokeWidth="1.8" />
                      <path d={toPath((pt) => pt.q3C)} fill="none" stroke="#34d399" strokeWidth="1.8" />
                      {/* End-point plotted markers */}
                      <circle cx={mapX(tMax)} cy={mapY(d.deltaQInC)} r="3.5" fill="#fbbf24" />
                      <circle cx={mapX(tMax)} cy={mapY(d.deltaQ1C)} r="3" fill="#fb7185" />
                      <circle cx={mapX(tMax)} cy={mapY(d.deltaQ2C)} r="3" fill="#a78bfa" />
                      <circle cx={mapX(tMax)} cy={mapY(d.deltaQ3C)} r="3" fill="#34d399" />
                      <text x={pL} y={H - 7} fill="#94a3b8" fontSize="9" fontFamily="monospace">0 s</text>
                      <text x={(pL + W - pR) / 2} y={H - 7} textAnchor="middle" fill="#cbd5e1" fontSize="9">
                        Time t (s)
                      </text>
                      <text x={W - pR} y={H - 7} textAnchor="end" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                        {tMax.toFixed(1)} s
                      </text>
                    </svg>
                  </div>

                  {/* Quantitative Current & Charge Ledger */}
                  <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Branch Current & Charge Split (Δt = {d.windowSeconds.toFixed(1)} s)
                    </div>
                    {[
                      { label: 'Trunk In (I_tot)', i: d.iTotalA, q: d.deltaQInC, pct: 100, col: '#fbbf24' },
                      { label: `Branch 1 (R₁=${d.r1Ohm.toFixed(0)}Ω)`, i: d.i1A, q: d.deltaQ1C, pct: d.share1Pct, col: '#fb7185' },
                      { label: `Branch 2 (R₂=${d.r2Ohm.toFixed(0)}Ω)`, i: d.i2A, q: d.deltaQ2C, pct: d.share2Pct, col: '#a78bfa' },
                      { label: `Branch 3 (R₃=${d.r3Ohm.toFixed(0)}Ω)`, i: d.i3A, q: d.deltaQ3C, pct: d.share3Pct, col: '#34d399' },
                    ].map((row) => (
                      <div key={row.label} className="space-y-0.5 text-[11px]">
                        <div className="flex justify-between font-mono tabular-nums">
                          <span className="text-slate-200">{row.label}</span>
                          <span style={{ color: row.col }}>
                            {row.i.toFixed(2)} A · {row.q.toFixed(1)} C
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-900 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${Math.min(100, row.pct)}%`, backgroundColor: row.col }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              );
            })()}

            {/* MODE 2 QUANTITATIVE GRAPH: Signed Branch Current Balance Bar Chart */}
            {params.mode === 'multi_branch_node' && (() => {
              const mb = result.multiBranch;
              const maxBar = Math.max(5, Math.ceil(mb.totalSumInA));
              return (
                <div className="space-y-2.5">
                  <div className="rounded-lg bg-slate-950/90 border border-sky-500/20 p-2.5 space-y-2">
                    <div className="flex justify-between text-[10px]">
                      <span className="font-semibold text-sky-300">Junction Balance: Σ I_in vs Σ I_out (A)</span>
                      <span className="font-mono text-emerald-300">Δ = 0.00 A</span>
                    </div>
                    <div className="space-y-2 text-[11px] font-mono tabular-nums">
                      <div>
                        <div className="flex justify-between mb-0.5">
                          <span className="text-sky-300">Total Entering (Σ I_in)</span>
                          <span className="text-sky-200 font-bold">{mb.totalSumInA.toFixed(2)} A</span>
                        </div>
                        <div className="h-3 rounded bg-slate-900 overflow-hidden">
                          <div
                            className="h-full bg-sky-400"
                            style={{ width: `${(mb.totalSumInA / maxBar) * 100}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between mb-0.5">
                          <span className="text-emerald-300">Total Exiting (Σ I_out)</span>
                          <span className="text-emerald-200 font-bold">{mb.totalSumOutA.toFixed(2)} A</span>
                        </div>
                        <div className="h-3 rounded bg-slate-900 overflow-hidden">
                          <div
                            className="h-full bg-emerald-400"
                            style={{ width: `${(mb.totalSumOutA / maxBar) * 100}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      All 5 Branches at Node J (+ = In, − = Out)
                    </div>
                    {mb.branches.map((b) => (
                      <div
                        key={b.id}
                        className={`flex items-center justify-between text-[11px] font-mono px-2 py-1 rounded ${
                          b.isUnknown ? 'bg-emerald-950/60 border border-emerald-500/40' : 'bg-slate-900/60'
                        }`}
                      >
                        <span className="font-bold" style={{ color: b.accentHex }}>
                          {b.label} {b.isUnknown ? '(Unknown)' : ''}
                        </span>
                        <span className="text-slate-200 tabular-nums">
                          {b.magnitudeA.toFixed(2)} A · {b.dir === 'in' ? 'INTO' : 'OUT OF'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* MODE 3 QUANTITATIVE GRAPH: I1, I2, I3 (A) vs ε2 (V) with Zero-Crossing Reversal Marker */}
            {params.mode === 'coupled_network' && (() => {
              const cn = result.coupled;
              const W = 310;
              const H = 148;
              const pL = 36;
              const pR = 12;
              const pT = 14;
              const pB = 24;
              const allI = cn.sweepPoints.flatMap((pt) => [pt.i1A, pt.i2A, pt.i3A]);
              const iMax = Math.max(3, Math.ceil(Math.max(...allI)));
              const iMin = Math.min(-2, Math.floor(Math.min(...allI)));
              const mapX = (v2: number) => pL + (v2 / 24) * (W - pL - pR);
              const mapY = (cur: number) => H - pB - ((cur - iMin) / Math.max(1, iMax - iMin)) * (H - pT - pB);
              const toPath = (getVal: (pt: typeof cn.sweepPoints[number]) => number) =>
                cn.sweepPoints
                  .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${mapX(pt.emf2V).toFixed(1)} ${mapY(getVal(pt)).toFixed(1)}`)
                  .join(' ');
              const zeroY = mapY(0);
              const revX = mapX(Math.min(24, cn.emf2ReversalV));

              return (
                <>
                  <div className="rounded-lg bg-slate-950/90 border border-sky-500/20 p-2.5 space-y-1.5">
                    <div className="flex justify-between text-[10px]">
                      <span className="font-semibold text-sky-300">Branch Currents (A) vs. ε₂ (V)</span>
                      <span className="font-mono text-amber-300">I₃=0 @ {cn.emf2ReversalV.toFixed(1)}V</span>
                    </div>
                    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[148px] overflow-visible">
                      {[iMin, 0, iMax].map((tick) => {
                        const y = mapY(tick);
                        return (
                          <g key={tick}>
                            <line
                              x1={pL}
                              y1={y}
                              x2={W - pR}
                              y2={y}
                              stroke={tick === 0 ? 'rgba(248,250,252,0.35)' : 'rgba(148,163,184,0.14)'}
                              strokeDasharray={tick === 0 ? '3 3' : undefined}
                            />
                            <text x={pL - 5} y={y + 3} textAnchor="end" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                              {tick}A
                            </text>
                          </g>
                        );
                      })}
                      {/* Vertical reversal threshold line */}
                      {cn.emf2ReversalV <= 24 && (
                        <line x1={revX} y1={pT} x2={revX} y2={H - pB} stroke="#fbbf24" strokeDasharray="3 3" strokeWidth="1" />
                      )}
                      <path d={toPath((pt) => pt.i1A)} fill="none" stroke="#fb7185" strokeWidth="2" />
                      <path d={toPath((pt) => pt.i2A)} fill="none" stroke="#a78bfa" strokeWidth="2" />
                      <path d={toPath((pt) => pt.i3A)} fill="none" stroke="#34d399" strokeWidth="2.3" />
                      {/* Live current operating dots */}
                      <circle cx={mapX(cn.emf2V)} cy={mapY(cn.i1UpA)} r="3.5" fill="#fb7185" />
                      <circle cx={mapX(cn.emf2V)} cy={mapY(cn.i2DownA)} r="3.5" fill="#a78bfa" />
                      <circle cx={mapX(cn.emf2V)} cy={mapY(cn.i3UpA)} r="4" fill="#34d399" stroke="#fff" strokeWidth="1" />
                      <circle cx={revX} cy={zeroY} r="3" fill="#fbbf24" />
                      <text x={pL} y={H - 7} fill="#94a3b8" fontSize="9" fontFamily="monospace">0V</text>
                      <text x={(pL + W - pR) / 2} y={H - 7} textAnchor="middle" fill="#cbd5e1" fontSize="9">
                        Right Battery ε₂ (V)
                      </text>
                      <text x={W - pR} y={H - 7} textAnchor="end" fill="#94a3b8" fontSize="9" fontFamily="monospace">24V</text>
                    </svg>
                    <div className="flex justify-between text-[10px] font-mono pt-0.5">
                      <span className="text-rose-300">I₁: {formatSignedA(cn.i1UpA)}</span>
                      <span className="text-violet-300">I₂: {cn.i2DownA.toFixed(2)} A</span>
                      <span className="text-emerald-300">I₃: {formatSignedA(cn.i3UpA)}</span>
                    </div>
                  </div>
                </>
              );
            })()}

            {/* MODE 4 QUANTITATIVE GRAPH: Experimental Scatter Plot (I1+I2) vs I_tot */}
            {params.mode === 'ammeter_lab' && (() => {
              const W = 310;
              const H = 148;
              const pL = 36;
              const pR = 12;
              const pT = 14;
              const pB = 24;
              const maxA = Math.max(
                10,
                Math.ceil(Math.max(result.ammeterLab.iTotalA, ...trials.map((t) => t.iTotalA)) / 2) * 2,
              );
              const mapX = (v: number) => pL + (Math.min(v, maxA) / maxA) * (W - pL - pR);
              const mapY = (v: number) => H - pB - (Math.min(v, maxA) / maxA) * (H - pT - pB);

              return (
                <div className="space-y-2.5">
                  <div className="rounded-lg bg-slate-950/90 border border-sky-500/20 p-2.5 space-y-1.5">
                    <div className="flex justify-between text-[10px]">
                      <span className="font-semibold text-sky-300">Plotted Data: (I₁ + I₂) vs. I_tot (A)</span>
                      <span className="font-mono text-emerald-300">Slope = 1.00</span>
                    </div>
                    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[148px] overflow-visible">
                      {[0, maxA / 2, maxA].map((tick) => {
                        const y = mapY(tick);
                        return (
                          <g key={tick}>
                            <line x1={pL} y1={y} x2={W - pR} y2={y} stroke="rgba(148,163,184,0.14)" />
                            <text x={pL - 5} y={y + 3} textAnchor="end" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                              {tick.toFixed(0)}A
                            </text>
                          </g>
                        );
                      })}
                      <line x1={pL} y1={H - pB} x2={W - pR} y2={H - pB} stroke="#475569" strokeWidth="1.2" />
                      <line x1={pL} y1={pT} x2={pL} y2={H - pB} stroke="#475569" strokeWidth="1.2" />
                      {/* Theoretical identity line y = x */}
                      <line
                        x1={mapX(0)}
                        y1={mapY(0)}
                        x2={mapX(maxA)}
                        y2={mapY(maxA)}
                        stroke="#38bdf8"
                        strokeWidth="1.6"
                        strokeDasharray="4 3"
                      />
                      {/* Recorded experimental trials */}
                      {trials.map((tr) => (
                        <circle
                          key={tr.id}
                          cx={mapX(tr.iTotalA)}
                          cy={mapY(tr.sumBranchA)}
                          r="4.2"
                          fill="#34d399"
                          stroke="#0f172a"
                          strokeWidth="1.2"
                        />
                      ))}
                      {/* Live cursor dot */}
                      {!result.ammeterLab.isShortFault && (
                        <circle
                          cx={mapX(result.ammeterLab.iTotalA)}
                          cy={mapY(result.ammeterLab.sumBranchA)}
                          r="4.8"
                          fill="#fbbf24"
                          stroke="#fff"
                          strokeWidth="1.2"
                        />
                      )}
                      <text x={pL} y={H - 7} fill="#94a3b8" fontSize="9" fontFamily="monospace">0A</text>
                      <text x={(pL + W - pR) / 2} y={H - 7} textAnchor="middle" fill="#cbd5e1" fontSize="9">
                        Trunk Ammeter I_tot (A)
                      </text>
                      <text x={W - pR} y={H - 7} textAnchor="end" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                        {maxA.toFixed(0)}A
                      </text>
                    </svg>
                  </div>

                  {/* Trial Recording Controls */}
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={result.ammeterLab.isShortFault}
                      onClick={onRecordTrial}
                      className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-bold bg-emerald-500/25 border border-emerald-400/60 text-emerald-100 hover:bg-emerald-500/35 disabled:opacity-40"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Record Trial</span>
                    </button>
                    <button
                      type="button"
                      onClick={onLoadSweepTrials}
                      className="py-1.5 px-2.5 rounded-lg text-[11px] font-bold bg-sky-500/20 border border-sky-400/50 text-sky-100 hover:bg-sky-500/30"
                    >
                      5-Pt Sweep
                    </button>
                    <button
                      type="button"
                      onClick={onClearTrials}
                      aria-label="Clear Recorded Trials"
                      className="py-1.5 px-2 rounded-lg text-[11px] font-bold bg-slate-900 border border-slate-700 text-slate-300 hover:text-white"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Recorded Trials Table */}
                  <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2 space-y-1">
                    <div className="grid grid-cols-4 text-[10px] font-bold text-slate-400 pb-1 border-b border-slate-800">
                      <span>R₂ (Ω)</span>
                      <span>I_tot (A)</span>
                      <span>I₁+I₂ (A)</span>
                      <span className="text-right">Δ (A)</span>
                    </div>
                    {trials.length === 0 ? (
                      <div className="text-[11px] text-slate-400 py-2 text-center">
                        Click Record Trial or 5-Pt Sweep to plot data.
                      </div>
                    ) : (
                      trials.slice(-6).map((tr) => (
                        <div key={tr.id} className="grid grid-cols-4 text-[11px] font-mono tabular-nums text-slate-200">
                          <span>{tr.switch2Closed ? `${tr.r2Ohm.toFixed(1)}Ω` : 'Open'}</span>
                          <span className="text-amber-300">{tr.iTotalA.toFixed(2)}</span>
                          <span className="text-emerald-300">{tr.sumBranchA.toFixed(2)}</span>
                          <span className="text-right text-sky-300">{tr.residualA.toFixed(2)}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* ============================================================
            SKILL 2.B — CALCULATE UNKNOWN QUANTITY WITH UNITS
           ============================================================ */}
        {activeTab === '2.B' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">2.B · Computational Pathway</h3>
              <span className="text-[10px] font-mono text-amber-300">EK 11.7.A.2</span>
            </div>

            <div className="rounded-lg bg-sky-950/40 border border-sky-500/30 p-2.5 space-y-1">
              <div className="text-[11px] font-bold text-sky-100">{result.skill2B.headline}</div>
              <div className="text-[10px] font-mono text-amber-200">{result.skill2B.knownsLine}</div>
            </div>

            <div className="space-y-2">
              {result.skill2B.steps.map((st) => (
                <div key={st.stepNumber} className="rounded-lg bg-slate-950/85 border border-slate-800 p-2.5 space-y-1">
                  <div className="text-[11px] font-bold text-slate-200">
                    {st.stepNumber}. {st.title}
                  </div>
                  <div className="text-[11px] font-mono text-sky-200 bg-slate-900/90 px-2 py-1.5 rounded border border-sky-500/20">
                    {st.expression}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{st.note}</p>
                </div>
              ))}
            </div>

            <div className="rounded-lg bg-emerald-950/40 border border-emerald-500/35 px-3 py-2 flex items-center justify-between text-[11px]">
              <span className="font-bold text-emerald-300">{result.skill2B.finalAnswerLabel}</span>
              <span className="font-mono font-bold text-emerald-100 tabular-nums">
                {result.skill2B.finalAnswerValue}
              </span>
            </div>
          </div>
        )}

        {/* ============================================================
            SKILL 3.A — EXPERIMENTAL PROCEDURES
           ============================================================ */}
        {activeTab === '3.A' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">3.A · Experimental Procedure Design</h3>
              <span className="text-[10px] font-mono text-emerald-300">Ammeter Lab</span>
            </div>

            <div className="rounded-lg bg-slate-950/90 border border-sky-500/25 p-2.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>Scientific Question</span>
              </div>
              <p className="text-[11px] text-slate-200 leading-relaxed">{result.skill3A.scientificQuestion}</p>
              <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-800">
                <strong className="text-slate-300">Apparatus:</strong> {result.skill3A.apparatusSummary}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onApplyPreset({ mode: 'ammeter_lab', ammeterPlacement: 'series_valid', switch2Closed: true })}
                className="py-1.5 px-2 rounded-lg text-[11px] font-bold bg-sky-500/20 border border-sky-400/50 text-sky-100 hover:bg-sky-500/30"
              >
                Valid Series Setup
              </button>
              <button
                type="button"
                onClick={() => onApplyPreset({ mode: 'ammeter_lab', ammeterPlacement: 'parallel_short', switch2Closed: true })}
                className="py-1.5 px-2 rounded-lg text-[11px] font-bold bg-rose-500/20 border border-rose-400/50 text-rose-100 hover:bg-rose-500/30"
              >
                Test Parallel Fault
              </button>
            </div>

            <div className="space-y-2">
              {result.skill3A.steps.map((st) => (
                <div key={st.num} className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5 space-y-1">
                  <div className="text-[11px] font-bold text-amber-200">
                    Step {st.num}: {st.action}
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">{st.detail}</p>
                </div>
              ))}
            </div>

            <div className="rounded-lg bg-amber-950/35 border border-amber-400/30 p-2.5 text-[11px] text-amber-100 leading-relaxed">
              <strong className="text-amber-300">Error Check:</strong> {result.skill3A.errorAnalysis}
            </div>
          </div>
        )}

        {/* ============================================================
            SKILL 3.B — APPLY LAW / MODEL TO MAKE A CLAIM
           ============================================================ */}
        {activeTab === '3.B' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">3.B · Evaluate Junction-Rule Claims</h3>
              <span className="text-[10px] font-mono text-amber-300">Apply Law</span>
            </div>

            {result.skill3B.map((c) => {
              const choice = selectedClaims[c.id];
              const isCorrect = choice === c.verdict;
              return (
                <div key={c.id} className="rounded-lg bg-slate-950/85 border border-slate-800 p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold text-sky-300">{c.ekCode}</span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(c.presetPatch)}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-sky-200 hover:bg-sky-500/30"
                    >
                      {c.presetActionLabel}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-200 italic leading-relaxed">{c.claim}</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['Supported', 'Refuted'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSelectedClaims((prev) => ({ ...prev, [c.id]: opt }))}
                        className={`py-1.5 rounded text-[11px] font-bold border transition-colors ${
                          choice === opt
                            ? opt === c.verdict
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                              : 'bg-rose-500/25 border-rose-400 text-rose-100'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {opt === 'Supported' ? 'Support Claim' : 'Refute Claim'}
                      </button>
                    ))}
                  </div>
                  {choice && (
                    <div
                      className={`rounded p-2 text-[11px] leading-relaxed border ${
                        isCorrect
                          ? 'bg-emerald-950/45 border-emerald-500/40 text-emerald-100'
                          : 'bg-rose-950/45 border-rose-500/40 text-rose-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold mb-0.5">
                        {isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-400" />
                        )}
                        <span>
                          {isCorrect ? 'Correct!' : `Actually ${c.verdict}.`} ({c.verdict})
                        </span>
                      </div>
                      <p>{c.justification}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
