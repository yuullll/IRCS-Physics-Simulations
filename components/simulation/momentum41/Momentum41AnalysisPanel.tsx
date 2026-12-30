'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  Calculator,
  CheckCircle2,
  Play,
  Scale,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  Momentum41ChartMetric,
  Momentum41Evaluation,
  Momentum41Params,
  Momentum41Trial,
  SKILL_1C_DRILLS_41,
  SKILL_2B_DRILLS_41,
  SKILL_2D_DRILLS_41,
  SKILL_3B_CLAIMS_41,
  buildCalcSteps41,
  buildChartSeries41,
  buildScalingRows41,
} from '@/lib/physics/linear-momentum-4-1';

export type Momentum41RightTab = '1C' | '2B' | '2D' | '3B';

interface Momentum41AnalysisPanelProps {
  params: Momentum41Params;
  evaluation: Momentum41Evaluation;
  trials: Momentum41Trial[];
  onClearTrials: () => void;
  onApplyPreset: (preset: Partial<Momentum41Params>) => void;
}

export const Momentum41AnalysisPanel: React.FC<Momentum41AnalysisPanelProps> = ({
  params,
  evaluation,
  trials,
  onClearTrials,
  onApplyPreset,
}) => {
  const [activeTab, setActiveTab] = useState<Momentum41RightTab>('1C');
  const [chartMetric, setChartMetric] = useState<Momentum41ChartMetric>('momentum');
  const [selected1C, setSelected1C] = useState<Record<string, number>>({});
  const [selected2B, setSelected2B] = useState<Record<string, number>>({});
  const [selected2D, setSelected2D] = useState<Record<string, number>>({});
  const [revealedClaims, setRevealedClaims] = useState<Record<string, boolean>>({});

  const chart = useMemo(() => buildChartSeries41(params, chartMetric), [params, chartMetric]);
  const calcSteps = useMemo(() => buildCalcSteps41(params, evaluation), [params, evaluation]);
  const scalingRows = useMemo(() => buildScalingRows41(params, evaluation), [params, evaluation]);

  const active1CDrill = useMemo(
    () => SKILL_1C_DRILLS_41.find(d => d.mode === params.mode) ?? SKILL_1C_DRILLS_41[0],
    [params.mode],
  );
  const active2BDrill = useMemo(
    () => SKILL_2B_DRILLS_41.find(d => d.mode === params.mode) ?? SKILL_2B_DRILLS_41[0],
    [params.mode],
  );
  const active2DDrill = useMemo(
    () => SKILL_2D_DRILLS_41.find(d => d.mode === params.mode) ?? SKILL_2D_DRILLS_41[0],
    [params.mode],
  );

  // SVG chart layout
  const svgW = 304;
  const svgH = 152;
  const padL = 46;
  const padR = 12;
  const padT = 12;
  const padB = 26;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const { path1, path2, path3, zeroY, cursorPxX, cursorPxY, plottedDots } = useMemo(() => {
    const pts = chart.points;
    if (pts.length === 0) {
      return {
        path1: '',
        path2: '',
        path3: '',
        zeroY: padT + plotH,
        cursorPxX: padL,
        cursorPxY: padT + plotH / 2,
        plottedDots: [] as Array<{ cx: number; cy: number; id: number }>,
      };
    }
    const xMin = pts[0].x;
    const xMax = Math.max(xMin + 1e-5, pts[pts.length - 1].x);
    const ySpan = Math.max(1e-5, chart.yMax - chart.yMin);

    const mx = (x: number) => padL + ((x - xMin) / (xMax - xMin)) * plotW;
    const my = (y: number) => padT + plotH - ((y - chart.yMin) / ySpan) * plotH;

    const p1 = pts
      .map((pt, i) => `${i === 0 ? 'M' : 'L'}${mx(pt.x).toFixed(1)},${my(pt.y1).toFixed(1)}`)
      .join(' ');
    const p2 = pts.some(pt => pt.y2 !== undefined)
      ? pts
          .map((pt, i) => `${i === 0 ? 'M' : 'L'}${mx(pt.x).toFixed(1)},${my(pt.y2 ?? 0).toFixed(1)}`)
          .join(' ')
      : '';
    const p3 = pts.some(pt => pt.y3 !== undefined)
      ? pts
          .map((pt, i) => `${i === 0 ? 'M' : 'L'}${mx(pt.x).toFixed(1)},${my(pt.y3 ?? 0).toFixed(1)}`)
          .join(' ')
      : '';

    const zY = chart.yMin < 0 && chart.yMax > 0 ? my(0) : padT + plotH;
    const cX = mx(Math.max(xMin, Math.min(xMax, chart.cursorX)));
    const cY = my(Math.max(chart.yMin, Math.min(chart.yMax, chart.cursorY1)));

    const dots = trials
      .filter(tr => tr.mode === params.mode)
      .map(tr => ({
        id: tr.id,
        cx: mx(Math.max(xMin, Math.min(xMax, tr.xVal))),
        cy: my(Math.max(chart.yMin, Math.min(chart.yMax, tr.yVal))),
      }));

    return {
      path1: p1,
      path2: p2,
      path3: p3,
      zeroY: zY,
      cursorPxX: cX,
      cursorPxY: cY,
      plottedDots: dots,
    };
  }, [chart, trials, params.mode, padL, padT, plotW, plotH]);

  const tabs: Array<{ id: Momentum41RightTab; code: string; label: string; icon: React.ElementType }> = [
    { id: '1C', code: '1.C', label: 'GRAPHS', icon: Activity },
    { id: '2B', code: '2.B', label: 'CALC', icon: Calculator },
    { id: '2D', code: '2.D', label: 'SCALE', icon: TrendingUp },
    { id: '3B', code: '3.B', label: 'CLAIMS', icon: Scale },
  ];

  const modeTrials = trials.filter(tr => tr.mode === params.mode);

  const metricButtons: Array<{ id: Momentum41ChartMetric; label: string }> =
    params.mode === 'vector_lab'
      ? [
          { id: 'momentum', label: '|p|(m)' },
          { id: 'scaling', label: '|p|(v)' },
          { id: 'force', label: 'pₓ,pᵧ(θ)' },
        ]
      : params.mode === 'collision_model'
        ? [
            { id: 'momentum', label: 'p(t)' },
            { id: 'force', label: 'F_int vs F_ext' },
          ]
        : params.mode === 'object_model'
          ? [
              { id: 'momentum', label: 'p(t) States' },
              { id: 'force', label: 'Bumper %' },
            ]
          : [
              { id: 'momentum', label: 'p(t)' },
              { id: 'force', label: '±F_int(t)' },
              { id: 'scaling', label: '|v|(m₁)' },
            ];

  const renderDrillCard = (
    drill: {
      id: string;
      prompt: string;
      choices: string[];
      correctIndex: number;
      explanation: string;
    },
    selectedMap: Record<string, number>,
    setSelectedMap: React.Dispatch<React.SetStateAction<Record<string, number>>>,
  ) => {
    const picked = selectedMap[drill.id];
    const answered = picked !== undefined;
    const isCorrect = picked === drill.correctIndex;

    return (
      <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2">
        <p className="text-[11px] font-medium leading-snug text-slate-200">{drill.prompt}</p>
        <div className="space-y-1.5">
          {drill.choices.map((choice, idx) => {
            const isPicked = picked === idx;
            const isRight = idx === drill.correctIndex;
            let cls =
              'border-emerald-500/20 bg-[var(--surface-elevated)] text-slate-300 hover:border-emerald-400/45 hover:text-white';
            if (answered) {
              if (isRight) {
                cls = 'border-emerald-400/75 bg-emerald-500/20 text-emerald-100';
              } else if (isPicked) {
                cls = 'border-rose-400/75 bg-rose-500/20 text-rose-100';
              } else {
                cls = 'border-slate-700/40 bg-[var(--surface-elevated)] text-slate-500';
              }
            }
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedMap(prev => ({ ...prev, [drill.id]: idx }))}
                className={`flex w-full items-start gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[10.5px] leading-snug transition-colors ${cls}`}
              >
                <span className="mt-0.5 shrink-0 font-mono text-[10px] font-bold opacity-80">
                  {String.fromCharCode(65 + idx)}.
                </span>
                <span>{choice}</span>
              </button>
            );
          })}
        </div>
        {answered && (
          <div
            className={`flex items-start gap-1.5 rounded-lg border p-2 text-[10.5px] leading-snug ${
              isCorrect
                ? 'border-emerald-400/40 bg-emerald-950/50 text-emerald-200'
                : 'border-rose-400/40 bg-rose-950/50 text-rose-200'
            }`}
          >
            {isCorrect ? (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
            ) : (
              <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
            )}
            <span>{drill.explanation}</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      data-testid="momentum41-analysis-panel"
      aria-label="Topic 4.1 Linear Momentum AP Analysis Panel"
      className="pointer-events-auto flex max-h-[calc(100vh-106px)] w-[346px] flex-col overflow-hidden rounded-2xl border border-emerald-500/25 bg-[var(--surface-elevated)]/95 text-slate-100 shadow-2xl"
    >
      {/* 4-column AP Topic 4.1 Suggested Skills Tab Header */}
      <div className="grid grid-cols-4 gap-1 border-b border-emerald-500/20 bg-[var(--surface-elevated)] p-1.5">
        {tabs.map(t => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              data-testid={`momentum41-tab-${t.id}`}
              onClick={() => setActiveTab(t.id)}
              className={`flex flex-col items-center justify-center rounded-lg border py-1.5 transition-colors ${
                active
                  ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
                  : 'border-transparent bg-transparent text-slate-400 hover:bg-emerald-500/10 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-1 font-mono text-[10.5px] font-bold">
                <Icon className="h-3 w-3" />
                <span>{t.code}</span>
              </div>
              <span className="mt-0.5 text-[8.5px] font-semibold tracking-wider opacity-85">
                {t.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Tab Body */}
      <div className="custom-scrollbar flex-1 space-y-3 overflow-y-auto p-3">
        {/* ================================================================
            TAB 1.C — Qualitative & Quantitative Momentum Graphs
        ================================================================ */}
        {activeTab === '1C' && (
          <>
            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-2 flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold leading-tight text-emerald-200">
                  {chart.title}
                </span>
                <div className="flex items-center gap-1 rounded-md border border-emerald-500/25 bg-[var(--surface-elevated)] p-0.5 text-[9.5px]">
                  {metricButtons.map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setChartMetric(opt.id)}
                      className={`flex-1 whitespace-nowrap rounded px-1.5 py-0.5 font-mono font-semibold transition-colors ${
                        chartMetric === opt.id
                          ? 'bg-emerald-500/25 text-emerald-200'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full overflow-visible rounded-lg border border-emerald-500/15 bg-[var(--surface-canvas)]"
                role="img"
                aria-label={chart.title}
              >
                {[0.2, 0.5, 0.8].map(frac => {
                  const gy = padT + plotH * frac;
                  const val = chart.yMax - (chart.yMax - chart.yMin) * frac;
                  return (
                    <g key={frac}>
                      <line
                        x1={padL}
                        y1={gy}
                        x2={svgW - padR}
                        y2={gy}
                        stroke="rgba(16,185,129,0.12)"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={padL - 5}
                        y={gy + 3}
                        textAnchor="end"
                        fill="#64748b"
                        fontSize="8.5"
                        fontFamily="monospace"
                      >
                        {Math.abs(val) >= 1000 ? `${(val / 1000).toFixed(1)}k` : val.toFixed(0)}
                      </text>
                    </g>
                  );
                })}

                <line
                  x1={padL}
                  y1={zeroY}
                  x2={svgW - padR}
                  y2={zeroY}
                  stroke="rgba(148,163,184,0.38)"
                  strokeWidth="1"
                />

                {path3 && (
                  <path
                    d={path3}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.6"
                    strokeDasharray="4 2.5"
                  />
                )}
                {path2 && (
                  <path
                    d={path2}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="1.7"
                  />
                )}
                {path1 && <path d={path1} fill="none" stroke="#fbbf24" strokeWidth="2.1" />}

                {plottedDots.map(dot => (
                  <circle
                    key={dot.id}
                    cx={dot.cx}
                    cy={dot.cy}
                    r="3.2"
                    fill="#f43f5e"
                    stroke="#04100d"
                    strokeWidth="1"
                  />
                ))}

                <circle
                  cx={cursorPxX}
                  cy={cursorPxY}
                  r="4.2"
                  fill="#fbbf24"
                  stroke="#ffffff"
                  strokeWidth="1.4"
                />

                <text
                  x={padL + plotW / 2}
                  y={svgH - 6}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="8.5"
                  fontFamily="monospace"
                >
                  {chart.xLabel}
                </text>
              </svg>

              {/* Legend */}
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[9.5px] text-slate-300">
                <span className="flex items-center gap-1">
                  <span className="inline-block h-1.5 w-3 rounded bg-amber-400" />
                  {chart.legend1}
                </span>
                {chart.legend2 && (
                  <span className="flex items-center gap-1">
                    <span className="inline-block h-1.5 w-3 rounded bg-emerald-400" />
                    {chart.legend2}
                  </span>
                )}
                {chart.legend3 && (
                  <span className="flex items-center gap-1">
                    <span className="inline-block h-1.5 w-3 rounded bg-sky-400" />
                    {chart.legend3}
                  </span>
                )}
              </div>

              {modeTrials.length > 0 && (
                <div className="mt-2 border-t border-emerald-500/15 pt-1.5">
                  <div className="mb-1 flex items-center justify-between text-[9.5px] font-mono text-slate-400">
                    <span>Logged Points ({modeTrials.length})</span>
                    <button
                      type="button"
                      onClick={onClearTrials}
                      className="text-rose-300 hover:text-rose-200"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1 font-mono text-[9px] text-amber-200">
                    {modeTrials.slice(-4).map(tr => (
                      <span key={tr.id} className="rounded bg-[var(--surface-elevated)] px-1.5 py-0.5">
                        {tr.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {renderDrillCard(active1CDrill, selected1C, setSelected1C)}
          </>
        )}

        {/* ================================================================
            TAB 2.B — Step-by-Step Computational Pathway with SI Units
        ================================================================ */}
        {activeTab === '2B' && (
          <>
            <div className="space-y-2 rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5">
              <div className="text-[11px] font-semibold text-emerald-200">
                Live Calculation Pathway (SI Units)
              </div>
              {calcSteps.map((s, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-emerald-500/15 bg-[var(--surface-elevated)] p-2 font-mono text-[10px]"
                >
                  <div className="text-[9.5px] font-sans font-semibold text-slate-300">
                    {s.step}
                  </div>
                  <div className="mt-0.5 text-emerald-300">{s.formula}</div>
                  <div className="mt-0.5 text-[9.5px] text-slate-400">{s.substitution}</div>
                  <div className="mt-1 font-bold text-amber-300 tabular-nums">= {s.result}</div>
                </div>
              ))}
            </div>

            {renderDrillCard(active2BDrill, selected2B, setSelected2B)}
          </>
        )}

        {/* ================================================================
            TAB 2.D — Functional Dependence & Scaling Factors
        ================================================================ */}
        {activeTab === '2D' && (
          <>
            <div className="space-y-2 rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5">
              <div className="text-[11px] font-semibold text-emerald-200">
                Functional Dependence &amp; Scaling Predictor
              </div>
              <div className="space-y-1.5">
                {scalingRows.map((row, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-emerald-500/15 bg-[var(--surface-elevated)] p-2 text-[10.5px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-200">{row.change}</span>
                      <span className="shrink-0 font-mono text-[10px] font-bold text-amber-300 tabular-nums">
                        {row.factor}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2 font-mono text-[9.5px]">
                      <span className="text-emerald-300/90">{row.variableLaw}</span>
                      <span className="text-sky-300 tabular-nums">{row.newValue}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {renderDrillCard(active2DDrill, selected2D, setSelected2D)}
          </>
        )}

        {/* ================================================================
            TAB 3.B — Apply Law / Model to Make & Test Claims
        ================================================================ */}
        {activeTab === '3B' && (
          <div className="space-y-2.5">
            {SKILL_3B_CLAIMS_41.map(item => {
              const revealed = Boolean(revealedClaims[item.id]);
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[9.5px] font-bold text-emerald-300">
                      CED {item.ekCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onApplyPreset(item.preset);
                        setRevealedClaims(prev => ({ ...prev, [item.id]: true }));
                      }}
                      className="flex items-center gap-1 rounded-md border border-emerald-400/45 bg-emerald-500/15 px-2 py-0.5 font-mono text-[9.5px] font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/30"
                    >
                      <Play className="h-2.5 w-2.5" />
                      <span>Load</span>
                    </button>
                  </div>
                  <div className="text-[11.5px] font-bold text-white">{item.title}</div>
                  <p className="text-[10.5px] leading-snug text-slate-300">{item.claim}</p>
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedClaims(prev => ({ ...prev, [item.id]: !prev[item.id] }))
                    }
                    className="text-[10px] font-semibold text-sky-300 hover:text-sky-200"
                  >
                    {revealed ? 'Hide Physical Justification' : 'Show Physical Justification'}
                  </button>
                  {revealed && (
                    <div className="rounded-lg border border-sky-400/25 bg-[var(--surface-elevated)] p-2 text-[10px] leading-snug text-sky-100">
                      {item.evidence}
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
