'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  Calculator,
  CheckCircle2,
  FlaskConical,
  GitBranch,
  Scale,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  ChartMetric92,
  PlottedPoint92,
  Potential92Evaluation,
  Potential92Params,
  SKILL_2B_DRILLS_92,
  SKILL_3B_CLAIMS_92,
  buildChartSeries92,
  buildDerivationSteps92,
} from '@/lib/physics/electric-potential-9-2';

export type AnalysisTab92 = 'graph' | 'derive' | 'calc' | 'claims';

interface Potential92AnalysisPanelProps {
  params: Potential92Params;
  evaluation: Potential92Evaluation;
  activeTab: AnalysisTab92;
  onTabChange: (tab: AnalysisTab92) => void;
  plottedPoints: PlottedPoint92[];
  onClearPlotted: () => void;
  onApplyPreset: (preset: Partial<Potential92Params>, toastText: string) => void;
}

export const Potential92AnalysisPanel: React.FC<Potential92AnalysisPanelProps> = ({
  params,
  evaluation,
  activeTab,
  onTabChange,
  plottedPoints,
  onClearPlotted,
  onApplyPreset,
}) => {
  const [metric, setMetric] = useState<ChartMetric92>('primary');
  const [drillSelections, setDrillSelections] = useState<Record<string, number>>({});
  const [revealedClaims, setRevealedClaims] = useState<Record<string, boolean>>({});

  const chartSeries = useMemo(
    () => buildChartSeries92(params, evaluation, metric, plottedPoints),
    [params, evaluation, metric, plottedPoints],
  );

  const derivation = useMemo(
    () => buildDerivationSteps92(params, evaluation),
    [params, evaluation],
  );

  const modeDrills = useMemo(() => {
    const exact = SKILL_2B_DRILLS_92.filter(d => d.mode === params.mode);
    return exact.length > 0 ? exact : SKILL_2B_DRILLS_92.slice(0, 2);
  }, [params.mode]);

  // SVG Quantitative Chart geometry (generous left padding so y-axis labels never clip)
  const W = 312;
  const H = 186;
  const padL = 48;
  const padR = 14;
  const padT = 18;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xMin = chartSeries.points[0]?.x ?? 0;
  const xMax = chartSeries.points[chartSeries.points.length - 1]?.x ?? 1;
  const xSpan = Math.max(1e-5, xMax - xMin);
  const yMin = chartSeries.yMin;
  const yMax = chartSeries.yMax;
  const ySpan = Math.max(1e-5, yMax - yMin);

  const mapX = (x: number) => padL + ((x - xMin) / xSpan) * plotW;
  const mapY = (y: number) => padT + (1 - (y - yMin) / ySpan) * plotH;

  const path1 = useMemo(() => {
    return chartSeries.points
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${mapX(pt.x).toFixed(1)} ${mapY(pt.y1).toFixed(1)}`)
      .join(' ');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chartSeries]);

  const path2 = useMemo(() => {
    if (!chartSeries.series2Label) return '';
    return chartSeries.points
      .filter(pt => pt.y2 !== undefined)
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${mapX(pt.x).toFixed(1)} ${mapY(pt.y2 ?? 0).toFixed(1)}`)
      .join(' ');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chartSeries]);

  const zeroInRange = yMin < 0 && yMax > 0;
  const zeroY = mapY(0);
  const cursorSvgX = mapX(chartSeries.cursorX);
  const cursorSvgY = mapY(chartSeries.cursorY1);

  const yTicks = [yMax, (yMax + yMin) / 2, yMin];
  const xTicks = [xMin, (xMin + xMax) / 2, xMax];

  const metricLabels = useMemo(() => {
    if (params.mode === 'scalar_superposition') return ['V(x)', 'E_x, E_y', 'U_E = q₀V'];
    if (params.mode === 'continuous_integral') return ['Exact vs Sum', 'E(r)', 'vs Point kQ/r'];
    if (params.mode === 'gradient_e_from_v') return ['V(x)', 'E_x vs dV/dx', 'Force F_x'];
    return ['−∫ E·dr', 'Local V(s)', 'ΔU_E(s)'];
  }, [params.mode]);

  return (
    <aside className="pointer-events-auto absolute top-20 right-3 bottom-16 z-20 w-[348px] max-w-[calc(100vw-24px)] flex flex-col rounded-2xl border border-sky-400/25 bg-[var(--surface-elevated)]/95 text-slate-100 shadow-2xl overflow-hidden">
      {/* 4 AP Physics C Suggested Skill Tabs */}
      <div className="grid grid-cols-4 border-b border-sky-400/20 bg-[var(--surface-elevated)] p-1 gap-1 shrink-0">
        {(
          [
            { id: 'graph', label: '1.B GRAPH', icon: Activity },
            { id: 'derive', label: '2.A DERIVE', icon: GitBranch },
            { id: 'calc', label: '2.B CALC', icon: Calculator },
            { id: 'claims', label: '3.B CLAIMS', icon: Scale },
          ] as const
        ).map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[10px] font-bold tracking-wide transition-colors ${
                active
                  ? 'bg-sky-500/25 text-sky-200 border border-sky-400/45 shadow-inner'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Tab Body */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 pb-6 space-y-3 text-xs">
        {/* ============================================================= */}
        {/* TAB 1: SKILL 1.B — QUANTITATIVE GRAPHS & PLOTTED DATA POINTS */}
        {/* ============================================================= */}
        {activeTab === 'graph' && (
          <>
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                  Skill 1.B · Quantitative Graph
                </div>
                <h3 className="text-[12px] font-semibold text-slate-100 leading-snug mt-0.5">
                  {chartSeries.title}
                </h3>
              </div>
            </div>

            {/* Metric Switcher */}
            <div className="grid grid-cols-3 gap-1 bg-[var(--surface-elevated)] p-1 rounded-xl border border-sky-400/15">
              {(['primary', 'secondary', 'derivative'] as const).map((m, idx) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMetric(m)}
                  className={`py-1 px-1.5 rounded-lg text-[10px] font-semibold transition-colors ${
                    metric === m
                      ? 'bg-sky-500/30 text-sky-100 border border-sky-400/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {metricLabels[idx]}
                </button>
              ))}
            </div>

            {/* SVG Graph */}
            <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-canvas)] p-2">
              <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
                {/* Horizontal gridlines & Y ticks */}
                {yTicks.map((tick, idx) => {
                  const ty = mapY(tick);
                  return (
                    <g key={idx}>
                      <line
                        x1={padL}
                        y1={ty}
                        x2={W - padR}
                        y2={ty}
                        stroke="#1e293b"
                        strokeWidth={1}
                        strokeDasharray="3 3"
                      />
                      <text
                        x={padL - 6}
                        y={ty + 3.5}
                        textAnchor="end"
                        fill="#94a3b8"
                        fontSize="9.5"
                        fontFamily="ui-monospace, monospace"
                      >
                        {tick.toFixed(Math.abs(tick) >= 20 ? 0 : 1)}
                      </text>
                    </g>
                  );
                })}

                {/* Zero reference line */}
                {zeroInRange && (
                  <line
                    x1={padL}
                    y1={zeroY}
                    x2={W - padR}
                    y2={zeroY}
                    stroke="#38bdf8"
                    strokeOpacity={0.55}
                    strokeWidth={1.2}
                  />
                )}

                {/* Axes border */}
                <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#475569" strokeWidth={1.2} />
                <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#475569" strokeWidth={1.2} />

                {/* X ticks */}
                {xTicks.map((tick, idx) => {
                  const tx = mapX(tick);
                  return (
                    <text
                      key={idx}
                      x={tx}
                      y={H - padB + 12}
                      textAnchor="middle"
                      fill="#94a3b8"
                      fontSize="9.5"
                      fontFamily="ui-monospace, monospace"
                    >
                      {tick.toFixed(1)}
                    </text>
                  );
                })}

                {/* Axis Titles */}
                <text
                  x={padL + plotW / 2}
                  y={H - 3}
                  textAnchor="middle"
                  fill="#7dd3fc"
                  fontSize="9.5"
                  fontWeight={600}
                >
                  {chartSeries.xLabel}
                </text>
                <text
                  x={11}
                  y={padT + plotH / 2}
                  textAnchor="middle"
                  fill="#7dd3fc"
                  fontSize="9.5"
                  fontWeight={600}
                  transform={`rotate(-90 11 ${padT + plotH / 2})`}
                >
                  {chartSeries.yLabel}
                </text>

                {/* Secondary series (dashed amber) */}
                {path2 && (
                  <path
                    d={path2}
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth={1.8}
                    strokeDasharray="4 3"
                  />
                )}

                {/* Primary series (solid sky) */}
                <path d={path1} fill="none" stroke="#38bdf8" strokeWidth={2.2} />

                {/* Plotted student data points (Skill 1.B) */}
                {chartSeries.plottedDots.map(dot => (
                  <g key={dot.id}>
                    <circle
                      cx={mapX(dot.x)}
                      cy={mapY(dot.y)}
                      r={4.2}
                      fill="#10b981"
                      stroke="#ecfdf5"
                      strokeWidth={1.3}
                    />
                  </g>
                ))}

                {/* Live cursor */}
                <line
                  x1={cursorSvgX}
                  y1={padT}
                  x2={cursorSvgX}
                  y2={H - padB}
                  stroke="#34d399"
                  strokeOpacity={0.5}
                  strokeDasharray="2 2"
                />
                <circle
                  cx={cursorSvgX}
                  cy={cursorSvgY}
                  r={4.5}
                  fill="#f43f5e"
                  stroke="#fff1f2"
                  strokeWidth={1.5}
                />
              </svg>

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 px-1 text-[10px] text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-sky-400 inline-block" />
                  {chartSeries.series1Label}
                </span>
                {chartSeries.series2Label && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 border-t border-dashed border-amber-400 inline-block" />
                    {chartSeries.series2Label}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" />
                  Live Probe
                </span>
                {chartSeries.plottedDots.length > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                    Plotted ({chartSeries.plottedDots.length})
                  </span>
                )}
              </div>
            </div>

            {/* Live Mode Telemetry Grid */}
            {params.mode === 'scalar_superposition' && (
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-elevated)] p-2.5">
                  <div className="text-[10px] text-slate-400">Net Potential V(P)</div>
                  <div className="text-sm font-mono font-bold text-amber-300">
                    {evaluation.superposition.vTotalKV >= 0 ? '+' : ''}
                    {evaluation.superposition.vTotalKV.toFixed(2)} kV
                  </div>
                </div>
                <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-elevated)] p-2.5">
                  <div className="text-[10px] text-slate-400">Energy U_E = q₀V</div>
                  <div className="text-sm font-mono font-bold text-emerald-300">
                    {evaluation.superposition.uTestMj >= 0 ? '+' : ''}
                    {evaluation.superposition.uTestMj.toFixed(2)} mJ
                  </div>
                </div>
                <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-elevated)] p-2.5">
                  <div className="text-[10px] text-slate-400">Field |E| at P</div>
                  <div className="text-sm font-mono font-bold text-sky-300">
                    {evaluation.superposition.eMagKVPerM.toFixed(2)} kV/m
                  </div>
                </div>
                <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-elevated)] p-2.5">
                  <div className="text-[10px] text-slate-400">E · t̂ (Along Isoline)</div>
                  <div className="text-sm font-mono font-bold text-slate-100">
                    {evaluation.superposition.eDotTangent.toFixed(3)} kV/m
                  </div>
                </div>
              </div>
            )}

            {params.mode === 'continuous_integral' && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-elevated)] p-2.5">
                    <div className="text-[10px] text-slate-400">Exact Calculus V</div>
                    <div className="text-sm font-mono font-bold text-sky-300">
                      {evaluation.continuous.vExactKV >= 0 ? '+' : ''}
                      {evaluation.continuous.vExactKV.toFixed(2)} kV
                    </div>
                  </div>
                  <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-elevated)] p-2.5">
                    <div className="text-[10px] text-slate-400">Riemann Sum (N={params.contSegmentsN})</div>
                    <div className="text-sm font-mono font-bold text-amber-300">
                      {evaluation.continuous.vRiemannKV >= 0 ? '+' : ''}
                      {evaluation.continuous.vRiemannKV.toFixed(2)} kV
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-elevated)] p-2.5 text-[11px] text-slate-200 leading-relaxed">
                  <div className="font-mono text-sky-300 font-semibold mb-1">
                    {evaluation.continuous.symbolicFormula}
                  </div>
                  <p className="text-slate-300">{evaluation.continuous.note}</p>
                </div>
              </div>
            )}

            {params.mode === 'gradient_e_from_v' && (
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-elevated)] p-2.5">
                  <div className="text-[10px] text-slate-400">Slope dV/dx</div>
                  <div className="text-sm font-mono font-bold text-amber-300">
                    {evaluation.gradient.dVdXKVPerM >= 0 ? '+' : ''}
                    {evaluation.gradient.dVdXKVPerM.toFixed(2)} kV/m
                  </div>
                </div>
                <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-elevated)] p-2.5">
                  <div className="text-[10px] text-slate-400">Field E_x = −dV/dx</div>
                  <div className="text-sm font-mono font-bold text-sky-300">
                    {evaluation.gradient.exKVPerM >= 0 ? '+' : ''}
                    {evaluation.gradient.exKVPerM.toFixed(2)} kV/m
                  </div>
                </div>
                <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-elevated)] p-2.5">
                  <div className="text-[10px] text-slate-400">Potential V(x)</div>
                  <div className="text-sm font-mono font-bold text-rose-300">
                    {evaluation.gradient.vAtProbeKV >= 0 ? '+' : ''}
                    {evaluation.gradient.vAtProbeKV.toFixed(2)} kV
                  </div>
                </div>
                <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-elevated)] p-2.5">
                  <div className="text-[10px] text-slate-400">Force F_x = q₀E_x</div>
                  <div className="text-sm font-mono font-bold text-emerald-300">
                    {evaluation.gradient.fxMN >= 0 ? '+' : ''}
                    {evaluation.gradient.fxMN.toFixed(2)} mN
                  </div>
                </div>
              </div>
            )}

            {params.mode === 'line_integral_path' && (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-1.5">
                  <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9.5px] text-slate-400">Direct ΔV</div>
                    <div className="text-xs font-mono font-bold text-sky-200">
                      {evaluation.pathIntegral.deltaVDirectKV.toFixed(2)} kV
                    </div>
                  </div>
                  <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9.5px] text-slate-400">Step Iso ΔV</div>
                    <div className="text-xs font-mono font-bold text-emerald-300">
                      {evaluation.pathIntegral.deltaVStepKV.toFixed(2)} kV
                    </div>
                  </div>
                  <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-elevated)] p-2">
                    <div className="text-[9.5px] text-slate-400">Detour ΔV</div>
                    <div className="text-xs font-mono font-bold text-amber-300">
                      {evaluation.pathIntegral.deltaVDetourKV.toFixed(2)} kV
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-400/25 bg-emerald-950/25 p-2.5 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-emerald-300 font-semibold">
                      Instantaneous E · t̂ along dr
                    </div>
                    <div className="text-[11px] text-slate-300">
                      {Math.abs(evaluation.pathIntegral.eDotT) < 0.08
                        ? 'Moving perpendicular to E → dV = 0!'
                        : 'Component parallel to E changes V'}
                    </div>
                  </div>
                  <div className="font-mono text-sm font-bold text-emerald-200">
                    {evaluation.pathIntegral.eDotT.toFixed(2)}
                  </div>
                </div>
              </div>
            )}

            {/* Plotted Data Points Log (Skill 1.B — scoped to active mode) */}
            {(() => {
              const modePlotted = plottedPoints.filter(pt => pt.mode === params.mode);
              return (
                <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-elevated)] p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Plotted Data Points ({modePlotted.length})
                    </span>
                    {modePlotted.length > 0 && (
                      <button
                        type="button"
                        onClick={onClearPlotted}
                        className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-rose-300 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                        Clear
                      </button>
                    )}
                  </div>
                  {modePlotted.length === 0 ? (
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Click <span className="text-emerald-300 font-semibold">+ Plot</span> in the left dock to plot quantitative data points directly onto this graph.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                      {modePlotted.map(pt => (
                        <div
                          key={pt.id}
                          className="rounded-lg border border-emerald-400/20 bg-[var(--surface-elevated)] px-2 py-1.5 text-[10.5px]"
                        >
                          <div className="flex items-center justify-between font-mono text-emerald-300 font-semibold">
                            <span>#{pt.id} · {pt.xLabel} = {pt.xVal.toFixed(2)}</span>
                            <span>{pt.yVal >= 0 ? '+' : ''}{pt.yVal.toFixed(2)} kV</span>
                          </div>
                          <div className="text-slate-400 text-[10px] mt-0.5 truncate">{pt.summary}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </>
        )}

        {/* ============================================================= */}
        {/* TAB 2: SKILL 2.A — SYMBOLIC DERIVATION PATHWAYS               */}
        {/* ============================================================= */}
        {activeTab === 'derive' && (
          <div className="space-y-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                Skill 2.A · Symbolic Derivation
              </div>
              <h3 className="text-sm font-bold text-slate-100 mt-0.5">{derivation.title}</h3>
              <div className="text-[10.5px] font-mono text-sky-300/90 mt-0.5">{derivation.ekCode}</div>
            </div>

            <div className="space-y-2.5">
              {derivation.steps.map(st => (
                <div
                  key={st.step}
                  className="rounded-xl border border-sky-400/25 bg-[var(--surface-elevated)] p-3 space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-sky-500/25 border border-sky-400/40 text-sky-200 text-[10px] font-bold inline-flex items-center justify-center shrink-0">
                      {st.step}
                    </span>
                    <span className="font-semibold text-slate-100 text-[11.5px]">{st.title}</span>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] border border-sky-400/15 px-2.5 py-2 font-mono text-[11px] text-amber-200 leading-snug break-words">
                    {st.expression}
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">{st.explanation}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 3: SKILL 2.B — QUANTITATIVE CALCULATION & AP DRILLS       */}
        {/* ============================================================= */}
        {activeTab === 'calc' && (
          <div className="space-y-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                Skill 2.B · Calculate Unknown Quantities
              </div>
              <h3 className="text-sm font-bold text-slate-100 mt-0.5">
                Live SI Audit & AP Practice Drills
              </h3>
            </div>

            {/* Live SI Unit Audit */}
            <div className="rounded-xl border border-sky-400/25 bg-[var(--surface-elevated)] p-3 space-y-1.5 text-[11px]">
              <div className="font-semibold text-sky-300">Active Configuration Check (SI Units)</div>
              {params.mode === 'scalar_superposition' && (
                <>
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-400">k = 1/(4πε₀):</span>
                    <span className="text-slate-100">8.99 × 10⁹ N·m²/C²</span>
                  </div>
                  {evaluation.superposition.vComponentsKV.map(comp => (
                    <div key={comp.label} className="flex justify-between font-mono">
                      <span className="text-slate-400">{comp.label} (r={comp.rM.toFixed(2)} m):</span>
                      <span className={comp.vKV >= 0 ? 'text-rose-300' : 'text-sky-300'}>
                        {comp.vKV >= 0 ? '+' : ''}{comp.vKV.toFixed(2)} kV
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between font-mono border-t border-sky-400/20 pt-1.5 font-bold">
                    <span className="text-slate-200">V_net = ΣV_i:</span>
                    <span className="text-amber-300">
                      {evaluation.superposition.vTotalKV >= 0 ? '+' : ''}
                      {evaluation.superposition.vTotalKV.toFixed(2)} kV
                    </span>
                  </div>
                </>
              )}
              {params.mode === 'continuous_integral' && (
                <>
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-400">Exact Formula:</span>
                    <span className="text-sky-300">
                      {evaluation.continuous.vExactKV >= 0 ? '+' : ''}
                      {evaluation.continuous.vExactKV.toFixed(2)} kV
                    </span>
                  </div>
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-400">Riemann (N={params.contSegmentsN}):</span>
                    <span className="text-amber-300">
                      {evaluation.continuous.vRiemannKV >= 0 ? '+' : ''}
                      {evaluation.continuous.vRiemannKV.toFixed(2)} kV
                    </span>
                  </div>
                  <div className="flex justify-between font-mono border-t border-sky-400/20 pt-1.5">
                    <span className="text-slate-400">Relative Error:</span>
                    <span className="text-emerald-300">{evaluation.continuous.percentError.toFixed(2)}%</span>
                  </div>
                </>
              )}
              {params.mode === 'gradient_e_from_v' && (
                <>
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-400">Slope dV/dx:</span>
                    <span className="text-amber-300">
                      {evaluation.gradient.dVdXKVPerM >= 0 ? '+' : ''}
                      {evaluation.gradient.dVdXKVPerM.toFixed(2)} kV/m
                    </span>
                  </div>
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-400">E_x = −dV/dx:</span>
                    <span className="text-sky-300">
                      {evaluation.gradient.exKVPerM >= 0 ? '+' : ''}
                      {evaluation.gradient.exKVPerM.toFixed(2)} kV/m
                    </span>
                  </div>
                  <div className="flex justify-between font-mono border-t border-sky-400/20 pt-1.5">
                    <span className="text-slate-400">F_x = q₀ E_x:</span>
                    <span className="text-emerald-300">
                      {evaluation.gradient.fxMN >= 0 ? '+' : ''}
                      {evaluation.gradient.fxMN.toFixed(2)} mN
                    </span>
                  </div>
                </>
              )}
              {params.mode === 'line_integral_path' && (
                <>
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-400">V_A → V_B:</span>
                    <span className="text-slate-100">
                      {evaluation.pathIntegral.pointA.vKV.toFixed(2)} → {evaluation.pathIntegral.pointB.vKV.toFixed(2)} kV
                    </span>
                  </div>
                  <div className="flex justify-between font-mono">
                    <span className="text-slate-400">ΔV = V_B − V_A:</span>
                    <span className="text-sky-300">
                      {evaluation.pathIntegral.deltaVExactKV >= 0 ? '+' : ''}
                      {evaluation.pathIntegral.deltaVExactKV.toFixed(2)} kV
                    </span>
                  </div>
                  <div className="flex justify-between font-mono border-t border-sky-400/20 pt-1.5">
                    <span className="text-slate-400">ΔU_E = q₀ ΔV:</span>
                    <span className="text-emerald-300">
                      {evaluation.pathIntegral.deltaUFullMj >= 0 ? '+' : ''}
                      {evaluation.pathIntegral.deltaUFullMj.toFixed(2)} mJ
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Interactive Calculation Drills */}
            {modeDrills.map(drill => {
              const picked = drillSelections[drill.id];
              const answered = picked !== undefined;
              const isCorrect = picked === drill.correctIndex;
              return (
                <div
                  key={drill.id}
                  className="rounded-xl border border-sky-400/25 bg-[var(--surface-elevated)] p-3 space-y-2"
                >
                  <p className="text-[11.5px] font-medium text-slate-100 leading-relaxed">
                    {drill.prompt}
                  </p>
                  <div className="space-y-1.5">
                    {drill.options.map((opt, idx) => {
                      const chosen = picked === idx;
                      const showRight = answered && idx === drill.correctIndex;
                      const showWrong = answered && chosen && !isCorrect;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            setDrillSelections(prev => ({ ...prev, [drill.id]: idx }))
                          }
                          className={`w-full text-left px-2.5 py-2 rounded-lg border text-[11px] transition-colors ${
                            showRight
                              ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100'
                              : showWrong
                              ? 'border-rose-400/60 bg-rose-500/20 text-rose-100'
                              : chosen
                              ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                              : 'border-slate-700/80 bg-[var(--surface-elevated)] text-slate-200 hover:border-sky-400/45'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {answered && (
                    <div
                      className={`rounded-lg p-2 text-[10.5px] leading-relaxed flex items-start gap-2 ${
                        isCorrect
                          ? 'bg-emerald-950/50 border border-emerald-400/35 text-emerald-200'
                          : 'bg-rose-950/50 border border-rose-400/35 text-rose-200'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                      ) : (
                        <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                      )}
                      <span>{drill.solution}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 4: SKILL 3.B — AP CLAIMS & "TEST IN 3D LAB" CARDS          */}
        {/* ============================================================= */}
        {activeTab === 'claims' && (
          <div className="space-y-2.5">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                Skill 3.B · Apply Laws & Verify Claims
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                Test each AP Physics C claim directly in the 3D workbench, then reveal the rigorous verdict.
              </p>
            </div>

            {SKILL_3B_CLAIMS_92.map(claim => {
              const revealed = !!revealedClaims[claim.id];
              return (
                <div
                  key={claim.id}
                  className="rounded-xl border border-sky-400/25 bg-[var(--surface-elevated)] p-3 space-y-2"
                >
                  <div className="text-[9.5px] font-mono font-semibold text-sky-400">
                    {claim.ekCode}
                  </div>
                  <p className="text-[11.5px] text-slate-100 leading-relaxed font-medium">
                    “{claim.statement}”
                  </p>
                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        onApplyPreset(
                          claim.preset,
                          `Loaded 3.B test case (${claim.ekCode}) into 3D viewport.`,
                        )
                      }
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 text-[10.5px] font-semibold transition-colors"
                    >
                      <FlaskConical className="w-3.5 h-3.5" />
                      Test in 3D Lab
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedClaims(prev => ({ ...prev, [claim.id]: !prev[claim.id] }))
                      }
                      className="py-1.5 px-2.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-600/60 text-slate-200 text-[10.5px] font-semibold transition-colors"
                    >
                      {revealed ? 'Hide Verdict' : 'Reveal Verdict'}
                    </button>
                  </div>
                  {revealed && (
                    <div
                      className={`rounded-lg p-2.5 text-[11px] leading-relaxed border ${
                        claim.verdict === 'TRUE'
                          ? 'bg-emerald-950/45 border-emerald-400/40 text-emerald-100'
                          : 'bg-rose-950/45 border-rose-400/40 text-rose-100'
                      }`}
                    >
                      <div className="font-bold text-[10.5px] uppercase tracking-wider mb-0.5">
                        Verdict: {claim.verdict}
                      </div>
                      {claim.justification}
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

export default Potential92AnalysisPanel;
