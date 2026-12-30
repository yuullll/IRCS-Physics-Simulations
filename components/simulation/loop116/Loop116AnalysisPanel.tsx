'use client';

import React, { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  GitBranch,
  Scale,
  Sigma,
  XCircle,
} from 'lucide-react';
import type {
  KirchhoffLoop116Params,
  KirchhoffLoop116Result,
} from '@/lib/physics/kirchhoff-loop-11-6';
import { formatSignedV } from '@/lib/physics/kirchhoff-loop-11-6';

type SkillTab = '1.C' | '2.A' | '2.C' | '3.B';

interface Loop116AnalysisPanelProps {
  params: KirchhoffLoop116Params;
  result: KirchhoffLoop116Result;
  onApplyPreset: (patch: Partial<KirchhoffLoop116Params>) => void;
}

const SKILL_TABS: Array<{ id: SkillTab; label: string; icon: React.ReactNode }> = [
  { id: '1.C', label: '1.C', icon: <Activity className="w-3.5 h-3.5" /> },
  { id: '2.A', label: '2.A', icon: <Sigma className="w-3.5 h-3.5" /> },
  { id: '2.C', label: '2.C', icon: <GitBranch className="w-3.5 h-3.5" /> },
  { id: '3.B', label: '3.B', icon: <Scale className="w-3.5 h-3.5" /> },
];

export function Loop116AnalysisPanel({
  params,
  result,
  onApplyPreset,
}: Loop116AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<SkillTab>('1.C');
  const [claimChoices, setClaimChoices] = useState<Record<string, boolean>>({});

  const walk = result.activeWalk;
  const vMinPlot = Math.min(0, Math.floor(walk.vMin - 1.5));
  const vMaxPlot = Math.max(4, Math.ceil(walk.vMax + 1.5));
  const vRange = Math.max(1, vMaxPlot - vMinPlot);

  // SVG V(s) Graph coordinates (EK 11.6.A.2.ii)
  const svgW = 310;
  const svgH = 148;
  const padL = 36;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const mapX = (s: number) => padL + Math.max(0, Math.min(1, s)) * plotW;
  const mapY = (v: number) => padT + (1 - (v - vMinPlot) / vRange) * plotH;

  const polylinePts = walk.profile.map((pt) => `${mapX(pt.s).toFixed(1)},${mapY(pt.v).toFixed(1)}`).join(' ');
  const zeroY = mapY(0);
  const probeX = mapX(params.probePosition);
  const probeY = mapY(walk.probeV);

  const nonWireSteps = walk.steps.filter((st) => st.kind !== 'wire');

  return (
    <aside
      aria-label="AP Physics C Topic 11.6 Skills Panel"
      className="fixed top-[68px] right-4 bottom-14 w-[352px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden"
    >
      {/* Panel Header */}
      <div className="px-3.5 py-2.5 border-b border-sky-500/20 bg-[var(--surface-elevated)]">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
            AP Physics C · Topic 11.6 Skills
          </span>
          <span className="text-[10px] font-mono text-amber-300 font-semibold">LO 11.6.A</span>
        </div>

        {/* Exact 4 Suggested Skills Tabs from CED p. 75: 1.C, 2.A, 2.C, 3.B */}
        <div className="grid grid-cols-4 gap-1 mt-2">
          {SKILL_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-sky-500/25 border-sky-400/70 text-sky-100'
                    : 'bg-slate-900/75 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-600'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 custom-scrollbar">
        {/* SKILL 1.C: Qualitative & Quantitative V(s) Graph (EK 11.6.A.2.ii) */}
        {activeTab === '1.C' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-100">1.C · Electric Potential V(s) Graph</span>
              <span className="text-[10px] font-mono text-amber-300">EK 11.6.A.2.ii</span>
            </div>

            <div className="rounded-lg bg-slate-950/90 border border-sky-500/25 p-2.5">
              <div className="flex items-center justify-between text-[10px] mb-1">
                <span className="text-sky-300 font-semibold">Potential V (V) vs. Loop Position s</span>
                <span className="font-mono text-emerald-300 font-bold">
                  ΣΔV = {walk.sumDeltaV.toFixed(2)} V
                </span>
              </div>

              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-[148px] block"
                role="img"
                aria-label="Electric potential versus position around closed loop graph"
              >
                {/* Horizontal grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                  const y = padT + frac * plotH;
                  return (
                    <line
                      key={frac}
                      x1={padL}
                      y1={y}
                      x2={svgW - padR}
                      y2={y}
                      stroke="#1e293b"
                      strokeWidth="1"
                    />
                  );
                })}

                {/* 0 V dashed reference line */}
                {zeroY >= padT && zeroY <= padT + plotH && (
                  <line
                    x1={padL}
                    y1={zeroY}
                    x2={svgW - padR}
                    y2={zeroY}
                    stroke="#475569"
                    strokeWidth="1.2"
                    strokeDasharray="4 3"
                  />
                )}

                {/* Axes */}
                <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#64748b" strokeWidth="1.2" />
                <line
                  x1={padL}
                  y1={padT + plotH}
                  x2={svgW - padR}
                  y2={padT + plotH}
                  stroke="#64748b"
                  strokeWidth="1.2"
                />

                {/* Y-axis ticks */}
                <text x={padL - 4} y={padT + 4} textAnchor="end" fill="#7dd3fc" fontSize="9" fontFamily="monospace">
                  {vMaxPlot}V
                </text>
                <text
                  x={padL - 4}
                  y={padT + plotH}
                  textAnchor="end"
                  fill="#94a3b8"
                  fontSize="9"
                  fontFamily="monospace"
                >
                  {vMinPlot}V
                </text>

                {/* Color-coded step segments */}
                {walk.steps.map((st) => (
                  <line
                    key={st.id}
                    x1={mapX(st.sStart)}
                    y1={mapY(st.vStart)}
                    x2={mapX(st.sEnd)}
                    y2={mapY(st.vEnd)}
                    stroke={st.accentHex}
                    strokeWidth={st.kind === 'wire' ? 2.2 : 3.2}
                    strokeLinecap="round"
                  />
                ))}

                {/* Subtle full polyline glow */}
                <polyline
                  points={polylinePts}
                  fill="none"
                  stroke="#fef08a"
                  strokeOpacity="0.22"
                  strokeWidth="5"
                  strokeLinejoin="round"
                />

                {/* Start & End return markers proving V(0) = V(1) */}
                <circle cx={mapX(0)} cy={mapY(walk.profile[0]?.v ?? 0)} r="3.4" fill="#34d399" />
                <circle
                  cx={mapX(1)}
                  cy={mapY(walk.profile[walk.profile.length - 1]?.v ?? 0)}
                  r="3.4"
                  fill="#34d399"
                />

                {/* Live Probe Marker */}
                <line
                  x1={probeX}
                  y1={padT}
                  x2={probeX}
                  y2={padT + plotH}
                  stroke="#fbbf24"
                  strokeOpacity="0.45"
                  strokeDasharray="3 3"
                />
                <circle cx={probeX} cy={probeY} r="4.8" fill="#fbbf24" stroke="#071122" strokeWidth="1.5" />

                {/* X-axis label */}
                <text x={padL} y={svgH - 7} fill="#94a3b8" fontSize="9" fontFamily="monospace">
                  Start (s=0)
                </text>
                <text
                  x={(padL + svgW - padR) / 2}
                  y={svgH - 7}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize="9.5"
                  fontWeight="600"
                >
                  Position Around Loop s
                </text>
                <text x={svgW - padR} y={svgH - 7} textAnchor="end" fill="#34d399" fontSize="9" fontFamily="monospace">
                  Return (s=1)
                </text>
              </svg>

              <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-300 border-t border-slate-800/80 pt-1.5">
                <span>Probe @ {walk.probeActiveLabel}</span>
                <span className="font-mono text-amber-300 font-bold">
                  V = {walk.probeV.toFixed(2)} V
                </span>
              </div>
            </div>

            {/* Element-by-Element Loop Ledger */}
            <div className="rounded-lg bg-slate-950/85 border border-sky-500/20 p-2.5 space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Closed-Loop Potential Ledger (ΣΔV = 0)
              </div>
              <div className="space-y-1">
                {nonWireSteps.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between text-[11px] py-1 px-2 rounded bg-slate-900/75 border border-slate-800/80"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: st.accentHex }}
                      />
                      <span className="text-slate-200 truncate">{st.label}</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono shrink-0 tabular-nums">
                      <span className="text-[10px] text-slate-400">{st.symbolicTerm}</span>
                      <span
                        className={`font-bold ${
                          st.deltaV > 0.001
                            ? 'text-amber-300'
                            : st.deltaV < -0.001
                              ? 'text-rose-300'
                              : 'text-slate-300'
                        }`}
                      >
                        {formatSignedV(st.deltaV)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between pt-1.5 border-t border-slate-800 text-[11px] font-mono">
                <span className="text-sky-300 font-bold">Total Loop Sum ΣΔV</span>
                <span className="text-emerald-300 font-extrabold tabular-nums">
                  {walk.sumDeltaV.toFixed(2)} V
                </span>
              </div>
            </div>
          </div>
        )}

        {/* SKILL 2.A: Symbolic Derivation Pathway */}
        {activeTab === '2.A' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-100">2.A · Symbolic Derivation</span>
              <span className="text-[10px] font-mono text-amber-300">EK 11.6.A.2.i</span>
            </div>

            <div className="rounded-lg bg-sky-500/10 border border-sky-400/35 p-2.5">
              <div className="text-[11px] font-bold text-sky-200">{result.skill2ATitle}</div>
              <div className="text-[10.5px] font-mono text-amber-300 mt-1">{walk.loopEquationText}</div>
            </div>

            <div className="space-y-2">
              {result.skill2ASteps.map((st) => (
                <div
                  key={st.stepNumber}
                  className="rounded-lg bg-slate-950/85 border border-slate-800 p-2.5 space-y-1"
                >
                  <div className="text-[11px] font-bold text-slate-200">
                    {st.stepNumber}. {st.title}
                  </div>
                  <div className="text-[11px] font-mono text-sky-300 bg-slate-900/80 px-2 py-1 rounded border border-slate-800">
                    {st.expression}
                  </div>
                  <div className="text-[10.5px] text-slate-400 leading-snug">{st.detail}</div>
                </div>
              ))}
            </div>

            <div className="rounded-lg bg-emerald-500/10 border border-emerald-400/40 px-3 py-2 flex items-center justify-between">
              <span className="text-[11px] font-bold text-emerald-300">Verified</span>
              <span className="text-[11px] font-mono font-bold text-emerald-200 tabular-nums">
                {result.skill2AFinalResult}
              </span>
            </div>
          </div>
        )}

        {/* SKILL 2.C: Compare Physical Quantities Across Scenarios / Locations */}
        {activeTab === '2.C' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-100">2.C · Compare Locations &amp; Cases</span>
              <span className="text-[10px] font-mono text-amber-300">LO 11.6.A</span>
            </div>

            <div className="text-[11px] font-semibold text-sky-200">{result.skill2CTitle}</div>

            <div className="rounded-lg bg-slate-950/90 border border-sky-500/20 overflow-hidden">
              <div className="grid grid-cols-3 gap-1 px-2.5 py-2 bg-slate-900/90 border-b border-slate-800 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <span>Quantity</span>
                <span className="text-sky-300">{result.skill2CColA}</span>
                <span className="text-amber-300">{result.skill2CColB}</span>
              </div>
              <div className="divide-y divide-slate-800/80">
                {result.skill2CRows.map((row) => (
                  <div key={row.label} className="p-2.5 space-y-1">
                    <div className="grid grid-cols-3 gap-1 text-[11px] items-center">
                      <span className="text-slate-300 font-semibold">{row.label}</span>
                      <span className="font-mono text-sky-200 font-bold tabular-nums">{row.valueA}</span>
                      <span className="font-mono text-amber-200 font-bold tabular-nums">{row.valueB}</span>
                    </div>
                    <div className="text-[10px] text-slate-400">{row.comparison}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SKILL 3.B: Apply Appropriate Law / Model to Make a Claim */}
        {activeTab === '3.B' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-100">3.B · Evaluate Loop-Rule Claims</span>
              <span className="text-[10px] font-mono text-amber-300">Apply Law / Model</span>
            </div>

            <div className="space-y-2.5">
              {result.skill3BClaims.map((claim) => {
                const chosen = claimChoices[claim.id];
                const answered = chosen !== undefined;
                const isCorrect = answered && chosen === claim.isTrue;
                return (
                  <div
                    key={claim.id}
                    className="rounded-lg bg-slate-950/90 border border-sky-500/20 p-2.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-bold text-sky-300">{claim.ekCode}</span>
                      <button
                        type="button"
                        onClick={() => onApplyPreset(claim.presetPatch)}
                        className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/45 text-[10px] font-bold text-sky-100 transition-colors whitespace-nowrap"
                      >
                        {claim.actionLabel}
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-200 italic leading-snug">
                      &ldquo;{claim.statement}&rdquo;
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setClaimChoices((prev) => ({ ...prev, [claim.id]: true }))}
                        className={`py-1.5 rounded-md text-[11px] font-bold border transition-colors ${
                          chosen === true
                            ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        Support Claim
                      </button>
                      <button
                        type="button"
                        onClick={() => setClaimChoices((prev) => ({ ...prev, [claim.id]: false }))}
                        className={`py-1.5 rounded-md text-[11px] font-bold border transition-colors ${
                          chosen === false
                            ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        Refute Claim
                      </button>
                    </div>
                    {answered && (
                      <div
                        className={`rounded-md p-2 text-[10.5px] leading-snug border flex items-start gap-1.5 ${
                          isCorrect
                            ? 'bg-emerald-500/12 border-emerald-400/45 text-emerald-200'
                            : 'bg-rose-500/12 border-rose-400/45 text-rose-200'
                        }`}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                        )}
                        <span>{claim.explanation}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
