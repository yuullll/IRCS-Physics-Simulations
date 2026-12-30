'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  GitCompare,
  Layers,
  PlayCircle,
  ShieldCheck,
  Sigma,
  XCircle,
} from 'lucide-react';
import {
  buildSkill1ADiagramData,
  buildSkill2ADerivation,
  buildSkill2CComparison,
  buildSkill3BClaims,
  type RotEq55Params,
  type RotEq55Result,
  type RotEq55SkillTab,
} from '@/lib/physics/rotational-equilibrium-5-5';

export interface RotEq55AnalysisPanelProps {
  params: RotEq55Params;
  result: RotEq55Result;
  onApplyPreset: (preset: Partial<RotEq55Params>) => void;
}

const SKILL_TABS: Array<{
  id: RotEq55SkillTab;
  code: string;
  short: string;
  icon: React.ReactNode;
}> = [
  { id: '1A', code: '1.A', short: 'Diagram', icon: <Layers className="w-3 h-3" /> },
  { id: '2A', code: '2.A', short: 'Derive', icon: <Sigma className="w-3 h-3" /> },
  { id: '2C', code: '2.C', short: 'Compare', icon: <GitCompare className="w-3 h-3" /> },
  { id: '3B', code: '3.B', short: 'Claims', icon: <ShieldCheck className="w-3 h-3" /> },
];

export function RotEq55AnalysisPanel({
  params,
  result,
  onApplyPreset,
}: RotEq55AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<RotEq55SkillTab>('1A');
  const [claimAnswers, setClaimAnswers] = useState<Record<string, 'supported' | 'refuted'>>({});

  const skill1A = useMemo(() => buildSkill1ADiagramData(params, result), [params, result]);
  const skill2A = useMemo(() => buildSkill2ADerivation(params, result), [params, result]);
  const skill2C = useMemo(() => buildSkill2CComparison(params, result), [params, result]);
  const skill3B = useMemo(() => buildSkill3BClaims(), []);

  // Live ω(t) curve geometry for Dynamic Spin mode inside Skill 1.A
  const spinCurveSvg = useMemo(() => {
    const pts = result.spin.angularMotionCurve;
    const minW = Math.min(-2, ...pts.map((pt) => pt.omega)) - 0.5;
    const maxW = Math.max(4, ...pts.map((pt) => pt.omega)) + 0.5;
    const w = 296;
    const h = 112;
    const padL = 34;
    const padR = 12;
    const padT = 12;
    const padB = 22;
    const pw = w - padL - padR;
    const ph = h - padT - padB;
    const mapX = (t: number) => padL + (t / 4.0) * pw;
    const mapY = (om: number) => padT + ph - ((om - minW) / Math.max(0.1, maxW - minW)) * ph;
    const pathD = pts
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${mapX(pt.t).toFixed(1)} ${mapY(pt.omega).toFixed(1)}`)
      .join(' ');
    const zeroY = mapY(0);
    return { w, h, padL, padR, padT, padB, pw, ph, pathD, zeroY, minW, maxW, mapX, mapY };
  }, [result.spin.angularMotionCurve]);

  return (
    <aside
      data-testid="roteq55-analysis-panel"
      className="fixed right-4 top-[68px] bottom-14 w-[348px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
    >
      {/* Header + 4 Exact CED Suggested Skill Tabs (1.A, 2.A, 2.C, 3.B) */}
      <div className="px-3 pt-2.5 pb-2 border-b border-emerald-500/20 bg-emerald-950/35 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-emerald-300 font-semibold">
            AP CED Suggested Skills
          </span>
          <span className="text-[9.5px] font-mono text-emerald-300/75">
            Topic 5.5 · LO 5.5.A
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1">
          {SKILL_TABS.map((t) => {
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                data-testid={`roteq55-tab-${t.id}`}
                onClick={() => setActiveTab(t.id)}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg border transition-colors ${
                  isActive
                    ? 'bg-emerald-500/25 border-emerald-400 text-white shadow-sm'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75 hover:border-emerald-400/45 hover:text-emerald-50'
                }`}
              >
                <div className="flex items-center gap-1 text-[10px] font-mono font-bold">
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
        {/* SKILL 1.A: Force/Torque Diagrams, Tables & Schematics */}
        {activeTab === '1A' && (
          <div className="space-y-2.5">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                Skill 1.A · Diagrams, Tables &amp; Schematics
              </div>
              <h3 className="text-xs font-semibold text-white mt-0.5">{skill1A.title}</h3>
              <p className="text-[11px] text-emerald-200/75">{skill1A.subtitle}</p>
            </div>

            {/* Mode-Specific Live SVG Schematic */}
            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2">
              {params.mode === 'dynamic_spin' ? (
                <svg
                  viewBox={`0 0 ${spinCurveSvg.w} ${spinCurveSvg.h}`}
                  className="w-full h-auto block"
                  role="img"
                  aria-label="Angular velocity versus time graph"
                >
                  <line
                    x1={spinCurveSvg.padL}
                    y1={spinCurveSvg.zeroY}
                    x2={spinCurveSvg.w - spinCurveSvg.padR}
                    y2={spinCurveSvg.zeroY}
                    stroke="#34d399"
                    strokeDasharray="3 3"
                    strokeOpacity={0.45}
                  />
                  <line
                    x1={spinCurveSvg.padL}
                    y1={spinCurveSvg.padT}
                    x2={spinCurveSvg.padL}
                    y2={spinCurveSvg.padT + spinCurveSvg.ph}
                    stroke="#34d399"
                    strokeOpacity={0.65}
                  />
                  <line
                    x1={spinCurveSvg.padL}
                    y1={spinCurveSvg.padT + spinCurveSvg.ph}
                    x2={spinCurveSvg.w - spinCurveSvg.padR}
                    y2={spinCurveSvg.padT + spinCurveSvg.ph}
                    stroke="#34d399"
                    strokeOpacity={0.65}
                  />
                  <path
                    d={spinCurveSvg.pathD}
                    fill="none"
                    stroke={result.spin.isRotationalEq ? '#34d399' : '#fbbf24'}
                    strokeWidth={2.3}
                    strokeLinecap="round"
                  />
                  <text
                    x={spinCurveSvg.padL - 4}
                    y={spinCurveSvg.zeroY + 3}
                    textAnchor="end"
                    fill="#94a3b8"
                    fontSize="8"
                    fontFamily="ui-monospace, monospace"
                  >
                    0
                  </text>
                  <text
                    x={spinCurveSvg.padL + spinCurveSvg.pw / 2}
                    y={spinCurveSvg.h - 4}
                    textAnchor="middle"
                    fill="#6ee7b7"
                    fontSize="8.5"
                    fontFamily="ui-monospace, monospace"
                  >
                    Time t (0 → 4 s) · slope = α = {result.spin.alphaRadS2.toFixed(2)} rad/s²
                  </text>
                  <text
                    x={10}
                    y={spinCurveSvg.padT + spinCurveSvg.ph / 2}
                    textAnchor="middle"
                    fill="#6ee7b7"
                    fontSize="8.5"
                    fontFamily="ui-monospace, monospace"
                    transform={`rotate(-90 10 ${spinCurveSvg.padT + spinCurveSvg.ph / 2})`}
                  >
                    ω (rad/s)
                  </text>
                </svg>
              ) : (
                <svg
                  viewBox="0 0 296 108"
                  className="w-full h-auto block"
                  role="img"
                  aria-label="Rigid-body schematic force diagram"
                >
                  {/* Rigid body bar */}
                  <rect
                    x="32"
                    y="50"
                    width="232"
                    height="10"
                    rx="3"
                    fill="#1e293b"
                    stroke="#34d399"
                    strokeWidth="1.4"
                  />
                  {/* Center of mass marker */}
                  <circle cx="148" cy="55" r="4.2" fill="#38bdf8" />
                  <text
                    x="148"
                    y="72"
                    textAnchor="middle"
                    fill="#7dd3fc"
                    fontSize="8"
                    fontFamily="ui-monospace, monospace"
                  >
                    CM
                  </text>

                  {/* Render active forces along the schematic bar */}
                  {params.mode === 'equilibrium_matrix' &&
                    result.matrix.forces.map((f) => {
                      const cx = 148 + (f.rM / (params.rodLengthM / 2)) * 104;
                      const rad = (f.angleDeg * Math.PI) / 180;
                      const len = Math.max(12, Math.min(34, f.magnitudeN * 0.65));
                      const x2 = cx + Math.cos(rad) * len;
                      const y2 = 55 - Math.sin(rad) * len;
                      if (f.magnitudeN < 0.5) return null;
                      return (
                        <g key={f.id}>
                          <line
                            x1={cx}
                            y1={55}
                            x2={x2}
                            y2={y2}
                            stroke={f.color}
                            strokeWidth="2.4"
                            strokeLinecap="round"
                          />
                          <circle cx={x2} cy={y2} r="3" fill={f.color} />
                          <text
                            x={x2}
                            y={y2 < 55 ? y2 - 6 : y2 + 11}
                            textAnchor="middle"
                            fill={f.color}
                            fontSize="8.5"
                            fontFamily="ui-monospace, monospace"
                            fontWeight="700"
                          >
                            {f.label}
                          </text>
                        </g>
                      );
                    })}

                  {params.mode === 'static_beam' &&
                    result.beam.forces.map((f) => {
                      const cx = 32 + (f.positionM / params.beamLengthM) * 232;
                      if (Math.abs(f.fyN) < 0.5) return null;
                      const isUp = f.fyN > 0;
                      const len = Math.max(14, Math.min(34, Math.abs(f.fyN) * 0.22));
                      const y2 = isUp ? 50 - len : 60 + len;
                      return (
                        <g key={f.id}>
                          <line
                            x1={cx}
                            y1={isUp ? 50 : 60}
                            x2={cx}
                            y2={y2}
                            stroke={f.color}
                            strokeWidth="2.4"
                            strokeLinecap="round"
                          />
                          <circle cx={cx} cy={y2} r="2.8" fill={f.color} />
                          <text
                            x={cx}
                            y={isUp ? y2 - 5 : y2 + 10}
                            textAnchor="middle"
                            fill={f.color}
                            fontSize="8"
                            fontFamily="ui-monospace, monospace"
                            fontWeight="700"
                          >
                            {f.label}
                          </text>
                        </g>
                      );
                    })}

                  {params.mode === 'cantilever_cable' && (
                    <>
                      {/* Wall */}
                      <rect x="24" y="10" width="8" height="88" fill="#334155" />
                      {/* Cable */}
                      <line
                        x1={32 + (params.cableAttachM / params.strutLengthM) * 232}
                        y1={50}
                        x2={32}
                        y2={14}
                        stroke="#34d399"
                        strokeWidth="2"
                      />
                      <text
                        x="105"
                        y="24"
                        fill="#6ee7b7"
                        fontSize="8.5"
                        fontFamily="ui-monospace, monospace"
                        fontWeight="700"
                      >
                        T ({params.cableAngleDeg}°)
                      </text>
                      {/* Sign downward force */}
                      <line
                        x1={32 + (params.signPosM / params.strutLengthM) * 232}
                        y1={60}
                        x2={32 + (params.signPosM / params.strutLengthM) * 232}
                        y2={94}
                        stroke="#fb7185"
                        strokeWidth="2.4"
                      />
                      <text
                        x={32 + (params.signPosM / params.strutLengthM) * 232}
                        y={104}
                        textAnchor="middle"
                        fill="#fda4af"
                        fontSize="8"
                        fontFamily="ui-monospace, monospace"
                      >
                        m_sign g
                      </text>
                    </>
                  )}
                </svg>
              )}
            </div>

            {/* Dual Equilibrium Status Indicators (Text + Color, never color alone) */}
            <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono">
              <div
                className={`rounded-lg border px-2 py-1.5 ${
                  result.activeIsRotationalEq
                    ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                    : 'bg-amber-500/15 border-amber-400/50 text-amber-200'
                }`}
              >
                <div className="text-[9px] opacity-80">Rotational</div>
                <div className="font-bold truncate">{skill1A.rotEqBadge}</div>
              </div>
              <div
                className={`rounded-lg border px-2 py-1.5 ${
                  result.activeIsTranslationalEq
                    ? 'bg-sky-500/15 border-sky-400/50 text-sky-200'
                    : 'bg-rose-500/15 border-rose-400/50 text-rose-200'
                }`}
              >
                <div className="text-[9px] opacity-80">Translational</div>
                <div className="font-bold truncate">{skill1A.transEqBadge}</div>
              </div>
            </div>

            {/* Force & Torque Audit Table */}
            <div className="rounded-lg border border-emerald-500/20 overflow-hidden text-[10.5px] font-mono">
              <div className="grid grid-cols-4 bg-emerald-950/60 px-2 py-1 text-[9.5px] text-emerald-300 border-b border-emerald-500/20">
                <span>Force</span>
                <span>Pos / r</span>
                <span>Vector</span>
                <span className="text-right">Torque τ</span>
              </div>
              {skill1A.rows.map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-4 px-2 py-1.5 border-b border-emerald-500/10 last:border-b-0 tabular-nums text-emerald-100/90"
                >
                  <span className="font-bold truncate" style={{ color: row.color }}>
                    {row.label}
                  </span>
                  <span className="truncate text-emerald-200/80">{row.locationText}</span>
                  <span className="truncate text-emerald-200/80">{row.forceText}</span>
                  <span className="text-right text-amber-200">{row.torqueText}</span>
                </div>
              ))}
              <div className="grid grid-cols-2 bg-[var(--surface-canvas)] px-2 py-1.5 border-t border-emerald-500/25 text-[10px] font-bold tabular-nums">
                <span className="text-sky-300 truncate">{skill1A.sumForceText}</span>
                <span className="text-right text-amber-300 truncate">{skill1A.sumTorqueText}</span>
              </div>
            </div>

            <p className="text-[11px] text-emerald-100/85 leading-snug">{skill1A.caption}</p>
          </div>
        )}

        {/* SKILL 2.A: Symbolic Derivation Pathway */}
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
                Derived Condition &amp; Live Evaluation
              </div>
              <div className="text-xs font-mono font-bold text-white">{skill2A.finalSymbolic}</div>
              <div className="text-[11px] font-mono text-emerald-300 tabular-nums">
                {skill2A.finalNumeric}
              </div>
            </div>
          </div>
        )}

        {/* SKILL 2.C: Compare Physical Quantities Across Scenarios */}
        {activeTab === '2C' && (
          <div className="space-y-2.5">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                Skill 2.C · Multi-Scenario Comparison
              </div>
              <h3 className="text-xs font-semibold text-white mt-0.5">{skill2C.title}</h3>
              <p className="text-[11px] text-emerald-200/80 mt-0.5 leading-snug">
                {skill2C.prompt}
              </p>
            </div>

            <div className="space-y-2">
              {(() => {
                const maxVal = Math.max(...skill2C.rows.map((r) => r.metricValue), 1);
                return skill2C.rows.map((row, idx) => {
                  const pct = Math.max(8, Math.min(100, (row.metricValue / maxVal) * 100));
                  return (
                    <div
                      key={idx}
                      className={`rounded-lg border p-2.5 space-y-1.5 ${
                        row.isCurrent
                          ? 'bg-emerald-500/14 border-emerald-400/55'
                          : 'bg-[var(--surface-elevated)] border-emerald-500/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-white truncate">{row.label}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono text-[9.5px] text-emerald-300">
                            {row.tag}
                          </span>
                          {row.presetParams && (
                            <button
                              type="button"
                              onClick={() => onApplyPreset(row.presetParams!)}
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-sky-400/40 bg-sky-500/15 text-[9px] font-mono text-sky-200 hover:bg-sky-500/25"
                            >
                              <PlayCircle className="w-2.5 h-2.5" />
                              Load
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[var(--surface-canvas)] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%`, backgroundColor: row.accent }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-emerald-200/85">
                        <span className="text-white">{row.metricDisplay}</span>
                        <span className="text-amber-300">{row.secondaryDisplay}</span>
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

        {/* SKILL 3.B: Apply Law / Model to Make Claims */}
        {activeTab === '3B' && (
          <div className="space-y-2.5">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                Skill 3.B · Rotational First Law Claim Lab
              </div>
              <p className="text-[11px] text-emerald-200/80 mt-0.5 leading-snug">
                Evaluate each AP Physics C claim using <span className="font-mono">Στᵢ = 0</span>{' '}
                and test it live in the 3D apparatus.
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
                      <span className="text-[9.5px] font-mono text-emerald-300 font-semibold">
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
                        data-testid={`roteq55-claim-${card.id}-supported`}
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
                        data-testid={`roteq55-claim-${card.id}-refuted`}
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
