'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  Calculator,
  CheckCircle2,
  FlaskConical,
  LineChart,
  Play,
  Sigma,
  XCircle,
} from 'lucide-react';
import {
  Potential33Evaluation,
  Potential33Params,
  PotentialTrialPoint33,
  SKILL_1C_DRILLS_33,
  SKILL_2A_DRILLS_33,
  SKILL_2B_CHECKS_33,
  SKILL_3B_CLAIMS_33,
  buildChartSeries33,
  buildDerivationSteps33,
} from '@/lib/physics/potential-energy-3-3';

export type Potential33Tab = '1C' | '2A' | '2B' | '3B';

interface Potential33AnalysisPanelProps {
  params: Potential33Params;
  evaluation: Potential33Evaluation;
  activeTab: Potential33Tab;
  onTabChange: (tab: Potential33Tab) => void;
  trials: PotentialTrialPoint33[];
  onApplyPreset: (preset: Partial<Potential33Params>) => void;
}

export const Potential33AnalysisPanel: React.FC<Potential33AnalysisPanelProps> = ({
  params,
  evaluation,
  activeTab,
  onTabChange,
  trials,
  onApplyPreset,
}) => {
  const [subChart, setSubChart] = useState<'primary' | 'secondary' | 'energy'>('primary');
  const [selected1C, setSelected1C] = useState<Record<string, number>>({});
  const [selected2A, setSelected2A] = useState<Record<string, number>>({});
  const [selected2B, setSelected2B] = useState<Record<string, number>>({});
  const [revealedClaims, setRevealedClaims] = useState<Record<string, boolean>>({});

  const chart = useMemo(() => buildChartSeries33(params, subChart), [params, subChart]);
  const derivations = useMemo(
    () => buildDerivationSteps33(params, evaluation),
    [params, evaluation],
  );

  const modeTrials = useMemo(
    () => trials.filter(t => t.mode === params.mode),
    [trials, params.mode],
  );

  const active1CDrill = useMemo(
    () => SKILL_1C_DRILLS_33.find(d => d.mode === params.mode) ?? SKILL_1C_DRILLS_33[0],
    [params.mode],
  );

  const active2ADrill = useMemo(
    () => SKILL_2A_DRILLS_33.find(d => d.mode === params.mode) ?? SKILL_2A_DRILLS_33[0],
    [params.mode],
  );

  const active2BCheck = useMemo(
    () => SKILL_2B_CHECKS_33.find(c => c.mode === params.mode) ?? SKILL_2B_CHECKS_33[0],
    [params.mode],
  );

  // SVG Coordinate projection
  const W = 296;
  const H = 162;
  const padL = 38;
  const padR = 12;
  const padT = 14;
  const padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const mapX = (x: number) =>
    padL + ((x - chart.xMin) / Math.max(1e-6, chart.xMax - chart.xMin)) * plotW;
  const mapY = (y: number) =>
    padT + (1 - (y - chart.yMin) / Math.max(1e-6, chart.yMax - chart.yMin)) * plotH;

  const primaryPath = chart.points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${mapX(pt.x).toFixed(1)} ${mapY(pt.y).toFixed(1)}`)
    .join(' ');

  const hasSecondary = chart.points.some(pt => pt.y2 !== undefined);
  const secondaryPath = hasSecondary
    ? chart.points
        .map((pt, idx) =>
          pt.y2 !== undefined
            ? `${idx === 0 ? 'M' : 'L'} ${mapX(pt.x).toFixed(1)} ${mapY(pt.y2).toFixed(1)}`
            : '',
        )
        .join(' ')
    : '';

  const zeroYInRange = chart.yMin <= 0 && chart.yMax >= 0;
  const subTabs: Array<{ id: 'primary' | 'secondary' | 'energy'; label: string }> =
    params.mode === 'energy_well'
      ? [
          { id: 'primary', label: 'U(x)' },
          { id: 'secondary', label: 'F_x(x)' },
          { id: 'energy', label: 'K & U' },
        ]
      : params.mode === 'spring_gravity_ref'
        ? [
            { id: 'primary', label: 'U_g(y)' },
            { id: 'secondary', label: 'U_s(Δx)' },
            { id: 'energy', label: 'F_s(Δx)' },
          ]
        : params.mode === 'universal_gravity'
          ? [
              { id: 'primary', label: 'U_g(r)' },
              { id: 'secondary', label: 'ΔU vs mgh' },
              { id: 'energy', label: 'F_g(r)' },
            ]
          : [
              { id: 'primary', label: 'ΣU vs r₁₂' },
              { id: 'secondary', label: 'Apex Pairs' },
              { id: 'energy', label: 'ΣU vs y₃' },
            ];

  return (
    <aside
      className="pointer-events-auto flex max-h-[calc(100vh-146px)] w-[346px] flex-col overflow-hidden rounded-2xl border border-emerald-500/25 bg-[var(--surface-elevated)]/95 text-slate-100 shadow-2xl"
      aria-label="Topic 3.3 Potential Energy AP Analysis Panel"
    >
      {/* AP Suggested Skills Tab Header: 1.C, 2.A, 2.B, 3.B */}
      <div className="grid grid-cols-4 border-b border-emerald-500/20 bg-[var(--surface-elevated)] p-1.5 gap-1">
        {(
          [
            { id: '1C', label: '1.C', sub: 'Graphs', icon: LineChart },
            { id: '2A', label: '2.A', sub: 'Derive', icon: Sigma },
            { id: '2B', label: '2.B', sub: 'Calc', icon: Calculator },
            { id: '3B', label: '3.B', sub: 'Claims', icon: FlaskConical },
          ] as const
        ).map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center justify-center rounded-xl px-1.5 py-1.5 transition-colors ${
                active
                  ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                  : 'border border-transparent bg-transparent text-slate-400 hover:bg-emerald-950/50 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-1 text-[11px] font-bold tracking-wide">
                <Icon className="h-3 w-3" />
                <span>{tab.label}</span>
              </div>
              <span className="text-[9px] uppercase tracking-wider opacity-80">{tab.sub}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-3 overflow-y-auto p-3 custom-scrollbar">
        {/* ================================================================
            TAB 1.C — Qualitative Sketches & Quantitative Function Graphs
        ================================================================ */}
        {activeTab === '1C' && (
          <>
            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="text-[11px] font-semibold text-emerald-200 truncate">
                  {chart.title}
                </div>
                <div className="flex shrink-0 gap-1">
                  {subTabs.map(st => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setSubChart(st.id)}
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                        subChart === st.id
                          ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/50'
                          : 'bg-slate-900/80 text-slate-400 border border-slate-700/60 hover:text-slate-200'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              <svg
                viewBox={`0 0 ${W} ${H}`}
                className="w-full rounded-lg border border-emerald-500/15 bg-[var(--surface-canvas)]"
                role="img"
                aria-label={chart.title}
              >
                {/* Horizontal grid lines */}
                {[0.2, 0.5, 0.8].map(frac => {
                  const yPos = padT + frac * plotH;
                  const val = chart.yMax - frac * (chart.yMax - chart.yMin);
                  return (
                    <g key={frac}>
                      <line
                        x1={padL}
                        x2={W - padR}
                        y1={yPos}
                        y2={yPos}
                        stroke="rgba(148,163,184,0.14)"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={padL - 4}
                        y={yPos + 3}
                        textAnchor="end"
                        fill="#94a3b8"
                        fontSize="8"
                        fontFamily="monospace"
                      >
                        {Math.abs(val) >= 1000 ? `${(val / 1000).toFixed(0)}k` : val.toFixed(0)}
                      </text>
                    </g>
                  );
                })}

                {/* Zero horizontal axis if in range */}
                {zeroYInRange && (
                  <line
                    x1={padL}
                    x2={W - padR}
                    y1={mapY(0)}
                    y2={mapY(0)}
                    stroke="rgba(148,163,184,0.38)"
                    strokeWidth="1"
                  />
                )}

                {/* Reference horizontal line (e.g. Total Energy E or U=0) */}
                {chart.horizontalRefY !== undefined &&
                  chart.horizontalRefY >= chart.yMin &&
                  chart.horizontalRefY <= chart.yMax && (
                    <g>
                      <line
                        x1={padL}
                        x2={W - padR}
                        y1={mapY(chart.horizontalRefY)}
                        y2={mapY(chart.horizontalRefY)}
                        stroke="#38bdf8"
                        strokeWidth="1.2"
                        strokeDasharray="4 3"
                      />
                      {chart.horizontalRefLabel && (
                        <text
                          x={W - padR - 2}
                          y={Math.max(padT + 9, mapY(chart.horizontalRefY) - 4)}
                          textAnchor="end"
                          fill="#7dd3fc"
                          fontSize="8.5"
                          fontFamily="monospace"
                        >
                          {chart.horizontalRefLabel}
                        </text>
                      )}
                    </g>
                  )}

                {/* Secondary comparison curve */}
                {secondaryPath && (
                  <path
                    d={secondaryPath}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                    opacity="0.82"
                  />
                )}

                {/* Primary curve */}
                <path
                  d={primaryPath}
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />

                {/* Equilibrium markers on U(x) primary graph */}
                {params.mode === 'energy_well' &&
                  subChart === 'primary' &&
                  evaluation.well.equilibria.map(eq => (
                    <g key={eq.label}>
                      <circle
                        cx={mapX(eq.xM)}
                        cy={mapY(eq.uJ)}
                        r="3.8"
                        fill={eq.kind === 'stable' ? '#10b981' : '#f43f5e'}
                        stroke="#04100d"
                        strokeWidth="1.2"
                      />
                    </g>
                  ))}

                {/* Plotted user trial markers */}
                {subChart === 'primary' &&
                  modeTrials.map(tr => {
                    if (
                      tr.xVal < chart.xMin ||
                      tr.xVal > chart.xMax ||
                      tr.yVal < chart.yMin ||
                      tr.yVal > chart.yMax
                    ) {
                      return null;
                    }
                    return (
                      <circle
                        key={tr.id}
                        cx={mapX(tr.xVal)}
                        cy={mapY(tr.yVal)}
                        r="3.4"
                        fill="#fbbf24"
                        stroke="#04100d"
                        strokeWidth="1"
                      />
                    );
                  })}

                {/* Current live state marker */}
                <circle
                  cx={mapX(chart.currentPoint.x)}
                  cy={mapY(chart.currentPoint.y)}
                  r="4.8"
                  fill="#38bdf8"
                  stroke="#f8fafc"
                  strokeWidth="1.6"
                />

                {/* Axes labels */}
                <text
                  x={padL + plotW / 2}
                  y={H - 5}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="8.5"
                  fontFamily="monospace"
                >
                  {chart.xLabel}
                </text>
                <text
                  x={11}
                  y={padT + plotH / 2}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="8.5"
                  fontFamily="monospace"
                  transform={`rotate(-90 11 ${padT + plotH / 2})`}
                >
                  {chart.yLabel}
                </text>
              </svg>

              {/* Compact legend */}
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    Primary
                  </span>
                  {chart.secondaryLabel && (
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-amber-400" />
                      {chart.secondaryLabel}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-sky-400" />
                    Live
                  </span>
                </div>
                <span className="font-mono text-emerald-300">
                  {modeTrials.length} trial{modeTrials.length === 1 ? '' : 's'}
                </span>
              </div>
            </div>

            {/* Interactive 1.C Qualitative Sketch Check */}
            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                <Activity className="h-3.5 w-3.5" />
                Skill 1.C Graph Feature Check
              </div>
              <p className="mb-2 text-[11px] leading-snug text-slate-200">{active1CDrill.prompt}</p>
              <div className="space-y-1.5">
                {active1CDrill.options.map((opt, idx) => {
                  const picked = selected1C[active1CDrill.id];
                  const isPicked = picked === idx;
                  const isCorrect = idx === active1CDrill.correctIndex;
                  const answered = picked !== undefined;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setSelected1C(prev => ({ ...prev, [active1CDrill.id]: idx }))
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
              {selected1C[active1CDrill.id] !== undefined && (
                <div className="mt-2 rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] p-2 text-[10.5px] leading-snug text-emerald-200">
                  {active1CDrill.explanation}
                </div>
              )}
            </div>
          </>
        )}

        {/* ================================================================
            TAB 2.A — Symbolic Calculus Derivations
        ================================================================ */}
        {activeTab === '2A' && (
          <>
            <div className="space-y-2">
              {derivations.map(step => (
                <div
                  key={step.label}
                  className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5"
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    {step.label}
                  </div>
                  <div className="mt-1 rounded-md border border-emerald-500/15 bg-[var(--surface-canvas)] px-2 py-1.5 font-mono text-[11px] text-sky-200">
                    {step.formula}
                  </div>
                  <p className="mt-1.5 text-[10.5px] leading-snug text-slate-300">{step.detail}</p>
                </div>
              ))}
            </div>

            {/* Interactive 2.A Symbolic Derivation Check */}
            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Skill 2.A Symbolic Derivation Check
              </div>
              <p className="mb-2 text-[11px] leading-snug text-slate-200">{active2ADrill.prompt}</p>
              <div className="space-y-1.5">
                {active2ADrill.options.map((opt, idx) => {
                  const picked = selected2A[active2ADrill.id];
                  const isPicked = picked === idx;
                  const isCorrect = idx === active2ADrill.correctIndex;
                  const answered = picked !== undefined;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setSelected2A(prev => ({ ...prev, [active2ADrill.id]: idx }))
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
              {selected2A[active2ADrill.id] !== undefined && (
                <div className="mt-2 rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] p-2 text-[10.5px] leading-snug text-emerald-200">
                  {active2ADrill.explanation}
                </div>
              )}
            </div>
          </>
        )}

        {/* ================================================================
            TAB 2.B — Quantitative Calculation & Estimation Lab (CED p. 71)
        ================================================================ */}
        {activeTab === '2B' && (
          <>
            {/* Live Quantitative Audit Card */}
            <div className="rounded-xl border border-emerald-500/25 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Live Quantitative Readout (SI Units)
                </span>
                <span className="font-mono text-[10px] text-sky-300">Skill 2.B</span>
              </div>

              {params.mode === 'energy_well' && (
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
                  <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-emerald-500/15">
                    <div className="text-[9px] text-slate-400">U(x) − U(a) = ΔU</div>
                    <div className="text-emerald-300 font-bold">
                      {evaluation.well.deltaUJ >= 0 ? '+' : ''}
                      {evaluation.well.deltaUJ.toFixed(2)} J
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-emerald-500/15">
                    <div className="text-[9px] text-slate-400">W_cf = −ΔU</div>
                    <div className="text-sky-300 font-bold">
                      {evaluation.well.workByConservativeJ >= 0 ? '+' : ''}
                      {evaluation.well.workByConservativeJ.toFixed(2)} J
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-emerald-500/15">
                    <div className="text-[9px] text-slate-400">F_x = −dU/dx</div>
                    <div className="text-rose-300 font-bold">
                      {evaluation.well.forceXN >= 0 ? '+' : ''}
                      {evaluation.well.forceXN.toFixed(2)} N
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-emerald-500/15">
                    <div className="text-[9px] text-slate-400">d²U/dx² (Curvature)</div>
                    <div className="text-amber-300 font-bold">
                      {evaluation.well.d2Udx2 >= 0 ? '+' : ''}
                      {evaluation.well.d2Udx2.toFixed(2)} N/m
                    </div>
                  </div>
                </div>
              )}

              {params.mode === 'spring_gravity_ref' && (
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
                  <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-emerald-500/15">
                    <div className="text-[9px] text-slate-400">U_g(y₂) (Datum y₀)</div>
                    <div className="text-emerald-300 font-bold">
                      {evaluation.springRef.ugCurrentJ.toFixed(1)} J
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-emerald-500/15">
                    <div className="text-[9px] text-slate-400">ΔU_g = mgΔy</div>
                    <div className="text-amber-300 font-bold">
                      {evaluation.springRef.deltaUgJ >= 0 ? '+' : ''}
                      {evaluation.springRef.deltaUgJ.toFixed(1)} J
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-emerald-500/15">
                    <div className="text-[9px] text-slate-400">U_s = ½k(Δx)²</div>
                    <div className="text-sky-300 font-bold">
                      +{evaluation.springRef.usJ.toFixed(1)} J
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-emerald-500/15">
                    <div className="text-[9px] text-slate-400">System Total U</div>
                    <div className="text-rose-300 font-bold">
                      {evaluation.springRef.effectiveSystemUJ.toFixed(1)} J
                    </div>
                  </div>
                </div>
              )}

              {params.mode === 'universal_gravity' && (
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
                  <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-emerald-500/15">
                    <div className="text-[9px] text-slate-400">U_g(r) = −GMm/r</div>
                    <div className="text-sky-300 font-bold">
                      {(evaluation.universal.uCurrentMJ / 1000).toFixed(2)} GJ
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-emerald-500/15">
                    <div className="text-[9px] text-slate-400">ΔU_exact</div>
                    <div className="text-emerald-300 font-bold">
                      +{(evaluation.universal.deltaUExactMJ / 1000).toFixed(2)} GJ
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-emerald-500/15">
                    <div className="text-[9px] text-slate-400">mgh Approx Error</div>
                    <div className="text-rose-300 font-bold">
                      +{evaluation.universal.percentError.toFixed(1)}%
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-emerald-500/15">
                    <div className="text-[9px] text-slate-400">v_esc at r</div>
                    <div className="text-amber-300 font-bold">
                      {evaluation.universal.escapeSpeedKms.toFixed(2)} km/s
                    </div>
                  </div>
                </div>
              )}

              {params.mode === 'multi_body_pairs' && (
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
                  <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-emerald-500/15">
                    <div className="text-[9px] text-slate-400">Pair U₁₂ (r={evaluation.pairs.r12M.toFixed(1)}m)</div>
                    <div className="text-emerald-300 font-bold">{evaluation.pairs.u12J.toFixed(1)} J</div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-emerald-500/15">
                    <div className="text-[9px] text-slate-400">Pair U₁₃ (r={evaluation.pairs.r13M.toFixed(1)}m)</div>
                    <div className="text-amber-300 font-bold">{evaluation.pairs.u13J.toFixed(1)} J</div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-emerald-500/15">
                    <div className="text-[9px] text-slate-400">Pair U₂₃ (r={evaluation.pairs.r23M.toFixed(1)}m)</div>
                    <div className="text-sky-300 font-bold">{evaluation.pairs.u23J.toFixed(1)} J</div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-rose-500/30">
                    <div className="text-[9px] text-slate-400">U_total = ΣU_ij</div>
                    <div className="text-rose-300 font-bold">{evaluation.pairs.uTotalJ.toFixed(1)} J</div>
                  </div>
                </div>
              )}
            </div>

            {/* Interactive 2.B Quantitative Calculation Check */}
            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-sky-300">
                <span>Skill 2.B Quantitative Checkpoint</span>
                <span className="font-mono text-emerald-300">{active2BCheck.ek}</span>
              </div>
              <p className="text-[11px] leading-snug text-slate-200">{active2BCheck.prompt}</p>
              <div className="my-1.5 rounded bg-[var(--surface-canvas)] px-2 py-1 font-mono text-[10px] text-amber-200">
                Given: {active2BCheck.given}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {active2BCheck.options.map((opt, idx) => {
                  const picked = selected2B[active2BCheck.id];
                  const isPicked = picked === idx;
                  const isCorrect = idx === active2BCheck.correctIndex;
                  const answered = picked !== undefined;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setSelected2B(prev => ({ ...prev, [active2BCheck.id]: idx }))
                      }
                      className={`rounded-lg border px-2 py-1.5 text-center font-mono text-[11px] font-semibold transition-colors ${
                        answered && isCorrect
                          ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-100'
                          : answered && isPicked && !isCorrect
                            ? 'border-rose-400/70 bg-rose-500/20 text-rose-100'
                            : 'border-emerald-500/20 bg-[var(--surface-elevated)] text-slate-200 hover:border-emerald-400/45'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {selected2B[active2BCheck.id] !== undefined && (
                <div className="mt-2 rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] p-2 text-[10.5px] leading-snug text-emerald-200">
                  {active2BCheck.solutionSteps}
                </div>
              )}
            </div>
          </>
        )}

        {/* ================================================================
            TAB 3.B — Scientific Claim Audit with Live 3D Lab Verification
        ================================================================ */}
        {activeTab === '3B' && (
          <div className="space-y-2.5">
            {SKILL_3B_CLAIMS_33.map(item => {
              const revealed = Boolean(revealedClaims[item.id]);
              const isSupported = item.verdict === 'Supported';
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5"
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold text-emerald-300">
                      EK {item.ek}
                    </span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(item.preset)}
                      className="inline-flex items-center gap-1 rounded-md border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-200 hover:bg-sky-500/25"
                    >
                      <Play className="h-2.5 w-2.5" />
                      Test in 3D Lab
                    </button>
                  </div>
                  <p className="text-[11px] leading-snug text-slate-200">&ldquo;{item.claim}&rdquo;</p>
                  <div className="mt-2">
                    {!revealed ? (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedClaims(prev => ({ ...prev, [item.id]: true }))
                        }
                        className="w-full rounded-lg border border-emerald-500/30 bg-[var(--surface-elevated)] py-1 text-[10.5px] font-semibold text-emerald-200 hover:bg-emerald-950/60"
                      >
                        Reveal AP Claim Verdict &amp; Proof
                      </button>
                    ) : (
                      <div
                        className={`rounded-lg border p-2 text-[10.5px] leading-snug ${
                          isSupported
                            ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100'
                            : 'border-rose-400/50 bg-rose-500/15 text-rose-100'
                        }`}
                      >
                        <div className="mb-1 flex items-center gap-1 font-bold">
                          {isSupported ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5 text-rose-300" />
                          )}
                          <span>{item.verdict}</span>
                        </div>
                        <p className="text-slate-200">{item.reasoning}</p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
