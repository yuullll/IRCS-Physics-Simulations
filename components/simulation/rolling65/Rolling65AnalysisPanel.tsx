'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  FlaskConical,
  Scale,
  Sigma,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  SKILL_2A_QUESTIONS,
  SKILL_2D_QUESTIONS,
  SKILL_3A_PROCEDURE_STEPS,
  SKILL_3A_QUESTIONS,
  SKILL_3B_CLAIMS,
  buildSkill2ADerivation,
  buildSkill2DPredictions,
  type Rolling65Params,
  type Rolling65Result,
  type Rolling65SkillTab,
} from '@/lib/physics/rolling-6-5';

export interface Rolling65AnalysisPanelProps {
  params: Rolling65Params;
  result: Rolling65Result;
  onApplyPreset: (preset: Partial<Rolling65Params>) => void;
}

/**
 * Skill 1.B — Scaled quantitative graphs with axes, units, and student data plotting.
 */
function QuantitativeGraphs1B({
  params,
  result,
}: {
  params: Rolling65Params;
  result: Rolling65Result;
}) {
  const W = 312;
  const H = 148;
  const padL = 40;
  const padR = 14;
  const padT = 20;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  if (params.mode === 'pure_rolling_kinematics') {
    const p = result.pure;
    const xMax = 12;
    const maxY = Math.max(40, 0.5 * (1 + p.shape.factorC) * params.pureMassKg * xMax * xMax * 1.05);
    const ptsTot: Array<{ x: number; y: number }> = [];
    const ptsTrans: Array<{ x: number; y: number }> = [];
    const ptsRot: Array<{ x: number; y: number }> = [];

    for (let k = 0; k <= 36; k++) {
      const v = (k / 36) * xMax;
      const kt = 0.5 * params.pureMassKg * v * v;
      const kr = p.shape.factorC * kt;
      ptsTot.push({ x: v, y: kt + kr });
      ptsTrans.push({ x: v, y: kt });
      ptsRot.push({ x: v, y: kr });
    }
    const sx = (v: number) => padL + (v / xMax) * plotW;
    const sy = (y: number) => padT + plotH - Math.min(1, y / maxY) * plotH;
    const toD = (arr: Array<{ x: number; y: number }>) =>
      arr.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${sx(pt.x).toFixed(1)} ${sy(pt.y).toFixed(1)}`).join(' ');

    return (
      <div className="space-y-1.5">
        <div className="text-[10.5px] font-bold text-emerald-300">
          K_tot (Emerald) = K_trans (Sky) + K_rot (Amber) vs. v_cm
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
          <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
          <path d={toD(ptsRot)} fill="none" stroke="#f59e0b" strokeWidth="1.8" strokeDasharray="4 2" />
          <path d={toD(ptsTrans)} fill="none" stroke="#38bdf8" strokeWidth="1.8" />
          <path d={toD(ptsTot)} fill="none" stroke="#34d399" strokeWidth="2.3" />
          {params.recordedPurePoints.map((pt, idx) => (
            <circle key={`${idx}-${pt.kTotJ}`} cx={sx(pt.vCmMs)} cy={sy(pt.kTotJ)} r="3.2" fill="#fde047" stroke="#0f172a" strokeWidth="1" />
          ))}
          <circle cx={sx(p.vCmMs)} cy={sy(p.kTotJ)} r="4.6" fill="#34d399" stroke="#fff" strokeWidth="1.4" />
          <text x={padL - 4} y={padT + 4} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">{maxY.toFixed(0)}J</text>
          <text x={padL + plotW / 2} y={H - 7} textAnchor="middle" fill="#a7f3d0" fontSize="8.8">
            Center-of-Mass Speed v_cm (m/s)
          </text>
        </svg>
      </div>
    );
  }

  if (params.mode === 'incline_race_energy') {
    const rc = result.race;
    const tMax = Math.max(0.5, rc.racerA.timeToBottomS, rc.racerB.timeToBottomS) * 1.08;
    const vMax = Math.max(2, rc.racerA.vFinalMs, rc.racerB.vFinalMs) * 1.15;
    const sx = (t: number) => padL + Math.min(1, t / tMax) * plotW;
    const sy = (v: number) => padT + plotH - Math.min(1, v / vMax) * plotH;

    return (
      <div className="space-y-1.5">
        <div className="text-[10.5px] font-bold text-emerald-300">
          Incline Velocity v_cm(t): Lane A vs. Lane B (Slope = a_cm)
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
          <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
          <line x1={sx(0)} y1={sy(0)} x2={sx(rc.racerA.timeToBottomS)} y2={sy(rc.racerA.vFinalMs)} stroke="#34d399" strokeWidth="2.4" />
          <line x1={sx(0)} y1={sy(0)} x2={sx(rc.racerB.timeToBottomS)} y2={sy(rc.racerB.vFinalMs)} stroke="#fbbf24" strokeWidth="2.2" strokeDasharray="4 2" />
          <circle cx={sx(rc.racerA.timeToBottomS)} cy={sy(rc.racerA.vFinalMs)} r="4" fill="#34d399" />
          <circle cx={sx(rc.racerB.timeToBottomS)} cy={sy(rc.racerB.vFinalMs)} r="4" fill="#fbbf24" />
          <text x={padL - 4} y={padT + 4} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">{vMax.toFixed(1)}</text>
          <text x={padL + 6} y={padT + 10} fill="#34d399" fontSize="8">━ A: {rc.racerA.shape.shortLabel}</text>
          <text x={padL + 115} y={padT + 10} fill="#fbbf24" fontSize="8">┄ B: {rc.racerB.shape.shortLabel}</text>
          <text x={padL + plotW / 2} y={H - 7} textAnchor="middle" fill="#a7f3d0" fontSize="8.8">
            Time t (s) · End t_max = {tMax.toFixed(2)} s
          </text>
        </svg>
      </div>
    );
  }

  if (params.mode === 'bowling_ball_slip') {
    const sl = result.slip;
    const tTot = Math.max(0.8, sl.tRollS * 1.55);
    const minV = Math.min(0, sl.v0Ms, sl.rOmega0Ms, sl.vFinalMs) * 1.15 - 0.5;
    const maxV = Math.max(2, sl.v0Ms, sl.rOmega0Ms, sl.vFinalMs) * 1.15 + 0.5;
    const sx = (t: number) => padL + (t / tTot) * plotW;
    const sy = (v: number) => padT + plotH - ((v - minV) / Math.max(1e-3, maxV - minV)) * plotH;

    return (
      <div className="space-y-1.5">
        <div className="text-[10.5px] font-bold text-emerald-300">
          v_cm(t) (Amber) &amp; rω(t) (Sky) Converge at t_roll = {sl.tRollS.toFixed(2)} s
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
          <line x1={padL} y1={sy(0)} x2={padL + plotW} y2={sy(0)} stroke="#475569" strokeWidth="1" strokeDasharray="3 3" />
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
          {/* Vertical transition marker at t_roll */}
          <line x1={sx(sl.tRollS)} y1={padT} x2={sx(sl.tRollS)} y2={padT + plotH} stroke="#34d399" strokeWidth="1.3" strokeDasharray="3 2" />
          {/* v_cm(t) */}
          <polyline
            fill="none"
            stroke="#fbbf24"
            strokeWidth="2.3"
            points={`${sx(0).toFixed(1)},${sy(sl.v0Ms).toFixed(1)} ${sx(sl.tRollS).toFixed(1)},${sy(sl.vFinalMs).toFixed(1)} ${sx(tTot).toFixed(1)},${sy(sl.vFinalMs).toFixed(1)}`}
          />
          {/* rω(t) */}
          <polyline
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2.1"
            strokeDasharray="4 2"
            points={`${sx(0).toFixed(1)},${sy(sl.rOmega0Ms).toFixed(1)} ${sx(sl.tRollS).toFixed(1)},${sy(sl.vFinalMs).toFixed(1)} ${sx(tTot).toFixed(1)},${sy(sl.vFinalMs).toFixed(1)}`}
          />
          <circle cx={sx(sl.tRollS)} cy={sy(sl.vFinalMs)} r="4.5" fill="#34d399" stroke="#fff" strokeWidth="1.4" />
          <text x={padL + 4} y={12} fill="#fbbf24" fontSize="7.8">━ v_cm(t)</text>
          <text x={padL + 66} y={12} fill="#38bdf8" fontSize="7.8">┄ rω(t)</text>
          <text x={padL + 120} y={12} fill="#34d399" fontSize="7.8">│ Pure Roll (v_f={sl.vFinalMs.toFixed(1)})</text>
          <text x={padL + plotW / 2} y={H - 7} textAnchor="middle" fill="#a7f3d0" fontSize="8.8">
            Time t (s) · Slip Ends at t_roll
          </text>
        </svg>
      </div>
    );
  }

  // unknown_shape_lab: Linearized v_f² vs h scatter & line fit
  const ul = result.unknownLab;
  const hMax = 3.2;
  const vSqMax = 55;
  const sx = (h: number) => padL + (h / hMax) * plotW;
  const sy = (v2: number) => padT + plotH - Math.min(1, v2 / vSqMax) * plotH;

  return (
    <div className="space-y-1.5">
      <div className="text-[10.5px] font-bold text-emerald-300">
        Linearized Lab Plot: v_f² vs. h (Slope = {ul.slopeVSqVsH.toFixed(2)} m/s²)
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
        <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
        <line x1={sx(0)} y1={sy(0)} x2={sx(3.0)} y2={sy(ul.slopeVSqVsH * 3.0)} stroke="#34d399" strokeWidth="2.1" />
        {ul.trials.map((tr) => (
          <circle key={tr.heightM} cx={sx(tr.heightM)} cy={sy(tr.vSquaredM2S2)} r="3.4" fill="#fbbf24" stroke="#0f172a" strokeWidth="1" />
        ))}
        <circle cx={sx(params.mysteryHeightM)} cy={sy(ul.currentVSquaredM2S2)} r="5" fill="#38bdf8" stroke="#fff" strokeWidth="1.4" />
        <text x={padL - 4} y={padT + 4} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">55</text>
        <text x={padL + plotW / 2} y={H - 7} textAnchor="middle" fill="#a7f3d0" fontSize="8.8">
          Release Height h (m) · y = v_f² (m²/s²)
        </text>
      </svg>
    </div>
  );
}

export function Rolling65AnalysisPanel({
  params,
  result,
  onApplyPreset,
}: Rolling65AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<Rolling65SkillTab>('1B');
  const [answers2A, setAnswers2A] = useState<Record<string, number>>({});
  const [answers2D, setAnswers2D] = useState<Record<string, number>>({});
  const [answers3A, setAnswers3A] = useState<Record<string, number>>({});
  const [claimAnswers, setClaimAnswers] = useState<Record<string, boolean>>({});

  const deriv2A = useMemo(() => buildSkill2ADerivation(params, result), [params, result]);
  const pred2D = useMemo(() => buildSkill2DPredictions(params), [params]);

  const tabs: Array<{ id: Rolling65SkillTab; label: string; icon: React.ReactNode }> = [
    { id: '1B', label: '1.B', icon: <Activity className="w-3 h-3" /> },
    { id: '2A', label: '2.A', icon: <Sigma className="w-3 h-3" /> },
    { id: '2D', label: '2.D', icon: <TrendingUp className="w-3 h-3" /> },
    { id: '3A', label: '3.A', icon: <FlaskConical className="w-3 h-3" /> },
    { id: '3B', label: '3.B', icon: <Scale className="w-3 h-3" /> },
  ];

  return (
    <aside
      aria-label="Topic 6.5 AP Skills Analysis Panel"
      className="fixed right-4 top-[68px] bottom-14 w-[352px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
    >
      <div className="px-3.5 pt-3 pb-2.5 border-b border-emerald-500/20 bg-[var(--surface-elevated)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
            AP Physics C · Topic 6.5 Skills
          </span>
          <span className="text-[10px] font-semibold text-emerald-200/70">LO 6.5.A–C</span>
        </div>

        <div className="grid grid-cols-5 gap-1">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center justify-center gap-0.5 py-1.5 rounded-lg text-[10.5px] font-bold transition-colors border ${
                  active
                    ? 'bg-emerald-500/25 text-emerald-100 border-emerald-400/70'
                    : 'bg-[var(--surface-canvas)] text-emerald-200/65 border-emerald-500/20 hover:text-emerald-50 hover:border-emerald-400/45'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 custom-scrollbar">
        {/* SKILL 1.B: Quantitative Graphs & Plotted Data */}
        {activeTab === '1B' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-emerald-200">1.B · Quantitative Graphs &amp; Data</h3>
              <span className="text-[10px] text-amber-300 font-semibold">SI Units</span>
            </div>

            <QuantitativeGraphs1B params={params} result={result} />

            {params.mode === 'pure_rolling_kinematics' && (
              <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-1 font-mono text-[10.5px]">
                <div className="flex justify-between"><span className="text-slate-400 font-sans">K_trans (½mv²):</span><span className="text-sky-300 font-bold">{result.pure.kTransJ.toFixed(1)} J ({result.pure.transFractionPct.toFixed(0)}%)</span></div>
                <div className="flex justify-between"><span className="text-slate-400 font-sans">K_rot (½Iω²):</span><span className="text-amber-300 font-bold">{result.pure.kRotJ.toFixed(1)} J ({result.pure.rotFractionPct.toFixed(0)}%)</span></div>
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Static Friction Loss:</span><span className="text-emerald-300 font-bold">0.00 J (v_contact = 0)</span></div>
              </div>
            )}

            {params.mode === 'incline_race_energy' && (
              <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-1 font-mono text-[10.5px]">
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Lane A ({result.race.racerA.shape.shortLabel}):</span><span className="text-emerald-300 font-bold">t={result.race.racerA.timeToBottomS.toFixed(2)}s · ΔE=−{result.race.racerA.energyDissipatedJ.toFixed(1)}J</span></div>
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Lane B ({result.race.racerB.shape.shortLabel}):</span><span className="text-amber-300 font-bold">t={result.race.racerB.timeToBottomS.toFixed(2)}s · ΔE=−{result.race.racerB.energyDissipatedJ.toFixed(1)}J</span></div>
              </div>
            )}

            {params.mode === 'bowling_ball_slip' && (
              <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-1 font-mono text-[10.5px]">
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Slip Time / Distance:</span><span className="text-amber-300 font-bold">{result.slip.tRollS.toFixed(2)} s · {result.slip.xSlipM.toFixed(2)} m</span></div>
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Pure Roll Speed v_f:</span><span className="text-emerald-300 font-bold">{result.slip.vFinalMs.toFixed(2)} m/s</span></div>
                <div className="flex justify-between"><span className="text-slate-400 font-sans">Kinetic Friction Heat:</span><span className="text-rose-300 font-bold">−{result.slip.energyDissipatedJ.toFixed(1)} J ({result.slip.percentEnergyLost.toFixed(1)}%)</span></div>
              </div>
            )}

            {params.mode === 'unknown_shape_lab' && (
              <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] overflow-hidden">
                <table className="w-full text-[10.5px] font-mono">
                  <thead>
                    <tr className="bg-emerald-950/50 border-b border-emerald-500/20 text-emerald-300 font-sans">
                      <th className="py-1 px-2 text-left">h (m)</th>
                      <th className="py-1 px-2 text-right">v_f (m/s)</th>
                      <th className="py-1 px-2 text-right">v_f² (m²/s²)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {result.unknownLab.trials.map((tr) => (
                      <tr key={tr.heightM}>
                        <td className="py-1 px-2 text-slate-300">{tr.heightM.toFixed(1)}</td>
                        <td className="py-1 px-2 text-right text-sky-300">{tr.vFinalMs.toFixed(2)}</td>
                        <td className="py-1 px-2 text-right text-amber-300">{tr.vSquaredM2S2.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* SKILL 2.A: Symbolic Derivation */}
        {activeTab === '2A' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-emerald-200">2.A · Symbolic Derivation</h3>
              <span className="text-[10px] text-amber-300 font-semibold">Algebraic</span>
            </div>

            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-2">
              <div className="text-[11px] font-bold text-amber-300">{deriv2A.title}</div>
              <div className="text-[10.5px] font-mono text-emerald-200 bg-emerald-950/50 border border-emerald-500/25 rounded px-2 py-1">
                {deriv2A.finalExpression}
              </div>
              {deriv2A.steps.map((st) => (
                <div key={st.stepNumber} className="rounded-md bg-[var(--surface-elevated)] border border-emerald-500/15 px-2.5 py-1.5 text-[10.5px]">
                  <div className="font-bold text-emerald-300">{st.stepNumber}. {st.title}</div>
                  <div className="font-mono text-amber-200 mt-0.5">{st.symbolic}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{st.meaning}</div>
                </div>
              ))}
              <div className="text-[10px] font-mono text-sky-300 bg-sky-950/35 border border-sky-500/25 rounded px-2 py-1">
                Live Check: {deriv2A.liveCheck}
              </div>
            </div>

            {SKILL_2A_QUESTIONS.map((q, idx) => {
              const chosen = answers2A[q.id];
              const answered = chosen !== undefined;
              const correct = answered && chosen === q.correctIndex;
              return (
                <div key={q.id} className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-emerald-400">Derivation {idx + 1}</span>
                    <button type="button" onClick={() => onApplyPreset(q.preset)} className="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-[10px] font-bold text-emerald-200">
                      Load in 3D
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-200 leading-snug">{q.prompt}</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {q.choices.map((c, ci) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAnswers2A((prev) => ({ ...prev, [q.id]: ci }))}
                        className={`px-2 py-1 rounded text-[10px] font-mono border text-left transition-colors ${
                          chosen === ci
                            ? ci === q.correctIndex
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                              : 'bg-rose-500/25 border-rose-400 text-rose-200'
                            : 'bg-[var(--surface-elevated)] border-emerald-500/20 text-slate-300'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  {answered && (
                    <div className={`rounded-md p-2 text-[10.5px] border ${correct ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200' : 'bg-rose-950/50 border-rose-500/40 text-rose-200'}`}>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* SKILL 2.D: Functional Dependence Predictions */}
        {activeTab === '2D' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-emerald-200">2.D · Scaling &amp; Factor Predictions</h3>
              <span className="text-[10px] text-amber-300 font-semibold">Dependence</span>
            </div>

            <div className="space-y-1.5">
              {pred2D.map((row) => (
                <div key={row.perturbation + row.targetQuantity} className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 text-[10.5px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-emerald-200">{row.perturbation}</span>
                    <span className="font-mono font-bold text-amber-300">{row.factor}</span>
                  </div>
                  <div className="text-sky-300 font-semibold mt-0.5">{row.targetQuantity}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{row.reason}</div>
                </div>
              ))}
            </div>

            {SKILL_2D_QUESTIONS.map((q, idx) => {
              const chosen = answers2D[q.id];
              const answered = chosen !== undefined;
              const correct = answered && chosen === q.correctIndex;
              return (
                <div key={q.id} className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-emerald-400">Prediction {idx + 1}</span>
                    <button type="button" onClick={() => onApplyPreset(q.preset)} className="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-[10px] font-bold text-emerald-200">
                      Test in 3D
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-200 leading-snug">{q.prompt}</p>
                  <div className="space-y-1">
                    {q.choices.map((c, ci) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAnswers2D((prev) => ({ ...prev, [q.id]: ci }))}
                        className={`w-full px-2 py-1.5 rounded text-[10.5px] border text-left ${
                          chosen === ci
                            ? ci === q.correctIndex
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                              : 'bg-rose-500/25 border-rose-400 text-rose-200'
                            : 'bg-[var(--surface-elevated)] border-emerald-500/20 text-slate-300'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  {answered && (
                    <div className={`rounded-md p-2 text-[10.5px] border ${correct ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200' : 'bg-rose-950/50 border-rose-500/40 text-rose-200'}`}>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* SKILL 3.A: Experimental Procedure */}
        {activeTab === '3A' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-emerald-200">3.A · Experimental Design Lab</h3>
              <button
                type="button"
                onClick={() => onApplyPreset({ mode: 'unknown_shape_lab' })}
                className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-bold text-emerald-200"
              >
                Open Mystery Lab
              </button>
            </div>

            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-2 text-[10.5px]">
              <div className="text-[10.5px] font-bold text-amber-300">
                Question: How do you measure an opaque rolling body&apos;s inertia factor c = I/(mr²)?
              </div>
              {SKILL_3A_PROCEDURE_STEPS.map((st) => (
                <div key={st.step} className="rounded bg-[var(--surface-elevated)] border border-emerald-500/15 p-2">
                  <div className="font-bold text-emerald-300">{st.step}</div>
                  <p className="text-slate-300 mt-0.5 leading-snug">{st.detail}</p>
                </div>
              ))}
            </div>

            {SKILL_3A_QUESTIONS.map((q, idx) => {
              const chosen = answers3A[q.id];
              const answered = chosen !== undefined;
              const correct = answered && chosen === q.correctIndex;
              return (
                <div key={q.id} className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-emerald-400">Procedure Check {idx + 1}</span>
                    <button type="button" onClick={() => onApplyPreset(q.preset)} className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-bold text-emerald-200">
                      Load in 3D
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-200 leading-snug">{q.prompt}</p>
                  <div className="space-y-1">
                    {q.choices.map((c, ci) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAnswers3A((prev) => ({ ...prev, [q.id]: ci }))}
                        className={`w-full px-2 py-1.5 rounded text-[10.5px] border text-left ${
                          chosen === ci
                            ? ci === q.correctIndex
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                              : 'bg-rose-500/25 border-rose-400 text-rose-200'
                            : 'bg-[var(--surface-elevated)] border-emerald-500/20 text-slate-300'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  {answered && (
                    <div className={`rounded-md p-2 text-[10.5px] border ${correct ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200' : 'bg-rose-950/50 border-rose-500/40 text-rose-200'}`}>
                      {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* SKILL 3.B: Apply Law / Model to Evaluate Claims */}
        {activeTab === '3B' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-emerald-200">3.B · Evaluate Rolling Claims</h3>
              <span className="text-[10px] text-amber-300 font-semibold">True / False</span>
            </div>

            {SKILL_3B_CLAIMS.map((cl) => {
              const userChoice = claimAnswers[cl.id];
              const answered = userChoice !== undefined;
              const isCorrect = answered && userChoice === cl.isTrue;
              return (
                <div key={cl.id} className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-emerald-400">{cl.cedRef}</span>
                    <button type="button" onClick={() => onApplyPreset(cl.preset)} className="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-[10px] font-bold text-emerald-200">
                      Test in 3D Lab
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-200 leading-snug italic">&ldquo;{cl.statement}&rdquo;</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setClaimAnswers((prev) => ({ ...prev, [cl.id]: true }))}
                      className={`py-1.5 rounded-md text-[11px] font-bold border ${
                        userChoice === true
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-[var(--surface-elevated)] border-emerald-500/20 text-slate-300'
                      }`}
                    >
                      True
                    </button>
                    <button
                      type="button"
                      onClick={() => setClaimAnswers((prev) => ({ ...prev, [cl.id]: false }))}
                      className={`py-1.5 rounded-md text-[11px] font-bold border ${
                        userChoice === false
                          ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                          : 'bg-[var(--surface-elevated)] border-emerald-500/20 text-slate-300'
                      }`}
                    >
                      False
                    </button>
                  </div>
                  {answered && (
                    <div className={`rounded-md p-2 text-[10.5px] leading-snug border ${isCorrect ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200' : 'bg-rose-950/50 border-rose-500/40 text-rose-200'}`}>
                      <div className="flex items-center gap-1 font-bold mb-0.5">
                        {isCorrect ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                        <span>{isCorrect ? 'Correct Evaluation!' : 'Review Rolling Physics:'}</span>
                      </div>
                      {cl.explanation}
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
