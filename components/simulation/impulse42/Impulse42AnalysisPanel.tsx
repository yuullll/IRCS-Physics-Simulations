'use client';

import React, { useMemo, useState } from 'react';
import {
  LineChart,
  Sigma,
  Scale,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  RotateCcw,
  FlaskConical,
} from 'lucide-react';
import {
  COMPARISON_CHALLENGES_42,
  DERIVATION_CHALLENGES_42,
  Impulse42ChartKind,
  Impulse42Evaluation,
  Impulse42Params,
  ImpulseTrialPoint,
  JUSTIFICATION_CARDS_42,
  SKETCH_CHALLENGES_42,
  buildComparisonRows42,
  buildDerivationSteps42,
  buildImpulseChartData42,
  getChartTabLabels42,
} from '@/lib/physics/impulse-momentum-4-2';

export type Impulse42Tab = '1C' | '2A' | '2C' | '3C';

interface Impulse42AnalysisPanelProps {
  params: Impulse42Params;
  evaluation: Impulse42Evaluation;
  activeTab: Impulse42Tab;
  onChangeTab: (tab: Impulse42Tab) => void;
  trials: ImpulseTrialPoint[];
  onPlotCurrentTrial: () => void;
  onClearTrials: () => void;
  onApplyPreset: (preset: Partial<Impulse42Params>) => void;
}

const MiniShapeIcon: React.FC<{
  shape: 'step_ramp' | 'triangle_s_curve' | 'biphasic_bump' | 'const_slope' | 'flat_zero';
}> = ({ shape }) => {
  const path =
    shape === 'step_ramp'
      ? 'M 4 22 L 10 22 L 22 6 L 28 6'
      : shape === 'triangle_s_curve'
      ? 'M 4 22 C 12 22, 16 14, 16 14 C 16 14, 20 6, 28 6'
      : shape === 'biphasic_bump'
      ? 'M 4 21 L 9 21 Q 16 4 23 21 L 28 21'
      : shape === 'const_slope'
      ? 'M 4 23 L 28 5'
      : 'M 4 14 L 28 14';

  return (
    <svg viewBox="0 0 32 28" className="w-8 h-6 shrink-0" aria-hidden="true">
      <line x1="4" y1="24" x2="29" y2="24" stroke="#475569" strokeWidth="1" />
      <line x1="4" y1="3" x2="4" y2="24" stroke="#475569" strokeWidth="1" />
      <path d={path} fill="none" stroke="#34d399" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
};

export const Impulse42AnalysisPanel: React.FC<Impulse42AnalysisPanelProps> = ({
  params,
  evaluation,
  activeTab,
  onChangeTab,
  trials,
  onPlotCurrentTrial,
  onClearTrials,
  onApplyPreset,
}) => {
  const [chartKind, setChartKind] = useState<Impulse42ChartKind>('primary');
  const [sketchAnswers, setSketchAnswers] = useState<Record<string, number>>({});
  const [derivAnswers, setDerivAnswers] = useState<Record<string, number>>({});
  const [compareAnswers, setCompareAnswers] = useState<Record<string, number>>({});
  const [justAnswers, setJustAnswers] = useState<Record<string, boolean>>({});

  const chartTabs = useMemo(() => getChartTabLabels42(params.mode), [params.mode]);
  const chart = useMemo(
    () => buildImpulseChartData42(params, evaluation, chartKind),
    [params, evaluation, chartKind],
  );
  const derivationSteps = useMemo(
    () => buildDerivationSteps42(params, evaluation),
    [params, evaluation],
  );
  const comparisonRows = useMemo(
    () => buildComparisonRows42(params, evaluation),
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

  // Build shaded polygon under Curve A up to shadeUpToX
  const areaPolygons = useMemo(() => {
    if (!chart.shadeAreaA || chart.curveA.length < 2) return null;
    const cutoff = chart.shadeUpToX ?? chart.xMax;
    const pts = chart.curveA.filter(pt => pt.x <= cutoff + 1e-6);
    if (pts.length < 2) return null;

    const zeroY = clampPx(toY(0), padT, H - padB);
    const posPts: string[] = [`${toX(pts[0].x).toFixed(1)},${zeroY.toFixed(1)}`];
    const negPts: string[] = [`${toX(pts[0].x).toFixed(1)},${zeroY.toFixed(1)}`];

    for (const pt of pts) {
      const px = toX(pt.x).toFixed(1);
      const pyPos = clampPx(toY(Math.max(0, pt.y)), padT, H - padB).toFixed(1);
      const pyNeg = clampPx(toY(Math.min(0, pt.y)), padT, H - padB).toFixed(1);
      posPts.push(`${px},${pyPos}`);
      negPts.push(`${px},${pyNeg}`);
    }
    const lastX = toX(pts[pts.length - 1].x).toFixed(1);
    posPts.push(`${lastX},${zeroY.toFixed(1)}`);
    negPts.push(`${lastX},${zeroY.toFixed(1)}`);

    return {
      posPoints: posPts.join(' '),
      negPoints: negPts.join(' '),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chart]);

  const getTrialXY = (tr: ImpulseTrialPoint) => {
    if (chartKind === 'primary') return { x: tr.xPrimary, y: tr.yPrimary };
    if (chartKind === 'secondary') return { x: tr.xSecondary, y: tr.ySecondary };
    return { x: tr.xTertiary, y: tr.yTertiary };
  };

  const verifiedSketches = SKETCH_CHALLENGES_42.filter(
    q => sketchAnswers[q.id] === q.correctIndex,
  ).length;
  const verifiedDeriv = DERIVATION_CHALLENGES_42.filter(
    q => derivAnswers[q.id] === q.correctIndex,
  ).length;
  const verifiedComp = COMPARISON_CHALLENGES_42.filter(
    q => compareAnswers[q.id] === q.correctIndex,
  ).length;
  const verifiedJust = JUSTIFICATION_CARDS_42.filter(
    q => justAnswers[q.id] === q.isTrue,
  ).length;

  const tabs: Array<{ id: Impulse42Tab; label: string; icon: React.ReactNode }> = [
    { id: '1C', label: '1.C', icon: <LineChart className="w-3 h-3" /> },
    { id: '2A', label: '2.A', icon: <Sigma className="w-3 h-3" /> },
    { id: '2C', label: '2.C', icon: <Scale className="w-3 h-3" /> },
    { id: '3C', label: '3.C', icon: <CheckCircle2 className="w-3 h-3" /> },
  ];

  return (
    <aside className="fixed right-3 top-[68px] z-20 w-[348px] max-h-[calc(100vh-146px)] bg-[var(--surface-elevated)]/92 border border-emerald-500/25 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-200">
      {/* Header + 4 CED Suggested Skills Tabs (CED p. 83: 1.C, 2.A, 2.C, 3.C) */}
      <div className="px-3 pt-2.5 pb-2 border-b border-emerald-500/20 bg-emerald-950/30">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
            Suggested Skills · Topic 4.2
          </span>
          <span className="text-[10px] font-mono text-slate-400">LO 4.2.A &amp; 4.2.B</span>
        </div>
        <div className="grid grid-cols-4 gap-1 bg-slate-950/80 p-1 rounded-xl border border-emerald-500/20">
          {tabs.map(t => (
            <button
              key={t.id}
              type="button"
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
        {/* ================================================================ */}
        {/* TAB 1.C — QUALITATIVE SKETCHES & F(t)/p(t) CALCULUS GRAPHS       */}
        {/* ================================================================ */}
        {activeTab === '1C' && (
          <>
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-bold text-white">
                Model Graphs &amp; Sketches (1.C)
              </div>
              <button
                type="button"
                onClick={onPlotCurrentTrial}
                className="px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-300 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Plot Point</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1 bg-slate-950/70 p-1 rounded-xl border border-white/10">
              {chartTabs.map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setChartKind(opt.id)}
                  className={`py-1 rounded-lg text-[10px] font-mono font-bold transition cursor-pointer ${
                    chartKind === opt.id
                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Precision SVG Plot */}
            <div className="rounded-xl bg-[var(--surface-canvas)] border border-emerald-500/20 p-2">
              <div className="flex items-center justify-between text-[10px] mb-1 gap-1">
                <span className="font-semibold text-emerald-300 truncate">{chart.title}</span>
                {chart.curveBLabel && (
                  <span className="font-mono text-[8.5px] text-amber-300 shrink-0">
                    - - {chart.curveBLabel}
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

                {/* Shaded Impulse Area (4.2.A.4) */}
                {params.showAreaRibbon && areaPolygons && (
                  <>
                    <polygon points={areaPolygons.posPoints} fill="rgba(16,185,129,0.28)" />
                    <polygon points={areaPolygons.negPoints} fill="rgba(251,113,133,0.28)" />
                  </>
                )}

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
                            y={padT + 10 + idx * 10}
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

                {polylineB && (
                  <polyline
                    points={polylineB}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="1.6"
                    strokeDasharray="5 3"
                  />
                )}
                <polyline points={polylineA} fill="none" stroke="#34d399" strokeWidth="2.2" />

                {/* Tangent Slope Line dp/dt = F_net (4.2.A.5) */}
                {params.showSlopeTangent && chart.tangentSegment && (
                  <line
                    x1={clampPx(toX(chart.tangentSegment.x1), padL, W - padR)}
                    y1={clampPx(toY(chart.tangentSegment.y1), padT, H - padB)}
                    x2={clampPx(toX(chart.tangentSegment.x2), padL, W - padR)}
                    y2={clampPx(toY(chart.tangentSegment.y2), padT, H - padB)}
                    stroke="#f59e0b"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                )}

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
                Skill 1.C Qualitative Feature
              </div>
              {chart.qualitativeTakeaway}
            </div>

            {/* Plotted Trials */}
            <div className="rounded-xl bg-slate-950/80 border border-white/10 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">
                  Plotted Points ({visibleTrials.length})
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
                  Adjust parameters and click <strong className="text-sky-300">Plot Point</strong>{' '}
                  to record values on the curves.
                </div>
              ) : (
                <div className="max-h-20 overflow-y-auto space-y-1 font-mono text-[10px]">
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

            {/* Interactive 1.C Qualitative Sketch Checks */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">
                  Qualitative Sketch Checks (1.C)
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-bold">
                  {verifiedSketches}/{SKETCH_CHALLENGES_42.length}
                </span>
              </div>
              {SKETCH_CHALLENGES_42.map(ch => {
                const chosen = sketchAnswers[ch.id];
                const answered = chosen !== undefined;
                return (
                  <div
                    key={ch.id}
                    className="p-2.5 rounded-xl bg-slate-950/80 border border-white/10 space-y-2"
                  >
                    <div className="text-[9.5px] font-mono text-emerald-400 font-bold">
                      {ch.ek}
                    </div>
                    <p className="text-[11px] text-slate-100 leading-snug">{ch.prompt}</p>
                    <div className="grid grid-cols-2 gap-1.5">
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
                              setSketchAnswers(prev => ({ ...prev, [ch.id]: idx }))
                            }
                            className={`p-1.5 rounded-lg border text-[10px] text-left flex items-center gap-1.5 transition cursor-pointer ${cls}`}
                          >
                            <MiniShapeIcon shape={opt.shape} />
                            <span className="leading-tight">{opt.label}</span>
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
          </>
        )}

        {/* ================================================================ */}
        {/* TAB 2.A — SYMBOLIC CALCULUS DERIVATION PATHWAY                   */}
        {/* ================================================================ */}
        {activeTab === '2A' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-bold text-white">
                Symbolic Derivation Pathway (Skill 2.A)
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-bold">
                {verifiedDeriv}/{DERIVATION_CHALLENGES_42.length} Solved
              </span>
            </div>

            {derivationSteps.map(s => (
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
                  AP 2.A Symbolic Derivation Checks
                </span>
                {Object.keys(derivAnswers).length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDerivAnswers({})}
                    className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              {DERIVATION_CHALLENGES_42.map(ch => {
                const chosen = derivAnswers[ch.id];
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
                          {isCorrect ? 'Derived!' : 'Check Calculus'}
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
                              setDerivAnswers(prev => ({ ...prev, [ch.id]: idx }))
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
        {/* TAB 2.C — SCENARIO COMPARISON MATRIX                             */}
        {/* ================================================================ */}
        {activeTab === '2C' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-bold text-white">
                Scenario Comparison Matrix (Skill 2.C)
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-bold">
                {verifiedComp}/{COMPARISON_CHALLENGES_42.length} Solved
              </span>
            </div>

            <div className="rounded-xl bg-slate-950/85 border border-white/10 overflow-hidden">
              <div className="px-2.5 py-1.5 bg-emerald-950/35 border-b border-emerald-500/20 text-[10px] font-mono uppercase text-emerald-300 font-bold">
                Live Quantitative Comparison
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
                  AP 2.C Ratio &amp; Impulse Checks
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

              {COMPARISON_CHALLENGES_42.map(ch => {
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
        {/* TAB 3.C — CLAIM-EVIDENCE JUSTIFICATION AUDIT                     */}
        {/* ================================================================ */}
        {activeTab === '3C' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-bold text-white">
                Claim-Evidence Audit (Skill 3.C)
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-bold">
                  {verifiedJust}/{JUSTIFICATION_CARDS_42.length} Verified
                </span>
                {Object.keys(justAnswers).length > 0 && (
                  <button
                    type="button"
                    onClick={() => setJustAnswers({})}
                    className="text-slate-400 hover:text-white cursor-pointer"
                    title="Reset claim audit"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <p className="text-[10.5px] text-slate-400 leading-relaxed">
              Test each claim with <span className="text-emerald-300 font-mono">J = ∫F dt = Δp</span>{' '}
              and <span className="text-emerald-300 font-mono">F_net = dp/dt</span>—or load it
              directly into the 3D Lab!
            </p>

            {JUSTIFICATION_CARDS_42.map(card => {
              const userVal = justAnswers[card.id];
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
                        title="Configure 3D simulation to test this claim"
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
                        setJustAnswers(prev => ({ ...prev, [card.id]: true }))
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
                        setJustAnswers(prev => ({ ...prev, [card.id]: false }))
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
        )}
      </div>
    </aside>
  );
};
