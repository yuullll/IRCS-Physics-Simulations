'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  Calculator,
  CheckCircle2,
  FlaskConical,
  Scale,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  buildSkill2BPathway,
  buildSkill2DPredictions,
  buildSkill3AProcedure,
  buildSkill3BClaims,
  evalRhoProfileFactor,
  formatResistance,
  type Resistance113Params,
  type Resistance113Result,
  type Resistance113SkillTab,
} from '@/lib/physics/resistance-ohms-law-11-3';

export interface Resistance113AnalysisPanelProps {
  params: Resistance113Params;
  result: Resistance113Result;
  onApplyPreset: (preset: Partial<Resistance113Params>) => void;
}

function QuantitativeGraph1B({
  params,
  result,
}: {
  params: Resistance113Params;
  result: Resistance113Result;
}) {
  const [geomAxis, setGeomAxis] = useState<'length' | 'radius'>('length');

  // Shared SVG plot coordinates
  const W = 312;
  const H = 166;
  const padL = 40;
  const padR = 14;
  const padT = 22;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  if (params.mode === 'geometry_resistivity') {
    const g = result.geometry;
    const pts: Array<{ x: number; y: number }> = [];
    let maxY = 1;
    let xMax = geomAxis === 'length' ? 3.0 : 2.5;
    const xMin = geomAxis === 'length' ? 0.0 : 0.3;

    for (let k = 0; k <= 36; k++) {
      const xv = xMin + (k / 36) * (xMax - xMin);
      let rVal = 0;
      if (geomAxis === 'length') {
        rVal = (g.rhoAtTOhmM * xv) / g.areaM2;
      } else {
        const aM2 = Math.PI * (xv * 1e-3) * (xv * 1e-3);
        rVal = (g.rhoAtTOhmM * params.lengthM) / aM2;
      }
      pts.push({ x: xv, y: rVal });
      if (rVal > maxY) maxY = rVal;
    }
    maxY = Math.max(maxY * 1.12, g.resistanceOhm * 1.15);

    const toSvgX = (xv: number) => padL + ((xv - xMin) / (xMax - xMin)) * plotW;
    const toSvgY = (yv: number) => padT + plotH - Math.min(1, yv / maxY) * plotH;
    const pathD = pts
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toSvgX(pt.x).toFixed(1)} ${toSvgY(pt.y).toFixed(1)}`)
      .join(' ');
    const curX = geomAxis === 'length' ? params.lengthM : params.radiusMm;
    const curY = g.resistanceOhm;

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-bold text-sky-300">
            {geomAxis === 'length' ? 'R vs. Length ℓ (Linear ∝ ℓ)' : 'R vs. Radius r (Inverse-Square ∝ 1/r²)'}
          </span>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setGeomAxis('length')}
              className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                geomAxis === 'length'
                  ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              R(ℓ)
            </button>
            <button
              type="button"
              onClick={() => setGeomAxis('radius')}
              className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                geomAxis === 'radius'
                  ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              R(r)
            </button>
          </div>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[166px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          {/* Gridlines */}
          {[0.25, 0.5, 0.75, 1].map((f) => (
            <line
              key={f}
              x1={padL}
              y1={padT + plotH * (1 - f)}
              x2={W - padR}
              y2={padT + plotH * (1 - f)}
              stroke="rgba(56,189,248,0.12)"
              strokeWidth="1"
            />
          ))}
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#64748b" strokeWidth="1.5" />
          <line x1={padL} y1={padT + plotH} x2={W - padR} y2={padT + plotH} stroke="#64748b" strokeWidth="1.5" />

          <path d={pathD} fill="none" stroke="#38bdf8" strokeWidth="2.4" />

          {/* Current live operating dot */}
          <circle cx={toSvgX(curX)} cy={toSvgY(curY)} r="5" fill="#fbbf24" stroke="#071122" strokeWidth="1.5" />

          {/* Axis labels */}
          <text x={padL + plotW * 0.5} y={H - 6} textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="700">
            {geomAxis === 'length' ? 'Length ℓ (m)' : 'Wire Radius r (mm)'}
          </text>
          <text x="6" y={padT + 8} fill="#7dd3fc" fontSize="8.5" fontWeight="700">
            {formatResistance(maxY)}
          </text>
          <text x="8" y={padT + plotH} fill="#64748b" fontSize="8.5">
            0
          </text>
          <text x={W - padR} y={padT + plotH + 12} textAnchor="end" fill="#94a3b8" fontSize="8.5">
            {xMax.toFixed(1)}
          </text>
          <text x={padL + 6} y={padT + 10} fill="#fbbf24" fontSize="9" fontWeight="700">
            Live: R = {formatResistance(curY)}
          </text>
        </svg>
      </div>
    );
  }

  if (params.mode === 'nonuniform_integral') {
    const ig = result.integral;
    const maxRho = Math.max(1, ...ig.samples.map((s) => s.rhoMicroOhmM)) * 1.15;
    const toSvgX = (u: number) => padL + u * plotW;
    const toSvgY = (rho: number) => padT + plotH - (rho / maxRho) * plotH;
    const n = Math.max(4, Math.min(32, Math.round(params.sliceCountN)));
    const curveD = ig.samples
      .map((s, i) => `${i === 0 ? 'M' : 'L'} ${toSvgX(s.xNorm).toFixed(1)} ${toSvgY(s.rhoMicroOhmM).toFixed(1)}`)
      .join(' ');

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[10.5px]">
          <span className="font-bold text-sky-300">ρ(x) vs. Position x (Area / A = R)</span>
          <span className="font-mono text-amber-300">{ig.percentError.toFixed(2)}% err</span>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[166px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          {/* Riemann rectangles */}
          {Array.from({ length: n }).map((_, i) => {
            const uMid = (i + 0.5) / n;
            const rhoMid = params.baseRhoMicroOhmM * evalRhoProfileFactor(params.profile, uMid, params.gradientBeta);
            const rx = toSvgX(i / n);
            const rw = plotW / n;
            const ry = toSvgY(rhoMid);
            const rh = padT + plotH - ry;
            const isProbe = Math.abs(uMid - params.probeFrac) < 0.55 / n;
            return (
              <rect
                key={i}
                x={rx + 0.5}
                y={ry}
                width={Math.max(1, rw - 1)}
                height={Math.max(0, rh)}
                fill={isProbe ? 'rgba(251,191,36,0.45)' : 'rgba(56,189,248,0.22)'}
                stroke={isProbe ? '#fbbf24' : 'rgba(56,189,248,0.5)'}
                strokeWidth="1"
              />
            );
          })}

          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#64748b" strokeWidth="1.5" />
          <line x1={padL} y1={padT + plotH} x2={W - padR} y2={padT + plotH} stroke="#64748b" strokeWidth="1.5" />

          <path d={curveD} fill="none" stroke="#f59e0b" strokeWidth="2.4" />

          <text x={padL + plotW * 0.5} y={H - 6} textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="700">
            Position x along bar (0 to {params.barLengthM.toFixed(1)} m)
          </text>
          <text x="4" y={padT + 8} fill="#7dd3fc" fontSize="8.5" fontWeight="700">
            {maxRho.toFixed(1)} μΩm
          </text>
          <text x="10" y={padT + plotH} fill="#64748b" fontSize="8.5">
            0
          </text>
          <text x={padL + 6} y={padT + 10} fill="#fbbf24" fontSize="8.8" fontWeight="700">
            {ig.formulaLabel}
          </text>
        </svg>
      </div>
    );
  }

  if (params.mode === 'ohms_law_iv') {
    const o = result.ohmsLaw;
    const maxI = Math.max(
      2.5,
      ...o.curvePoints.map((pt) => pt.i),
      ...o.ohmicReferencePoints.map((pt) => pt.i),
    ) * 1.1;
    const toSvgX = (v: number) => padL + (v / 12.0) * plotW;
    const toSvgY = (i: number) => padT + plotH - Math.min(1, i / maxI) * plotH;

    const specD = o.curvePoints
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${toSvgX(pt.v).toFixed(1)} ${toSvgY(pt.i).toFixed(1)}`)
      .join(' ');
    const refD = o.ohmicReferencePoints
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${toSvgX(pt.v).toFixed(1)} ${toSvgY(pt.i).toFixed(1)}`)
      .join(' ');

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[10.5px]">
          <span className="font-bold text-sky-300">I (A) vs. ΔV (V) · Slope = 1/R</span>
          <span className="font-mono text-emerald-300">m = {o.ivSlopeS.toFixed(3)} A/V</span>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[166px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          {[0.25, 0.5, 0.75, 1].map((f) => (
            <line
              key={f}
              x1={padL}
              y1={padT + plotH * (1 - f)}
              x2={W - padR}
              y2={padT + plotH * (1 - f)}
              stroke="rgba(56,189,248,0.12)"
              strokeWidth="1"
            />
          ))}
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#64748b" strokeWidth="1.5" />
          <line x1={padL} y1={padT + plotH} x2={W - padR} y2={padT + plotH} stroke="#64748b" strokeWidth="1.5" />

          {/* Dashed ideal ohmic reference line */}
          {!o.isOhmic && (
            <path d={refD} fill="none" stroke="rgba(148,163,184,0.45)" strokeWidth="1.4" strokeDasharray="4 3" />
          )}

          {/* Active specimen I vs ΔV curve */}
          <path d={specD} fill="none" stroke={o.isOhmic ? '#38bdf8' : '#fb923c'} strokeWidth="2.5" />

          {/* Recorded experimental trial points */}
          {params.recordedTrials.map((tr, idx) => (
            <circle
              key={idx}
              cx={toSvgX(tr.deltaVV)}
              cy={toSvgY(tr.currentA)}
              r="3.4"
              fill="#34d399"
              stroke="#050c1a"
              strokeWidth="1"
            />
          ))}

          {/* Live operating point */}
          <circle
            cx={toSvgX(params.deltaVV)}
            cy={toSvgY(o.currentA)}
            r="5.2"
            fill="#fbbf24"
            stroke="#050c1a"
            strokeWidth="1.5"
          />

          <text x={padL + plotW * 0.5} y={H - 6} textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="700">
            Potential Difference ΔV (V)
          </text>
          <text x="6" y={padT + 8} fill="#7dd3fc" fontSize="8.5" fontWeight="700">
            {maxI.toFixed(1)} A
          </text>
          <text x="10" y={padT + plotH} fill="#64748b" fontSize="8.5">
            0
          </text>
          <text x={W - padR} y={padT + plotH + 12} textAnchor="end" fill="#94a3b8" fontSize="8.5">
            12 V
          </text>
          <text x={padL + 6} y={padT + 10} fill="#fbbf24" fontSize="8.8" fontWeight="700">
            {o.isOhmic ? `Linear: R = 1/slope = ${o.effectiveROhm.toFixed(1)} Ω` : 'Non-Ohmic (Slope Varies!)'}
          </text>
        </svg>
      </div>
    );
  }

  // Mode 4: Linearized R vs ℓ plot (Slope = ρ/A)
  const ul = result.unknownLab;
  const maxR = Math.max(1, ul.slopeRvsLOhmPerM * 2.0) * 1.15;
  const toSvgX = (len: number) => padL + (len / 2.0) * plotW;
  const toSvgY = (rVal: number) => padT + plotH - Math.min(1, rVal / maxR) * plotH;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[10.5px]">
        <span className="font-bold text-sky-300">Linearized Lab Plot: R (Ω) vs. ℓ (m)</span>
        <span className="font-mono text-emerald-300">Slope = {ul.slopeRvsLOhmPerM.toFixed(2)} Ω/m</span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[166px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#64748b" strokeWidth="1.5" />
        <line x1={padL} y1={padT + plotH} x2={W - padR} y2={padT + plotH} stroke="#64748b" strokeWidth="1.5" />

        {/* Best-fit line through origin R = (ρ/A)ℓ */}
        <line
          x1={toSvgX(0)}
          y1={toSvgY(0)}
          x2={toSvgX(2.0)}
          y2={toSvgY(ul.slopeRvsLOhmPerM * 2.0)}
          stroke="#38bdf8"
          strokeWidth="2.2"
        />

        {/* 5 experimental data points */}
        {ul.trialTable.map((row) => (
          <circle
            key={row.lengthM}
            cx={toSvgX(row.lengthM)}
            cy={toSvgY(row.resistanceOhm)}
            r="3.8"
            fill="#34d399"
            stroke="#050c1a"
            strokeWidth="1"
          />
        ))}

        {/* Active probe dot */}
        <circle
          cx={toSvgX(params.probeLengthM)}
          cy={toSvgY(ul.measuredResistanceOhm)}
          r="5.2"
          fill="#fbbf24"
          stroke="#050c1a"
          strokeWidth="1.5"
        />

        <text x={padL + plotW * 0.5} y={H - 6} textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="700">
          Probe Wire Length ℓ (m)
        </text>
        <text x="6" y={padT + 8} fill="#7dd3fc" fontSize="8.5" fontWeight="700">
          {formatResistance(maxR)}
        </text>
        <text x={W - padR} y={padT + plotH + 12} textAnchor="end" fill="#94a3b8" fontSize="8.5">
          2.0 m
        </text>
        <text x={padL + 6} y={padT + 10} fill="#fbbf24" fontSize="8.8" fontWeight="700">
          ρ = Slope × A = {ul.inferredRhoOhmM.toExponential(2)} Ω·m
        </text>
      </svg>
    </div>
  );
}

export function Resistance113AnalysisPanel({
  params,
  result,
  onApplyPreset,
}: Resistance113AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<Resistance113SkillTab>('1B');
  const [predAnswers, setPredAnswers] = useState<Record<string, string>>({});
  const [procAnswers, setProcAnswers] = useState<Record<string, string>>({});
  const [claimAnswers, setClaimAnswers] = useState<Record<string, boolean>>({});

  const pathway = useMemo(() => buildSkill2BPathway(params), [params]);
  const predictions = useMemo(() => buildSkill2DPredictions(), []);
  const procedures = useMemo(() => buildSkill3AProcedure(), []);
  const claims = useMemo(() => buildSkill3BClaims(), []);

  const tabs: Array<{ id: Resistance113SkillTab; label: string; icon: React.ReactNode }> = [
    { id: '1B', label: '1.B', icon: <Activity className="w-3 h-3" /> },
    { id: '2B', label: '2.B', icon: <Calculator className="w-3 h-3" /> },
    { id: '2D', label: '2.D', icon: <TrendingUp className="w-3 h-3" /> },
    { id: '3A', label: '3.A', icon: <FlaskConical className="w-3 h-3" /> },
    { id: '3B', label: '3.B', icon: <Scale className="w-3 h-3" /> },
  ];

  return (
    <aside
      aria-label="Topic 11.3 AP Skills Analysis Panel"
      className="fixed right-4 top-[68px] bottom-14 w-[352px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden text-slate-100"
    >
      {/* Header + 5 Exact AP CED Topic 11.3 Suggested Skills Tabs */}
      <div className="px-3.5 pt-3 pb-2.5 border-b border-sky-500/20 bg-[var(--surface-elevated)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
            AP Physics C · Topic 11.3 Skills
          </span>
          <span className="text-[10px] font-semibold text-slate-400">LO 11.3.A &amp; B</span>
        </div>

        <div className="grid grid-cols-5 gap-1">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center justify-center gap-0.5 py-1.5 rounded-lg text-[10.5px] font-bold transition-colors border ${
                  active
                    ? 'bg-sky-500/25 text-sky-200 border-sky-400/60'
                    : 'bg-slate-900/70 text-slate-400 border-slate-700/60 hover:text-slate-200 hover:border-slate-500'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Panel Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 custom-scrollbar">
        {/* SKILL 1.B: Quantitative Graphs & Plotted Data */}
        {activeTab === '1B' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">1.B · Quantitative Graphs &amp; Data</h3>
              <span className="text-[10px] text-amber-300 font-semibold">EK 11.3.B.1.iv</span>
            </div>

            <QuantitativeGraph1B params={params} result={result} />

            {/* Live structured metrics card under graph */}
            {params.mode === 'geometry_resistivity' && (
              <div className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-1.5 text-[11px]">
                <div className="text-[10px] font-bold uppercase tracking-wide text-sky-300">
                  Scaling Check (Same Material &amp; T)
                </div>
                <div className="flex justify-between font-mono">
                  <span className="text-slate-400 font-sans">Double length (2ℓ):</span>
                  <span className="text-amber-300">{formatResistance(result.geometry.rAtDoubleL)} (2×)</span>
                </div>
                <div className="flex justify-between font-mono">
                  <span className="text-slate-400 font-sans">Double radius (2r):</span>
                  <span className="text-emerald-300">{formatResistance(result.geometry.rAtDoubleR)} (1/4×)</span>
                </div>
                <div className="flex justify-between font-mono">
                  <span className="text-slate-400 font-sans">Const-V stretch (2ℓ):</span>
                  <span className="text-rose-300">{formatResistance(result.geometry.rAtConstantVolStretch2L)} (4×)</span>
                </div>
              </div>
            )}

            {params.mode === 'nonuniform_integral' && (
              <div className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-1.5 text-[11px]">
                <div className="flex justify-between font-mono">
                  <span className="text-slate-400 font-sans">Exact ∫ρ(x)dx/A:</span>
                  <span className="text-sky-300 font-bold">{formatResistance(result.integral.exactResistanceOhm)}</span>
                </div>
                <div className="flex justify-between font-mono">
                  <span className="text-slate-400 font-sans">Riemann ({params.sliceCountN} slices):</span>
                  <span className="text-amber-300">{formatResistance(result.integral.riemannResistanceOhm)}</span>
                </div>
                <div className="flex justify-between font-mono">
                  <span className="text-slate-400 font-sans">Slice dR at probe:</span>
                  <span className="text-emerald-300">{formatResistance(result.integral.dRAtProbeOhm)}</span>
                </div>
              </div>
            )}

            {params.mode === 'ohms_law_iv' && (
              <div className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-1.5 text-[11px]">
                <div className="flex justify-between font-mono">
                  <span className="text-slate-400 font-sans">Effective R = ΔV/I:</span>
                  <span className="text-sky-300 font-bold">{formatResistance(result.ohmsLaw.effectiveROhm)}</span>
                </div>
                <div className="flex justify-between font-mono">
                  <span className="text-slate-400 font-sans">1 / (dI/dΔV):</span>
                  <span className="text-amber-300">{formatResistance(result.ohmsLaw.differentialROhm)}</span>
                </div>
                <div className="flex justify-between font-mono">
                  <span className="text-slate-400 font-sans">Joule Power P = IΔV:</span>
                  <span className="text-rose-300">{result.ohmsLaw.powerW.toFixed(2)} W ({result.ohmsLaw.estimatedTempC.toFixed(0)}°C)</span>
                </div>
              </div>
            )}

            {params.mode === 'unknown_lab_3a' && (
              <div className="rounded-lg border border-sky-500/20 bg-slate-950/75 overflow-hidden">
                <div className="px-2.5 py-1.5 bg-sky-950/50 border-b border-sky-500/20 flex justify-between text-[10px] font-bold text-sky-300">
                  <span>TRIAL TABLE ({result.unknownLab.sample.label})</span>
                  <span>r = {result.unknownLab.sample.radiusMm} mm</span>
                </div>
                <table className="w-full text-[11px] font-mono">
                  <thead>
                    <tr className="text-slate-400 border-b border-slate-800 text-left font-sans">
                      <th className="py-1 px-2.5">ℓ (m)</th>
                      <th className="py-1 px-2 text-right">I (A)</th>
                      <th className="py-1 px-2.5 text-right">R = ΔV/I</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {result.unknownLab.trialTable.map((row) => (
                      <tr key={row.lengthM}>
                        <td className="py-1 px-2.5 text-slate-200">{row.lengthM.toFixed(1)}</td>
                        <td className="py-1 px-2 text-right text-amber-300">{row.currentA.toFixed(2)}</td>
                        <td className="py-1 px-2.5 text-right text-sky-300">{row.resistanceOhm.toFixed(2)} Ω</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* SKILL 2.B: Step-by-Step Computational Pathway */}
        {activeTab === '2B' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">2.B · Computational Pathway</h3>
              <span className="text-[10px] text-amber-300 font-semibold">{pathway.ekTag}</span>
            </div>
            <div className="rounded-lg bg-sky-950/40 border border-sky-500/30 px-3 py-2 text-[11px] text-sky-100 font-semibold">
              {pathway.title} — <span className="font-mono text-amber-300">{pathway.targetQuantity}</span>
            </div>

            <div className="space-y-2">
              {pathway.steps.map((st, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-1"
                >
                  <div className="text-[10.5px] font-bold text-slate-300">{st.label}</div>
                  <div className="text-[11px] font-mono text-slate-400">{st.expression}</div>
                  <div className="text-xs font-mono font-bold text-sky-300">{st.valueWithUnits}</div>
                </div>
              ))}
            </div>

            <div className="rounded-lg bg-emerald-950/50 border border-emerald-500/40 p-2.5 flex items-center justify-between">
              <span className="text-[11px] font-bold text-emerald-200">Result</span>
              <span className="text-xs font-mono font-extrabold text-emerald-300">{pathway.finalAnswer}</span>
            </div>
          </div>
        )}

        {/* SKILL 2.D: Predict Factors of Change */}
        {activeTab === '2D' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">2.D · Predict Factor of Change</h3>
              <span className="text-[10px] text-amber-300 font-semibold">Functional Scaling</span>
            </div>

            {predictions.map((pr) => {
              const selected = predAnswers[pr.id];
              const isRight = selected === pr.correctOptionId;
              return (
                <div
                  key={pr.id}
                  className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-sky-400">{pr.ekTag}</span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(pr.preset)}
                      className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-[10px] font-bold text-sky-200"
                    >
                      {pr.presetLabel}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-200 leading-snug">{pr.prompt}</p>
                  <div className="grid grid-cols-3 gap-1">
                    {pr.options.map((opt) => {
                      const picked = selected === opt.id;
                      const revealRight = selected && opt.id === pr.correctOptionId;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPredAnswers((prev) => ({ ...prev, [pr.id]: opt.id }))}
                          className={`py-1.5 px-1.5 rounded-md border text-[10.5px] font-bold transition-colors ${
                            picked
                              ? isRight
                                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                                : 'bg-rose-500/25 border-rose-400 text-rose-100'
                              : revealRight
                                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {selected && (
                    <div
                      className={`rounded-md p-2 text-[11px] leading-snug border ${
                        isRight
                          ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                          : 'bg-amber-950/50 border-amber-500/40 text-amber-200'
                      }`}
                    >
                      {pr.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* SKILL 3.A: Experimental Design Procedure */}
        {activeTab === '3A' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">3.A · Experimental Procedure</h3>
              <button
                type="button"
                onClick={() => onApplyPreset({ mode: 'unknown_lab_3a' })}
                className="px-2 py-0.5 rounded bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/50 text-[10px] font-bold text-sky-100"
              >
                Open ρ Lab
              </button>
            </div>

            {procedures.map((step) => {
              const selected = procAnswers[step.id];
              const isRight = selected === step.correctOptionId;
              return (
                <div
                  key={step.id}
                  className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-2"
                >
                  <p className="text-[11px] font-semibold text-slate-100 leading-snug">{step.question}</p>
                  <div className="space-y-1.5">
                    {step.options.map((opt) => {
                      const picked = selected === opt.id;
                      const showRight = selected && opt.id === step.correctOptionId;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setProcAnswers((prev) => ({ ...prev, [step.id]: opt.id }))}
                          className={`w-full text-left px-2.5 py-1.5 rounded-md border text-[11px] leading-snug transition-colors ${
                            picked
                              ? isRight
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                : 'bg-rose-500/20 border-rose-400 text-rose-100'
                              : showRight
                                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {selected && (
                    <div className="rounded-md p-2 text-[11px] leading-snug bg-sky-950/40 border border-sky-500/30 text-sky-100">
                      {step.rationale}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* SKILL 3.B: Apply Law / Model to Evaluate Claims */}
        {activeTab === '3B' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">3.B · Evaluate Physical Claims</h3>
              <span className="text-[10px] text-amber-300 font-semibold">Apply Law / Model</span>
            </div>

            {claims.map((claim) => {
              const userChoice = claimAnswers[claim.id];
              const answered = userChoice !== undefined;
              const isCorrect = answered && userChoice === claim.isSupported;
              return (
                <div
                  key={claim.id}
                  className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-sky-400">{claim.ekTag}</span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(claim.preset)}
                      className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-[10px] font-bold text-sky-200"
                    >
                      {claim.presetLabel}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-200 leading-snug italic">{claim.statement}</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setClaimAnswers((prev) => ({ ...prev, [claim.id]: true }))}
                      className={`py-1.5 rounded-md text-[11px] font-bold border transition-colors ${
                        userChoice === true
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      Support Claim
                    </button>
                    <button
                      type="button"
                      onClick={() => setClaimAnswers((prev) => ({ ...prev, [claim.id]: false }))}
                      className={`py-1.5 rounded-md text-[11px] font-bold border transition-colors ${
                        userChoice === false
                          ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      Refute Claim
                    </button>
                  </div>
                  {answered && (
                    <div
                      className={`rounded-md p-2 text-[11px] leading-snug border ${
                        isCorrect
                          ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                          : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                      }`}
                    >
                      <div className="flex items-center gap-1 font-bold mb-0.5">
                        {isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{isCorrect ? 'Correct!' : 'Review the Principle:'}</span>
                      </div>
                      {claim.lawJustification}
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
