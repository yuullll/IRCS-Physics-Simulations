'use client';

import React, { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  LineChart,
  TrendingUp,
} from 'lucide-react';
import {
  DERIVATIONS_123,
  SKILL_123_QUESTIONS,
  type Derivation123Id,
  type Mag123ComputedState,
  type Mag123Params,
} from '@/lib/physics/mag-12-3';

export interface Mag123AnalysisPanelProps {
  params: Mag123Params;
  result: Mag123ComputedState;
  onUpdateParam: <K extends keyof Mag123Params>(key: K, value: Mag123Params[K]) => void;
  onApplyPreset: (preset: Partial<Mag123Params>) => void;
}

type SkillTabId = '1C' | '2A' | '2D' | '3C';

export function Mag123AnalysisPanel({
  params,
  result,
  onUpdateParam,
  onApplyPreset,
}: Mag123AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<SkillTabId>('1C');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});

  const pickAnswer = (qId: string, idx: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [qId]: idx }));
  };

  const renderQuestions = (skill: '2.A' | '2.D' | '3.C') => {
    const qs = SKILL_123_QUESTIONS.filter((q) => q.skill === skill);
    return (
      <div className="space-y-2">
        {qs.map((q, idx) => {
          const sel = selectedAnswers[q.id];
          return (
            <div key={q.id} className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-bold uppercase tracking-wider text-amber-300">
                  Skill {q.skill} Check #{idx + 1}
                </span>
                <span className="font-mono text-sky-300/80">{q.cedRef}</span>
              </div>
              {q.claim && (
                <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-sky-400/25 text-[10.5px]">
                  <span className="font-bold text-sky-300">Claim: </span>
                  <span className="text-slate-100">{q.claim}</span>
                </div>
              )}
              <p className="text-[11px] text-slate-100 leading-relaxed">{q.prompt}</p>
              {q.applyPreset && (
                <button
                  type="button"
                  onClick={() => onApplyPreset(q.applyPreset!)}
                  className="w-full py-1 px-2 rounded bg-sky-500/15 border border-sky-400/35 text-[10px] font-bold text-sky-200 hover:bg-sky-500/25"
                >
                  Inspect Setup Live in 3D
                </button>
              )}
              <div className="space-y-1">
                {q.choices.map((c, cIdx) => {
                  const style =
                    sel === undefined
                      ? 'bg-[var(--surface-elevated)] border-sky-500/20 hover:border-sky-400/50 text-slate-200'
                      : cIdx === q.correctIndex
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : sel === cIdx
                          ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                          : 'bg-[var(--surface-canvas)] border-sky-500/10 text-slate-500';
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => pickAnswer(q.id, cIdx)}
                      className={`w-full text-left px-2 py-1.5 rounded-md border text-[10.5px] leading-snug ${style}`}
                    >
                      <span className="font-mono font-bold mr-1.5">{String.fromCharCode(65 + cIdx)}.</span>
                      {c}
                    </button>
                  );
                })}
              </div>
              {sel !== undefined && (
                <div className="p-2 rounded bg-[var(--surface-elevated)] border border-sky-400/40 text-[10.5px] leading-relaxed">
                  <span className="font-mono font-bold text-sky-300">
                    {sel === q.correctIndex ? 'Correct! ' : 'Review: '}
                  </span>
                  <span className="text-sky-100/90">{q.explanation}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // --- Skill 1.C Graphs ---
  const gw = 306;
  const gh = 116;

  // Mode 1: B(a) Finite vs Infinite Wire
  const st = result.straight;
  const maxStB = Math.max(1, ...st.bVsDistCurve.map((p) => p.bInfMicroT)) * 1.05;
  const mapStX = (a: number) => 34 + ((a - 0.08) / 0.72) * (gw - 46);
  const mapStY = (b: number) => gh - 20 - (Math.min(b, maxStB) / maxStB) * (gh - 32);
  const stFinPath = st.bVsDistCurve.map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapStX(p.aM).toFixed(1)} ${mapStY(p.bFiniteMicroT).toFixed(1)}`).join(' ');
  const stInfPath = st.bVsDistCurve.map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapStX(p.aM).toFixed(1)} ${mapStY(p.bInfMicroT).toFixed(1)}`).join(' ');

  // Mode 2: B(theta) linear arc growth
  const arc = result.arc;
  const maxArcB = Math.max(1, ...arc.bVsAngleCurve.map((p) => Math.abs(p.bMicroT))) * 1.12;
  const mapArcX = (deg: number) => 34 + (deg / 360) * (gw - 46);
  const mapArcY = (b: number) => gh - 20 - (Math.abs(b) / maxArcB) * (gh - 32);
  const arcPath = arc.bVsAngleCurve.map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapArcX(p.deg).toFixed(1)} ${mapArcY(p.bMicroT).toFixed(1)}`).join(' ');

  // Mode 3: Bell-shaped B_x(x) along central loop axis
  const ax = result.axial;
  const maxAxB = Math.max(1, Math.abs(ax.bCenterMicroT)) * 1.12;
  const mapAxX = (x: number) => 20 + ((x + 1.0) / 2.0) * (gw - 32);
  const mapAxY = (b: number) => gh - 20 - (Math.abs(b) / maxAxB) * (gh - 32);
  const axPath = ax.bVsXCurve.map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapAxX(p.xM).toFixed(1)} ${mapAxY(p.bMicroT).toFixed(1)}`).join(' ');

  // Mode 4: Wire force curve
  const wf = result.wireForce;
  const minFX = wf.forceCurve[0]?.xVal ?? 0;
  const maxFX = wf.forceCurve[wf.forceCurve.length - 1]?.xVal ?? 1;
  const maxFY = Math.max(0.1, ...wf.forceCurve.map((p) => p.fVal)) * 1.15;
  const mapFX = (xv: number) => 34 + ((xv - minFX) / Math.max(1e-5, maxFX - minFX)) * (gw - 46);
  const mapFY = (fv: number) => gh - 20 - (fv / maxFY) * (gh - 32);
  const wfPath = wf.forceCurve.map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapFX(p.xVal).toFixed(1)} ${mapFY(p.fVal).toFixed(1)}`).join(' ');

  const activeDeriv = DERIVATIONS_123[params.derivationId];

  return (
    <aside
      aria-label="Topic 12.3 AP Physics C Skills Analysis Panel"
      className="fixed right-4 top-[68px] bottom-14 w-[356px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden text-slate-100"
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-sky-500/20 bg-[var(--surface-elevated)] flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-sky-400" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-sky-200">
            AP Skills Analysis (12.3)
          </span>
        </div>
        <span className="text-[10px] font-mono text-sky-300/80">1.C · 2.A · 2.D · 3.C</span>
      </div>

      {/* Exact 4 CED Suggested Skill Tabs */}
      <div className="grid grid-cols-4 gap-1 p-2 border-b border-sky-500/20 bg-[var(--surface-elevated)]">
        {[
          { id: '1C' as const, label: '1.C Graph', icon: <LineChart className="w-3 h-3" /> },
          { id: '2A' as const, label: '2.A Deriv', icon: <Compass className="w-3 h-3" /> },
          { id: '2D' as const, label: '2.D Scale', icon: <TrendingUp className="w-3 h-3" /> },
          { id: '3C' as const, label: '3.C Proof', icon: <ClipboardCheck className="w-3 h-3" /> },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center gap-1 py-1.5 px-1 rounded-lg text-[10.5px] font-bold border transition-colors ${
                active
                  ? 'bg-sky-500/25 border-sky-400 text-sky-50'
                  : 'bg-[var(--surface-elevated)] border-sky-500/20 text-sky-200/70 hover:border-sky-400/45'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar text-xs">
        {/* ================================================================ */}
        {/* SKILL 1.C: Qualitative & Quantitative Graph Sketches             */}
        {/* ================================================================ */}
        {activeTab === '1C' && (
          <>
            {params.mode === 'straight_bisector' && (
              <div className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-1.5">
                <div className="flex justify-between text-[10.5px]">
                  <span className="font-bold text-sky-300">B(a) Finite vs. Infinite 1/a</span>
                  <span className="font-mono text-[9.5px] text-amber-300">
                    {(st.fractionOfInfinite * 100).toFixed(1)}% of ∞-wire
                  </span>
                </div>
                <svg viewBox={`0 0 ${gw} ${gh}`} className="w-full h-[116px] overflow-visible">
                  <line x1="34" y1={gh - 20} x2={gw - 12} y2={gh - 20} stroke="#475569" strokeWidth="1" />
                  <line x1="34" y1="10" x2="34" y2={gh - 20} stroke="#475569" strokeWidth="1" />
                  <path d={stInfPath} fill="none" stroke="#38bdf8" strokeWidth="1.4" strokeDasharray="4 2.5" opacity="0.7" />
                  <path d={stFinPath} fill="none" stroke="#34d399" strokeWidth="2.1" />
                  <circle cx={mapStX(params.bisectorDistAM)} cy={mapStY(Math.abs(st.bExactMicroT))} r="4.3" fill="#fbbf24" stroke="#fff" strokeWidth="1.3" />
                  <text x="30" y="16" textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">{maxStB.toFixed(0)}µT</text>
                  <text x={gw - 12} y={gh - 6} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">a = 0.80 m</text>
                </svg>
                <div className="text-[10px] text-slate-300">
                  Dashed sky = infinite wire μ₀I/(2πa); solid emerald = finite wire bisector (always ≤ infinite limit!).
                </div>
              </div>
            )}

            {params.mode === 'circular_arc_center' && (
              <div className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-1.5">
                <div className="flex justify-between text-[10.5px]">
                  <span className="font-bold text-sky-300">Center Field B(θ) vs. Arc Angle</span>
                  <span className="font-mono text-[9.5px] text-emerald-300">Linear in θ</span>
                </div>
                <svg viewBox={`0 0 ${gw} ${gh}`} className="w-full h-[116px] overflow-visible">
                  <line x1="34" y1={gh - 20} x2={gw - 12} y2={gh - 20} stroke="#475569" strokeWidth="1" />
                  <line x1="34" y1="10" x2="34" y2={gh - 20} stroke="#475569" strokeWidth="1" />
                  <path d={arcPath} fill="none" stroke="#34d399" strokeWidth="2.2" />
                  <circle cx={mapArcX(params.arcAngleDeg)} cy={mapArcY(arc.bNetMicroT)} r="4.3" fill="#fbbf24" stroke="#fff" strokeWidth="1.3" />
                  <text x="30" y="16" textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">{maxArcB.toFixed(0)}µT</text>
                  <text x={mapArcX(180)} y={gh - 6} textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">180°</text>
                  <text x={mapArcX(360)} y={gh - 6} textAnchor="end" fill="#34d399" fontSize="8" fontFamily="monospace">360° (μ₀I/2R)</text>
                </svg>
              </div>
            )}

            {params.mode === 'loop_axial_field' && (
              <div className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-1.5">
                <div className="flex justify-between text-[10.5px]">
                  <span className="font-bold text-sky-300">Axial Profile B_x(x) vs. Position x</span>
                  <span className="font-mono text-[9.5px] text-emerald-300">Peak at x = 0</span>
                </div>
                <svg viewBox={`0 0 ${gw} ${gh}`} className="w-full h-[116px] overflow-visible">
                  <line x1="20" y1={gh - 20} x2={gw - 12} y2={gh - 20} stroke="#475569" strokeWidth="1" />
                  <line x1={mapAxX(0)} y1="10" x2={mapAxX(0)} y2={gh - 20} stroke="#475569" strokeWidth="1" strokeDasharray="3 2" />
                  <path d={axPath} fill="none" stroke="#34d399" strokeWidth="2.2" />
                  <circle cx={mapAxX(params.axialPosXM)} cy={mapAxY(ax.bExactAxialMicroT)} r="4.5" fill="#fbbf24" stroke="#fff" strokeWidth="1.3" />
                  <text x={mapAxX(0)} y={gh - 6} textAnchor="middle" fill="#34d399" fontSize="8" fontFamily="monospace">0 (Peak)</text>
                  <text x={mapAxX(-1)} y={gh - 6} fill="#94a3b8" fontSize="8" fontFamily="monospace">−1m</text>
                  <text x={mapAxX(1)} y={gh - 6} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">+1m</text>
                </svg>
                <div className="text-[10px] text-slate-300">
                  Symmetric bell curve: peaks at x = 0 (μ₀NI / 2R) and decays as 1/x³ in the far dipole regime (x ≫ R).
                </div>
              </div>
            )}

            {params.mode === 'wire_force_integral' && (
              <div className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-1.5">
                <div className="flex justify-between text-[10.5px]">
                  <span className="font-bold text-sky-300">{wf.forceCurveYLabel} vs. {wf.forceCurveXLabel}</span>
                </div>
                <svg viewBox={`0 0 ${gw} ${gh}`} className="w-full h-[116px] overflow-visible">
                  <line x1="34" y1={gh - 20} x2={gw - 12} y2={gh - 20} stroke="#475569" strokeWidth="1" />
                  <line x1="34" y1="10" x2="34" y2={gh - 20} stroke="#475569" strokeWidth="1" />
                  <path d={wfPath} fill="none" stroke="#fb7185" strokeWidth="2.1" />
                  <text x="30" y="16" textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">{maxFY.toFixed(1)}</text>
                  <text x={gw - 12} y={gh - 6} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">{maxFX.toFixed(0)}</text>
                </svg>
              </div>
            )}

            {/* Live Integration Convergence Telemetry */}
            <div className="rounded-lg border border-sky-500/20 bg-[var(--surface-elevated)] p-2.5 grid grid-cols-2 gap-1.5 font-mono text-[10px]">
              <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-sky-500/15">
                <div className="text-slate-400 font-sans">Exact Calculus ∫</div>
                <div className="text-emerald-300 font-bold">
                  {params.mode === 'straight_bisector'
                    ? `${Math.abs(st.bExactMicroT).toFixed(2)} µT`
                    : params.mode === 'circular_arc_center'
                      ? `${Math.abs(arc.bNetMicroT).toFixed(2)} µT`
                      : params.mode === 'loop_axial_field'
                        ? `${Math.abs(ax.bExactAxialMicroT).toFixed(2)} µT`
                        : `${wf.fNetExactN.toFixed(3)} N`}
                </div>
              </div>
              <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-amber-500/15">
                <div className="text-slate-400 font-sans">Riemann (N={params.riemannSegments})</div>
                <div className="text-amber-300 font-bold">
                  {params.mode === 'straight_bisector'
                    ? `${Math.abs(st.bRiemannMicroT).toFixed(2)} µT`
                    : params.mode === 'loop_axial_field'
                      ? `${Math.abs(ax.bRiemannAxialMicroT).toFixed(2)} µT`
                      : params.mode === 'wire_force_integral'
                        ? `${wf.fRiemannN.toFixed(3)} N`
                        : `${Math.abs(arc.bNetMicroT).toFixed(2)} µT`}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ================================================================ */}
        {/* SKILL 2.A: Symbolic Derivations                                  */}
        {/* ================================================================ */}
        {activeTab === '2A' && (
          <>
            <div className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-2">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
                CED Biot–Savart Symbolic Derivations
              </div>
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    { id: 'straight_bisector_int', label: 'Straight Bisector' },
                    { id: 'circular_arc_loop', label: 'Arc & Loop Center' },
                    { id: 'loop_axis_int', label: 'Loop Axis B_x' },
                    { id: 'wire_force_and_parallel', label: 'Force ∫I dℓ×B' },
                  ] as Array<{ id: Derivation123Id; label: string }>
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onUpdateParam('derivationId', d.id)}
                    className={`py-1 px-2 rounded-md border text-[10px] font-bold ${
                      params.derivationId === d.id
                        ? 'bg-sky-500/25 border-sky-400 text-sky-50'
                        : 'bg-[var(--surface-elevated)] border-sky-500/20 text-slate-400'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              <div className="text-[10px] font-mono text-amber-300 flex justify-between">
                <span>{activeDeriv.title}</span>
                <span>{activeDeriv.cedRef}</span>
              </div>
              <div className="space-y-1.5">
                {activeDeriv.steps.map((step) => (
                  <div key={step.label} className="p-2 rounded bg-[var(--surface-elevated)] border border-sky-500/15 space-y-0.5">
                    <div className="text-[10px] font-bold text-sky-300">{step.label}</div>
                    <div className="font-mono text-[10px] text-amber-200">{step.math}</div>
                    <div className="text-[10px] text-slate-400">{step.note}</div>
                  </div>
                ))}
              </div>
              <div className="p-1.5 rounded bg-sky-500/20 border border-sky-400/45 font-mono text-[10px] font-bold text-sky-100 text-center">
                {activeDeriv.finalResult}
              </div>
            </div>
            {renderQuestions('2.A')}
          </>
        )}

        {/* ================================================================ */}
        {/* SKILL 2.D: Functional Dependence & Scaling Predictor             */}
        {/* ================================================================ */}
        {activeTab === '2D' && (
          <>
            <div className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-2">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
                Functional Dependence Scaling Predictor
              </div>
              <div className="space-y-1.5">
                <div>
                  <div className="flex justify-between text-[10.5px]">
                    <span>Current Factor (I₂ / I₁)</span>
                    <span className="font-mono text-amber-300 font-bold">{params.scaleI.toFixed(1)}×</span>
                  </div>
                  <input type="range" min={0.5} max={3.0} step={0.5} value={params.scaleI} onChange={(e) => onUpdateParam('scaleI', Number(e.target.value))} className="w-full accent-amber-400" />
                </div>
                <div>
                  <div className="flex justify-between text-[10.5px]">
                    <span>Radius / Distance Factor (R₂ / R₁)</span>
                    <span className="font-mono text-sky-300 font-bold">{params.scaleR.toFixed(1)}×</span>
                  </div>
                  <input type="range" min={0.5} max={3.0} step={0.5} value={params.scaleR} onChange={(e) => onUpdateParam('scaleR', Number(e.target.value))} className="w-full accent-sky-400" />
                </div>
                <div>
                  <div className="flex justify-between text-[10.5px]">
                    <span>Arc Angle Factor (θ₂ / θ₁)</span>
                    <span className="font-mono text-emerald-300 font-bold">{params.scaleAngle.toFixed(2)}×</span>
                  </div>
                  <input type="range" min={0.25} max={2.0} step={0.25} value={params.scaleAngle} onChange={(e) => onUpdateParam('scaleAngle', Number(e.target.value))} className="w-full accent-emerald-400" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-sky-500/20">
                  <div className="text-slate-400">Loop B ∝ I / R</div>
                  <div className="text-emerald-300 font-bold text-xs">{result.scaling.ratioLoopB.toFixed(2)}×</div>
                </div>
                <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-sky-500/20">
                  <div className="text-slate-400">Arc B ∝ I θ / R</div>
                  <div className="text-amber-300 font-bold text-xs">{result.scaling.ratioArcB.toFixed(2)}×</div>
                </div>
                <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-sky-500/20">
                  <div className="text-slate-400">Long Wire B ∝ I / a</div>
                  <div className="text-sky-300 font-bold text-xs">{result.scaling.ratioInfWireB.toFixed(2)}×</div>
                </div>
                <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-sky-500/20">
                  <div className="text-slate-400">Parallel F/L ∝ I₁/d</div>
                  <div className="text-rose-300 font-bold text-xs">{result.scaling.ratioParallelF.toFixed(2)}×</div>
                </div>
              </div>
            </div>
            {renderQuestions('2.D')}
          </>
        )}

        {/* ================================================================ */}
        {/* SKILL 3.C: Justify Claims with Evidence & Principles             */}
        {/* ================================================================ */}
        {activeTab === '3C' && (
          <>
            <div className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-1.5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
                Live Biot–Savart Vector & Symmetry Proof
              </div>
              {[
                { text: 'Tangential Field (EK 12.3.A.2): dB⃗·dℓ⃗ = 0 & dB⃗·r̂ = 0', ok: true },
                { text: 'Radial Leads at Arc Center: dℓ⃗ ∥ r̂ ⇒ B_leads = 0.00 µT', ok: true },
                { text: `Loop Axis Twin Radial Cancel: dB_y,top + dB_y,bot = ${ax.twinRadialSumMicroT.toFixed(3)} µT`, ok: true },
                { text: `Semicircle Force = Straight Chord: ${wf.straightEquivalentN.toFixed(2)} N (Closed loop = 0)`, ok: true },
              ].map((item) => (
                <div key={item.text} className="flex items-center gap-1.5 px-2 py-1 rounded bg-[var(--surface-elevated)] border border-sky-500/15 text-[10px]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="text-slate-200">{item.text}</span>
                </div>
              ))}
            </div>
            {renderQuestions('3.C')}
          </>
        )}
      </div>
    </aside>
  );
}
