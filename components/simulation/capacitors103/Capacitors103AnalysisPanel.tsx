'use client';

import React, { useState } from 'react';
import {
  Activity,
  BookOpen,
  CheckCircle2,
  Play,
  Scale,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  Capacitors103Evaluation,
  Capacitors103Params,
  LAW_CHALLENGES_103,
} from '@/lib/physics/capacitors-10-3';

export type AnalysisTab103 = 'sketches' | 'derive' | 'predict' | 'apply';

interface Capacitors103AnalysisPanelProps {
  params: Capacitors103Params;
  evaluation: Capacitors103Evaluation;
  activeTab: AnalysisTab103;
  onTabChange: (tab: AnalysisTab103) => void;
  onLoadPreset: (preset: Partial<Capacitors103Params>) => void;
}

export const Capacitors103AnalysisPanel: React.FC<Capacitors103AnalysisPanelProps> = ({
  params,
  evaluation,
  activeTab,
  onTabChange,
  onLoadPreset,
}) => {
  const [revealedSteps, setRevealedSteps] = useState<number>(3);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});

  const tabs: { id: AnalysisTab103; label: string; icon: React.ReactNode }[] = [
    { id: 'sketches', label: '1.C Sketches', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'derive', label: '2.A Derive', icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: 'predict', label: '2.D Predict', icon: <TrendingUp className="w-3.5 h-3.5" /> },
    { id: 'apply', label: '3.B Apply', icon: <Scale className="w-3.5 h-3.5" /> },
  ];

  const svgW = 292;
  const svgH = 104;
  const padX = 28;
  const padY = 14;
  const plotW = svgW - padX * 2;
  const plotH = svgH - padY * 2;

  // Mode 1 SVG helpers: Q vs ΔV and C vs d
  const maxVPlot = 26;
  const maxQPlot = Math.max(25, evaluation.parallel.chargeNc * 1.25);
  const qLineX2 = padX + plotW;
  const qAtMaxV = evaluation.parallel.capacitancePf * 1e-3 * maxVPlot; // pF*1e-3 * V = nC
  const qLineY2 = padY + plotH - Math.min(1, qAtMaxV / maxQPlot) * plotH;
  const curVX = padX + Math.min(1, evaluation.parallel.voltageV / maxVPlot) * plotW;
  const curQY = padY + plotH - Math.min(1, evaluation.parallel.chargeNc / maxQPlot) * plotH;

  // Hyperbola C vs d (0.5 .. 5.0 mm)
  const cAtMinD = (evaluation.parallel.kappa * 8.8541878 * evaluation.parallel.areaM2) / 0.0005; // pF (using 8.854 pF/m)
  const maxCPlot = Math.max(2000, cAtMinD * 0.55);
  const cCurvePts: string[] = [];
  for (let i = 0; i <= 24; i++) {
    const dMm = 0.5 + (i / 24) * 4.5;
    const cVal = (evaluation.parallel.kappa * 8.8541878 * evaluation.parallel.areaM2) / (dMm * 1e-3);
    const x = padX + (i / 24) * plotW;
    const y = padY + plotH - Math.min(1, cVal / maxCPlot) * plotH;
    cCurvePts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  const curDX = padX + ((params.separationMm - 0.5) / 4.5) * plotW;
  const curCY = padY + plotH - Math.min(1, evaluation.parallel.capacitancePf / maxCPlot) * plotH;

  // Mode 2 SVG helpers: parabolic trajectory y(x) inside plates ±d/2
  const def = evaluation.deflection;
  const mapDefX = (xCm: number) => padX + (xCm / def.lengthCm) * plotW;
  const mapDefY = (yCm: number) => padY + plotH / 2 - (yCm / def.separationCm) * plotH;
  const defLinePts = def.trajectory.map(pt => `${mapDefX(pt.xCm).toFixed(1)},${mapDefY(pt.yCm).toFixed(1)}`).join(' ');
  // Comparison dashed curve at 2*v0 (quarter deflection)
  const fastLinePts = def.trajectory
    .map(pt => `${mapDefX(pt.xCm).toFixed(1)},${mapDefY(pt.yCm * 0.25).toFixed(1)}`)
    .join(' ');

  // Mode 3 SVG helpers: V(q) triangle area = U_C = ½ Q ΔV
  const en = evaluation.energy;
  const triX = padX + en.chargeFrac * plotW;
  const triY = padY + plotH - en.chargeFrac * plotH;
  const triPoly = `${padX},${padY + plotH} ${triX.toFixed(1)},${padY + plotH} ${triX.toFixed(1)},${triY.toFixed(1)}`;

  // Mode 4 SVG helpers: E(r)/E(a) for parallel (1), cylindrical (a/r), spherical (a²/r²)
  const geom = evaluation.geometry;
  const buildRadialLine = (kind: 'parallel' | 'cylindrical' | 'spherical') => {
    const pts: string[] = [];
    const a = geom.innerRadiusMm;
    const b = geom.outerRadiusMm;
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const r = a + u * (b - a);
      const val = kind === 'parallel' ? 1 : kind === 'cylindrical' ? a / r : (a * a) / (r * r);
      pts.push(`${(padX + u * plotW).toFixed(1)},${(padY + plotH - val * plotH).toFixed(1)}`);
    }
    return pts.join(' ');
  };

  return (
    <aside
      data-testid="capacitors103-analysis-panel"
      className="fixed top-[72px] right-4 bottom-16 z-20 w-[348px] flex flex-col rounded-2xl bg-[var(--surface-elevated)]/95 border border-sky-400/25 shadow-2xl overflow-hidden"
    >
      {/* 4 AP Suggested Skills Tabs: 1.C, 2.A, 2.D, 3.B */}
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
        {/* TAB 1: SKILL 1.C — QUALITATIVE GRAPH SKETCHES & DATA TABLE     */}
        {/* ============================================================== */}
        {activeTab === 'sketches' && (
          <>
            {params.mode === 'parallel_plate' && (
              <>
                <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold tracking-wider text-sky-300">
                      <span className="uppercase">1.C · Charge vs. Voltage</span> Q(ΔV)
                    </span>
                    <span className="text-[10px] font-mono text-emerald-300">slope = C</span>
                  </div>
                  <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-[104px] rounded-lg bg-[var(--surface-canvas)] border border-slate-800">
                    <line x1={padX} y1={padY + plotH} x2={svgW - padX} y2={padY + plotH} stroke="#334155" strokeWidth="1" />
                    <line x1={padX} y1={padY} x2={padX} y2={padY + plotH} stroke="#334155" strokeWidth="1" />
                    {/* Area under line */}
                    <polygon
                      points={`${padX},${padY + plotH} ${curVX.toFixed(1)},${padY + plotH} ${curVX.toFixed(1)},${curQY.toFixed(1)}`}
                      fill="rgba(56, 189, 248, 0.14)"
                    />
                    <line x1={padX} y1={padY + plotH} x2={qLineX2} y2={qLineY2} stroke="#38bdf8" strokeWidth="2.1" />
                    <circle cx={curVX} cy={curQY} r="4.2" fill="#10b981" stroke="#ecfdf5" strokeWidth="1.2" />
                    <text x={3} y={18} fill="#94a3b8" fontSize="8.5" fontFamily="monospace">Q(nC)</text>
                    <text x={svgW - padX - 24} y={svgH - 2} fill="#94a3b8" fontSize="8.5" fontFamily="monospace">ΔV (V)</text>
                    <text x={padX + 6} y={22} fill="#6ee7b7" fontSize="8.5" fontFamily="monospace">
                      C = {evaluation.parallel.capacitancePf.toFixed(0)} pF
                    </text>
                  </svg>
                </div>

                <div className="rounded-xl bg-[var(--surface-elevated)] border border-amber-400/20 p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold tracking-wider text-amber-300">
                      <span className="uppercase">1.C · Inverse Separation</span> C(d) ∝ 1/d
                    </span>
                    <span className="text-[10px] font-mono text-amber-200">d (mm)</span>
                  </div>
                  <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-[104px] rounded-lg bg-[var(--surface-canvas)] border border-slate-800">
                    <line x1={padX} y1={padY + plotH} x2={svgW - padX} y2={padY + plotH} stroke="#334155" strokeWidth="1" />
                    <line x1={padX} y1={padY} x2={padX} y2={padY + plotH} stroke="#334155" strokeWidth="1" />
                    <polyline fill="none" stroke="#f59e0b" strokeWidth="2.1" points={cCurvePts.join(' ')} />
                    <circle cx={curDX} cy={curCY} r="4.2" fill="#fbbf24" stroke="#fffbeb" strokeWidth="1.2" />
                    <text x={3} y={18} fill="#fbbf24" fontSize="8.5" fontFamily="monospace">C(pF)</text>
                    <text x={padX + 2} y={svgH - 2} fill="#94a3b8" fontSize="8.5" fontFamily="monospace">0.5</text>
                    <text x={svgW - padX - 28} y={svgH - 2} fill="#94a3b8" fontSize="8.5" fontFamily="monospace">5.0 mm</text>
                  </svg>
                </div>
              </>
            )}

            {params.mode === 'particle_deflection' && (
              <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold tracking-wider text-sky-300">
                    <span className="uppercase">1.C · Parabolic Path</span> y(x) vs. 2v₀
                  </span>
                  <span className="text-[10px] font-mono text-emerald-300">a_y = qE/m</span>
                </div>
                <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-[112px] rounded-lg bg-[var(--surface-canvas)] border border-slate-800">
                  {/* Top + plate and Bottom - plate walls */}
                  <line x1={padX} y1={padY} x2={svgW - padX} y2={padY} stroke="#f43f5e" strokeWidth="2" />
                  <line x1={padX} y1={padY + plotH} x2={svgW - padX} y2={padY + plotH} stroke="#38bdf8" strokeWidth="2" />
                  <line x1={padX} y1={padY + plotH / 2} x2={svgW - padX} y2={padY + plotH / 2} stroke="#1e293b" strokeWidth="1" strokeDasharray="3 3" />
                  <polyline fill="none" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" points={fastLinePts} />
                  <polyline fill="none" stroke="#38bdf8" strokeWidth="2.2" points={defLinePts} />
                  <circle cx={mapDefX(def.currentXCm)} cy={mapDefY(def.currentYCm)} r="4.2" fill="#f59e0b" stroke="#fff" strokeWidth="1.1" />
                  <text x={4} y={padY + 4} fill="#fda4af" fontSize="8" fontFamily="monospace">+V/2</text>
                  <text x={4} y={padY + plotH + 2} fill="#7dd3fc" fontSize="8" fontFamily="monospace">−V/2</text>
                  <text x={svgW - padX - 42} y={padY + plotH - 4} fill="#94a3b8" fontSize="8" fontFamily="monospace">2v₀ (¼Δy)</text>
                </svg>
              </div>
            )}

            {params.mode === 'energy_work' && (
              <div className="rounded-xl bg-[var(--surface-elevated)] border border-amber-400/20 p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold tracking-wider text-amber-300">
                    <span className="uppercase">1.C · Charging Area</span> V(q) = q/C
                  </span>
                  <span className="text-[10px] font-mono text-amber-200">Area = ½QΔV</span>
                </div>
                <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-[112px] rounded-lg bg-[var(--surface-canvas)] border border-slate-800">
                  <line x1={padX} y1={padY + plotH} x2={svgW - padX} y2={padY + plotH} stroke="#334155" strokeWidth="1" />
                  <line x1={padX} y1={padY} x2={padX} y2={padY + plotH} stroke="#334155" strokeWidth="1" />
                  {/* Battery work rectangle QΔV dashed reference */}
                  <rect
                    x={padX}
                    y={padY}
                    width={plotW}
                    height={plotH}
                    fill="none"
                    stroke="#334155"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  {/* Shaded stored energy triangle */}
                  <polygon points={triPoly} fill="rgba(245, 158, 11, 0.28)" stroke="#f59e0b" strokeWidth="1.6" />
                  <line x1={padX} y1={padY + plotH} x2={padX + plotW} y2={padY} stroke="#fbbf24" strokeWidth="2" />
                  <text x={3} y={18} fill="#fde68a" fontSize="8.5" fontFamily="monospace">V (V)</text>
                  <text x={svgW - padX - 24} y={svgH - 2} fill="#94a3b8" fontSize="8.5" fontFamily="monospace">q (nC)</text>
                  <text x={padX + plotW * 0.45} y={padY + plotH - 12} fill="#fcd34d" fontSize="8.5" fontFamily="monospace">
                    U = {en.currentStoredEnergyMicroJ.toFixed(2)} μJ
                  </text>
                </svg>
              </div>
            )}

            {params.mode === 'geometries_boundary' && (
              <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold tracking-wider text-sky-300">
                    <span className="uppercase">1.C · Radial Field Sketch</span> E(r) / E(a)
                  </span>
                  <span className="text-[10px] font-mono text-emerald-300">a ≤ r ≤ b</span>
                </div>
                <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-[112px] rounded-lg bg-[var(--surface-canvas)] border border-slate-800">
                  <line x1={padX} y1={padY + plotH} x2={svgW - padX} y2={padY + plotH} stroke="#334155" strokeWidth="1" />
                  <line x1={padX} y1={padY} x2={padX} y2={padY + plotH} stroke="#334155" strokeWidth="1" />
                  <polyline
                    fill="none"
                    stroke="#10b981"
                    strokeWidth={geom.geometryId === 'parallel' ? '2.4' : '1.2'}
                    strokeDasharray={geom.geometryId === 'parallel' ? undefined : '3 3'}
                    points={buildRadialLine('parallel')}
                  />
                  <polyline
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth={geom.geometryId === 'cylindrical' ? '2.4' : '1.2'}
                    strokeDasharray={geom.geometryId === 'cylindrical' ? undefined : '3 3'}
                    points={buildRadialLine('cylindrical')}
                  />
                  <polyline
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth={geom.geometryId === 'spherical' ? '2.4' : '1.2'}
                    strokeDasharray={geom.geometryId === 'spherical' ? undefined : '3 3'}
                    points={buildRadialLine('spherical')}
                  />
                  <text x={4} y={19} fill="#94a3b8" fontSize="8" fontFamily="monospace">1.0</text>
                  <text x={padX} y={svgH - 2} fill="#6ee7b7" fontSize="8" fontFamily="monospace">Plate(1)</text>
                  <text x={padX + 66} y={svgH - 2} fill="#7dd3fc" fontSize="8" fontFamily="monospace">Cyl(1/r)</text>
                  <text x={padX + 132} y={svgH - 2} fill="#fcd34d" fontSize="8" fontFamily="monospace">Sph(1/r²)</text>
                </svg>
              </div>
            )}

            {/* Live Quantitative State Table */}
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3 space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                1.C · Live Physical Properties Table
              </div>
              <div className="grid grid-cols-[118px_1fr_82px] gap-1 text-[10px] font-semibold text-slate-400 border-b border-slate-800 pb-1">
                <span>Property</span>
                <span className="text-right">Relation</span>
                <span className="text-right">Live Value</span>
              </div>

              {params.mode === 'parallel_plate' && (
                <div className="space-y-1.5 font-mono tabular-nums text-[10.5px]">
                  <div className="grid grid-cols-[118px_1fr_82px] gap-1">
                    <span className="font-sans text-slate-300">Capacitance C</span>
                    <span className="text-right text-slate-400">κε₀A / d</span>
                    <span className="text-right text-emerald-300">{evaluation.parallel.capacitancePf.toFixed(1)} pF</span>
                  </div>
                  <div className="grid grid-cols-[118px_1fr_82px] gap-1">
                    <span className="font-sans text-slate-300">Surface σ</span>
                    <span className="text-right text-slate-400">Q / A</span>
                    <span className="text-right text-rose-300">{evaluation.parallel.sigmaMicroCPerM2.toFixed(3)} μC/m²</span>
                  </div>
                  <div className="grid grid-cols-[118px_1fr_82px] gap-1">
                    <span className="font-sans text-slate-300">Field E</span>
                    <span className="text-right text-slate-400">ΔV / d</span>
                    <span className="text-right text-sky-300">{evaluation.parallel.electricFieldKvPerM.toFixed(1)} kV/m</span>
                  </div>
                  <div className="grid grid-cols-[118px_1fr_82px] gap-1 border-t border-slate-800/80 pt-1">
                    <span className="font-sans font-semibold text-slate-200">Energy U_C</span>
                    <span className="text-right text-slate-400">½ Q ΔV</span>
                    <span className="text-right font-bold text-amber-300">{evaluation.parallel.energyNj.toFixed(1)} nJ</span>
                  </div>
                </div>
              )}

              {params.mode === 'particle_deflection' && (
                <div className="space-y-1.5 font-mono tabular-nums text-[10.5px]">
                  <div className="grid grid-cols-[118px_1fr_82px] gap-1">
                    <span className="font-sans text-slate-300">Field E</span>
                    <span className="text-right text-slate-400">ΔV / d</span>
                    <span className="text-right text-sky-300">{def.eFieldKvPerM.toFixed(1)} kV/m</span>
                  </div>
                  <div className="grid grid-cols-[118px_1fr_82px] gap-1">
                    <span className="font-sans text-slate-300">Transit Time t</span>
                    <span className="text-right text-slate-400">L / v₀</span>
                    <span className="text-right text-slate-200">{def.transitTimeNs.toFixed(1)} ns</span>
                  </div>
                  <div className="grid grid-cols-[118px_1fr_82px] gap-1">
                    <span className="font-sans text-slate-300">Deflection Δy</span>
                    <span className="text-right text-slate-400">½ a_y t²</span>
                    <span className="text-right text-emerald-300">
                      {def.deflectionAtExitCm >= 0 ? '+' : ''}
                      {def.deflectionAtExitCm.toFixed(2)} cm
                    </span>
                  </div>
                  <div className="grid grid-cols-[118px_1fr_82px] gap-1 border-t border-slate-800/80 pt-1">
                    <span className="font-sans font-semibold text-slate-200">Kinetic Gain</span>
                    <span className="text-right text-slate-400">|q| E |Δy|</span>
                    <span className="text-right font-bold text-amber-300">{def.deltaKEEv.toFixed(1)} eV</span>
                  </div>
                </div>
              )}

              {params.mode === 'energy_work' && (
                <div className="space-y-1.5 font-mono tabular-nums text-[10.5px]">
                  <div className="grid grid-cols-[118px_1fr_82px] gap-1">
                    <span className="font-sans text-slate-300">Base Energy U₀</span>
                    <span className="text-right text-slate-400">½ C₀ ΔV₀²</span>
                    <span className="text-right text-slate-200">{en.baseEnergyMicroJ.toFixed(2)} μJ</span>
                  </div>
                  <div className="grid grid-cols-[118px_1fr_82px] gap-1">
                    <span className="font-sans text-slate-300">Mech Work W_ext</span>
                    <span className="text-right text-slate-400">∫ F_ext dx</span>
                    <span className="text-right text-emerald-300">+{en.externalMechanicalWorkMicroJ.toFixed(2)} μJ</span>
                  </div>
                  <div className="grid grid-cols-[118px_1fr_82px] gap-1">
                    <span className="font-sans text-slate-300">Battery W_batt</span>
                    <span className="text-right text-slate-400">ΔQ · ΔV₀</span>
                    <span className="text-right text-sky-300">{en.batteryWorkMicroJ.toFixed(2)} μJ</span>
                  </div>
                  <div className="grid grid-cols-[118px_1fr_82px] gap-1 border-t border-slate-800/80 pt-1">
                    <span className="font-sans font-semibold text-slate-200">Net ΔU_C</span>
                    <span className="text-right text-slate-400">W_ext+W_b</span>
                    <span className="text-right font-bold text-amber-300">
                      {en.deltaEnergyMicroJ >= 0 ? '+' : ''}
                      {en.deltaEnergyMicroJ.toFixed(2)} μJ
                    </span>
                  </div>
                </div>
              )}

              {params.mode === 'geometries_boundary' && (
                <div className="space-y-1.5 font-mono tabular-nums text-[10.5px]">
                  <div className="grid grid-cols-[118px_1fr_82px] gap-1">
                    <span className="font-sans text-slate-300">Parallel-Plate</span>
                    <span className="text-right text-slate-400">κε₀A / d</span>
                    <span className="text-right text-emerald-300">{geom.parallelCapPf.toFixed(1)} pF</span>
                  </div>
                  <div className="grid grid-cols-[118px_1fr_82px] gap-1">
                    <span className="font-sans text-slate-300">Coaxial Cylinder</span>
                    <span className="text-right text-slate-400">2πκε₀L/ln</span>
                    <span className="text-right text-sky-300">{geom.cylindricalCapPf.toFixed(1)} pF</span>
                  </div>
                  <div className="grid grid-cols-[118px_1fr_82px] gap-1">
                    <span className="font-sans text-slate-300">Concentric Sphere</span>
                    <span className="text-right text-slate-400">4πκε₀ab/d</span>
                    <span className="text-right text-amber-300">{geom.sphericalCapPf.toFixed(1)} pF</span>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* ============================================================== */}
        {/* TAB 2: SKILL 2.A — SYMBOLIC DERIVATION PATHWAYS                */}
        {/* ============================================================== */}
        {activeTab === 'derive' && (
          <div className="space-y-3">
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/25 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  2.A · Symbolic Derivation Pathway
                </span>
                <span className="text-[10px] font-mono text-amber-300">
                  {evaluation.activeDerivation.ekRef}
                </span>
              </div>
              <div className="text-[12px] font-bold text-slate-100 leading-snug">
                {evaluation.activeDerivation.title}
              </div>
              <div className="rounded-lg bg-[var(--surface-canvas)] border border-slate-800 px-2.5 py-1.5 font-mono text-[10.5px] text-emerald-300">
                Target: {evaluation.activeDerivation.targetExpression}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setRevealedSteps(s => (s >= evaluation.activeDerivation.steps.length ? 1 : s + 1))
                }
                className="flex-1 py-1.5 px-3 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-sky-200 font-semibold text-[11px] transition-colors"
              >
                Reveal Next Step ({Math.min(revealedSteps, evaluation.activeDerivation.steps.length)}/
                {evaluation.activeDerivation.steps.length})
              </button>
              <button
                type="button"
                onClick={() => setRevealedSteps(1)}
                className="py-1.5 px-2.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-300 text-[11px]"
              >
                Step-by-Step
              </button>
            </div>

            <div className="space-y-2">
              {evaluation.activeDerivation.steps.slice(0, revealedSteps).map(step => (
                <div
                  key={step.stepNumber}
                  className="rounded-xl bg-[var(--surface-elevated)] border border-slate-800 p-3 space-y-1.5"
                >
                  <div className="text-[10.5px] font-bold text-amber-300">
                    Step {step.stepNumber} · {step.title}
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] border border-slate-800/90 px-2.5 py-1.5 font-mono text-[10.5px] text-sky-200">
                    {step.equation}
                  </div>
                  <p className="text-[10.5px] text-slate-400 leading-relaxed">{step.justification}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-2.5 space-y-1">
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
        {/* TAB 3: SKILL 2.D — FUNCTIONAL DEPENDENCE & FACTOR PREDICTIONS  */}
        {/* ============================================================== */}
        {activeTab === 'predict' && (
          <div className="space-y-2.5">
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3 space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                2.D · Functional Dependence & Factor Scaling
              </div>
              <div className="text-[11px] font-semibold text-slate-100">
                {evaluation.factorHeading}
              </div>
            </div>

            {evaluation.factorRows.map(row => (
              <div
                key={row.id}
                className="rounded-xl bg-[var(--surface-elevated)] border border-slate-800 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-100">{row.quantity}</span>
                  <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/30 whitespace-nowrap">
                    {row.dependence}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 font-mono tabular-nums text-[10.5px]">
                  <div className="rounded-lg bg-[var(--surface-canvas)] border border-slate-800 px-2 py-1.5">
                    <div className="text-[9px] font-sans text-sky-300">
                      {params.mode === 'parallel_plate' ? 'Battery (ΔV const)' : 'Case A'}
                    </div>
                    <div className="text-slate-100 font-semibold">{row.batteryFactor}</div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] border border-slate-800 px-2 py-1.5">
                    <div className="text-[9px] font-sans text-amber-300">
                      {params.mode === 'parallel_plate' ? 'Isolated (Q const)' : 'Case B'}
                    </div>
                    <div className="text-slate-100 font-semibold">{row.isolatedFactor}</div>
                  </div>
                </div>
                <p className="text-[10.5px] text-slate-400 leading-snug">{row.explanation}</p>
              </div>
            ))}
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB 4: SKILL 3.B — APPLY LAWS TO MAKE A CLAIM                  */}
        {/* ============================================================== */}
        {activeTab === 'apply' && (
          <div className="space-y-3">
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-sky-400/20 p-3 space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                3.B · Apply Capacitor Laws to Make a Claim
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Predict how C, Q, ΔV, E, and U_C behave under constraints, then load each setup directly in 3D.
              </p>
            </div>

            {LAW_CHALLENGES_103.map(ch => {
              const picked = selectedAnswers[ch.id];
              const isCorrect = picked === ch.correctOptionId;
              return (
                <div
                  key={ch.id}
                  className="rounded-xl bg-[var(--surface-elevated)] border border-slate-800 p-3 space-y-2.5"
                >
                  <div className="space-y-1">
                    <div className="text-[10px] font-mono text-sky-300">
                      {ch.ekRef} · {ch.title}
                    </div>
                    <p className="text-[11px] text-slate-200 leading-relaxed">{ch.prompt}</p>
                  </div>

                  <div className="space-y-1.5">
                    {ch.options.map(opt => {
                      const active = picked === opt.id;
                      const showRight = active && opt.id === ch.correctOptionId;
                      const showWrong = active && opt.id !== ch.correctOptionId;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSelectedAnswers(prev => ({ ...prev, [ch.id]: opt.id }))}
                          className={`w-full text-left px-2.5 py-2 rounded-lg border text-[10.5px] leading-snug transition-colors ${
                            showRight
                              ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                              : showWrong
                                ? 'bg-rose-500/20 border-rose-400/60 text-rose-100'
                                : 'bg-[var(--surface-canvas)] border-slate-800 text-slate-300 hover:border-sky-400/40 hover:text-white'
                          }`}
                        >
                          {opt.text}
                        </button>
                      );
                    })}
                  </div>

                  {picked && (
                    <div
                      className={`rounded-lg p-2.5 text-[10.5px] leading-relaxed border ${
                        isCorrect
                          ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-100'
                          : 'bg-rose-500/12 border-rose-400/40 text-rose-100'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold mb-1">
                        {isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        )}
                        <span>{isCorrect ? 'Correct AP Claim' : 'Re-check Physical Law'}</span>
                      </div>
                      <p>{ch.explanation}</p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => onLoadPreset(ch.presetToLoad)}
                    className="w-full py-1.5 px-2.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-sky-200 font-semibold text-[10.5px] flex items-center justify-center gap-1.5 transition-colors"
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

export default Capacitors103AnalysisPanel;
