'use client';

import React, { useState } from 'react';
import {
  Activity,
  Compass,
  FlaskConical,
  GitCompare,
  LineChart,
  Scale,
} from 'lucide-react';
import {
  DERIVATIONS_122,
  EXPERIMENTS_122,
  SKILL_122_QUESTIONS,
  type Derivation122Id,
  type Experiment122Id,
  type Mag122ComputedState,
  type Mag122Params,
} from '@/lib/physics/mag-12-2';

export interface Mag122AnalysisPanelProps {
  params: Mag122Params;
  result: Mag122ComputedState;
  onUpdateParam: <K extends keyof Mag122Params>(key: K, value: Mag122Params[K]) => void;
  onApplyPreset: (preset: Partial<Mag122Params>) => void;
}

type SkillTabId = '1B' | '2A' | '2C' | '3A' | '3B';

export function Mag122AnalysisPanel({
  params,
  result,
  onUpdateParam,
  onApplyPreset,
}: Mag122AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<SkillTabId>('1B');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});

  const pickAnswer = (qId: string, idx: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [qId]: idx }));
  };

  const renderQuestions = (skill: '2.A' | '3.A' | '3.B') => {
    const qs = SKILL_122_QUESTIONS.filter((q) => q.skill === skill);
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

  // --- Skill 1.B Quantitative SVG Graphs ---
  const gw = 308;
  const gh = 114;

  // Mode 1: B vs phi & B vs r
  const mc = result.movingCharge;
  const bMaxPlot = Math.max(0.1, mc.bMaxAtR_MicroT * 1.12);
  const mapPhiX = (deg: number) => 34 + (deg / 180) * (gw - 48);
  const mapPhiY = (b: number) => gh - 20 - (b / bMaxPlot) * (gh - 32);
  const phiPath = mc.angleCurve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${mapPhiX(pt.angleDeg).toFixed(1)} ${mapPhiY(pt.bMicroT).toFixed(1)}`)
    .join(' ');

  // Mode 2: Radius r vs speed v (cm vs 10^5 m/s)
  const orb = result.orbit;
  const maxRCm = Math.max(1, ...orb.radiusVsSpeedCurve.map((p) => Math.max(p.rA_cm, p.rB_cm))) * 1.1;
  const mapOrbX = (v5: number) => 36 + ((v5 - 5) / 35) * (gw - 50);
  const mapOrbY = (rCm: number) => gh - 20 - (Math.min(rCm, maxRCm) / maxRCm) * (gh - 32);
  const orbAPath = orb.radiusVsSpeedCurve
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapOrbX(p.v10e5).toFixed(1)} ${mapOrbY(p.rA_cm).toFixed(1)}`)
    .join(' ');
  const orbBPath = orb.radiusVsSpeedCurve
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapOrbX(p.v10e5).toFixed(1)} ${mapOrbY(p.rB_cm).toFixed(1)}`)
    .join(' ');

  // Mode 3: Selector Exit Deflection vs Speed
  const ceb = result.crossedEB;
  const selCy = gh / 2;
  const mapSelX = (v5: number) => 32 + ((v5 - 5) / 35) * (gw - 46);
  const mapSelY = (yCm: number) => selCy - (Math.max(-6, Math.min(6, yCm)) / 6.5) * (gh * 0.4);
  const selPath = ceb.deflectionVsSpeed
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapSelX(p.v10e5).toFixed(1)} ${mapSelY(p.exitYCm).toFixed(1)}`)
    .join(' ');

  // Mode 4: Signed Hall Voltage vs B_perp
  const h = result.hall;
  const maxHMv = Math.max(0.01, ...h.vHallVsBCurve.map((p) => Math.abs(p.vHallMv))) * 1.18;
  const hallCy = gh / 2;
  const mapHX = (b: number) => 38 + (b / 1.5) * (gw - 52);
  const mapHY = (mv: number) => hallCy - (mv / maxHMv) * (gh * 0.4);
  const hallPath = h.vHallVsBCurve
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapHX(p.bPerpT).toFixed(1)} ${mapHY(p.vHallMv).toFixed(1)}`)
    .join(' ');

  const activeDeriv = DERIVATIONS_122[params.derivationId];
  const activeExp = EXPERIMENTS_122[params.experimentId];

  return (
    <aside
      aria-label="Topic 12.2 AP Physics C Skills Analysis Panel"
      className="fixed right-4 top-[68px] bottom-14 w-[360px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden text-slate-100"
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-sky-500/20 bg-[var(--surface-elevated)] flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-sky-400" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-sky-200">
            AP Skills Analysis (12.2)
          </span>
        </div>
        <span className="text-[9.5px] font-mono text-sky-300/80">1.B·2.A·2.C·3.A·3.B</span>
      </div>

      {/* Exact 5 CED Suggested Skill Tabs */}
      <div className="grid grid-cols-5 gap-1 p-1.5 border-b border-sky-500/20 bg-[var(--surface-elevated)]">
        {[
          { id: '1B' as const, label: '1.B', icon: <LineChart className="w-3 h-3" /> },
          { id: '2A' as const, label: '2.A', icon: <Compass className="w-3 h-3" /> },
          { id: '2C' as const, label: '2.C', icon: <GitCompare className="w-3 h-3" /> },
          { id: '3A' as const, label: '3.A', icon: <FlaskConical className="w-3 h-3" /> },
          { id: '3B' as const, label: '3.B', icon: <Scale className="w-3 h-3" /> },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[10.5px] font-bold border transition-colors ${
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
        {/* SKILL 1.B: Quantitative Graphs with Scales & Units               */}
        {/* ================================================================ */}
        {activeTab === '1B' && (
          <>
            {params.mode === 'moving_charge_field' && (
              <>
                <div className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-1">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="font-bold text-sky-300">|B⃗(φ)| vs. Angle φ</span>
                    <span className="font-mono text-[9.5px] text-emerald-300">Peak at 90° (v ⊥ r)</span>
                  </div>
                  <svg viewBox={`0 0 ${gw} ${gh}`} className="w-full h-[112px] overflow-visible">
                    <line x1="34" y1={gh - 20} x2={gw - 12} y2={gh - 20} stroke="#475569" strokeWidth="1" />
                    <line x1="34" y1="10" x2="34" y2={gh - 20} stroke="#475569" strokeWidth="1" />
                    <path d={phiPath} fill="none" stroke="#34d399" strokeWidth="2.1" />
                    <circle cx={mapPhiX(params.probeAngleDeg)} cy={mapPhiY(mc.bMagMicroT)} r="4.5" fill="#fbbf24" stroke="#fff" strokeWidth="1.3" />
                    <text x="30" y="16" textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">{bMaxPlot.toFixed(1)}µT</text>
                    <text x="30" y={gh - 18} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">0</text>
                    <text x={mapPhiX(90)} y={gh - 7} textAnchor="middle" fill="#34d399" fontSize="8" fontFamily="monospace">90°</text>
                    <text x={mapPhiX(180)} y={gh - 7} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">180°</text>
                  </svg>
                  <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                    <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-sky-500/15">
                      <div className="text-slate-400 font-sans">Orthogonality Proof</div>
                      <div className="text-emerald-300 font-bold">B·v = 0, B·r = 0 ✓</div>
                    </div>
                    <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-amber-500/15">
                      <div className="text-slate-400 font-sans">RHR Direction</div>
                      <div className="text-amber-300 font-bold">{mc.directionLabel}</div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {params.mode === 'lorentz_orbit' && (
              <div className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-1.5">
                <div className="flex justify-between text-[10.5px]">
                  <span className="font-bold text-sky-300">Cyclotron Radius r(v) vs. Speed</span>
                  <span className="font-mono text-[9.5px] text-amber-300">r = mv / (|q|B)</span>
                </div>
                <svg viewBox={`0 0 ${gw} ${gh}`} className="w-full h-[112px] overflow-visible">
                  <line x1="36" y1={gh - 20} x2={gw - 12} y2={gh - 20} stroke="#475569" strokeWidth="1" />
                  <line x1="36" y1="10" x2="36" y2={gh - 20} stroke="#475569" strokeWidth="1" />
                  <path d={orbAPath} fill="none" stroke={orb.primary.species.accentHex} strokeWidth="2.1" />
                  {params.showCompareParticle && (
                    <path d={orbBPath} fill="none" stroke={orb.secondary.species.accentHex} strokeWidth="1.9" strokeDasharray="4 2.5" />
                  )}
                  <circle
                    cx={mapOrbX(params.orbitSpeed10e5MS)}
                    cy={mapOrbY((orb.primary.radiusM ?? 0) * 100)}
                    r="4.2"
                    fill="#fff"
                    stroke={orb.primary.species.accentHex}
                    strokeWidth="1.5"
                  />
                  <text x="32" y="16" textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">{maxRCm.toFixed(0)}cm</text>
                  <text x="32" y={gh - 18} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">0</text>
                  <text x={gw - 12} y={gh - 6} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">40×10⁵ m/s</text>
                </svg>
                <div className="p-2 rounded bg-[var(--surface-elevated)] border border-emerald-500/25 font-mono text-[10px] flex justify-between">
                  <span className="text-slate-300">Magnetic Power P = F_B · v:</span>
                  <span className="text-emerald-300 font-bold">0.00 W (K = {orb.primary.kineticEnergyKeV.toFixed(1)} keV CONST)</span>
                </div>
              </div>
            )}

            {params.mode === 'crossed_eb_selector' && (
              <div className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-1.5">
                <div className="flex justify-between text-[10.5px]">
                  <span className="font-bold text-sky-300">Selector Exit y_exit vs. Speed v</span>
                  <span className="font-mono text-[9.5px] text-emerald-300">Zero at E/B</span>
                </div>
                <svg viewBox={`0 0 ${gw} ${gh}`} className="w-full h-[112px] overflow-visible">
                  <line x1="32" y1={selCy} x2={gw - 12} y2={selCy} stroke="#475569" strokeWidth="1" strokeDasharray="3 2" />
                  <line x1="32" y1="10" x2="32" y2={gh - 10} stroke="#475569" strokeWidth="1" />
                  <path d={selPath} fill="none" stroke="#38bdf8" strokeWidth="2.1" />
                  <circle
                    cx={mapSelX(params.selectorLaunchSpeed10e5MS)}
                    cy={mapSelY(ceb.exitYM * 100)}
                    r="4.5"
                    fill={ceb.passesSlit ? '#34d399' : '#fb7185'}
                    stroke="#fff"
                    strokeWidth="1.3"
                  />
                  <text x="28" y="16" textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">+6cm</text>
                  <text x="28" y={gh - 8} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">−6cm</text>
                  <text x={gw - 12} y={selCy - 4} textAnchor="end" fill="#34d399" fontSize="8" fontFamily="monospace">v_sel = {(ceb.vSelectedMS / 1e5).toFixed(1)}×10⁵</text>
                </svg>
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                  <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-cyan-500/20">
                    <div className="text-slate-400 font-sans">Electric F_E,y</div>
                    <div className="text-cyan-300 font-bold">{(ceb.fElectricYN * 1e14).toFixed(2)}×10⁻¹⁴ N</div>
                  </div>
                  <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-rose-500/20">
                    <div className="text-slate-400 font-sans">Magnetic F_B,y</div>
                    <div className="text-rose-300 font-bold">{(ceb.fMagneticYN * 1e14).toFixed(2)}×10⁻¹⁴ N</div>
                  </div>
                </div>
              </div>
            )}

            {params.mode === 'hall_effect' && (
              <div className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-1.5">
                <div className="flex justify-between text-[10.5px]">
                  <span className="font-bold text-sky-300">Signed ΔV_H vs. B_⊥ (Calibration)</span>
                  <span className="font-mono text-[9.5px] text-amber-300">{h.deltaVHallDisplay}</span>
                </div>
                <svg viewBox={`0 0 ${gw} ${gh}`} className="w-full h-[112px] overflow-visible">
                  <line x1="38" y1={hallCy} x2={gw - 12} y2={hallCy} stroke="#475569" strokeWidth="1" />
                  <line x1="38" y1="10" x2="38" y2={gh - 10} stroke="#475569" strokeWidth="1" />
                  <path
                    d={hallPath}
                    fill="none"
                    stroke={h.material.carrierSign > 0 ? '#fb7185' : '#22d3ee'}
                    strokeWidth="2.1"
                  />
                  <circle
                    cx={mapHX(h.bPerpT)}
                    cy={mapHY(h.deltaVHallVolts * 1e3)}
                    r="4.5"
                    fill="#fbbf24"
                    stroke="#fff"
                    strokeWidth="1.3"
                  />
                  <text x="34" y="16" textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">+{maxHMv.toFixed(2)}</text>
                  <text x="34" y={gh - 8} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">−{maxHMv.toFixed(2)}</text>
                  <text x={gw - 12} y={hallCy - 4} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">1.5 T</text>
                </svg>
                <div className="text-[10.5px] text-sky-200/85 leading-snug">
                  Slope sign directly identifies carrier polarity: <span className="text-cyan-300 font-bold">negative slope</span> for electrons vs. <span className="text-rose-300 font-bold">positive slope</span> for holes!
                </div>
              </div>
            )}
          </>
        )}

        {/* ================================================================ */}
        {/* SKILL 2.A: Symbolic Derivations                                  */}
        {/* ================================================================ */}
        {activeTab === '2A' && (
          <>
            <div className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-2">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
                CED Topic 12.2 Symbolic Derivations
              </div>
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    { id: 'moving_charge_b', label: 'Moving q B⃗' },
                    { id: 'cyclotron_orbit', label: 'Cyclotron r, T' },
                    { id: 'velocity_selector', label: 'Selector E/B' },
                    { id: 'hall_voltage', label: 'Hall ΔV_H' },
                  ] as Array<{ id: Derivation122Id; label: string }>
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
                {activeDeriv.steps.map((st) => (
                  <div key={st.label} className="p-2 rounded bg-[var(--surface-elevated)] border border-sky-500/15 space-y-0.5">
                    <div className="text-[10px] font-bold text-sky-300">{st.label}</div>
                    <div className="font-mono text-[10.5px] text-amber-200">{st.math}</div>
                    <div className="text-[10px] text-slate-400">{st.note}</div>
                  </div>
                ))}
              </div>

              <div className="p-1.5 rounded bg-sky-500/20 border border-sky-400/45 font-mono text-[10.5px] font-bold text-sky-100 text-center">
                {activeDeriv.finalResult}
              </div>
            </div>

            {renderQuestions('2.A')}
          </>
        )}

        {/* ================================================================ */}
        {/* SKILL 2.C: Compare Physical Quantities Across Scenarios          */}
        {/* ================================================================ */}
        {activeTab === '2C' && (
          <>
            {/* Particle A vs Particle B Lorentz Orbit Comparison */}
            <div className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-2">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
                1. Compare Two Particles in Identical B-Field
              </div>
              <table className="w-full text-[10px] font-mono border-collapse">
                <thead>
                  <tr className="text-slate-400 border-b border-sky-500/20">
                    <th className="py-1 text-left font-sans">Quantity</th>
                    <th className="py-1 text-right text-rose-300">{orb.primary.species.symbol}</th>
                    <th className="py-1 text-right text-emerald-300">{orb.secondary.species.symbol}</th>
                    <th className="py-1 text-right text-amber-300">B / A</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-500/10">
                  <tr>
                    <td className="py-1 text-slate-300">Radius r (cm)</td>
                    <td className="py-1 text-right">{orb.primary.radiusM ? (orb.primary.radiusM * 100).toFixed(2) : '∞'}</td>
                    <td className="py-1 text-right">{orb.secondary.radiusM ? (orb.secondary.radiusM * 100).toFixed(2) : '∞'}</td>
                    <td className="py-1 text-right text-amber-200">{orb.radiusRatioBtoA ? `${orb.radiusRatioBtoA.toFixed(2)}×` : '—'}</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-300">Period T (ns)</td>
                    <td className="py-1 text-right">{orb.primary.periodNs ? orb.primary.periodNs.toFixed(1) : '—'}</td>
                    <td className="py-1 text-right">{orb.secondary.periodNs ? orb.secondary.periodNs.toFixed(1) : '—'}</td>
                    <td className="py-1 text-right text-amber-200">{orb.periodRatioBtoA ? `${orb.periodRatioBtoA.toFixed(2)}×` : '—'}</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-300">Sense</td>
                    <td className="py-1 text-right">{orb.primary.rotationSense}</td>
                    <td className="py-1 text-right">{orb.secondary.rotationSense}</td>
                    <td className="py-1 text-right text-sky-300">
                      {orb.primary.rotationSense === orb.secondary.rotationSense ? 'Same' : 'Opp!'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Hall Effect Electrons vs Holes Comparison */}
            <div className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-2">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-amber-300">
                2. Hall Effect: Electrons (e⁻) vs. Holes (+) for Same +x Current I
              </div>
              <table className="w-full text-[10px] border-collapse">
                <thead>
                  <tr className="text-slate-400 border-b border-sky-500/20">
                    <th className="py-1 text-left">Property</th>
                    <th className="py-1 text-center text-cyan-300">Electrons (−e)</th>
                    <th className="py-1 text-center text-rose-300">Holes (+e)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-500/10 font-mono">
                  <tr>
                    <td className="py-1 font-sans text-slate-300">Drift v⃗_d</td>
                    <td className="py-1 text-center text-cyan-200">← Left (−x)</td>
                    <td className="py-1 text-center text-rose-200">→ Right (+x)</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-sans text-slate-300">Mag Force F⃗_B</td>
                    <td className="py-1 text-center text-emerald-300">↑ Top (+y)</td>
                    <td className="py-1 text-center text-emerald-300">↑ Top (+y)</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-sans text-slate-300">Top Edge Charge</td>
                    <td className="py-1 text-center text-cyan-300 font-bold">Negative (−)</td>
                    <td className="py-1 text-center text-rose-300 font-bold">Positive (+)</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-sans text-slate-300">V_top − V_bot</td>
                    <td className="py-1 text-center text-cyan-300 font-bold">&lt; 0</td>
                    <td className="py-1 text-center text-rose-300 font-bold">&gt; 0</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* ================================================================ */}
        {/* SKILL 3.A: Experimental Procedures                               */}
        {/* ================================================================ */}
        {activeTab === '3A' && (
          <>
            <div className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-2">
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    { id: 'hall_carrier_lab', label: 'Hall Carrier Lab' },
                    { id: 'mass_spec_qm_lab', label: 'Mass Spec q/m' },
                  ] as Array<{ id: Experiment122Id; label: string }>
                ).map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => onUpdateParam('experimentId', ex.id)}
                    className={`py-1 px-2 rounded-md border text-[10px] font-bold ${
                      params.experimentId === ex.id
                        ? 'bg-sky-500/25 border-sky-400 text-sky-50'
                        : 'bg-[var(--surface-elevated)] border-sky-500/20 text-slate-400'
                    }`}
                  >
                    {ex.label}
                  </button>
                ))}
              </div>

              <div className="text-[11px] font-bold text-sky-200">{activeExp.title}</div>
              <p className="text-[10.5px] text-slate-300 leading-snug">{activeExp.question}</p>

              <div className="p-2 rounded bg-[var(--surface-elevated)] border border-sky-500/20 font-mono text-[10px] text-amber-200 text-center">
                {activeExp.linearLaw}
              </div>

              <div className="space-y-1">
                {activeExp.steps.map((st, idx) => (
                  <div key={st} className="text-[10.5px] text-slate-200 leading-snug pl-2 border-l-2 border-sky-500/40">
                    <span className="font-mono text-sky-300 font-bold mr-1">{idx + 1}.</span>
                    {st}
                  </div>
                ))}
              </div>

              <div className="p-2 rounded bg-sky-500/15 border border-sky-400/35 text-[10px] text-sky-100">
                <span className="font-bold text-sky-300">Analysis: </span>
                {activeExp.slopeMeaning}
              </div>
            </div>

            {renderQuestions('3.A')}
          </>
        )}

        {/* ================================================================ */}
        {/* SKILL 3.B: Apply Laws & Models to Make Claims                    */}
        {/* ================================================================ */}
        {activeTab === '3B' && (
          <>
            <div className="rounded-lg border border-sky-500/25 bg-[var(--surface-elevated)] p-2.5 space-y-1.5 text-[10.5px]">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
                Core Topic 12.2 Physical Laws
              </div>
              <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-sky-500/15">
                <span className="text-sky-300 font-bold">Moving Charge Source (12.2.A):</span>{' '}
                B⃗ ∝ q(v⃗ × r̂)/r² peaks when v⃗ ⊥ r⃗ and vanishes along the velocity axis.
              </div>
              <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-sky-500/15">
                <span className="text-amber-300 font-bold">Lorentz Superposition (12.2.B.1–2):</span>{' '}
                F⃗_B = q(v⃗ × B⃗) does zero work; electric & magnetic forces act independently so v = E/B passes straight through regardless of q or m!
              </div>
            </div>

            {renderQuestions('3.B')}
          </>
        )}
      </div>
    </aside>
  );
}
