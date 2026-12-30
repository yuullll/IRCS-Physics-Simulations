'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FlaskConical,
  LineChart,
  PlayCircle,
  Scaling,
  ShieldCheck,
  Sigma,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  buildSkill1BGraph,
  buildSkill2ADerivation,
  buildSkill2DScenarios,
  buildSkill3AProcedures,
  buildSkill3CClaims,
  type RecordedTrialPoint,
  type RotDyn56Params,
  type RotDyn56Result,
  type RotDyn56SkillTab,
} from '@/lib/physics/rotational-dynamics-5-6';

export interface RotDyn56AnalysisPanelProps {
  params: RotDyn56Params;
  result: RotDyn56Result;
  recordedTrials: RecordedTrialPoint[];
  onRecordTrial: () => void;
  onClearTrials: () => void;
  onApplyPreset: (preset: Partial<RotDyn56Params>) => void;
}

const SKILL_TABS: Array<{
  id: RotDyn56SkillTab;
  code: string;
  short: string;
  icon: React.ReactNode;
}> = [
  { id: '1B', code: '1.B', short: 'Graph', icon: <LineChart className="w-3 h-3" /> },
  { id: '2A', code: '2.A', short: 'Derive', icon: <Sigma className="w-3 h-3" /> },
  { id: '2D', code: '2.D', short: 'Scale', icon: <Scaling className="w-3 h-3" /> },
  { id: '3A', code: '3.A', short: 'Lab', icon: <FlaskConical className="w-3 h-3" /> },
  { id: '3C', code: '3.C', short: 'Claims', icon: <ShieldCheck className="w-3 h-3" /> },
];

export function RotDyn56AnalysisPanel({
  params,
  result,
  recordedTrials,
  onRecordTrial,
  onClearTrials,
  onApplyPreset,
}: RotDyn56AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<RotDyn56SkillTab>('1B');
  const [graphVariant, setGraphVariant] = useState<'primary' | 'linearized'>('primary');
  const [scaleAnswers, setScaleAnswers] = useState<Record<string, string>>({});
  const [claimAnswers, setClaimAnswers] = useState<Record<string, 'supported' | 'refuted'>>({});

  const skill1B = useMemo(
    () => buildSkill1BGraph(params, result, graphVariant),
    [params, result, graphVariant],
  );
  const skill2A = useMemo(() => buildSkill2ADerivation(params, result), [params, result]);
  const skill2D = useMemo(() => buildSkill2DScenarios(), []);
  const skill3A = useMemo(() => buildSkill3AProcedures(), []);
  const skill3C = useMemo(() => buildSkill3CClaims(), []);

  // Build SVG quantitative graph coordinates for Skill 1.B
  const svgChart = useMemo(() => {
    const w = 304;
    const h = 152;
    const padL = 38;
    const padR = 14;
    const padT = 14;
    const padB = 28;
    const pw = w - padL - padR;
    const ph = h - padT - padB;
    const xSpan = Math.max(0.01, skill1B.xMax - skill1B.xMin);
    const ySpan = Math.max(0.01, skill1B.yMax - skill1B.yMin);
    const mapX = (x: number) => padL + ((x - skill1B.xMin) / xSpan) * pw;
    const mapY = (y: number) => padT + ph - ((y - skill1B.yMin) / ySpan) * ph;

    const primaryPath = skill1B.points
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${mapX(pt.x).toFixed(1)} ${mapY(pt.y).toFixed(1)}`)
      .join(' ');
    const secondaryPath = skill1B.secondaryPoints
      ? skill1B.secondaryPoints
          .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${mapX(pt.x).toFixed(1)} ${mapY(pt.y).toFixed(1)}`)
          .join(' ')
      : null;

    const zeroX = skill1B.xMin <= 0 && skill1B.xMax >= 0 ? mapX(0) : null;
    const zeroY = skill1B.yMin <= 0 && skill1B.yMax >= 0 ? mapY(0) : null;

    return { w, h, padL, padR, padT, padB, pw, ph, mapX, mapY, primaryPath, secondaryPath, zeroX, zeroY };
  }, [skill1B]);

  return (
    <aside
      data-testid="rotdyn56-analysis-panel"
      className="fixed right-4 top-[68px] bottom-14 w-[352px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
    >
      {/* Header */}
      <div className="px-3 py-2 border-b border-emerald-500/20 flex items-center justify-between bg-[var(--surface-canvas)]">
        <span className="text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-emerald-300">
          AP CED Suggested Skills
        </span>
        <span className="text-[10px] font-mono text-emerald-400/80">Topic 5.6 · LO 5.6.A</span>
      </div>

      {/* 5-Skill Tab Switcher (1.B, 2.A, 2.D, 3.A, 3.C) */}
      <div className="grid grid-cols-5 gap-1 p-1.5 border-b border-emerald-500/20 bg-[var(--surface-canvas)]">
        {SKILL_TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              data-testid={`rotdyn56-tab-${t.id}`}
              onClick={() => setActiveTab(t.id)}
              className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-md border text-[9.5px] font-mono transition-colors cursor-pointer ${
                active
                  ? 'bg-emerald-500/22 border-emerald-400 text-emerald-50 shadow-sm'
                  : 'bg-[var(--surface-elevated)] border-emerald-500/15 text-emerald-200/75 hover:border-emerald-400/45 hover:text-emerald-100'
              }`}
            >
              <div className="flex items-center gap-0.5 font-bold">
                {t.icon}
                <span>{t.code}</span>
              </div>
              <span className="text-[8.5px] opacity-80">{t.short}</span>
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* ================= SKILL 1.B: QUANTITATIVE GRAPHS & PLOTTING ================= */}
        {activeTab === '1B' && (
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                  Skill 1.B · Quantitative Graphs &amp; Data
                </div>
                <h3 className="text-xs font-semibold text-white mt-0.5">{skill1B.title}</h3>
                <p className="text-[10.5px] text-emerald-200/80 leading-snug mt-0.5">
                  {skill1B.subtitle}
                </p>
              </div>
            </div>

            {params.mode === 'torque_inertia_lab' && (
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  data-testid="rotdyn56-graph-primary"
                  onClick={() => setGraphVariant('primary')}
                  className={`py-1 rounded border text-[10px] font-mono cursor-pointer ${
                    graphVariant === 'primary'
                      ? 'bg-emerald-500/22 border-emerald-400 text-emerald-100'
                      : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75'
                  }`}
                >
                  ω(t) vs. Time t
                </button>
                <button
                  type="button"
                  data-testid="rotdyn56-graph-linearized"
                  onClick={() => setGraphVariant('linearized')}
                  className={`py-1 rounded border text-[10px] font-mono cursor-pointer ${
                    graphVariant === 'linearized'
                      ? 'bg-sky-500/22 border-sky-400 text-sky-100'
                      : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75'
                  }`}
                >
                  Linearized α vs. Στ
                </button>
              </div>
            )}

            {/* Quantitative SVG Coordinate Plot */}
            <div className="rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 p-2">
              <svg
                viewBox={`0 0 ${svgChart.w} ${svgChart.h}`}
                className="w-full h-auto block"
                role="img"
                aria-label={skill1B.title}
              >
                {/* Gridlines */}
                {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                  const y = svgChart.padT + f * svgChart.ph;
                  const x = svgChart.padL + f * svgChart.pw;
                  return (
                    <g key={f}>
                      <line
                        x1={svgChart.padL}
                        y1={y}
                        x2={svgChart.padL + svgChart.pw}
                        y2={y}
                        stroke="#10b981"
                        strokeOpacity="0.12"
                        strokeWidth="1"
                      />
                      <line
                        x1={x}
                        y1={svgChart.padT}
                        x2={x}
                        y2={svgChart.padT + svgChart.ph}
                        stroke="#10b981"
                        strokeOpacity="0.12"
                        strokeWidth="1"
                      />
                    </g>
                  );
                })}

                {/* Zero axes */}
                {svgChart.zeroY !== null && (
                  <line
                    x1={svgChart.padL}
                    y1={svgChart.zeroY}
                    x2={svgChart.padL + svgChart.pw}
                    y2={svgChart.zeroY}
                    stroke="#6ee7b7"
                    strokeOpacity="0.38"
                    strokeDasharray="3 3"
                  />
                )}
                {svgChart.zeroX !== null && (
                  <line
                    x1={svgChart.zeroX}
                    y1={svgChart.padT}
                    x2={svgChart.zeroX}
                    y2={svgChart.padT + svgChart.ph}
                    stroke="#6ee7b7"
                    strokeOpacity="0.38"
                    strokeDasharray="3 3"
                  />
                )}

                {/* Frame axes */}
                <line
                  x1={svgChart.padL}
                  y1={svgChart.padT}
                  x2={svgChart.padL}
                  y2={svgChart.padT + svgChart.ph}
                  stroke="#34d399"
                  strokeOpacity="0.55"
                />
                <line
                  x1={svgChart.padL}
                  y1={svgChart.padT + svgChart.ph}
                  x2={svgChart.padL + svgChart.pw}
                  y2={svgChart.padT + svgChart.ph}
                  stroke="#34d399"
                  strokeOpacity="0.55"
                />

                {/* Secondary comparison line */}
                {svgChart.secondaryPath && (
                  <path
                    d={svgChart.secondaryPath}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.7"
                    strokeDasharray="4 3"
                  />
                )}

                {/* Primary quantitative curve */}
                <path
                  d={svgChart.primaryPath}
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="2.3"
                />

                {/* Plotted user-recorded trial dots on α vs. Στ */}
                {params.mode === 'torque_inertia_lab' &&
                  graphVariant === 'linearized' &&
                  recordedTrials.map((tr) => {
                    const cx = svgChart.mapX(Math.max(skill1B.xMin, Math.min(skill1B.xMax, tr.netTorqueNm)));
                    const cy = svgChart.mapY(Math.max(skill1B.yMin, Math.min(skill1B.yMax, tr.alphaRadS2)));
                    return (
                      <circle
                        key={tr.id}
                        cx={cx}
                        cy={cy}
                        r="4"
                        fill="#fbbf24"
                        stroke="#04100d"
                        strokeWidth="1.2"
                      />
                    );
                  })}

                {/* Live operating marker */}
                {skill1B.currentMarker && (
                  <g>
                    <circle
                      cx={svgChart.mapX(skill1B.currentMarker.x)}
                      cy={svgChart.mapY(skill1B.currentMarker.y)}
                      r="4.2"
                      fill="#fde68a"
                      stroke="#04100d"
                      strokeWidth="1.2"
                    />
                  </g>
                )}

                {/* Axis scale ticks & labels */}
                <text x={svgChart.padL - 4} y={svgChart.padT + 4} textAnchor="end" fill="#a7f3d0" fontSize="8" fontFamily="monospace">
                  {skill1B.yMax.toFixed(0)}
                </text>
                <text x={svgChart.padL - 4} y={svgChart.padT + svgChart.ph} textAnchor="end" fill="#a7f3d0" fontSize="8" fontFamily="monospace">
                  {skill1B.yMin.toFixed(0)}
                </text>
                <text x={svgChart.padL} y={svgChart.h - 12} textAnchor="start" fill="#a7f3d0" fontSize="8" fontFamily="monospace">
                  {skill1B.xMin.toFixed(0)}
                </text>
                <text x={svgChart.padL + svgChart.pw} y={svgChart.h - 12} textAnchor="end" fill="#a7f3d0" fontSize="8" fontFamily="monospace">
                  {skill1B.xMax.toFixed(0)}
                </text>
                <text
                  x={svgChart.padL + svgChart.pw / 2}
                  y={svgChart.h - 3}
                  textAnchor="middle"
                  fill="#6ee7b7"
                  fontSize="8.5"
                  fontFamily="monospace"
                >
                  {skill1B.xLabel}
                </text>
                <text
                  x="10"
                  y={svgChart.padT + svgChart.ph / 2}
                  textAnchor="middle"
                  fill="#6ee7b7"
                  fontSize="8.5"
                  fontFamily="monospace"
                  transform={`rotate(-90 10 ${svgChart.padT + svgChart.ph / 2})`}
                >
                  {skill1B.yLabel}
                </text>
              </svg>

              <div className="mt-1.5 pt-1.5 border-t border-emerald-500/15 flex items-center justify-between text-[10px] font-mono">
                <span className="text-amber-300 tabular-nums">{skill1B.slopeMeaning}</span>
                {skill1B.secondaryLabel && (
                  <span className="text-sky-300">--- {skill1B.secondaryLabel}</span>
                )}
              </div>
            </div>

            {/* Interactive Trial Logger (Skill 1.B Plotting Data) */}
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                  Experimental Data Log ({recordedTrials.length} trials)
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-testid="rotdyn56-record-trial"
                    onClick={() => {
                      onRecordTrial();
                      if (params.mode === 'torque_inertia_lab') setGraphVariant('linearized');
                    }}
                    className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-mono text-emerald-100 hover:bg-emerald-500/30 cursor-pointer"
                  >
                    + Record Trial
                  </button>
                  {recordedTrials.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearTrials}
                      aria-label="Clear recorded trials"
                      className="p-1 rounded bg-rose-500/15 border border-rose-400/35 text-rose-200 hover:bg-rose-500/25 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {recordedTrials.length === 0 ? (
                <p className="text-[10.5px] text-emerald-200/70 leading-snug">
                  Vary applied torque or inertia and click <strong>+ Record Trial</strong> to plot
                  measured (Στ, α) points on the graph above.
                </p>
              ) : (
                <div className="text-[10px] font-mono tabular-nums space-y-1 max-h-[115px] overflow-y-auto">
                  <div className="grid grid-cols-4 text-[9px] text-emerald-300/80 border-b border-emerald-500/15 pb-0.5">
                    <span>Trial</span>
                    <span>Στ (N·m)</span>
                    <span>I (kg·m²)</span>
                    <span className="text-right">α (rad/s²)</span>
                  </div>
                  {recordedTrials.map((tr, i) => (
                    <div key={tr.id} className="grid grid-cols-4 text-emerald-100/90">
                      <span className="text-amber-300">#{i + 1}</span>
                      <span>{tr.netTorqueNm.toFixed(1)}</span>
                      <span>{tr.inertiaKgM2.toFixed(2)}</span>
                      <span className="text-right text-emerald-300">{tr.alphaRadS2.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= SKILL 2.A: SYMBOLIC DERIVATION ================= */}
        {activeTab === '2A' && (
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                  Skill 2.A · Symbolic Derivation
                </div>
                <h3 className="text-xs font-semibold text-white mt-0.5">{skill2A.title}</h3>
              </div>
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-[9px] font-mono text-emerald-200 shrink-0">
                {skill2A.objectiveTag}
              </span>
            </div>

            <div className="space-y-2">
              {skill2A.steps.map((st) => (
                <div
                  key={st.stepNumber}
                  className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-1"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-full bg-emerald-500/25 border border-emerald-400/50 text-[9.5px] font-mono font-bold text-emerald-200 flex items-center justify-center shrink-0">
                      {st.stepNumber}
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-100">{st.title}</span>
                  </div>
                  <div className="rounded bg-[var(--surface-canvas)] border border-emerald-500/20 px-2 py-1 text-[11px] font-mono text-amber-200 break-words">
                    {st.symbolic}
                  </div>
                  <p className="text-[10.5px] text-emerald-200/80 leading-snug">{st.explanation}</p>
                  <div className="text-[10px] font-mono text-sky-300 tabular-nums">
                    ↳ {st.numericNote}
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-amber-400/35 bg-amber-500/10 p-2.5 space-y-1">
              <div className="text-[9.5px] font-mono uppercase tracking-wider text-amber-300">
                Derived Law &amp; Live Evaluation
              </div>
              <div className="text-xs font-mono font-bold text-white">{skill2A.finalSymbolic}</div>
              <div className="text-[11px] font-mono text-emerald-300 tabular-nums">
                {skill2A.finalNumeric}
              </div>
            </div>
          </div>
        )}

        {/* ================= SKILL 2.D: FUNCTIONAL DEPENDENCE SCALING ================= */}
        {activeTab === '2D' && (
          <div className="space-y-2.5">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                Skill 2.D · Functional Dependence Predictor
              </div>
              <p className="text-[11px] text-emerald-200/80 mt-0.5 leading-snug">
                Predict how α or a scales when variables change, then load the apparatus to verify.
              </p>
            </div>

            <div className="space-y-2.5">
              {skill2D.map((sc) => {
                const picked = scaleAnswers[sc.id];
                const isCorrect = picked === sc.correctOptionId;
                return (
                  <div
                    key={sc.id}
                    className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[9.5px] font-mono text-amber-300">{sc.relation}</span>
                      <button
                        type="button"
                        onClick={() => onApplyPreset(sc.presetParams)}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-sky-400/40 bg-sky-500/15 text-[9.5px] font-mono text-sky-200 hover:bg-sky-500/25 cursor-pointer shrink-0"
                      >
                        <PlayCircle className="w-2.5 h-2.5" />
                        Test Live
                      </button>
                    </div>
                    <p className="text-[11px] text-emerald-50 leading-snug">{sc.question}</p>
                    <div className="grid grid-cols-2 gap-1">
                      {sc.options.map((opt) => {
                        const selected = picked === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`rotdyn56-2d-${sc.id}-${opt.id}`}
                            onClick={() =>
                              setScaleAnswers((prev) => ({ ...prev, [sc.id]: opt.id }))
                            }
                            className={`py-1 px-2 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                              selected
                                ? opt.id === sc.correctOptionId
                                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                                  : 'bg-rose-500/25 border-rose-400 text-rose-100'
                                : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/50'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                    {picked && (
                      <div
                        className={`rounded p-2 border text-[10.5px] leading-snug flex items-start gap-1.5 ${
                          isCorrect
                            ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-100'
                            : 'bg-amber-500/12 border-amber-400/40 text-amber-100'
                        }`}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                        )}
                        <span>{sc.explanation}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= SKILL 3.A: EXPERIMENTAL PROCEDURES ================= */}
        {activeTab === '3A' && (
          <div className="space-y-2.5">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                Skill 3.A · Experimental Design Lab
              </div>
              <p className="text-[11px] text-emerald-200/80 mt-0.5 leading-snug">
                Design controlled linearization experiments to measure rotational inertia I_sys.
              </p>
            </div>

            {skill3A.map((proc) => (
              <div
                key={proc.id}
                className="rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[11px] font-semibold text-white leading-snug">
                    {proc.question}
                  </p>
                  <button
                    type="button"
                    onClick={() => onApplyPreset(proc.setupPreset)}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-emerald-400/45 bg-emerald-500/15 text-[9.5px] font-mono text-emerald-200 hover:bg-emerald-500/25 cursor-pointer shrink-0"
                  >
                    <PlayCircle className="w-2.5 h-2.5" />
                    Load Lab
                  </button>
                </div>

                <div className="space-y-1 text-[10px] bg-[var(--surface-canvas)] rounded p-2 border border-emerald-500/15">
                  <div>
                    <span className="font-mono text-sky-300">IV: </span>
                    <span className="text-emerald-100/90">{proc.independentVar}</span>
                  </div>
                  <div>
                    <span className="font-mono text-emerald-300">DV: </span>
                    <span className="text-emerald-100/90">{proc.dependentVar}</span>
                  </div>
                  <div>
                    <span className="font-mono text-amber-300">Control: </span>
                    <span className="text-emerald-100/90">{proc.controlledVars}</span>
                  </div>
                </div>

                <ol className="space-y-1 pl-4 list-decimal text-[10.5px] text-emerald-100/85 leading-snug">
                  {proc.steps.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ol>

                <div className="rounded bg-amber-500/10 border border-amber-400/30 p-2 text-[10px] font-mono text-amber-200">
                  <div className="font-bold text-amber-300">{proc.linearizationPlot}</div>
                  <div className="mt-0.5 text-emerald-100/90">{proc.slopeExtracts}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ================= SKILL 3.C: EVIDENCE-BASED CLAIMS ================= */}
        {activeTab === '3C' && (
          <div className="space-y-2.5">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                Skill 3.C · Justify Claims with Evidence
              </div>
              <p className="text-[11px] text-emerald-200/80 mt-0.5 leading-snug">
                Evaluate each AP Physics C claim using α_sys = Στ / I_sys and test it live.
              </p>
            </div>

            <div className="space-y-2.5">
              {skill3C.map((item) => {
                const chosen = claimAnswers[item.id];
                const isCorrect = chosen === item.verdict;
                return (
                  <div
                    key={item.id}
                    className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[9.5px] font-mono text-emerald-300">{item.ekRef}</span>
                      <button
                        type="button"
                        onClick={() => onApplyPreset(item.presetParams)}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-sky-400/40 bg-sky-500/15 text-[9.5px] font-mono text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                      >
                        <PlayCircle className="w-2.5 h-2.5" />
                        {item.presetLabel}
                      </button>
                    </div>
                    <p className="text-[11px] text-emerald-50 leading-snug">{item.claim}</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setClaimAnswers((prev) => ({ ...prev, [item.id]: 'supported' }))
                        }
                        className={`py-1 rounded border text-[10px] font-mono cursor-pointer ${
                          chosen === 'supported'
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                            : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/50'
                        }`}
                      >
                        Support Claim
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setClaimAnswers((prev) => ({ ...prev, [item.id]: 'refuted' }))
                        }
                        className={`py-1 rounded border text-[10px] font-mono cursor-pointer ${
                          chosen === 'refuted'
                            ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                            : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-rose-400/50'
                        }`}
                      >
                        Refute Claim
                      </button>
                    </div>
                    {chosen && (
                      <div
                        className={`rounded p-2 border text-[10.5px] leading-snug flex items-start gap-1.5 ${
                          isCorrect
                            ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-100'
                            : 'bg-amber-500/12 border-amber-400/40 text-amber-100'
                        }`}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                        )}
                        <span>{item.evidenceReasoning}</span>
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
}
