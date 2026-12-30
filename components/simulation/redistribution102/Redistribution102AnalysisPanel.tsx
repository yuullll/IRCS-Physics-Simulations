'use client';

import React, { useState } from 'react';
import {
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  GitCompare,
  Play,
  Scale,
  XCircle,
} from 'lucide-react';
import {
  LAW_CHALLENGES_102,
  Redistribution102Evaluation,
  Redistribution102Params,
} from '@/lib/physics/redistribution-10-2';

export type AnalysisTab102 = 'charts' | 'derive' | 'compare' | 'apply';

interface Redistribution102AnalysisPanelProps {
  params: Redistribution102Params;
  evaluation: Redistribution102Evaluation;
  activeTab: AnalysisTab102;
  onTabChange: (tab: AnalysisTab102) => void;
  onLoadPreset: (preset: Partial<Redistribution102Params>) => void;
}

export const Redistribution102AnalysisPanel: React.FC<Redistribution102AnalysisPanelProps> = ({
  params,
  evaluation,
  activeTab,
  onTabChange,
  onLoadPreset,
}) => {
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [revealedSteps, setRevealedSteps] = useState<Record<string, number>>({});

  const svgW = 292;
  const svgH = 104;
  const padX = 28;
  const padY = 14;

  // Mode 1: Q1(t), Q2(t) and V1(t), V2(t) convergence plots
  const ts = evaluation.contact.timeSeries;
  const allQ = ts.flatMap(s => [s.q1MicroC, s.q2MicroC]);
  const minQ = Math.min(-1, ...allQ);
  const maxQ = Math.max(1, ...allQ);
  const qSpan = Math.max(1, maxQ - minQ);

  const allV = ts.flatMap(s => [s.v1KV, s.v2KV]);
  const minV = Math.min(-10, ...allV);
  const maxV = Math.max(10, ...allV);
  const vSpan = Math.max(10, maxV - minV);

  const mapX = (f: number) => padX + f * (svgW - padX * 2);
  const mapYQ = (q: number) => svgH - padY - ((q - minQ) / qSpan) * (svgH - padY * 2);
  const mapYV = (v: number) => svgH - padY - ((v - minV) / vSpan) * (svgH - padY * 2);

  const q1Line = ts.map(s => `${mapX(s.tauFrac).toFixed(1)},${mapYQ(s.q1MicroC).toFixed(1)}`).join(' ');
  const q2Line = ts.map(s => `${mapX(s.tauFrac).toFixed(1)},${mapYQ(s.q2MicroC).toFixed(1)}`).join(' ');
  const v1Line = ts.map(s => `${mapX(s.tauFrac).toFixed(1)},${mapYV(s.v1KV).toFixed(1)}`).join(' ');
  const v2Line = ts.map(s => `${mapX(s.tauFrac).toFixed(1)},${mapYV(s.v2KV).toFixed(1)}`).join(' ');
  const markerX = mapX(evaluation.contact.progressFrac);

  const tabs: { id: AnalysisTab102; label: string; icon: React.ReactNode }[] = [
    { id: 'charts', label: '1.A Charts', icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'derive', label: '2.A Derive', icon: <BookOpenCheck className="w-3.5 h-3.5" /> },
    { id: 'compare', label: '2.C Compare', icon: <GitCompare className="w-3.5 h-3.5" /> },
    { id: 'apply', label: '3.B Apply', icon: <Scale className="w-3.5 h-3.5" /> },
  ];

  const activeDeriv = evaluation.activeDerivation;
  const shownStepCount = revealedSteps[activeDeriv.id] ?? activeDeriv.steps.length;

  return (
    <aside
      aria-label="Topic 10.2 AP Physics Analysis Panel"
      className="pointer-events-auto fixed top-[74px] right-4 bottom-16 w-[348px] z-20 flex flex-col rounded-2xl bg-[var(--surface-elevated)]/95 border border-sky-400/20 shadow-[0_18px_50px_rgba(2,6,23,0.72)] overflow-hidden"
    >
      {/* 4 AP Suggested Skills Tabs: 1.A, 2.A, 2.C, 3.B */}
      <div className="grid grid-cols-4 border-b border-sky-400/15 bg-[var(--surface-canvas)]">
        {tabs.map(t => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onTabChange(t.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-2.5 px-1 text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'text-sky-300 bg-sky-500/15 border-b-2 border-sky-400'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Live 3-KPI Telemetry Strip */}
      <div className="grid grid-cols-3 gap-2 px-3 py-2.5 border-b border-sky-400/15 bg-[var(--surface-elevated)]/80">
        <div className="rounded-xl bg-[var(--surface-elevated)] border border-emerald-400/25 px-2.5 py-1.5 min-w-0">
          <div className="text-[9px] font-semibold text-emerald-300/90 tracking-wider truncate">
            {evaluation.kpiPrimaryLabel}
          </div>
          <div className="text-[11.5px] font-mono tabular-nums font-bold text-emerald-200 truncate">
            {evaluation.kpiPrimaryValue}
          </div>
        </div>
        <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/25 px-2.5 py-1.5 min-w-0">
          <div className="text-[9px] font-semibold text-sky-300/90 tracking-wider truncate">
            {evaluation.kpiSecondaryLabel}
          </div>
          <div className="text-[11.5px] font-mono tabular-nums font-bold text-sky-200 truncate">
            {evaluation.kpiSecondaryValue}
          </div>
        </div>
        <div className="rounded-xl bg-[var(--surface-elevated)] border border-amber-400/25 px-2.5 py-1.5 min-w-0">
          <div className="text-[9px] font-semibold text-amber-300/90 tracking-wider truncate">
            {evaluation.kpiTertiaryLabel}
          </div>
          <div className="text-[11.5px] font-mono tabular-nums font-bold text-amber-200 truncate">
            {evaluation.kpiTertiaryValue}
          </div>
        </div>
      </div>

      {/* Scrollable Tab Body */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3 text-xs text-slate-200">
        {/* ============================================================== */}
        {/* TAB 1: SKILL 1.A — DIAGRAMS, CHARTS & STATE TABLES             */}
        {/* ============================================================== */}
        {activeTab === 'charts' && (
          <>
            {params.mode === 'contact_equipotential' && (
              <>
                <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold tracking-wider text-sky-300">
                      <span className="uppercase">1.A · Potential Convergence</span> V₁(t), V₂(t)
                    </span>
                    <span className="text-[10px] font-mono text-emerald-300">V₁ → V₂</span>
                  </div>
                  <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-[104px] rounded-lg bg-[var(--surface-canvas)] border border-slate-800">
                    <line x1={padX} y1={mapYV(0)} x2={svgW - padX} y2={mapYV(0)} stroke="#1e293b" strokeWidth="1" strokeDasharray="3 3" />
                    <line x1={padX} y1={padY} x2={padX} y2={svgH - padY} stroke="#1e293b" strokeWidth="1" />
                    <polyline fill="none" stroke="#f43f5e" strokeWidth="2.1" points={v1Line} />
                    <polyline fill="none" stroke="#38bdf8" strokeWidth="2.1" points={v2Line} />
                    <line x1={markerX} y1={padY} x2={markerX} y2={svgH - padY} stroke="#10b981" strokeWidth="1.4" strokeDasharray="3 2" />
                    <text x={4} y={19} fill="#94a3b8" fontSize="8.5" fontFamily="monospace">{maxV.toFixed(0)}</text>
                    <text x={4} y={svgH - padY + 2} fill="#94a3b8" fontSize="8.5" fontFamily="monospace">{minV.toFixed(0)}</text>
                    <text x={padX + 4} y={svgH - 2} fill="#fda4af" fontSize="8.5" fontFamily="monospace">V₁ (S₁)</text>
                    <text x={padX + 54} y={svgH - 2} fill="#7dd3fc" fontSize="8.5" fontFamily="monospace">V₂ (S₂)</text>
                    <text x={svgW - padX - 42} y={svgH - 2} fill="#6ee7b7" fontSize="8.5" fontFamily="monospace">t / τ_eq</text>
                  </svg>
                </div>

                <div className="rounded-xl bg-[var(--surface-elevated)] border border-amber-400/20 p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold tracking-wider text-amber-300">
                      <span className="uppercase">1.A · Charge Transfer</span> Q₁(t), Q₂(t) (μC)
                    </span>
                    <span className="text-[10px] font-mono text-amber-200">ΣQ = const</span>
                  </div>
                  <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-[104px] rounded-lg bg-[var(--surface-canvas)] border border-slate-800">
                    <line x1={padX} y1={mapYQ(0)} x2={svgW - padX} y2={mapYQ(0)} stroke="#1e293b" strokeWidth="1" strokeDasharray="3 3" />
                    <line x1={padX} y1={padY} x2={padX} y2={svgH - padY} stroke="#1e293b" strokeWidth="1" />
                    <polyline fill="none" stroke="#f59e0b" strokeWidth="2.1" points={q1Line} />
                    <polyline fill="none" stroke="#34d399" strokeWidth="2.1" points={q2Line} />
                    <line x1={markerX} y1={padY} x2={markerX} y2={svgH - padY} stroke="#10b981" strokeWidth="1.4" strokeDasharray="3 2" />
                    <text x={4} y={19} fill="#fbbf24" fontSize="8.5" fontFamily="monospace">{maxQ.toFixed(0)}</text>
                    <text x={4} y={svgH - padY + 2} fill="#94a3b8" fontSize="8.5" fontFamily="monospace">{minQ.toFixed(0)}</text>
                    <text x={padX + 4} y={svgH - 2} fill="#fcd34d" fontSize="8.5" fontFamily="monospace">Q₁ (μC)</text>
                    <text x={padX + 56} y={svgH - 2} fill="#6ee7b7" fontSize="8.5" fontFamily="monospace">Q₂ (μC)</text>
                  </svg>
                </div>
              </>
            )}

            {params.mode === 'sequential_spheres' && (
              <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold tracking-wider text-sky-300">
                    <span className="uppercase">1.A · Charge by Step</span> (μC)
                  </span>
                  <span className="text-[10px] font-mono text-emerald-300">
                    Step {evaluation.sequential.activeStep}/3
                  </span>
                </div>
                <div className="space-y-2">
                  {[
                    { label: 'Sphere A', val: evaluation.sequential.current.qA, color: 'bg-rose-400' },
                    { label: 'Sphere B', val: evaluation.sequential.current.qB, color: 'bg-sky-400' },
                    { label: 'Sphere C', val: evaluation.sequential.current.qC, color: 'bg-amber-400' },
                  ].map(bar => {
                    const maxAbs = Math.max(4, Math.abs(evaluation.sequential.totalChargeConservedMicroC), 12);
                    const pct = Math.min(100, (Math.abs(bar.val) / maxAbs) * 100);
                    return (
                      <div key={bar.label} className="space-y-0.5">
                        <div className="flex justify-between text-[10.5px] font-mono tabular-nums">
                          <span className="font-sans text-slate-300">{bar.label}</span>
                          <span className="text-slate-100">
                            {bar.val >= 0 ? '+' : ''}
                            {bar.val.toFixed(2)} μC
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                          <div className={`h-full ${bar.color}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {params.mode === 'grounding_induction' && (
              <div className="rounded-xl bg-[var(--surface-elevated)] border border-emerald-400/25 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    1.A · Potential Superposition Balance
                  </span>
                  <span className="text-[10px] font-mono text-emerald-200">V_Earth = 0</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center font-mono tabular-nums">
                  <div className="rounded-lg bg-[var(--surface-canvas)] border border-slate-800 p-2">
                    <div className="text-[9px] text-slate-400 font-sans">V_ext</div>
                    <div className="text-[11px] font-bold text-rose-300">
                      {evaluation.induction.vExternalAtCondKV >= 0 ? '+' : ''}
                      {evaluation.induction.vExternalAtCondKV.toFixed(1)} kV
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] border border-slate-800 p-2">
                    <div className="text-[9px] text-slate-400 font-sans">V_self</div>
                    <div className="text-[11px] font-bold text-sky-300">
                      {evaluation.induction.vSelfAtCondKV >= 0 ? '+' : ''}
                      {evaluation.induction.vSelfAtCondKV.toFixed(1)} kV
                    </div>
                  </div>
                  <div className="rounded-lg bg-emerald-500/10 border border-emerald-400/35 p-2">
                    <div className="text-[9px] text-emerald-300 font-sans">V_total</div>
                    <div className="text-[11px] font-bold text-emerald-200">
                      {evaluation.induction.vConductorTotalKV >= 0 ? '+' : ''}
                      {evaluation.induction.vConductorTotalKV.toFixed(1)} kV
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {evaluation.induction.stageExplanation}
                </p>
              </div>
            )}

            {params.mode === 'concentric_grounding' && (
              <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                    1.A · Concentric Charge Distribution
                  </span>
                  <span className="text-[10px] font-mono text-emerald-300">E_metal = 0</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center font-mono tabular-nums">
                  <div className="rounded-lg bg-[var(--surface-canvas)] border border-slate-800 p-2">
                    <div className="text-[9px] text-slate-400 font-sans">Inner q_a</div>
                    <div className="text-[11px] font-bold text-amber-300">
                      {evaluation.concentric.qInnerFinalMicroC >= 0 ? '+' : ''}
                      {evaluation.concentric.qInnerFinalMicroC.toFixed(2)} μC
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] border border-slate-800 p-2">
                    <div className="text-[9px] text-slate-400 font-sans">Shell Inner</div>
                    <div className="text-[11px] font-bold text-sky-300">
                      {evaluation.concentric.qShellInnerWallMicroC >= 0 ? '+' : ''}
                      {evaluation.concentric.qShellInnerWallMicroC.toFixed(2)} μC
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] border border-slate-800 p-2">
                    <div className="text-[9px] text-slate-400 font-sans">Shell Outer</div>
                    <div className="text-[11px] font-bold text-rose-300">
                      {evaluation.concentric.qShellOuterWallMicroC >= 0 ? '+' : ''}
                      {evaluation.concentric.qShellOuterWallMicroC.toFixed(2)} μC
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Balanced 3-Column Redistribution State Table (full units, zero truncation) */}
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-2">
                1.A · Conductor Equilibrium State Table
              </div>
              <div className="grid grid-cols-[88px_78px_1fr] text-[10px] text-slate-400 pb-1 border-b border-slate-800">
                <span>Conductor</span>
                <span className="text-right">Charge Q</span>
                <span className="text-right">Potential V</span>
              </div>
              {params.mode === 'contact_equipotential' && (
                <div className="divide-y divide-slate-800/80 font-mono tabular-nums text-[10px]">
                  <div className="grid grid-cols-[88px_78px_1fr] py-1.5">
                    <span className="font-sans text-slate-300">Sphere 1</span>
                    <span className="text-right text-rose-300">
                      {evaluation.contact.q1CurrentMicroC >= 0 ? '+' : ''}
                      {evaluation.contact.q1CurrentMicroC.toFixed(2)} μC
                    </span>
                    <span className="text-right text-amber-200 whitespace-nowrap">
                      {evaluation.contact.v1CurrentKV >= 0 ? '+' : ''}
                      {evaluation.contact.v1CurrentKV.toFixed(1)} kV
                    </span>
                  </div>
                  <div className="grid grid-cols-[88px_78px_1fr] py-1.5">
                    <span className="font-sans text-slate-300">Sphere 2</span>
                    <span className="text-right text-sky-300">
                      {evaluation.contact.q2CurrentMicroC >= 0 ? '+' : ''}
                      {evaluation.contact.q2CurrentMicroC.toFixed(2)} μC
                    </span>
                    <span className="text-right text-amber-200 whitespace-nowrap">
                      {evaluation.contact.v2CurrentKV >= 0 ? '+' : ''}
                      {evaluation.contact.v2CurrentKV.toFixed(1)} kV
                    </span>
                  </div>
                  <div className="grid grid-cols-[88px_78px_1fr] py-1.5 bg-emerald-500/5">
                    <span className="font-sans text-emerald-300 font-semibold">Total / Force</span>
                    <span className="text-right text-emerald-300 font-bold">
                      {evaluation.contact.qTotMicroC >= 0 ? '+' : ''}
                      {evaluation.contact.qTotMicroC.toFixed(1)} μC
                    </span>
                    <span className="text-right text-emerald-200 whitespace-nowrap">
                      {Math.abs(evaluation.contact.forceCurrentN * 1000).toFixed(1)} mN
                    </span>
                  </div>
                </div>
              )}

              {params.mode === 'sequential_spheres' && (
                <div className="divide-y divide-slate-800/80 font-mono tabular-nums text-[10px]">
                  {[
                    { name: 'Sphere A', q: evaluation.sequential.current.qA, v: evaluation.sequential.current.vA },
                    { name: 'Sphere B', q: evaluation.sequential.current.qB, v: evaluation.sequential.current.vB },
                    { name: 'Sphere C', q: evaluation.sequential.current.qC, v: evaluation.sequential.current.vC },
                  ].map(row => (
                    <div key={row.name} className="grid grid-cols-[88px_78px_1fr] py-1.5">
                      <span className="font-sans text-slate-300">{row.name}</span>
                      <span className="text-right text-sky-300">
                        {row.q >= 0 ? '+' : ''}
                        {row.q.toFixed(2)} μC
                      </span>
                      <span className="text-right text-amber-200 whitespace-nowrap">
                        {row.v >= 0 ? '+' : ''}
                        {row.v.toFixed(1)} kV
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {params.mode === 'grounding_induction' && (
                <div className="divide-y divide-slate-800/80 font-mono tabular-nums text-[10px]">
                  <div className="grid grid-cols-[88px_78px_1fr] py-1.5">
                    <span className="font-sans text-slate-300">Conductor</span>
                    <span className="text-right text-sky-300">
                      {evaluation.induction.conductorNetQMicroC >= 0 ? '+' : ''}
                      {evaluation.induction.conductorNetQMicroC.toFixed(2)} μC
                    </span>
                    <span className="text-right text-amber-200 whitespace-nowrap">
                      {evaluation.induction.vConductorTotalKV >= 0 ? '+' : ''}
                      {evaluation.induction.vConductorTotalKV.toFixed(1)} kV
                    </span>
                  </div>
                  <div className="grid grid-cols-[88px_78px_1fr] py-1.5 bg-emerald-500/5">
                    <span className="font-sans text-emerald-300 font-semibold">Earth Ground</span>
                    <span className="text-right text-emerald-300">∞ Reservoir</span>
                    <span className="text-right text-emerald-200 font-bold whitespace-nowrap">0.0 kV</span>
                  </div>
                  <div className="grid grid-cols-[88px_78px_1fr] py-1.5">
                    <span className="font-sans text-slate-300">From Ground</span>
                    <span className="text-right text-rose-300">
                      {evaluation.induction.chargeFromGroundMicroC >= 0 ? '+' : ''}
                      {evaluation.induction.chargeFromGroundMicroC.toFixed(2)} μC
                    </span>
                    <span className="text-right text-slate-300 whitespace-nowrap">
                      {evaluation.induction.groundSwitchClosed ? 'CLOSED' : 'OPEN'}
                    </span>
                  </div>
                </div>
              )}

              {params.mode === 'concentric_grounding' && (
                <div className="divide-y divide-slate-800/80 font-mono tabular-nums text-[10px]">
                  <div className="grid grid-cols-[88px_78px_1fr] py-1.5">
                    <span className="font-sans text-slate-300">Inner (r=a)</span>
                    <span className="text-right text-amber-300">
                      {evaluation.concentric.qInnerFinalMicroC >= 0 ? '+' : ''}
                      {evaluation.concentric.qInnerFinalMicroC.toFixed(2)} μC
                    </span>
                    <span className="text-right text-amber-200 whitespace-nowrap">
                      {evaluation.concentric.vInnerKV >= 0 ? '+' : ''}
                      {evaluation.concentric.vInnerKV.toFixed(1)} kV
                    </span>
                  </div>
                  <div className="grid grid-cols-[88px_78px_1fr] py-1.5">
                    <span className="font-sans text-slate-300">Shell (r=b)</span>
                    <span className="text-right text-sky-300">
                      {evaluation.concentric.qOuterNetFinalMicroC >= 0 ? '+' : ''}
                      {evaluation.concentric.qOuterNetFinalMicroC.toFixed(2)} μC
                    </span>
                    <span className="text-right text-sky-200 whitespace-nowrap">
                      {evaluation.concentric.vOuterKV >= 0 ? '+' : ''}
                      {evaluation.concentric.vOuterKV.toFixed(1)} kV
                    </span>
                  </div>
                  <div className="grid grid-cols-[88px_78px_1fr] py-1.5 bg-emerald-500/5">
                    <span className="font-sans text-emerald-300 font-semibold">ΔQ Ground</span>
                    <span className="text-right text-emerald-300 font-bold">
                      {evaluation.concentric.chargeFromGroundMicroC >= 0 ? '+' : ''}
                      {evaluation.concentric.chargeFromGroundMicroC.toFixed(2)} μC
                    </span>
                    <span className="text-right text-emerald-200 whitespace-nowrap">V_gnd = 0 kV</span>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* ============================================================== */}
        {/* TAB 2: SKILL 2.A — SYMBOLIC DERIVATION PATHWAY                 */}
        {/* ============================================================== */}
        {activeTab === 'derive' && (
          <div className="space-y-2.5">
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/25 p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  2.A · Symbolic Derivation Pathway
                </span>
                <span className="text-[10px] font-mono text-amber-300">{activeDeriv.ekCode}</span>
              </div>
              <div className="text-xs font-bold text-slate-100">{activeDeriv.title}</div>
              <div className="rounded-lg bg-[var(--surface-canvas)] border border-sky-400/20 px-2.5 py-1.5 font-mono text-[10.5px] text-sky-200">
                Target: {activeDeriv.goalExpression}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  setRevealedSteps(prev => ({
                    ...prev,
                    [activeDeriv.id]: Math.min(activeDeriv.steps.length, (prev[activeDeriv.id] ?? 1) + 1),
                  }))
                }
                className="flex-1 py-1.5 px-2.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-[10.5px] font-semibold text-sky-200 transition-colors"
              >
                Reveal Next Step ({Math.min(shownStepCount, activeDeriv.steps.length)}/{activeDeriv.steps.length})
              </button>
              <button
                type="button"
                onClick={() =>
                  setRevealedSteps(prev => ({
                    ...prev,
                    [activeDeriv.id]: shownStepCount >= activeDeriv.steps.length ? 1 : activeDeriv.steps.length,
                  }))
                }
                className="py-1.5 px-2.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-[10.5px] font-semibold text-slate-300 transition-colors"
              >
                {shownStepCount >= activeDeriv.steps.length ? 'Step-by-Step' : 'Show All'}
              </button>
            </div>

            <div className="space-y-2">
              {activeDeriv.steps.slice(0, shownStepCount).map(step => (
                <div
                  key={step.stepNumber}
                  className="rounded-xl bg-[var(--surface-elevated)] border border-slate-700/70 p-2.5 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-amber-300">
                      Step {step.stepNumber} · {step.lawName}
                    </span>
                  </div>
                  <div className="rounded-md bg-[var(--surface-canvas)] border border-slate-800 px-2 py-1.5 font-mono text-[10.5px] text-emerald-200">
                    {step.equation}
                  </div>
                  <p className="text-[10.5px] text-slate-400 leading-snug">{step.note}</p>
                </div>
              ))}
            </div>

            {/* Live Numeric Substitution from Current 3D Sliders */}
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-3 space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Live 3D Lab Verification
              </div>
              <div className="font-mono text-[10.5px] text-emerald-100 leading-relaxed">
                {evaluation.liveNumericCheck}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 3: SKILL 2.C — SCENARIO & LOCATION COMPARISON              */}
        {/* ============================================================== */}
        {activeTab === 'compare' && (
          <div className="space-y-2.5">
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                2.C · Quantitative Scenario Comparison
              </div>
              <div className="text-[11px] font-semibold text-slate-100 mt-1">
                {evaluation.comparisonHeading}
              </div>
            </div>

            {evaluation.comparisonRows.map(row => (
              <div
                key={row.id}
                className="rounded-xl bg-[var(--surface-elevated)] border border-slate-700/70 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-100">{row.quantity}</span>
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 font-mono text-[10px] font-bold text-amber-200 whitespace-nowrap">
                    {row.ratioOrRelation}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-[var(--surface-canvas)] border border-slate-800 px-2.5 py-1.5">
                    <div className="text-[9.5px] text-slate-400">{row.labelA}</div>
                    <div className="text-[11px] font-mono tabular-nums font-bold text-sky-200">
                      {row.valueA}
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] border border-slate-800 px-2.5 py-1.5">
                    <div className="text-[9.5px] text-slate-400">{row.labelB}</div>
                    <div className="text-[11px] font-mono tabular-nums font-bold text-emerald-200">
                      {row.valueB}
                    </div>
                  </div>
                </div>
                <div className="text-[10.5px] text-slate-400 leading-snug">{row.physicsLaw}</div>
              </div>
            ))}
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 4: SKILL 3.B — APPLY PHYSICAL LAWS TO MAKE A CLAIM         */}
        {/* ============================================================== */}
        {activeTab === 'apply' && (
          <div className="space-y-3">
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                3.B · Apply Redistribution Laws to Make a Claim
              </div>
              <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                Apply <span className="font-mono text-sky-200">V₁ = V₂</span>,{' '}
                <span className="font-mono text-emerald-200">V_ground = 0</span>, and charge conservation to predict each AP scenario, then load it in 3D.
              </p>
            </div>

            {LAW_CHALLENGES_102.map(ch => {
              const picked = selectedOptions[ch.id];
              const isCorrect = picked === ch.correctOptionId;
              return (
                <div
                  key={ch.id}
                  className="rounded-xl bg-[var(--surface-elevated)] border border-slate-700/75 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-sky-300">
                      {ch.ekCode} · {ch.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-200 leading-relaxed">{ch.prompt}</p>
                  <div className="space-y-1.5">
                    {ch.options.map(opt => {
                      const active = picked === opt.id;
                      const correctOpt = opt.id === ch.correctOptionId;
                      let style =
                        'bg-[var(--surface-canvas)] border-slate-700/80 text-slate-300 hover:border-sky-400/50 hover:text-slate-100';
                      if (picked && active && correctOpt) {
                        style = 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200';
                      } else if (picked && active && !correctOpt) {
                        style = 'bg-rose-500/15 border-rose-400/60 text-rose-200';
                      } else if (picked && correctOpt) {
                        style = 'bg-emerald-500/10 border-emerald-400/40 text-emerald-200';
                      }
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSelectedOptions(prev => ({ ...prev, [ch.id]: opt.id }))}
                          className={`w-full text-left px-2.5 py-2 rounded-lg border text-[11px] leading-snug transition-colors ${style}`}
                        >
                          {opt.text}
                        </button>
                      );
                    })}
                  </div>
                  {picked && (
                    <div
                      className={`rounded-lg p-2.5 border text-[11px] leading-relaxed ${
                        isCorrect
                          ? 'bg-emerald-500/10 border-emerald-400/35 text-emerald-100'
                          : 'bg-amber-500/10 border-amber-400/35 text-amber-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold mb-1">
                        {isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        )}
                        <span>{isCorrect ? 'Correct AP Claim' : 'Check Equipotential & Ground Laws'}</span>
                      </div>
                      <p>{ch.explanation}</p>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => onLoadPreset(ch.preset)}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-[11px] font-semibold text-sky-200 transition-colors"
                  >
                    <Play className="w-3 h-3" />
                    <span>Load Scenario in 3D Lab</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};

export default Redistribution102AnalysisPanel;
