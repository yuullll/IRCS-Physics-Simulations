'use client';

import React, { useMemo, useState } from 'react';
import {
  DERIVATIONS_136,
  ExperimentTrial,
  Lc136Params,
  MYSTERY_COILS_136,
  MysteryCoilId,
  SKILL_3B_QUESTIONS_136,
  computePathway2B,
  evaluateComboCaps,
  evaluateDualLcCompare,
  evaluateLcState,
  fitLinearT2vsC,
  generateLcWaveform,
} from '@/lib/physics/lc-13-6';
import { MathText } from '@/components/simulation/unit13/MathText';

type SkillTab = '1B' | '2B' | '2C' | '3A' | '3B';

interface Lc136AnalysisPanelProps {
  params: Lc136Params;
  onUpdateParams: (patch: Partial<Lc136Params>) => void;
  trials: ExperimentTrial[];
  onAcquireTrial: () => void;
  onRunSweep: () => void;
  onClearTrials: () => void;
  revealMystery: boolean;
  onToggleRevealMystery: () => void;
}

export const Lc136AnalysisPanel: React.FC<Lc136AnalysisPanelProps> = ({
  params,
  onUpdateParams,
  trials,
  onAcquireTrial,
  onRunSweep,
  onClearTrials,
  revealMystery,
  onToggleRevealMystery,
}) => {
  const [activeTab, setActiveTab] = useState<SkillTab>('1B');
  const [graphView, setGraphView] = useState<'waveforms' | 'linearize'>('waveforms');
  const [alphaQ, setAlphaQ] = useState<number>(0.6);
  const [openDerivId, setOpenDerivId] = useState<string>('shm_ode');
  const [answers, setAnswers] = useState<Record<string, string>>({});

  // Resolve effective L & C for the current mode
  const effectiveLC = useMemo(() => {
    if (params.mode === 'combo_caps') {
      const snap = evaluateComboCaps(params);
      return {
        L: params.inductanceMH,
        C: snap.cEqUF,
        V0: params.initialVoltageV,
        I0: 0,
      };
    }
    if (params.mode === 'exp_design_lab') {
      const spec = MYSTERY_COILS_136[params.mysteryCoilId];
      return {
        L: spec.trueInductanceMH,
        C: params.expCapUF,
        V0: params.initialVoltageV,
        I0: 0,
      };
    }
    return {
      L: params.inductanceMH,
      C: params.capacitanceUF,
      V0: params.initialVoltageV,
      I0: params.mode === 'ideal_lc' ? params.initialCurrentA : 0,
    };
  }, [params]);

  const liveState = useMemo(
    () =>
      evaluateLcState(
        effectiveLC.L,
        effectiveLC.C,
        effectiveLC.V0,
        params.timeMs,
        effectiveLC.I0
      ),
    [effectiveLC, params.timeMs]
  );

  const waveform = useMemo(
    () => generateLcWaveform(effectiveLC.L, effectiveLC.C, effectiveLC.V0, effectiveLC.I0, 2, 140),
    [effectiveLC]
  );

  const dualCompare = useMemo(() => evaluateDualLcCompare(params), [params]);

  const pathwaySteps = useMemo(
    () => computePathway2B(effectiveLC.L, effectiveLC.C, effectiveLC.V0, alphaQ),
    [effectiveLC, alphaQ]
  );

  const linearFit = useMemo(
    () => fitLinearT2vsC(trials, params.mysteryCoilId),
    [trials, params.mysteryCoilId]
  );

  const quizScore = useMemo(
    () => SKILL_3B_QUESTIONS_136.filter((q) => answers[q.id] === q.correctId).length,
    [answers]
  );

  // SVG plot helpers for 1.B Quantitative Graphs
  const plotW = 316;
  const plotH = 112;
  const padL = 36;
  const padR = 10;
  const padT = 12;
  const padB = 22;
  const innerW = plotW - padL - padR;
  const innerH = plotH - padT - padB;
  const tMaxMs = Math.max(1e-6, liveState.periodMs * 2);
  const playX = padL + (Math.min(tMaxMs, params.timeMs % tMaxMs) / tMaxMs) * innerW;

  const qMax = Math.max(1e-6, liveState.qMaxMC);
  const iMax = Math.max(1e-6, liveState.iMaxA);
  const uMax = Math.max(1e-6, liveState.energyTotalMJ);

  const qPolyline = waveform
    .map((pt) => {
      const x = padL + (pt.timeMs / tMaxMs) * innerW;
      const y = padT + innerH * 0.5 - (pt.chargeMC / qMax) * (innerH * 0.44);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const iPolyline = waveform
    .map((pt) => {
      const x = padL + (pt.timeMs / tMaxMs) * innerW;
      const y = padT + innerH * 0.5 - (pt.currentA / iMax) * (innerH * 0.44);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const ucPolyline = waveform
    .map((pt) => {
      const x = padL + (pt.timeMs / tMaxMs) * innerW;
      const y = padT + innerH - (pt.energyCMJ / uMax) * (innerH * 0.88);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const ulPolyline = waveform
    .map((pt) => {
      const x = padL + (pt.timeMs / tMaxMs) * innerW;
      const y = padT + innerH - (pt.energyLMJ / uMax) * (innerH * 0.88);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  // Linearization SVG T² (ms²) vs C (µF)
  const renderLinearizationSvg = () => {
    const lW = 316;
    const lH = 148;
    const lPadL = 40;
    const lPadR = 12;
    const lPadT = 14;
    const lPadB = 26;
    const lInnerW = lW - lPadL - lPadR;
    const lInnerH = lH - lPadT - lPadB;

    const maxC = Math.max(160, ...trials.map((t) => t.capacitanceUF * 1.1));
    const maxT2 = Math.max(
      400,
      ...trials.map((t) => t.periodSqMs2 * 1.15),
      linearFit ? (linearFit.slopeMs2PerUF * maxC + linearFit.interceptMs2) * 1.08 : 400
    );

    const toX = (c: number) => lPadL + (c / maxC) * lInnerW;
    const toY = (t2: number) => lPadT + lInnerH - (t2 / maxT2) * lInnerH;

    return (
      <svg viewBox={`0 0 ${lW} ${lH}`} className="w-full rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
        {/* Grid lines */}
        {[0.25, 0.5, 0.75, 1].map((f) => {
          const y = lPadT + lInnerH * (1 - f);
          return (
            <g key={`gy-${f}`}>
              <line x1={lPadL} y1={y} x2={lW - lPadR} y2={y} stroke="#1e3a5f" strokeWidth="0.6" strokeDasharray="2 2" />
              <text x={lPadL - 4} y={y + 3} textAnchor="end" fill="#94a3b8" fontSize="8">
                {(maxT2 * f).toFixed(0)}
              </text>
            </g>
          );
        })}
        {[0.25, 0.5, 0.75, 1].map((f) => {
          const x = lPadL + lInnerW * f;
          return (
            <g key={`gx-${f}`}>
              <line x1={x} y1={lPadT} x2={x} y2={lH - lPadB} stroke="#1e3a5f" strokeWidth="0.6" strokeDasharray="2 2" />
              <text x={x} y={lH - 11} textAnchor="middle" fill="#94a3b8" fontSize="8">
                {(maxC * f).toFixed(0)}
              </text>
            </g>
          );
        })}
        {/* Axes */}
        <line x1={lPadL} y1={lPadT} x2={lPadL} y2={lH - lPadB} stroke="#64748b" strokeWidth="1" />
        <line x1={lPadL} y1={lH - lPadB} x2={lW - lPadR} y2={lH - lPadB} stroke="#64748b" strokeWidth="1" />
        <text x={lW / 2 + 12} y={lH - 2} textAnchor="middle" fill="#7dd3fc" fontSize="8.5">
          Capacitance C (µF)
        </text>
        <text
          x={11}
          y={lH / 2 - 4}
          textAnchor="middle"
          fill="#fbbf24"
          fontSize="8.5"
          transform={`rotate(-90 11 ${lH / 2 - 4})`}
        >
          T² (ms²)
        </text>

        {/* Best-fit line */}
        {linearFit && (
          <line
            x1={toX(0)}
            y1={Math.min(lH - lPadB, Math.max(lPadT, toY(linearFit.interceptMs2)))}
            x2={toX(maxC)}
            y2={Math.min(lH - lPadB, Math.max(lPadT, toY(linearFit.slopeMs2PerUF * maxC + linearFit.interceptMs2)))}
            stroke="#fbbf24"
            strokeWidth="1.6"
            strokeDasharray="4 2"
          />
        )}

        {/* Plotted experimental points */}
        {trials.map((tr) => (
          <g key={tr.id}>
            <circle cx={toX(tr.capacitanceUF)} cy={toY(tr.periodSqMs2)} r="3.6" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1" />
          </g>
        ))}

        {trials.length === 0 && (
          <text x={lPadL + lInnerW / 2} y={lPadT + lInnerH / 2} textAnchor="middle" fill="#64748b" fontSize="9.5">
            Acquire trials in Lab tab to plot T² vs. C
          </text>
        )}
      </svg>
    );
  };

  const tabItems: { id: SkillTab; code: string; label: string }[] = [
    { id: '1B', code: '1.B', label: 'Graphs' },
    { id: '2B', code: '2.B', label: 'Solve' },
    { id: '2C', code: '2.C', label: 'Compare' },
    { id: '3A', code: '3.A', label: 'Lab' },
    { id: '3B', code: '3.B', label: 'Claims' },
  ];

  return (
    <aside className="w-[368px] shrink-0 bg-[var(--surface-elevated)]/95 border-l border-sky-500/25 flex flex-col overflow-hidden">
      {/* AP Skills Header Tabs */}
      <div className="px-2.5 pt-2.5 pb-2 border-b border-sky-500/20 bg-[var(--surface-elevated)]">
        <div className="flex items-center justify-between mb-1.5 px-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
            AP CED 13.6 Suggested Skills
          </span>
          <span className="text-[10px] text-slate-400">p. 109</span>
        </div>
        <div className="grid grid-cols-5 gap-1">
          {tabItems.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg py-1.5 px-1 text-center transition border ${
                  active
                    ? 'bg-sky-500/20 border-sky-400/70 text-sky-100 shadow-sm'
                    : 'bg-[var(--surface-elevated)]/70 border-slate-700/60 text-slate-400 hover:text-slate-200 hover:border-sky-500/40'
                }`}
              >
                <div className="text-[10px] font-bold text-sky-300 leading-none">{tab.code}</div>
                <div className="text-[9.5px] mt-0.5 leading-none">{tab.label}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {/* ======================== TAB 1.B: QUANTITATIVE GRAPHS ======================== */}
        {activeTab === '1B' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold text-sky-200">
                  Skill 1.B · Quantitative Graphs & Data
                </div>
                <div className="text-[10px] text-slate-400">
                  Scaled SI axes · 90° phase quadrature & 2ω energy cycle
                </div>
              </div>
              <div className="flex rounded-lg bg-[var(--surface-canvas)] p-0.5 border border-sky-500/25 text-[10px]">
                <button
                  onClick={() => setGraphView('waveforms')}
                  className={`px-2 py-0.5 rounded-md ${
                    graphView === 'waveforms' ? 'bg-sky-500/25 text-sky-200 font-semibold' : 'text-slate-400'
                  }`}
                >
                  Waves
                </button>
                <button
                  onClick={() => setGraphView('linearize')}
                  className={`px-2 py-0.5 rounded-md ${
                    graphView === 'linearize' ? 'bg-amber-500/25 text-amber-200 font-semibold' : 'text-slate-400'
                  }`}
                >
                  T² vs C
                </button>
              </div>
            </div>

            {graphView === 'waveforms' ? (
              <>
                {/* Plot 1: q(t) and I(t) */}
                <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-500/20 p-2.5">
                  <div className="flex items-center justify-between mb-1.5 text-[10px]">
                    <span className="font-semibold text-emerald-300">q(t) [±{qMax.toFixed(2)} mC]</span>
                    <span className="font-semibold text-sky-300">I(t) [±{iMax.toFixed(2)} A]</span>
                  </div>
                  <svg viewBox={`0 0 ${plotW} ${plotH}`} className="w-full rounded-lg bg-[var(--surface-canvas)]">
                    {/* Zero line & quarter-period guides */}
                    <line x1={padL} y1={padT + innerH / 2} x2={plotW - padR} y2={padT + innerH / 2} stroke="#334155" strokeWidth="0.9" />
                    {[0.25, 0.5, 0.75, 1, 1.5, 2].map((cyc) => {
                      const x = padL + (cyc / 2) * innerW;
                      const lbl =
                        cyc === 0.25 ? 'T/4' : cyc === 0.5 ? 'T/2' : cyc === 0.75 ? '3T/4' : cyc === 1 ? 'T' : cyc === 1.5 ? '3T/2' : '2T';
                      return (
                        <g key={`qt-${cyc}`}>
                          <line x1={x} y1={padT} x2={x} y2={plotH - padB} stroke="#1e3a5f" strokeWidth="0.7" strokeDasharray="2 2" />
                          <text x={x} y={plotH - 8} textAnchor="middle" fill="#94a3b8" fontSize="8">
                            {lbl}
                          </text>
                        </g>
                      );
                    })}
                    {/* Y scale labels */}
                    <text x={padL - 4} y={padT + 8} textAnchor="end" fill="#6ee7b7" fontSize="7.5">+{qMax.toFixed(1)}</text>
                    <text x={padL - 4} y={padT + innerH / 2 + 3} textAnchor="end" fill="#94a3b8" fontSize="7.5">0</text>
                    <text x={padL - 4} y={plotH - padB} textAnchor="end" fill="#6ee7b7" fontSize="7.5">−{qMax.toFixed(1)}</text>

                    <polyline fill="none" stroke="#34d399" strokeWidth="1.8" points={qPolyline} />
                    <polyline fill="none" stroke="#38bdf8" strokeWidth="1.65" strokeDasharray="4 2" points={iPolyline} />
                    {/* Playhead */}
                    <line x1={playX} y1={padT} x2={playX} y2={plotH - padB} stroke="#fbbf24" strokeWidth="1.2" />
                  </svg>
                  <div className="mt-1.5 flex justify-between text-[10px] font-mono text-slate-300">
                    <span>t = {params.timeMs.toFixed(2)} ms</span>
                    <span>T = {liveState.periodMs.toFixed(2)} ms</span>
                  </div>
                </div>

                {/* Plot 2: Energy U_C(t), U_L(t), U_total */}
                <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-500/20 p-2.5">
                  <div className="flex items-center justify-between mb-1.5 text-[10px]">
                    <span className="font-semibold text-emerald-300"><MathText text="U_C(t)" /></span>
                    <span className="font-semibold text-sky-300"><MathText text="U_L(t)" /></span>
                    <span className="font-semibold text-amber-300"><MathText text={`U_tot = ${uMax.toFixed(2)} mJ`} /></span>
                  </div>
                  <svg viewBox={`0 0 ${plotW} ${plotH}`} className="w-full rounded-lg bg-[var(--surface-canvas)]">
                    {/* Total energy line */}
                    <line
                      x1={padL}
                      y1={padT + innerH * 0.12}
                      x2={plotW - padR}
                      y2={padT + innerH * 0.12}
                      stroke="#fbbf24"
                      strokeWidth="1.1"
                      strokeDasharray="3 2"
                    />
                    {/* 50% equal-split line */}
                    <line
                      x1={padL}
                      y1={padT + innerH * 0.56}
                      x2={plotW - padR}
                      y2={padT + innerH * 0.56}
                      stroke="#334155"
                      strokeWidth="0.7"
                      strokeDasharray="2 2"
                    />
                    <line x1={padL} y1={plotH - padB} x2={plotW - padR} y2={plotH - padB} stroke="#475569" strokeWidth="0.9" />
                    <text x={padL - 4} y={padT + innerH * 0.14} textAnchor="end" fill="#fcd34d" fontSize="7.5">
                      {uMax.toFixed(1)}
                    </text>
                    <text x={padL - 4} y={padT + innerH * 0.59} textAnchor="end" fill="#94a3b8" fontSize="7.5">
                      {(uMax / 2).toFixed(1)}
                    </text>
                    <text x={padL - 4} y={plotH - padB} textAnchor="end" fill="#94a3b8" fontSize="7.5">0</text>
                    {[0.25, 0.5, 0.75, 1, 1.5, 2].map((cyc) => {
                      const x = padL + (cyc / 2) * innerW;
                      const lbl = cyc === 0.25 ? 'T/4' : cyc === 0.5 ? 'T/2' : cyc === 0.75 ? '3T/4' : cyc === 1 ? 'T' : cyc === 1.5 ? '3T/2' : '2T';
                      return (
                        <text key={`et-${cyc}`} x={x} y={plotH - 8} textAnchor="middle" fill="#94a3b8" fontSize="8">
                          {lbl}
                        </text>
                      );
                    })}
                    <polyline fill="none" stroke="#34d399" strokeWidth="1.8" points={ucPolyline} />
                    <polyline fill="none" stroke="#38bdf8" strokeWidth="1.8" points={ulPolyline} />
                    <line x1={playX} y1={padT} x2={playX} y2={plotH - padB} stroke="#fbbf24" strokeWidth="1.2" />
                  </svg>
                  <div className="mt-1.5 text-[10px] text-slate-300 leading-relaxed">
                    Notice <span className="text-emerald-300"><MathText text="U_C ∝ cos²(ωt)" /></span> and{' '}
                    <span className="text-sky-300"><MathText text="U_L ∝ sin²(ωt)" /></span> complete a full energy cycle every{' '}
                    <span className="text-amber-300 font-semibold">T/2</span> (frequency <span className="font-mono">2ω</span>), crossing at{' '}
                    <span className="font-mono">T/8, 3T/8, 5T/8…</span>.
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-500/20 p-2.5 space-y-2">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-semibold text-amber-200"><MathText text="Linearized Plot: T² = (4π² L_x) C" /></span>
                  <span className="font-mono text-sky-300">{trials.length} pts</span>
                </div>
                {renderLinearizationSvg()}
                {linearFit ? (
                  <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono">
                    <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-sky-500/20">
                      <div className="text-slate-400 font-sans">Slope m = ΔT²/ΔC</div>
                      <div className="text-amber-300 font-bold">{linearFit.slopeMs2PerUF.toFixed(3)} H</div>
                    </div>
                    <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-sky-500/20">
                      <div className="text-slate-400 font-sans"><MathText text="L_est = m / (4π²)" /></div>
                      <div className="text-emerald-300 font-bold">{linearFit.estimatedInductanceMH.toFixed(2)} mH</div>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      onUpdateParams({ mode: 'exp_design_lab' });
                      onRunSweep();
                    }}
                    className="w-full rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 py-1.5 text-[11px] font-semibold text-sky-100 transition"
                  >
                    Populate 5-Point T² vs. C Dataset
                  </button>
                )}
              </div>
            )}

            {/* SHM ODE Live Numerical Verification Box */}
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-emerald-500/25 p-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-1">
                EK 13.6.A.2 Live SHM Identity Check
              </div>
              <div className="font-mono text-[10.5px] text-slate-200 space-y-0.5">
                <div>d²q/dt² = {liveState.d2qdt2MS.toFixed(2)} C/s²</div>
                <div>−(1/LC)·q = {(-(liveState.chargeMC * 1e-3) / (liveState.inductanceH * liveState.capacitanceF)).toFixed(2)} C/s²</div>
                <div className="text-sky-300">
                  ω² = 1/(LC) = {(liveState.omegaRadS * liveState.omegaRadS).toFixed(0)} rad²/s²
                </div>
              </div>
            </div>
          </>
        )}

        {/* ======================== TAB 2.B: COMPUTATIONAL PATHWAY ======================== */}
        {activeTab === '2B' && (
          <>
            <div>
              <div className="text-[11px] font-semibold text-sky-200">
                Skill 2.B · Step-by-Step Computational Pathway
              </div>
              <div className="text-[10px] text-slate-400">
                <MathText text="Calculate ω, T, Q_0, U_0, I_max, and partial-charge states with SI units" />
              </div>
            </div>

            {/* Interactive Partial-Charge Target Slider */}
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-500/25 p-2.5 space-y-2">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-slate-300">Target Charge Fraction α = q / Q₀</span>
                <span className="font-mono font-bold text-amber-300">{(alphaQ * 100).toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={alphaQ}
                onChange={(e) => setAlphaQ(parseFloat(e.target.value))}
                className="w-full accent-sky-400"
              />
              <div className="grid grid-cols-5 gap-1 text-[9.5px]">
                {[
                  { lbl: '0%', val: 0 },
                  { lbl: '50%', val: 0.5 },
                  { lbl: '1/√2', val: Math.SQRT1_2 },
                  { lbl: '86.6%', val: Math.sqrt(3) / 2 },
                  { lbl: '100%', val: 1 },
                ].map((pt) => (
                  <button
                    key={pt.lbl}
                    onClick={() => setAlphaQ(pt.val)}
                    className="rounded bg-[var(--surface-canvas)] hover:bg-sky-500/20 border border-sky-500/25 py-1 text-sky-200 font-mono"
                  >
                    {pt.lbl}
                  </button>
                ))}
              </div>
            </div>

            {/* 4 Worked Calculation Cards */}
            <div className="space-y-2">
              {pathwaySteps.map((step) => (
                <div key={step.stepNumber} className="rounded-xl bg-[var(--surface-elevated)] border border-sky-500/20 p-2.5">
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-sky-500/25 text-[9.5px] font-bold text-sky-200">
                      {step.stepNumber}
                    </span>
                    <span className="text-[10.5px] font-semibold text-slate-100"><MathText text={step.title} /></span>
                  </div>
                  <div className="text-[10.5px] text-sky-300"><MathText text={step.equation} /></div>
                  <div className="text-[10px] text-slate-400 mt-0.5"><MathText text={step.substitution} /></div>
                  <div className="text-[10.5px] font-semibold text-emerald-300 mt-1">
                    ⇒ <MathText text={step.result} />
                  </div>
                </div>
              ))}
            </div>

            {/* Symbolic Derivations Accordion */}
            <div className="space-y-1.5 pt-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                CED Core Derivations
              </div>
              {DERIVATIONS_136.map((d) => {
                const open = openDerivId === d.id;
                return (
                  <div key={d.id} className="rounded-xl bg-[var(--surface-elevated)] border border-sky-500/20 overflow-hidden">
                    <button
                      onClick={() => setOpenDerivId(open ? '' : d.id)}
                      className="w-full flex items-center justify-between px-2.5 py-2 text-left hover:bg-sky-500/10"
                    >
                      <div>
                        <div className="text-[10.5px] font-semibold text-slate-100"><MathText text={d.title} /></div>
                        <div className="text-[9.5px] text-sky-400">{d.ekRef}</div>
                      </div>
                      <span className="text-slate-400 text-xs">{open ? '−' : '+'}</span>
                    </button>
                    {open && (
                      <div className="px-2.5 pb-2.5 space-y-1.5 border-t border-sky-500/15 pt-2">
                        {d.steps.map((s) => (
                          <div key={s.label} className="rounded-lg bg-[var(--surface-canvas)] p-2">
                            <div className="text-[9.5px] font-semibold text-amber-300"><MathText text={s.label} /></div>
                            <div className="text-[10.5px] text-sky-200 mt-0.5"><MathText text={s.math} /></div>
                            <div className="text-[9.5px] text-slate-400 mt-0.5 leading-snug"><MathText text={s.note} /></div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ======================== TAB 2.C: COMPARE SCENARIOS & TIMES ======================== */}
        {activeTab === '2C' && (
          <>
            <div>
              <div className="text-[11px] font-semibold text-sky-200">
                Skill 2.C · Multi-Scenario & Multi-Time Comparisons
              </div>
              <div className="text-[10px] text-slate-400">
                Compare Circuit A vs. B scaling laws, quarter-cycle instants, and LC ↔ SHM
              </div>
            </div>

            {/* One-Click Dual LC Presets */}
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-500/20 p-2.5 space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Dual LC Scaling Presets (Launches Dual View)
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  {
                    label: '2× Capacitance',
                    sub: 'C_B = 2 C_A',
                    patch: { mode: 'dual_lc_compare' as const, inductanceMH: 40, capacitanceUF: 80, initialVoltageV: 12, inductanceBMH: 40, capacitanceBUF: 160, initialVoltageBV: 12 },
                  },
                  {
                    label: '2× Inductance',
                    sub: 'L_B = 2 L_A',
                    patch: { mode: 'dual_lc_compare' as const, inductanceMH: 40, capacitanceUF: 80, initialVoltageV: 12, inductanceBMH: 80, capacitanceBUF: 80, initialVoltageBV: 12 },
                  },
                  {
                    label: '4C & L/4 (Same ω!)',
                    sub: 'Same T, 4× I_max',
                    patch: { mode: 'dual_lc_compare' as const, inductanceMH: 80, capacitanceUF: 40, initialVoltageV: 12, inductanceBMH: 20, capacitanceBUF: 160, initialVoltageBV: 12 },
                  },
                  {
                    label: '2× Voltage V₀',
                    sub: 'Same T, 4× U₀',
                    patch: { mode: 'dual_lc_compare' as const, inductanceMH: 40, capacitanceUF: 80, initialVoltageV: 10, inductanceBMH: 40, capacitanceBUF: 80, initialVoltageBV: 20 },
                  },
                ].map((pr) => (
                  <button
                    key={pr.label}
                    onClick={() => onUpdateParams({ ...pr.patch, timeMs: 0 })}
                    className="rounded-lg bg-[var(--surface-canvas)] hover:bg-sky-500/15 border border-sky-500/25 p-2 text-left transition"
                  >
                    <div className="text-[10.5px] font-semibold text-sky-200"><MathText text={pr.label} /></div>
                    <div className="text-[9.5px] text-slate-400"><MathText text={pr.sub} /></div>
                  </button>
                ))}
              </div>

              {/* Ratio Table */}
              <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-sky-500/15">
                <div className="grid grid-cols-4 text-[9.5px] text-slate-400 pb-1 border-b border-slate-800">
                  <span>Quantity</span>
                  <span className="text-right text-sky-300">A</span>
                  <span className="text-right text-amber-300">B</span>
                  <span className="text-right text-emerald-300">B / A</span>
                </div>
                <div className="divide-y divide-slate-800/70 font-mono text-[10px]">
                  <div className="grid grid-cols-4 py-1">
                    <span className="text-slate-300">ω (rad/s)</span>
                    <span className="text-right">{dualCompare.circuitA.omegaRadS.toFixed(0)}</span>
                    <span className="text-right">{dualCompare.circuitB.omegaRadS.toFixed(0)}</span>
                    <span className="text-right text-emerald-300">{dualCompare.omegaRatioBtoA.toFixed(2)}×</span>
                  </div>
                  <div className="grid grid-cols-4 py-1">
                    <span className="text-slate-300">T (ms)</span>
                    <span className="text-right">{dualCompare.circuitA.periodMs.toFixed(1)}</span>
                    <span className="text-right">{dualCompare.circuitB.periodMs.toFixed(1)}</span>
                    <span className="text-right text-emerald-300">{dualCompare.periodRatioBtoA.toFixed(2)}×</span>
                  </div>
                  <div className="grid grid-cols-4 py-1">
                    <span className="text-slate-300 font-sans"><MathText text="I_max (A)" /></span>
                    <span className="text-right">{dualCompare.circuitA.iMaxA.toFixed(2)}</span>
                    <span className="text-right">{dualCompare.circuitB.iMaxA.toFixed(2)}</span>
                    <span className="text-right text-emerald-300">{dualCompare.iMaxRatioBtoA.toFixed(2)}×</span>
                  </div>
                  <div className="grid grid-cols-4 py-1">
                    <span className="text-slate-300 font-sans"><MathText text="U_tot (mJ)" /></span>
                    <span className="text-right">{dualCompare.circuitA.energyTotalMJ.toFixed(2)}</span>
                    <span className="text-right">{dualCompare.circuitB.energyTotalMJ.toFixed(2)}</span>
                    <span className="text-right text-emerald-300">{dualCompare.energyRatioBtoA.toFixed(2)}×</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Single-Scenario Quarter-Cycle Matrix */}
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-500/20 p-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-1.5">
                Single-Circuit Phase Comparison (Click to Jump)
              </div>
              <div className="grid grid-cols-5 text-[9px] text-slate-400 pb-1 border-b border-slate-800">
                <span>Time</span>
                <span className="text-right"><MathText text="q / Q_0" /></span>
                <span className="text-right"><MathText text="I / I_max" /></span>
                <span className="text-right"><MathText text="U_C" /></span>
                <span className="text-right"><MathText text="U_L" /></span>
              </div>
              <div className="divide-y divide-slate-800/70 font-mono text-[9.5px]">
                {[
                  { lbl: '0', f: 0, q: '+1.00', i: '0.00', uc: '100%', ul: '0%' },
                  { lbl: 'T/8', f: 0.125, q: '+0.71', i: '+0.71', uc: '50%', ul: '50%' },
                  { lbl: 'T/4', f: 0.25, q: '0.00', i: '+1.00', uc: '0%', ul: '100%' },
                  { lbl: 'T/2', f: 0.5, q: '−1.00', i: '0.00', uc: '100%', ul: '0%' },
                  { lbl: '3T/4', f: 0.75, q: '0.00', i: '−1.00', uc: '0%', ul: '100%' },
                ].map((row) => (
                  <button
                    key={row.lbl}
                    onClick={() => onUpdateParams({ timeMs: row.f * liveState.periodMs })}
                    className="w-full grid grid-cols-5 py-1.5 hover:bg-sky-500/15 text-left"
                  >
                    <span className="text-amber-300 font-semibold">{row.lbl}</span>
                    <span className="text-right text-emerald-300">{row.q}</span>
                    <span className="text-right text-sky-300">{row.i}</span>
                    <span className="text-right text-slate-200">{row.uc}</span>
                    <span className="text-right text-slate-200">{row.ul}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* LC <-> Mechanical SHM Analogy Table */}
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-emerald-500/25 p-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-1.5">
                EK 13.6.A.2 · LC Oscillator ↔ Block-Spring SHM
              </div>
              <div className="space-y-1 font-mono text-[10px]">
                {[
                  ['Charge q', 'Position x', 'Oscillating variable'],
                  ['Current I = −dq/dt', 'Velocity −v', 'Rate of change'],
                  ['Inductance L', 'Mass m', 'Electromagnetic inertia'],
                  ['Inverse cap 1/C', 'Spring k', 'Electrical stiffness'],
                  ['U_C = q²/(2C)', 'U_s = ½kx²', 'Potential energy'],
                  ['U_L = ½LI²', 'K = ½mv²', 'Kinetic energy'],
                  ['ω = 1/√(LC)', 'ω = √(k/m)', 'Angular frequency'],
                ].map(([lc, shm, role]) => (
                  <div key={lc} className="grid grid-cols-3 bg-[var(--surface-canvas)] rounded px-2 py-1 text-[9.5px]">
                    <span className="text-sky-300"><MathText text={lc} /></span>
                    <span className="text-emerald-300"><MathText text={shm} /></span>
                    <span className="text-slate-400 text-right font-sans">{role}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ======================== TAB 3.A: EXPERIMENTAL DESIGN LAB ======================== */}
        {activeTab === '3A' && (
          <>
            <div>
              <div className="text-[11px] font-semibold text-sky-200">
                <MathText text="Skill 3.A · Experimental Design to Measure Unknown L_x" />
              </div>
              <div className="text-[10px] text-slate-400">
                Design a linearized T² vs. C experiment using a known capacitor decade box
              </div>
            </div>

            {/* Scientific Question & Procedure Checklist */}
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-500/25 p-2.5 space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                AP Experimental Protocol
              </div>
              <ol className="list-decimal list-inside space-y-1 text-[10.5px] text-slate-300 leading-snug">
                <li><MathText text="Connect unknown coil L_x to a known variable capacitor C charged to fixed V_0." /></li>
                <li>Flip switch to LC loop; measure full oscillation period <span className="text-amber-300 font-semibold">T</span> on the oscilloscope across ≥ 5 values of <span className="font-semibold">C</span>.</li>
                <li><MathText text="Linearize T = 2π√(L_x C) as T² = (4π² L_x) C." /></li>
                <li><MathText text="Compute best-fit slope m = Δ(T²)/ΔC ⇒ L_x = m / (4π²)." /></li>
              </ol>
            </div>

            {/* Mystery Coil Selector & Quick Acquisition */}
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-500/20 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-sky-200">Select Mystery Coil</span>
                {params.mode !== 'exp_design_lab' && (
                  <button
                    onClick={() => onUpdateParams({ mode: 'exp_design_lab' })}
                    className="text-[10px] text-amber-300 underline"
                  >
                    Open 3D Lab Bench
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(['coil_alpha', 'coil_beta', 'coil_gamma'] as MysteryCoilId[]).map((cid) => (
                  <button
                    key={cid}
                    onClick={() => {
                      onUpdateParams({ mode: 'exp_design_lab', mysteryCoilId: cid });
                      onClearTrials();
                    }}
                    className={`rounded-lg py-1.5 text-[10px] font-semibold border transition ${
                      params.mysteryCoilId === cid
                        ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                        : 'bg-[var(--surface-canvas)] border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {MYSTERY_COILS_136[cid].label.replace('Mystery ', '')}
                  </button>
                ))}
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={() => {
                    onUpdateParams({ mode: 'exp_design_lab' });
                    onAcquireTrial();
                  }}
                  className="flex-1 rounded-lg bg-sky-500/25 hover:bg-sky-500/35 border border-sky-400/60 py-1.5 text-[10.5px] font-semibold text-sky-100 transition"
                >
                  + Record C = {params.expCapUF} µF
                </button>
                <button
                  onClick={() => {
                    onUpdateParams({ mode: 'exp_design_lab' });
                    onRunSweep();
                  }}
                  className="flex-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 py-1.5 text-[10.5px] font-semibold text-emerald-100 transition"
                >
                  5-Point Sweep
                </button>
              </div>
            </div>

            {/* Inline T² vs C Linearization Graph */}
            {renderLinearizationSvg()}

            {/* Data Table */}
            {trials.length > 0 && (
              <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-500/20 p-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-semibold text-slate-300">Recorded Trials</span>
                  <button onClick={onClearTrials} className="text-[9.5px] text-rose-300 hover:underline">
                    Clear
                  </button>
                </div>
                <div className="grid grid-cols-4 text-[9px] text-slate-400 border-b border-slate-800 pb-1">
                  <span>C (µF)</span>
                  <span className="text-right">T (ms)</span>
                  <span className="text-right">T² (ms²)</span>
                  <span className="text-right"><MathText text="I_max (A)" /></span>
                </div>
                <div className="divide-y divide-slate-800/60 font-mono text-[9.5px]">
                  {trials.map((tr) => (
                    <div key={tr.id} className="grid grid-cols-4 py-1 text-slate-200">
                      <span className="text-sky-300">{tr.capacitanceUF.toFixed(0)}</span>
                      <span className="text-right">{tr.measuredPeriodMs.toFixed(2)}</span>
                      <span className="text-right text-amber-300">{tr.periodSqMs2.toFixed(1)}</span>
                      <span className="text-right text-emerald-300">{tr.measuredIMaxA.toFixed(3)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Linear Fit Result & Reveal */}
            {linearFit && (
              <div className="rounded-xl bg-[var(--surface-elevated)] border border-emerald-400/35 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-emerald-300 uppercase">Regression Analysis</span>
                  <span className="font-mono text-[10px] text-slate-300">R² = {linearFit.rSquared.toFixed(5)}</span>
                </div>
                <div className="font-mono text-[10.5px] text-slate-100">
                  Slope m = {linearFit.slopeMs2PerUF.toFixed(3)} ms²/µF (= H)
                </div>
                <div className="text-[11px] font-bold text-emerald-300">
                  <MathText text={`Recovered L_est = m / (4π²) = ${linearFit.estimatedInductanceMH.toFixed(2)} mH`} />
                </div>
                <button
                  onClick={onToggleRevealMystery}
                  className="w-full mt-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 py-1.5 text-[10.5px] font-semibold text-amber-200 transition"
                >
                  <MathText
                    text={
                      revealMystery
                        ? `True L_x = ${linearFit.trueInductanceMH.toFixed(1)} mH (Error: ${linearFit.percentError >= 0 ? '+' : ''}${linearFit.percentError.toFixed(2)}%)`
                        : 'Lift Housing Lid & Reveal True L_x'
                    }
                  />
                </button>
              </div>
            )}
          </>
        )}

        {/* ======================== TAB 3.B: CLAIM MAKING ======================== */}
        {activeTab === '3B' && (
          <>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-semibold text-sky-200">
                  Skill 3.B · Law-Based Claims Audit
                </div>
                <div className="text-[10px] text-slate-400">
                  Apply conservation of energy, SHM ODE, and ω = 1/√(LC)
                </div>
              </div>
              <span className="rounded-full bg-sky-500/20 border border-sky-400/40 px-2 py-0.5 font-mono text-[10px] text-sky-200">
                {quizScore} / {SKILL_3B_QUESTIONS_136.length}
              </span>
            </div>

            <div className="space-y-2.5">
              {SKILL_3B_QUESTIONS_136.map((q, idx) => {
                const chosen = answers[q.id];
                const isCorrect = chosen === q.correctId;
                return (
                  <div key={q.id} className="rounded-xl bg-[var(--surface-elevated)] border border-sky-500/20 p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[9.5px]">
                      <span className="font-bold text-sky-300">Q{idx + 1} · {q.lawTag}</span>
                      {chosen && (
                        <span className={isCorrect ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>
                          {isCorrect ? 'Correct' : 'Review'}
                        </span>
                      )}
                    </div>
                    <p className="text-[10.5px] text-slate-200 leading-relaxed"><MathText text={q.prompt} /></p>
                    <div className="space-y-1">
                      {q.options.map((opt) => {
                        const selected = chosen === opt.id;
                        const right = opt.id === q.correctId;
                        let cls = 'bg-[var(--surface-canvas)] border-slate-700/70 text-slate-300 hover:border-sky-500/50';
                        if (chosen) {
                          if (right) cls = 'bg-emerald-500/20 border-emerald-400/70 text-emerald-100';
                          else if (selected) cls = 'bg-rose-500/20 border-rose-400/70 text-rose-100';
                        }
                        return (
                          <button
                            key={opt.id}
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                            className={`w-full text-left rounded-lg border px-2.5 py-1.5 text-[10.5px] transition ${cls}`}
                          >
                            <span className="font-mono font-bold mr-1.5 uppercase">{opt.id}.</span>
                            <MathText text={opt.text} />
                          </button>
                        );
                      })}
                    </div>
                    {chosen && (
                      <div className="rounded-lg bg-[var(--surface-canvas)] border border-sky-500/25 p-2 text-[10px] text-slate-300 leading-relaxed">
                        <span className="font-semibold text-sky-300">{q.ekRef}: </span>
                        <MathText text={q.explanation} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
