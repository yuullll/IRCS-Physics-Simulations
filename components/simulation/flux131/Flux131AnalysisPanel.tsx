'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ChevronRight,
  HelpCircle,
  Scale,
} from 'lucide-react';
import {
  DERIVATIONS_131,
  SKILL_3B_QUESTIONS_131,
  type Flux131Params,
  type Flux131State,
} from '@/lib/physics/flux-13-1';
import { MathText, SvgMathText } from '@/components/simulation/unit13/MathText';

export interface Flux131AnalysisPanelProps {
  params: Flux131Params;
  result: Flux131State;
  onApplyComparePreset: (preset: Partial<Flux131Params>) => void;
}

type SkillTab = '1A' | '2A' | '2C' | '3B';

export function Flux131AnalysisPanel({
  params,
  result,
  onApplyComparePreset,
}: Flux131AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<SkillTab>('1A');
  const [selectedDerivId, setSelectedDerivId] = useState<string>(DERIVATIONS_131[0].id);
  const [revealedSteps, setRevealedSteps] = useState<number>(2);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const activeDerivation = useMemo(
    () => DERIVATIONS_131.find((d) => d.id === selectedDerivId) ?? DERIVATIONS_131[0],
    [selectedDerivId]
  );

  const quizScore = useMemo(() => {
    let correct = 0;
    for (const q of SKILL_3B_QUESTIONS_131) {
      if (answers[q.id] === q.correctIndex) correct++;
    }
    return { correct, total: SKILL_3B_QUESTIONS_131.length };
  }, [answers]);

  // Skill 1.A live SVG chart per mode
  const renderDiagramSvg = () => {
    const W = 304;
    const H = 132;
    const padL = 36;
    const padR = 12;
    const padT = 14;
    const padB = 22;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    if (params.mode === 'uniform_tilt') {
      const u = result.uniform;
      const maxAbs = Math.max(10, u.fluxMaxMicroWb);
      const midY = padT + plotH * 0.5;
      const xOf = (deg: number) => padL + (deg / 180) * plotW;
      const yOf = (val: number) => midY - (val / maxAbs) * (plotH * 0.44);

      const dPath = u.fluxVsAngleCurve
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xOf(p.deg).toFixed(1)} ${yOf(p.fluxMicroWb).toFixed(1)}`)
        .join(' ');

      const curX = xOf(u.normalAngleDeg);
      const curY = yOf(u.fluxMicroWb);

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[132px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#475569" strokeWidth="1" />
          <line x1={padL} y1={midY} x2={W - padR} y2={midY} stroke="#475569" strokeWidth="1" />
          {/* 90° zero crossing guide */}
          <line x1={xOf(90)} y1={padT} x2={xOf(90)} y2={H - padB} stroke="#64748b" strokeWidth="1" strokeDasharray="3 2" />
          <path d={dPath} fill="none" stroke="#38bdf8" strokeWidth="2" />
          <circle
            cx={curX}
            cy={curY}
            r="4.2"
            fill={u.signStatus === 'positive' ? '#34d399' : u.signStatus === 'negative' ? '#fb7185' : '#cbd5e1'}
            stroke="#060d1b"
            strokeWidth="1.5"
          />
          <text x={padL - 4} y={padT + 7} textAnchor="end" fill="#6ee7b7" fontSize="8" fontFamily="monospace">
            +{maxAbs.toFixed(0)}
          </text>
          <text x={padL - 4} y={H - padB} textAnchor="end" fill="#fda4af" fontSize="8" fontFamily="monospace">
            −{maxAbs.toFixed(0)}
          </text>
          <SvgMathText
            x={xOf(90)}
            y={H - 5}
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="8"
            text="θ = 90° (0) · Φ_B(θ) = B A cos θ (μWb)"
          />
        </svg>
      );
    }

    if (params.mode === 'nonuniform_integral') {
      const ni = result.nonuniform;
      const maxAbs = Math.max(0.01, ...ni.strips.map((s) => Math.abs(s.dFluxMicroWb)));
      const zeroY = ni.bMinMT < 0 && ni.bMaxMT > 0 ? padT + plotH * 0.55 : H - padB;
      const barW = plotW / Math.max(1, ni.strips.length);

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[132px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#475569" strokeWidth="1" />
          <line x1={padL} y1={zeroY} x2={W - padR} y2={zeroY} stroke="#475569" strokeWidth="1" />

          {ni.strips.map((s) => {
            const isSel = s.index === ni.selectedStrip.index;
            const hPx = (Math.abs(s.dFluxMicroWb) / maxAbs) * (zeroY === H - padB ? plotH * 0.85 : plotH * 0.42);
            const yTop = s.dFluxMicroWb >= 0 ? zeroY - hPx : zeroY;
            return (
              <rect
                key={s.index}
                x={padL + s.index * barW + 0.8}
                y={yTop}
                width={Math.max(2, barW - 1.6)}
                height={Math.max(1.5, hPx)}
                rx="1"
                fill={isSel ? '#fbbf24' : s.dFluxMicroWb >= 0 ? '#38bdf8' : '#fb7185'}
                fillOpacity={isSel ? 0.95 : 0.65}
              />
            );
          })}

          <text x={padL - 4} y={padT + 8} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">
            dΦ
          </text>
          <text x={W * 0.54} y={H - 5} textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
            N = {ni.strips.length} Strips · Highlighted: #{ni.selectedStrip.index + 1} (dΦ = {ni.selectedStrip.dFluxMicroWb.toFixed(2)} μWb)
          </text>
        </svg>
      );
    }

    if (params.mode === 'closed_surface') {
      const cl = result.closed;
      const maxFace = Math.max(10, ...cl.faces.map((f) => Math.abs(f.fluxMicroWb)));
      const midX = padL + plotW * 0.5;
      const rowH = Math.min(18, plotH / Math.max(1, cl.faces.length));

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[132px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <line x1={midX} y1={padT} x2={midX} y2={H - padB} stroke="#64748b" strokeWidth="1" />
          {cl.faces.map((f, idx) => {
            const y = padT + 4 + idx * rowH;
            const barLen = (Math.abs(f.fluxMicroWb) / maxFace) * (plotW * 0.44);
            const x = f.fluxMicroWb >= 0 ? midX : midX - barLen;
            const col = f.role === 'exiting' ? '#34d399' : f.role === 'entering' ? '#fb7185' : '#64748b';
            return (
              <g key={f.id}>
                <rect x={x} y={y} width={Math.max(2, barLen)} height={Math.max(6, rowH - 5)} rx="2" fill={col} />
                <text x={padL - 4} y={y + 8} textAnchor="end" fill="#94a3b8" fontSize="7.5" fontFamily="monospace">
                  F{idx + 1}
                </text>
              </g>
            );
          })}
          <text x={midX} y={H - 5} textAnchor="middle" fill="#7dd3fc" fontSize="8" fontFamily="monospace">
            Entering (−) | Exiting (+) · Net = {cl.netFluxMicroWb.toFixed(1)} μWb
          </text>
        </svg>
      );
    }

    // Mode 4: Dual Scenario A vs B Signed Bar Comparison
    const cmp = result.compare;
    const maxMag = Math.max(10, Math.abs(cmp.fluxAMicroWb), Math.abs(cmp.fluxBMicroWb));
    const midX = padL + plotW * 0.5;
    const barA = (Math.abs(cmp.fluxAMicroWb) / maxMag) * (plotW * 0.44);
    const barB = (Math.abs(cmp.fluxBMicroWb) / maxMag) * (plotW * 0.44);

    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[132px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
        <line x1={midX} y1={padT} x2={midX} y2={H - padB} stroke="#64748b" strokeWidth="1" />
        {/* Scenario A */}
        <rect
          x={cmp.fluxAMicroWb >= 0 ? midX : midX - barA}
          y={28}
          width={Math.max(2, barA)}
          height={24}
          rx="3"
          fill="#38bdf8"
        />
        <SvgMathText x={padL - 5} y={44} textAnchor="end" fill="#7dd3fc" fontSize="9" fontWeight="700" text="Φ_A" />
        {/* Scenario B */}
        <rect
          x={cmp.fluxBMicroWb >= 0 ? midX : midX - barB}
          y={66}
          width={Math.max(2, barB)}
          height={24}
          rx="3"
          fill="#f59e0b"
        />
        <SvgMathText x={padL - 5} y={82} textAnchor="end" fill="#fcd34d" fontSize="9" fontWeight="700" text="Φ_B" />
        <SvgMathText
          x={midX}
          y={H - 5}
          textAnchor="middle"
          fill="#cbd5e1"
          fontSize="8"
          text={`Φ_A = ${cmp.fluxAMicroWb.toFixed(1)} μWb · Φ_B = ${cmp.fluxBMicroWb.toFixed(1)} μWb`}
        />
      </svg>
    );
  };

  return (
    <aside className="w-[356px] shrink-0 h-full flex flex-col bg-[var(--surface-elevated)]/95 border-l border-sky-500/25 text-slate-100 overflow-hidden">
      {/* 4 Suggested AP Skill Tabs: 1.A · 2.A · 2.C · 3.B */}
      <div className="grid grid-cols-4 gap-1 p-2 border-b border-sky-500/20 bg-[var(--surface-canvas)]">
        {(
          [
            { id: '1A', label: '1.A', sub: 'Diagrams', icon: BarChart3 },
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
        {/* ================= SKILL 1.A: DIAGRAMS & TABLES ================= */}
        {activeTab === '1A' && (
          <>
            <div className="rounded-xl bg-sky-950/35 border border-sky-500/25 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
                  Skill 1.A · Flux Representation
                </span>
                <span className="text-[10px] font-mono text-amber-300">{result.activeEkBadge}</span>
              </div>
              {renderDiagramSvg()}
            </div>

            {params.mode === 'uniform_tilt' && (
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                  Dot-Product &amp; Angle Audit Table
                </div>
                <table className="w-full text-[11px] font-mono">
                  <tbody className="divide-y divide-white/10">
                    <tr>
                      <td className="py-1 text-slate-400">Surface Area A</td>
                      <td className="py-1 text-right text-slate-100">
                        {result.uniform.areaCm2.toFixed(1)} cm² ({result.uniform.areaM2.toExponential(2)} m²)
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400 font-sans"><MathText text="Normal Angle θ (\vec{B} to \vec{A})" /></td>
                      <td className="py-1 text-right text-amber-300">{result.uniform.normalAngleDeg.toFixed(1)}°</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400 font-sans"><MathText text="Plane Angle φ (\vec{B} to surface)" /></td>
                      <td className="py-1 text-right text-slate-300">{result.uniform.planeAngleDeg.toFixed(1)}°</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400 font-sans"><MathText text="Projected A_⊥ = A|cos θ|" /></td>
                      <td className="py-1 text-right text-cyan-300">{result.uniform.effectiveAreaCm2.toFixed(1)} cm²</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400 font-sans"><MathText text="Signed Flux Φ_B = \vec{B}·\vec{A}" /></td>
                      <td
                        className={`py-1 text-right font-bold ${
                          result.uniform.signStatus === 'positive'
                            ? 'text-emerald-300'
                            : result.uniform.signStatus === 'negative'
                            ? 'text-rose-300'
                            : 'text-slate-300'
                        }`}
                      >
                        {result.uniform.fluxMicroWb > 0 ? '+' : ''}
                        {result.uniform.fluxMicroWb.toFixed(2)} μWb
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {params.mode === 'nonuniform_integral' && (
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                  <MathText text="Surface Integral ∫ \vec{B}·d\vec{A} Audit" />
                </div>
                <div className="rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20 px-2.5 py-1.5 font-serif text-[11.5px] text-sky-200">
                  <MathText text={result.nonuniform.analyticFormulaLabel} />
                </div>
                <table className="w-full text-[11px] font-mono">
                  <tbody className="divide-y divide-white/10">
                    <tr>
                      <td className="py-1 text-slate-400">Selected Strip #{result.nonuniform.selectedStrip.index + 1}</td>
                      <td className="py-1 text-right text-amber-300">
                        x = {result.nonuniform.selectedStrip.xCenterCm.toFixed(2)} cm
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400">Local B(x) · Strip dA</td>
                      <td className="py-1 text-right text-slate-200">
                        {result.nonuniform.selectedStrip.bLocalMT.toFixed(3)} mT · {result.nonuniform.selectedStrip.dACm2.toFixed(2)} cm²
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400">Riemann Sum (N = {params.riemannStrips})</td>
                      <td className="py-1 text-right text-cyan-300">
                        {result.nonuniform.riemannFluxMicroWb.toFixed(3)} μWb
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400 font-sans"><MathText text="Exact Integral ∫ \vec{B}·d\vec{A}" /></td>
                      <td className="py-1 text-right text-emerald-300 font-bold">
                        {result.nonuniform.exactFluxMicroWb.toFixed(3)} μWb
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400">Area-Weighted ⟨B⟩</td>
                      <td className="py-1 text-right text-sky-300">{result.nonuniform.averageFieldMT.toFixed(3)} mT</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {params.mode === 'closed_surface' && (
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                  Outward-Normal Face Flux Table
                </div>
                <div className="space-y-1.5">
                  {result.closed.faces.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between rounded-lg bg-[var(--surface-elevated)] border border-white/5 px-2 py-1.5 text-[10.5px]"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="font-semibold text-slate-200 truncate"><MathText text={f.label} /></div>
                        <div className="text-[9.5px] font-mono text-slate-400">
                          A = {f.areaCm2.toFixed(1)} cm² · θ = {f.angleToBDeg.toFixed(0)}°
                        </div>
                      </div>
                      <span
                        className={`font-mono font-bold shrink-0 ${
                          f.role === 'exiting'
                            ? 'text-emerald-300'
                            : f.role === 'entering'
                            ? 'text-rose-300'
                            : 'text-slate-500'
                        }`}
                      >
                        {f.fluxMicroWb > 0 ? '+' : ''}
                        {f.fluxMicroWb.toFixed(1)} μWb
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-1 border-t border-white/10 font-mono text-[11px]">
                    <span className="text-slate-300 font-sans"><MathText text="Closed Sum ∮ \vec{B}·d\vec{A}" /></span>
                    <span className="text-sky-300 font-bold">{result.closed.netFluxMicroWb.toFixed(2)} μWb</span>
                  </div>
                </div>
              </div>
            )}

            {params.mode === 'dual_compare' && (
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                  Side-by-Side Scenario Table
                </div>
                <table className="w-full text-[10.5px] font-mono">
                  <thead>
                    <tr className="text-slate-400 border-b border-white/10">
                      <th className="py-1 text-left">Quantity</th>
                      <th className="py-1 text-right text-sky-300">Loop A</th>
                      <th className="py-1 text-right text-amber-300">Loop B</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    <tr>
                      <td className="py-1 text-slate-300">Area A</td>
                      <td className="py-1 text-right">{result.compare.areaACm2.toFixed(1)} cm²</td>
                      <td className="py-1 text-right">{result.compare.areaBCm2.toFixed(1)} cm²</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-300 font-sans"><MathText text="Projected A_⊥" /></td>
                      <td className="py-1 text-right">{result.compare.effAreaACm2.toFixed(1)} cm²</td>
                      <td className="py-1 text-right">{result.compare.effAreaBCm2.toFixed(1)} cm²</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-300 font-sans"><MathText text="Signed Φ_B" /></td>
                      <td className="py-1 text-right text-sky-200">{result.compare.fluxAMicroWb.toFixed(1)} μWb</td>
                      <td className="py-1 text-right text-amber-200">{result.compare.fluxBMicroWb.toFixed(1)} μWb</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* ================= SKILL 2.A: SYMBOLIC DERIVATIONS ================= */}
        {activeTab === '2A' && (
          <div className="space-y-3">
            <div className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
              Skill 2.A · Symbolic Flux Derivations
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {DERIVATIONS_131.map((d) => (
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
              Skill 2.C · Multi-Scenario &amp; Landmark Comparisons
            </div>

            <div className="rounded-xl bg-sky-950/35 border border-sky-500/25 p-2.5 space-y-2">
              <div className="text-[11px] font-semibold text-white"><MathText text={result.compare.verdictLabel} /></div>
              <div className="grid grid-cols-2 gap-2 font-mono text-[10.5px]">
                <div className="rounded-lg bg-[var(--surface-canvas)] border border-sky-400/30 p-2">
                  <div className="text-sky-300 text-[9.5px]">SCENARIO A</div>
                  <div className="text-sm font-bold text-white mt-0.5">
                    {result.compare.fluxAMicroWb.toFixed(1)} μWb
                  </div>
                  <div className="text-[9.5px] text-slate-400">
                    {params.compShapeA} · {params.compTiltADeg}°
                  </div>
                </div>
                <div className="rounded-lg bg-[var(--surface-canvas)] border border-amber-400/30 p-2">
                  <div className="text-amber-300 text-[9.5px]">SCENARIO B</div>
                  <div className="text-sm font-bold text-white mt-0.5">
                    {result.compare.fluxBMicroWb.toFixed(1)} μWb
                  </div>
                  <div className="text-[9.5px] text-slate-400">
                    {params.compShapeB} · {params.compTiltBDeg}°
                  </div>
                </div>
              </div>
              <div className="flex justify-between font-mono text-[10.5px] pt-1 border-t border-white/10">
                <span className="text-slate-400 font-sans"><MathText text="Ratio Φ_B / Φ_A" /></span>
                <span className="text-cyan-300 font-bold">
                  {result.compare.ratioBtoA !== null ? `${result.compare.ratioBtoA.toFixed(3)}×` : <MathText text="Undefined (Φ_A = 0)" />}
                </span>
              </div>
            </div>

            {/* Classic AP Skill 2.C Comparison Presets */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                One-Click AP Comparison Scenarios
              </div>
              {(
                [
                  {
                    label: 'Double Radius (2R) + 60° Tilt → Φ_B = 2 Φ_A',
                    preset: {
                      mode: 'dual_compare' as const,
                      compShapeA: 'circle' as const,
                      compShapeB: 'circle' as const,
                      compFieldAMT: 50,
                      compFieldBMT: 50,
                      compSizeACm: 8,
                      compSizeBCm: 16,
                      compTiltADeg: 0,
                      compTiltBDeg: 60,
                    },
                  },
                  {
                    label: 'Square vs. Inscribed Circle → Φ_B / Φ_A = π/4',
                    preset: {
                      mode: 'dual_compare' as const,
                      compShapeA: 'rectangle' as const,
                      compShapeB: 'circle' as const,
                      compFieldAMT: 60,
                      compFieldBMT: 60,
                      compSizeACm: 12,
                      compSizeBCm: 12,
                      compTiltADeg: 0,
                      compTiltBDeg: 0,
                    },
                  },
                  {
                    label: 'Sign Flip (30° vs. 150°) → Φ_B = −Φ_A',
                    preset: {
                      mode: 'dual_compare' as const,
                      compShapeA: 'rectangle' as const,
                      compShapeB: 'rectangle' as const,
                      compFieldAMT: 50,
                      compFieldBMT: 50,
                      compSizeACm: 12,
                      compSizeBCm: 12,
                      compTiltADeg: 30,
                      compTiltBDeg: 150,
                    },
                  },
                  {
                    label: 'Rectangle vs. Triangle (Same Base & Height) → ½',
                    preset: {
                      mode: 'dual_compare' as const,
                      compShapeA: 'rectangle' as const,
                      compShapeB: 'triangle' as const,
                      compFieldAMT: 50,
                      compFieldBMT: 50,
                      compSizeACm: 12,
                      compSizeBCm: 12,
                      compTiltADeg: 0,
                      compTiltBDeg: 0,
                    },
                  },
                ]
              ).map((item) => (
                <button
                  key={item.label}
                  onClick={() => onApplyComparePreset(item.preset)}
                  className="w-full text-left rounded-lg bg-[var(--surface-elevated)] hover:bg-sky-500/15 border border-white/10 hover:border-sky-400/40 px-2.5 py-2 text-[10.5px] text-slate-200 transition"
                >
                  <MathText text={item.label} />
                </button>
              ))}
            </div>

            {/* Orientation Snapshot Table for Mode 1 */}
            <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-1.5">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                <MathText text={`Orientation Landmarks (Φ_max = ${result.uniform.fluxMaxMicroWb.toFixed(1)} μWb)`} />
              </div>
              <div className="grid grid-cols-5 gap-1 text-center font-mono text-[10px]">
                {[0, 45, 60, 90, 180].map((deg) => {
                  const val = result.uniform.fluxMaxMicroWb * Math.cos((deg * Math.PI) / 180);
                  return (
                    <div key={deg} className="rounded-md bg-[var(--surface-canvas)] border border-white/5 py-1">
                      <div className="text-slate-400">{deg}°</div>
                      <div className={val > 0.1 ? 'text-emerald-300' : val < -0.1 ? 'text-rose-300' : 'text-slate-300'}>
                        {val.toFixed(0)}
                      </div>
                    </div>
                  );
                })}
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

            {SKILL_3B_QUESTIONS_131.map((q, qIdx) => {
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
