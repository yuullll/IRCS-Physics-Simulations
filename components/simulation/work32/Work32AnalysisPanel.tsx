'use client';

import React, { useMemo, useState } from 'react';
import {
  Table2,
  LineChart,
  Sigma,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Sparkles,
  Trash2,
  Plus,
  Play,
} from 'lucide-react';
import {
  CLAIM_AUDIT_CARDS_32,
  DERIVATION_QUIZ_32,
  SCALING_PREDICTIONS_32,
  SKETCH_CHALLENGES_32,
  Work32ChartKind,
  Work32Evaluation,
  Work32Params,
  WorkTrialPoint32,
  buildDerivationSteps32,
  buildWorkChartData32,
  buildWorkTableRows32,
  getChartTabLabels32,
} from '@/lib/physics/work-3-2';

export type Work32Tab = '1A' | '1C' | '2A' | '2D' | '3B';

interface Work32AnalysisPanelProps {
  params: Work32Params;
  evaluation: Work32Evaluation;
  activeTab: Work32Tab;
  onChangeTab: (tab: Work32Tab) => void;
  trials: WorkTrialPoint32[];
  onPlotCurrentTrial: () => void;
  onClearTrials: () => void;
  onApplyPreset: (preset: Partial<Work32Params>) => void;
}

const MiniSketchSvg: React.FC<{
  shape: 'flat_pos' | 'lin_neg' | 'cosine_flip' | 'flat_zero';
}> = ({ shape }) => {
  return (
    <svg viewBox="0 0 64 36" className="w-12 h-7 shrink-0 rounded bg-slate-950/90 border border-white/10">
      <line x1="6" y1="18" x2="58" y2="18" stroke="#475569" strokeWidth="1" />
      <line x1="8" y1="4" x2="8" y2="32" stroke="#475569" strokeWidth="1" />
      {shape === 'flat_pos' && (
        <>
          <rect x="8" y="9" width="46" height="9" fill="#10b981" fillOpacity="0.22" />
          <line x1="8" y1="9" x2="54" y2="9" stroke="#34d399" strokeWidth="2" />
        </>
      )}
      {shape === 'lin_neg' && (
        <>
          <polygon points="8,18 54,18 54,31" fill="#fb7185" fillOpacity="0.25" />
          <line x1="8" y1="18" x2="54" y2="31" stroke="#fb7185" strokeWidth="2" />
        </>
      )}
      {shape === 'flat_zero' && (
        <line x1="8" y1="18" x2="54" y2="18" stroke="#38bdf8" strokeWidth="2.4" />
      )}
      {shape === 'cosine_flip' && (
        <path
          d="M 8 7 Q 20 7, 31 18 T 54 29"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="2"
        />
      )}
    </svg>
  );
};

export const Work32AnalysisPanel: React.FC<Work32AnalysisPanelProps> = ({
  params,
  evaluation,
  activeTab,
  onChangeTab,
  trials,
  onPlotCurrentTrial,
  onClearTrials,
  onApplyPreset,
}) => {
  const [chartKind, setChartKind] = useState<Work32ChartKind>('primary');

  // Interactive check states
  const [sketchIdx, setSketchIdx] = useState(0);
  const [sketchPick, setSketchPick] = useState<number | null>(null);

  const [derivIdx, setDerivIdx] = useState(0);
  const [derivPick, setDerivPick] = useState<number | null>(null);

  const [scaleIdx, setScaleIdx] = useState(0);
  const [scalePick, setScalePick] = useState<number | null>(null);

  // Interactive 2.D factor explorer
  const [factorF, setFactorF] = useState<number>(1);
  const [factorD, setFactorD] = useState<number>(2);
  const [factorTheta, setFactorTheta] = useState<number>(60);

  const [claimAnswers, setClaimAnswers] = useState<Record<string, boolean | null>>({});

  const tableRows = useMemo(
    () => buildWorkTableRows32(params, evaluation),
    [params, evaluation],
  );
  const chartTabs = useMemo(() => getChartTabLabels32(params.mode), [params.mode]);
  const chartData = useMemo(
    () => buildWorkChartData32(params, evaluation, chartKind),
    [params, evaluation, chartKind],
  );
  const derivationSteps = useMemo(
    () => buildDerivationSteps32(params, evaluation),
    [params, evaluation],
  );

  const modeTrials = useMemo(
    () => trials.filter(tr => tr.mode === params.mode),
    [trials, params.mode],
  );

  // SVG Coordinate mapping for 1.C chart
  const svgW = 304;
  const svgH = 166;
  const padL = 38;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const mapX = (x: number) => {
    const span = chartData.xMax - chartData.xMin || 1;
    return padL + ((x - chartData.xMin) / span) * plotW;
  };
  const mapY = (y: number) => {
    const span = chartData.yMax - chartData.yMin || 1;
    return padT + plotH - ((y - chartData.yMin) / span) * plotH;
  };
  const zeroY = mapY(Math.max(chartData.yMin, Math.min(chartData.yMax, 0)));

  const buildPathD = (pts: Array<{ x: number; y: number }>) =>
    pts
      .map(
        (pt, i) =>
          `${i === 0 ? 'M' : 'L'} ${mapX(pt.x).toFixed(1)} ${mapY(pt.y).toFixed(1)}`,
      )
      .join(' ');

  // Split signed area shading into positive (emerald) and negative (rose) sub-polygons
  const areaPolygons = useMemo(() => {
    if (!chartData.shadeArea || chartData.shadeArea.points.length < 2) return [];
    const pts = chartData.shadeArea.points;
    const polys: Array<{ points: string; isPositive: boolean }> = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const midY = 0.5 * (a.y + b.y);
      const x1 = mapX(a.x).toFixed(1);
      const y1 = mapY(a.y).toFixed(1);
      const x2 = mapX(b.x).toFixed(1);
      const y2 = mapY(b.y).toFixed(1);
      const zy = zeroY.toFixed(1);
      polys.push({
        points: `${x1},${zy} ${x1},${y1} ${x2},${y2} ${x2},${zy}`,
        isPositive: midY >= 0,
      });
    }
    return polys;
  }, [chartData, zeroY]);

  const tabItems: Array<{ id: Work32Tab; label: string; icon: React.ReactNode }> = [
    { id: '1A', label: '1.A', icon: <Table2 className="w-3 h-3" /> },
    { id: '1C', label: '1.C', icon: <LineChart className="w-3 h-3" /> },
    { id: '2A', label: '2.A', icon: <Sigma className="w-3 h-3" /> },
    { id: '2D', label: '2.D', icon: <TrendingUp className="w-3 h-3" /> },
    { id: '3B', label: '3.B', icon: <Sparkles className="w-3 h-3" /> },
  ];

  // Visual energy bar data for 1.A
  const energyBars = useMemo(() => {
    if (params.mode === 'dot_product') {
      const d = evaluation.dot;
      return [
        { label: 'K_i', val: d.kInitialJ, color: 'bg-sky-400' },
        { label: 'W_app', val: d.workAppliedTotalJ, color: d.workAppliedTotalJ >= 0 ? 'bg-emerald-400' : 'bg-rose-400' },
        { label: 'W_f', val: d.workFrictionTotalJ, color: 'bg-rose-400' },
        { label: 'K_f', val: d.kFinalJ, color: 'bg-emerald-300' },
      ];
    }
    if (params.mode === 'variable_force') {
      const v = evaluation.variable;
      return [
        { label: '+Area', val: v.positiveAreaJ, color: 'bg-emerald-400' },
        { label: '−Area', val: v.negativeAreaJ, color: 'bg-rose-400' },
        { label: '∫F·dx', val: v.exactWorkTotalJ, color: v.exactWorkTotalJ >= 0 ? 'bg-sky-400' : 'bg-amber-400' },
      ];
    }
    if (params.mode === 'conservative_paths') {
      const c = evaluation.paths;
      return [
        { label: 'W_g (All)', val: c.active.workGravityJ, color: 'bg-sky-400' },
        { label: 'W_f P1', val: c.paths.direct.workFrictionJ, color: 'bg-amber-400' },
        { label: 'W_f P2', val: c.paths.stepped.workFrictionJ, color: 'bg-orange-400' },
        { label: 'W_f P3', val: c.paths.detour.workFrictionJ, color: 'bg-rose-400' },
      ];
    }
    const r = evaluation.perp;
    return [
      { label: 'K_0', val: r.kInitialJ, color: 'bg-sky-400' },
      { label: 'W⊥', val: 0, color: 'bg-amber-400' },
      { label: 'W∥', val: r.workParallelJ, color: r.workParallelJ >= 0 ? 'bg-emerald-400' : 'bg-rose-400' },
      { label: 'K(t)', val: r.kCurrentJ, color: 'bg-emerald-300' },
    ];
  }, [params.mode, evaluation]);

  const maxBarAbs = Math.max(20, ...energyBars.map(b => Math.abs(b.val)));

  const activeSketch = SKETCH_CHALLENGES_32[sketchIdx % SKETCH_CHALLENGES_32.length];
  const activeDeriv = DERIVATION_QUIZ_32[derivIdx % DERIVATION_QUIZ_32.length];
  const activeScale = SCALING_PREDICTIONS_32[scaleIdx % SCALING_PREDICTIONS_32.length];
  const factorResult = factorF * factorD * Math.cos((factorTheta * Math.PI) / 180);

  return (
    <aside className="fixed right-3 top-[68px] z-20 w-[346px] max-h-[calc(100vh-146px)] bg-[var(--surface-elevated)]/92 border border-emerald-500/25 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-200">
      {/* Header & 5 Suggested AP Skills Tabs */}
      <div className="px-3 py-2 border-b border-emerald-500/20 bg-emerald-950/30">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400 whitespace-nowrap">
            AP 3.2 Skills Lab
          </span>
          <span className="text-[9.5px] font-mono text-slate-400 whitespace-nowrap">
            1.A · 1.C · 2.A · 2.D · 3.B
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1">
          {tabItems.map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeTab(t.id)}
              className={`py-1.5 px-1 rounded-lg border text-[10px] font-mono font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                activeTab === t.id
                  ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow'
                  : 'bg-slate-950/75 border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {/* ================================================================ */}
        {/* TAB 1.A — FORCE & WORK TABLE + ENERGY TRANSFER BAR CHART         */}
        {/* ================================================================ */}
        {activeTab === '1A' && (
          <div className="space-y-3">
            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold uppercase text-emerald-300">
                  1.A Work &amp; Force Classification Table
                </span>
                <span className="text-[9.5px] font-mono text-slate-400">Scalar (J)</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[10px] border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400 font-mono text-left">
                      <th className="py-1 pr-1.5">Force / Term</th>
                      <th className="py-1 px-1">Type</th>
                      <th className="py-1 pl-1 text-right">Work (J)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {tableRows.map((row, i) => (
                      <tr key={i} className="align-top">
                        <td className="py-1.5 pr-1.5">
                          <div className="font-semibold text-slate-100 leading-tight">
                            {row.forceName}
                          </div>
                          <div className="text-[9.5px] text-slate-400">{row.angleOrNote}</div>
                        </td>
                        <td className="py-1.5 px-1">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold ${
                              row.classification === 'Conservative'
                                ? 'bg-sky-500/15 text-sky-300 border border-sky-400/25'
                                : row.classification === 'Nonconservative'
                                ? 'bg-rose-500/15 text-rose-300 border border-rose-400/25'
                                : 'bg-white/5 text-slate-300 border border-white/10'
                            }`}
                          >
                            {row.classification === 'External / Constraint'
                              ? 'External'
                              : row.classification}
                          </span>
                          <div className="text-[9px] text-slate-400 mt-0.5 leading-tight">
                            {row.energyEffect}
                          </div>
                        </td>
                        <td
                          className={`py-1.5 pl-1 text-right font-mono font-bold whitespace-nowrap ${
                            row.workJ > 0.05
                              ? 'text-emerald-300'
                              : row.workJ < -0.05
                              ? 'text-rose-300'
                              : 'text-slate-300'
                          }`}
                        >
                          {row.workJ > 0 ? '+' : ''}
                          {row.workJ.toFixed(1)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Energy Transfer Signed Bar Chart */}
            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-white/10 space-y-2">
              <div className="text-[10px] font-mono font-bold uppercase text-amber-300">
                Energy Transfer Accounting (3.2.A.1 &amp; 3.2.A.4)
              </div>
              <div className="space-y-1.5">
                {energyBars.map((bar, idx) => {
                  const pct = Math.min(100, (Math.abs(bar.val) / maxBarAbs) * 100);
                  return (
                    <div key={idx} className="space-y-0.5">
                      <div className="flex justify-between text-[10px] font-mono">
                        <span className="text-slate-300">{bar.label}</span>
                        <span
                          className={
                            bar.val > 0.05
                              ? 'text-emerald-300 font-bold'
                              : bar.val < -0.05
                              ? 'text-rose-300 font-bold'
                              : 'text-slate-400'
                          }
                        >
                          {bar.val > 0 ? '+' : ''}
                          {bar.val.toFixed(1)} J
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-900 border border-white/5 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${bar.color}`}
                          style={{ width: `${Math.max(bar.val === 0 ? 2 : 4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="text-[10px] text-slate-400 leading-relaxed pt-1 border-t border-white/5">
                Note (CED Boundary): Mechanical energy dissipated by friction converts into thermal energy and sound outside mechanical energy accounting.
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 1.C — LIVE AREA-UNDER-CURVE GRAPH & SKETCH CHECK             */}
        {/* ================================================================ */}
        {activeTab === '1C' && (
          <div className="space-y-3">
            <div className="p-2.5 rounded-xl bg-slate-950/85 border border-white/10 space-y-2">
              <div className="flex items-center justify-between gap-1">
                <div className="grid grid-cols-3 gap-1 flex-1">
                  {chartTabs.map(ct => (
                    <button
                      key={ct.id}
                      type="button"
                      onClick={() => setChartKind(ct.id)}
                      className={`py-1 px-1.5 rounded-lg border text-[9.5px] font-mono font-bold transition cursor-pointer ${
                        chartKind === ct.id
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {ct.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onPlotCurrentTrial}
                  className="py-1 px-2 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-300 text-[9.5px] font-mono font-bold flex items-center gap-0.5 cursor-pointer"
                  title="Plot current state"
                >
                  <Plus className="w-3 h-3" />
                  <span>Plot</span>
                </button>
              </div>

              <div className="text-[10.5px] font-semibold text-emerald-200 leading-tight">
                {chartData.title}
              </div>

              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20"
              >
                {/* Gridlines */}
                {[0.25, 0.5, 0.75].map(frac => (
                  <line
                    key={frac}
                    x1={padL}
                    y1={padT + frac * plotH}
                    x2={svgW - padR}
                    y2={padT + frac * plotH}
                    stroke="#0f2d24"
                    strokeWidth="1"
                  />
                ))}

                {/* Axes */}
                <line x1={padL} y1={padT} x2={padL} y2={svgH - padB} stroke="#475569" strokeWidth="1.2" />
                <line x1={padL} y1={svgH - padB} x2={svgW - padR} y2={svgH - padB} stroke="#475569" strokeWidth="1.2" />

                {/* Signed Area Shading (3.2.A.5) */}
                {areaPolygons.map((poly, idx) => (
                  <polygon
                    key={idx}
                    points={poly.points}
                    fill={poly.isPositive ? '#10b981' : '#fb7185'}
                    fillOpacity={0.28}
                  />
                ))}

                {/* Reference lines */}
                {chartData.refLines.map((rl, i) =>
                  rl.axis === 'y' ? (
                    <g key={i}>
                      <line
                        x1={padL}
                        y1={mapY(rl.value)}
                        x2={svgW - padR}
                        y2={mapY(rl.value)}
                        stroke={rl.color}
                        strokeDasharray="4 3"
                        strokeWidth="1"
                      />
                      <text
                        x={svgW - padR - 3}
                        y={mapY(rl.value) - 3}
                        fill={rl.color}
                        fontSize="8.5"
                        textAnchor="end"
                        fontFamily="monospace"
                      >
                        {rl.label}
                      </text>
                    </g>
                  ) : (
                    <g key={i}>
                      <line
                        x1={mapX(rl.value)}
                        y1={padT}
                        x2={mapX(rl.value)}
                        y2={svgH - padB}
                        stroke={rl.color}
                        strokeDasharray="3 3"
                        strokeWidth="1"
                      />
                      <text
                        x={mapX(rl.value) + 3}
                        y={padT + 9}
                        fill={rl.color}
                        fontSize="8.5"
                        fontFamily="monospace"
                      >
                        {rl.label}
                      </text>
                    </g>
                  ),
                )}

                {/* Curve B (secondary) */}
                {chartData.curveB && chartData.curveB.length > 1 && (
                  <path
                    d={buildPathD(chartData.curveB)}
                    fill="none"
                    stroke="#fb7185"
                    strokeWidth="2"
                  />
                )}

                {/* Curve A (primary) */}
                {chartData.curveA.length > 1 && (
                  <path
                    d={buildPathD(chartData.curveA)}
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="2.2"
                  />
                )}

                {/* Plotted user trials */}
                {modeTrials.map(tr => {
                  const tx =
                    chartKind === 'primary'
                      ? tr.xPrimary
                      : chartKind === 'secondary'
                      ? tr.xSecondary
                      : tr.xTertiary;
                  const ty =
                    chartKind === 'primary'
                      ? tr.yPrimary
                      : chartKind === 'secondary'
                      ? tr.ySecondary
                      : tr.yTertiary;
                  return (
                    <circle
                      key={tr.id}
                      cx={mapX(tx)}
                      cy={mapY(ty)}
                      r="3.5"
                      fill="#f59e0b"
                      stroke="#04100d"
                      strokeWidth="1"
                    />
                  );
                })}

                {/* Live current points */}
                <circle
                  cx={mapX(chartData.currentPoint.x)}
                  cy={mapY(chartData.currentPoint.y)}
                  r="4.5"
                  fill="#34d399"
                  stroke="#ffffff"
                  strokeWidth="1.4"
                />
                {chartData.secondaryPoint && (
                  <circle
                    cx={mapX(chartData.secondaryPoint.x)}
                    cy={mapY(chartData.secondaryPoint.y)}
                    r="4"
                    fill="#fb7185"
                    stroke="#ffffff"
                    strokeWidth="1.2"
                  />
                )}

                {/* Axis labels */}
                <text x={padL + plotW / 2} y={svgH - 6} fill="#94a3b8" fontSize="9" textAnchor="middle" fontFamily="monospace">
                  {chartData.xLabel}
                </text>
                <text x="4" y={padT + 8} fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                  {chartData.yMax.toFixed(0)}
                </text>
                <text x="4" y={svgH - padB} fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                  {chartData.yMin.toFixed(0)}
                </text>
              </svg>

              <div className="flex items-center justify-between text-[9.5px] font-mono text-slate-400">
                <div className="flex items-center gap-2">
                  <span className="text-emerald-300">● {chartData.curveALabel}</span>
                  {chartData.curveBLabel && (
                    <span className="text-rose-300">● {chartData.curveBLabel}</span>
                  )}
                </div>
                {modeTrials.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearTrials}
                    className="text-rose-300 hover:text-rose-200 flex items-center gap-0.5 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clear ({modeTrials.length})</span>
                  </button>
                )}
              </div>

              <div className="text-[10.5px] text-slate-300 bg-emerald-950/30 border border-emerald-500/20 rounded-lg p-2 leading-relaxed">
                {chartData.qualitativeTakeaway}
              </div>
            </div>

            {/* Interactive 1.C Sketch Recognition Check */}
            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold uppercase text-sky-300">
                  1.C Qualitative Sketch Check · {activeSketch.ek}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSketchIdx(i => (i + 1) % SKETCH_CHALLENGES_32.length);
                    setSketchPick(null);
                  }}
                  className="text-[10px] font-mono text-emerald-300 hover:underline cursor-pointer"
                >
                  Next →
                </button>
              </div>
              <p className="text-[11px] text-slate-200 leading-snug">{activeSketch.prompt}</p>
              <div className="grid grid-cols-1 gap-1.5">
                {activeSketch.options.map((opt, idx) => {
                  const chosen = sketchPick === idx;
                  const isCorrect = idx === activeSketch.correctIndex;
                  let cls = 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10';
                  if (sketchPick !== null) {
                    if (isCorrect) cls = 'bg-emerald-500/20 border-emerald-400 text-emerald-200';
                    else if (chosen) cls = 'bg-rose-500/20 border-rose-400 text-rose-200';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSketchPick(idx)}
                      className={`p-1.5 rounded-lg border flex items-center gap-2 text-left text-[10.5px] transition cursor-pointer ${cls}`}
                    >
                      <MiniSketchSvg shape={opt.shape} />
                      <span className="font-medium">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
              {sketchPick !== null && (
                <div className="text-[10.5px] p-2 rounded-lg bg-slate-900 border border-white/10 text-slate-300 leading-snug">
                  {activeSketch.explanation}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2.A — SYMBOLIC & CALCULUS DERIVATION BUILDER                 */}
        {/* ================================================================ */}
        {activeTab === '2A' && (
          <div className="space-y-3">
            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-white/10 space-y-2">
              <div className="text-[10px] font-mono font-bold uppercase text-emerald-300">
                2.A Live Symbolic &amp; Integral Derivation
              </div>
              <div className="space-y-2">
                {derivationSteps.map(st => (
                  <div
                    key={st.step}
                    className="p-2 rounded-lg bg-slate-900/90 border border-emerald-500/20 space-y-1"
                  >
                    <div className="text-[10px] font-mono font-bold text-amber-300">
                      Step {st.step}: {st.title}
                    </div>
                    <div className="font-mono text-[10.5px] text-emerald-200 bg-slate-950/90 px-2 py-1 rounded border border-white/5 break-words">
                      {st.equation}
                    </div>
                    <div className="text-[10px] text-slate-400 leading-snug">{st.note}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive 2.A Derivation Checkpoint */}
            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold uppercase text-sky-300">
                  2.A Derivation Drill · {activeDeriv.ek}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDerivIdx(i => (i + 1) % DERIVATION_QUIZ_32.length);
                    setDerivPick(null);
                  }}
                  className="text-[10px] font-mono text-emerald-300 hover:underline cursor-pointer"
                >
                  Next →
                </button>
              </div>
              <p className="text-[11px] text-slate-200 leading-snug">{activeDeriv.prompt}</p>
              <div className="grid grid-cols-2 gap-1.5">
                {activeDeriv.options.map((opt, idx) => {
                  const chosen = derivPick === idx;
                  const isCorrect = idx === activeDeriv.correctIndex;
                  let cls = 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10';
                  if (derivPick !== null) {
                    if (isCorrect) cls = 'bg-emerald-500/25 border-emerald-400 text-emerald-200 font-bold';
                    else if (chosen) cls = 'bg-rose-500/25 border-rose-400 text-rose-200';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setDerivPick(idx)}
                      className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-mono transition cursor-pointer ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {derivPick !== null && (
                <div className="text-[10.5px] p-2 rounded-lg bg-slate-900 border border-white/10 text-slate-300 leading-snug">
                  {activeDeriv.explanation}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2.D — FUNCTIONAL DEPENDENCE & FACTOR-OF-CHANGE LAB           */}
        {/* ================================================================ */}
        {activeTab === '2D' && (
          <div className="space-y-3">
            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-white/10 space-y-2">
              <div className="text-[10px] font-mono font-bold uppercase text-emerald-300">
                2.D Proportional Scaling Sandbox · W = F d cosθ
              </div>
              <div className="space-y-1.5 text-[10.5px]">
                <div className="flex justify-between">
                  <span className="text-slate-400">Force Multiplier</span>
                  <span className="font-mono text-amber-300 font-bold">{factorF.toFixed(1)}× F₀</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={3}
                  step={0.5}
                  value={factorF}
                  onChange={e => setFactorF(parseFloat(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer"
                />
                <div className="flex justify-between">
                  <span className="text-slate-400">Displacement Multiplier</span>
                  <span className="font-mono text-sky-300 font-bold">{factorD.toFixed(1)}× d₀</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={3}
                  step={0.5}
                  value={factorD}
                  onChange={e => setFactorD(parseFloat(e.target.value))}
                  className="w-full accent-sky-400 cursor-pointer"
                />
                <div className="flex justify-between">
                  <span className="text-slate-400">Angle θ (vs θ₀ = 0°)</span>
                  <span className="font-mono text-emerald-300 font-bold">
                    {factorTheta}° (cos = {Math.cos((factorTheta * Math.PI) / 180).toFixed(2)})
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={180}
                  step={15}
                  value={factorTheta}
                  onChange={e => setFactorTheta(parseFloat(e.target.value))}
                  className="w-full accent-emerald-400 cursor-pointer"
                />
              </div>
              <div className="p-2 rounded-lg bg-emerald-950/35 border border-emerald-500/25 flex items-center justify-between font-mono">
                <span className="text-[10px] text-slate-300">Resulting Work W / W₀</span>
                <span
                  className={`text-sm font-bold ${
                    factorResult > 0.01
                      ? 'text-emerald-300'
                      : factorResult < -0.01
                      ? 'text-rose-300'
                      : 'text-amber-300'
                  }`}
                >
                  {factorResult >= 0 ? '+' : ''}
                  {factorResult.toFixed(2)}× W₀
                </span>
              </div>
            </div>

            {/* Interactive 2.D Scaling Predictions */}
            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold uppercase text-amber-300">
                  2.D Prediction Check · {activeScale.ek}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setScaleIdx(i => (i + 1) % SCALING_PREDICTIONS_32.length);
                    setScalePick(null);
                  }}
                  className="text-[10px] font-mono text-emerald-300 hover:underline cursor-pointer"
                >
                  Next ({(scaleIdx % SCALING_PREDICTIONS_32.length) + 1}/{SCALING_PREDICTIONS_32.length}) →
                </button>
              </div>
              <p className="text-[11px] text-slate-200 leading-snug">{activeScale.prompt}</p>
              <div className="grid grid-cols-2 gap-1.5">
                {activeScale.options.map((opt, idx) => {
                  const chosen = scalePick === idx;
                  const isCorrect = idx === activeScale.correctIndex;
                  let cls = 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10';
                  if (scalePick !== null) {
                    if (isCorrect) cls = 'bg-emerald-500/25 border-emerald-400 text-emerald-200 font-bold';
                    else if (chosen) cls = 'bg-rose-500/25 border-rose-400 text-rose-200';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setScalePick(idx)}
                      className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-mono transition cursor-pointer ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {scalePick !== null && (
                <div className="text-[10.5px] p-2 rounded-lg bg-slate-900 border border-white/10 text-slate-300 leading-snug">
                  {activeScale.explanation}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 3.B — SCIENTIFIC CLAIMS AUDIT & TEST IN 3D LAB               */}
        {/* ================================================================ */}
        {activeTab === '3B' && (
          <div className="space-y-2.5">
            <div className="text-[10px] font-mono uppercase text-emerald-300 font-bold">
              3.B Apply Laws &amp; Models to Evaluate Claims
            </div>
            {CLAIM_AUDIT_CARDS_32.map(card => {
              const userAns = claimAnswers[card.id] ?? null;
              const isCorrect = userAns !== null && userAns === card.isTrue;
              return (
                <div
                  key={card.id}
                  className="p-2.5 rounded-xl bg-slate-950/80 border border-white/10 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[9.5px] font-mono font-bold text-amber-300">
                      EK {card.ek}
                    </span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(card.testPreset)}
                      className="px-2 py-0.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[9.5px] font-mono font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-2.5 h-2.5" />
                      <span>Test in 3D Lab</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-200 leading-snug">&ldquo;{card.claim}&rdquo;</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setClaimAnswers(prev => ({ ...prev, [card.id]: true }))
                      }
                      className={`py-1 rounded-lg border text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                        userAns === true
                          ? card.isTrue
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                            : 'bg-rose-500/25 border-rose-400 text-rose-200'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Valid Claim</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setClaimAnswers(prev => ({ ...prev, [card.id]: false }))
                      }
                      className={`py-1 rounded-lg border text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                        userAns === false
                          ? !card.isTrue
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                            : 'bg-rose-500/25 border-rose-400 text-rose-200'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <XCircle className="w-3 h-3" />
                      <span>False Claim</span>
                    </button>
                  </div>
                  {userAns !== null && (
                    <div
                      className={`text-[10px] p-2 rounded-lg border leading-snug ${
                        isCorrect
                          ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-200'
                          : 'bg-rose-950/40 border-rose-500/30 text-rose-200'
                      }`}
                    >
                      {card.justification}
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
