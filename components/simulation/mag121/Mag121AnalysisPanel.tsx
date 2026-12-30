'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Compass,
  FlaskConical,
  GitCompare,
  LineChart,
  Scale,
  XCircle,
} from 'lucide-react';
import {
  type Mag121Params,
  type Mag121Result,
  type Mag121SkillTab,
  MAGNETIC_MATERIALS,
  SKILL_3B_SCENARIOS,
  SKILL_3C_CLAIMS,
  computeMaterialDomains,
  computePermeabilityLab,
} from '@/lib/physics/magnetic-fields-12-1';

interface Mag121AnalysisPanelProps {
  params: Mag121Params;
  result: Mag121Result;
  activeTab: Mag121SkillTab;
  onSelectTab: (tab: Mag121SkillTab) => void;
  onApplyPreset: (patch: Partial<Mag121Params>) => void;
}

const SKILL_TABS: Array<{ id: Mag121SkillTab; short: string; label: string; icon: React.ReactNode }> = [
  { id: '1.A', short: '1.A', label: 'Diagrams & Tables', icon: <LineChart className="w-3.5 h-3.5" /> },
  { id: '2.C', short: '2.C', label: 'Compare', icon: <GitCompare className="w-3.5 h-3.5" /> },
  { id: '3.B', short: '3.B', label: 'Law → Claim', icon: <Scale className="w-3.5 h-3.5" /> },
  { id: '3.C', short: '3.C', label: 'Justify', icon: <FlaskConical className="w-3.5 h-3.5" /> },
];

export function Mag121AnalysisPanel({
  params,
  result,
  activeTab,
  onSelectTab,
  onApplyPreset,
}: Mag121AnalysisPanelProps) {
  const [selected3B, setSelected3B] = useState<Record<string, string>>({});
  const [selected3C, setSelected3C] = useState<Record<string, 'support' | 'refute'>>({});

  // Precompute quantitative comparisons for Skill 2.C
  const ferroRemoved = computeMaterialDomains('ferromagnetic_iron', 30, true, 1);
  const paraRemoved = computeMaterialDomains('paramagnetic_aluminum', 30, true, 1);
  const diaApplied = computeMaterialDomains('diamagnetic_bismuth', 30, false, 0);

  const permRoom = computePermeabilityLab('ferromagnetic_iron', 12, 300, 0);
  const permSaturated = computePermeabilityLab('ferromagnetic_iron', 100, 300, 0);
  const permAboveCurie = computePermeabilityLab('ferromagnetic_iron', 12, 1150, 0);
  const permHardAxis = computePermeabilityLab('ferromagnetic_iron', 12, 300, 90);

  return (
    <aside
      aria-label="AP Physics C Topic 12.1 Skills Analysis"
      className="fixed right-3 top-[68px] bottom-14 w-[348px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-sky-500/20 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Compass className="w-4 h-4 text-sky-400" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-sky-200">
            AP CED Skills · 12.1
          </span>
        </div>
        <span className="text-[10px] font-mono text-sky-300/80">1.A · 2.C · 3.B · 3.C</span>
      </div>

      {/* Exact 4 CED Skill Tabs */}
      <div role="tablist" aria-label="Topic 12.1 Suggested Skills" className="grid grid-cols-4 gap-1 p-2 border-b border-sky-500/15 bg-[var(--surface-canvas)]">
        {SKILL_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectTab(tab.id)}
              className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg border text-[10px] font-bold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                  : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <span className="flex items-center gap-1">
                {tab.icon}
                <span>{tab.short}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Skill Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {/* ================================================================= */}
        {/* SKILL 1.A: DIAGRAMS, TABLES, CHARTS & SCHEMATICS                  */}
        {/* ================================================================= */}
        {activeTab === '1.A' && (
          <div className="space-y-3">
            <div className="p-2.5 rounded-lg bg-sky-950/40 border border-sky-500/25">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Skill 1.A · Representations & Data Tables
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                Create diagrams, tables, charts, or schematics synced live with your active bench apparatus.
              </p>
            </div>

            {params.mode === 'dipole_gauss' && (
              <>
                {/* Gauss's Law Flux Balance Table */}
                <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-emerald-300">
                      Gauss’s Law Surface Flux Audit
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {result.gauss.box.label}
                    </span>
                  </div>
                  <table className="w-full text-[11px] font-mono tabular-nums border-collapse">
                    <tbody>
                      <tr className="border-b border-slate-800/80">
                        <td className="py-1 text-slate-400">Outward Flux (Φ_out)</td>
                        <td className="py-1 text-right text-rose-300 font-bold">
                          +{result.gauss.fluxOutMicroWb.toFixed(2)} μWb
                        </td>
                      </tr>
                      <tr className="border-b border-slate-800/80">
                        <td className="py-1 text-slate-400">Inward Flux (Φ_in)</td>
                        <td className="py-1 text-right text-sky-300 font-bold">
                          {result.gauss.fluxInMicroWb.toFixed(2)} μWb
                        </td>
                      </tr>
                      {params.gaussPreset === 'north_pole_only' && (
                        <tr className="border-b border-slate-800/80">
                          <td className="py-1 text-amber-300/90">Cut Face (Internal S→N)</td>
                          <td className="py-1 text-right text-amber-300 font-bold">
                            {result.gauss.internalCutFaceFluxMicroWb.toFixed(2)} μWb
                          </td>
                        </tr>
                      )}
                      <tr>
                        <td className="pt-1.5 font-sans font-bold text-emerald-300">
                          Net Flux (∮ B · dA)
                        </td>
                        <td className="pt-1.5 text-right text-emerald-300 font-extrabold">
                          {Math.abs(result.gauss.fluxNetMicroWb) < 0.08
                            ? '0.00 μWb'
                            : `${result.gauss.fluxNetMicroWb.toFixed(2)} μWb`}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Live |B(r)| vs r Falloff Chart (Axial vs Equatorial) */}
                <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-sky-200">
                      Dipole Decay |B(r)| vs Distance r
                    </span>
                    <span className="text-[10px] font-mono text-amber-300">B ∝ 1/r³</span>
                  </div>
                  {(() => {
                    const maxB = Math.max(
                      0.5,
                      ...result.radialCurve.map((pt) => pt.bAxialMT),
                    );
                    const toX = (rM: number) => 34 + ((rM - 0.1) / 0.26) * 246;
                    const toY = (bMT: number) => 112 - (Math.min(bMT, maxB) / maxB) * 92;
                    const axialPts = result.radialCurve
                      .map((p) => `${toX(p.rM).toFixed(1)},${toY(p.bAxialMT).toFixed(1)}`)
                      .join(' ');
                    const eqPts = result.radialCurve
                      .map((p) => `${toX(p.rM).toFixed(1)},${toY(p.bEquatorialMT).toFixed(1)}`)
                      .join(' ');
                    const probeX = toX(Math.max(0.1, Math.min(0.36, params.probeRadiusM)));
                    const probeY = toY(result.probe.bMagMT);

                    return (
                      <svg viewBox="0 0 296 132" className="w-full h-32 rounded bg-[var(--surface-canvas)] border border-slate-800/80">
                        <line x1="34" y1="112" x2="282" y2="112" stroke="#334155" strokeWidth="1" />
                        <line x1="34" y1="16" x2="34" y2="112" stroke="#334155" strokeWidth="1" />
                        <polyline fill="none" stroke="#38bdf8" strokeWidth="2.2" points={axialPts} />
                        <polyline fill="none" stroke="#a78bfa" strokeWidth="2" strokeDasharray="4 3" points={eqPts} />
                        <circle cx={probeX} cy={probeY} r="4.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.5" />
                        <text x="158" y="127" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                          Distance r (10 cm → 36 cm)
                        </text>
                        <text x="14" y="64" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace" transform="rotate(-90 14 64)">
                          |B| (mT)
                        </text>
                        <text x="195" y="28" fill="#38bdf8" fontSize="9" fontFamily="monospace">
                          — Axial (0°)
                        </text>
                        <text x="195" y="40" fill="#a78bfa" fontSize="9" fontFamily="monospace">
                          -- Equator (90°)
                        </text>
                      </svg>
                    );
                  })()}
                </div>
              </>
            )}

            {params.mode === 'two_dipoles_earth' && (
              <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5 space-y-2">
                {params.twoDipoleSubMode === 'two_magnets' ? (
                  <>
                    <div className="text-[11px] font-bold text-sky-200">
                      Two-Dipole Interaction Summary Table
                    </div>
                    <table className="w-full text-[11px] font-mono tabular-nums">
                      <tbody>
                        <tr className="border-b border-slate-800">
                          <td className="py-1 text-slate-400">Facing Poles</td>
                          <td className="py-1 text-right text-slate-100">{result.twoMagnets.facingPolesLabel}</td>
                        </tr>
                        <tr className="border-b border-slate-800">
                          <td className="py-1 text-slate-400">Interaction</td>
                          <td className={`py-1 text-right font-bold ${result.twoMagnets.interaction === 'attract' ? 'text-emerald-300' : 'text-rose-300'}`}>
                            {result.twoMagnets.interaction === 'attract' ? 'Attract' : 'Repel'}
                          </td>
                        </tr>
                        <tr className="border-b border-slate-800">
                          <td className="py-1 text-slate-400">Separation d</td>
                          <td className="py-1 text-right text-slate-100">{(params.magnetSeparationM * 100).toFixed(0)} cm</td>
                        </tr>
                        <tr className="border-b border-slate-800">
                          <td className="py-1 text-slate-400">Axial Dipole Force</td>
                          <td className="py-1 text-right text-amber-300 font-bold">{result.twoMagnets.forceNewtons.toFixed(2)} N</td>
                        </tr>
                        <tr>
                          <td className="py-1 text-slate-400">Midpoint |B|</td>
                          <td className="py-1 text-right text-sky-300 font-bold">
                            {result.twoMagnets.midpointBMagMT < 1e-4 ? '0.000 mT (Null)' : `${result.twoMagnets.midpointBMagMT.toFixed(3)} mT`}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </>
                ) : (
                  <>
                    <div className="text-[11px] font-bold text-sky-200">
                      Earth Dipole Field vs Latitude Table (12.1.B.4)
                    </div>
                    <table className="w-full text-[11px] font-mono tabular-nums">
                      <tbody>
                        <tr className="border-b border-slate-800">
                          <td className="py-1 text-slate-400">Latitude</td>
                          <td className="py-1 text-right text-slate-100">
                            {Math.abs(result.earth.latitudeDeg).toFixed(0)}° {result.earth.latitudeDeg >= 0 ? 'N' : 'S'}
                          </td>
                        </tr>
                        <tr className="border-b border-slate-800">
                          <td className="py-1 text-slate-400">Horizontal B_H</td>
                          <td className="py-1 text-right text-sky-300">{result.earth.bHorizontalUT.toFixed(1)} μT</td>
                        </tr>
                        <tr className="border-b border-slate-800">
                          <td className="py-1 text-slate-400">Vertical B_V</td>
                          <td className="py-1 text-right text-amber-300">{result.earth.bVerticalUT.toFixed(1)} μT</td>
                        </tr>
                        <tr className="border-b border-slate-800">
                          <td className="py-1 text-slate-400">Total |B|</td>
                          <td className="py-1 text-right text-emerald-300 font-bold">{result.earth.bTotalUT.toFixed(1)} μT</td>
                        </tr>
                        <tr>
                          <td className="py-1 text-slate-400">Dip Angle (Inclination)</td>
                          <td className="py-1 text-right text-slate-100 font-bold">{result.earth.inclinationDipDeg.toFixed(1)}°</td>
                        </tr>
                      </tbody>
                    </table>
                    <p className="text-[11px] text-slate-300 pt-1 leading-snug">
                      {result.earth.compassHeadingLabel}.
                    </p>
                  </>
                )}
              </div>
            )}

            {params.mode === 'materials_domains' && (
              <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5 space-y-2">
                <div className="text-[11px] font-bold text-sky-200">
                  Magnetic Material Classification Table (12.1.B.3)
                </div>
                <table className="w-full text-[10px] border-collapse">
                  <thead>
                    <tr className="text-slate-400 border-b border-slate-800">
                      <th className="py-1 text-left">Class</th>
                      <th className="py-1 text-left">In B_ext</th>
                      <th className="py-1 text-left">B_ext = 0</th>
                      <th className="py-1 text-right">μ vs μ₀</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { cls: 'ferromagnetic', name: 'Ferro (Fe, Ni, Co)', inB: 'Strong ∥', offB: 'Permanent', mu: 'μ ≫ μ₀' },
                      { cls: 'paramagnetic', name: 'Para (Al, Ti, Mg)', inB: 'Weak ∥', offB: 'Random (0)', mu: 'μ > μ₀' },
                      { cls: 'diamagnetic', name: 'Dia (All: Bi, Cu)', inB: 'Weak ∦', offB: 'Zero (0)', mu: 'μ < μ₀' },
                      { cls: 'vacuum', name: 'Vacuum', inB: 'None', offB: 'None', mu: 'μ = μ₀' },
                    ].map((row) => {
                      const isCurrent = result.material.spec.materialClass === row.cls;
                      return (
                        <tr
                          key={row.cls}
                          className={`border-b border-slate-800/60 ${
                            isCurrent ? 'bg-sky-500/20 text-sky-100 font-bold' : 'text-slate-300'
                          }`}
                        >
                          <td className="py-1.5 pr-1">{row.name}</td>
                          <td className="py-1.5 pr-1">{row.inB}</td>
                          <td className="py-1.5 pr-1">{row.offB}</td>
                          <td className="py-1.5 text-right font-mono">{row.mu}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {params.mode === 'permeability_lab' && (
              <div className="space-y-2.5">
                {/* B_inside vs B_0 Magnetization & Saturation Chart */}
                <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-sky-200">
                      Magnetization B(B₀) & Saturation
                    </span>
                    <span className="text-[10px] font-mono text-amber-300">
                      {result.permeability.spec.symbol}
                    </span>
                  </div>
                  {(() => {
                    const curve = result.permeability.bVsB0Curve;
                    const maxB = Math.max(120, ...curve.map((p) => p.bInsideMT));
                    const toX = (b0: number) => 34 + (b0 / 120) * 246;
                    const toY = (b: number) => 104 - (b / maxB) * 86;
                    const pts = curve.map((p) => `${toX(p.b0MT).toFixed(1)},${toY(p.bInsideMT).toFixed(1)}`).join(' ');
                    const curX = toX(params.appliedB0MT);
                    const curY = toY(result.permeability.bInsideMT);
                    return (
                      <svg viewBox="0 0 296 122" className="w-full h-28 rounded bg-[var(--surface-canvas)] border border-slate-800/80">
                        <line x1="34" y1="104" x2="282" y2="104" stroke="#334155" strokeWidth="1" />
                        <line x1="34" y1="14" x2="34" y2="104" stroke="#334155" strokeWidth="1" />
                        <polyline fill="none" stroke="#f59e0b" strokeWidth="2.2" points={pts} />
                        <circle cx={curX} cy={curY} r="4.5" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.5" />
                        <text x="158" y="118" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                          External Field B₀ (0 → 120 mT)
                        </text>
                        <text x="13" y="60" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace" transform="rotate(-90 13 60)">
                          B (mT)
                        </text>
                      </svg>
                    );
                  })()}
                </div>

                {/* μ_r(T) Temperature Dependence Chart */}
                <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-sky-200">
                      Permeability μ / μ₀ vs Temperature T
                    </span>
                    {result.permeability.spec.curieTempK && (
                      <span className="text-[10px] font-mono text-rose-300">
                        T_C = {result.permeability.spec.curieTempK} K
                      </span>
                    )}
                  </div>
                  {(() => {
                    const curve = result.permeability.muRVsTempCurve;
                    const maxMu = Math.max(2, ...curve.map((p) => p.muR));
                    const toX = (t: number) => 34 + ((t - 100) / 1300) * 246;
                    const toY = (m: number) => 104 - (m / maxMu) * 86;
                    const pts = curve.map((p) => `${toX(p.tempK).toFixed(1)},${toY(p.muR).toFixed(1)}`).join(' ');
                    const curX = toX(params.temperatureK);
                    const curY = toY(result.permeability.muR);
                    const tcX = result.permeability.spec.curieTempK
                      ? toX(result.permeability.spec.curieTempK)
                      : null;
                    return (
                      <svg viewBox="0 0 296 122" className="w-full h-28 rounded bg-[var(--surface-canvas)] border border-slate-800/80">
                        <line x1="34" y1="104" x2="282" y2="104" stroke="#334155" strokeWidth="1" />
                        <line x1="34" y1="14" x2="34" y2="104" stroke="#334155" strokeWidth="1" />
                        {tcX !== null && (
                          <line x1={tcX} y1="14" x2={tcX} y2="104" stroke="#f43f5e" strokeWidth="1.2" strokeDasharray="3 3" />
                        )}
                        <polyline fill="none" stroke="#38bdf8" strokeWidth="2.2" points={pts} />
                        <circle cx={curX} cy={curY} r="4.5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.5" />
                        <text x="158" y="118" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                          Temperature T (100 K → 1400 K)
                        </text>
                        <text x="13" y="60" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace" transform="rotate(-90 13 60)">
                          μ / μ₀
                        </text>
                      </svg>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* SKILL 2.C: COMPARE PHYSICAL QUANTITIES ACROSS SCENARIOS/LOCATIONS */}
        {/* ================================================================= */}
        {activeTab === '2.C' && (
          <div className="space-y-3">
            <div className="p-2.5 rounded-lg bg-sky-950/40 border border-sky-500/25">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Skill 2.C · Quantitative Scenario Comparison
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                Compare field magnitudes, material responses, and permeability across locations or conditions.
              </p>
            </div>

            {/* Comparison 1: Axial vs Equatorial & r vs 2r */}
            <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-sky-200">
                  1. Dipole Locations (r = {(params.probeRadiusM * 100).toFixed(0)} cm)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onApplyPreset({
                      mode: 'dipole_gauss',
                      brokenPieces: 1,
                      probeAngleDeg: 0,
                      showGaussSurface: false,
                    })
                  }
                  className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-[10px] font-bold text-sky-200"
                >
                  Load
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5 font-mono tabular-nums text-[11px]">
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <div className="text-[9px] text-slate-400">Axial (θ = 0°)</div>
                  <div className="text-sky-300 font-bold">{result.probe.axialRefMT.toFixed(3)} mT</div>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <div className="text-[9px] text-slate-400">Equatorial (90°)</div>
                  <div className="text-violet-300 font-bold">{result.probe.equatorialRefMT.toFixed(3)} mT</div>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <div className="text-[9px] text-slate-400">Probe at r</div>
                  <div className="text-amber-300 font-bold">{result.probe.bMagMT.toFixed(3)} mT</div>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-800">
                  <div className="text-[9px] text-slate-400">Doubled (2r)</div>
                  <div className="text-slate-200 font-bold">{result.probe.doubleRadiusRefMT.toFixed(3)} mT</div>
                </div>
              </div>
              <div className="text-[10px] text-slate-300 font-mono">
                B_axial / B_eq = <strong className="text-sky-300">{result.probe.axialToEqRatio.toFixed(2)}×</strong> · B(2r)/B(r) ={' '}
                <strong className="text-amber-300">{result.probe.falloffRatio2r.toFixed(3)}×</strong>
              </div>
            </div>

            {/* Comparison 2: Material Behavior When B_ext Is Removed */}
            <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-amber-200">
                  2. Material Response Comparison (12.1.B.3)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onApplyPreset({
                      mode: 'materials_domains',
                      materialId: 'ferromagnetic_iron',
                      externalFieldMT: 30,
                      fieldRemoved: true,
                      remanenceSign: 1,
                    })
                  }
                  className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-[10px] font-bold text-amber-200"
                >
                  Load
                </button>
              </div>
              <div className="space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between p-1.5 rounded bg-slate-900 border border-slate-800">
                  <span className="text-amber-300 font-semibold">Iron (B_ext removed)</span>
                  <span className="font-mono text-emerald-300">
                    +{Math.round(ferroRemoved.netAlignmentFraction * 100)}% aligned
                  </span>
                </div>
                <div className="flex items-center justify-between p-1.5 rounded bg-slate-900 border border-slate-800">
                  <span className="text-sky-300 font-semibold">Aluminum (B_ext removed)</span>
                  <span className="font-mono text-slate-300">
                    {Math.round(paraRemoved.netAlignmentFraction * 100)}% (randomized)
                  </span>
                </div>
                <div className="flex items-center justify-between p-1.5 rounded bg-slate-900 border border-slate-800">
                  <span className="text-violet-300 font-semibold">Bismuth (in +30 mT)</span>
                  <span className="font-mono text-violet-300">
                    {Math.round(diaApplied.netAlignmentFraction * 100)}% (opposes B)
                  </span>
                </div>
              </div>
            </div>

            {/* Comparison 3: Non-Constant Permeability μ in Iron */}
            <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-emerald-200">
                  3. Iron μ / μ₀ Across Conditions (12.1.C.3)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onApplyPreset({
                      mode: 'permeability_lab',
                      permMaterialId: 'ferromagnetic_iron',
                      appliedB0MT: 12,
                      temperatureK: 300,
                      orientationDeg: 0,
                    })
                  }
                  className="px-2 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-[10px] font-bold text-emerald-200"
                >
                  Load
                </button>
              </div>
              <table className="w-full text-[11px] font-mono tabular-nums">
                <tbody>
                  <tr className="border-b border-slate-800/70">
                    <td className="py-1 text-slate-300">300 K, 12 mT, Easy (0°)</td>
                    <td className="py-1 text-right text-amber-300 font-bold">{permRoom.muR.toFixed(1)} μ₀</td>
                  </tr>
                  <tr className="border-b border-slate-800/70">
                    <td className="py-1 text-slate-300">300 K, 12 mT, Hard (90°)</td>
                    <td className="py-1 text-right text-sky-300 font-bold">{permHardAxis.muR.toFixed(1)} μ₀</td>
                  </tr>
                  <tr className="border-b border-slate-800/70">
                    <td className="py-1 text-slate-300">300 K, 100 mT (Saturated)</td>
                    <td className="py-1 text-right text-violet-300 font-bold">{permSaturated.muR.toFixed(1)} μ₀</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-300">1150 K (&gt; T_C = 1043 K)</td>
                    <td className="py-1 text-right text-rose-300 font-bold">{permAboveCurie.muR.toFixed(3)} μ₀</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* SKILL 3.B: APPLY LAW / MODEL TO MAKE A CLAIM                      */}
        {/* ================================================================= */}
        {activeTab === '3.B' && (
          <div className="space-y-3">
            <div className="p-2.5 rounded-lg bg-sky-950/40 border border-sky-500/25">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Skill 3.B · Apply Physical Law to Make a Claim
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                Select the claim supported by Maxwell’s 2nd law, dipole physics, or permeability principles, then test it live.
              </p>
            </div>

            {SKILL_3B_SCENARIOS.map((sc) => {
              const pickedId = selected3B[sc.id];
              const pickedOpt = sc.options.find((o) => o.id === pickedId);
              return (
                <div
                  key={sc.id}
                  className="rounded-lg bg-slate-950/85 border border-slate-800 p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold text-sky-300">
                      EK {sc.ekCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(sc.benchPreset)}
                      className="px-2 py-0.5 rounded bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-[10px] font-bold text-sky-200 whitespace-nowrap"
                    >
                      Test on Bench
                    </button>
                  </div>
                  <div className="text-[10px] font-semibold text-amber-300/90">
                    Law: {sc.lawLabel}
                  </div>
                  <p className="text-[11px] text-slate-200 leading-snug">{sc.prompt}</p>
                  <div className="space-y-1.5">
                    {sc.options.map((opt) => {
                      const isPicked = pickedId === opt.id;
                      const style = isPicked
                        ? opt.isCorrect
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                          : 'bg-rose-500/20 border-rose-400 text-rose-100'
                        : 'bg-slate-900 border-slate-700/80 text-slate-300 hover:border-sky-400/50';
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setSelected3B((prev) => ({ ...prev, [sc.id]: opt.id }))
                          }
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-[11px] leading-snug transition-colors ${style}`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {pickedOpt && (
                    <div
                      className={`p-2 rounded-lg border text-[11px] leading-snug flex items-start gap-1.5 ${
                        pickedOpt.isCorrect
                          ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                          : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                      }`}
                    >
                      {pickedOpt.isCorrect ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-400" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-400" />
                      )}
                      <span>{pickedOpt.explanation}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ================================================================= */}
        {/* SKILL 3.C: JUSTIFY OR SUPPORT A CLAIM WITH EVIDENCE               */}
        {/* ================================================================= */}
        {activeTab === '3.C' && (
          <div className="space-y-3">
            <div className="p-2.5 rounded-lg bg-sky-950/40 border border-sky-500/25">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Skill 3.C · Support or Refute Student Claims
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                Evaluate each AP-style student claim using experimental bench evidence and CED principles.
              </p>
            </div>

            {SKILL_3C_CLAIMS.map((card) => {
              const choice = selected3C[card.id];
              const isCorrect = choice === card.verdict;
              return (
                <div
                  key={card.id}
                  className="rounded-lg bg-slate-950/85 border border-slate-800 p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold text-sky-300">
                      EK {card.ekCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(card.benchPreset)}
                      className="px-2 py-0.5 rounded bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-[10px] font-bold text-sky-200 whitespace-nowrap"
                    >
                      Inspect Evidence
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-200 italic leading-snug">
                    {card.studentClaim}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['support', 'refute'] as const).map((verdictBtn) => {
                      const picked = choice === verdictBtn;
                      const activeStyle = picked
                        ? verdictBtn === card.verdict
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                          : 'bg-rose-500/25 border-rose-400 text-rose-100'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-sky-400/50';
                      return (
                        <button
                          key={verdictBtn}
                          type="button"
                          onClick={() =>
                            setSelected3C((prev) => ({ ...prev, [card.id]: verdictBtn }))
                          }
                          className={`py-1.5 rounded-lg border text-[11px] font-bold capitalize transition-colors ${activeStyle}`}
                        >
                          {verdictBtn} Claim
                        </button>
                      );
                    })}
                  </div>
                  {choice && (
                    <div
                      className={`p-2 rounded-lg border text-[11px] leading-snug flex items-start gap-1.5 ${
                        isCorrect
                          ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                          : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-400" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-400" />
                      )}
                      <span>{card.evidenceSummary}</span>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Quick reference for active material in Modes 3/4 */}
            <div className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 text-[11px] text-slate-300">
              <strong className="text-sky-300">Universal Diamagnetism Note:</strong>{' '}
              {MAGNETIC_MATERIALS.diamagnetic_water.summary}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
