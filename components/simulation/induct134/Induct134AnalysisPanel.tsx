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
  DERIVATIONS_134,
  SKILL_3B_QUESTIONS_134,
  type Induct134Params,
  type Induct134State,
} from '@/lib/physics/induct-13-4';
import { MathText, SvgMathText } from '@/components/simulation/unit13/MathText';

export interface Induct134AnalysisPanelProps {
  params: Induct134Params;
  result: Induct134State;
}

type SkillTab = '1C' | '2A' | '2C' | '3B';

export function Induct134AnalysisPanel({ params, result }: Induct134AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<SkillTab>('1C');
  const [selectedDerivId, setSelectedDerivId] = useState<string>(DERIVATIONS_134[0].id);
  const [revealedSteps, setRevealedSteps] = useState<number>(2);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const activeDerivation = useMemo(
    () => DERIVATIONS_134.find((d) => d.id === selectedDerivId) ?? DERIVATIONS_134[0],
    [selectedDerivId]
  );

  const quizScore = useMemo(() => {
    let correct = 0;
    for (const q of SKILL_3B_QUESTIONS_134) {
      if (answers[q.id] === q.correctIndex) correct++;
    }
    return { correct, total: SKILL_3B_QUESTIONS_134.length };
  }, [answers]);

  // Skill 1.C Qualitative & Quantitative Graph Sketches per mode
  const renderQualitativeGraphs = () => {
    const W = 304;
    const H = 132;
    const padL = 36;
    const padR = 12;
    const padT = 14;
    const padB = 22;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    if (params.mode === 'solenoid_builder') {
      const sol = result.solenoid;
      const maxU = Math.max(1, sol.parabolaCurve[sol.parabolaCurve.length - 1]?.uMJ ?? 10);
      const xOf = (iA: number) => padL + (iA / 10) * plotW;
      const yOf = (u: number) => padT + plotH - (u / maxU) * plotH;
      const dPath = sol.parabolaCurve
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xOf(p.iA).toFixed(1)} ${yOf(p.uMJ).toFixed(1)}`)
        .join(' ');

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[132px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#475569" strokeWidth="1" />
          <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#475569" strokeWidth="1" />
          {/* Flat dashed line symbolizing constant L independent of I */}
          <line x1={padL} y1={padT + plotH * 0.42} x2={W - padR} y2={padT + plotH * 0.42} stroke="#fbbf24" strokeWidth="1.2" strokeDasharray="3.5 2.5" />
          <text x={W - padR - 2} y={padT + plotH * 0.37} textAnchor="end" fill="#fcd34d" fontSize="7.8" fontFamily="monospace">
            L = const (indep. of I)
          </text>
          {/* Quadratic U_L = 1/2 L I^2 curve */}
          <path d={dPath} fill="none" stroke="#38bdf8" strokeWidth="2.1" />
          <circle cx={xOf(params.builderCurrentA)} cy={yOf(sol.energyStoredMJ)} r="4" fill="#22d3ee" stroke="#060d1b" strokeWidth="1.4" />
          <text x={padL - 4} y={padT + 6} textAnchor="end" fill="#7dd3fc" fontSize="7.8" fontFamily="monospace">
            {maxU.toFixed(0)}
          </text>
          <SvgMathText
            x={W * 0.54}
            y={H - 5}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="8"
            text="Current I (0..10 A) · U_L = ½ L I² [mJ] (Parabola)"
          />
        </svg>
      );
    }

    if (params.mode === 'back_emf_lab') {
      const be = result.backEmf;
      const tMax = params.periodSec;
      const maxI = Math.max(1, params.peakCurrentA);
      const maxE = Math.max(0.5, ...be.timeSeries.map((s) => Math.abs(s.emfV)));
      const xOf = (t: number) => padL + (t / Math.max(0.1, tMax)) * plotW;
      const midY = padT + plotH * 0.5;
      const yI = (v: number) => midY - (v / maxI) * (plotH * 0.44);
      const yE = (v: number) => midY - (v / maxE) * (plotH * 0.44);

      const iPath = be.timeSeries
        .map((s, i) => `${i === 0 ? 'M' : 'L'} ${xOf(s.tSec).toFixed(1)} ${yI(s.iA).toFixed(1)}`)
        .join(' ');
      const ePath = be.timeSeries
        .map((s, i) => `${i === 0 ? 'M' : 'L'} ${xOf(s.tSec).toFixed(1)} ${yE(s.emfV).toFixed(1)}`)
        .join(' ');

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[132px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#475569" strokeWidth="1" />
          <line x1={padL} y1={midY} x2={W - padR} y2={midY} stroke="#475569" strokeWidth="1" />
          <path d={iPath} fill="none" stroke="#34d399" strokeWidth="1.9" />
          <path d={ePath} fill="none" stroke="#fbbf24" strokeWidth="2.0" />
          <line x1={xOf(be.tSec)} y1={padT} x2={xOf(be.tSec)} y2={H - padB} stroke="#22d3ee" strokeWidth="1.2" strokeDasharray="2.5 2" />
          <text x={padL + 4} y={padT + 8} fill="#6ee7b7" fontSize="7.8" fontFamily="monospace">
            Green: I(t)
          </text>
          <SvgMathText x={W - padR - 4} y={padT + 8} textAnchor="end" fill="#fcd34d" fontSize="7.8" text="Gold: ℰ_i = −L dI/dt" />
          <SvgMathText
            x={W * 0.54}
            y={H - 5}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="8"
            text="Time t [s] · Steady I ⇒ ℰ_i = 0; Fast drop ⇒ big +kick"
          />
        </svg>
      );
    }

    if (params.mode === 'energy_resistor') {
      const rt = result.resistorTransfer;
      const tMax = rt.curve.length > 0 ? rt.curve[rt.curve.length - 1].tSec : 1;
      const maxU = Math.max(1, rt.u0MJ);
      const xOf = (t: number) => padL + (t / Math.max(1e-4, tMax)) * plotW;
      const yOf = (u: number) => padT + plotH - (u / maxU) * plotH;

      const uLPath = rt.curve
        .map((c, i) => `${i === 0 ? 'M' : 'L'} ${xOf(c.tSec).toFixed(1)} ${yOf(c.uLMJ).toFixed(1)}`)
        .join(' ');
      const uThPath = rt.curve
        .map((c, i) => `${i === 0 ? 'M' : 'L'} ${xOf(c.tSec).toFixed(1)} ${yOf(c.eThermalMJ).toFixed(1)}`)
        .join(' ');

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[132px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#475569" strokeWidth="1" />
          <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#475569" strokeWidth="1" />
          <line x1={padL} y1={padT} x2={W - padR} y2={padT} stroke="#34d399" strokeWidth="1.2" strokeDasharray="3 2" />
          <path d={uLPath} fill="none" stroke="#38bdf8" strokeWidth="2.0" />
          <path d={uThPath} fill="none" stroke="#f97316" strokeWidth="2.0" />
          <line x1={xOf(rt.tSec)} y1={padT} x2={xOf(rt.tSec)} y2={H - padB} stroke="#fde047" strokeWidth="1.1" strokeDasharray="2 2" />
          <SvgMathText
            x={W * 0.54}
            y={H - 5}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="7.8"
            text={`Blue U_L(t) + Orange E_th(t) ≡ Green U_0 (${rt.u0MJ.toFixed(0)} mJ)`}
          />
        </svg>
      );
    }

    // Mode 4: LC Complementary Energy Exchange
    const lc = result.capacitorTransfer;
    const tMax = lc.periodSec;
    const maxU = Math.max(1, lc.uTotalMJ);
    const xOf = (t: number) => padL + (t / Math.max(1e-5, tMax)) * plotW;
    const yOf = (u: number) => padT + plotH - (u / maxU) * plotH;

    const uLPath = lc.curve
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${xOf(c.tSec).toFixed(1)} ${yOf(c.uLMJ).toFixed(1)}`)
      .join(' ');
    const uCPath = lc.curve
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${xOf(c.tSec).toFixed(1)} ${yOf(c.uCMJ).toFixed(1)}`)
      .join(' ');

    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[132px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#475569" strokeWidth="1" />
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#475569" strokeWidth="1" />
        <line x1={padL} y1={padT} x2={W - padR} y2={padT} stroke="#34d399" strokeWidth="1.2" strokeDasharray="3 2" />
        <path d={uLPath} fill="none" stroke="#38bdf8" strokeWidth="2.0" />
        <path d={uCPath} fill="none" stroke="#fbbf24" strokeWidth="2.0" />
        <line x1={xOf(lc.tSec)} y1={padT} x2={xOf(lc.tSec)} y2={H - padB} stroke="#ffffff" strokeWidth="1.1" strokeDasharray="2 2" />
        <SvgMathText
          x={W * 0.54}
          y={H - 5}
          textAnchor="middle"
          fill="#94a3b8"
          fontSize="7.8"
          text="Blue U_L(cos²ωt) + Gold U_C(sin²ωt) ≡ U_tot"
        />
      </svg>
    );
  };

  return (
    <aside className="w-[356px] shrink-0 h-full flex flex-col bg-[var(--surface-elevated)]/95 border-l border-sky-500/25 text-slate-100 overflow-hidden">
      {/* 4 Suggested AP Skill Tabs: 1.C · 2.A · 2.C · 3.B */}
      <div className="grid grid-cols-4 gap-1 p-2 border-b border-sky-500/20 bg-[var(--surface-canvas)]">
        {(
          [
            { id: '1C', label: '1.C', sub: 'Sketches', icon: Activity },
            { id: '2A', label: '2.A', sub: 'Derive', icon: BookOpen },
            { id: '2C', label: '2.C', sub: 'Compare', icon: Scale },
            { id: '3B', label: '3.B', sub: 'Claims', icon: HelpCircle },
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
                  Skill 1.C · Qualitative Model Behavior
                </span>
                <span className="text-[10px] font-mono text-amber-300">{result.activeEkBadge}</span>
              </div>
              {renderQualitativeGraphs()}
            </div>

            {/* Live Mode Telemetry Audit */}
            {params.mode === 'solenoid_builder' && (
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-1.5 font-mono text-[11px]">
                <div className="text-[10px] uppercase tracking-wider text-cyan-300">
                  Solenoid Physical Properties
                </div>
                <div className="flex justify-between py-0.5 border-b border-white/5">
                  <span className="text-slate-400 font-sans"><MathText text="L_sol = μ_core N²A / ℓ" /></span>
                  <span className="text-cyan-300 font-bold">{result.solenoid.inductanceMH.toFixed(3)} mH</span>
                </div>
                <div className="flex justify-between py-0.5 border-b border-white/5">
                  <span className="text-slate-400 font-sans">Straight Wire Model</span>
                  <span className="text-slate-400">≈ 0 mH (EK 13.4.A.1.i)</span>
                </div>
                <div className="flex justify-between py-0.5 border-b border-white/5">
                  <span className="text-slate-400 font-sans"><MathText text="U_L = ½ L I²" /></span>
                  <span className="text-sky-300">{result.solenoid.energyStoredMJ.toFixed(3)} mJ</span>
                </div>
                <div className="flex justify-between py-0.5">
                  <span className="text-slate-400 font-sans"><MathText text="u_B · Vol = (B²/2μ)·Aℓ" /></span>
                  <span className="text-emerald-300">{result.solenoid.energyFromDensityMJ.toFixed(3)} mJ</span>
                </div>
              </div>
            )}

            {params.mode === 'back_emf_lab' && (
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-1.5 text-[11px]">
                <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
                  Key Qualitative Graph Features
                </div>
                <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[10.5px]">
                  <li><MathText text="Linear ramp in I(t) → constant horizontal step in ℰ_i(t)." /></li>
                  <li><MathText text="Flat steady plateau (dI/dt = 0) → ℰ_i = 0 V even at peak current!" /></li>
                  <li>Steeper ramp-down → <strong>larger positive</strong> opposing voltage kick.</li>
                </ul>
              </div>
            )}

            {(params.mode === 'energy_resistor' || params.mode === 'energy_capacitor') && (
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-1.5 font-mono text-[10.5px]">
                <div className="text-[10px] uppercase tracking-wider text-emerald-300">
                  Energy Conservation Check (13.4.A.2.ii)
                </div>
                {params.mode === 'energy_resistor' ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Current τ = L/R</span>
                      <span className="text-cyan-300">{(result.resistorTransfer.tauSec * 1000).toFixed(1)} ms</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans"><MathText text="Energy Decay τ_E = L/(2R)" /></span>
                      <span className="text-amber-300">{(result.resistorTransfer.tauSec * 500).toFixed(1)} ms</span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-white/10">
                      <span className="text-slate-300 font-sans"><MathText text="U_L + E_thermal" /></span>
                      <span className="text-emerald-300 font-bold">
                        {result.resistorTransfer.conservationCheckMJ.toFixed(2)} mJ (const)
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans"><MathText text="Natural Freq ω_0 = 1/√(LC)" /></span>
                      <span className="text-cyan-300">{result.capacitorTransfer.omega0RadS.toFixed(1)} rad/s</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-sans"><MathText text="Peak V_max = I_0√(L/C)" /></span>
                      <span className="text-amber-300">{result.capacitorTransfer.vCapMaxV.toFixed(2)} V</span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-white/10">
                      <span className="text-slate-300 font-sans"><MathText text="U_L + U_C" /></span>
                      <span className="text-emerald-300 font-bold">
                        {result.capacitorTransfer.uTotalMJ.toFixed(2)} mJ (const)
                      </span>
                    </div>
                  </>
                )}
              </div>
            )}
          </>
        )}

        {/* ================= SKILL 2.A: SYMBOLIC DERIVATIONS ================= */}
        {activeTab === '2A' && (
          <div className="space-y-3">
            <div className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
              Skill 2.A · Symbolic Inductance Derivations
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {DERIVATIONS_134.map((d) => (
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

        {/* ================= SKILL 2.C: COMPARE SCENARIOS ================= */}
        {activeTab === '2C' && (
          <div className="space-y-3">
            <div className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
              Skill 2.C · Compare Solenoid &amp; Energy Scenarios
            </div>

            <div className="rounded-xl bg-slate-900/75 border border-sky-500/25 p-2.5 space-y-2">
              <div className="text-[10.5px] font-semibold text-amber-200">
                Solenoid Geometry Modifications (vs. Baseline L₀)
              </div>
              <table className="w-full text-[10.5px] font-mono">
                <thead>
                  <tr className="text-slate-400 border-b border-white/10">
                    <th className="py-1 text-left">Change</th>
                    <th className="py-1 text-right"><MathText text="L_sol" /></th>
                    <th className="py-1 text-right"><MathText text="U_L (same I)" /></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  <tr>
                    <td className="py-1 text-slate-300">2× Turns N (same ℓ)</td>
                    <td className="py-1 text-right text-emerald-300 font-bold">4×</td>
                    <td className="py-1 text-right text-emerald-300">4×</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-300">2× Radius r (4× A)</td>
                    <td className="py-1 text-right text-emerald-300 font-bold">4×</td>
                    <td className="py-1 text-right text-emerald-300">4×</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-300">Stretch 2× Length ℓ (fixed N)</td>
                    <td className="py-1 text-right text-rose-300 font-bold">½×</td>
                    <td className="py-1 text-right text-rose-300">½×</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-300">2× N AND 2× ℓ (fixed n)</td>
                    <td className="py-1 text-right text-cyan-300 font-bold">2×</td>
                    <td className="py-1 text-right text-cyan-300">2×</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-300">2× Current I (fixed coil)</td>
                    <td className="py-1 text-right text-slate-400">1× (same!)</td>
                    <td className="py-1 text-right text-amber-300 font-bold">4×</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="rounded-xl bg-slate-900/75 border border-white/10 p-2.5 space-y-1.5 text-[10.5px]">
              <div className="font-semibold text-sky-200">Energy Transfer Comparison (13.4.A.2.i–ii)</div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-[var(--surface-elevated)] border border-orange-400/25 p-2 space-y-0.5">
                  <div className="font-mono text-[9.5px] text-orange-300">Into Resistor (RL)</div>
                  <div className="text-slate-300"><MathText text="Irreversible Joule heat E_th = ½ L I_0²; decays monotonically (τ = L/R)." /></div>
                </div>
                <div className="rounded-lg bg-[var(--surface-elevated)] border border-amber-400/25 p-2 space-y-0.5">
                  <div className="font-mono text-[9.5px] text-amber-300">Into Capacitor (LC)</div>
                  <div className="text-slate-300"><MathText text="Reversible U_L ↔ U_C oscillation; peaks at ½ C V_max² = ½ L I_0²." /></div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= SKILL 3.B: APPLY LAW TO MAKE CLAIMS ================= */}
        {activeTab === '3B' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
                Skill 3.B · Claim-Making Audit
              </span>
              <span className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-[10px] font-mono text-sky-200">
                {quizScore.correct} / {quizScore.total} Correct
              </span>
            </div>

            {SKILL_3B_QUESTIONS_134.map((q, qIdx) => {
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
                        {selected === q.correctIndex ? 'Correct' : 'Review'}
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
