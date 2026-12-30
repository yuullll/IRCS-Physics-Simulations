'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  FlaskConical,
  GitCompare,
  PlayCircle,
  ShieldCheck,
  Sigma,
  XCircle,
} from 'lucide-react';
import {
  buildSkill1BGraph,
  buildSkill2ADerivation,
  buildSkill2CComparison,
  buildSkill3AExperiment,
  buildSkill3BClaims,
  type Inertia54Params,
  type Inertia54Result,
  type Inertia54SkillTab,
} from '@/lib/physics/rotational-inertia-5-4';

export interface Inertia54AnalysisPanelProps {
  params: Inertia54Params;
  result: Inertia54Result;
  onApplyPreset: (preset: Partial<Inertia54Params>) => void;
}

const SKILL_TABS: Array<{
  id: Inertia54SkillTab;
  code: string;
  short: string;
  icon: React.ReactNode;
}> = [
  { id: '1B', code: '1.B', short: 'Graph', icon: <BarChart3 className="w-3 h-3" /> },
  { id: '2A', code: '2.A', short: 'Derive', icon: <Sigma className="w-3 h-3" /> },
  { id: '2C', code: '2.C', short: 'Compare', icon: <GitCompare className="w-3 h-3" /> },
  { id: '3A', code: '3.A', short: 'Lab', icon: <FlaskConical className="w-3 h-3" /> },
  { id: '3B', code: '3.B', short: 'Claims', icon: <ShieldCheck className="w-3 h-3" /> },
];

export function Inertia54AnalysisPanel({
  params,
  result,
  onApplyPreset,
}: Inertia54AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<Inertia54SkillTab>('1B');
  const [selectedLabOption, setSelectedLabOption] = useState<string | null>(null);
  const [claimAnswers, setClaimAnswers] = useState<Record<string, 'supported' | 'refuted'>>({});

  const skill1B = useMemo(() => buildSkill1BGraph(params, result), [params, result]);
  const skill2A = useMemo(() => buildSkill2ADerivation(params, result), [params, result]);
  const skill2C = useMemo(() => buildSkill2CComparison(params, result), [params, result]);
  const skill3A = useMemo(() => buildSkill3AExperiment(params, result), [params, result]);
  const skill3B = useMemo(() => buildSkill3BClaims(), []);

  // SVG Quantitative Graph geometry for Skill 1.B
  const svgW = 304;
  const svgH = 176;
  const padL = 42;
  const padR = 14;
  const padT = 16;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const mapX = (x: number) =>
    padL + ((x - skill1B.xMin) / Math.max(1e-9, skill1B.xMax - skill1B.xMin)) * plotW;
  const mapY = (y: number) =>
    padT + plotH - ((y - skill1B.yMin) / Math.max(1e-9, skill1B.yMax - skill1B.yMin)) * plotH;

  const curvePath = skill1B.curve
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${mapX(pt.x).toFixed(1)} ${mapY(pt.y).toFixed(1)}`)
    .join(' ');

  const areaPath =
    skill1B.fillArea && skill1B.curve.length > 1
      ? `${curvePath} L ${mapX(skill1B.curve[skill1B.curve.length - 1].x).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${mapX(skill1B.curve[0].x).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  const xTicks = [0, 0.25, 0.5, 0.75, 1].map(
    (f) => skill1B.xMin + f * (skill1B.xMax - skill1B.xMin),
  );
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(
    (f) => skill1B.yMin + f * (skill1B.yMax - skill1B.yMin),
  );

  return (
    <aside
      data-testid="inertia54-analysis-panel"
      className="fixed right-4 top-[68px] bottom-14 w-[348px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/92 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
    >
      {/* Header + 5 Exact CED Suggested Skill Tabs */}
      <div className="px-3 pt-2.5 pb-2 border-b border-emerald-500/20 bg-emerald-950/35 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-emerald-300 font-semibold">
            AP CED Suggested Skills
          </span>
          <span className="text-[9.5px] font-mono text-emerald-300/70">
            Topic 5.4 • LO A–B
          </span>
        </div>

        <div className="grid grid-cols-5 gap-1">
          {SKILL_TABS.map((t) => {
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                data-testid={`inertia54-tab-${t.id}`}
                onClick={() => setActiveTab(t.id)}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg border transition-colors ${
                  isActive
                    ? 'bg-emerald-500/25 border-emerald-400 text-white shadow-sm'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75 hover:border-emerald-400/45 hover:text-emerald-50'
                }`}
              >
                <div className="flex items-center gap-0.5 text-[10px] font-mono font-bold">
                  {t.icon}
                  <span>{t.code}</span>
                </div>
                <span className="text-[9px] text-emerald-200/80 mt-0.5">{t.short}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* SKILL 1.B: Quantitative Graph with Scales, Units & Plotted Data */}
        {activeTab === '1B' && (
          <div className="space-y-2.5">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                Skill 1.B • Quantitative Graph & Plotted Data
              </div>
              <h3 className="text-xs font-semibold text-white mt-0.5">{skill1B.title}</h3>
              <p className="text-[11px] text-emerald-200/75">{skill1B.subtitle}</p>
            </div>

            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-auto block"
                role="img"
                aria-label={skill1B.title}
              >
                {/* Gridlines */}
                {yTicks.map((yt, idx) => {
                  const py = mapY(yt);
                  return (
                    <g key={`yt-${idx}`}>
                      <line
                        x1={padL}
                        y1={py}
                        x2={svgW - padR}
                        y2={py}
                        stroke="#10b981"
                        strokeOpacity={idx === 0 ? 0.45 : 0.14}
                        strokeWidth={idx === 0 ? 1.1 : 0.8}
                      />
                      <text
                        x={padL - 5}
                        y={py + 3}
                        textAnchor="end"
                        fill="#a7f3d0"
                        fontSize="8.5"
                        fontFamily="ui-monospace, monospace"
                      >
                        {yt.toFixed(1)}
                      </text>
                    </g>
                  );
                })}
                {xTicks.map((xt, idx) => {
                  const px = mapX(xt);
                  return (
                    <g key={`xt-${idx}`}>
                      <line
                        x1={px}
                        y1={padT}
                        x2={px}
                        y2={padT + plotH}
                        stroke="#10b981"
                        strokeOpacity={0.14}
                        strokeWidth={0.8}
                      />
                      <text
                        x={px}
                        y={padT + plotH + 12}
                        textAnchor="middle"
                        fill="#a7f3d0"
                        fontSize="8.5"
                        fontFamily="ui-monospace, monospace"
                      >
                        {xt.toFixed(1)}
                      </text>
                    </g>
                  );
                })}

                {/* Axes */}
                <line
                  x1={padL}
                  y1={padT}
                  x2={padL}
                  y2={padT + plotH}
                  stroke="#34d399"
                  strokeOpacity={0.65}
                  strokeWidth={1.2}
                />
                <line
                  x1={padL}
                  y1={padT + plotH}
                  x2={svgW - padR}
                  y2={padT + plotH}
                  stroke="#34d399"
                  strokeOpacity={0.65}
                  strokeWidth={1.2}
                />

                {/* Optional shaded integral area */}
                {areaPath && (
                  <path d={areaPath} fill="#10b981" fillOpacity={0.18} />
                )}

                {/* Horizontal reference line */}
                {skill1B.referenceLineY && (
                  <g>
                    <line
                      x1={padL}
                      y1={mapY(skill1B.referenceLineY.value)}
                      x2={svgW - padR}
                      y2={mapY(skill1B.referenceLineY.value)}
                      stroke={skill1B.referenceLineY.color}
                      strokeDasharray="4 3"
                      strokeWidth={1.2}
                      strokeOpacity={0.85}
                    />
                    <text
                      x={svgW - padR - 3}
                      y={Math.max(padT + 9, mapY(skill1B.referenceLineY.value) - 4)}
                      textAnchor="end"
                      fill={skill1B.referenceLineY.color}
                      fontSize="8.5"
                      fontFamily="ui-monospace, monospace"
                    >
                      {skill1B.referenceLineY.label}
                    </text>
                  </g>
                )}

                {/* Vertical markers */}
                {skill1B.verticalMarkers?.map((vm, i) => {
                  const vx = mapX(vm.x);
                  return (
                    <g key={`vm-${i}`}>
                      <line
                        x1={vx}
                        y1={padT}
                        x2={vx}
                        y2={padT + plotH}
                        stroke={vm.color}
                        strokeDasharray={vm.dashed ? '3 3' : undefined}
                        strokeWidth={1.2}
                        strokeOpacity={0.8}
                      />
                      <text
                        x={vx}
                        y={padT - 4}
                        textAnchor="middle"
                        fill={vm.color}
                        fontSize="8"
                        fontFamily="ui-monospace, monospace"
                      >
                        {vm.label}
                      </text>
                    </g>
                  );
                })}

                {/* Main quantitative curve */}
                <path
                  d={curvePath}
                  fill="none"
                  stroke="#34d399"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Plotted data points */}
                {skill1B.plottedPoints.map((pt, idx) => {
                  const cx = mapX(pt.x);
                  const cy = mapY(pt.y);
                  const col = pt.color || '#fbbf24';
                  return (
                    <g key={`pt-${idx}`}>
                      <circle cx={cx} cy={cy} r={4.5} fill={col} stroke="#030b09" strokeWidth={1.4} />
                      {pt.label && (
                        <text
                          x={cx > svgW - 65 ? cx - 7 : cx + 7}
                          y={cy < padT + 18 ? cy + 12 : cy - 6}
                          textAnchor={cx > svgW - 65 ? 'end' : 'start'}
                          fill={col}
                          fontSize="8.5"
                          fontWeight="700"
                          fontFamily="ui-monospace, monospace"
                        >
                          {pt.label}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Axis labels with SI units */}
                <text
                  x={padL + plotW / 2}
                  y={svgH - 4}
                  textAnchor="middle"
                  fill="#6ee7b7"
                  fontSize="9"
                  fontFamily="ui-monospace, monospace"
                >
                  {skill1B.xLabel} ({skill1B.xUnit})
                </text>
                <text
                  x={11}
                  y={padT + plotH / 2}
                  textAnchor="middle"
                  fill="#6ee7b7"
                  fontSize="9"
                  fontFamily="ui-monospace, monospace"
                  transform={`rotate(-90 11 ${padT + plotH / 2})`}
                >
                  {skill1B.yLabel} ({skill1B.yUnit})
                </text>
              </svg>
            </div>

            <p className="text-[11px] text-emerald-100/85 leading-snug">{skill1B.caption}</p>

            {/* Compact Quantitative Data Table */}
            <div className="rounded-lg border border-emerald-500/20 overflow-hidden text-[10.5px] font-mono">
              <div className="grid grid-cols-3 bg-emerald-950/60 px-2 py-1 text-[9.5px] text-emerald-300 border-b border-emerald-500/20">
                <span>{skill1B.tableHeaders[0]}</span>
                <span>{skill1B.tableHeaders[1]}</span>
                <span className="text-right">{skill1B.tableHeaders[2]}</span>
              </div>
              {skill1B.tableRows.map((row, idx) => (
                <div
                  key={idx}
                  className={`grid grid-cols-3 px-2 py-1.5 border-b border-emerald-500/10 last:border-b-0 tabular-nums ${
                    row.highlight ? 'bg-emerald-500/12 text-amber-200 font-semibold' : 'text-emerald-100/85'
                  }`}
                >
                  <span className="truncate">{row.col1}</span>
                  <span className="truncate">{row.col2}</span>
                  <span className="text-right">{row.col3}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SKILL 2.A: Symbolic Derivation Pathway */}
        {activeTab === '2A' && (
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                  Skill 2.A • Symbolic Derivation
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
                  {st.numericNote && (
                    <div className="text-[10px] font-mono text-sky-300 tabular-nums">
                      ↳ {st.numericNote}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-amber-400/35 bg-amber-500/10 p-2.5 space-y-1">
              <div className="text-[9.5px] font-mono uppercase tracking-wider text-amber-300">
                Derived Expression & Live Value
              </div>
              <div className="text-xs font-mono font-bold text-white">{skill2A.finalSymbolic}</div>
              <div className="text-[11px] font-mono text-emerald-300 tabular-nums">
                {skill2A.finalNumeric}
              </div>
            </div>
          </div>
        )}

        {/* SKILL 2.C: Quantitative Comparison Across Scenarios */}
        {activeTab === '2C' && (
          <div className="space-y-2.5">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                Skill 2.C • Multi-Scenario Comparison
              </div>
              <h3 className="text-xs font-semibold text-white mt-0.5">{skill2C.title}</h3>
              <p className="text-[11px] text-emerald-200/80 mt-0.5 leading-snug">
                {skill2C.prompt}
              </p>
            </div>

            <div className="space-y-2">
              {(() => {
                const maxI = Math.max(...skill2C.rows.map((r) => r.inertiaKgM2), 0.1);
                return skill2C.rows.map((row, idx) => {
                  const pct = Math.max(8, Math.min(100, (row.inertiaKgM2 / maxI) * 100));
                  return (
                    <div
                      key={idx}
                      className={`rounded-lg border p-2.5 space-y-1.5 ${
                        row.isCurrent
                          ? 'bg-emerald-500/12 border-emerald-400/50'
                          : 'bg-[var(--surface-elevated)] border-emerald-500/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-white truncate">{row.label}</span>
                        <span className="font-mono text-[10px] text-emerald-300 shrink-0">
                          {row.formula}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[var(--surface-canvas)] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%`, backgroundColor: row.accent }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-emerald-200/85">
                        <span>
                          I = <strong className="text-white">{row.inertiaKgM2.toFixed(2)}</strong> kg·m² ({row.ratioToBase.toFixed(2)}×)
                        </span>
                        <span className="text-amber-300">α = {row.alphaRadS2.toFixed(2)} rad/s²</span>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>

            <div className="rounded-lg border border-emerald-500/25 bg-emerald-950/35 p-2.5 text-[11px] text-emerald-100/90 leading-snug">
              {skill2C.takeaway}
            </div>
          </div>
        )}

        {/* SKILL 3.A: Experimental Procedure Designer */}
        {activeTab === '3A' && (
          <div className="space-y-2.5">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                Skill 3.A • Experimental Design
              </div>
              <h3 className="text-xs font-semibold text-white mt-0.5 leading-snug">
                {skill3A.question}
              </h3>
            </div>

            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-1">
              <div className="text-[9.5px] font-mono uppercase tracking-wider text-emerald-300">
                Lab Apparatus
              </div>
              <ul className="list-disc pl-4 space-y-0.5 text-[10.5px] text-emerald-100/85">
                {skill3A.apparatus.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-1.5">
              {skill3A.steps.map((st) => (
                <div
                  key={st.index}
                  className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2 space-y-0.5"
                >
                  <div className="text-[10.5px] font-semibold text-emerald-200">
                    {st.index}. {st.action}
                  </div>
                  <div className="text-[10px] font-mono text-sky-300">{st.measurement}</div>
                  <div className="text-[10px] text-emerald-100/75">{st.purpose}</div>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-sky-400/30 bg-sky-500/10 p-2.5 space-y-1 text-[10.5px] font-mono">
              <div className="text-[9.5px] uppercase tracking-wider text-sky-300 font-bold">
                Linearized Graph Analysis
              </div>
              <div className="text-emerald-100">
                Plot <span className="text-amber-300">{skill3A.linearizationPlot.yAxis}</span> vs{' '}
                <span className="text-sky-300">{skill3A.linearizationPlot.xAxis}</span>
              </div>
              <div className="text-[10px] text-emerald-200/90">
                • Slope = {skill3A.linearizationPlot.slopeMeaning}
              </div>
              <div className="text-[10px] text-emerald-200/90">
                • Intercept = {skill3A.linearizationPlot.interceptMeaning}
              </div>
            </div>

            {/* Interactive AP Lab Check */}
            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
                Procedure Check
              </div>
              <p className="text-[11px] text-white leading-snug">{skill3A.checkQuestion.prompt}</p>
              <div className="space-y-1.5">
                {skill3A.checkQuestion.options.map((opt) => {
                  const picked = selectedLabOption === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedLabOption(opt.id)}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[10.5px] transition-colors ${
                        picked
                          ? opt.isCorrect
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                            : 'bg-rose-500/20 border-rose-400 text-rose-100'
                          : 'bg-[var(--surface-elevated)] border-emerald-500/20 text-emerald-100/85 hover:border-emerald-400/45'
                      }`}
                    >
                      {opt.text}
                    </button>
                  );
                })}
              </div>
              {selectedLabOption && (
                <div className="text-[10.5px] leading-snug pt-1 text-emerald-200">
                  {skill3A.checkQuestion.options.find((o) => o.id === selectedLabOption)?.feedback}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SKILL 3.B: Apply Law / Model to Make & Verify Claims */}
        {activeTab === '3B' && (
          <div className="space-y-2.5">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                Skill 3.B • Law & Model Claim Lab
              </div>
              <p className="text-[11px] text-emerald-200/80 mt-0.5 leading-snug">
                Evaluate each AP Physics C claim using <span className="font-mono">I = Σmr²</span>,{' '}
                <span className="font-mono">∫r²dm</span>, and <span className="font-mono">I′ = I_cm + Md²</span>.
              </p>
            </div>

            <div className="space-y-2.5">
              {skill3B.map((card) => {
                const picked = claimAnswers[card.id];
                const isCorrect = picked === card.verdict;
                return (
                  <div
                    key={card.id}
                    className="rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-[9px] font-mono text-emerald-300">
                        {card.ekCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => onApplyPreset(card.presetParams)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-sky-400/40 bg-sky-500/15 text-[9.5px] font-mono text-sky-200 hover:bg-sky-500/25"
                      >
                        <PlayCircle className="w-3 h-3" />
                        {card.presetLabel}
                      </button>
                    </div>

                    <p className="text-[11px] text-white leading-snug">&ldquo;{card.claim}&rdquo;</p>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setClaimAnswers((prev) => ({ ...prev, [card.id]: 'supported' }))
                        }
                        className={`py-1 rounded border text-[10.5px] font-mono transition-colors ${
                          picked === 'supported'
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100 font-semibold'
                            : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/45'
                        }`}
                      >
                        Support Claim
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setClaimAnswers((prev) => ({ ...prev, [card.id]: 'refuted' }))
                        }
                        className={`py-1 rounded border text-[10.5px] font-mono transition-colors ${
                          picked === 'refuted'
                            ? 'bg-amber-500/25 border-amber-400 text-amber-100 font-semibold'
                            : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-amber-400/45'
                        }`}
                      >
                        Refute Claim
                      </button>
                    </div>

                    {picked && (
                      <div
                        className={`rounded-md p-2 text-[10.5px] leading-snug border flex items-start gap-1.5 ${
                          isCorrect
                            ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-100'
                            : 'bg-rose-500/12 border-rose-400/40 text-rose-100'
                        }`}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-300 shrink-0 mt-0.5" />
                        )}
                        <span>{card.reasoning}</span>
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
