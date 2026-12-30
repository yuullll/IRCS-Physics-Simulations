'use client';

import React, { useMemo, useState } from 'react';
import {
  LineChart,
  BarChart3,
  Scale,
  ClipboardList,
  Sigma,
  Plus,
  Trash2,
  RotateCcw,
  CheckCircle2,
  XCircle,
  FlaskConical,
} from 'lucide-react';
import {
  CLAIM_CARDS_43,
  COMPARISON_CHALLENGES_43,
  Conservation43ChartKind,
  Conservation43Evaluation,
  Conservation43Params,
  ConservationTrialPoint,
  LAB_PROCEDURES_43,
  PROCEDURE_CHECKS_43,
  buildComparisonRows43,
  buildConservationChartData43,
  buildLawSteps43,
  buildMomentumBarModel43,
  getChartTabLabels43,
} from '@/lib/physics/conservation-momentum-4-3';

export type Conservation43Tab = '1B' | '1A' | '2C' | '3A' | '3B';

interface Conservation43AnalysisPanelProps {
  params: Conservation43Params;
  evaluation: Conservation43Evaluation;
  activeTab: Conservation43Tab;
  onChangeTab: (tab: Conservation43Tab) => void;
  trials: ConservationTrialPoint[];
  onPlotCurrentTrial: () => void;
  onClearTrials: () => void;
  onApplyPreset: (preset: Partial<Conservation43Params>) => void;
}

export const Conservation43AnalysisPanel: React.FC<Conservation43AnalysisPanelProps> = ({
  params,
  evaluation,
  activeTab,
  onChangeTab,
  trials,
  onPlotCurrentTrial,
  onClearTrials,
  onApplyPreset,
}) => {
  const [chartKind, setChartKind] = useState<Conservation43ChartKind>('primary');
  const [selectedProcIdx, setSelectedProcIdx] = useState<number>(0);
  const [compareAnswers, setCompareAnswers] = useState<Record<string, number>>({});
  const [procAnswers, setProcAnswers] = useState<Record<string, number>>({});
  const [claimAnswers, setClaimAnswers] = useState<Record<string, boolean>>({});

  const chartTabs = useMemo(() => getChartTabLabels43(params.mode), [params.mode]);
  const chart = useMemo(
    () => buildConservationChartData43(params, evaluation, chartKind),
    [params, evaluation, chartKind],
  );
  const barModel = useMemo(
    () => buildMomentumBarModel43(params, evaluation),
    [params, evaluation],
  );
  const comparisonRows = useMemo(
    () => buildComparisonRows43(params, evaluation),
    [params, evaluation],
  );
  const lawSteps = useMemo(
    () => buildLawSteps43(params, evaluation),
    [params, evaluation],
  );

  const visibleTrials = useMemo(
    () => trials.filter(tr => tr.mode === params.mode),
    [trials, params.mode],
  );

  const W = 308;
  const H = 186;
  const padL = 42;
  const padR = 14;
  const padT = 16;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toX = (val: number) =>
    padL + ((val - chart.xMin) / Math.max(1e-6, chart.xMax - chart.xMin)) * plotW;
  const toY = (val: number) =>
    padT + (1 - (val - chart.yMin) / Math.max(1e-6, chart.yMax - chart.yMin)) * plotH;
  const clampPx = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

  const polylineA = chart.curveA
    .map(pt => `${toX(pt.x).toFixed(1)},${clampPx(toY(pt.y), padT, H - padB).toFixed(1)}`)
    .join(' ');
  const polylineB = chart.curveB
    ? chart.curveB
        .map(pt => `${toX(pt.x).toFixed(1)},${clampPx(toY(pt.y), padT, H - padB).toFixed(1)}`)
        .join(' ')
    : null;
  const polylineC = chart.curveC
    ? chart.curveC
        .map(pt => `${toX(pt.x).toFixed(1)},${clampPx(toY(pt.y), padT, H - padB).toFixed(1)}`)
        .join(' ')
    : null;

  const getTrialXY = (tr: ConservationTrialPoint) => {
    if (chartKind === 'primary') return { x: tr.xPrimary, y: tr.yPrimary };
    if (chartKind === 'secondary') return { x: tr.xSecondary, y: tr.ySecondary };
    return { x: tr.xTertiary, y: tr.yTertiary };
  };

  const verifiedComp = COMPARISON_CHALLENGES_43.filter(
    q => compareAnswers[q.id] === q.correctIndex,
  ).length;
  const verifiedProc = PROCEDURE_CHECKS_43.filter(
    q => procAnswers[q.id] === q.correctIndex,
  ).length;
  const verifiedClaims = CLAIM_CARDS_43.filter(
    q => claimAnswers[q.id] === q.isTrue,
  ).length;

  const tabs: Array<{ id: Conservation43Tab; label: string; icon: React.ReactNode }> = [
    { id: '1B', label: '1.B', icon: <LineChart className="w-3 h-3" /> },
    { id: '1A', label: '1.A', icon: <BarChart3 className="w-3 h-3" /> },
    { id: '2C', label: '2.C', icon: <Scale className="w-3 h-3" /> },
    { id: '3A', label: '3.A', icon: <ClipboardList className="w-3 h-3" /> },
    { id: '3B', label: '3.B', icon: <Sigma className="w-3 h-3" /> },
  ];

  const activeProc = LAB_PROCEDURES_43[selectedProcIdx] ?? LAB_PROCEDURES_43[0];

  return (
    <aside className="fixed right-3 top-[68px] z-20 w-[348px] max-h-[calc(100vh-146px)] bg-[var(--surface-elevated)]/92 border border-emerald-500/25 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-200">
      {/* Header + 5 CED Suggested Skills Tabs (1.B, 1.A, 2.C, 3.A, 3.B) */}
      <div className="px-3 pt-2.5 pb-2 border-b border-emerald-500/20 bg-emerald-950/30">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
            Suggested Skills · Topic 4.3
          </span>
          <span className="text-[10px] font-mono text-slate-400">LO 4.3.A &amp; 4.3.B</span>
        </div>
        <div className="grid grid-cols-5 gap-1 bg-slate-950/80 p-1 rounded-xl border border-emerald-500/20">
          {tabs.map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeTab(t.id)}
              className={`py-1.5 rounded-lg text-[10px] font-mono font-bold flex items-center justify-center gap-0.5 transition cursor-pointer ${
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
        {/* ================================================================ */}
        {/* TAB 1.B — QUANTITATIVE GRAPHS & PLOTTING DATA                    */}
        {/* ================================================================ */}
        {activeTab === '1B' && (
          <>
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-bold text-white">
                Quantitative Graphs &amp; Plots (1.B)
              </div>
              <button
                type="button"
                onClick={onPlotCurrentTrial}
                className="px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-300 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Plot Data</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1 bg-slate-950/70 p-1 rounded-xl border border-white/10">
              {chartTabs.map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setChartKind(opt.id)}
                  className={`py-1 rounded-lg text-[9.5px] font-mono font-bold transition cursor-pointer truncate px-1 ${
                    chartKind === opt.id
                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-[var(--surface-canvas)] border border-emerald-500/20 p-2">
              <div className="flex items-center justify-between text-[10px] mb-1 gap-1">
                <span className="font-semibold text-emerald-300 truncate">{chart.title}</span>
                {chart.curveCLabel && (
                  <span className="font-mono text-[8.5px] text-sky-300 shrink-0">
                    - - {chart.curveCLabel}
                  </span>
                )}
              </div>

              <svg
                viewBox={`0 0 ${W} ${H}`}
                className="w-full h-auto block select-none"
                role="img"
                aria-label={chart.title}
              >
                {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
                  const yVal = chart.yMin + (chart.yMax - chart.yMin) * frac;
                  const py = toY(yVal);
                  return (
                    <g key={idx}>
                      <line
                        x1={padL}
                        y1={py}
                        x2={W - padR}
                        y2={py}
                        stroke="rgba(148,163,184,0.14)"
                        strokeWidth="1"
                      />
                      <text
                        x={padL - 5}
                        y={py + 3}
                        textAnchor="end"
                        fill="#94a3b8"
                        fontSize="8.5"
                        fontFamily="ui-monospace, monospace"
                      >
                        {Math.abs(yVal) >= 100 ? yVal.toFixed(0) : yVal.toFixed(1)}
                      </text>
                    </g>
                  );
                })}

                {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
                  const xVal = chart.xMin + (chart.xMax - chart.xMin) * frac;
                  const px = toX(xVal);
                  return (
                    <g key={idx}>
                      <line
                        x1={px}
                        y1={padT}
                        x2={px}
                        y2={H - padB}
                        stroke="rgba(148,163,184,0.1)"
                        strokeWidth="1"
                      />
                      <text
                        x={px}
                        y={H - padB + 11}
                        textAnchor="middle"
                        fill="#94a3b8"
                        fontSize="8.5"
                        fontFamily="ui-monospace, monospace"
                      >
                        {Math.abs(xVal) >= 100 ? xVal.toFixed(0) : xVal.toFixed(1)}
                      </text>
                    </g>
                  );
                })}

                <line
                  x1={padL}
                  y1={padT}
                  x2={padL}
                  y2={H - padB}
                  stroke="rgba(16,185,129,0.45)"
                  strokeWidth="1.2"
                />
                <line
                  x1={padL}
                  y1={H - padB}
                  x2={W - padR}
                  y2={H - padB}
                  stroke="rgba(16,185,129,0.45)"
                  strokeWidth="1.2"
                />

                {chart.refLines.map((ref, idx) => {
                  if (ref.axis === 'x') {
                    if (ref.value < chart.xMin || ref.value > chart.xMax) return null;
                    const px = toX(ref.value);
                    return (
                      <g key={idx}>
                        <line
                          x1={px}
                          y1={padT}
                          x2={px}
                          y2={H - padB}
                          stroke={ref.color}
                          strokeDasharray="4 3"
                          strokeWidth="1.1"
                          opacity="0.75"
                        />
                        {ref.label && (
                          <text
                            x={clampPx(px + 3, padL + 4, W - padR - 55)}
                            y={padT + 10}
                            fill={ref.color}
                            fontSize="8"
                            fontFamily="ui-monospace, monospace"
                          >
                            {ref.label}
                          </text>
                        )}
                      </g>
                    );
                  }
                  if (ref.value < chart.yMin || ref.value > chart.yMax) return null;
                  const py = toY(ref.value);
                  return (
                    <g key={idx}>
                      <line
                        x1={padL}
                        y1={py}
                        x2={W - padR}
                        y2={py}
                        stroke={ref.color}
                        strokeDasharray="4 3"
                        strokeWidth="1.1"
                        opacity="0.75"
                      />
                      {ref.label && (
                        <text
                          x={W - padR - 2}
                          y={py - 3}
                          textAnchor="end"
                          fill={ref.color}
                          fontSize="8"
                          fontFamily="ui-monospace, monospace"
                        >
                          {ref.label}
                        </text>
                      )}
                    </g>
                  );
                })}

                {polylineC && (
                  <polyline
                    points={polylineC}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.7"
                    strokeDasharray="5 3"
                  />
                )}
                {polylineB && (
                  <polyline
                    points={polylineB}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="1.9"
                  />
                )}
                <polyline points={polylineA} fill="none" stroke="#34d399" strokeWidth="2.1" />

                {visibleTrials.map(tr => {
                  const pt = getTrialXY(tr);
                  return (
                    <circle
                      key={tr.id}
                      cx={clampPx(toX(pt.x), padL, W - padR)}
                      cy={clampPx(toY(pt.y), padT, H - padB)}
                      r={3.2}
                      fill="#38bdf8"
                      stroke="#030a08"
                      strokeWidth="1"
                    />
                  );
                })}

                {chart.secondaryPoint && (
                  <circle
                    cx={clampPx(toX(chart.secondaryPoint.x), padL, W - padR)}
                    cy={clampPx(toY(chart.secondaryPoint.y), padT, H - padB)}
                    r={4.5}
                    fill="#f59e0b"
                    stroke="#ffffff"
                    strokeWidth="1.2"
                  />
                )}

                <circle
                  cx={clampPx(toX(chart.currentPoint.x), padL, W - padR)}
                  cy={clampPx(toY(chart.currentPoint.y), padT, H - padB)}
                  r={5}
                  fill="#10b981"
                  stroke="#ffffff"
                  strokeWidth="1.6"
                />

                <text
                  x={padL + plotW / 2}
                  y={H - 4}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize="8.8"
                >
                  {chart.xLabel}
                </text>
                <text
                  x={11}
                  y={padT + plotH / 2}
                  textAnchor="middle"
                  fill="#cbd5e1"
                  fontSize="8.8"
                  transform={`rotate(-90 11 ${padT + plotH / 2})`}
                >
                  {chart.yLabel}
                </text>
              </svg>
            </div>

            <div className="p-2.5 rounded-xl bg-emerald-950/35 border border-emerald-500/25 text-[11px] text-emerald-100 leading-relaxed">
              <div className="text-[9.5px] font-mono uppercase text-emerald-400 font-bold mb-0.5">
                Skill 1.B Quantitative Takeaway
              </div>
              {chart.takeaway}
            </div>

            {/* Plotted Measurements */}
            <div className="rounded-xl bg-slate-950/80 border border-white/10 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">
                  Plotted Data ({visibleTrials.length})
                </span>
                {visibleTrials.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearTrials}
                    className="text-[10px] text-rose-300 hover:text-rose-200 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
              {visibleTrials.length === 0 ? (
                <div className="text-[10.5px] text-slate-400">
                  Adjust parameters and click <strong className="text-sky-300">Plot Data</strong> to
                  record points directly onto the graph.
                </div>
              ) : (
                <div className="max-h-24 overflow-y-auto space-y-1 font-mono text-[10px]">
                  {visibleTrials.map((tr, i) => {
                    const pt = getTrialXY(tr);
                    return (
                      <div
                        key={tr.id}
                        className="flex items-center justify-between px-2 py-1 rounded bg-white/[0.03] border border-white/5"
                      >
                        <span className="text-sky-300">
                          #{i + 1} {tr.label}
                        </span>
                        <span className="text-slate-300">
                          ({pt.x.toFixed(1)}, {pt.y.toFixed(1)})
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {/* ================================================================ */}
        {/* TAB 1.A — MOMENTUM BAR CHARTS, DIAGRAMS & TABLES                 */}
        {/* ================================================================ */}
        {activeTab === '1A' && (
          <div className="space-y-3">
            <div className="text-[11px] font-bold text-white">
              Momentum Bar Chart &amp; Schematic (Skill 1.A)
            </div>

            {/* Signed Momentum Bar Chart SVG */}
            <div className="rounded-xl bg-[var(--surface-canvas)] border border-emerald-500/20 p-2.5 space-y-2">
              <div className="text-[10px] font-mono text-emerald-300 font-semibold">
                {barModel.title}
              </div>

              {(() => {
                const allCols = [
                  ...barModel.initialBars.map(b => ({ ...b, group: 'INITIAL' })),
                  { ...barModel.impulseBar, group: 'J_EXT' },
                  ...barModel.finalBars.map(b => ({ ...b, group: 'FINAL' })),
                ];
                const bW = 308;
                const bH = 148;
                const zeroY = 74;
                const maxBarH = 50;
                const colW = bW / Math.max(1, allCols.length);

                return (
                  <svg viewBox={`0 0 ${bW} ${bH}`} className="w-full h-auto block select-none">
                    <line
                      x1={8}
                      y1={zeroY}
                      x2={bW - 8}
                      y2={zeroY}
                      stroke="rgba(148,163,184,0.45)"
                      strokeWidth="1.2"
                    />
                    <text x={8} y={12} fill="#94a3b8" fontSize="8" fontFamily="monospace">
                      +p
                    </text>
                    <text x={8} y={bH - 6} fill="#94a3b8" fontSize="8" fontFamily="monospace">
                      −p
                    </text>
                    {allCols.map((col, idx) => {
                      const cx = idx * colW + colW * 0.5;
                      const barWidth = Math.min(26, colW * 0.62);
                      const h = (Math.abs(col.value) / barModel.maxAbs) * maxBarH;
                      const yTop = col.value >= 0 ? zeroY - h : zeroY;
                      return (
                        <g key={idx}>
                          <rect
                            x={cx - barWidth * 0.5}
                            y={yTop}
                            width={barWidth}
                            height={Math.max(2, h)}
                            rx={3}
                            fill={col.color}
                            fillOpacity={0.82}
                          />
                          <text
                            x={cx}
                            y={col.value >= 0 ? yTop - 4 : yTop + Math.max(2, h) + 9}
                            textAnchor="middle"
                            fill="#f8fafc"
                            fontSize="8"
                            fontFamily="ui-monospace, monospace"
                          >
                            {col.value.toFixed(1)}
                          </text>
                          <text
                            x={cx}
                            y={zeroY + (col.value >= 0 ? 11 : -4)}
                            textAnchor="middle"
                            fill="#cbd5e1"
                            fontSize="7.5"
                            fontFamily="ui-monospace, monospace"
                          >
                            {col.label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                );
              })()}
            </div>

            {/* System Interaction Schematic Summary */}
            <div className="p-2.5 rounded-xl bg-slate-950/85 border border-white/10 space-y-2">
              <div className="text-[10px] font-mono uppercase text-emerald-400 font-bold">
                Interaction &amp; Boundary Audit
              </div>
              <div className="p-2 rounded-lg bg-emerald-950/30 border border-emerald-500/20 text-[10.5px] text-emerald-100">
                <span className="font-mono font-bold text-emerald-300">INTERNAL: </span>
                {barModel.internalInteractionText}
              </div>
              <div className="p-2 rounded-lg bg-sky-950/30 border border-sky-500/20 text-[10.5px] text-sky-100">
                <span className="font-mono font-bold text-sky-300">EXTERNAL: </span>
                {barModel.externalInteractionText}
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2.C — SCENARIO COMPARISON                                    */}
        {/* ================================================================ */}
        {activeTab === '2C' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-bold text-white">
                Compare Physical Quantities (Skill 2.C)
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-bold">
                {verifiedComp}/{COMPARISON_CHALLENGES_43.length} Solved
              </span>
            </div>

            <div className="rounded-xl bg-slate-950/85 border border-white/10 overflow-hidden">
              <div className="px-2.5 py-1.5 bg-emerald-950/35 border-b border-emerald-500/20 text-[10px] font-mono uppercase text-emerald-300 font-bold">
                Live Conservation Matrix
              </div>
              <div className="divide-y divide-white/5">
                {comparisonRows.map((row, idx) => (
                  <div key={idx} className="p-2 space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-200 font-semibold">{row.quantity}</span>
                      <span className="font-mono text-emerald-300 font-bold">{row.relation}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                      <div className="px-2 py-1 rounded bg-white/[0.03] border border-white/5 flex justify-between">
                        <span className="text-slate-400">{row.colALabel}</span>
                        <span className="text-white font-semibold">{row.colAValue}</span>
                      </div>
                      <div className="px-2 py-1 rounded bg-white/[0.03] border border-white/5 flex justify-between">
                        <span className="text-slate-400">{row.colBLabel}</span>
                        <span className="text-amber-200 font-semibold">{row.colBValue}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">
                  AP 2.C Comparison Checks
                </span>
                {Object.keys(compareAnswers).length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCompareAnswers({})}
                    className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              {COMPARISON_CHALLENGES_43.map(ch => {
                const chosen = compareAnswers[ch.id];
                const answered = chosen !== undefined;
                const isCorrect = chosen === ch.correctIndex;
                return (
                  <div
                    key={ch.id}
                    className="p-2.5 rounded-xl bg-slate-950/80 border border-white/10 space-y-2"
                  >
                    <div className="flex items-center justify-between text-[9.5px] font-mono">
                      <span className="text-emerald-400 font-bold">{ch.ek}</span>
                      {answered && (
                        <span
                          className={`font-bold ${
                            isCorrect ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {isCorrect ? 'Correct' : 'Check Ratio'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-100 leading-snug">{ch.prompt}</p>
                    <div className="grid grid-cols-2 gap-1">
                      {ch.options.map((opt, idx) => {
                        let cls =
                          'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/10';
                        if (answered) {
                          if (idx === ch.correctIndex) {
                            cls =
                              'bg-emerald-500/25 border-emerald-400/60 text-emerald-200 font-bold';
                          } else if (chosen === idx) {
                            cls = 'bg-rose-500/25 border-rose-400/60 text-rose-200';
                          }
                        }
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              setCompareAnswers(prev => ({ ...prev, [ch.id]: idx }))
                            }
                            className={`px-2 py-1.5 rounded-lg border text-[10px] font-mono text-left transition cursor-pointer ${cls}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {answered && (
                      <div className="text-[10.5px] text-slate-300 bg-white/[0.03] rounded-lg p-2 border border-white/10 leading-snug">
                        {ch.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 3.A — EXPERIMENTAL PROCEDURES                                */}
        {/* ================================================================ */}
        {activeTab === '3A' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-bold text-white">
                Experimental Design (Skill 3.A)
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-bold">
                {verifiedProc}/{PROCEDURE_CHECKS_43.length} Checks
              </span>
            </div>

            {/* Lab Procedure Blueprint Selector */}
            <div className="grid grid-cols-3 gap-1 bg-slate-950/70 p-1 rounded-xl border border-white/10">
              {LAB_PROCEDURES_43.map((proc, idx) => (
                <button
                  key={proc.id}
                  type="button"
                  onClick={() => setSelectedProcIdx(idx)}
                  className={`py-1 rounded-lg text-[10px] font-mono font-bold transition cursor-pointer ${
                    selectedProcIdx === idx
                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Lab #{idx + 1}
                </button>
              ))}
            </div>

            <div className="p-2.5 rounded-xl bg-slate-950/85 border border-emerald-500/20 space-y-2 text-[10.5px]">
              <div className="font-bold text-emerald-300 text-[11px]">{activeProc.title}</div>
              <div>
                <span className="font-mono text-[9.5px] text-sky-300 uppercase font-bold">
                  Question:{' '}
                </span>
                <span className="text-slate-200">{activeProc.question}</span>
              </div>
              <div>
                <span className="font-mono text-[9.5px] text-amber-300 uppercase font-bold">
                  Apparatus:{' '}
                </span>
                <span className="text-slate-300">{activeProc.apparatus}</span>
              </div>
              <div>
                <span className="font-mono text-[9.5px] text-emerald-300 uppercase font-bold">
                  Controls:{' '}
                </span>
                <span className="text-slate-300">{activeProc.controls}</span>
              </div>
              <div>
                <span className="font-mono text-[9.5px] text-purple-300 uppercase font-bold">
                  Analysis:{' '}
                </span>
                <span className="text-slate-300">{activeProc.analysisPlan}</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">
                  AP 3.A Procedure Checks
                </span>
                {Object.keys(procAnswers).length > 0 && (
                  <button
                    type="button"
                    onClick={() => setProcAnswers({})}
                    className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              {PROCEDURE_CHECKS_43.map(ch => {
                const chosen = procAnswers[ch.id];
                const answered = chosen !== undefined;
                const isCorrect = chosen === ch.correctIndex;
                return (
                  <div
                    key={ch.id}
                    className="p-2.5 rounded-xl bg-slate-950/80 border border-white/10 space-y-2"
                  >
                    <div className="flex items-center justify-between text-[9.5px] font-mono">
                      <span className="text-emerald-400 font-bold">{ch.ek}</span>
                      {answered && (
                        <span
                          className={`font-bold ${
                            isCorrect ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {isCorrect ? 'Valid Design' : 'Re-check Setup'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-100 leading-snug">{ch.prompt}</p>
                    <div className="space-y-1">
                      {ch.options.map((opt, idx) => {
                        let cls =
                          'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/10';
                        if (answered) {
                          if (idx === ch.correctIndex) {
                            cls =
                              'bg-emerald-500/25 border-emerald-400/60 text-emerald-200 font-bold';
                          } else if (chosen === idx) {
                            cls = 'bg-rose-500/25 border-rose-400/60 text-rose-200';
                          }
                        }
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              setProcAnswers(prev => ({ ...prev, [ch.id]: idx }))
                            }
                            className={`w-full px-2.5 py-1.5 rounded-lg border text-[10.5px] text-left transition cursor-pointer ${cls}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {answered && (
                      <div className="text-[10.5px] text-slate-300 bg-white/[0.03] rounded-lg p-2 border border-white/10 leading-snug">
                        {ch.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 3.B — APPLY LAW & TEST CLAIMS                                */}
        {/* ================================================================ */}
        {activeTab === '3B' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-bold text-white">
                Apply Conservation Law (Skill 3.B)
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-bold">
                {verifiedClaims}/{CLAIM_CARDS_43.length} Verified
              </span>
            </div>

            {lawSteps.map(s => (
              <div
                key={s.step}
                className="p-2.5 rounded-xl bg-slate-950/85 border border-emerald-500/20 space-y-1"
              >
                <div className="flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[9.5px] font-mono font-bold flex items-center justify-center shrink-0">
                    {s.step}
                  </span>
                  <span className="text-[11px] font-bold text-emerald-200">{s.title}</span>
                </div>
                <div className="px-2 py-1.5 rounded-lg bg-[var(--surface-canvas)] border border-white/10 font-mono text-[10.5px] text-white break-words">
                  {s.equation}
                </div>
                <div className="text-[10.5px] text-slate-300 leading-snug">{s.note}</div>
              </div>
            ))}

            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">
                  Law-Application Claims (Test in 3D Lab)
                </span>
                {Object.keys(claimAnswers).length > 0 && (
                  <button
                    type="button"
                    onClick={() => setClaimAnswers({})}
                    className="text-[10px] text-slate-400 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {CLAIM_CARDS_43.map(card => {
                const userVal = claimAnswers[card.id];
                const answered = userVal !== undefined;
                const isCorrect = userVal === card.isTrue;
                return (
                  <div
                    key={card.id}
                    className="p-2.5 rounded-xl bg-slate-950/85 border border-white/10 space-y-2"
                  >
                    <div className="flex items-center justify-between text-[9.5px] font-mono">
                      <span className="text-emerald-400 font-bold">EK {card.ek}</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onApplyPreset(card.testPreset)}
                          className="px-2 py-0.5 rounded-md bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-sky-300 flex items-center gap-1 cursor-pointer transition"
                        >
                          <FlaskConical className="w-3 h-3" />
                          <span>Test in 3D Lab</span>
                        </button>
                        {answered && (
                          <span
                            className={`flex items-center gap-1 font-bold ${
                              isCorrect ? 'text-emerald-300' : 'text-rose-300'
                            }`}
                          >
                            {isCorrect ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <XCircle className="w-3 h-3" />
                            )}
                            <span>{isCorrect ? 'Verified' : 'Re-check'}</span>
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-100 leading-snug">
                      &ldquo;{card.claim}&rdquo;
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setClaimAnswers(prev => ({ ...prev, [card.id]: true }))
                        }
                        className={`py-1.5 rounded-lg border text-[10.5px] font-bold transition cursor-pointer ${
                          userVal === true
                            ? card.isTrue
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                              : 'bg-rose-500/25 border-rose-400 text-rose-200'
                            : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        True (Supported)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setClaimAnswers(prev => ({ ...prev, [card.id]: false }))
                        }
                        className={`py-1.5 rounded-lg border text-[10.5px] font-bold transition cursor-pointer ${
                          userVal === false
                            ? !card.isTrue
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                              : 'bg-rose-500/25 border-rose-400 text-rose-200'
                            : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        False (Refuted)
                      </button>
                    </div>
                    {answered && (
                      <div className="p-2 rounded-lg bg-white/[0.03] border border-white/10 text-[10.5px] text-slate-300 leading-snug">
                        {card.justification}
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
};
