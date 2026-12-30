'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  GitCompare,
  Play,
  Scale,
  Sigma,
  XCircle,
} from 'lucide-react';
import {
  CLAIM_CARDS_52,
  COMPARISON_QUIZZES_52,
  DERIVATION_QUIZZES_52,
  MAX_WHEEL_RADIUS_M,
  SKETCH_CHALLENGES_52,
  TOTAL_WINDOW_52_S,
  buildComparisonRows52,
  buildRadiusProfile52,
  buildSymbolicDerivations52,
  buildTimeSeries52,
  type LinRot52Evaluation,
  type LinRot52Params,
  type LinRot52QuizQuestion,
} from '@/lib/physics/linear-rotational-5-2';

export interface LinRot52AnalysisPanelProps {
  params: LinRot52Params;
  evaluation: LinRot52Evaluation;
  onApplyPreset: (preset: Partial<LinRot52Params>) => void;
}

type AnalysisTab52 = '1C' | '2A' | '2C' | '3B';

function MiniQuizBox({
  questions,
  accentLabel,
}: {
  questions: LinRot52QuizQuestion[];
  accentLabel: string;
}) {
  const [qIdx, setQIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const q = questions[qIdx % questions.length];
  const isCorrect = selected === q.correctIndex;

  return (
    <div className="rounded-lg border border-emerald-500/25 bg-emerald-950/30 p-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
          {accentLabel} ({qIdx + 1}/{questions.length})
        </span>
        <button
          type="button"
          onClick={() => {
            setQIdx((i) => (i + 1) % questions.length);
            setSelected(null);
          }}
          className="text-[10px] font-mono text-emerald-400 hover:text-emerald-200 underline underline-offset-2"
        >
          Next Q
        </button>
      </div>
      <p className="text-[11.5px] leading-snug text-emerald-50/95">{q.prompt}</p>
      <div className="space-y-1.5">
        {q.options.map((opt, idx) => {
          const picked = selected === idx;
          const revealRight = selected !== null && idx === q.correctIndex;
          const revealWrong = picked && idx !== q.correctIndex;
          return (
            <button
              key={opt}
              type="button"
              onClick={() => setSelected(idx)}
              className={`w-full text-left px-2.5 py-1.5 rounded text-[11px] border transition-colors ${
                revealRight
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                  : revealWrong
                  ? 'bg-rose-500/20 border-rose-400 text-rose-100'
                  : 'bg-[var(--surface-elevated)]/80 border-emerald-500/20 text-emerald-100/85 hover:border-emerald-400/50'
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
      {selected !== null && (
        <div
          className={`text-[11px] leading-snug rounded p-2 border flex gap-2 items-start ${
            isCorrect
              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100'
              : 'bg-amber-500/15 border-amber-400/40 text-amber-100'
          }`}
        >
          {isCorrect ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
          )}
          <span>{q.explanation}</span>
        </div>
      )}
    </div>
  );
}

function SvgLineChart({
  title,
  yUnit,
  xLabel,
  xMax,
  cursorX,
  series,
}: {
  title: string;
  yUnit: string;
  xLabel: string;
  xMax: number;
  cursorX: number;
  series: Array<{
    label: string;
    color: string;
    points: Array<{ x: number; y: number }>;
  }>;
}) {
  const W = 296;
  const H = 104;
  const padL = 32;
  const padR = 10;
  const padT = 12;
  const padB = 20;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const allY = series.flatMap((s) => s.points.map((pt) => pt.y));
  const rawMin = Math.min(0, ...allY);
  const rawMax = Math.max(0.5, ...allY);
  const span = Math.max(0.5, rawMax - rawMin);
  const yMin = rawMin - span * 0.1;
  const yMax = rawMax + span * 0.12;

  const sx = (x: number) => padL + (Math.max(0, Math.min(xMax, x)) / Math.max(0.001, xMax)) * innerW;
  const sy = (y: number) => padT + innerH - ((y - yMin) / Math.max(0.001, yMax - yMin)) * innerH;

  const zeroY = sy(0);
  const curX = sx(cursorX);

  return (
    <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2">
      <div className="flex items-center justify-between mb-1 px-0.5">
        <span className="text-[10.5px] font-semibold text-emerald-100">{title}</span>
        <div className="flex items-center gap-2">
          {series.map((s) => (
            <span key={s.label} className="flex items-center gap-1 text-[9.5px] font-mono text-emerald-200/80">
              <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[104px] block">
        {/* Zero reference axis */}
        <line
          x1={padL}
          y1={zeroY}
          x2={W - padR}
          y2={zeroY}
          stroke="rgba(110,231,183,0.22)"
          strokeDasharray="3 3"
          strokeWidth={1}
        />
        {/* Outer frame axes */}
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="rgba(110,231,183,0.3)" strokeWidth={1} />
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="rgba(110,231,183,0.3)" strokeWidth={1} />

        {/* Data polylines */}
        {series.map((s) => {
          const d = s.points
            .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${sx(pt.x).toFixed(1)} ${sy(pt.y).toFixed(1)}`)
            .join(' ');
          return (
            <path
              key={s.label}
              d={d}
              fill="none"
              stroke={s.color}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          );
        })}

        {/* Synchronized live cursor */}
        <line
          x1={curX}
          y1={padT}
          x2={curX}
          y2={H - padB}
          stroke="#fbbf24"
          strokeWidth={1.3}
          strokeDasharray="2.5 2.5"
        />

        {/* Min/Max Y ticks */}
        <text x={padL - 4} y={padT + 4} textAnchor="end" fontSize={8.5} fill="#a7f3d0" fontFamily="monospace">
          {yMax.toFixed(1)}
        </text>
        <text x={padL - 4} y={H - padB} textAnchor="end" fontSize={8.5} fill="#6ee7b7" fontFamily="monospace">
          {yMin.toFixed(1)}
        </text>
        <text x={padL + 2} y={H - 5} fontSize={8.5} fill="#6ee7b7" fontFamily="monospace">
          0 ({yUnit})
        </text>
        <text x={W - padR} y={H - 5} textAnchor="end" fontSize={8.5} fill="#6ee7b7" fontFamily="monospace">
          {xLabel}
        </text>
      </svg>
    </div>
  );
}

export function LinRot52AnalysisPanel({
  params,
  evaluation,
  onApplyPreset,
}: LinRot52AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<AnalysisTab52>('1C');
  const [graphView, setGraphView] = useState<'radius' | 'time'>('radius');
  const [claimChoices, setClaimChoices] = useState<Record<string, 'supported' | 'refuted'>>({});

  const timeSeries = useMemo(() => buildTimeSeries52(params, 60), [params]);
  const radiusProfile = useMemo(() => buildRadiusProfile52(params, 32), [params]);
  const derivationSteps = useMemo(
    () => buildSymbolicDerivations52(params, evaluation),
    [params, evaluation],
  );
  const comparisonRows = useMemo(
    () => buildComparisonRows52(params, evaluation),
    [params, evaluation],
  );

  const tabs: Array<{ id: AnalysisTab52; label: string; sub: string; icon: React.ReactNode }> = [
    { id: '1C', label: '1.C', sub: 'Graphs', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: '2A', label: '2.A', sub: 'Derive', icon: <Sigma className="w-3.5 h-3.5" /> },
    { id: '2C', label: '2.C', sub: 'Compare', icon: <GitCompare className="w-3.5 h-3.5" /> },
    { id: '3B', label: '3.B', sub: 'Claims', icon: <Scale className="w-3.5 h-3.5" /> },
  ];

  return (
    <aside
      data-testid="linrot52-analysis-panel"
      className="fixed right-4 top-[68px] bottom-14 w-[348px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/92 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
    >
      {/* CED Suggested Skills Tab Header */}
      <div className="px-3 pt-2.5 pb-2 border-b border-emerald-500/20 bg-emerald-950/35">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-emerald-300/90">
            AP Physics C • Topic 5.2 Skills
          </span>
          <span className="text-[10px] font-mono text-emerald-400/80">
            CED 1.C • 2.A • 2.C • 3.B
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                data-testid={`linrot52-tab-${t.id}`}
                onClick={() => setActiveTab(t.id)}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg border text-center transition-colors ${
                  active
                    ? 'bg-emerald-500/22 border-emerald-400 text-emerald-100 shadow-sm'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-300/75 hover:border-emerald-400/45 hover:text-emerald-100'
                }`}
              >
                <div className="flex items-center gap-1 text-[11px] font-mono font-bold">
                  {t.icon}
                  <span>{t.label}</span>
                </div>
                <span className="text-[9.5px] opacity-80 leading-none mt-0.5">{t.sub}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Tab Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* ================= TAB 1.C: QUALITATIVE GRAPHS ================= */}
        {activeTab === '1C' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-emerald-100">
                Qualitative Graph Models
              </span>
              <div className="flex rounded-lg border border-emerald-500/25 overflow-hidden text-[10px] font-mono">
                <button
                  type="button"
                  onClick={() => setGraphView('radius')}
                  className={`px-2 py-1 ${
                    graphView === 'radius'
                      ? 'bg-emerald-500/25 text-emerald-100'
                      : 'bg-[var(--surface-canvas)] text-emerald-300/70'
                  }`}
                >
                  vs. Radius r
                </button>
                <button
                  type="button"
                  onClick={() => setGraphView('time')}
                  className={`px-2 py-1 ${
                    graphView === 'time'
                      ? 'bg-emerald-500/25 text-emerald-100'
                      : 'bg-[var(--surface-canvas)] text-emerald-300/70'
                  }`}
                >
                  vs. Time t
                </button>
              </div>
            </div>

            {graphView === 'radius' ? (
              <div className="space-y-2.5">
                <SvgLineChart
                  title="Linear Speed v(r) = r·ω  vs.  Angular ω(r)"
                  yUnit="m/s | rad/s"
                  xLabel={`r (0 → ${MAX_WHEEL_RADIUS_M.toFixed(1)} m)`}
                  xMax={MAX_WHEEL_RADIUS_M}
                  cursorX={params.radiusM}
                  series={[
                    {
                      label: 'v(r)',
                      color: '#38bdf8',
                      points: radiusProfile.map((s) => ({ x: s.rM, y: s.vMS })),
                    },
                    {
                      label: 'ω(r) flat',
                      color: '#34d399',
                      points: radiusProfile.map((s) => ({ x: s.rM, y: s.omegaRadS })),
                    },
                  ]}
                />
                <SvgLineChart
                  title="Accelerations vs. Radius: a_T = rα & a_c = rω²"
                  yUnit="m/s²"
                  xLabel={`r (0 → ${MAX_WHEEL_RADIUS_M.toFixed(1)} m)`}
                  xMax={MAX_WHEEL_RADIUS_M}
                  cursorX={params.radiusM}
                  series={[
                    {
                      label: 'a_T(r)',
                      color: '#fbbf24',
                      points: radiusProfile.map((s) => ({ x: s.rM, y: s.aTMS2 })),
                    },
                    {
                      label: 'a_c(r)',
                      color: '#f43f5e',
                      points: radiusProfile.map((s) => ({ x: s.rM, y: s.aCMS2 })),
                    },
                  ]}
                />
                <p className="text-[11px] text-emerald-200/80 leading-snug">
                  Notice how <span className="text-emerald-300 font-mono">ω(r)</span> is flat across
                  the entire rigid disk (EK 5.2.A.3), while{' '}
                  <span className="text-sky-300 font-mono">v(r)</span>,{' '}
                  <span className="text-amber-300 font-mono">a_T(r)</span>, and{' '}
                  <span className="text-rose-300 font-mono">a_c(r)</span> are straight lines through
                  the origin!
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                <SvgLineChart
                  title={
                    params.mode === 'multi_radius'
                      ? 'Probe Speeds v₁(t), v₂(t), v₃(t)'
                      : 'Arc Length Δs(t) & Linear Speed v(t)'
                  }
                  yUnit="m | m/s"
                  xLabel={`t (0 → ${TOTAL_WINDOW_52_S}s)`}
                  xMax={TOTAL_WINDOW_52_S}
                  cursorX={evaluation.timeS}
                  series={
                    params.mode === 'multi_radius'
                      ? [
                          {
                            label: 'v₁',
                            color: '#38bdf8',
                            points: timeSeries.map((s) => ({ x: s.t, y: s.v1MS })),
                          },
                          {
                            label: 'v₂',
                            color: '#fbbf24',
                            points: timeSeries.map((s) => ({ x: s.t, y: s.v2MS })),
                          },
                          {
                            label: 'v₃',
                            color: '#34d399',
                            points: timeSeries.map((s) => ({ x: s.t, y: s.v3MS })),
                          },
                        ]
                      : [
                          {
                            label: 'Δs(t)',
                            color: '#34d399',
                            points: timeSeries.map((s) => ({ x: s.t, y: s.sM })),
                          },
                          {
                            label: 'v(t)',
                            color: '#38bdf8',
                            points: timeSeries.map((s) => ({ x: s.t, y: s.vMS })),
                          },
                        ]
                  }
                />
                <SvgLineChart
                  title="Linear Acceleration Components vs. Time"
                  yUnit="m/s²"
                  xLabel={`t (0 → ${TOTAL_WINDOW_52_S}s)`}
                  xMax={TOTAL_WINDOW_52_S}
                  cursorX={evaluation.timeS}
                  series={[
                    {
                      label: 'a_T(t)',
                      color: '#fbbf24',
                      points: timeSeries.map((s) => ({ x: s.t, y: s.aTMS2 })),
                    },
                    {
                      label: 'a_c(t)',
                      color: '#f43f5e',
                      points: timeSeries.map((s) => ({ x: s.t, y: s.aCMS2 })),
                    },
                    {
                      label: '|a_net|',
                      color: '#c084fc',
                      points: timeSeries.map((s) => ({ x: s.t, y: s.aNetMS2 })),
                    },
                  ]}
                />
              </div>
            )}

            <MiniQuizBox questions={SKETCH_CHALLENGES_52} accentLabel="Skill 1.C Sketch Check" />
          </>
        )}

        {/* ================= TAB 2.A: SYMBOLIC DERIVATION ================= */}
        {activeTab === '2A' && (
          <>
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-emerald-100">
                Calculus Derivation Pathway (EK 5.2.A.1 → 5.2.A.3)
              </div>
              {derivationSteps.map((st) => (
                <div
                  key={st.step}
                  className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-1"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                      {st.step}
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-100">{st.title}</span>
                  </div>
                  <div className="font-mono text-[11.5px] text-emerald-300 bg-emerald-950/45 rounded px-2 py-1 border border-emerald-500/15">
                    {st.formula}
                  </div>
                  <div className="font-mono text-[10.5px] text-sky-200/95 tabular-nums">
                    {st.substitution}
                  </div>
                  <p className="text-[10.5px] text-emerald-100/75 leading-snug">{st.explanation}</p>
                </div>
              ))}
            </div>
            <MiniQuizBox questions={DERIVATION_QUIZZES_52} accentLabel="Skill 2.A Derivation Check" />
          </>
        )}

        {/* ================= TAB 2.C: QUANTITATIVE COMPARISON ================= */}
        {activeTab === '2C' && (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-emerald-100">
                  {params.mode === 'coupled_pulleys'
                    ? 'Pulley 1 vs. Pulley 2 (Shared Belt)'
                    : 'Inner vs. Outer Point (Same Rigid Body)'}
                </span>
              </div>

              <div className="rounded-lg border border-emerald-500/20 overflow-hidden bg-[var(--surface-elevated)]">
                <div className="grid grid-cols-[1.2fr_0.9fr_0.9fr_0.95fr] gap-1 px-2 py-1.5 bg-emerald-950/55 border-b border-emerald-500/20 text-[9.5px] font-mono text-emerald-300 uppercase">
                  <span>Quantity</span>
                  <span className="text-right">
                    {params.mode === 'coupled_pulleys' ? 'P1' : 'Inner'}
                  </span>
                  <span className="text-right">
                    {params.mode === 'coupled_pulleys' ? 'P2' : 'Outer'}
                  </span>
                  <span className="text-right">Ratio</span>
                </div>
                <div className="divide-y divide-emerald-500/15">
                  {comparisonRows.map((row) => (
                    <div
                      key={row.quantity}
                      className="grid grid-cols-[1.2fr_0.9fr_0.9fr_0.95fr] gap-1 px-2 py-1.5 items-center text-[10.5px]"
                    >
                      <div>
                        <div className="font-medium text-emerald-50 leading-tight">{row.symbol}</div>
                        <div className="text-[9px] text-emerald-300/70">{row.quantity}</div>
                      </div>
                      <div className="text-right font-mono tabular-nums text-sky-200">
                        {row.leftValue.toFixed(2)}
                      </div>
                      <div className="text-right font-mono tabular-nums text-emerald-200">
                        {row.rightValue.toFixed(2)}
                      </div>
                      <div className="text-right">
                        <span
                          className={`inline-block px-1.5 py-0.5 rounded font-mono text-[9.5px] ${
                            row.verdict === 'equal'
                              ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35'
                              : 'bg-amber-500/18 text-amber-200 border border-amber-400/35'
                          }`}
                        >
                          {row.ratioText}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <p className="text-[10.5px] text-emerald-200/80 leading-snug">
                {params.mode === 'coupled_pulleys'
                  ? 'Shared belt forces equal linear |Δs|, |v|, |a_T| (1.00×), while angular |ω|, |α| and rim a_c scale by R₁/R₂.'
                  : 'Shared rigid frame forces equal angular |ω| and |α| (1.00×, EK 5.2.A.3), while linear |Δs|, |v|, |a_T|, and a_c scale proportionally with radius r.'}
              </p>
            </div>
            <MiniQuizBox questions={COMPARISON_QUIZZES_52} accentLabel="Skill 2.C Ratio Check" />
          </>
        )}

        {/* ================= TAB 3.B: CLAIM & EVIDENCE ================= */}
        {activeTab === '3B' && (
          <div className="space-y-2.5">
            <div className="text-[11px] font-semibold text-emerald-100">
              Evaluate Claims Using Topic 5.2 Laws
            </div>
            {CLAIM_CARDS_52.map((card) => {
              const userChoice = claimChoices[card.id];
              const isCorrect = userChoice === card.verdict;
              return (
                <div
                  key={card.id}
                  className="rounded-lg border border-emerald-500/22 bg-[var(--surface-elevated)] p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-200">
                      {card.ekCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(card.preset)}
                      className="flex items-center gap-1 text-[10px] font-mono text-sky-300 hover:text-sky-100"
                    >
                      <Play className="w-3 h-3" />
                      Test in 3D Lab
                    </button>
                  </div>
                  <div className="text-[11.5px] font-semibold text-emerald-50">{card.title}</div>
                  <p className="text-[11px] italic text-emerald-100/85 leading-snug">
                    {card.claim}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setClaimChoices((prev) => ({ ...prev, [card.id]: 'supported' }))
                      }
                      className={`py-1 rounded text-[10.5px] font-mono border transition-colors ${
                        userChoice === 'supported'
                          ? card.verdict === 'supported'
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                            : 'bg-rose-500/25 border-rose-400 text-rose-100'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/45'
                      }`}
                    >
                      Supported
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setClaimChoices((prev) => ({ ...prev, [card.id]: 'refuted' }))
                      }
                      className={`py-1 rounded text-[10.5px] font-mono border transition-colors ${
                        userChoice === 'refuted'
                          ? card.verdict === 'refuted'
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                            : 'bg-rose-500/25 border-rose-400 text-rose-100'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/45'
                      }`}
                    >
                      Refuted
                    </button>
                  </div>
                  {userChoice && (
                    <div
                      className={`text-[10.5px] leading-snug rounded p-2 border ${
                        isCorrect
                          ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-100'
                          : 'bg-amber-500/15 border-amber-400/35 text-amber-100'
                      }`}
                    >
                      {card.reasoning}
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
