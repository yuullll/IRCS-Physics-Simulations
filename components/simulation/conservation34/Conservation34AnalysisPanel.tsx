'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ClipboardList,
  FlaskConical,
  GitCompare,
  LineChart,
  Play,
  Sigma,
  XCircle,
} from 'lucide-react';
import {
  Conservation34Evaluation,
  Conservation34Params,
  ConservationTrialPoint34,
  SKILL_1B_DRILLS_34,
  SKILL_2A_DRILLS_34,
  SKILL_2C_DRILLS_34,
  SKILL_3A_PROCEDURES_34,
  SKILL_3B_CLAIMS_34,
  buildChartSeries34,
  buildComparisonRows34,
  buildDerivationSteps34,
} from '@/lib/physics/conservation-energy-3-4';

export type Conservation34Tab = '1B' | '2A' | '2C' | '3A' | '3B';

interface Conservation34AnalysisPanelProps {
  params: Conservation34Params;
  evaluation: Conservation34Evaluation;
  activeTab: Conservation34Tab;
  onTabChange: (tab: Conservation34Tab) => void;
  trials: ConservationTrialPoint34[];
  onApplyPreset: (preset: Partial<Conservation34Params>) => void;
}

export const Conservation34AnalysisPanel: React.FC<Conservation34AnalysisPanelProps> = ({
  params,
  evaluation,
  activeTab,
  onTabChange,
  trials,
  onApplyPreset,
}) => {
  const [subChart, setSubChart] = useState<'energy' | 'speed' | 'loss'>('energy');
  const [selected1B, setSelected1B] = useState<Record<string, number>>({});
  const [selected2A, setSelected2A] = useState<Record<string, number>>({});
  const [selected2C, setSelected2C] = useState<Record<string, number>>({});
  const [selected3A, setSelected3A] = useState<Record<string, number>>({});
  const [revealedClaims, setRevealedClaims] = useState<Record<string, boolean>>({});

  const chart = useMemo(() => buildChartSeries34(params, subChart), [params, subChart]);
  const derivations = useMemo(
    () => buildDerivationSteps34(params, evaluation),
    [params, evaluation],
  );
  const comparison = useMemo(
    () => buildComparisonRows34(params, evaluation),
    [params, evaluation],
  );

  const modeTrials = useMemo(
    () => trials.filter(t => t.mode === params.mode),
    [trials, params.mode],
  );

  const active1BDrill = useMemo(
    () => SKILL_1B_DRILLS_34.find(d => d.mode === params.mode) ?? SKILL_1B_DRILLS_34[0],
    [params.mode],
  );
  const active2ADrill = useMemo(
    () => SKILL_2A_DRILLS_34.find(d => d.mode === params.mode) ?? SKILL_2A_DRILLS_34[0],
    [params.mode],
  );
  const active2CDrill = useMemo(
    () => SKILL_2C_DRILLS_34.find(d => d.mode === params.mode) ?? SKILL_2C_DRILLS_34[0],
    [params.mode],
  );
  const active3AProcedure = useMemo(
    () => SKILL_3A_PROCEDURES_34.find(p => p.mode === params.mode) ?? SKILL_3A_PROCEDURES_34[0],
    [params.mode],
  );

  // SVG chart projection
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

  const hasTertiary = chart.points.some(pt => pt.y3 !== undefined);
  const tertiaryPath = hasTertiary
    ? chart.points
        .map((pt, idx) =>
          pt.y3 !== undefined
            ? `${idx === 0 ? 'M' : 'L'} ${mapX(pt.x).toFixed(1)} ${mapY(pt.y3).toFixed(1)}`
            : '',
        )
        .join(' ')
    : '';

  const zeroYInRange = chart.yMin <= 0 && chart.yMax >= 0;

  return (
    <aside
      className="pointer-events-auto flex max-h-[calc(100vh-146px)] w-[346px] flex-col overflow-hidden rounded-2xl border border-emerald-500/25 bg-[var(--surface-elevated)]/95 text-slate-100 shadow-2xl"
      aria-label="Topic 3.4 Conservation of Energy AP Analysis Panel"
    >
      {/* AP Suggested Skills Tab Header: 1.B, 2.A, 2.C, 3.A, 3.B */}
      <div className="grid grid-cols-5 border-b border-emerald-500/20 bg-[var(--surface-elevated)] p-1.5 gap-1">
        {(
          [
            { id: '1B', label: '1.B', sub: 'Graph', icon: LineChart },
            { id: '2A', label: '2.A', sub: 'Derive', icon: Sigma },
            { id: '2C', label: '2.C', sub: 'Compare', icon: GitCompare },
            { id: '3A', label: '3.A', sub: 'Lab', icon: ClipboardList },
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
              className={`flex flex-col items-center justify-center rounded-xl px-1 py-1.5 transition-colors ${
                active
                  ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                  : 'border border-transparent bg-transparent text-slate-400 hover:bg-emerald-950/50 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-0.5 text-[10.5px] font-bold tracking-wide">
                <Icon className="h-3 w-3" />
                <span>{tab.label}</span>
              </div>
              <span className="text-[8.5px] uppercase tracking-wider opacity-80">{tab.sub}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-3 overflow-y-auto p-3 custom-scrollbar">
        {/* ================================================================
            TAB 1.B — Quantitative Scaled Graphs & Trial Plotting
        ================================================================ */}
        {activeTab === '1B' && (
          <>
            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="text-[11px] font-semibold text-emerald-200 truncate">
                  {chart.title}
                </div>
                <div className="flex shrink-0 gap-1">
                  {(
                    [
                      { id: 'energy', label: 'Energy' },
                      { id: 'speed', label: 'v' },
                      { id: 'loss', label: params.mode === 'system_boundary' ? 'ΔE=W' : 'Loss' },
                    ] as const
                  ).map(st => (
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
                        {val.toFixed(0)}
                      </text>
                    </g>
                  );
                })}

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

                {tertiaryPath && (
                  <path
                    d={tertiaryPath}
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth="1.6"
                    strokeDasharray="4 3"
                    opacity="0.9"
                  />
                )}

                {secondaryPath && (
                  <path
                    d={secondaryPath}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="1.7"
                    opacity="0.88"
                  />
                )}

                <path
                  d={primaryPath}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />

                {/* Plotted user trials */}
                {subChart === 'energy' &&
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

                {/* Current live state dot */}
                <circle
                  cx={mapX(chart.currentPoint.x)}
                  cy={mapY(chart.currentPoint.y)}
                  r="4.8"
                  fill="#38bdf8"
                  stroke="#f8fafc"
                  strokeWidth="1.6"
                />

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

              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-sky-400" />
                    {chart.primaryLabel}
                  </span>
                  {chart.secondaryLabel && (
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      {chart.secondaryLabel}
                    </span>
                  )}
                  {chart.tertiaryLabel && (
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-amber-400" />
                      {chart.tertiaryLabel}
                    </span>
                  )}
                </div>
                <span className="font-mono text-emerald-300">
                  {modeTrials.length} trial{modeTrials.length === 1 ? '' : 's'}
                </span>
              </div>
            </div>

            {/* Interactive 1.B Quantitative Graph Check */}
            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                <Activity className="h-3.5 w-3.5" />
                Skill 1.B Quantitative Graph Check
              </div>
              <p className="mb-2 text-[11px] leading-snug text-slate-200">{active1BDrill.prompt}</p>
              <div className="space-y-1.5">
                {active1BDrill.options.map((opt, idx) => {
                  const picked = selected1B[active1BDrill.id];
                  const isPicked = picked === idx;
                  const isCorrect = idx === active1BDrill.correctIndex;
                  const answered = picked !== undefined;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setSelected1B(prev => ({ ...prev, [active1BDrill.id]: idx }))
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
              {selected1B[active1BDrill.id] !== undefined && (
                <div className="mt-2 rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] p-2 text-[10.5px] leading-snug text-emerald-200">
                  {active1BDrill.explanation}
                </div>
              )}
            </div>
          </>
        )}

        {/* ================================================================
            TAB 2.A — Symbolic Derivations from Energy Conservation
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
            TAB 2.C — Compare Two Locations or Two Scenarios
        ================================================================ */}
        {activeTab === '2C' && (
          <>
            <div className="rounded-xl border border-emerald-500/25 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Live Two-State Comparison
                </span>
                <span className="font-mono text-[10px] text-sky-300">Skill 2.C</span>
              </div>

              <div className="overflow-hidden rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)]">
                <table className="w-full text-left font-mono text-[10px]">
                  <thead className="border-b border-emerald-500/20 bg-[var(--surface-elevated)] text-slate-400">
                    <tr>
                      <th className="px-2 py-1.5 font-semibold">Quantity</th>
                      <th className="px-1.5 py-1.5 font-semibold text-emerald-300">
                        {comparison.headerA}
                      </th>
                      <th className="px-1.5 py-1.5 font-semibold text-sky-300">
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
            TAB 3.A — Experimental Procedure & Data Analysis Designer
        ================================================================ */}
        {activeTab === '3A' && (
          <div className="space-y-2.5">
            <div className="rounded-xl border border-emerald-500/25 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  AP Lab Procedure Designer
                </span>
                <span className="font-mono text-[10px] text-sky-300">Skill 3.A</span>
              </div>
              <p className="text-[11px] font-semibold leading-snug text-slate-100">
                {active3AProcedure.question}
              </p>

              <div className="mt-2 space-y-1.5 text-[10.5px]">
                <div className="rounded-lg border border-emerald-500/15 bg-[var(--surface-canvas)] p-2">
                  <div className="text-[9.5px] font-bold uppercase tracking-wider text-sky-300">
                    Equipment &amp; Sensors
                  </div>
                  <ul className="mt-1 space-y-0.5 text-slate-300">
                    {active3AProcedure.apparatus.map(item => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-emerald-500/15 bg-[var(--surface-canvas)] p-2">
                  <div className="text-[9.5px] font-bold uppercase tracking-wider text-amber-300">
                    Measurement Protocol
                  </div>
                  <p className="mt-1 text-slate-300">{active3AProcedure.measurements[0]}</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Data Analysis &amp; Linearization Check
              </div>
              <p className="mb-2 text-[11px] leading-snug text-slate-200">
                {active3AProcedure.linearizationPrompt}
              </p>
              <div className="space-y-1.5">
                {active3AProcedure.options.map((opt, idx) => {
                  const picked = selected3A[active3AProcedure.id];
                  const isPicked = picked === idx;
                  const isCorrect = idx === active3AProcedure.correctIndex;
                  const answered = picked !== undefined;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setSelected3A(prev => ({ ...prev, [active3AProcedure.id]: idx }))
                      }
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-left text-[10.5px] leading-snug transition-colors ${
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
              {selected3A[active3AProcedure.id] !== undefined && (
                <div className="mt-2 rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] p-2 text-[10.5px] leading-snug text-emerald-200">
                  {active3AProcedure.explanation}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================
            TAB 3.B — Scientific Claim Audit with Live 3D Lab Verification
        ================================================================ */}
        {activeTab === '3B' && (
          <div className="space-y-2.5">
            {SKILL_3B_CLAIMS_34.map(item => {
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
