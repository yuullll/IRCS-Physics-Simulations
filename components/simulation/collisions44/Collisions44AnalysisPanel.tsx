'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Calculator,
  TrendingUp,
  ShieldCheck,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  FlaskConical,
  Flame,
} from 'lucide-react';
import {
  CALCULATION_QUIZZES_44,
  CLAIM_CARDS_44,
  Collisions44ChartKind,
  Collisions44Evaluation,
  Collisions44Params,
  Collisions44TrialPoint,
  SCALING_QUIZZES_44,
  buildCalculationSteps44,
  buildCollisionsChart44,
  buildEnergyBarModel44,
  buildScalingRows44,
} from '@/lib/physics/elastic-inelastic-4-4';

export type Collisions44Tab = '1A' | '2B' | '2D' | '3C';

interface Collisions44AnalysisPanelProps {
  params: Collisions44Params;
  evaluation: Collisions44Evaluation;
  activeTab: Collisions44Tab;
  onChangeTab: (tab: Collisions44Tab) => void;
  trials: Collisions44TrialPoint[];
  onPlotCurrentTrial: () => void;
  onClearTrials: () => void;
  onApplyPreset: (preset: Partial<Collisions44Params>) => void;
}

export const Collisions44AnalysisPanel: React.FC<Collisions44AnalysisPanelProps> = ({
  params,
  evaluation,
  activeTab,
  onChangeTab,
  trials,
  onPlotCurrentTrial,
  onClearTrials,
  onApplyPreset,
}) => {
  const [chartKind, setChartKind] = useState<Collisions44ChartKind>('energy_time');
  const [calcAnswers, setCalcAnswers] = useState<Record<string, number>>({});
  const [scaleAnswers, setScaleAnswers] = useState<Record<string, number>>({});
  const [claimAnswers, setClaimAnswers] = useState<Record<string, boolean>>({});

  const barModel = useMemo(() => buildEnergyBarModel44(evaluation), [evaluation]);
  const chart = useMemo(
    () => buildCollisionsChart44(params, evaluation, chartKind),
    [params, evaluation, chartKind],
  );
  const calcSteps = useMemo(
    () => buildCalculationSteps44(params, evaluation),
    [params, evaluation],
  );
  const scalingRows = useMemo(
    () => buildScalingRows44(params, evaluation),
    [params, evaluation],
  );

  const visibleTrials = useMemo(
    () => trials.filter(tr => tr.mode === params.mode),
    [trials, params.mode],
  );

  // SVG Chart coordinate mapping
  const W = 308;
  const H = 162;
  const padL = 38;
  const padR = 12;
  const padT = 14;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toX = (val: number) =>
    padL + ((val - chart.xMin) / Math.max(1e-6, chart.xMax - chart.xMin)) * plotW;
  const toY = (val: number) =>
    padT + (1 - (val - chart.yMin) / Math.max(1e-6, chart.yMax - chart.yMin)) * plotH;
  const clampPx = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

  const calcScore = CALCULATION_QUIZZES_44.filter(
    q => calcAnswers[q.id] === q.correctIndex,
  ).length;
  const scaleScore = SCALING_QUIZZES_44.filter(
    q => scaleAnswers[q.id] === q.correctIndex,
  ).length;
  const claimScore = CLAIM_CARDS_44.filter(
    c => claimAnswers[c.id] === c.isTrue,
  ).length;

  const tabs: Array<{ id: Collisions44Tab; label: string; icon: React.ReactNode }> = [
    { id: '1A', label: '1.A', icon: <BarChart3 className="w-3 h-3" /> },
    { id: '2B', label: '2.B', icon: <Calculator className="w-3 h-3" /> },
    { id: '2D', label: '2.D', icon: <TrendingUp className="w-3 h-3" /> },
    { id: '3C', label: '3.C', icon: <ShieldCheck className="w-3 h-3" /> },
  ];

  const tr = evaluation.track;
  const bp = evaluation.ballistic;

  return (
    <aside
      data-testid="collisions44-analysis-panel"
      className="fixed right-3 top-[68px] z-20 w-[348px] max-h-[calc(100vh-146px)] bg-[var(--surface-elevated)]/92 border border-emerald-500/25 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-200"
    >
      {/* Header + 4 CED Suggested Skills Tabs (1.A, 2.B, 2.D, 3.C) */}
      <div className="px-3 pt-2.5 pb-2 border-b border-emerald-500/20 bg-emerald-950/30">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
            Suggested Skills · Topic 4.4
          </span>
          <span className="text-[10px] font-mono text-slate-400">LO 4.4.A · CED p. 87</span>
        </div>
        <div className="grid grid-cols-4 gap-1 bg-slate-950/80 p-1 rounded-xl border border-emerald-500/20">
          {tabs.map(t => (
            <button
              key={t.id}
              type="button"
              data-testid={`collisions44-tab-${t.id}`}
              onClick={() => onChangeTab(t.id)}
              className={`py-1.5 rounded-lg text-[10.5px] font-mono font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                activeTab === t.id
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-emerald-200 hover:bg-white/5'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {/* ================================================================= */}
        {/* TAB 1.A — DIAGRAMS, BAR CHARTS & QUANTITATIVE CURVES              */}
        {/* ================================================================= */}
        {activeTab === '1A' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase text-emerald-300 font-bold">
                1.A · Energy &amp; Momentum Charts
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onPlotCurrentTrial}
                  className="px-2 py-0.5 rounded-md bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-[10px] font-mono flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Log</span>
                </button>
                {visibleTrials.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearTrials}
                    className="p-1 rounded-md bg-white/5 hover:bg-rose-500/20 border border-white/10 text-slate-400 hover:text-rose-300 cursor-pointer"
                    title="Clear plotted trials"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* Before vs After Kinetic Energy Bar Chart */}
            <div className="p-2.5 rounded-xl bg-slate-950/85 border border-white/10 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="text-slate-300 font-semibold">{barModel.title}</span>
                <span className="text-slate-400">Before / After</span>
              </div>
              <div className="space-y-1.5">
                {barModel.energyBars.map(item => {
                  const pctBefore = Math.min(100, (item.before / barModel.maxEnergyJ) * 100);
                  const pctAfter = Math.min(100, (item.after / barModel.maxEnergyJ) * 100);
                  return (
                    <div key={item.label} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                        <span className="font-bold" style={{ color: item.color }}>
                          {item.label}
                        </span>
                        <span className="text-slate-300">
                          {item.before.toFixed(1)} →{' '}
                          <strong className="text-white">{item.after.toFixed(1)}</strong> {item.unit}
                        </span>
                      </div>
                      <div className="space-y-0.5">
                        <div className="h-1.5 w-full rounded bg-slate-800/90 overflow-hidden">
                          <div
                            className="h-full rounded opacity-45"
                            style={{ width: `${pctBefore}%`, backgroundColor: item.color }}
                          />
                        </div>
                        <div className="h-2 w-full rounded bg-slate-800/90 overflow-hidden">
                          <div
                            className="h-full rounded"
                            style={{ width: `${pctAfter}%`, backgroundColor: item.color }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Curve selector + Live SVG Plot */}
            <div className="p-2.5 rounded-xl bg-slate-950/85 border border-white/10 space-y-2">
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'energy_time', label: 'K(t) & E_nc' },
                    { id: 'ke_vs_e', label: 'K_f vs e' },
                    { id: 'momentum_time', label: 'p(t) Check' },
                  ] as Array<{ id: Collisions44ChartKind; label: string }>
                ).map(btn => (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setChartKind(btn.id)}
                    className={`py-1 rounded-lg border text-[10px] font-mono cursor-pointer ${
                      chartKind === btn.id
                        ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200 font-bold'
                        : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>

              <div className="text-[10px] font-mono text-slate-300">{chart.title}</div>

              <svg
                viewBox={`0 0 ${W} ${H}`}
                className="w-full h-[156px] rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/15"
              >
                {/* Grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map(frac => {
                  const gy = padT + frac * plotH;
                  const val = chart.yMax - frac * (chart.yMax - chart.yMin);
                  return (
                    <g key={frac}>
                      <line
                        x1={padL}
                        y1={gy}
                        x2={W - padR}
                        y2={gy}
                        stroke="rgba(148,163,184,0.14)"
                        strokeWidth={1}
                      />
                      <text
                        x={padL - 5}
                        y={gy + 3}
                        textAnchor="end"
                        fill="#94a3b8"
                        fontSize="8.5"
                        fontFamily="ui-monospace, monospace"
                      >
                        {val.toFixed(0)}
                      </text>
                    </g>
                  );
                })}

                {/* Axes */}
                <line
                  x1={padL}
                  y1={H - padB}
                  x2={W - padR}
                  y2={H - padB}
                  stroke="#475569"
                  strokeWidth={1.2}
                />
                <line
                  x1={padL}
                  y1={padT}
                  x2={padL}
                  y2={H - padB}
                  stroke="#475569"
                  strokeWidth={1.2}
                />

                {/* Data Series */}
                {chart.series.map(s => {
                  const pts = s.points
                    .map(
                      pt =>
                        `${toX(pt.x).toFixed(1)},${clampPx(toY(pt.y), padT, H - padB).toFixed(1)}`,
                    )
                    .join(' ');
                  return (
                    <polyline
                      key={s.name}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={s.dashed ? 1.5 : 2}
                      strokeDasharray={s.dashed ? '4 3' : undefined}
                      points={pts}
                    />
                  );
                })}

                {/* Logged Trial Markers */}
                {visibleTrials.map(trPt => {
                  const px =
                    chartKind === 'ke_vs_e' ? toX(trPt.restitution) : toX(trPt.timeS);
                  const py =
                    chartKind === 'ke_vs_e'
                      ? toY(trPt.kSysFinalJ)
                      : chartKind === 'momentum_time'
                        ? toY(trPt.pSysKgMs)
                        : toY(trPt.kSysNowJ);
                  return (
                    <circle
                      key={trPt.id}
                      cx={clampPx(px, padL, W - padR)}
                      cy={clampPx(py, padT, H - padB)}
                      r={3.2}
                      fill="#f8fafc"
                      stroke="#0ea5e9"
                      strokeWidth={1.5}
                    />
                  );
                })}

                {/* Live State Vertical Guide & Dot */}
                <line
                  x1={clampPx(toX(chart.markerX), padL, W - padR)}
                  y1={padT}
                  x2={clampPx(toX(chart.markerX), padL, W - padR)}
                  y2={H - padB}
                  stroke="rgba(56,189,248,0.45)"
                  strokeDasharray="2 2"
                />
                <circle
                  cx={clampPx(toX(chart.markerX), padL, W - padR)}
                  cy={clampPx(toY(chart.markerY), padT, H - padB)}
                  r={4.2}
                  fill="#38bdf8"
                  stroke="#04100d"
                  strokeWidth={1.5}
                />

                <text
                  x={(padL + W - padR) / 2}
                  y={H - 6}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="9"
                  fontFamily="ui-monospace, monospace"
                >
                  {chart.xLabel}
                </text>
              </svg>

              {/* Series Legend */}
              <div className="flex flex-wrap items-center gap-2.5 text-[9.5px] font-mono">
                {chart.series.map(s => (
                  <span key={s.name} className="flex items-center gap-1 text-slate-300">
                    <span
                      className="w-2.5 h-0.5 inline-block"
                      style={{ backgroundColor: s.color }}
                    />
                    <span>{s.name}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* EK 4.4.A.4 Nonconservative Transformation Breakdown */}
            <div className="p-2.5 rounded-xl bg-rose-950/20 border border-rose-500/25 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="text-rose-300 font-bold flex items-center gap-1">
                  <Flame className="w-3 h-3" />
                  <span>EK 4.4.A.4 · Nonconservative Energy</span>
                </span>
                <span className="text-white font-bold tabular-nums">
                  {evaluation.isBallisticActive
                    ? `${bp.deltaEncCaptureJ.toFixed(1)} J`
                    : `${Math.max(0, tr.deltaEncFinal).toFixed(1)} J`}
                </span>
              </div>
              {evaluation.isBallisticActive ? (
                <div className="text-[10.5px] text-slate-300 leading-snug">
                  Capture dissipates{' '}
                  <strong className="text-rose-200">{bp.keLostPercent.toFixed(1)}%</strong> of K_i
                  into wood-fiber deformation &amp; friction heat; remaining{' '}
                  <strong className="text-emerald-300">{bp.kAfterCaptureJ.toFixed(1)} J</strong>{' '}
                  converts to U_g.
                </div>
              ) : tr.deltaEncFinal > 0.05 ? (
                <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px] tabular-nums">
                  <div className="rounded-lg bg-black/40 px-2 py-1 border border-white/10">
                    <div className="text-[9px] text-slate-400">Thermal</div>
                    <div className="text-rose-300 font-bold">{tr.thermalJ.toFixed(1)} J</div>
                  </div>
                  <div className="rounded-lg bg-black/40 px-2 py-1 border border-white/10">
                    <div className="text-[9px] text-slate-400">Deform.</div>
                    <div className="text-amber-300 font-bold">{tr.deformationJ.toFixed(1)} J</div>
                  </div>
                  <div className="rounded-lg bg-black/40 px-2 py-1 border border-white/10">
                    <div className="text-[9px] text-slate-400">Sound</div>
                    <div className="text-sky-300 font-bold">{tr.soundJ.toFixed(1)} J</div>
                  </div>
                </div>
              ) : (
                <div className="text-[10.5px] text-emerald-200 leading-snug">
                  Zero nonconservative loss (ΔE_nc = 0 J): spring/magnetic forces restore 100% of
                  kinetic energy (EK 4.4.A.1).
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 2.B — CALCULATE & ESTIMATE WITH UNITS                         */}
        {/* ================================================================= */}
        {activeTab === '2B' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase text-emerald-300 font-bold">
                2.B · Live SI Computational Pathway
              </span>
              <span className="text-[10px] font-mono text-emerald-300">
                {calcScore}/{CALCULATION_QUIZZES_44.length} Checks
              </span>
            </div>

            <div className="space-y-1.5">
              {calcSteps.map(st => (
                <div
                  key={st.step}
                  className="p-2.5 rounded-xl bg-slate-950/85 border border-white/10 space-y-1"
                >
                  <div className="text-[10px] font-mono font-bold text-emerald-300">{st.step}</div>
                  <div className="text-[10.5px] font-mono text-sky-200">{st.equation}</div>
                  <div className="text-[10px] font-mono text-slate-400">{st.substitution}</div>
                  <div className="text-[11px] font-mono font-bold text-white tabular-nums">
                    ⇒ {st.result}
                  </div>
                </div>
              ))}
            </div>

            <div className="text-[10px] font-mono uppercase text-amber-300 font-bold pt-1">
              AP Estimation &amp; Calculation Checks (2.B)
            </div>
            <div className="space-y-2">
              {CALCULATION_QUIZZES_44.map(q => {
                const picked = calcAnswers[q.id];
                const answered = picked !== undefined;
                const isRight = picked === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className="p-2.5 rounded-xl bg-slate-950/85 border border-white/10 space-y-1.5"
                  >
                    <p className="text-[11px] text-slate-200 leading-snug">{q.prompt}</p>
                    <div className="grid grid-cols-1 gap-1">
                      {q.options.map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setCalcAnswers(prev => ({ ...prev, [q.id]: idx }))}
                          className={`text-left px-2 py-1 rounded-lg border text-[10.5px] font-mono transition cursor-pointer ${
                            picked === idx
                              ? idx === q.correctIndex
                                ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-100 font-bold'
                                : 'bg-rose-500/25 border-rose-400/60 text-rose-100 font-bold'
                              : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {answered && (
                      <div
                        className={`text-[10px] leading-snug flex items-start gap-1.5 pt-0.5 ${
                          isRight ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {isRight ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        )}
                        <span>{q.explanation}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 2.D — PREDICT FUNCTIONAL DEPENDENCE & SCALING                 */}
        {/* ================================================================= */}
        {activeTab === '2D' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase text-emerald-300 font-bold">
                2.D · Functional Dependence Matrix
              </span>
              <span className="text-[10px] font-mono text-emerald-300">
                {scaleScore}/{SCALING_QUIZZES_44.length} Predicted
              </span>
            </div>

            <div className="rounded-xl bg-slate-950/85 border border-white/10 overflow-hidden">
              <div className="px-2.5 py-1.5 bg-emerald-950/40 border-b border-white/10 text-[10px] font-mono text-emerald-200 font-bold">
                Live Parameter Scaling Predictions
              </div>
              <div className="divide-y divide-white/10">
                {scalingRows.map((row, idx) => (
                  <div key={idx} className="p-2 space-y-0.5 text-[10.5px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-200 font-semibold truncate">
                        {row.variable}{' '}
                        <span className="text-amber-300 font-mono">({row.change})</span>
                      </span>
                      <span className="font-mono font-bold text-emerald-300 shrink-0">
                        {row.predictedFactor}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400 tabular-nums">
                      <span className="truncate">{row.quantity}</span>
                      <span className="text-slate-200 shrink-0">
                        {row.currentValue} → {row.scaledValue}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="text-[10px] font-mono uppercase text-amber-300 font-bold pt-1">
              Factor-of-Change Prediction Checks (2.D)
            </div>
            <div className="space-y-2">
              {SCALING_QUIZZES_44.map(q => {
                const picked = scaleAnswers[q.id];
                const answered = picked !== undefined;
                const isRight = picked === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className="p-2.5 rounded-xl bg-slate-950/85 border border-white/10 space-y-1.5"
                  >
                    <p className="text-[11px] text-slate-200 leading-snug">{q.prompt}</p>
                    <div className="grid grid-cols-2 gap-1">
                      {q.options.map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setScaleAnswers(prev => ({ ...prev, [q.id]: idx }))}
                          className={`text-left px-2 py-1 rounded-lg border text-[10px] font-mono transition cursor-pointer ${
                            picked === idx
                              ? idx === q.correctIndex
                                ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-100 font-bold'
                                : 'bg-rose-500/25 border-rose-400/60 text-rose-100 font-bold'
                              : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {answered && (
                      <div
                        className={`text-[10px] leading-snug flex items-start gap-1.5 pt-0.5 ${
                          isRight ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {isRight ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        )}
                        <span>{q.explanation}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 3.C — JUSTIFY & SUPPORT CLAIMS WITH EVIDENCE                  */}
        {/* ================================================================= */}
        {activeTab === '3C' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase text-emerald-300 font-bold">
                3.C · Evidence-Based Claim Audit
              </span>
              <span className="text-[10px] font-mono text-emerald-300">
                {claimScore}/{CLAIM_CARDS_44.length} Justified
              </span>
            </div>

            {CLAIM_CARDS_44.map(card => {
              const ans = claimAnswers[card.id];
              const answered = ans !== undefined;
              const isCorrect = ans === card.isTrue;
              return (
                <div
                  key={card.id}
                  className="p-2.5 rounded-xl bg-slate-950/85 border border-white/10 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[9.5px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-300">
                      EK {card.ekCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(card.preset)}
                      className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 flex items-center gap-1 cursor-pointer"
                    >
                      <FlaskConical className="w-3 h-3" />
                      <span>Test in 3D Lab</span>
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-100 leading-snug font-medium">
                    “{card.statement}”
                  </p>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setClaimAnswers(prev => ({ ...prev, [card.id]: true }))}
                      className={`py-1 rounded-lg border text-[10.5px] font-mono font-bold cursor-pointer ${
                        ans === true
                          ? card.isTrue
                            ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                            : 'bg-rose-500/25 border-rose-400/60 text-rose-200'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      Support (TRUE)
                    </button>
                    <button
                      type="button"
                      onClick={() => setClaimAnswers(prev => ({ ...prev, [card.id]: false }))}
                      className={`py-1 rounded-lg border text-[10.5px] font-mono font-bold cursor-pointer ${
                        ans === false
                          ? !card.isTrue
                            ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                            : 'bg-rose-500/25 border-rose-400/60 text-rose-200'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      Refute (FALSE)
                    </button>
                  </div>

                  {answered && (
                    <div
                      className={`text-[10px] leading-snug flex items-start gap-1.5 ${
                        isCorrect ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      )}
                      <span>{card.justification}</span>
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
};
