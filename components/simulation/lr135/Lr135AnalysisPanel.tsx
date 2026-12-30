'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  ChevronRight,
  HelpCircle,
  Scale,
} from 'lucide-react';
import {
  DERIVATIONS_135,
  SKILL_3C_QUESTIONS_135,
  type Lr135Params,
  type Lr135State,
} from '@/lib/physics/lr-13-5';
import { MathText, SvgMathText } from '@/components/simulation/unit13/MathText';

export interface Lr135AnalysisPanelProps {
  params: Lr135Params;
  result: Lr135State;
  onApplyDualPreset: (patch: Partial<Lr135Params>) => void;
}

type SkillTab = '1C' | '2A' | '2C' | '3C';

export function Lr135AnalysisPanel({
  params,
  result,
  onApplyDualPreset,
}: Lr135AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<SkillTab>('1C');
  const [selectedDerivId, setSelectedDerivId] = useState<string>(DERIVATIONS_135[0].id);
  const [revealedSteps, setRevealedSteps] = useState<number>(2);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const activeDerivation = useMemo(
    () => DERIVATIONS_135.find((d) => d.id === selectedDerivId) ?? DERIVATIONS_135[0],
    [selectedDerivId]
  );

  const quizScore = useMemo(() => {
    let correct = 0;
    for (const q of SKILL_3C_QUESTIONS_135) {
      if (answers[q.id] === q.correctIndex) correct++;
    }
    return { correct, total: SKILL_3C_QUESTIONS_135.length };
  }, [answers]);

  // Skill 1.C Qualitative Exponential Graph Sketches (with initial tangent & 63%/37% markers!)
  const renderGraphsSvg = () => {
    const W = 304;
    const H = 136;
    const padL = 36;
    const padR = 12;
    const padT = 14;
    const padB = 22;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    if (params.mode === 'series_energize' || params.mode === 'series_decay') {
      const isEn = params.mode === 'series_energize';
      const curve = isEn ? result.energize.curve : result.decay.curve;
      const maxI = isEn ? result.energize.iMaxA : result.decay.i0A;
      const uCur = isEn ? result.energize.tOverTau : result.decay.tOverTau;
      const iCur = isEn ? result.energize.iNowA : result.decay.iNowA;

      const xOf = (u: number) => padL + (Math.min(5.5, u) / 5.5) * plotW;
      const yOf = (iVal: number) => padT + plotH - (iVal / Math.max(0.1, maxI)) * plotH;

      const iPath = curve
        .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${xOf(c.tOverTau).toFixed(1)} ${yOf(c.iA).toFixed(1)}`)
        .join(' ');
      const vLPath = curve
        .map((c, idx) => {
          const vNorm = Math.abs(c.vLV) / Math.max(0.1, isEn ? params.emfV : result.decay.i0A * params.resistanceOhm);
          return `${idx === 0 ? 'M' : 'L'} ${xOf(c.tOverTau).toFixed(1)} ${(padT + plotH - vNorm * plotH).toFixed(1)}`;
        })
        .join(' ');

      const xTau = xOf(1.0);
      const yAtTau = yOf(isEn ? maxI * (1 - Math.exp(-1)) : maxI * Math.exp(-1));

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[136px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          {/* Axes */}
          <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#475569" strokeWidth="1" />
          <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#475569" strokeWidth="1" />

          {/* Steady-state asymptote */}
          <line x1={padL} y1={padT} x2={W - padR} y2={padT} stroke="#34d399" strokeWidth="1" strokeDasharray="3 2.5" opacity="0.65" />

          {/* Initial tangent line intersecting steady state at EXACT t = τ (EK 13.5.A.3.ii!) */}
          {params.showInitialTangent && (
            <line
              x1={xOf(0)}
              y1={isEn ? H - padB : padT}
              x2={xTau}
              y2={isEn ? padT : H - padB}
              stroke="#fde047"
              strokeWidth="1.2"
              strokeDasharray="3 2"
            />
          )}

          {/* t = τ vertical guide */}
          <line x1={xTau} y1={padT} x2={xTau} y2={H - padB} stroke="#22d3ee" strokeWidth="1" strokeDasharray="2.5 2" opacity="0.7" />

          {/* Normalized |V_L(t)| exponential curve (amber) */}
          <path d={vLPath} fill="none" stroke="#fbbf24" strokeWidth="1.4" strokeDasharray="3.5 2" opacity="0.75" />

          {/* Current I(t) exponential curve (sky) */}
          <path d={iPath} fill="none" stroke="#38bdf8" strokeWidth="2.2" />

          {/* 63% / 37% marker at t = τ */}
          <circle cx={xTau} cy={yAtTau} r="3.2" fill="#22d3ee" />
          <text x={xTau + 4} y={yAtTau + 3} fill="#67e8f9" fontSize="7.6" fontFamily="monospace">
            {isEn ? '63%' : '37%'} @ τ
          </text>

          {/* Live time cursor dot */}
          <circle cx={xOf(uCur)} cy={yOf(iCur)} r="4.2" fill="#34d399" stroke="#060d1b" strokeWidth="1.4" />

          <text x={padL - 4} y={padT + 6} textAnchor="end" fill="#7dd3fc" fontSize="7.5" fontFamily="monospace">
            {maxI.toFixed(1)}A
          </text>
          <SvgMathText
            x={W * 0.54}
            y={H - 5}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="7.8"
            text="t / τ (0..5.5) · Blue: I(t) · Gold dash: |V_L(t)|"
          />
        </svg>
      );
    }

    if (params.mode === 'compound_lr') {
      const cmp = result.compound;
      const maxAbs = Math.max(
        0.5,
        ...cmp.curve.map((c) => Math.max(Math.abs(c.i1A), Math.abs(c.i2A), Math.abs(c.iLA)))
      );
      const tMax = cmp.curve.length > 0 ? cmp.curve[cmp.curve.length - 1].tMs : 100;
      const xOf = (t: number) => padL + (t / Math.max(1, tMax)) * plotW;
      const zeroY = cmp.switchState === 'opened_decay' ? padT + plotH * 0.5 : H - padB;
      const yOf = (val: number) =>
        cmp.switchState === 'opened_decay'
          ? zeroY - (val / maxAbs) * (plotH * 0.44)
          : H - padB - (val / maxAbs) * plotH;

      const p1 = cmp.curve.map((c, i) => `${i === 0 ? 'M' : 'L'} ${xOf(c.tMs).toFixed(1)} ${yOf(c.i1A).toFixed(1)}`).join(' ');
      const p2 = cmp.curve.map((c, i) => `${i === 0 ? 'M' : 'L'} ${xOf(c.tMs).toFixed(1)} ${yOf(c.i2A).toFixed(1)}`).join(' ');
      const pL = cmp.curve.map((c, i) => `${i === 0 ? 'M' : 'L'} ${xOf(c.tMs).toFixed(1)} ${yOf(c.iLA).toFixed(1)}`).join(' ');

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[136px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#475569" strokeWidth="1" />
          <line x1={padL} y1={zeroY} x2={W - padR} y2={zeroY} stroke="#475569" strokeWidth="1" />
          <path d={p1} fill="none" stroke="#34d399" strokeWidth="1.6" />
          <path d={p2} fill="none" stroke={cmp.switchState === 'opened_decay' ? '#fb7185' : '#38bdf8'} strokeWidth="1.7" />
          <path d={pL} fill="none" stroke="#fbbf24" strokeWidth="2.1" />
          <line x1={xOf(cmp.tMs)} y1={padT} x2={xOf(cmp.tMs)} y2={H - padB} stroke="#22d3ee" strokeWidth="1.1" strokeDasharray="2 2" />
          <SvgMathText
            x={W * 0.54}
            y={H - 5}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="7.6"
            text={`Green: I_1 · Blue/Rose: I_2 · Gold: I_L (τ = ${cmp.activeTauMs.toFixed(1)} ms)`}
          />
        </svg>
      );
    }

    // Mode 4: Dual Circuit A vs B Overlaid Exponential Curves
    const du = result.dual;
    const tMax = du.curve.length > 0 ? du.curve[du.curve.length - 1].tMs : 100;
    const maxI = Math.max(0.5, du.iMaxA, du.iMaxB);
    const xOf = (t: number) => padL + (t / Math.max(1, tMax)) * plotW;
    const yOf = (val: number) => padT + plotH - (val / maxI) * plotH;

    const pA = du.curve.map((c, i) => `${i === 0 ? 'M' : 'L'} ${xOf(c.tMs).toFixed(1)} ${yOf(c.iA).toFixed(1)}`).join(' ');
    const pB = du.curve.map((c, i) => `${i === 0 ? 'M' : 'L'} ${xOf(c.tMs).toFixed(1)} ${yOf(c.iB).toFixed(1)}`).join(' ');

    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[136px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#475569" strokeWidth="1" />
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#475569" strokeWidth="1" />
        <line x1={xOf(du.tauAMs)} y1={padT} x2={xOf(du.tauAMs)} y2={H - padB} stroke="#38bdf8" strokeWidth="1" strokeDasharray="2.5 2" opacity="0.7" />
        <line x1={xOf(du.tauBMs)} y1={padT} x2={xOf(du.tauBMs)} y2={H - padB} stroke="#fbbf24" strokeWidth="1" strokeDasharray="2.5 2" opacity="0.7" />
        <path d={pA} fill="none" stroke="#38bdf8" strokeWidth="2.1" />
        <path d={pB} fill="none" stroke="#fbbf24" strokeWidth="2.1" />
        <circle cx={xOf(du.tMs)} cy={yOf(du.iNowA)} r="3.5" fill="#38bdf8" />
        <circle cx={xOf(du.tMs)} cy={yOf(du.iNowB)} r="3.5" fill="#fbbf24" />
        <SvgMathText
          x={W * 0.54}
          y={H - 5}
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="7.8"
          text={`Blue: I_A(t) (τ_A=${du.tauAMs.toFixed(0)}ms) · Gold: I_B(t) (τ_B=${du.tauBMs.toFixed(0)}ms)`}
        />
      </svg>
    );
  };

  return (
    <aside className="w-[356px] shrink-0 h-full flex flex-col bg-[var(--surface-elevated)]/95 border-l border-sky-500/25 text-slate-100 overflow-hidden">
      {/* 4 Suggested AP Skill Tabs: 1.C · 2.A · 2.C · 3.C */}
      <div className="grid grid-cols-4 gap-1 p-2 border-b border-sky-500/20 bg-[var(--surface-canvas)]">
        {(
          [
            { id: '1C', label: '1.C', sub: 'Sketches', icon: Activity },
            { id: '2A', label: '2.A', sub: 'Derive', icon: BookOpen },
            { id: '2C', label: '2.C', sub: 'Compare', icon: Scale },
            { id: '3C', label: '3.C', sub: 'Justify', icon: HelpCircle },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center rounded-lg py-1.5 px-1 text-[10px] font-semibold transition border ${
                active
                  ? 'bg-sky-500/20 text-sky-200 border-sky-400/50 shadow-inner'
                  : 'bg-white/[0.02] text-slate-400 border-white/5 hover:text-slate-200 hover:bg-white/[0.05]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 mb-0.5" />
              <span>{tab.label}</span>
              <span className="text-[9px] font-normal opacity-80">{tab.sub}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {/* ================= SKILL 1.C: QUALITATIVE GRAPH SKETCHES ================= */}
        {activeTab === '1C' && (
          <>
            <div className="rounded-xl bg-sky-950/35 border border-sky-500/25 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
                  Skill 1.C · Transient Curve Sketch
                </span>
                <span className="text-[10px] font-mono text-amber-300">{result.activeEkBadge}</span>
              </div>
              {renderGraphsSvg()}
            </div>

            {params.mode === 'compound_lr' ? (
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                  Compound Branch Table (t = 0⁺ → t ≫ τ)
                </div>
                <table className="w-full text-[10.5px] font-mono">
                  <thead>
                    <tr className="text-slate-400 border-b border-white/10">
                      <th className="py-1 text-left">Branch</th>
                      <th className="py-1 text-right">t = 0⁺</th>
                      <th className="py-1 text-right">Now</th>
                      <th className="py-1 text-right">t ≫ τ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    <tr>
                      <td className="py-1 text-emerald-300">I₁ (R₁)</td>
                      <td className="py-1 text-right">{result.compound.i1InitialA.toFixed(2)}A</td>
                      <td className="py-1 text-right font-bold">{result.compound.i1NowA.toFixed(2)}A</td>
                      <td className="py-1 text-right">{result.compound.i1FinalA.toFixed(2)}A</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-sky-300">I₂ (R₂)</td>
                      <td className="py-1 text-right">{result.compound.i2InitialA.toFixed(2)}A</td>
                      <td className="py-1 text-right font-bold">{result.compound.i2NowA.toFixed(2)}A</td>
                      <td className="py-1 text-right">{result.compound.i2FinalA.toFixed(2)}A</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-amber-300 font-sans"><MathText text="I_L (L + R_3)" /></td>
                      <td className="py-1 text-right">{result.compound.iLInitialA.toFixed(2)}A</td>
                      <td className="py-1 text-right font-bold">{result.compound.iLNowA.toFixed(2)}A</td>
                      <td className="py-1 text-right">{result.compound.iLFinalA.toFixed(2)}A</td>
                    </tr>
                  </tbody>
                </table>
                <div className="text-[10px] font-mono text-slate-300 pt-1 border-t border-white/10 flex justify-between">
                  <span className="font-sans"><MathText text={`Active R_eq: ${result.compound.activeReqOhm.toFixed(2)} Ω`} /></span>
                  <span className="text-cyan-300">τ = {result.compound.activeTauMs.toFixed(1)} ms</span>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-1.5 text-[10.5px]">
                <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                  Essential Asymptote &amp; Tangent Rules
                </div>
                <ul className="list-disc pl-4 space-y-1 text-slate-300">
                  <li><strong>t = 0⁺:</strong> <MathText text="Inductor acts like an open switch (prevents sudden jump in I_L; V_L opposes applied voltage)." /></li>
                  <li><strong><MathText text="t = τ = L/R_eq:" /></strong> Initial tangent hits steady state; current reaches ~63% (rising) or ~37% (decaying).</li>
                  <li><strong>t ≫ τ:</strong> <MathText text="Inductor acts like an ideal zero-resistance wire (V_L → 0)." /></li>
                </ul>
              </div>
            )}
          </>
        )}

        {/* ================= SKILL 2.A: SYMBOLIC DERIVATIONS ================= */}
        {activeTab === '2A' && (
          <div className="space-y-3">
            <div className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
              Skill 2.A · Symbolic LR ODE Derivations
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {DERIVATIONS_135.map((d) => (
                <button
                  key={d.id}
                  onClick={() => {
                    setSelectedDerivId(d.id);
                    setRevealedSteps(1);
                  }}
                  className={`rounded-lg px-2 py-1.5 text-left text-[10.5px] border transition ${
                    d.id === activeDerivation.id
                      ? 'bg-sky-500/20 border-sky-400/50 text-sky-100 font-semibold'
                      : 'bg-white/[0.02] border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="truncate"><MathText text={d.title} /></div>
                  <div className="text-[9px] font-mono text-sky-400/80">{d.ekRef}</div>
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-slate-900/75 border border-sky-500/25 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sky-200 text-[11px]"><MathText text={activeDerivation.title} /></span>
                <span className="text-[10px] font-mono text-amber-300">{activeDerivation.ekRef}</span>
              </div>
              <div className="rounded-lg bg-[var(--surface-canvas)] border border-white/10 px-2.5 py-1.5 font-serif text-[12px] text-cyan-200">
                Target: <MathText text={activeDerivation.targetFormula} />
              </div>

              <div className="space-y-2">
                {activeDerivation.steps.slice(0, revealedSteps).map((st) => (
                  <div
                    key={st.step}
                    className="rounded-lg bg-[var(--surface-elevated)] border border-sky-500/20 p-2 space-y-1"
                  >
                    <div className="text-[10px] font-mono text-sky-300">{st.step}</div>
                    <div className="font-serif text-[12px] text-white"><MathText text={st.formula} /></div>
                    <p className="text-[10.5px] text-slate-300 leading-relaxed"><MathText text={st.note} /></p>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1">
                {revealedSteps < activeDerivation.steps.length && (
                  <button
                    onClick={() => setRevealedSteps((s) => Math.min(activeDerivation.steps.length, s + 1))}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-sky-500/25 hover:bg-sky-500/35 border border-sky-400/40 py-1.5 text-[11px] font-semibold text-sky-100 transition"
                  >
                    Reveal Next Step
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={() =>
                    setRevealedSteps(
                      revealedSteps < activeDerivation.steps.length ? activeDerivation.steps.length : 1
                    )
                  }
                  className="rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1.5 text-[10.5px] text-slate-300 transition"
                >
                  {revealedSteps < activeDerivation.steps.length ? 'Show All' : 'Restart'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= SKILL 2.C: COMPARE SCENARIOS & RC DUALITY ================= */}
        {activeTab === '2C' && (
          <div className="space-y-3">
            <div className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
              Skill 2.C · Dual Circuit &amp; LR-vs-RC Comparison
            </div>

            {/* One-Click Dual Comparison Presets */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-mono uppercase text-slate-400">
                One-Click Dual LR Scenarios (Circuit B vs. A)
              </div>
              {(
                [
                  {
                    label: 'Double R (R_B = 2R_A) → τ_B = ½τ_A, Same Initial Slope!',
                    patch: { mode: 'dual_lr_compare' as const, dualEmfA_V: 12, dualL_A_mH: 200, dualR_A_Ohm: 4, dualEmfB_V: 12, dualL_B_mH: 200, dualR_B_Ohm: 8 },
                  },
                  {
                    label: 'Double L (L_B = 2L_A) → τ_B = 2τ_A, Same I_max, 2× U_L',
                    patch: { mode: 'dual_lr_compare' as const, dualEmfA_V: 12, dualL_A_mH: 150, dualR_A_Ohm: 4, dualEmfB_V: 12, dualL_B_mH: 300, dualR_B_Ohm: 4 },
                  },
                  {
                    label: '2× L and 2× R → Same τ, ½ I_max, ½ U_L',
                    patch: { mode: 'dual_lr_compare' as const, dualEmfA_V: 12, dualL_A_mH: 150, dualR_A_Ohm: 4, dualEmfB_V: 12, dualL_B_mH: 300, dualR_B_Ohm: 8 },
                  },
                  {
                    label: 'Double Battery (ℰ_B = 2ℰ_A) → Same τ, 2× I_max, 4× U_L',
                    patch: { mode: 'dual_lr_compare' as const, dualEmfA_V: 10, dualL_A_mH: 200, dualR_A_Ohm: 4, dualEmfB_V: 20, dualL_B_mH: 200, dualR_B_Ohm: 4 },
                  },
                ]
              ).map((pr) => (
                <button
                  key={pr.label}
                  onClick={() => onApplyDualPreset(pr.patch)}
                  className="w-full text-left rounded-lg bg-[var(--surface-elevated)] hover:bg-sky-500/15 border border-white/10 hover:border-sky-400/40 px-2.5 py-1.5 text-[10.5px] text-slate-200 transition"
                >
                  <MathText text={pr.label} />
                </button>
              ))}
            </div>

            {/* LR vs RC Duality Cheat Table */}
            <div className="rounded-xl bg-slate-900/75 border border-sky-500/25 p-2.5 space-y-1.5">
              <div className="text-[10.5px] font-semibold text-amber-200">
                AP Exam Duality: LR vs. RC Circuits
              </div>
              <table className="w-full text-[10px] font-mono">
                <thead>
                  <tr className="text-slate-400 border-b border-white/10">
                    <th className="py-1 text-left">Feature</th>
                    <th className="py-1 text-right text-sky-300">LR (13.5)</th>
                    <th className="py-1 text-right text-purple-300">RC (11.8)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  <tr>
                    <td className="py-1 text-slate-300 font-sans">Time Constant τ</td>
                    <td className="py-1 text-right text-sky-200"><MathText text="L / R_eq" /></td>
                    <td className="py-1 text-right text-purple-200"><MathText text="R_eq C_eq" /></td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-300 font-sans">At t = 0⁺ (Uncharged)</td>
                    <td className="py-1 text-right text-rose-300">Open Switch</td>
                    <td className="py-1 text-right text-emerald-300">Short Wire</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-300 font-sans">At t ≫ τ (Steady)</td>
                    <td className="py-1 text-right text-emerald-300">Short Wire</td>
                    <td className="py-1 text-right text-rose-300">Open Switch</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-300 font-sans">Continuous Var.</td>
                    <td className="py-1 text-right text-amber-200"><MathText text="Current I_L" /></td>
                    <td className="py-1 text-right text-amber-200"><MathText text="Voltage V_C" /></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= SKILL 3.C: JUSTIFY CLAIMS ================= */}
        {activeTab === '3C' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
                Skill 3.C · Claim &amp; Justification Audit
              </span>
              <span className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-[10px] font-mono text-sky-200">
                {quizScore.correct} / {quizScore.total} Correct
              </span>
            </div>

            {SKILL_3C_QUESTIONS_135.map((q, qIdx) => {
              const selected = answers[q.id];
              const hasAnswered = selected !== undefined;
              return (
                <div
                  key={q.id}
                  className="rounded-xl bg-slate-900/75 border border-white/10 p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-sky-300">Q{qIdx + 1} · {q.ekRef}</span>
                    {hasAnswered && (
                      <span
                        className={`text-[10px] font-semibold ${
                          selected === q.correctIndex ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {selected === q.correctIndex ? 'Justified' : 'Review'}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-100 leading-relaxed"><MathText text={q.prompt} /></p>
                  <div className="space-y-1">
                    {q.choices.map((ch, idx) => {
                      const isPicked = selected === idx;
                      const isRight = idx === q.correctIndex;
                      return (
                        <button
                          key={ch}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                          className={`w-full text-left rounded-lg px-2 py-1.5 text-[10.5px] leading-snug border transition ${
                            hasAnswered && isRight
                              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
                              : hasAnswered && isPicked && !isRight
                              ? 'bg-rose-500/20 border-rose-400/50 text-rose-100'
                              : 'bg-[var(--surface-elevated)] border-white/10 text-slate-300 hover:border-sky-400/40'
                          }`}
                        >
                          <MathText text={ch} />
                        </button>
                      );
                    })}
                  </div>
                  {hasAnswered && (
                    <p className="text-[10.5px] text-sky-200/90 leading-relaxed bg-sky-950/50 border border-sky-500/20 rounded-lg p-2">
                      <MathText text={q.explanation} />
                    </p>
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
