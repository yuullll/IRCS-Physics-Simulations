'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  ChevronRight,
  FlaskConical,
  HelpCircle,
  PlusCircle,
  Scale,
  Trash2,
} from 'lucide-react';
import {
  DERIVATIONS_132,
  EXPERIMENT_DESIGNS_132,
  SKILL_3C_QUESTIONS_132,
  SPEED_OF_LIGHT,
  type Induct132Params,
  type Induct132State,
} from '@/lib/physics/induct-13-2';
import { MathText, SvgMathText } from '@/components/simulation/unit13/MathText';

export interface Induct132AnalysisPanelProps {
  params: Induct132Params;
  result: Induct132State;
}

type SkillTab = '1B' | '2A' | '2C' | '3A' | '3C';

interface LoggedDataPoint {
  id: number;
  xLabel: string;
  xVal: number;
  yVal: number;
}

export function Induct132AnalysisPanel({ params, result }: Induct132AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<SkillTab>('1B');
  const [selectedDerivId, setSelectedDerivId] = useState<string>(DERIVATIONS_132[0].id);
  const [revealedSteps, setRevealedSteps] = useState<number>(2);
  const [selectedExpId, setSelectedExpId] = useState<string>(EXPERIMENT_DESIGNS_132[0].id);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [loggedTrials, setLoggedTrials] = useState<LoggedDataPoint[]>([]);

  const activeDerivation = useMemo(
    () => DERIVATIONS_132.find((d) => d.id === selectedDerivId) ?? DERIVATIONS_132[0],
    [selectedDerivId]
  );

  const activeExp = useMemo(
    () => EXPERIMENT_DESIGNS_132.find((e) => e.id === selectedExpId) ?? EXPERIMENT_DESIGNS_132[0],
    [selectedExpId]
  );

  const quizScore = useMemo(() => {
    let correct = 0;
    for (const q of SKILL_3C_QUESTIONS_132) {
      if (answers[q.id] === q.correctIndex) correct++;
    }
    return { correct, total: SKILL_3C_QUESTIONS_132.length };
  }, [answers]);

  // Log current live reading for Skill 1.B experimental data plotting
  const handleLogTrial = () => {
    let xLabel = 'N';
    let xVal = params.coilTurnsN;
    let yVal = Math.abs(result.changingB.emfMilliV);
    if (params.mode === 'motional_rails') {
      xLabel = params.motionalSubMode === 'sliding_bar' ? '|v| (m/s)' : 'ω (rad/s)';
      xVal = params.motionalSubMode === 'sliding_bar' ? Math.abs(params.barVelocityMs) : params.genOmegaRadS;
      yVal = Math.abs(result.motional.emfPeakMilliV);
    } else if (params.mode === 'induced_efield') {
      xLabel = '|dB/dt| (T/s)';
      xVal = Math.abs(params.dBdtTPerS);
      yVal = Math.abs(result.inducedE.eFieldVPerM);
    }
    setLoggedTrials((prev) => [
      ...prev.slice(-7),
      { id: Date.now(), xLabel, xVal: Number(xVal.toFixed(2)), yVal: Number(yVal.toFixed(3)) },
    ]);
  };

  // Quantitative dual SVG graph for Skill 1.B
  const renderQuantitativeGraphs = () => {
    const W = 312;
    const H = 104;
    const padL = 38;
    const padR = 10;
    const padT = 12;
    const padB = 18;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    if (params.mode === 'changing_b_coil' || params.mode === 'motional_rails') {
      const series =
        params.mode === 'changing_b_coil'
          ? result.changingB.timeSeries
          : result.motional.timeSeries;
      const tMax = series.length > 0 ? series[series.length - 1].tSec : 4;
      const tCur =
        params.mode === 'changing_b_coil'
          ? result.changingB.tSec
          : params.simTimeSec % Math.max(0.5, tMax);

      const maxFlux = Math.max(0.5, ...series.map((s) => Math.abs(s.fluxMilliWb)));
      const maxEmf = Math.max(1.0, ...series.map((s) => Math.abs(s.emfMilliV)));

      const xOf = (t: number) => padL + (Math.min(tMax, Math.max(0, t)) / Math.max(0.1, tMax)) * plotW;
      const midY = padT + plotH * 0.5;
      const yFlux = (v: number) => midY - (v / maxFlux) * (plotH * 0.44);
      const yEmf = (v: number) => midY - (v / maxEmf) * (plotH * 0.44);

      const fluxPath = series
        .map((s, i) => `${i === 0 ? 'M' : 'L'} ${xOf(s.tSec).toFixed(1)} ${yFlux(s.fluxMilliWb).toFixed(1)}`)
        .join(' ');
      const emfPath = series
        .map((s, i) => `${i === 0 ? 'M' : 'L'} ${xOf(s.tSec).toFixed(1)} ${yEmf(s.emfMilliV).toFixed(1)}`)
        .join(' ');

      return (
        <div className="space-y-2">
          {/* Graph 1: Magnetic Flux Φ_B(t) */}
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[104px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
            <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#475569" strokeWidth="1" />
            <line x1={padL} y1={midY} x2={W - padR} y2={midY} stroke="#475569" strokeWidth="1" />
            <path d={fluxPath} fill="none" stroke="#38bdf8" strokeWidth="2" />
            <line x1={xOf(tCur)} y1={padT} x2={xOf(tCur)} y2={H - padB} stroke="#fde047" strokeWidth="1.2" strokeDasharray="2.5 2" />
            <text x={padL - 4} y={padT + 6} textAnchor="end" fill="#7dd3fc" fontSize="7.5" fontFamily="monospace">
              +{maxFlux.toFixed(1)}
            </text>
            <text x={padL - 4} y={H - padB} textAnchor="end" fill="#7dd3fc" fontSize="7.5" fontFamily="monospace">
              −{maxFlux.toFixed(1)}
            </text>
            <SvgMathText
              x={W * 0.55}
              y={H - 4}
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="7.8"
              text={`Single-Loop Φ_B(t) [mWb] vs. t [0..${tMax.toFixed(1)} s]`}
            />
          </svg>

          {/* Graph 2: Induced EMF ℰ(t) = -N dΦ_B/dt */}
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[104px] rounded-lg bg-[var(--surface-canvas)] border border-amber-500/25">
            <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#475569" strokeWidth="1" />
            <line x1={padL} y1={midY} x2={W - padR} y2={midY} stroke="#475569" strokeWidth="1" />
            <path d={emfPath} fill="none" stroke="#fbbf24" strokeWidth="2" />
            <line x1={xOf(tCur)} y1={padT} x2={xOf(tCur)} y2={H - padB} stroke="#34d399" strokeWidth="1.2" strokeDasharray="2.5 2" />
            <text x={padL - 4} y={padT + 6} textAnchor="end" fill="#fcd34d" fontSize="7.5" fontFamily="monospace">
              +{maxEmf.toFixed(0)}
            </text>
            <text x={padL - 4} y={H - padB} textAnchor="end" fill="#fcd34d" fontSize="7.5" fontFamily="monospace">
              −{maxEmf.toFixed(0)}
            </text>
            <SvgMathText
              x={W * 0.55}
              y={H - 4}
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="7.8"
              text="Induced ℰ(t) = −N dΦ_B/dt [mV] vs. t [s]"
            />
          </svg>
        </div>
      );
    }

    if (params.mode === 'induced_efield') {
      const ie = result.inducedE;
      const maxE = Math.max(0.1, ie.ePeakAtEdgeVPerM);
      const xOf = (rCm: number) => padL + (Math.min(15, rCm) / 15) * plotW;
      const yOf = (eVal: number) => padT + plotH - (Math.min(maxE, eVal) / maxE) * plotH;
      const dPath = ie.radialProfile
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xOf(p.rCm).toFixed(1)} ${yOf(p.eMagVPerM).toFixed(1)}`)
        .join(' ');

      return (
        <svg viewBox={`0 0 ${W} 130`} className="w-full h-[130px] rounded-lg bg-[var(--surface-canvas)] border border-amber-500/25">
          <line x1={padL} y1={padT} x2={padL} y2={110} stroke="#475569" strokeWidth="1" />
          <line x1={padL} y1={110} x2={W - padR} y2={110} stroke="#475569" strokeWidth="1" />
          <line x1={xOf(params.solRegionRadiusCm)} y1={padT} x2={xOf(params.solRegionRadiusCm)} y2={110} stroke="#38bdf8" strokeWidth="1" strokeDasharray="3 2" />
          <path d={dPath} fill="none" stroke="#fbbf24" strokeWidth="2.1" />
          <circle cx={xOf(params.probeRadiusCm)} cy={yOf(Math.abs(ie.eFieldVPerM))} r="4" fill="#22d3ee" stroke="#060d1b" strokeWidth="1.4" />
          <text x={padL - 4} y={padT + 7} textAnchor="end" fill="#fcd34d" fontSize="8" fontFamily="monospace">
            {maxE.toFixed(2)}
          </text>
          <text x={xOf(params.solRegionRadiusCm)} y={padT + 9} textAnchor="middle" fill="#7dd3fc" fontSize="8" fontFamily="monospace">
            R={params.solRegionRadiusCm}cm
          </text>
          <SvgMathText
            x={W * 0.54}
            y={124}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="8"
            text="|E_ind(r)| [V/m] · Linear inside (∝ r), 1/r outside"
          />
        </svg>
      );
    }

    // Mode 4: Maxwell 4-Equation Synthesis Card
    return (
      <div className="rounded-xl bg-[var(--surface-canvas)] border border-sky-500/25 p-2.5 space-y-2 text-[11px]">
        <div className="text-sky-300 uppercase text-[10px] font-semibold tracking-wider">Maxwell’s Coupled Wave Equations</div>
        <div className="text-amber-300"><MathText text="3. Faraday: ∮ \vec{E}·d\vec{ℓ} = −dΦ_B/dt (changing \vec{B} → \vec{E})" /></div>
        <div className="text-cyan-300"><MathText text="4. Ampère–Maxwell: ∮ \vec{B}·d\vec{ℓ} = μ_0 ε_0 dΦ_E/dt (changing \vec{E} → \vec{B})" /></div>
        <div className="text-emerald-300 font-semibold pt-1 border-t border-white/10">
          <MathText text={`c = 1/√(ε_0 μ_0) = ${(SPEED_OF_LIGHT / 1e8).toFixed(4)} × 10^8 m/s`} />
        </div>
      </div>
    );
  };

  return (
    <aside className="w-[364px] shrink-0 h-full flex flex-col bg-[var(--surface-elevated)]/95 border-l border-sky-500/25 text-slate-100 overflow-hidden">
      {/* All 5 Suggested AP Skill Tabs: 1.B · 2.A · 2.C · 3.A · 3.C */}
      <div className="grid grid-cols-5 gap-1 p-1.5 border-b border-sky-500/20 bg-[var(--surface-canvas)]">
        {(
          [
            { id: '1B', label: '1.B', sub: 'Graphs', icon: Activity },
            { id: '2A', label: '2.A', sub: 'Derive', icon: BookOpen },
            { id: '2C', label: '2.C', sub: 'Compare', icon: Scale },
            { id: '3A', label: '3.A', sub: 'Lab Plan', icon: FlaskConical },
            { id: '3C', label: '3.C', sub: 'Justify', icon: HelpCircle },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center rounded-lg py-1.5 px-0.5 text-[9.5px] font-semibold transition border ${
                active
                  ? 'bg-sky-500/20 text-sky-200 border-sky-400/50 shadow-inner'
                  : 'bg-white/[0.02] text-slate-400 border-white/5 hover:text-slate-200 hover:bg-white/[0.05]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 mb-0.5" />
              <span>{tab.label}</span>
              <span className="text-[8.5px] font-normal opacity-80">{tab.sub}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Tab Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {/* ================= SKILL 1.B: QUANTITATIVE GRAPHS & DATA PLOT ================= */}
        {activeTab === '1B' && (
          <>
            <div className="rounded-xl bg-sky-950/35 border border-sky-500/25 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
                  Skill 1.B · Quantitative Graphs
                </span>
                <span className="text-[10px] font-mono text-amber-300">{result.activeEkBadge}</span>
              </div>
              {renderQuantitativeGraphs()}
            </div>

            {/* Interactive Experimental Trial Logger */}
            {params.mode !== 'em_wave_maxwell' && (
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                    Data Logger ({loggedTrials.length} trials)
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={handleLogTrial}
                      className="inline-flex items-center gap-1 rounded-md bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 px-2 py-0.5 text-[10px] font-semibold text-sky-200 transition"
                    >
                      <PlusCircle className="w-3 h-3" />
                      Log Point
                    </button>
                    {loggedTrials.length > 0 && (
                      <button
                        onClick={() => setLoggedTrials([])}
                        className="p-1 rounded-md bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 transition"
                        title="Clear logged points"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                {loggedTrials.length === 0 ? (
                  <p className="text-[10.5px] text-slate-400 leading-relaxed">
                    Adjust N, |v|, ω, or |dB/dt| and click <strong>Log Point</strong> to collect quantitative Faraday data points with units.
                  </p>
                ) : (
                  <table className="w-full text-[10.5px] font-mono">
                    <thead>
                      <tr className="text-slate-400 border-b border-white/10">
                        <th className="py-1 text-left">#</th>
                        <th className="py-1 text-right">{loggedTrials[0].xLabel}</th>
                        <th className="py-1 text-right">
                          {params.mode === 'induced_efield' ? '|E| (V/m)' : '|ℰ| (mV)'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {loggedTrials.map((tr, i) => (
                        <tr key={tr.id}>
                          <td className="py-1 text-slate-500">{i + 1}</td>
                          <td className="py-1 text-right text-cyan-300">{tr.xVal}</td>
                          <td className="py-1 text-right text-amber-300">{tr.yVal}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </>
        )}

        {/* ================= SKILL 2.A: SYMBOLIC DERIVATIONS ================= */}
        {activeTab === '2A' && (
          <div className="space-y-3">
            <div className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
              Skill 2.A · Symbolic Induction Derivations
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {DERIVATIONS_132.map((d) => (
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

        {/* ================= SKILL 2.C: MULTI-SCENARIO & LOCATION COMPARISONS ================= */}
        {activeTab === '2C' && (
          <div className="space-y-3">
            <div className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
              Skill 2.C · Compare Scenarios, Times &amp; Locations
            </div>

            {/* Induced Electric Field Location Comparison */}
            <div className="rounded-xl bg-slate-900/75 border border-sky-500/25 p-2.5 space-y-2">
              <div className="text-[10.5px] font-semibold text-amber-200">
                Maxwell #3 Radial Symmetry Check (R = {params.solRegionRadiusCm} cm)
              </div>
              <table className="w-full text-[10.5px] font-mono">
                <thead>
                  <tr className="text-slate-400 border-b border-white/10">
                    <th className="py-1 text-left">Radius</th>
                    <th className="py-1 text-right">Formula</th>
                    <th className="py-1 text-right"><MathText text="|E_ind|" /></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  <tr>
                    <td className="py-1 text-cyan-300">r = ½ R</td>
                    <td className="py-1 text-right text-slate-300"><MathText text="½ E_edge" /></td>
                    <td className="py-1 text-right text-amber-300">
                      {(result.inducedE.ePeakAtEdgeVPerM * 0.5).toFixed(3)} V/m
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 text-emerald-300">r = R (Peak)</td>
                    <td className="py-1 text-right text-slate-300">(R/2)|dB/dt|</td>
                    <td className="py-1 text-right text-emerald-300 font-bold">
                      {result.inducedE.ePeakAtEdgeVPerM.toFixed(3)} V/m
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 text-cyan-300">r = 2 R (B=0!)</td>
                    <td className="py-1 text-right text-slate-300"><MathText text="½ E_edge" /></td>
                    <td className="py-1 text-right text-amber-300">
                      {(result.inducedE.ePeakAtEdgeVPerM * 0.5).toFixed(3)} V/m
                    </td>
                  </tr>
                </tbody>
              </table>
              <p className="text-[10px] text-slate-300 leading-relaxed">
                Notice |E(½R)| ≡ |E(2R)| even though the magnetic field is zero at r = 2R!
              </p>
            </div>

            {/* Motional Rail Parameter Scaling Comparison */}
            <div className="rounded-xl bg-slate-900/75 border border-white/10 p-2.5 space-y-2">
              <div className="text-[10.5px] font-semibold text-sky-200">
                Motional Rail Scaling (Baseline vs. Modified)
              </div>
              <table className="w-full text-[10.5px] font-mono">
                <thead>
                  <tr className="text-slate-400 border-b border-white/10">
                    <th className="py-1 text-left">Modification</th>
                    <th className="py-1 text-right">|ℰ|</th>
                    <th className="py-1 text-right">I</th>
                    <th className="py-1 text-right"><MathText text="F_brake" /></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  <tr>
                    <td className="py-1 text-slate-300">2× Speed (v)</td>
                    <td className="py-1 text-right text-emerald-300">2×</td>
                    <td className="py-1 text-right text-emerald-300">2×</td>
                    <td className="py-1 text-right text-emerald-300">2×</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-300">2× Field (B)</td>
                    <td className="py-1 text-right text-emerald-300">2×</td>
                    <td className="py-1 text-right text-emerald-300">2×</td>
                    <td className="py-1 text-right text-amber-300 font-bold">4×</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-300">2× Resistor (R)</td>
                    <td className="py-1 text-right text-slate-400">1×</td>
                    <td className="py-1 text-right text-rose-300">½×</td>
                    <td className="py-1 text-right text-rose-300">½×</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= SKILL 3.A: EXPERIMENTAL PROCEDURES ================= */}
        {activeTab === '3A' && (
          <div className="space-y-3">
            <div className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
              Skill 3.A · AP Experimental Design Procedures
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {EXPERIMENT_DESIGNS_132.map((exp, idx) => (
                <button
                  key={exp.id}
                  onClick={() => setSelectedExpId(exp.id)}
                  className={`rounded-lg px-2 py-1.5 text-left text-[10.5px] border transition ${
                    exp.id === activeExp.id
                      ? 'bg-sky-500/20 border-sky-400/50 text-sky-100 font-semibold'
                      : 'bg-white/[0.02] border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Lab Plan #{idx + 1}
                  <div className="text-[9px] font-mono text-sky-400/80">
                    {idx === 0 ? '|ℰ| vs. N Turns' : '|ℰ| vs. Rod Speed v'}
                  </div>
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-slate-900/75 border border-sky-500/25 p-2.5 space-y-2.5 text-[11px]">
              <div>
                <div className="text-[9.5px] font-mono uppercase text-amber-300">Scientific Question</div>
                <p className="text-slate-100 mt-0.5 leading-relaxed"><MathText text={activeExp.question} /></p>
              </div>
              <div className="grid grid-cols-1 gap-1.5 text-[10.5px]">
                <div className="rounded-lg bg-[var(--surface-elevated)] border border-white/5 p-2">
                  <span className="text-cyan-300 font-mono">Independent: </span>
                  <span className="text-slate-200"><MathText text={activeExp.independentVar} /></span>
                </div>
                <div className="rounded-lg bg-[var(--surface-elevated)] border border-white/5 p-2">
                  <span className="text-emerald-300 font-mono">Dependent: </span>
                  <span className="text-slate-200"><MathText text={activeExp.dependentVar} /></span>
                </div>
                <div className="rounded-lg bg-[var(--surface-elevated)] border border-white/5 p-2">
                  <div className="text-slate-400 font-mono mb-0.5">Controlled Variables:</div>
                  <ul className="list-disc pl-4 text-slate-300 space-y-0.5">
                    {activeExp.controlledVars.map((cv) => (
                      <li key={cv}><MathText text={cv} /></li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-lg bg-[var(--surface-elevated)] border border-white/5 p-2">
                  <div className="text-slate-400 font-mono mb-0.5">Apparatus:</div>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {activeExp.apparatus.map((a) => (
                      <span
                        key={a}
                        className="px-1.5 py-0.5 rounded bg-sky-500/10 border border-sky-400/25 text-[9.5px] text-sky-200"
                      >
                        <MathText text={a} />
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-lg bg-sky-950/50 border border-sky-400/30 p-2">
                  <div className="text-sky-300 text-[10px]"><MathText text={activeExp.linearGraphAxes} /></div>
                  <div className="text-amber-200 text-[10.5px] mt-0.5"><MathText text={activeExp.slopeMeaning} /></div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= SKILL 3.C: JUSTIFY CLAIMS WITH EVIDENCE ================= */}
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

            {SKILL_3C_QUESTIONS_132.map((q, qIdx) => {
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
