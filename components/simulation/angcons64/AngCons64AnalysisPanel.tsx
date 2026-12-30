'use client';

import React, { useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  FlaskConical,
  LineChart,
  Scale,
  XCircle,
} from 'lucide-react';
import {
  SKILL_2B_QUESTIONS,
  SKILL_3B_CLAIMS,
  SKILL_3C_CHALLENGES,
  buildSkill2BPathway,
  buildSkill3CEvidence,
  formatSigned,
  type AngCons64Params,
  type AngCons64Result,
  type AngCons64SkillTab,
} from '@/lib/physics/ang-cons-6-4';

export interface AngCons64AnalysisPanelProps {
  params: AngCons64Params;
  result: AngCons64Result;
  onApplyPreset: (preset: Partial<AngCons64Params>) => void;
}

/**
 * Skill 1.C — Mode-aware qualitative time-evolution graphs highlighting flat L(t)
 * vs. changing ω(t), K(t), and mirror-symmetric Newton-3rd-law impulse curves.
 */
function QualitativeGraphs1C({
  params,
  result,
}: {
  params: AngCons64Params;
  result: AngCons64Result;
}) {
  const W = 312;
  const H = 136;
  const padL = 38;
  const padR = 12;
  const padT = 18;
  const padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  if (params.mode === 'nonrigid_skater') {
    const s = result.skater;
    const ptsL: Array<{ x: number; y: number }> = [];
    const ptsW: Array<{ x: number; y: number }> = [];
    const ptsK: Array<{ x: number; y: number }> = [];
    const maxL = Math.max(10, Math.abs(s.lInitKgM2S), Math.abs(s.lFinalKgM2S)) * 1.25;
    const maxW = Math.max(4, Math.abs(s.omegaInitRadS), Math.abs(s.omegaFinalRadS)) * 1.2;
    const maxK = Math.max(15, s.kInitJ, s.kFinalJ) * 1.15;

    for (let k = 0; k <= 36; k++) {
      const tNorm = k / 36;
      const u = tNorm < 0.2 ? 0 : tNorm > 0.75 ? 1 : (tNorm - 0.2) / 0.55;
      const su = u * u * (3 - 2 * u);
      const r = params.skaterRadiusInitM + (params.skaterRadiusFinalM - params.skaterRadiusInitM) * su;
      const I = params.skaterCoreInertiaKgM2 + 2 * params.skaterMassEachKg * r * r;
      const L = s.lInitKgM2S + s.externalImpulseNms * su;
      const w = L / I;
      const K = 0.5 * I * w * w;
      ptsL.push({ x: tNorm, y: Math.abs(L) / maxL });
      ptsW.push({ x: tNorm, y: Math.abs(w) / maxW });
      ptsK.push({ x: tNorm, y: K / maxK });
    }

    const toPath = (arr: Array<{ x: number; y: number }>) =>
      arr
        .map(
          (p, i) =>
            `${i === 0 ? 'M' : 'L'} ${(padL + p.x * plotW).toFixed(1)} ${(padT + plotH - Math.min(1, p.y) * plotH).toFixed(1)}`,
        )
        .join(' ');

    return (
      <div className="space-y-2">
        <div className="text-[10.5px] font-bold text-emerald-300">
          Qualitative Evolution During Shape Change (t)
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
          <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#334155" strokeWidth="1.2" />
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#334155" strokeWidth="1.2" />
          <path d={toPath(ptsK)} fill="none" stroke="#f59e0b" strokeWidth="1.8" strokeDasharray="4 2" />
          <path d={toPath(ptsW)} fill="none" stroke="#38bdf8" strokeWidth="2" />
          <path d={toPath(ptsL)} fill="none" stroke="#34d399" strokeWidth="2.4" />
          <text x={padL + 4} y={12} fill="#34d399" fontSize="8">━ L(t) {s.isIsolated ? '(FLAT!)' : '(Sloped)'}</text>
          <text x={padL + 94} y={12} fill="#38bdf8" fontSize="8">━ ω(t)</text>
          <text x={padL + 144} y={12} fill="#f59e0b" fontSize="8">┄ K_rot(t)</text>
          <text x={padL + plotW / 2} y={H - 6} textAnchor="middle" fill="#a7f3d0" fontSize="8.5">
            Morph Time t (masses slide from r₀ to r_f)
          </text>
        </svg>
      </div>
    );
  }

  if (params.mode === 'clutch_disks') {
    const c = result.clutch;
    const minY = Math.min(-2, c.l1InitKgM2S, c.l2InitKgM2S, c.lSysInitKgM2S) * 1.15;
    const maxY = Math.max(2, c.l1InitKgM2S, c.l2InitKgM2S, c.lSysInitKgM2S) * 1.15;
    const sx = (u: number) => padL + u * plotW;
    const sy = (v: number) => padT + plotH - ((v - minY) / Math.max(1e-3, maxY - minY)) * plotH;

    const poly = (v0: number, vf: number) =>
      `M ${sx(0).toFixed(1)} ${sy(v0).toFixed(1)} L ${sx(0.25).toFixed(1)} ${sy(v0).toFixed(1)} L ${sx(0.65).toFixed(1)} ${sy(vf).toFixed(1)} L ${sx(1).toFixed(1)} ${sy(vf).toFixed(1)}`;

    return (
      <div className="space-y-2">
        <div className="text-[10.5px] font-bold text-emerald-300">
          Mirror-Symmetric L₁(t), L₂(t) &amp; Constant L_sys(t)
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
          <line x1={padL} y1={sy(0)} x2={padL + plotW} y2={sy(0)} stroke="#475569" strokeWidth="1" strokeDasharray="3 3" />
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#334155" strokeWidth="1.2" />
          <path d={poly(c.l1InitKgM2S, c.l1FinalKgM2S)} fill="none" stroke="#38bdf8" strokeWidth="2" />
          <path d={poly(c.l2InitKgM2S, c.l2FinalKgM2S)} fill="none" stroke="#f59e0b" strokeWidth="2" />
          <path d={poly(c.lSysInitKgM2S, c.lSysFinalKgM2S)} fill="none" stroke="#34d399" strokeWidth="2.6" />
          <text x={padL + 4} y={12} fill="#34d399" fontSize="8">━ L_sys (FLAT)</text>
          <text x={padL + 84} y={12} fill="#38bdf8" fontSize="8">━ L₁(t)</text>
          <text x={padL + 132} y={12} fill="#f59e0b" fontSize="8">━ L₂(t)</text>
          <text x={padL + plotW / 2} y={H - 6} textAnchor="middle" fill="#a7f3d0" fontSize="8.5">
            Drop &amp; Slip Window (ΔL₁ = −ΔL₂)
          </text>
        </svg>
      </div>
    );
  }

  if (params.mode === 'dart_rod_collision') {
    const dr = result.dartRod;
    // Plot J_pin vs impact fraction d/L from 0.2 to 1.0 showing zero crossing at d/L = 2/3!
    const pts: Array<{ x: number; y: number }> = [];
    let maxAbs = 1;
    const m = params.dartMassKg;
    const v0 = params.dartSpeedMs;
    const M = params.rodMassKg;
    const L = params.rodLengthM;
    const e = params.collisionElasticity;
    const iRod = (1 / 3) * M * L * L;
    for (let k = 0; k <= 32; k++) {
      const f = 0.2 + (k / 32) * 0.8;
      const d = f * L;
      const wF = ((1 + e) * m * v0 * d) / (iRod + m * d * d);
      const vp = wF * d - e * v0;
      const jPin = params.rodSupport === 'pinned_end' ? m * vp + M * (wF * L * 0.5) - m * v0 : 0;
      pts.push({ x: f, y: jPin });
      maxAbs = Math.max(maxAbs, Math.abs(jPin));
    }
    maxAbs *= 1.15;
    const sx = (f: number) => padL + ((f - 0.2) / 0.8) * plotW;
    const sy = (y: number) => padT + plotH / 2 - (y / maxAbs) * (plotH * 0.45);
    const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ');

    return (
      <div className="space-y-2">
        <div className="text-[10.5px] font-bold text-emerald-300">
          Pivot Linear Impulse J_pin vs. Impact Fraction d/L
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
          <line x1={padL} y1={sy(0)} x2={padL + plotW} y2={sy(0)} stroke="#475569" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1={sx(2 / 3)} y1={padT} x2={sx(2 / 3)} y2={padT + plotH} stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 2" />
          <path d={pathD} fill="none" stroke="#fb7185" strokeWidth="2.2" />
          <circle cx={sx(params.impactFraction)} cy={sy(dr.pivotLinearImpulseNs)} r="4.6" fill="#34d399" stroke="#fff" strokeWidth="1.4" />
          <text x={sx(2 / 3) + 4} y={padT + 10} fill="#7dd3fc" fontSize="7.8">d = ⅔L (J_pin = 0)</text>
          <text x={padL + plotW / 2} y={H - 6} textAnchor="middle" fill="#a7f3d0" fontSize="8.5">
            Impact Location d/L · L About O Always Conserved
          </text>
        </svg>
      </div>
    );
  }

  // system_boundary_torque
  const tt = result.turntable;
  const minY = Math.min(-15, tt.lDiskFinalKgM2S, tt.lWalkerFinalKgM2S, tt.lSysInitKgM2S, tt.lSysFinalKgM2S) * 1.15;
  const maxY = Math.max(15, tt.lDiskFinalKgM2S, tt.lWalkerFinalKgM2S, tt.lSysInitKgM2S, tt.lSysFinalKgM2S) * 1.15;
  const sx = (u: number) => padL + u * plotW;
  const sy = (v: number) => padT + plotH - ((v - minY) / Math.max(1e-3, maxY - minY)) * plotH;
  const ramp = (v0: number, vf: number) =>
    `M ${sx(0).toFixed(1)} ${sy(v0).toFixed(1)} L ${sx(0.25).toFixed(1)} ${sy(v0).toFixed(1)} L ${sx(0.75).toFixed(1)} ${sy(vf).toFixed(1)} L ${sx(1).toFixed(1)} ${sy(vf).toFixed(1)}`;

  return (
    <div className="space-y-2">
      <div className="text-[10.5px] font-bold text-emerald-300">
        L_disk(t), L_walker(t) &amp; Selected System L(t)
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
        <line x1={padL} y1={sy(0)} x2={padL + plotW} y2={sy(0)} stroke="#475569" strokeWidth="1" strokeDasharray="3 3" />
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#334155" strokeWidth="1.2" />
        <path d={ramp(tt.lDiskInitKgM2S, tt.lDiskFinalKgM2S)} fill="none" stroke="#38bdf8" strokeWidth="1.8" />
        <path d={ramp(tt.lWalkerInitKgM2S, tt.lWalkerFinalKgM2S)} fill="none" stroke="#f59e0b" strokeWidth="1.8" />
        <path d={ramp(tt.selectedLInitKgM2S, tt.selectedLFinalKgM2S)} fill="none" stroke={tt.selectedIsConserved ? '#34d399' : '#fb7185'} strokeWidth="2.8" />
        <text x={padL + 4} y={12} fill={tt.selectedIsConserved ? '#34d399' : '#fb7185'} fontSize="8">━ Selected L(t)</text>
        <text x={padL + 88} y={12} fill="#38bdf8" fontSize="8">━ Disk</text>
        <text x={padL + 132} y={12} fill="#f59e0b" fontSize="8">━ Walker</text>
        <text x={padL + plotW / 2} y={H - 6} textAnchor="middle" fill="#a7f3d0" fontSize="8.5">
          Time t (LO 6.4.B: Boundary Determines ΔL)
        </text>
      </svg>
    </div>
  );
}

export function AngCons64AnalysisPanel({
  params,
  result,
  onApplyPreset,
}: AngCons64AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<AngCons64SkillTab>('1C');
  const [answers2B, setAnswers2B] = useState<Record<string, number>>({});
  const [claimAnswers, setClaimAnswers] = useState<Record<string, boolean>>({});
  const [answers3C, setAnswers3C] = useState<Record<string, number>>({});

  const pathway2B = useMemo(() => buildSkill2BPathway(params, result), [params, result]);
  const evidenceRows = useMemo(() => buildSkill3CEvidence(params, result), [params, result]);

  const tabs: Array<{ id: AngCons64SkillTab; label: string; icon: React.ReactNode }> = [
    { id: '1C', label: '1.C', icon: <LineChart className="w-3 h-3" /> },
    { id: '2B', label: '2.B', icon: <Calculator className="w-3 h-3" /> },
    { id: '3B', label: '3.B', icon: <Scale className="w-3 h-3" /> },
    { id: '3C', label: '3.C', icon: <FlaskConical className="w-3 h-3" /> },
  ];

  return (
    <aside
      aria-label="Topic 6.4 AP Skills Analysis Panel"
      className="fixed right-4 top-[68px] bottom-14 w-[352px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
    >
      <div className="px-3.5 pt-3 pb-2.5 border-b border-emerald-500/20 bg-[var(--surface-elevated)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
            AP Physics C · Topic 6.4 Skills
          </span>
          <span className="text-[10px] font-semibold text-emerald-200/70">LO 6.4.A &amp; B</span>
        </div>

        <div className="grid grid-cols-4 gap-1">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-bold transition-colors border ${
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
        {/* SKILL 1.C: Qualitative Sketches of Graphs */}
        {activeTab === '1C' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-emerald-200">1.C · Qualitative System Graphs</h3>
              <span className="text-[10px] text-amber-300 font-semibold">EK 6.4.A–B</span>
            </div>

            <QualitativeGraphs1C params={params} result={result} />

            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-1.5 text-[10.5px]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Live Conservation Audit
              </div>
              {evidenceRows.map((row) => (
                <div key={row.label} className="flex justify-between gap-2">
                  <span className="text-slate-400">{row.label}:</span>
                  <span
                    className={`font-mono font-bold text-right ${
                      row.tone === 'emerald'
                        ? 'text-emerald-300'
                        : row.tone === 'rose'
                          ? 'text-rose-300'
                          : row.tone === 'amber'
                            ? 'text-amber-300'
                            : 'text-sky-300'
                    }`}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SKILL 2.B: Calculate Unknown Quantity with Units */}
        {activeTab === '2B' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-emerald-200">2.B · Computational Pathway</h3>
              <span className="text-[10px] text-amber-300 font-semibold">With SI Units</span>
            </div>

            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-2">
              <div className="text-[11px] font-bold text-amber-300">{pathway2B.title}</div>
              <div className="text-[10.5px] font-mono text-emerald-200 bg-emerald-950/50 border border-emerald-500/25 rounded px-2 py-1">
                {pathway2B.governingLaw}
              </div>
              <div className="space-y-1.5">
                {pathway2B.steps.map((st) => (
                  <div key={st.stepNumber} className="rounded-md bg-[var(--surface-elevated)] border border-emerald-500/15 px-2.5 py-1.5 text-[10.5px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-emerald-300">
                        {st.stepNumber}. {st.label}
                      </span>
                      <span className="font-mono font-bold text-amber-300 shrink-0">{st.result}</span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                      {st.formula} → {st.substitution}
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-[10px] font-mono text-sky-300 bg-sky-950/35 border border-sky-500/25 rounded px-2 py-1">
                Units: {pathway2B.unitCheck}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-300">
                2.B Practice Calculations
              </div>
              {SKILL_2B_QUESTIONS.map((q, idx) => {
                const chosen = answers2B[q.id];
                const answered = chosen !== undefined;
                const correct = answered && chosen === q.correctIndex;
                return (
                  <div key={q.id} className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-emerald-400">Problem {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => onApplyPreset(q.preset)}
                        className="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-[10px] font-bold text-emerald-200"
                      >
                        Load in 3D
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-200 leading-snug">{q.prompt}</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {q.choices.map((c, ci) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAnswers2B((prev) => ({ ...prev, [q.id]: ci }))}
                          className={`px-2 py-1 rounded text-[10px] font-mono border text-left transition-colors ${
                            chosen === ci
                              ? ci === q.correctIndex
                                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                                : 'bg-rose-500/25 border-rose-400 text-rose-200'
                              : 'bg-[var(--surface-elevated)] border-emerald-500/20 text-slate-300 hover:border-emerald-400/50'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                    {answered && (
                      <div
                        className={`rounded-md p-2 text-[10.5px] leading-snug border ${
                          correct
                            ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                            : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                        }`}
                      >
                        <div className="flex items-center gap-1 font-bold mb-0.5">
                          {correct ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                          <span>{correct ? 'Exact Match!' : 'Check Conservation:'}</span>
                        </div>
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SKILL 3.B: Apply Law to Make Claims */}
        {activeTab === '3B' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-emerald-200">3.B · Apply Law to Claims</h3>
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
                    <button
                      type="button"
                      onClick={() => onApplyPreset(cl.preset)}
                      className="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-[10px] font-bold text-emerald-200"
                    >
                      Test in 3D Lab
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-200 leading-snug italic">&ldquo;{cl.statement}&rdquo;</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setClaimAnswers((prev) => ({ ...prev, [cl.id]: true }))}
                      className={`py-1.5 rounded-md text-[11px] font-bold border transition-colors ${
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
                      className={`py-1.5 rounded-md text-[11px] font-bold border transition-colors ${
                        userChoice === false
                          ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                          : 'bg-[var(--surface-elevated)] border-emerald-500/20 text-slate-300'
                      }`}
                    >
                      False
                    </button>
                  </div>
                  {answered && (
                    <div
                      className={`rounded-md p-2 text-[10.5px] leading-snug border ${
                        isCorrect
                          ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                          : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                      }`}
                    >
                      <div className="flex items-center gap-1 font-bold mb-0.5">
                        {isCorrect ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                        <span>{isCorrect ? 'Correct Law Application!' : 'Review the Law:'}</span>
                      </div>
                      {cl.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* SKILL 3.C: Justify Claims with Evidence */}
        {activeTab === '3C' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-emerald-200">3.C · Evidence &amp; Justification</h3>
              <span className="text-[10px] text-amber-300 font-semibold">Data + Laws</span>
            </div>

            <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2.5 space-y-1.5 text-[10.5px]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Active Experiment Evidence Frame
              </div>
              {evidenceRows.map((row) => (
                <div key={row.label} className="flex justify-between gap-2">
                  <span className="text-slate-400">{row.label}:</span>
                  <span className="font-mono font-bold text-emerald-200 text-right">{row.value}</span>
                </div>
              ))}
              <div className="text-[10px] text-amber-300/90 pt-0.5">
                {params.mode === 'nonrigid_skater' &&
                  `ΔK = ${formatSigned(result.skater.deltaKJ, 1)} J while ΔL = ${formatSigned(result.skater.deltaLKgM2S, 2)} kg·m²/s.`}
                {params.mode === 'clutch_disks' &&
                  `Newton 3rd Law pair: J₂→₁ (${formatSigned(result.clutch.impulseOn1Nms, 1)}) + J₁→₂ (${formatSigned(result.clutch.impulseOn2Nms, 1)}) = 0.`}
                {params.mode === 'dart_rod_collision' &&
                  `Center of percussion d = ⅔L = ${result.dartRod.percussionDistM.toFixed(2)} m sets J_pin = 0.`}
                {params.mode === 'system_boundary_torque' &&
                  `Redefining system boundary flips ΔL without changing physical motion.`}
              </div>
            </div>

            <div className="space-y-2">
              {SKILL_3C_CHALLENGES.map((ch, idx) => {
                const chosen = answers3C[ch.id];
                const answered = chosen !== undefined;
                const correct = answered && chosen === ch.correctIndex;
                return (
                  <div key={ch.id} className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-emerald-400">Evidence Prompt {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => onApplyPreset(ch.preset)}
                        className="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-[10px] font-bold text-emerald-200"
                      >
                        Verify in 3D
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-200 leading-snug">{ch.prompt}</p>
                    <div className="space-y-1">
                      {ch.choices.map((c, ci) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAnswers3C((prev) => ({ ...prev, [ch.id]: ci }))}
                          className={`w-full px-2 py-1.5 rounded text-[10.5px] border text-left transition-colors ${
                            chosen === ci
                              ? ci === ch.correctIndex
                                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                                : 'bg-rose-500/25 border-rose-400 text-rose-200'
                              : 'bg-[var(--surface-elevated)] border-emerald-500/20 text-slate-300 hover:border-emerald-400/50'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                    {answered && (
                      <div
                        className={`rounded-md p-2 text-[10.5px] leading-snug border ${
                          correct
                            ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                            : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                        }`}
                      >
                        <div className="flex items-center gap-1 font-bold mb-0.5">
                          {correct ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                          <span>{correct ? 'Strong Evidence!' : 'Strengthen Justification:'}</span>
                        </div>
                        {ch.explanation}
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
