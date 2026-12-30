'use client';

import React, { useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  FlaskConical,
  Scale,
  ShieldCheck,
  Table2,
  XCircle,
} from 'lucide-react';
import {
  SKILL_3C_CLAIMS,
  TOPIC_53_QUICK_CHECKS,
  buildSkill1ADiagramTable,
  buildSkill2BPathway,
  buildSkill2CComparisons,
  type Torque53Evaluation,
  type Torque53Params,
} from '@/lib/physics/torque-5-3';

export interface Torque53AnalysisPanelProps {
  params: Torque53Params;
  evaluation: Torque53Evaluation;
  onApplyPreset: (preset: Partial<Torque53Params>) => void;
}

type SkillTabId = '1A' | '2B' | '2C' | '3C';

export function Torque53AnalysisPanel({
  params,
  evaluation,
  onApplyPreset,
}: Torque53AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<SkillTabId>('1A');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [claimVerdicts, setClaimVerdicts] = useState<
    Record<string, 'supported' | 'refuted'>
  >({});

  const rows1A = useMemo(() => buildSkill1ADiagramTable(evaluation), [evaluation]);
  const steps2B = useMemo(() => buildSkill2BPathway(evaluation), [evaluation]);
  const comparisons2C = useMemo(() => buildSkill2CComparisons(evaluation), [evaluation]);

  const maxCompTorque = useMemo(
    () => Math.max(0.1, ...comparisons2C.map((c) => c.torqueNm)),
    [comparisons2C],
  );

  const tabs: Array<{ id: SkillTabId; code: string; label: string; icon: React.ReactNode }> = [
    { id: '1A', code: '1.A', label: 'Diagram', icon: <Table2 className="w-3.5 h-3.5" /> },
    { id: '2B', code: '2.B', label: 'Calc', icon: <Calculator className="w-3.5 h-3.5" /> },
    { id: '2C', code: '2.C', label: 'Compare', icon: <Scale className="w-3.5 h-3.5" /> },
    { id: '3C', code: '3.C', label: 'Justify', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
  ];

  const renderQuickCheck = (skill: '1.A' | '2.B' | '2.C') => {
    const q = TOPIC_53_QUICK_CHECKS.find((item) => item.skill === skill);
    if (!q) return null;
    const chosen = selectedAnswers[q.id];
    const isAnswered = chosen !== undefined;
    const isCorrect = chosen === q.correctIndex;

    return (
      <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-300 font-bold">
            AP Skill {skill} Check
          </span>
          {isAnswered && (
            <span
              className={`inline-flex items-center gap-1 text-[10px] font-mono font-semibold ${
                isCorrect ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {isCorrect ? (
                <CheckCircle2 className="w-3 h-3" />
              ) : (
                <XCircle className="w-3 h-3" />
              )}
              {isCorrect ? 'Correct' : 'Review'}
            </span>
          )}
        </div>
        <p className="text-[11px] leading-snug text-emerald-50/90">{q.prompt}</p>
        <div className="space-y-1">
          {q.choices.map((choice, idx) => {
            const isPicked = chosen === idx;
            const isRightChoice = idx === q.correctIndex;
            let style =
              'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-100/85 hover:border-emerald-400/50';
            if (isAnswered) {
              if (isRightChoice) {
                style = 'bg-emerald-500/20 border-emerald-400 text-emerald-50';
              } else if (isPicked) {
                style = 'bg-rose-500/20 border-rose-400 text-rose-100';
              } else {
                style = 'bg-[var(--surface-canvas)] border-emerald-500/10 text-emerald-200/45';
              }
            }
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                className={`w-full text-left px-2 py-1.5 rounded border text-[10.5px] leading-tight transition-colors ${style}`}
              >
                {choice}
              </button>
            );
          })}
        </div>
        {isAnswered && (
          <p className="text-[10.5px] leading-snug text-emerald-200/90 bg-emerald-950/45 border border-emerald-500/20 rounded p-2">
            {q.explanation}
          </p>
        )}
      </div>
    );
  };

  return (
    <aside
      data-testid="torque53-analysis-panel"
      className="fixed right-4 top-[68px] bottom-14 w-[348px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/92 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
    >
      {/* Skill Tabs Header (Exact 4 Topic 5.3 CED Suggested Skills: 1.A, 2.B, 2.C, 3.C) */}
      <div className="p-2 border-b border-emerald-500/20 bg-emerald-950/35">
        <div className="grid grid-cols-4 gap-1">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                data-testid={`torque53-tab-${t.id}`}
                onClick={() => setActiveTab(t.id)}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg border text-[10px] font-mono transition-colors ${
                  active
                    ? 'bg-emerald-500/24 border-emerald-400 text-emerald-50 font-bold'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/15 text-emerald-300/75 hover:border-emerald-400/45'
                }`}
              >
                <div className="flex items-center gap-1">
                  {t.icon}
                  <span>{t.code}</span>
                </div>
                <span className="text-[9px] opacity-85">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* TAB 1.A — Diagrams, Tables & Schematics */}
        {activeTab === '1A' && (
          <>
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300 font-bold">
                  1.A • Force Diagram Table
                </span>
                <span className="text-[9.5px] font-mono text-amber-300">
                  EK 5.3.B.1
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-[10px] font-mono tabular-nums border-collapse">
                  <thead>
                    <tr className="border-b border-emerald-500/20 text-emerald-300/80 text-left">
                      <th className="py-1 pr-1">Force</th>
                      <th className="py-1 px-1">r</th>
                      <th className="py-1 px-1">r_⊥</th>
                      <th className="py-1 pl-1 text-right">τ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows1A.map((row, idx) => (
                      <tr
                        key={idx}
                        className="border-b border-emerald-500/10 last:border-none"
                      >
                        <td className="py-1.5 pr-1 font-semibold" style={{ color: row.color }}>
                          {row.forceLabel}
                        </td>
                        <td className="py-1.5 px-1 text-emerald-100/85">{row.rText}</td>
                        <td className="py-1.5 px-1 text-amber-200/90">{row.leverArmText}</td>
                        <td className="py-1.5 pl-1 text-right font-semibold text-emerald-100">
                          {row.torqueText}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {params.mode === 'force_diagram' && (
                <div className="pt-1 border-t border-emerald-500/15 flex items-center justify-between text-[10px] font-mono">
                  <span className="text-emerald-200/80">
                    |ΣF| = {evaluation.forceDiagram.netForceMagN.toFixed(1)} N
                  </span>
                  <span className="text-amber-300 font-semibold">
                    Στ = {evaluation.forceDiagram.netTorqueZNm >= 0 ? '+' : ''}
                    {evaluation.forceDiagram.netTorqueZNm.toFixed(1)} N·m
                  </span>
                </div>
              )}

              {params.mode === 'cross_product_3d' && (
                <div className="pt-1 border-t border-emerald-500/15 text-[10px] font-mono text-amber-200/95 leading-snug">
                  RHR: {evaluation.cross3D.rhrSummary}
                </div>
              )}
            </div>

            {/* Dual-Method Visual Key */}
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/90">
                Diagram Color Key
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-400 shrink-0" />
                  <span className="text-emerald-100/85">Position r</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
                  <span className="text-emerald-100/85">Force F / F_⊥</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
                  <span className="text-emerald-100/85">Lever Arm r_⊥</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-violet-400 shrink-0" />
                  <span className="text-emerald-100/85">Torque τ (±k̂)</span>
                </div>
              </div>
            </div>

            {renderQuickCheck('1.A')}
          </>
        )}

        {/* TAB 2.B — Calculate Unknown Quantity with Units */}
        {activeTab === '2B' && (
          <>
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300 font-bold">
                  2.B • Stepwise Torque Pathway
                </span>
                <span className="text-[9.5px] font-mono text-sky-300">Units: N·m</span>
              </div>

              <div className="space-y-2">
                {steps2B.map((step, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-emerald-500/15 bg-[var(--surface-canvas)] p-2 space-y-1"
                  >
                    <div className="text-[10px] font-semibold text-emerald-200">
                      {step.stepTitle}
                    </div>
                    <div className="text-[10.5px] font-mono text-sky-300">{step.formula}</div>
                    <div className="text-[10px] font-mono text-emerald-100/75 tabular-nums">
                      {step.substitution}
                    </div>
                    <div className="text-[11px] font-mono font-bold text-amber-300 tabular-nums">
                      ⇒ {step.result}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {renderQuickCheck('2.B')}
          </>
        )}

        {/* TAB 2.C — Compare Physical Quantities */}
        {activeTab === '2C' && (
          <>
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300 font-bold">
                  2.C • Torque Magnitude Comparison
                </span>
                <span className="text-[9.5px] font-mono text-amber-300">LO 5.3.A/B</span>
              </div>

              <div className="space-y-2">
                {comparisons2C.map((item, idx) => {
                  const pct = Math.min(100, (item.torqueNm / maxCompTorque) * 100);
                  return (
                    <div
                      key={idx}
                      className="rounded-lg border border-emerald-500/15 bg-[var(--surface-canvas)] p-2 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10.5px]">
                        <span className="font-semibold text-emerald-100 truncate">
                          {item.scenario}
                        </span>
                        <span className="font-mono font-bold text-amber-300 shrink-0 tabular-nums">
                          {item.torqueNm.toFixed(1)} N·m
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[9.5px] font-mono text-emerald-300/80">
                        <span>{item.parameterChange}</span>
                        <span>{item.ratioText}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-emerald-950 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-400 transition-all duration-200"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="text-[10px] text-emerald-200/80 leading-snug">
                        {item.insight}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {renderQuickCheck('2.C')}
          </>
        )}

        {/* TAB 3.C — Justify or Support a Claim with Evidence */}
        {activeTab === '3C' && (
          <div className="space-y-2.5">
            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] px-2.5 py-2">
              <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300 font-bold">
                3.C • Claim & Physical Principle Evaluation
              </div>
              <p className="text-[10.5px] text-emerald-100/80 mt-0.5 leading-snug">
                Evaluate each AP Physics C claim and load its live 3D counterexample or proof.
              </p>
            </div>

            {SKILL_3C_CLAIMS.map((card) => {
              const picked = claimVerdicts[card.id];
              const isCorrect = picked === card.correctVerdict;
              return (
                <div
                  key={card.id}
                  className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 font-bold">
                      {card.ekRef}
                    </span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(card.preset)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-sky-400/40 bg-sky-500/15 text-[9.5px] font-mono text-sky-200 hover:bg-sky-500/25 transition-colors"
                    >
                      <FlaskConical className="w-3 h-3" />
                      Test in 3D Lab
                    </button>
                  </div>
                  <p className="text-[11px] leading-snug text-emerald-50/95">
                    &ldquo;{card.claim}&rdquo;
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setClaimVerdicts((prev) => ({ ...prev, [card.id]: 'supported' }))
                      }
                      className={`py-1 rounded border text-[10px] font-mono transition-colors ${
                        picked === 'supported'
                          ? card.correctVerdict === 'supported'
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100 font-bold'
                            : 'bg-rose-500/25 border-rose-400 text-rose-100 font-bold'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/45'
                      }`}
                    >
                      Supported
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setClaimVerdicts((prev) => ({ ...prev, [card.id]: 'refuted' }))
                      }
                      className={`py-1 rounded border text-[10px] font-mono transition-colors ${
                        picked === 'refuted'
                          ? card.correctVerdict === 'refuted'
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100 font-bold'
                            : 'bg-rose-500/25 border-rose-400 text-rose-100 font-bold'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/45'
                      }`}
                    >
                      Refuted
                    </button>
                  </div>

                  {picked && (
                    <div
                      className={`rounded p-2 text-[10.5px] leading-snug border ${
                        isCorrect
                          ? 'bg-emerald-950/50 border-emerald-500/35 text-emerald-100'
                          : 'bg-rose-950/40 border-rose-500/35 text-rose-100'
                      }`}
                    >
                      <div className="font-mono font-bold text-[10px] mb-0.5">
                        {isCorrect ? 'Evidence Verified' : 'Check Physical Principle'}
                      </div>
                      {card.evidence}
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
}
