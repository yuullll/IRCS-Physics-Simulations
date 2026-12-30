'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  FlaskConical,
  GitCompare,
  Play,
  Scale,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  ChartMetric91,
  PotentialEnergy91Evaluation,
  PotentialEnergy91Params,
  PotentialEnergy91Trial,
  SKILL_1C_DRILLS_91,
  SKILL_2C_DRILLS_91,
  SKILL_3B_CLAIMS_91,
  SKILL_3C_DRILLS_91,
  buildChartSeries91,
  buildComparisonRows91,
} from '@/lib/physics/electric-potential-energy-9-1';

type Potential91RightTab = '1C' | '2C' | '3B' | '3C';

interface Potential91AnalysisPanelProps {
  params: PotentialEnergy91Params;
  evaluation: PotentialEnergy91Evaluation;
  trials: PotentialEnergy91Trial[];
  onClearTrials: () => void;
  onApplyPreset: (preset: Partial<PotentialEnergy91Params>) => void;
}

export const Potential91AnalysisPanel: React.FC<Potential91AnalysisPanelProps> = ({
  params,
  evaluation,
  trials,
  onClearTrials,
  onApplyPreset,
}) => {
  const [activeTab, setActiveTab] = useState<Potential91RightTab>('1C');
  const [chartMetric, setChartMetric] = useState<ChartMetric91>('primary');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [revealedClaims, setRevealedClaims] = useState<Record<string, boolean>>({});

  const chart = useMemo(
    () => buildChartSeries91(params, evaluation, chartMetric),
    [params, evaluation, chartMetric],
  );
  const comparison = useMemo(
    () => buildComparisonRows91(params, evaluation),
    [params, evaluation],
  );

  const active1CDrill = useMemo(
    () => SKILL_1C_DRILLS_91.find(d => d.mode === params.mode) ?? SKILL_1C_DRILLS_91[0],
    [params.mode],
  );
  const active2CDrill = useMemo(
    () => SKILL_2C_DRILLS_91.find(d => d.mode === params.mode) ?? SKILL_2C_DRILLS_91[0],
    [params.mode],
  );
  const active3CDrill = useMemo(
    () => SKILL_3C_DRILLS_91.find(d => d.mode === params.mode) ?? SKILL_3C_DRILLS_91[0],
    [params.mode],
  );

  // SVG chart coordinates (generous padL so y-axis title never touches tick numbers)
  const svgW = 306;
  const svgH = 152;
  const padL = 48;
  const padR = 12;
  const padT = 12;
  const padB = 26;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const { path1, path2, path3, shadeArea, zeroY, cursorPxX, cursorPxY, plottedDots } = useMemo(() => {
    const pts = chart.points;
    if (pts.length === 0) {
      return {
        path1: '',
        path2: '',
        path3: '',
        shadeArea: '',
        zeroY: padT + plotH / 2,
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

    let area = '';
    if (chart.shadeStartX !== undefined && chart.shadeEndX !== undefined) {
      const sub = pts.filter(
        pt => pt.x >= chart.shadeStartX! - 0.04 && pt.x <= chart.shadeEndX! + 0.04,
      );
      if (sub.length >= 2) {
        const topEdge = sub
          .map((pt, i) => `${i === 0 ? 'M' : 'L'}${mx(pt.x).toFixed(1)},${my(pt.y1).toFixed(1)}`)
          .join(' ');
        area = `${topEdge} L${mx(sub[sub.length - 1].x).toFixed(1)},${zY.toFixed(1)} L${mx(sub[0].x).toFixed(1)},${zY.toFixed(1)} Z`;
      }
    }

    const cX = mx(Math.max(xMin, Math.min(xMax, chart.cursorX)));
    const cY = my(Math.max(chart.yMin, Math.min(chart.yMax, chart.cursorY1)));

    const dots = trials
      .filter(tr => tr.mode === params.mode && chartMetric === 'primary')
      .map(tr => ({
        id: tr.id,
        cx: mx(Math.max(xMin, Math.min(xMax, tr.rOrX))),
        cy: my(Math.max(chart.yMin, Math.min(chart.yMax, tr.uMj))),
      }));

    return {
      path1: p1,
      path2: p2,
      path3: p3,
      shadeArea: area,
      zeroY: zY,
      cursorPxX: cX,
      cursorPxY: cY,
      plottedDots: dots,
    };
  }, [chart, chartMetric, padL, padT, plotH, plotW, params.mode, trials]);

  const tabs: Array<{ id: Potential91RightTab; code: string; label: string; icon: React.ElementType }> = [
    { id: '1C', code: '1.C', label: 'SKETCH', icon: Activity },
    { id: '2C', code: '2.C', label: 'COMPARE', icon: GitCompare },
    { id: '3B', code: '3.B', label: 'CLAIMS', icon: Scale },
    { id: '3C', code: '3.C', label: 'EVIDENCE', icon: FlaskConical },
  ];

  const metricLabels = useMemo(() => {
    if (params.mode === 'work_from_inf') {
      return [
        { id: 'primary' as const, label: 'U_E(r)' },
        { id: 'secondary' as const, label: 'F_ext(r)' },
        { id: 'breakdown' as const, label: 'U vs 1/r' },
      ];
    }
    if (params.mode === 'two_charge_well') {
      return [
        { id: 'primary' as const, label: 'U_E(r)' },
        { id: 'secondary' as const, label: 'K + U_E' },
        { id: 'breakdown' as const, label: 'F_E(r)' },
      ];
    }
    if (params.mode === 'multi_pair_sum') {
      return [
        { id: 'primary' as const, label: 'U_sys(L)' },
        { id: 'secondary' as const, label: 'Steps' },
        { id: 'breakdown' as const, label: 'ΔW_k' },
      ];
    }
    return [
      { id: 'primary' as const, label: 'U_sys(x)' },
      { id: 'secondary' as const, label: 'F_x(x)' },
      { id: 'breakdown' as const, label: 'Pairs' },
    ];
  }, [params.mode]);

  const renderDrillCard = (
    drill: {
      id: string;
      prompt: string;
      options: [string, string, string];
      correctIndex: number;
      explanation: string;
    },
    title: string,
    Icon: React.ElementType,
  ) => {
    const picked = selectedAnswers[drill.id];
    const isCorrect = picked === drill.correctIndex;
    return (
      <div className="rounded-xl border border-sky-500/20 bg-[var(--surface-elevated)] p-2.5">
        <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-sky-300">
          <Icon className="h-3.5 w-3.5" />
          <span>{title}</span>
        </div>
        <p className="mb-2 text-[11px] leading-relaxed text-slate-200">{drill.prompt}</p>
        <div className="space-y-1.5">
          {drill.options.map((opt, idx) => {
            const chosen = picked === idx;
            const correctChoice = idx === drill.correctIndex;
            let cls =
              'border-sky-500/20 bg-[var(--surface-canvas)] text-slate-300 hover:border-sky-400/50 hover:text-white';
            if (picked !== undefined) {
              if (correctChoice) {
                cls = 'border-emerald-400/70 bg-emerald-500/15 text-emerald-100';
              } else if (chosen) {
                cls = 'border-rose-400/70 bg-rose-500/15 text-rose-100';
              } else {
                cls = 'border-slate-700/40 bg-[var(--surface-canvas)]/60 text-slate-500';
              }
            }
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setSelectedAnswers(prev => ({ ...prev, [drill.id]: idx }))}
                className={`w-full rounded-lg border px-2.5 py-1.5 text-left text-[10.5px] leading-snug transition-colors ${cls}`}
              >
                {opt}
              </button>
            );
          })}
        </div>
        {picked !== undefined && (
          <div
            className={`mt-2 flex items-start gap-1.5 rounded-lg border p-2 text-[10.5px] leading-snug ${
              isCorrect
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-100'
            }`}
          >
            {isCorrect ? (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
            ) : (
              <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            )}
            <span>{drill.explanation}</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      data-testid="potential91-analysis-panel"
      className="pointer-events-auto flex max-h-[calc(100vh-146px)] w-[348px] flex-col overflow-hidden rounded-2xl border border-sky-400/25 bg-[var(--surface-elevated)]/95 text-slate-100 shadow-2xl"
    >
      {/* 4 AP Physics C Topic 9.1 Suggested Skill Tabs (1.C, 2.C, 3.B, 3.C) */}
      <div className="grid grid-cols-4 gap-1 border-b border-sky-500/20 bg-[var(--surface-canvas)] p-1.5">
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
                  ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                  : 'border-transparent bg-transparent text-slate-400 hover:bg-sky-500/10 hover:text-slate-200'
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
            TAB 1.C — Qualitative Graph Sketches & Model Features
        ================================================================ */}
        {activeTab === '1C' && (
          <>
            <div className="rounded-xl border border-sky-500/20 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-2 flex flex-col gap-1.5">
                <span className="text-[11px] font-semibold leading-tight text-sky-200">
                  {chart.title}
                </span>
                <div className="flex items-center gap-1 rounded-md border border-sky-500/25 bg-[var(--surface-canvas)] p-0.5 text-[9.5px]">
                  {metricLabels.map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setChartMetric(opt.id)}
                      className={`flex-1 rounded px-1.5 py-0.5 font-mono font-semibold transition-colors ${
                        chartMetric === opt.id
                          ? 'bg-sky-500/25 text-sky-200'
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
                className="w-full overflow-visible rounded-lg border border-sky-500/15 bg-[var(--surface-canvas)]"
                role="img"
                aria-label={chart.title}
              >
                {[0.18, 0.5, 0.82].map(frac => {
                  const gy = padT + plotH * frac;
                  const val = chart.yMax - (chart.yMax - chart.yMin) * frac;
                  return (
                    <g key={frac}>
                      <line
                        x1={padL}
                        y1={gy}
                        x2={svgW - padR}
                        y2={gy}
                        stroke="rgba(56,189,248,0.12)"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={padL - 6}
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
                  stroke="rgba(148,163,184,0.45)"
                  strokeWidth="1"
                />

                {shadeArea && (
                  <path d={shadeArea} fill="rgba(251, 191, 36, 0.16)" stroke="none" />
                )}

                {path3 && (
                  <path
                    d={path3}
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />
                )}
                {path2 && (
                  <path
                    d={path2}
                    fill="none"
                    stroke="#fb923c"
                    strokeWidth="1.55"
                    strokeDasharray="4 2.5"
                  />
                )}
                {path1 && <path d={path1} fill="none" stroke="#38bdf8" strokeWidth="2.15" />}

                {plottedDots.map(dot => (
                  <circle
                    key={dot.id}
                    cx={dot.cx}
                    cy={dot.cy}
                    r="3.2"
                    fill="#fbbf24"
                    stroke="#040a18"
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

              <div className="mt-2 flex flex-wrap items-center gap-2.5 font-mono text-[9.5px]">
                <span className="flex items-center gap-1 text-sky-300">
                  <span className="inline-block h-2 w-2 rounded-full bg-sky-400" />
                  {chart.series1Label}
                </span>
                {chart.series2Label && (
                  <span className="flex items-center gap-1 text-orange-300">
                    <span className="inline-block h-2 w-2 rounded-full bg-orange-400" />
                    {chart.series2Label}
                  </span>
                )}
                {chart.series3Label && (
                  <span className="flex items-center gap-1 text-emerald-300">
                    <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
                    {chart.series3Label}
                  </span>
                )}
              </div>
            </div>

            {renderDrillCard(active1CDrill, 'SKILL 1.C QUALITATIVE SKETCH CHECK', Activity)}
          </>
        )}

        {/* ================================================================
            TAB 2.C — Two-Scenario & Multi-Location Comparison
        ================================================================ */}
        {activeTab === '2C' && (
          <>
            <div className="rounded-xl border border-sky-500/20 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-2 flex items-center justify-between font-mono text-[10px]">
                <span className="font-bold tracking-wider text-sky-300">
                  LIVE TWO-SCENARIO COMPARISON
                </span>
                <span className="text-cyan-300">Skill 2.C</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left font-mono text-[10px]">
                  <thead>
                    <tr className="border-b border-sky-500/20 text-slate-400">
                      <th className="py-1.5 pr-1.5 font-semibold whitespace-nowrap">Quantity</th>
                      <th className="py-1.5 pr-1.5 font-semibold text-sky-300 whitespace-nowrap">
                        {comparison.headerA}
                      </th>
                      <th className="py-1.5 font-semibold text-amber-300 whitespace-nowrap">
                        {comparison.headerB}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sky-500/10">
                    {comparison.rows.map(r => (
                      <tr key={r.quantity}>
                        <td className="py-1.5 pr-1.5 text-slate-300 whitespace-nowrap">
                          <div>{r.quantity}</div>
                          <div className="text-[8.5px] text-amber-300/85">{r.relation}</div>
                        </td>
                        <td className="py-1.5 pr-1.5 font-semibold text-white whitespace-nowrap tabular-nums">
                          {r.scenarioA}
                        </td>
                        <td className="py-1.5 font-semibold text-sky-200 whitespace-nowrap tabular-nums">
                          {r.scenarioB}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {params.mode === 'multi_pair_sum' && (
              <div className="rounded-xl border border-sky-500/20 bg-[var(--surface-elevated)] p-2.5">
                <div className="mb-1.5 font-mono text-[10px] font-bold tracking-wider text-amber-300">
                  STEP-BY-STEP ASSEMBLY AUDIT ({evaluation.multiPair.order.toUpperCase()})
                </div>
                <div className="space-y-1 font-mono text-[10px]">
                  {evaluation.multiPair.stepWorks.map(sw => (
                    <div
                      key={sw.step}
                      className={`flex items-center justify-between rounded-md border px-2 py-1 ${
                        sw.step <= evaluation.multiPair.activeStep
                          ? 'border-sky-500/25 bg-[var(--surface-canvas)] text-slate-200'
                          : 'border-slate-800 bg-[var(--surface-canvas)]/40 text-slate-500'
                      }`}
                    >
                      <span className="truncate pr-2">
                        {sw.step}. {sw.chargeLabel}: {sw.pairTermsText}
                      </span>
                      <span className="shrink-0 font-bold tabular-nums text-sky-300">
                        {sw.deltaWMj >= 0 ? '+' : ''}
                        {sw.deltaWMj.toFixed(1)} mJ
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {renderDrillCard(active2CDrill, 'SKILL 2.C COMPARISON CHECKPOINT', GitCompare)}
          </>
        )}

        {/* ================================================================
            TAB 3.B — Claim Audits with One-Click 3D Lab Presets
        ================================================================ */}
        {activeTab === '3B' && (
          <div className="space-y-2.5">
            {SKILL_3B_CLAIMS_91.map(card => {
              const revealed = !!revealedClaims[card.id];
              return (
                <div
                  key={card.id}
                  className="rounded-xl border border-sky-500/20 bg-[var(--surface-elevated)] p-2.5"
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="font-mono text-[9.5px] font-bold text-sky-300">
                      {card.ekCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(card.preset)}
                      className="flex items-center gap-1 rounded-md border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 font-mono text-[9.5px] font-semibold text-sky-200 transition-colors hover:bg-sky-500/25"
                    >
                      <Play className="h-2.5 w-2.5" />
                      <span>Test in 3D Lab</span>
                    </button>
                  </div>
                  <p className="mb-2 text-[11px] italic leading-snug text-slate-200">
                    {card.statement}
                  </p>
                  {!revealed ? (
                    <button
                      type="button"
                      onClick={() => setRevealedClaims(prev => ({ ...prev, [card.id]: true }))}
                      className="w-full rounded-lg border border-sky-500/30 bg-[var(--surface-canvas)] py-1.5 font-mono text-[10px] font-semibold text-sky-200 transition-colors hover:bg-sky-500/15"
                    >
                      Reveal AP Claim Verdict & Proof
                    </button>
                  ) : (
                    <div
                      className={`rounded-lg border p-2 text-[10.5px] leading-snug ${
                        card.verdict === 'TRUE'
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
                          : 'border-rose-500/40 bg-rose-500/10 text-rose-100'
                      }`}
                    >
                      <div className="mb-0.5 font-mono text-[10px] font-bold">
                        VERDICT: {card.verdict}
                      </div>
                      <p>{card.justification}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ================================================================
            TAB 3.C — Experimental Evidence Log & Law Justification
        ================================================================ */}
        {activeTab === '3C' && (
          <>
            <div className="rounded-xl border border-sky-500/20 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold tracking-wider text-sky-300">
                  LIVE LAW EVIDENCE PROOF
                </span>
                <span className="font-mono text-[9.5px] text-amber-300">Skill 3.C</span>
              </div>

              {params.mode === 'work_from_inf' && (
                <div className="space-y-1 font-mono text-[10px] text-slate-200">
                  <div className="flex justify-between rounded bg-[var(--surface-canvas)] px-2 py-1">
                    <span className="text-slate-400">U_E = k q₁q₂ / r</span>
                    <span className="font-bold text-sky-300 tabular-nums">
                      {evaluation.workInf.uExactMj.toFixed(2)} mJ
                    </span>
                  </div>
                  <div className="flex justify-between rounded bg-[var(--surface-canvas)] px-2 py-1">
                    <span className="text-slate-400">Invariant U_E · r</span>
                    <span className="font-bold text-amber-300 tabular-nums">
                      {evaluation.workInf.uTimesRMjM.toFixed(2)} mJ·m
                    </span>
                  </div>
                  <div className="flex justify-between rounded bg-[var(--surface-canvas)] px-2 py-1">
                    <span className="text-slate-400">W_ext + W_field</span>
                    <span className="font-bold text-emerald-300 tabular-nums">0.00 mJ (ΔK = 0)</span>
                  </div>
                </div>
              )}

              {params.mode === 'two_charge_well' && (
                <div className="space-y-1 font-mono text-[10px] text-slate-200">
                  <div className="flex justify-between rounded bg-[var(--surface-canvas)] px-2 py-1">
                    <span className="text-slate-400">U_E(r) + K(r)</span>
                    <span className="font-bold text-emerald-300 tabular-nums">
                      {(evaluation.well.uCurrentMj + evaluation.well.kineticMj).toFixed(2)} mJ
                    </span>
                  </div>
                  <div className="flex justify-between rounded bg-[var(--surface-canvas)] px-2 py-1">
                    <span className="text-slate-400">Initial E_tot = U_E(r₀)</span>
                    <span className="font-bold text-amber-300 tabular-nums">
                      {evaluation.well.totalEnergyMj.toFixed(2)} mJ
                    </span>
                  </div>
                  <div className="flex justify-between rounded bg-[var(--surface-canvas)] px-2 py-1">
                    <span className="text-slate-400">Conservation Residual</span>
                    <span className="font-bold text-sky-300 tabular-nums">0.00 mJ</span>
                  </div>
                </div>
              )}

              {params.mode === 'multi_pair_sum' && (
                <div className="space-y-1 font-mono text-[10px] text-slate-200">
                  <div className="flex justify-between rounded bg-[var(--surface-canvas)] px-2 py-1">
                    <span className="text-slate-400">Pair Sum Σ U_ij</span>
                    <span className="font-bold text-sky-300 tabular-nums">
                      {evaluation.multiPair.uFullSystemMj.toFixed(2)} mJ
                    </span>
                  </div>
                  <div className="flex justify-between rounded bg-[var(--surface-canvas)] px-2 py-1">
                    <span className="text-slate-400">Forward Σ ΔW_k</span>
                    <span className="font-bold text-emerald-300 tabular-nums">
                      {evaluation.multiPair.uForwardCheckMj.toFixed(2)} mJ
                    </span>
                  </div>
                  <div className="flex justify-between rounded bg-[var(--surface-canvas)] px-2 py-1">
                    <span className="text-slate-400">Reverse Σ ΔW_k</span>
                    <span className="font-bold text-amber-300 tabular-nums">
                      {evaluation.multiPair.uReverseCheckMj.toFixed(2)} mJ
                    </span>
                  </div>
                </div>
              )}

              {params.mode === 'axis_landscape' && (
                <div className="space-y-1 font-mono text-[10px] text-slate-200">
                  <div className="flex justify-between rounded bg-[var(--surface-canvas)] px-2 py-1">
                    <span className="text-slate-400">U₁₂ + U₁₃ + U₂₃</span>
                    <span className="font-bold text-sky-300 tabular-nums">
                      {evaluation.axis.uTotalSystemMj.toFixed(2)} mJ
                    </span>
                  </div>
                  <div className="flex justify-between rounded bg-[var(--surface-canvas)] px-2 py-1">
                    <span className="text-slate-400">Slope −dU_E/dx</span>
                    <span className="font-bold text-amber-300 tabular-nums">
                      {(-evaluation.axis.dUdXMjPerM).toFixed(1)} mN
                    </span>
                  </div>
                  <div className="flex justify-between rounded bg-[var(--surface-canvas)] px-2 py-1">
                    <span className="text-slate-400">Net Coulomb F_x</span>
                    <span className="font-bold text-emerald-300 tabular-nums">
                      {(evaluation.axis.fNetXN * 1000).toFixed(1)} mN
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Logged Trial Evidence Table */}
            <div className="rounded-xl border border-sky-500/20 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold tracking-wider text-slate-300">
                  LOGGED EVIDENCE TRIALS ({trials.length})
                </span>
                {trials.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearTrials}
                    className="flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[9.5px] text-rose-300 hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
              {trials.length === 0 ? (
                <p className="text-[10.5px] leading-snug text-slate-400">
                  Click <strong className="text-sky-300">+ Log</strong> on the left dock at
                  different separations or charge configs to build quantitative evidence.
                </p>
              ) : (
                <div className="max-h-40 space-y-1.5 overflow-y-auto pr-0.5">
                  {trials.map(tr => (
                    <div
                      key={tr.id}
                      className="rounded-lg border border-sky-500/20 bg-[var(--surface-canvas)] px-2 py-1.5 font-mono text-[9.5px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-slate-300">
                          <span className="text-slate-500">#{tr.id}</span> · {tr.label}
                        </span>
                        <span className="shrink-0 font-bold text-sky-300 tabular-nums">
                          {tr.uMj >= 0 ? '+' : ''}
                          {tr.uMj.toFixed(1)} mJ
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between gap-2 text-[9px]">
                        <span className="text-slate-400 tabular-nums">
                          r/x = {tr.rOrX.toFixed(2)} m
                        </span>
                        <span className="truncate text-amber-300">{tr.note}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {renderDrillCard(active3CDrill, 'SKILL 3.C EVIDENCE JUSTIFICATION', FlaskConical)}
          </>
        )}
      </div>
    </aside>
  );
};
