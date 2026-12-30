'use client';

import React, { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  FlaskConical,
  Plus,
  RotateCcw,
  Scale,
  Sigma,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  type Rc118Params,
  type Rc118Result,
  type Rc118SkillTab,
  type RecordedRcTrial,
  type ScalingTransformId,
  computeDischargeLinearFit,
} from '@/lib/physics/rc-circuits-11-8';

interface Rc118AnalysisPanelProps {
  params: Rc118Params;
  result: Rc118Result;
  activeTab: Rc118SkillTab;
  onTabChange: (tab: Rc118SkillTab) => void;
  onSelectScaling: (id: ScalingTransformId) => void;
  onApplyPreset: (patch: Partial<Rc118Params>) => void;
  trials: RecordedRcTrial[];
  onRecordTrial: () => void;
  onLoadSweepTrials: () => void;
  onClearTrials: () => void;
}

const TABS: Array<{ id: Rc118SkillTab; label: string; icon: React.ReactNode }> = [
  { id: '1.B', label: '1.B', icon: <Activity className="w-3 h-3" /> },
  { id: '2.A', label: '2.A', icon: <Sigma className="w-3 h-3" /> },
  { id: '2.D', label: '2.D', icon: <TrendingUp className="w-3 h-3" /> },
  { id: '3.A', label: '3.A', icon: <FlaskConical className="w-3 h-3" /> },
  { id: '3.C', label: '3.C', icon: <Scale className="w-3 h-3" /> },
];

const SCALING_CHOICES: Array<{ id: ScalingTransformId; label: string }> = [
  { id: 'double_r', label: '2R' },
  { id: 'halve_c', label: 'C/2' },
  { id: 'double_emf', label: '2ε' },
  { id: 'series_to_parallel', label: 'Ser→Par' },
  { id: 'double_r2', label: '2R₂' },
];

export function Rc118AnalysisPanel({
  params,
  result,
  activeTab,
  onTabChange,
  onSelectScaling,
  onApplyPreset,
  trials,
  onRecordTrial,
  onLoadSweepTrials,
  onClearTrials,
}: Rc118AnalysisPanelProps) {
  const [dischargeGraphMode, setDischargeGraphMode] = useState<'decay' | 'linear'>('decay');
  const [selectedClaims, setSelectedClaims] = useState<Record<string, 'Supported' | 'Refuted'>>({});

  const linearFit = computeDischargeLinearFit(trials);

  return (
    <aside
      aria-label="AP Physics C Topic 11.8 Skills Analysis"
      className="fixed right-3 top-[68px] bottom-14 w-[352px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden text-slate-100"
    >
      {/* Header */}
      <div className="px-3.5 pt-3 pb-2 border-b border-sky-500/20">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
            AP Physics C · Topic 11.8 Skills
          </span>
          <span className="text-[10px] font-mono text-amber-300 font-semibold">LO 11.8.A–B</span>
        </div>

        {/* Exact 5 CED Suggested Skills Tabs */}
        <div className="grid grid-cols-5 gap-1" role="tablist">
          {TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(t.id)}
                className={`flex items-center justify-center gap-0.5 py-1.5 rounded-lg text-[10.5px] font-bold border transition-colors ${
                  active
                    ? 'bg-sky-500/25 border-sky-400/70 text-sky-100'
                    : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-600'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
        {/* ================================================================
            SKILL 1.B — QUANTITATIVE GRAPHS WITH SCALES, UNITS & PLOTTED DATA
           ================================================================ */}
        {activeTab === '1.B' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">1.B · Quantitative RC Graphs</h3>
              <span className="text-[10px] font-mono text-slate-400">
                {params.mode === 'cap_networks' ? 'EK 11.8.A' : 'EK 11.8.B.2–3'}
              </span>
            </div>

            {/* MODE 1: RC CHARGING QUANTITATIVE CURVES */}
            {params.mode === 'rc_charging' && (() => {
              const ch = result.charging;
              const maxT = 5 * ch.tauS;
              const maxV = Math.max(4, ch.emfV);
              const maxI = Math.max(0.5, ch.i0MA);
              const W = 310;
              const H = 152;
              const padL = 36;
              const padR = 14;
              const padT = 14;
              const padB = 26;
              const pW = W - padL - padR;
              const pH = H - padT - padB;
              const mx = (t: number) => padL + (Math.min(maxT, t) / maxT) * pW;
              const myV = (v: number) => padT + pH - (v / maxV) * pH;
              const myI = (i: number) => padT + pH - (i / maxI) * pH;

              const vcPath = ch.samples
                .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${mx(s.tS).toFixed(1)} ${myV(s.vcV).toFixed(1)}`)
                .join(' ');
              const iPath = ch.samples
                .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${mx(s.tS).toFixed(1)} ${myI(s.iMA).toFixed(1)}`)
                .join(' ');

              const xTau = mx(ch.tauS);
              const xNow = mx(ch.tS);

              return (
                <>
                  <div className="rounded-lg bg-slate-950/90 border border-sky-500/25 p-2.5">
                    <div className="flex items-center justify-between text-[10px] mb-1.5">
                      <span className="font-semibold text-sky-200">ΔV_C(t) [V] &amp; I(t) [mA] vs. t [s]</span>
                      <span className="font-mono text-amber-300">1τ = {ch.tauS.toFixed(2)}s</span>
                    </div>
                    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[152px]">
                      {/* Horizontal grid */}
                      {[0, 0.5, 1].map((frac) => {
                        const y = padT + pH * (1 - frac);
                        return (
                          <g key={frac}>
                            <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="rgba(148,163,184,0.16)" strokeWidth={1} />
                            <text x={padL - 5} y={y + 3} textAnchor="end" fontSize="8.5" fill="#94a3b8">
                              {(maxV * frac).toFixed(0)}V
                            </text>
                          </g>
                        );
                      })}
                      {/* 1 tau vertical reference */}
                      <line x1={xTau} y1={padT} x2={xTau} y2={padT + pH} stroke="#fbbf24" strokeDasharray="3 3" strokeOpacity={0.65} />
                      <text x={xTau + 3} y={padT + 9} fontSize="8" fill="#fbbf24">1τ (63.2%)</text>

                      {/* Curves */}
                      <path d={vcPath} fill="none" stroke="#38bdf8" strokeWidth={2.2} />
                      <path d={iPath} fill="none" stroke="#fb7185" strokeWidth={1.9} strokeDasharray="4 2.5" />

                      {/* Current time marker */}
                      <line x1={xNow} y1={padT} x2={xNow} y2={padT + pH} stroke="rgba(226,232,240,0.4)" strokeWidth={1} />
                      <circle cx={xNow} cy={myV(ch.vcV)} r={4} fill="#38bdf8" stroke="#071122" strokeWidth={1.5} />
                      <circle cx={xNow} cy={myI(ch.iMA)} r={3.5} fill="#fb7185" stroke="#071122" strokeWidth={1.2} />

                      {/* X ticks */}
                      <text x={padL} y={H - 8} fontSize="8.5" fill="#94a3b8">0s</text>
                      <text x={W / 2 + 8} y={H - 8} textAnchor="middle" fontSize="8.5" fill="#94a3b8">Time t (s)</text>
                      <text x={W - padR} y={H - 8} textAnchor="end" fontSize="8.5" fill="#94a3b8">{maxT.toFixed(1)}s</text>
                    </svg>
                    <div className="flex items-center justify-between text-[10px] font-mono mt-1 pt-1 border-t border-slate-800">
                      <span className="text-sky-300">ΔV_C: {ch.vcV.toFixed(2)} V</span>
                      <span className="text-rose-300">I(t): {ch.iMA.toFixed(2)} mA</span>
                      <span className="text-emerald-300">Q: {ch.qMC.toFixed(2)} mC</span>
                    </div>
                  </div>

                  {/* Energy & Charge Milestone Audit */}
                  <div className="rounded-lg bg-slate-900/75 border border-slate-800 p-2.5 space-y-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Energy Transfer Audit (EK 11.8.B.3.ii)
                    </div>
                    {[
                      {
                        label: 'Stored in Capacitor U_C',
                        val: `${ch.uCapMJ.toFixed(2)} mJ`,
                        pct: (ch.uCapMJ / Math.max(0.01, ch.uMaxMJ)) * 100,
                        bar: 'bg-sky-400',
                      },
                      {
                        label: 'Dissipated in R (∫I²R dt)',
                        val: `${ch.eDissipatedMJ.toFixed(2)} mJ`,
                        pct: (ch.eDissipatedMJ / Math.max(0.01, ch.uMaxMJ)) * 100,
                        bar: 'bg-amber-400',
                      },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1">
                        <div className="flex justify-between text-[10.5px]">
                          <span className="text-slate-300">{row.label}</span>
                          <span className="font-mono text-slate-100 font-semibold">{row.val}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div className={`h-full ${row.bar}`} style={{ width: `${Math.min(100, row.pct)}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              );
            })()}

            {/* MODE 2: RC DISCHARGING + LINEARIZED ln(V_C) VS t PLOT */}
            {params.mode === 'rc_discharging' && (() => {
              const dis = result.discharging;
              const maxT = 5 * dis.tauS;
              const W = 310;
              const H = 152;
              const padL = 38;
              const padR = 14;
              const padT = 14;
              const padB = 26;
              const pW = W - padL - padR;
              const pH = H - padT - padB;
              const mx = (t: number) => padL + (Math.min(maxT, t) / maxT) * pW;

              if (dischargeGraphMode === 'decay') {
                const maxV = Math.max(4, dis.emfV);
                const maxU = Math.max(1, dis.uMaxMJ);
                const myV = (v: number) => padT + pH - (v / maxV) * pH;
                const myU = (u: number) => padT + pH - (u / maxU) * pH;
                const vcPath = dis.samples
                  .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${mx(s.tS).toFixed(1)} ${myV(s.vcV).toFixed(1)}`)
                  .join(' ');
                const uPath = dis.samples
                  .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${mx(s.tS).toFixed(1)} ${myU(s.uMJ).toFixed(1)}`)
                  .join(' ');
                const xTau = mx(dis.tauS);
                const xNow = mx(dis.tS);

                return (
                  <>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => setDischargeGraphMode('decay')}
                        className="py-1 rounded-md text-[10.5px] font-bold bg-sky-500/25 border border-sky-400/70 text-sky-100"
                      >
                        V_C(t) &amp; U_C(t)
                      </button>
                      <button
                        type="button"
                        onClick={() => setDischargeGraphMode('linear')}
                        className="py-1 rounded-md text-[10.5px] font-bold bg-slate-900 border border-slate-700 text-slate-400 hover:text-slate-200"
                      >
                        ln(V_C) Linear Fit
                      </button>
                    </div>

                    <div className="rounded-lg bg-slate-950/90 border border-sky-500/25 p-2.5">
                      <div className="flex items-center justify-between text-[10px] mb-1.5">
                        <span className="font-semibold text-emerald-200">Discharge Decay vs. t [s]</span>
                        <span className="font-mono text-amber-300">1τ → 36.8% V₀</span>
                      </div>
                      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[152px]">
                        {[0, 0.5, 1].map((frac) => {
                          const y = padT + pH * (1 - frac);
                          return (
                            <g key={frac}>
                              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="rgba(148,163,184,0.16)" strokeWidth={1} />
                              <text x={padL - 5} y={y + 3} textAnchor="end" fontSize="8.5" fill="#94a3b8">
                                {(maxV * frac).toFixed(0)}V
                              </text>
                            </g>
                          );
                        })}
                        <line x1={xTau} y1={padT} x2={xTau} y2={padT + pH} stroke="#fbbf24" strokeDasharray="3 3" strokeOpacity={0.65} />
                        <text x={xTau + 3} y={padT + 9} fontSize="8" fill="#fbbf24">1τ (36.8%)</text>

                        <path d={vcPath} fill="none" stroke="#34d399" strokeWidth={2.2} />
                        <path d={uPath} fill="none" stroke="#f59e0b" strokeWidth={1.8} strokeDasharray="4 2.5" />

                        {trials.map((tr) => (
                          <circle key={tr.id} cx={mx(tr.tS)} cy={myV(tr.vcV)} r={3} fill="#38bdf8" stroke="#071122" strokeWidth={1} />
                        ))}

                        <circle cx={xNow} cy={myV(dis.vcV)} r={4.2} fill="#34d399" stroke="#071122" strokeWidth={1.5} />
                        <circle cx={xNow} cy={myU(dis.uCapMJ)} r={3.5} fill="#f59e0b" stroke="#071122" strokeWidth={1.2} />

                        <text x={padL} y={H - 8} fontSize="8.5" fill="#94a3b8">0s</text>
                        <text x={W / 2 + 8} y={H - 8} textAnchor="middle" fontSize="8.5" fill="#94a3b8">Time t (s)</text>
                        <text x={W - padR} y={H - 8} textAnchor="end" fontSize="8.5" fill="#94a3b8">{maxT.toFixed(1)}s</text>
                      </svg>
                      <div className="flex items-center justify-between text-[10px] font-mono mt-1 pt-1 border-t border-slate-800">
                        <span className="text-emerald-300">V_C: {dis.vcV.toFixed(2)} V</span>
                        <span className="text-amber-300">U_C: {dis.uCapMJ.toFixed(1)} mJ</span>
                        <span className="text-sky-300">Trials: {trials.length}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={onRecordTrial}
                        className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-[10.5px] font-bold text-emerald-100"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Record (t, V_C)</span>
                      </button>
                      <button
                        type="button"
                        onClick={onLoadSweepTrials}
                        className="px-2.5 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-[10.5px] font-bold text-sky-100"
                      >
                        5-Pt Data
                      </button>
                      <button
                        type="button"
                        onClick={onClearTrials}
                        aria-label="Clear Discharge Trials"
                        className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-400 hover:text-white"
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                    </div>
                  </>
                );
              }

              // Linearized ln(V_C) vs t plot
              const yMaxLn = Math.ceil(Math.log(Math.max(2, dis.emfV)) + 0.5);
              const yMinLn = yMaxLn - 5;
              const myLn = (val: number) =>
                padT + pH - ((Math.max(yMinLn, Math.min(yMaxLn, val)) - yMinLn) / (yMaxLn - yMinLn)) * pH;
              const theoryStart = Math.log(dis.emfV);
              const theoryEnd = theoryStart - maxT / dis.tauS;

              return (
                <>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => setDischargeGraphMode('decay')}
                      className="py-1 rounded-md text-[10.5px] font-bold bg-slate-900 border border-slate-700 text-slate-400 hover:text-slate-200"
                    >
                      V_C(t) &amp; U_C(t)
                    </button>
                    <button
                      type="button"
                      onClick={() => setDischargeGraphMode('linear')}
                      className="py-1 rounded-md text-[10.5px] font-bold bg-sky-500/25 border border-sky-400/70 text-sky-100"
                    >
                      ln(V_C) Linear Fit
                    </button>
                  </div>

                  <div className="rounded-lg bg-slate-950/90 border border-sky-500/25 p-2.5">
                    <div className="flex items-center justify-between text-[10px] mb-1.5">
                      <span className="font-semibold text-sky-200">ln(ΔV_C / 1V) vs. t [s]</span>
                      <span className="font-mono text-amber-300">
                        Slope = −{(1 / dis.tauS).toFixed(2)} s⁻¹
                      </span>
                    </div>
                    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[152px]">
                      {[yMinLn, (yMinLn + yMaxLn) / 2, yMaxLn].map((yv) => {
                        const y = myLn(yv);
                        return (
                          <g key={yv}>
                            <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="rgba(148,163,184,0.16)" strokeWidth={1} />
                            <text x={padL - 5} y={y + 3} textAnchor="end" fontSize="8.5" fill="#94a3b8">
                              {yv.toFixed(1)}
                            </text>
                          </g>
                        );
                      })}
                      <line
                        x1={mx(0)}
                        y1={myLn(theoryStart)}
                        x2={mx(maxT)}
                        y2={myLn(theoryEnd)}
                        stroke="#38bdf8"
                        strokeWidth={2}
                        strokeDasharray="4 2"
                      />
                      {trials.map((tr) => (
                        <circle key={tr.id} cx={mx(tr.tS)} cy={myLn(tr.lnVc)} r={3.6} fill="#34d399" stroke="#071122" strokeWidth={1.2} />
                      ))}
                      <text x={padL} y={H - 8} fontSize="8.5" fill="#94a3b8">0s</text>
                      <text x={W / 2 + 8} y={H - 8} textAnchor="middle" fontSize="8.5" fill="#94a3b8">Time t (s)</text>
                      <text x={W - padR} y={H - 8} textAnchor="end" fontSize="8.5" fill="#94a3b8">{maxT.toFixed(1)}s</text>
                    </svg>
                    <div className="flex items-center justify-between text-[10px] font-mono mt-1 pt-1 border-t border-slate-800">
                      <span className="text-emerald-300">
                        Fit τ = {linearFit ? `${linearFit.estimatedTauS.toFixed(2)} s` : 'Need ≥2 pts'}
                      </span>
                      <span className="text-sky-300">
                        C_fit = {linearFit ? `${((linearFit.estimatedTauS / dis.rKOhm) * 1000).toFixed(0)} μF` : '—'}
                      </span>
                    </div>
                  </div>
                </>
              );
            })()}

            {/* MODE 3: EQUIVALENT CAPACITANCE BAR CHART */}
            {params.mode === 'cap_networks' && (() => {
              const net = result.network;
              const maxC = Math.max(net.cEqUF, ...net.elements.map((e) => e.cUF), 100);
              return (
                <>
                  <div className="rounded-lg bg-slate-950/90 border border-sky-500/25 p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-sky-200">Capacitance Comparison (μF)</span>
                      <span className="font-mono text-amber-300">C_eq = {net.cEqUF.toFixed(1)} μF</span>
                    </div>
                    {[
                      ...net.elements.map((el) => ({
                        label: `${el.label} (${el.cUF} μF)`,
                        val: el.cUF,
                        color: el.accentHex,
                      })),
                      {
                        label: `C_eq (${net.cEqUF.toFixed(1)} μF)`,
                        val: net.cEqUF,
                        color: '#38bdf8',
                      },
                    ].map((row) => (
                      <div key={row.label} className="space-y-0.5">
                        <div className="flex justify-between text-[10.5px]">
                          <span className="text-slate-300 font-semibold">{row.label}</span>
                          <span className="font-mono text-slate-200">{row.val.toFixed(1)} μF</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${Math.max(4, (row.val / maxC) * 100)}%`, backgroundColor: row.color }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Plate Charge Q_i &amp; Potential ΔV_i Table
                    </div>
                    <div className="grid grid-cols-4 text-[10px] font-mono text-slate-400 pb-1 border-b border-slate-800">
                      <span>Cap</span>
                      <span>C (μF)</span>
                      <span>Q (mC)</span>
                      <span>ΔV (V)</span>
                    </div>
                    {net.elements.map((el) => (
                      <div key={el.id} className="grid grid-cols-4 text-[10.5px] font-mono items-center">
                        <span style={{ color: el.accentHex }} className="font-bold">{el.label}</span>
                        <span className="text-slate-200">{el.cUF}</span>
                        <span className="text-sky-300 font-semibold">{el.qMC.toFixed(2)}</span>
                        <span className="text-amber-300">{el.vcV.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </>
              );
            })()}

            {/* MODE 4: COMPOUND MULTI-BRANCH RC QUANTITATIVE CURVES */}
            {params.mode === 'compound_rc' && (() => {
              const cp = result.compound;
              const maxT = 5 * cp.activeTauS;
              const maxI = Math.max(0.5, cp.i1ZeroPlusMA, Math.abs(cp.vcSteadyV / cp.r2KOhm));
              const W = 310;
              const H = 152;
              const padL = 38;
              const padR = 14;
              const padT = 14;
              const padB = 26;
              const pW = W - padL - padR;
              const pH = H - padT - padB;
              const mx = (t: number) => padL + (Math.min(maxT, t) / maxT) * pW;
              const my = (i: number) => padT + pH - (Math.max(0, Math.abs(i)) / maxI) * pH;

              const p1 = cp.samples.map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${mx(s.tS).toFixed(1)} ${my(s.i1MA).toFixed(1)}`).join(' ');
              const p2 = cp.samples.map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${mx(s.tS).toFixed(1)} ${my(s.i2MA).toFixed(1)}`).join(' ');
              const pC = cp.samples.map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${mx(s.tS).toFixed(1)} ${my(s.icMA).toFixed(1)}`).join(' ');
              const xNow = mx(cp.tS);

              return (
                <>
                  <div className="rounded-lg bg-slate-950/90 border border-sky-500/25 p-2.5">
                    <div className="flex items-center justify-between text-[10px] mb-1.5">
                      <span className="font-semibold text-sky-200">Branch Currents |I|(t) [mA] vs. t [s]</span>
                      <span className="font-mono text-amber-300">τ = {cp.activeTauS.toFixed(2)}s</span>
                    </div>
                    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[152px]">
                      {[0, 0.5, 1].map((frac) => {
                        const y = padT + pH * (1 - frac);
                        return (
                          <g key={frac}>
                            <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="rgba(148,163,184,0.16)" strokeWidth={1} />
                            <text x={padL - 5} y={y + 3} textAnchor="end" fontSize="8.5" fill="#94a3b8">
                              {(maxI * frac).toFixed(1)}
                            </text>
                          </g>
                        );
                      })}
                      <path d={p1} fill="none" stroke="#fb7185" strokeWidth={2.1} />
                      <path d={p2} fill="none" stroke="#a78bfa" strokeWidth={2.1} />
                      <path d={pC} fill="none" stroke="#38bdf8" strokeWidth={2.0} strokeDasharray="4 2" />

                      <line x1={xNow} y1={padT} x2={xNow} y2={padT + pH} stroke="rgba(226,232,240,0.4)" />
                      <circle cx={xNow} cy={my(cp.i1MA)} r={3.5} fill="#fb7185" />
                      <circle cx={xNow} cy={my(cp.i2MA)} r={3.5} fill="#a78bfa" />
                      <circle cx={xNow} cy={my(cp.icMA)} r={3.5} fill="#38bdf8" />

                      <text x={padL} y={H - 8} fontSize="8.5" fill="#94a3b8">0s</text>
                      <text x={W / 2 + 8} y={H - 8} textAnchor="middle" fontSize="8.5" fill="#94a3b8">Time t (s)</text>
                      <text x={W - padR} y={H - 8} textAnchor="end" fontSize="8.5" fill="#94a3b8">{maxT.toFixed(1)}s</text>
                    </svg>
                    <div className="flex items-center justify-between text-[10px] font-mono mt-1 pt-1 border-t border-slate-800">
                      <span className="text-rose-300">I₁: {cp.i1MA.toFixed(2)} mA</span>
                      <span className="text-violet-300">I₂: {cp.i2MA.toFixed(2)} mA</span>
                      <span className="text-sky-300">|I_C|: {Math.abs(cp.icMA).toFixed(2)} mA</span>
                    </div>
                  </div>

                  <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Boundary Limit Comparison (EK 11.8.B.3)
                    </div>
                    <div className="grid grid-cols-3 text-[10px] font-mono text-slate-400 border-b border-slate-800 pb-1">
                      <span>Quantity</span>
                      <span>t = 0⁺ (Wire)</span>
                      <span>t → ∞ (Open)</span>
                    </div>
                    <div className="grid grid-cols-3 text-[10.5px] font-mono">
                      <span className="text-rose-300">I₁</span>
                      <span>{cp.i1ZeroPlusMA.toFixed(2)} mA</span>
                      <span>{cp.i1SteadyMA.toFixed(2)} mA</span>
                    </div>
                    <div className="grid grid-cols-3 text-[10.5px] font-mono">
                      <span className="text-violet-300">I₂</span>
                      <span>0.00 mA</span>
                      <span>{cp.i2SteadyMA.toFixed(2)} mA</span>
                    </div>
                    <div className="grid grid-cols-3 text-[10.5px] font-mono">
                      <span className="text-sky-300">ΔV_C</span>
                      <span>0.00 V</span>
                      <span>{cp.vcSteadyV.toFixed(2)} V</span>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {/* ================================================================
            SKILL 2.A — SYMBOLIC DERIVATION PATHWAY
           ================================================================ */}
        {activeTab === '2.A' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">2.A · Symbolic Derivation</h3>
              <span className="text-[10px] font-mono text-slate-400">EK 11.8.A–B</span>
            </div>

            <div className="rounded-lg bg-sky-950/50 border border-sky-500/30 p-2.5">
              <div className="text-[11px] font-bold text-sky-100">{result.derivationTitle}</div>
              <div className="text-[10px] font-mono text-amber-300 mt-0.5">{result.derivationSubtitle}</div>
            </div>

            {result.derivationSteps.map((step) => (
              <div key={step.title} className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5 space-y-1">
                <div className="text-[10.5px] font-bold text-slate-100">{step.title}</div>
                <div className="rounded bg-slate-950 px-2 py-1.5 font-mono text-[10.5px] text-sky-200 border border-slate-800/90 break-words">
                  {step.equation}
                </div>
                <p className="text-[10.5px] text-slate-400 leading-relaxed">{step.note}</p>
              </div>
            ))}

            <div className="rounded-lg bg-emerald-950/40 border border-emerald-500/40 px-2.5 py-2 flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-bold text-emerald-200">{result.derivationFinalLabel}</span>
              <span className="font-mono text-[11px] font-bold text-emerald-100">{result.derivationFinalValue}</span>
            </div>
          </div>
        )}

        {/* ================================================================
            SKILL 2.D — FUNCTIONAL DEPENDENCE SCALING PREDICTOR
           ================================================================ */}
        {activeTab === '2.D' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">2.D · Scaling Predictor</h3>
              <span className="text-[10px] font-mono text-slate-400">Factor of Change</span>
            </div>

            <div className="grid grid-cols-5 gap-1">
              {SCALING_CHOICES.map((ch) => {
                const active = params.scalingId === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onSelectScaling(ch.id)}
                    className={`py-1.5 rounded-lg text-[10px] font-bold border transition-colors ${
                      active
                        ? 'bg-amber-500/25 border-amber-400/70 text-amber-100'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {ch.label}
                  </button>
                );
              })}
            </div>

            <div className="rounded-lg bg-sky-950/40 border border-sky-500/30 p-2.5 space-y-1">
              <div className="text-[11px] font-bold text-sky-100">{result.scalingAnalysis.title}</div>
              <p className="text-[10.5px] text-slate-300 leading-relaxed">{result.scalingAnalysis.prompt}</p>
            </div>

            <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5 space-y-2">
              <div className="grid grid-cols-[1.2fr_0.6fr_1fr] text-[10px] font-mono text-slate-400 border-b border-slate-800 pb-1">
                <span>Quantity</span>
                <span className="text-center">Factor</span>
                <span className="text-right">Before → After</span>
              </div>
              {result.scalingAnalysis.rows.map((row) => (
                <div key={row.quantity} className="grid grid-cols-[1.2fr_0.6fr_1fr] items-center text-[10.5px] gap-1">
                  <div>
                    <div className="font-semibold text-slate-200">{row.quantity}</div>
                    <div className="text-[9.5px] font-mono text-slate-400">{row.symbol}</div>
                  </div>
                  <div className="text-center font-mono font-extrabold text-amber-300">{row.factorLabel}</div>
                  <div className="text-right font-mono text-[10px] text-sky-200">
                    {row.beforeText} → {row.afterText}
                  </div>
                </div>
              ))}
            </div>

            <p className="text-[10.5px] text-slate-300 leading-relaxed bg-slate-950/75 border border-slate-800 rounded-lg p-2">
              {result.scalingAnalysis.summaryLaw}
            </p>

            <button
              type="button"
              onClick={() => onApplyPreset(result.scalingAnalysis.applyPatch)}
              className="w-full py-2 rounded-lg bg-sky-500/25 hover:bg-sky-500/35 border border-sky-400/60 text-[11px] font-bold text-sky-100 transition-colors"
            >
              Apply Scaling to Live Bench
            </button>
          </div>
        )}

        {/* ================================================================
            SKILL 3.A — EXPERIMENTAL PROCEDURE DESIGN
           ================================================================ */}
        {activeTab === '3.A' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">3.A · Experimental Procedure</h3>
              <span className="text-[10px] font-mono text-emerald-300">Measure Unknown C</span>
            </div>

            <div className="rounded-lg bg-sky-950/40 border border-sky-500/30 p-2.5 space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">Scientific Question</div>
              <p className="text-[10.5px] text-slate-100 leading-relaxed">{result.procedureQuestion}</p>
              <p className="text-[10px] text-slate-400 pt-1">
                <span className="text-slate-300 font-semibold">Apparatus:</span> {result.procedureApparatus}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onApplyPreset({ mode: 'rc_discharging', timeS: 0 });
                  onLoadSweepTrials();
                }}
                className="py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-[10.5px] font-bold text-emerald-100"
              >
                Run Discharge Lab
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyPreset({ mode: 'rc_discharging' });
                  onLoadSweepTrials();
                  setDischargeGraphMode('linear');
                  onTabChange('1.B');
                }}
                className="py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-[10.5px] font-bold text-sky-100"
              >
                Plot ln(V_C) Fit
              </button>
            </div>

            {result.procedureSteps.map((st) => (
              <div key={st.stepNumber} className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5 space-y-1">
                <div className="text-[10.5px] font-bold text-amber-300">
                  Step {st.stepNumber}: {st.title}
                </div>
                <p className="text-[10.5px] text-slate-300 leading-relaxed">{st.detail}</p>
              </div>
            ))}

            <div className="rounded-lg bg-amber-950/35 border border-amber-500/35 p-2.5 text-[10.5px] text-amber-200 leading-relaxed">
              {result.procedureErrorNote}
            </div>
          </div>
        )}

        {/* ================================================================
            SKILL 3.C — EVIDENCE-BASED CLAIM JUSTIFICATION
           ================================================================ */}
        {activeTab === '3.C' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">3.C · Justify RC Claims</h3>
              <span className="text-[10px] font-mono text-amber-300">Cite Law &amp; Data</span>
            </div>

            {result.claims.map((claim) => {
              const choice = selectedClaims[claim.id];
              const isCorrect = choice === claim.verdict;
              return (
                <div key={claim.id} className="rounded-lg bg-slate-900/80 border border-slate-800 p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold text-sky-300">{claim.ekRef}</span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(claim.presetPatch)}
                      className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-[10px] font-bold text-sky-100"
                    >
                      {claim.presetLabel}
                    </button>
                  </div>
                  <p className="text-[10.5px] text-slate-200 italic leading-relaxed">“{claim.claimText}”</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['Supported', 'Refuted'] as const).map((verdict) => {
                      const picked = choice === verdict;
                      return (
                        <button
                          key={verdict}
                          type="button"
                          onClick={() => setSelectedClaims((prev) => ({ ...prev, [claim.id]: verdict }))}
                          className={`py-1.5 rounded-md text-[10.5px] font-bold border transition-colors ${
                            picked
                              ? verdict === claim.verdict
                                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                                : 'bg-rose-500/25 border-rose-400 text-rose-100'
                              : 'bg-slate-950/80 border-slate-700 text-slate-300 hover:border-sky-400/60'
                          }`}
                        >
                          {verdict === 'Supported' ? 'Support Claim' : 'Refute Claim'}
                        </button>
                      );
                    })}
                  </div>
                  {choice && (
                    <div
                      className={`rounded-md p-2 text-[10.5px] leading-relaxed border flex items-start gap-1.5 ${
                        isCorrect
                          ? 'bg-emerald-950/45 border-emerald-500/40 text-emerald-100'
                          : 'bg-rose-950/45 border-rose-500/40 text-rose-100'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-400" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-400" />
                      )}
                      <div>
                        <span className="font-bold">{claim.verdict}: </span>
                        {claim.evidenceReasoning}
                      </div>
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
