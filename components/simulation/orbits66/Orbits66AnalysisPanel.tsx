'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FlaskConical,
  LineChart,
  Sigma,
  XCircle,
} from 'lucide-react';
import {
  SKILL_2A_QUESTIONS,
  SKILL_3C_CLAIMS,
  buildSkill2ADerivation,
  buildSkill3CEvidence,
  solveKeplerEccentricAnomaly,
  type Orbits66Params,
  type Orbits66Result,
  type Orbits66SkillTab,
} from '@/lib/physics/orbits-6-6';

export interface Orbits66AnalysisPanelProps {
  params: Orbits66Params;
  result: Orbits66Result;
  onApplyPreset: (preset: Partial<Orbits66Params>) => void;
}

/**
 * Skill 1.C — Qualitative orbital energy & angular momentum sketches tailored to each mode.
 */
function QualitativeOrbitalGraphs1C({
  params,
  result,
}: {
  params: Orbits66Params;
  result: Orbits66Result;
}) {
  const W = 312;
  const H = 148;
  const padL = 38;
  const padR = 14;
  const padT = 20;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  if (params.mode === 'circular_orbit_energy') {
    const c = result.circular;
    const rMin = 1.1;
    const rMax = 5.0;
    const uAtMin = -(c.body.muM3S2 * params.satelliteMassKg) / (rMin * c.body.radiusM) / 1e9;
    const maxAbs = Math.max(5, Math.abs(uAtMin) * 1.05);
    const sx = (rRatio: number) => padL + ((rRatio - rMin) / (rMax - rMin)) * plotW;
    const sy = (eGJ: number) => padT + plotH * 0.44 - (eGJ / maxAbs) * (plotH * 0.42);

    const ptsK: string[] = [];
    const ptsU: string[] = [];
    const ptsE: string[] = [];
    for (let k = 0; k <= 36; k++) {
      const rr = rMin + (k / 36) * (rMax - rMin);
      const uVal = -(c.body.muM3S2 * params.satelliteMassKg) / (rr * c.body.radiusM) / 1e9;
      const kVal = -0.5 * uVal;
      const eVal = 0.5 * uVal;
      ptsK.push(`${k === 0 ? 'M' : 'L'} ${sx(rr).toFixed(1)} ${sy(kVal).toFixed(1)}`);
      ptsU.push(`${k === 0 ? 'M' : 'L'} ${sx(rr).toFixed(1)} ${sy(uVal).toFixed(1)}`);
      ptsE.push(`${k === 0 ? 'M' : 'L'} ${sx(rr).toFixed(1)} ${sy(eVal).toFixed(1)}`);
    }

    return (
      <div className="space-y-1.5">
        <div className="text-[10.5px] font-bold text-emerald-300">
          Circular Orbit Energy vs. Radius r (U → 0 as r → ∞)
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
          <line x1={padL} y1={sy(0)} x2={padL + plotW} y2={sy(0)} stroke="#475569" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#334155" strokeWidth="1.2" />
          <path d={ptsK.join(' ')} fill="none" stroke="#38bdf8" strokeWidth="2.1" />
          <path d={ptsU.join(' ')} fill="none" stroke="#fb7185" strokeWidth="2" strokeDasharray="4 2" />
          <path d={ptsE.join(' ')} fill="none" stroke="#34d399" strokeWidth="2.3" />
          <circle cx={sx(params.circRadiusInR0)} cy={sy(c.kGJ)} r="3.8" fill="#38bdf8" stroke="#fff" strokeWidth="1.2" />
          <circle cx={sx(params.circRadiusInR0)} cy={sy(c.eTotalGJ)} r="4.2" fill="#34d399" stroke="#fff" strokeWidth="1.3" />
          <circle cx={sx(params.circRadiusInR0)} cy={sy(c.uGJ)} r="3.8" fill="#fb7185" stroke="#fff" strokeWidth="1.2" />
          <text x={padL + 4} y={12} fill="#38bdf8" fontSize="7.8">━ K = −½U</text>
          <text x={padL + 74} y={12} fill="#34d399" fontSize="7.8">━ E = ½U</text>
          <text x={padL + 138} y={12} fill="#fb7185" fontSize="7.8">┄ U = −GMm/r</text>
          <text x={padL + plotW / 2} y={H - 6} textAnchor="middle" fill="#a7f3d0" fontSize="8.5">
            Orbital Radius r (in R_body)
          </text>
        </svg>
      </div>
    );
  }

  if (params.mode === 'elliptical_conservation') {
    const el = result.elliptical;
    const maxAbs = Math.max(5, Math.abs(el.uPeriGJ), el.kPeriGJ) * 1.1;
    const sx = (u: number) => padL + u * plotW;
    const sy = (eGJ: number) => padT + plotH * 0.45 - (eGJ / maxAbs) * (plotH * 0.42);
    const ptsK: string[] = [];
    const ptsU: string[] = [];

    for (let k = 0; k <= 40; k++) {
      const tNorm = k / 40;
      const E = solveKeplerEccentricAnomaly(tNorm * 2 * Math.PI, el.eccentricity);
      const r = el.semiMajorAM * (1 - el.eccentricity * Math.cos(E));
      const uGJ = -(el.body.muM3S2 * params.satelliteMassKg) / r / 1e9;
      const kGJ = el.eTotalGJ - uGJ;
      ptsK.push(`${k === 0 ? 'M' : 'L'} ${sx(tNorm).toFixed(1)} ${sy(kGJ).toFixed(1)}`);
      ptsU.push(`${k === 0 ? 'M' : 'L'} ${sx(tNorm).toFixed(1)} ${sy(uGJ).toFixed(1)}`);
    }

    return (
      <div className="space-y-1.5">
        <div className="text-[10.5px] font-bold text-emerald-300">
          Elliptical Orbit Over 1 Period T: Flat E_tot &amp; Swapping K, U
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
          <line x1={padL} y1={sy(0)} x2={padL + plotW} y2={sy(0)} stroke="#475569" strokeWidth="1" strokeDasharray="3 3" />
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#334155" strokeWidth="1.2" />
          <path d={ptsK.join(' ')} fill="none" stroke="#38bdf8" strokeWidth="2.1" />
          <path d={ptsU.join(' ')} fill="none" stroke="#fb7185" strokeWidth="2" strokeDasharray="4 2" />
          <line x1={padL} y1={sy(el.eTotalGJ)} x2={padL + plotW} y2={sy(el.eTotalGJ)} stroke="#34d399" strokeWidth="2.5" />
          <text x={padL + 4} y={12} fill="#34d399" fontSize="7.8">━ E_tot (FLAT!)</text>
          <text x={padL + 86} y={12} fill="#38bdf8" fontSize="7.8">━ K(t)</text>
          <text x={padL + 132} y={12} fill="#fb7185" fontSize="7.8">┄ U(t)</text>
          <text x={padL + plotW / 2} y={H - 6} textAnchor="middle" fill="#a7f3d0" fontSize="8.5">
            Periapsis (0) → Apoapsis (½T) → Periapsis (T)
          </text>
        </svg>
      </div>
    );
  }

  if (params.mode === 'escape_trajectory') {
    const es = result.escape;
    const rMin = 1.1;
    const rMax = 6.0;
    const uMin = -(es.body.muM3S2 * params.satelliteMassKg) / (rMin * es.body.radiusM) / 1e9;
    const maxAbs = Math.max(5, Math.abs(uMin), Math.abs(es.eTotalGJ) * 1.4) * 1.05;
    const sx = (rr: number) => padL + ((rr - rMin) / (rMax - rMin)) * plotW;
    const sy = (eGJ: number) => padT + plotH * 0.36 - (eGJ / maxAbs) * (plotH * 0.52);

    const ptsU: string[] = [];
    for (let k = 0; k <= 36; k++) {
      const rr = rMin + (k / 36) * (rMax - rMin);
      const uVal = -(es.body.muM3S2 * params.satelliteMassKg) / (rr * es.body.radiusM) / 1e9;
      ptsU.push(`${k === 0 ? 'M' : 'L'} ${sx(rr).toFixed(1)} ${sy(uVal).toFixed(1)}`);
    }

    return (
      <div className="space-y-1.5">
        <div className="text-[10.5px] font-bold text-emerald-300">
          Potential Well U(r) vs. E_total ({es.isExactEscape ? 'E = 0 Escape!' : es.isBound ? 'E < 0 Bound' : 'E > 0 Hyperbolic'})
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
          <line x1={padL} y1={sy(0)} x2={padL + plotW} y2={sy(0)} stroke="#64748b" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#334155" strokeWidth="1.2" />
          <path d={ptsU.join(' ')} fill="none" stroke="#fb7185" strokeWidth="2.2" />
          <line
            x1={padL}
            y1={sy(es.eTotalGJ)}
            x2={padL + plotW}
            y2={sy(es.eTotalGJ)}
            stroke={es.isExactEscape ? '#fde047' : es.isBound ? '#34d399' : '#38bdf8'}
            strokeWidth="2.5"
          />
          <circle cx={sx(params.launchRadiusInR0)} cy={sy(es.eTotalGJ)} r="4.5" fill="#fde047" stroke="#0f172a" strokeWidth="1.4" />
          <text x={padL + 6} y={sy(0) - 4} fill="#94a3b8" fontSize="7.8">E = 0 (Escape Threshold)</text>
          <text x={padL + plotW / 2} y={H - 6} textAnchor="middle" fill="#a7f3d0" fontSize="8.5">
            Distance r (R_body) · Gap E − U = K(r)
          </text>
        </svg>
      </div>
    );
  }

  // hohmann_transfer: stepwise E(t) rising twice while circular v drops
  const tr = result.transfer;
  const minE = Math.min(tr.eCirc1GJ * 1.15, -5);
  const sy = (eGJ: number) => padT + 14 + ((0 - eGJ) / Math.max(1e-3, 0 - minE)) * (plotH - 18);

  return (
    <div className="space-y-1.5">
      <div className="text-[10.5px] font-bold text-emerald-300">
        Hohmann Energy Steps: Two +Δv Burns Raise E_total!
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
        <line x1={padL} y1={padT + 14} x2={padL + plotW} y2={padT + 14} stroke="#475569" strokeWidth="1" strokeDasharray="3 3" />
        <polyline
          fill="none"
          stroke="#34d399"
          strokeWidth="2.5"
          points={`${padL},${sy(tr.eCirc1GJ)} ${padL + 75},${sy(tr.eCirc1GJ)} ${padL + 75},${sy(tr.eTransferGJ)} ${padL + 185},${sy(tr.eTransferGJ)} ${padL + 185},${sy(tr.eCirc2GJ)} ${padL + plotW},${sy(tr.eCirc2GJ)}`}
        />
        <text x={padL + 36} y={sy(tr.eCirc1GJ) - 5} textAnchor="middle" fill="#7dd3fc" fontSize="7.6">Orbit 1</text>
        <text x={padL + 130} y={sy(tr.eTransferGJ) - 5} textAnchor="middle" fill="#fbbf24" fontSize="7.6">Transfer (E const)</text>
        <text x={padL + 225} y={sy(tr.eCirc2GJ) - 5} textAnchor="middle" fill="#34d399" fontSize="7.6">Orbit 2</text>
        <text x={padL + plotW / 2} y={H - 6} textAnchor="middle" fill="#a7f3d0" fontSize="8.5">
          Burn 1 (+Δv₁) → Coast → Burn 2 (+Δv₂) · Final v₂ &lt; v₁
        </text>
      </svg>
    </div>
  );
}

export function Orbits66AnalysisPanel({
  params,
  result,
  onApplyPreset,
}: Orbits66AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<Orbits66SkillTab>('1C');
  const [answers2A, setAnswers2A] = useState<Record<string, number>>({});
  const [claimAnswers, setClaimAnswers] = useState<Record<string, 'Supported' | 'Refuted'>>({});

  const deriv2A = useMemo(() => buildSkill2ADerivation(params, result), [params, result]);
  const evidenceRows = useMemo(() => buildSkill3CEvidence(params, result), [params, result]);

  const tabs: Array<{ id: Orbits66SkillTab; label: string; icon: React.ReactNode }> = [
    { id: '1C', label: '1.C Graphs', icon: <LineChart className="w-3 h-3" /> },
    { id: '2A', label: '2.A Derive', icon: <Sigma className="w-3 h-3" /> },
    { id: '3C', label: '3.C Justify', icon: <FlaskConical className="w-3 h-3" /> },
  ];

  return (
    <aside
      aria-label="Topic 6.6 AP Skills Analysis Panel"
      className="fixed right-4 top-[68px] bottom-14 w-[352px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
    >
      <div className="px-3.5 pt-3 pb-2.5 border-b border-emerald-500/20 bg-[var(--surface-elevated)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
            AP Physics C · Topic 6.6 Skills
          </span>
          <span className="text-[10px] font-semibold text-emerald-200/70">LO 6.6.A</span>
        </div>

        <div className="grid grid-cols-3 gap-1">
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
              <h3 className="text-xs font-bold text-emerald-200">1.C · Qualitative Orbital Graphs</h3>
              <span className="text-[10px] text-amber-300 font-semibold">EK 6.6.A.2–4</span>
            </div>

            <QualitativeOrbitalGraphs1C params={params} result={result} />

            <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-1.5 text-[10.5px]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Conservation Telemetry Frame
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

        {/* SKILL 2.A: Symbolic Derivation */}
        {activeTab === '2A' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-emerald-200">2.A · Symbolic Derivation Pathway</h3>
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

        {/* SKILL 3.C: Justify Claims with Evidence */}
        {activeTab === '3C' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-emerald-200">3.C · Justify Orbital Claims</h3>
              <span className="text-[10px] text-amber-300 font-semibold">Principles &amp; Data</span>
            </div>

            {SKILL_3C_CLAIMS.map((cl) => {
              const userChoice = claimAnswers[cl.id];
              const answered = userChoice !== undefined;
              const isCorrect = answered && userChoice === cl.verdict;
              return (
                <div key={cl.id} className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-emerald-400">{cl.cedRef}</span>
                    <button type="button" onClick={() => onApplyPreset(cl.preset)} className="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-[10px] font-bold text-emerald-200">
                      Verify in 3D
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-200 leading-snug italic">&ldquo;{cl.claim}&rdquo;</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setClaimAnswers((prev) => ({ ...prev, [cl.id]: 'Supported' }))}
                      className={`py-1.5 rounded-md text-[11px] font-bold border ${
                        userChoice === 'Supported'
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-[var(--surface-elevated)] border-emerald-500/20 text-slate-300'
                      }`}
                    >
                      Supported
                    </button>
                    <button
                      type="button"
                      onClick={() => setClaimAnswers((prev) => ({ ...prev, [cl.id]: 'Refuted' }))}
                      className={`py-1.5 rounded-md text-[11px] font-bold border ${
                        userChoice === 'Refuted'
                          ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                          : 'bg-[var(--surface-elevated)] border-emerald-500/20 text-slate-300'
                      }`}
                    >
                      Refuted
                    </button>
                  </div>
                  {answered && (
                    <div className={`rounded-md p-2 text-[10.5px] leading-snug border ${isCorrect ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200' : 'bg-rose-950/50 border-rose-500/40 text-rose-200'}`}>
                      <div className="flex items-center gap-1 font-bold mb-0.5">
                        {isCorrect ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                        <span>{isCorrect ? 'Evidence Verified!' : 'Check Orbital Laws:'}</span>
                      </div>
                      {cl.evidenceExplanation}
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
