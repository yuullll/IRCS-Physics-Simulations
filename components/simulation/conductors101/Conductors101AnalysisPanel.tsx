'use client';

import React, { useState } from 'react';
import { BarChart3, CheckCircle2, Compass, GitCompare, Scale, ShieldCheck, XCircle } from 'lucide-react';
import {
  CLAIM_CARDS_101,
  Conductors101Evaluation,
  Conductors101Params,
  LAW_CHALLENGES_101,
  ProfileSample101,
} from '@/lib/physics/conductors-10-1';

export type AnalysisTab101 = 'charts' | 'compare' | 'law' | 'claims';

interface Conductors101AnalysisPanelProps {
  params: Conductors101Params;
  evaluation: Conductors101Evaluation;
  activeTab: AnalysisTab101;
  onTabChange: (tab: AnalysisTab101) => void;
  onApplyPreset: (patch: Partial<Conductors101Params>, note: string) => void;
}

function buildPolyline(
  samples: ProfileSample101[],
  getY: (s: ProfileSample101) => number,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  w: number,
  h: number,
  padX: number,
  padY: number,
): string {
  const xSpan = Math.max(1e-6, xMax - xMin);
  const ySpan = Math.max(1e-6, yMax - yMin);
  return samples
    .map(s => {
      const px = padX + ((s.xM - xMin) / xSpan) * (w - padX * 2);
      const py = h - padY - ((getY(s) - yMin) / ySpan) * (h - padY * 2);
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(' ');
}

export const Conductors101AnalysisPanel: React.FC<Conductors101AnalysisPanelProps> = ({
  params,
  evaluation,
  activeTab,
  onTabChange,
  onApplyPreset,
}) => {
  // Skill 3.B interactive law-application quiz answers
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  // Skill 3.C claim reveal toggles
  const [revealedClaims, setRevealedClaims] = useState<Record<string, boolean>>({});

  const toggleClaim = (id: string) => {
    setRevealedClaims(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Select active profile samples for Skill 1.A charts
  const activeProfile: ProfileSample101[] =
    params.mode === 'equilibrium_relaxation'
      ? evaluation.equilibrium.profile
      : params.mode === 'external_polarization'
      ? evaluation.polarization.axialProfile
      : evaluation.shielding.profile;

  const xMin = activeProfile[0]?.xM ?? 0;
  const xMax = activeProfile[activeProfile.length - 1]?.xM ?? 2.4;
  const maxE = Math.max(10, ...activeProfile.map(s => s.eMagKVPerM)) * 1.1;
  const minV = Math.min(-5, ...activeProfile.map(s => s.vKV));
  const maxV = Math.max(5, ...activeProfile.map(s => s.vKV));
  const vPad = Math.max(2, (maxV - minV) * 0.12);

  const svgW = 296;
  const svgH = 104;
  const padX = 28;
  const padY = 14;

  const eLine = buildPolyline(activeProfile, s => s.eMagKVPerM, xMin, xMax, 0, maxE, svgW, svgH, padX, padY);
  const vLine = buildPolyline(
    activeProfile,
    s => s.vKV,
    xMin,
    xMax,
    minV - vPad,
    maxV + vPad,
    svgW,
    svgH,
    padX,
    padY,
  );

  const markerX =
    params.mode === 'equilibrium_relaxation'
      ? evaluation.equilibrium.probeRM
      : params.mode === 'faraday_shielding'
      ? evaluation.shielding.probeRM
      : 0;
  const markerPx = padX + ((markerX - xMin) / Math.max(1e-6, xMax - xMin)) * (svgW - padX * 2);

  return (
    <aside
      aria-label="Topic 10.1 Analysis and AP Skills"
      className="pointer-events-auto fixed top-[74px] right-4 bottom-16 w-[348px] z-20 flex flex-col rounded-2xl bg-[var(--surface-elevated)]/95 border border-sky-400/20 shadow-[0_18px_50px_rgba(2,6,23,0.7)] overflow-hidden"
    >
      {/* 4 Suggested AP Skills Tab Bar: 1.A, 2.C, 3.B, 3.C */}
      <div className="grid grid-cols-4 border-b border-sky-400/15 bg-[var(--surface-canvas)]">
        {(
          [
            { id: 'charts', label: '1.A Charts', icon: BarChart3 },
            { id: 'compare', label: '2.C Compare', icon: GitCompare },
            { id: 'law', label: '3.B Apply', icon: Scale },
            { id: 'claims', label: '3.C Claims', icon: ShieldCheck },
          ] as const
        ).map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-semibold tracking-wide transition-colors border-b-2 whitespace-nowrap ${
                active
                  ? 'border-sky-400 text-sky-200 bg-sky-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Live 3-Metric Telemetry Header */}
      <div className="grid grid-cols-3 gap-2 px-3 py-2.5 border-b border-sky-400/15 bg-[var(--surface-elevated)]/80">
        <div className="rounded-xl bg-[var(--surface-elevated)] border border-emerald-400/25 px-2.5 py-1.5">
          <div className="text-[9px] font-semibold text-emerald-300/90 uppercase tracking-wider">Interior |E|</div>
          <div className="text-xs font-mono tabular-nums font-bold text-emerald-200">
            {evaluation.kpiInteriorEKVPerM.toFixed(2)} kV/m
          </div>
        </div>
        <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/25 px-2.5 py-1.5">
          <div className="text-[9px] font-semibold text-sky-300/90 uppercase tracking-wider">Surface E⊥</div>
          <div className="text-xs font-mono tabular-nums font-bold text-sky-200">
            {evaluation.kpiSurfaceEKVPerM.toFixed(1)} kV/m
          </div>
        </div>
        <div className="rounded-xl bg-[var(--surface-elevated)] border border-amber-400/25 px-2.5 py-1.5">
          <div className="text-[9px] font-semibold text-amber-300/90 uppercase tracking-wider">Potential V</div>
          <div className="text-xs font-mono tabular-nums font-bold text-amber-200">
            {evaluation.kpiPotentialKV >= 0 ? '+' : ''}
            {evaluation.kpiPotentialKV.toFixed(1)} kV
          </div>
        </div>
      </div>

      {/* Scrollable Tab Body */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 text-xs text-slate-200">
        {/* ============================================================== */}
        {/* TAB 1: SKILL 1.A — CHARTS, PROFILES & GAUSS REGION TABLE       */}
        {/* ============================================================== */}
        {activeTab === 'charts' && (
          <>
            {params.mode === 'curvature_density' ? (
              <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                    1.A · Surface |σ(θ)| &amp; Equipotential V
                  </span>
                  <span className="text-[10px] font-mono text-amber-300">V = const</span>
                </div>
                <svg viewBox={`0 0 ${svgW} 118`} className="w-full h-[118px] rounded-lg bg-[var(--surface-canvas)] border border-slate-800">
                  <line x1={padX} y1={102} x2={svgW - padX} y2={102} stroke="#1e293b" strokeWidth="1" />
                  <line x1={padX} y1={14} x2={padX} y2={102} stroke="#1e293b" strokeWidth="1" />
                  {/* Flat constant potential line V(θ) = const */}
                  <line x1={padX} y1={34} x2={svgW - padX} y2={34} stroke="#f59e0b" strokeWidth="1.6" strokeDasharray="4 3" />
                  {/* Curvature σ(θ) curve peaking at θ = 0° (sharp tip) */}
                  <polyline
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2.2"
                    points={evaluation.curvature.angularSamples
                      .map(pt => {
                        const maxSig = Math.max(0.5, Math.abs(evaluation.curvature.tipSigmaMicroCPerM2)) * 1.12;
                        const px = padX + (pt.angleDeg / 180) * (svgW - padX * 2);
                        const py = 100 - (Math.abs(pt.sigmaMicroCPerM2) / maxSig) * 78;
                        return `${px.toFixed(1)},${py.toFixed(1)}`;
                      })
                      .join(' ')}
                  />
                  <text x={padX + 4} y={24} fill="#fbbf24" fontSize="9" fontFamily="monospace">
                    V(θ) = {evaluation.curvature.pearPotentialKV.toFixed(1)} kV (flat)
                  </text>
                  <text x={padX + 4} y={113} fill="#38bdf8" fontSize="8.5" fontFamily="monospace">
                    0° Sharp Tip
                  </text>
                  <text x={svgW - padX - 66} y={113} fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                    180° Blunt
                  </text>
                </svg>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Surface charge density <span className="font-mono text-sky-300">|σ|</span> spikes at small radius of curvature (0° tip), yet <span className="font-mono text-amber-300">V</span> remains perfectly flat along the entire conductor.
                </p>
              </div>
            ) : (
              <>
                <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                      1.A · Electric Field |E| Profile (kV/m)
                    </span>
                    <span className="text-[10px] font-mono text-emerald-300">E_metal = 0</span>
                  </div>
                  <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-[104px] rounded-lg bg-[var(--surface-canvas)] border border-slate-800">
                    <line x1={padX} y1={svgH - padY} x2={svgW - padX} y2={svgH - padY} stroke="#1e293b" strokeWidth="1" />
                    <line x1={padX} y1={padY} x2={padX} y2={svgH - padY} stroke="#1e293b" strokeWidth="1" />
                    <polyline fill="none" stroke="#38bdf8" strokeWidth="2.1" points={eLine} />
                    {(params.mode === 'equilibrium_relaxation' || params.mode === 'faraday_shielding') && (
                      <line
                        x1={markerPx}
                        y1={padY}
                        x2={markerPx}
                        y2={svgH - padY}
                        stroke="#10b981"
                        strokeWidth="1.4"
                        strokeDasharray="3 2"
                      />
                    )}
                    <text x={4} y={20} fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                      {maxE.toFixed(0)}
                    </text>
                    <text x={14} y={svgH - padY + 2} fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                      0
                    </text>
                    <text x={svgW / 2 - 20} y={svgH - 2} fill="#7dd3fc" fontSize="8.5" fontFamily="monospace">
                      {params.mode === 'external_polarization' ? 'x (m)' : 'radius r (m)'}
                    </text>
                  </svg>
                </div>

                <div className="rounded-xl bg-[var(--surface-elevated)] border border-amber-400/20 p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      1.A · Electric Potential V Profile (kV)
                    </span>
                    <span className="text-[10px] font-mono text-amber-200">Equipotential Flat</span>
                  </div>
                  <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-[104px] rounded-lg bg-[var(--surface-canvas)] border border-slate-800">
                    <line x1={padX} y1={svgH - padY} x2={svgW - padX} y2={svgH - padY} stroke="#1e293b" strokeWidth="1" />
                    <line x1={padX} y1={padY} x2={padX} y2={svgH - padY} stroke="#1e293b" strokeWidth="1" />
                    <polyline fill="none" stroke="#f59e0b" strokeWidth="2.1" points={vLine} />
                    {(params.mode === 'equilibrium_relaxation' || params.mode === 'faraday_shielding') && (
                      <line
                        x1={markerPx}
                        y1={padY}
                        x2={markerPx}
                        y2={svgH - padY}
                        stroke="#10b981"
                        strokeWidth="1.4"
                        strokeDasharray="3 2"
                      />
                    )}
                    <text x={4} y={20} fill="#fbbf24" fontSize="8.5" fontFamily="monospace">
                      {maxV.toFixed(0)}
                    </text>
                    <text x={4} y={svgH - padY + 2} fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                      {minV.toFixed(0)}
                    </text>
                  </svg>
                </div>
              </>
            )}

            {/* Region Summary Table */}
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-2">
                1.A · Electrostatic Equilibrium State Table
              </div>
              <div className="grid grid-cols-[88px_76px_1fr] text-[10px] text-slate-400 pb-1 border-b border-slate-800">
                <span>Region</span>
                <span className="text-right">Field |E|</span>
                <span className="text-right">Potential / Charge</span>
              </div>
              {params.mode === 'faraday_shielding' ? (
                <div className="divide-y divide-slate-800/80 font-mono tabular-nums text-[10px]">
                  <div className="grid grid-cols-[88px_76px_1fr] py-1.5">
                    <span className="font-sans text-slate-300">Cavity (r&lt;a)</span>
                    <span className="text-right text-amber-300">
                      {Math.abs(evaluation.shielding.cavityQMicroC) < 0.05 ? '0.00' : 'k|q_c|/r²'}
                    </span>
                    <span className="text-right text-sky-300">q_c={evaluation.shielding.cavityQMicroC.toFixed(1)} μC</span>
                  </div>
                  <div className="grid grid-cols-[88px_76px_1fr] py-1.5 bg-emerald-500/5">
                    <span className="font-sans text-emerald-300 font-semibold">Metal (a&lt;r&lt;b)</span>
                    <span className="text-right text-emerald-300 font-bold">0.00 kV/m</span>
                    <span className="text-right text-emerald-200">q_in={evaluation.shielding.qInnerWallMicroC.toFixed(1)} μC</span>
                  </div>
                  <div className="grid grid-cols-[88px_76px_1fr] py-1.5">
                    <span className="font-sans text-slate-300">Outer (r&gt;b)</span>
                    <span className="text-right text-sky-300">E_out+E_ext</span>
                    <span className="text-right text-rose-300">q_out={evaluation.shielding.qOuterWallMicroC.toFixed(1)} μC</span>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-slate-800/80 font-mono tabular-nums text-[10px]">
                  <div className="grid grid-cols-[88px_76px_1fr] py-1.5 bg-emerald-500/5">
                    <span className="font-sans text-emerald-300 font-semibold">Interior Bulk</span>
                    <span className="text-right text-emerald-300 font-bold">
                      {evaluation.kpiInteriorEKVPerM.toFixed(2)} kV/m
                    </span>
                    <span className="text-right text-amber-200">
                      V={evaluation.kpiPotentialKV >= 0 ? '+' : ''}
                      {evaluation.kpiPotentialKV.toFixed(1)} kV
                    </span>
                  </div>
                  <div className="grid grid-cols-[88px_76px_1fr] py-1.5">
                    <span className="font-sans text-slate-300">Outer Surface</span>
                    <span className="text-right text-sky-300">{evaluation.kpiSurfaceEKVPerM.toFixed(1)} kV/m</span>
                    <span className="text-right text-rose-300 whitespace-nowrap">
                      σ={evaluation.kpiSurfaceSigma >= 0 ? '+' : ''}
                      {evaluation.kpiSurfaceSigma.toFixed(2)} μC/m²
                    </span>
                  </div>
                  <div className="grid grid-cols-[88px_76px_1fr] py-1.5">
                    <span className="font-sans text-slate-300">Boundary Law</span>
                    <span className="text-right text-sky-200">E∥ = 0</span>
                    <span className="text-right text-sky-200">E⊥ = |σ|/ε₀</span>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* ============================================================== */}
        {/* TAB 2: SKILL 2.C — LOCATION & SCENARIO COMPARISON MATRIX       */}
        {/* ============================================================== */}
        {activeTab === 'compare' && (
          <div className="space-y-2.5">
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                2.C · Quantitative Location Comparison
              </div>
              <div className="text-[11px] font-semibold text-slate-100 mt-1">
                {evaluation.comparisonHeading}
              </div>
            </div>

            {evaluation.comparisonRows.map(row => (
              <div
                key={row.quantity}
                className="rounded-xl bg-[var(--surface-elevated)] border border-slate-700/60 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-100">
                    {row.quantity} <span className="font-mono text-sky-300">({row.symbol})</span>
                  </span>
                  <span className="text-[10px] font-mono font-semibold text-amber-300 bg-amber-500/10 border border-amber-400/30 rounded-md px-1.5 py-0.5">
                    {row.relation}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-[var(--surface-elevated)] border border-slate-800 px-2.5 py-1.5">
                    <div className="text-[9.5px] text-slate-400">{row.locALabel}</div>
                    <div className="text-xs font-mono tabular-nums font-bold text-sky-200 mt-0.5">
                      {row.locAValue}
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-elevated)] border border-slate-800 px-2.5 py-1.5">
                    <div className="text-[9.5px] text-slate-400">{row.locBLabel}</div>
                    <div className="text-xs font-mono tabular-nums font-bold text-rose-200 mt-0.5">
                      {row.locBValue}
                    </div>
                  </div>
                </div>
                <div className="text-[10.5px] text-slate-400 leading-snug">{row.lawNote}</div>
              </div>
            ))}
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 3: SKILL 3.B — APPLY PHYSICAL LAWS TO MAKE A CLAIM         */}
        {/* ============================================================== */}
        {activeTab === 'law' && (
          <div className="space-y-3">
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                3.B · Apply Conductor Laws to Make a Claim
              </div>
              <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                Apply equipotential equilibrium (<span className="font-mono text-amber-300">V = const</span>), zero interior field (<span className="font-mono text-emerald-300">E_in = 0</span>), and Gauss’s Law to predict each AP scenario, then load it in 3D.
              </p>
            </div>

            {LAW_CHALLENGES_101.map(ch => {
              const picked = selectedAnswers[ch.id];
              const isAnswered = picked !== undefined;
              const isCorrect = picked === ch.correctIndex;
              return (
                <div
                  key={ch.id}
                  className="rounded-xl bg-[var(--surface-elevated)] border border-slate-700/60 p-3 space-y-2"
                >
                  <div className="text-[10px] font-mono text-sky-300">{ch.principleTag}</div>
                  <p className="text-[11px] text-slate-100 leading-relaxed">{ch.prompt}</p>
                  <div className="space-y-1.5">
                    {ch.options.map((opt, idx) => {
                      const active = picked === idx;
                      const showRight = isAnswered && idx === ch.correctIndex;
                      const showWrong = active && !isCorrect;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setSelectedAnswers(prev => ({ ...prev, [ch.id]: idx }))}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[10.5px] leading-snug transition-colors ${
                            showRight
                              ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200'
                              : showWrong
                              ? 'bg-rose-500/15 border-rose-400/60 text-rose-200'
                              : active
                              ? 'bg-sky-500/15 border-sky-400/60 text-sky-100'
                              : 'bg-[var(--surface-elevated)] border-slate-800 text-slate-300 hover:border-sky-400/40'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {isAnswered && (
                    <div
                      className={`rounded-lg px-2.5 py-2 text-[10.5px] leading-relaxed border ${
                        isCorrect
                          ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
                          : 'bg-amber-500/10 border-amber-400/30 text-amber-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold mb-0.5">
                        {isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        )}
                        <span>{isCorrect ? 'Correct AP Derivation' : 'Re-check Conductor Principle'}</span>
                      </div>
                      {ch.explanation}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => onApplyPreset(ch.presetPatch, `Loaded 3.B scenario: ${ch.principleTag}`)}
                    className="w-full py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-[10.5px] font-semibold text-sky-200 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>Load Scenario in 3D Lab</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 4: SKILL 3.C — JUSTIFY CLAIMS WITH PHYSICAL EVIDENCE       */}
        {/* ============================================================== */}
        {activeTab === 'claims' && (
          <div className="space-y-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
              3.C · Justify AP Claims Using 3D Evidence &amp; Laws
            </div>
            {CLAIM_CARDS_101.map(card => {
              const revealed = !!revealedClaims[card.id];
              return (
                <div
                  key={card.id}
                  className="rounded-xl bg-[var(--surface-elevated)] border border-slate-700/60 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-sky-300">{card.ekTag}</span>
                    {revealed && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                          card.verdict === 'TRUE'
                            ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                            : 'bg-rose-500/15 border-rose-400/50 text-rose-300'
                        }`}
                      >
                        {card.verdict}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-100 leading-relaxed">“{card.statement}”</p>
                  {revealed && (
                    <div className="rounded-lg bg-[var(--surface-elevated)] border border-sky-400/20 p-2.5 text-[10.5px] text-slate-200 leading-relaxed">
                      {card.evidence}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onApplyPreset(card.presetPatch, `Loaded 3.C evidence scene: ${card.ekTag}`)}
                      className="py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-[10.5px] font-semibold text-sky-200 transition-colors"
                    >
                      Test in 3D Lab
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleClaim(card.id)}
                      className="py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-600/50 text-[10.5px] font-semibold text-slate-200 transition-colors"
                    >
                      {revealed ? 'Hide Evidence' : 'Reveal Verdict'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};

export default Conductors101AnalysisPanel;
