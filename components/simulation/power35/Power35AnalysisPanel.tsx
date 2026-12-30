'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  Calculator,
  CheckCircle2,
  GitCompare,
  Play,
  Scale,
  XCircle,
} from 'lucide-react';
import {
  Power35ChartMetric,
  Power35Evaluation,
  Power35Params,
  Power35Trial,
  SKILL_1A_DRILLS_35,
  SKILL_2B_DRILLS_35,
  SKILL_2C_DRILLS_35,
  SKILL_3B_CLAIMS_35,
  buildCalcSteps35,
  buildChartSeries35,
  buildComparisonRows35,
} from '@/lib/physics/power-3-5';

export type Power35RightTab = '1A' | '2B' | '2C' | '3B';

interface Power35AnalysisPanelProps {
  params: Power35Params;
  evaluation: Power35Evaluation;
  trials: Power35Trial[];
  onClearTrials: () => void;
  onApplyPreset: (preset: Partial<Power35Params>) => void;
}

export const Power35AnalysisPanel: React.FC<Power35AnalysisPanelProps> = ({
  params,
  evaluation,
  trials,
  onClearTrials,
  onApplyPreset,
}) => {
  const [activeTab, setActiveTab] = useState<Power35RightTab>('1A');
  const [chartMetric, setChartMetric] = useState<Power35ChartMetric>('power');
  const [selected1A, setSelected1A] = useState<Record<string, number>>({});
  const [selected2B, setSelected2B] = useState<Record<string, number>>({});
  const [selected2C, setSelected2C] = useState<Record<string, number>>({});
  const [revealedClaims, setRevealedClaims] = useState<Record<string, boolean>>({});

  const chart = useMemo(() => buildChartSeries35(params, chartMetric), [params, chartMetric]);
  const calcSteps = useMemo(() => buildCalcSteps35(params, evaluation), [params, evaluation]);
  const comparison = useMemo(() => buildComparisonRows35(params, evaluation), [params, evaluation]);

  const active1ADrill = useMemo(
    () => SKILL_1A_DRILLS_35.find(d => d.mode === params.mode) ?? SKILL_1A_DRILLS_35[0],
    [params.mode],
  );
  const active2BDrill = useMemo(
    () => SKILL_2B_DRILLS_35.find(d => d.mode === params.mode) ?? SKILL_2B_DRILLS_35[0],
    [params.mode],
  );
  const active2CDrill = useMemo(
    () => SKILL_2C_DRILLS_35.find(d => d.mode === params.mode) ?? SKILL_2C_DRILLS_35[0],
    [params.mode],
  );

  // SVG chart coordinates
  const svgW = 304;
  const svgH = 150;
  const padL = 48;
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

  const tabs: Array<{ id: Power35RightTab; code: string; label: string; icon: React.ElementType }> = [
    { id: '1A', code: '1.A', label: 'CHARTS', icon: Activity },
    { id: '2B', code: '2.B', label: 'CALC', icon: Calculator },
    { id: '2C', code: '2.C', label: 'COMPARE', icon: GitCompare },
    { id: '3B', code: '3.B', label: 'CLAIMS', icon: Scale },
  ];

  const modeTrials = trials.filter(tr => tr.mode === params.mode);

  return (
    <aside
      aria-label="Topic 3.5 Power AP Analysis Panel"
      className="pointer-events-auto flex max-h-[calc(100vh-106px)] w-[346px] flex-col overflow-hidden rounded-2xl border border-emerald-500/25 bg-[var(--surface-elevated)]/95 text-slate-100 shadow-2xl"
    >
      {/* 4-column AP Topic 3.5 Suggested Skills Tab Header */}
      <div className="grid grid-cols-4 gap-1 border-b border-emerald-500/20 bg-[var(--surface-elevated)] p-1.5">
        {tabs.map(t => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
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
            TAB 1.A — Charts, Energy-Rate Diagrams & Tables
        ================================================================ */}
        {activeTab === '1A' && (
          <>
            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-2 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold leading-tight text-emerald-200">
                    {chart.title}
                  </span>
                </div>
                <div className="flex items-center gap-1 rounded-md border border-emerald-500/25 bg-[var(--surface-elevated)] p-0.5 text-[9.5px]">
                  {(
                    [
                      { id: 'power', label: 'P(t)' },
                      { id: 'work', label: 'W(t)' },
                      { id: 'sweep', label: params.mode === 'hill_cruise' ? 'P(v)' : 'Sweep' },
                    ] as const
                  ).map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setChartMetric(opt.id)}
                      className={`flex-1 rounded px-1.5 py-0.5 font-mono font-semibold transition-colors ${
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
                  stroke="rgba(148,163,184,0.35)"
                  strokeWidth="1"
                />

                {path3 && (
                  <path
                    d={path3}
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="1.6"
                    strokeDasharray="4 3"
                  />
                )}
                {path2 && (
                  <path
                    d={path2}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="1.65"
                    strokeDasharray={params.mode === 'calculus_drive' && chartMetric === 'work' ? '4 2.5' : undefined}
                  />
                )}
                {path1 && <path d={path1} fill="none" stroke="#38bdf8" strokeWidth="2.1" />}

                {plottedDots.map(dot => (
                  <circle
                    key={dot.id}
                    cx={dot.cx}
                    cy={dot.cy}
                    r="3.2"
                    fill="#fbbf24"
                    stroke="#04100d"
                    strokeWidth="1"
                  />
                ))}

                <circle
                  cx={cursorPxX}
                  cy={cursorPxY}
                  r="4.2"
                  fill="#38bdf8"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />

                <text
                  x={padL + plotW / 2}
                  y={svgH - 6}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="9"
                  fontFamily="monospace"
                >
                  {chart.xLabel}
                </text>
                <text
                  x={10}
                  y={padT + plotH / 2}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="8.5"
                  fontFamily="monospace"
                  transform={`rotate(-90 10 ${padT + plotH / 2})`}
                >
                  {chart.yLabel}
                </text>
              </svg>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[9.5px]">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="flex items-center gap-1 text-sky-300">
                    <span className="inline-block h-2 w-2 rounded-full bg-sky-400" />
                    {chart.series1Label}
                  </span>
                  {chart.series2Label && (
                    <span className="flex items-center gap-1 text-emerald-300">
                      <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
                      {chart.series2Label}
                    </span>
                  )}
                  {chart.series3Label && (
                    <span className="flex items-center gap-1 text-amber-300">
                      <span className="inline-block h-2 w-2 rounded-full bg-amber-400" />
                      {chart.series3Label}
                    </span>
                  )}
                </div>
                {modeTrials.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearTrials}
                    className="text-slate-400 underline-offset-2 hover:text-emerald-300 hover:underline"
                  >
                    Clear {modeTrials.length} trial{modeTrials.length > 1 ? 's' : ''}
                  </button>
                )}
              </div>
            </div>

            {/* Skill 1.A Quick Check */}
            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                <Activity className="h-3 w-3" />
                Skill 1.A Representation Check
              </div>
              <p className="mb-2 text-[11px] leading-snug text-slate-200">{active1ADrill.prompt}</p>
              <div className="space-y-1.5">
                {active1ADrill.options.map((opt, idx) => {
                  const picked = selected1A[active1ADrill.id];
                  const isPicked = picked === idx;
                  const isCorrect = idx === active1ADrill.correctIndex;
                  const answered = picked !== undefined;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setSelected1A(prev => ({ ...prev, [active1ADrill.id]: idx }))
                      }
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-left text-[11px] leading-snug transition-colors ${
                        answered && isCorrect
                          ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-100'
                          : answered && isPicked && !isCorrect
                            ? 'border-rose-400/70 bg-rose-500/20 text-rose-100'
                            : 'border-emerald-500/20 bg-[var(--surface-elevated)] text-slate-300 hover:border-emerald-400/40'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {selected1A[active1ADrill.id] !== undefined && (
                <div className="mt-2 rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] p-2 text-[10.5px] leading-snug text-emerald-200">
                  {active1ADrill.explanation}
                </div>
              )}
            </div>
          </>
        )}

        {/* ================================================================
            TAB 2.B — Quantitative Calculations with SI Units
        ================================================================ */}
        {activeTab === '2B' && (
          <>
            <div className="space-y-2">
              {calcSteps.map(step => (
                <div
                  key={step.step}
                  className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5"
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    {step.step}
                  </div>
                  <div className="mt-1 rounded-md border border-emerald-500/15 bg-[var(--surface-canvas)] px-2 py-1 font-mono text-[11px] text-sky-200">
                    {step.equation}
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-slate-400">
                    {step.substitution}
                  </div>
                  <div className="mt-1 font-mono text-[11px] font-bold text-amber-200">
                    {step.resultWithUnits}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Skill 2.B Quantitative Calculation Check
              </div>
              <p className="mb-2 text-[11px] leading-snug text-slate-200">{active2BDrill.prompt}</p>
              <div className="space-y-1.5">
                {active2BDrill.options.map((opt, idx) => {
                  const picked = selected2B[active2BDrill.id];
                  const isPicked = picked === idx;
                  const isCorrect = idx === active2BDrill.correctIndex;
                  const answered = picked !== undefined;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setSelected2B(prev => ({ ...prev, [active2BDrill.id]: idx }))
                      }
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-left font-mono text-[10.5px] leading-snug transition-colors ${
                        answered && isCorrect
                          ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-100'
                          : answered && isPicked && !isCorrect
                            ? 'border-rose-400/70 bg-rose-500/20 text-rose-100'
                            : 'border-emerald-500/20 bg-[var(--surface-elevated)] text-slate-300 hover:border-emerald-400/40'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {selected2B[active2BDrill.id] !== undefined && (
                <div className="mt-2 rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] p-2 text-[10.5px] leading-snug text-emerald-200">
                  {active2BDrill.explanation}
                </div>
              )}
            </div>
          </>
        )}

        {/* ================================================================
            TAB 2.C — Compare Two Scenarios or Two Times
        ================================================================ */}
        {activeTab === '2C' && (
          <>
            <div className="rounded-xl border border-emerald-500/25 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Live Two-Scenario Comparison
                </span>
                <span className="font-mono text-[10px] text-sky-300">Skill 2.C</span>
              </div>

              <div className="overflow-hidden rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)]">
                <table className="w-full text-left font-mono text-[10px]">
                  <thead className="border-b border-emerald-500/20 bg-[var(--surface-elevated)] text-slate-400">
                    <tr>
                      <th className="px-2 py-1.5 font-semibold">Quantity</th>
                      <th className="whitespace-nowrap px-1.5 py-1.5 font-semibold text-emerald-300">
                        {comparison.headerA}
                      </th>
                      <th className="whitespace-nowrap px-1.5 py-1.5 font-semibold text-sky-300">
                        {comparison.headerB}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-500/10">
                    {comparison.rows.map(row => (
                      <tr key={row.quantity}>
                        <td className="px-2 py-1.5 text-slate-300">
                          <div className="whitespace-nowrap">{row.quantity}</div>
                          <div className="whitespace-nowrap text-[9px] text-amber-300/90">
                            {row.deltaOrRatio}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-1.5 py-1.5 font-semibold text-emerald-200">
                          {row.stateA}
                        </td>
                        <td className="whitespace-nowrap px-1.5 py-1.5 font-semibold text-sky-200">
                          {row.stateB}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Skill 2.C Comparison Checkpoint
              </div>
              <p className="mb-2 text-[11px] leading-snug text-slate-200">{active2CDrill.prompt}</p>
              <div className="space-y-1.5">
                {active2CDrill.options.map((opt, idx) => {
                  const picked = selected2C[active2CDrill.id];
                  const isPicked = picked === idx;
                  const isCorrect = idx === active2CDrill.correctIndex;
                  const answered = picked !== undefined;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setSelected2C(prev => ({ ...prev, [active2CDrill.id]: idx }))
                      }
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-left text-[11px] leading-snug transition-colors ${
                        answered && isCorrect
                          ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-100'
                          : answered && isPicked && !isCorrect
                            ? 'border-rose-400/70 bg-rose-500/20 text-rose-100'
                            : 'border-emerald-500/20 bg-[var(--surface-elevated)] text-slate-300 hover:border-emerald-400/40'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {selected2C[active2CDrill.id] !== undefined && (
                <div className="mt-2 rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] p-2 text-[10.5px] leading-snug text-emerald-200">
                  {active2CDrill.explanation}
                </div>
              )}
            </div>
          </>
        )}

        {/* ================================================================
            TAB 3.B — Apply Law / Definition to Make a Claim
        ================================================================ */}
        {activeTab === '3B' && (
          <div className="space-y-2.5">
            {SKILL_3B_CLAIMS_35.map(card => {
              const revealed = Boolean(revealedClaims[card.id]);
              return (
                <div
                  key={card.id}
                  className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5"
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-emerald-300">
                      {card.ekRef}
                    </span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(card.presetParams)}
                      className="flex items-center gap-1 rounded-md border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-200 transition-colors hover:bg-sky-500/25"
                    >
                      <Play className="h-2.5 w-2.5" />
                      Test in 3D Lab
                    </button>
                  </div>
                  <p className="text-[11px] italic leading-snug text-slate-200">{card.claim}</p>

                  {!revealed ? (
                    <button
                      type="button"
                      onClick={() => setRevealedClaims(prev => ({ ...prev, [card.id]: true }))}
                      className="mt-2 w-full rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] py-1 text-[10.5px] font-semibold text-emerald-300 transition-colors hover:border-emerald-400/50"
                    >
                      Reveal AP Claim Verdict &amp; Proof
                    </button>
                  ) : (
                    <div
                      className={`mt-2 rounded-lg border p-2 text-[10.5px] leading-snug ${
                        card.verdict === 'Supported'
                          ? 'border-emerald-400/40 bg-emerald-950/35 text-emerald-100'
                          : 'border-rose-400/40 bg-rose-950/35 text-rose-100'
                      }`}
                    >
                      <div className="mb-1 flex items-center gap-1 font-bold">
                        {card.verdict === 'Supported' ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 text-rose-400" />
                        )}
                        <span>Verdict: {card.verdict}</span>
                      </div>
                      <p className="opacity-95">{card.reasoning}</p>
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
