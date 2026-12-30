'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  LineChart,
  PlayCircle,
  Scaling,
  ShieldCheck,
  Sigma,
  XCircle,
} from 'lucide-react';
import {
  CONDUCTOR_MATERIALS,
  buildSkill2ADerivation,
  buildSkill2DChallenges,
  buildSkill3BClaims,
  type ConductorMaterialId,
  type Current111Params,
  type Current111Result,
  type Current111SkillTab,
} from '@/lib/physics/electric-current-11-1';

export interface Current111AnalysisPanelProps {
  params: Current111Params;
  result: Current111Result;
  onApplyPreset: (preset: Partial<Current111Params>) => void;
}

const SKILL_TABS: Array<{
  id: Current111SkillTab;
  code: string;
  short: string;
  icon: React.ReactNode;
}> = [
  { id: '1A', code: '1.A', short: 'Charts', icon: <LineChart className="w-3 h-3" /> },
  { id: '2A', code: '2.A', short: 'Derive', icon: <Sigma className="w-3 h-3" /> },
  { id: '2D', code: '2.D', short: 'Scale', icon: <Scaling className="w-3 h-3" /> },
  { id: '3B', code: '3.B', short: 'Claims', icon: <ShieldCheck className="w-3 h-3" /> },
];

export function Current111AnalysisPanel({
  params,
  result,
  onApplyPreset,
}: Current111AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<Current111SkillTab>('1A');
  const [scaleAnswers, setScaleAnswers] = useState<Record<string, string>>({});
  const [claimAnswers, setClaimAnswers] = useState<Record<string, 'supported' | 'refuted'>>({});

  const skill2A = useMemo(() => buildSkill2ADerivation(params, result), [params, result]);
  const skill2D = useMemo(() => buildSkill2DChallenges(), []);
  const skill3B = useMemo(() => buildSkill3BClaims(), []);

  // SVG chart builder for Skill 1.A (adapts cleanly to all 4 modes!)
  const chart1A = useMemo(() => {
    const w = 304;
    const h = 148;
    const padL = 36;
    const padR = 14;
    const padT = 14;
    const padB = 26;
    const pw = w - padL - padR;
    const ph = h - padT - padB;

    if (params.mode === 'charge_rate_dqdt') {
      const c = result.chargeRate;
      const iVals = c.curveI.map((pt) => pt.i);
      const minY = Math.min(0, ...iVals) * 1.15;
      const maxY = Math.max(1, ...iVals) * 1.15;
      const toX = (t: number) => padL + (t / 6) * pw;
      const toY = (v: number) => padT + ph - ((v - minY) / Math.max(0.1, maxY - minY)) * ph;
      const zeroY = toY(0);

      const linePath = c.curveI
        .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${toX(pt.t).toFixed(1)},${toY(pt.i).toFixed(1)}`)
        .join(' ');

      const areaPts = c.curveI.filter((pt) => pt.t <= c.probeTimeS + 0.05);
      const areaPath =
        areaPts.length > 1
          ? [
              `M${toX(0).toFixed(1)},${zeroY.toFixed(1)}`,
              ...areaPts.map((pt) => `L${toX(pt.t).toFixed(1)},${toY(pt.i).toFixed(1)}`),
              `L${toX(c.probeTimeS).toFixed(1)},${zeroY.toFixed(1)}`,
              'Z',
            ].join(' ')
          : '';

      return {
        title: 'Current I(t) = dq/dt & Integral Area Δq',
        subtitle: 'Shaded area under I(t) equals net charge q(t).',
        xLabel: 'Time t (s)',
        yLabel: 'I (A)',
        xMinLbl: '0',
        xMaxLbl: '6 s',
        yMinLbl: minY.toFixed(1),
        yMaxLbl: maxY.toFixed(1),
        zeroY,
        primaryPath: linePath,
        secondaryPath: '',
        areaPath,
        dotX: toX(c.probeTimeS),
        dotY: toY(c.iAtProbeA),
        callout: `I(${c.probeTimeS.toFixed(1)}s) = ${c.iAtProbeA.toFixed(2)} A | Area Δq = ${c.qAtProbeC.toFixed(2)} C`,
      };
    }

    if (params.mode === 'nonuniform_density') {
      const den = result.density;
      const toX = (u: number) => padL + u * pw;
      const toY = (jNorm: number) => padT + ph - jNorm * ph;
      const linePath = den.curveJvsR
        .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${toX(pt.rFrac).toFixed(1)},${toY(pt.jNorm).toFixed(1)}`)
        .join(' ');
      const maxEnc = Math.max(0.5, den.totalCurrentA);
      const secPath = den.curveIencVsR
        .map((pt, idx) => {
          const frac = Math.min(1, pt.iEncA / maxEnc);
          return `${idx === 0 ? 'M' : 'L'}${toX(pt.rFrac).toFixed(1)},${toY(frac).toFixed(1)}`;
        })
        .join(' ');
      const jProbeNorm = den.jAtProbeMAm2 / Math.max(0.01, params.j0MAm2);

      return {
        title: 'Radial Profile J(r)/J₀ (Cyan) & I_enc(r) (Gold)',
        subtitle: 'Outer rings contribute larger area 2πr dr.',
        xLabel: 'Normalized Radius r / R',
        yLabel: 'Norm',
        xMinLbl: '0',
        xMaxLbl: 'R',
        yMinLbl: '0',
        yMaxLbl: '1.0',
        zeroY: padT + ph,
        primaryPath: linePath,
        secondaryPath: secPath,
        areaPath: '',
        dotX: toX(params.probeRadiusFrac),
        dotY: toY(jProbeNorm),
        callout: `At r/R=${params.probeRadiusFrac.toFixed(2)}: J=${den.jAtProbeMAm2.toFixed(2)} MA/m² | I_enc=${den.enclosedCurrentAtProbeA.toFixed(2)} A`,
      };
    }

    if (params.mode === 'scalar_junction_step') {
      const js = result.junctionStep;
      const maxY = Math.max(2, js.scalarSumA * 1.15);
      const toX = (deg: number) => padL + (deg / 180) * pw;
      const toY = (val: number) => padT + ph - (val / maxY) * ph;
      const scalarPath = `M${toX(0).toFixed(1)},${toY(js.scalarSumA).toFixed(1)} L${toX(180).toFixed(1)},${toY(js.scalarSumA).toFixed(1)}`;
      const vecPath = js.curveWrongVectorVsAngle
        .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${toX(pt.angleDeg).toFixed(1)},${toY(pt.vectorSumA).toFixed(1)}`)
        .join(' ');

      return {
        title: 'Scalar I_out (Cyan) vs. Wrong Vector Sum (Rose)',
        subtitle: 'EK 11.1.A.4: Scalar current stays flat for all angles θ.',
        xLabel: 'Junction Angle θ (°)',
        yLabel: 'I (A)',
        xMinLbl: '0°',
        xMaxLbl: '180°',
        yMinLbl: '0',
        yMaxLbl: maxY.toFixed(0),
        zeroY: padT + ph,
        primaryPath: scalarPath,
        secondaryPath: vecPath,
        areaPath: '',
        dotX: toX(js.angleDeg),
        dotY: toY(js.scalarSumA),
        callout: `θ = ${js.angleDeg.toFixed(0)}°: Scalar = ${js.scalarSumA.toFixed(1)} A vs. Wrong Vector = ${js.wrongVectorSumA.toFixed(2)} A`,
      };
    }

    // Mode 1: Microscopic E = ρJ linear relationship
    const d = result.drift;
    const maxE = Math.max(2, Math.abs(d.electricFieldVPerM) * 1.35, 3);
    const maxJ = maxE / d.material.resistivityOhmM * 1e-6;
    const toX = (eVal: number) => padL + ((eVal + maxE) / (2 * maxE)) * pw;
    const toY = (jVal: number) => padT + ph - ((jVal + maxJ) / (2 * maxJ)) * ph;
    const linePath = `M${toX(-maxE).toFixed(1)},${toY(-maxJ).toFixed(1)} L${toX(maxE).toFixed(1)},${toY(maxJ).toFixed(1)}`;

    return {
      title: 'Microscopic Law: Current Density J vs. Field E',
      subtitle: `Slope 1/ρ = ${(1 / d.material.resistivityOhmM).toExponential(1)} S/m (${d.material.label}).`,
      xLabel: 'Electric Field E (V/m)',
      yLabel: 'J (MA/m²)',
      xMinLbl: `-${maxE.toFixed(1)}`,
      xMaxLbl: `+${maxE.toFixed(1)}`,
      yMinLbl: `-${maxJ.toFixed(0)}`,
      yMaxLbl: `+${maxJ.toFixed(0)}`,
      zeroY: toY(0),
      primaryPath: linePath,
      secondaryPath: '',
      areaPath: '',
      dotX: toX(d.electricFieldVPerM),
      dotY: toY(d.currentDensityMAm2),
      callout: `E = ${d.electricFieldVPerM.toFixed(2)} V/m ⇒ J = ${d.currentDensityMAm2.toFixed(1)} MA/m²`,
    };
  }, [params, result]);

  return (
    <aside
      data-testid="current111-analysis-panel"
      className="fixed right-4 top-[68px] bottom-14 w-[352px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden text-slate-100"
    >
      {/* Header & 4 Exact AP CED Skill Tabs (1.A, 2.A, 2.D, 3.B) */}
      <div className="px-3 pt-3 pb-2 border-b border-sky-500/20 bg-[var(--surface-canvas)] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-sky-300">
            AP CED Suggested Skills
          </span>
          <span className="text-[10px] font-mono text-sky-400/80">Topic 11.1 • LO 11.1.A</span>
        </div>

        <div className="grid grid-cols-4 gap-1">
          {SKILL_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`current111-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg border text-[10px] font-mono transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-500/22 border-sky-400 text-sky-50 font-bold'
                    : 'bg-[var(--surface-elevated)] border-sky-500/20 text-sky-200/75 hover:border-sky-400/50 hover:text-sky-50'
                }`}
              >
                <span className="flex items-center gap-1">
                  {tab.icon}
                  {tab.code}
                </span>
                <span className="text-[9px] font-sans opacity-80">{tab.short}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Skill Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* ================= SKILL 1.A: DIAGRAMS, CHARTS & TABLES ================= */}
        {activeTab === '1A' && (
          <div className="space-y-3">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-sky-300/85">
                Skill 1.A • Physical Charts & Schematics
              </div>
              <h3 className="text-xs font-semibold text-white mt-0.5">{chart1A.title}</h3>
              <p className="text-[11px] text-slate-300/85 mt-0.5">{chart1A.subtitle}</p>
            </div>

            {/* Live Quantitative SVG Plot */}
            <div className="p-2 rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
              <svg viewBox="0 0 304 148" className="w-full h-auto block">
                <line x1={36} y1={14} x2={36} y2={122} stroke="#1e3a5f" strokeWidth="1" />
                <line x1={36} y1={122} x2={290} y2={122} stroke="#1e3a5f" strokeWidth="1" />
                <line
                  x1={36}
                  y1={chart1A.zeroY}
                  x2={290}
                  y2={chart1A.zeroY}
                  stroke="#334155"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                {chart1A.areaPath && (
                  <path d={chart1A.areaPath} fill="#38bdf8" fillOpacity="0.22" />
                )}
                {chart1A.secondaryPath && (
                  <path
                    d={chart1A.secondaryPath}
                    fill="none"
                    stroke={params.mode === 'scalar_junction_step' ? '#fb7185' : '#fbbf24'}
                    strokeWidth="1.8"
                    strokeDasharray={params.mode === 'scalar_junction_step' ? '4 3' : undefined}
                  />
                )}
                <path
                  d={chart1A.primaryPath}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <circle
                  cx={chart1A.dotX}
                  cy={chart1A.dotY}
                  r="4.2"
                  fill="#fbbf24"
                  stroke="#040a16"
                  strokeWidth="1.5"
                />

                {/* Axis labels */}
                <text x={32} y={18} textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                  {chart1A.yMaxLbl}
                </text>
                <text x={32} y={124} textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                  {chart1A.yMinLbl}
                </text>
                <text x={36} y={136} textAnchor="start" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                  {chart1A.xMinLbl}
                </text>
                <text x={290} y={136} textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                  {chart1A.xMaxLbl}
                </text>
                <text x={163} y={145} textAnchor="middle" fill="#7dd3fc" fontSize="9" fontFamily="monospace">
                  {chart1A.xLabel}
                </text>
              </svg>
              <div className="mt-1.5 px-2 py-1 rounded bg-[var(--surface-elevated)] border border-sky-500/20 text-[10px] font-mono text-amber-300 tabular-nums">
                {chart1A.callout}
              </div>
            </div>

            {/* Mode-Specific Structured Data Table (Skill 1.A) */}
            {params.mode === 'microscopic_drift' && (
              <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-sky-300/85">
                  Conductor Transport Table (11.1.A.1–2)
                </div>
                <table className="w-full text-[10px] font-mono tabular-nums">
                  <thead>
                    <tr className="text-sky-300/70 border-b border-sky-500/15">
                      <th className="text-left py-1">Material</th>
                      <th className="text-right py-1">ρ (Ω·m)</th>
                      <th className="text-right py-1">n (m⁻³)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(Object.keys(CONDUCTOR_MATERIALS) as ConductorMaterialId[]).map((mId) => {
                      const m = CONDUCTOR_MATERIALS[mId];
                      const active = params.materialId === mId;
                      return (
                        <tr
                          key={mId}
                          className={`border-b border-sky-500/10 ${
                            active ? 'text-amber-300 font-bold bg-sky-500/10' : 'text-slate-300'
                          }`}
                        >
                          <td className="py-1 pr-1">{m.id === 'silicon' ? 'Silicon' : m.label.split(' ')[0]}</td>
                          <td className="text-right py-1">{m.resistivityOhmM.toExponential(1)}</td>
                          <td className="text-right py-1">{m.carrierDensityM3.toExponential(1)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div className="text-[10px] text-slate-300/85 leading-snug">
                  Notice: Drift speed |v_d| = {result.drift.driftSpeedMmPerS.toFixed(3)} mm/s is ~10⁸× slower than individual thermal speed v_th ≈ 1.15×10⁵ m/s!
                </div>
              </div>
            )}

            {params.mode === 'charge_rate_dqdt' && (
              <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20 space-y-1.5 text-[11px] font-mono">
                <div className="text-[10px] uppercase tracking-wider text-sky-300/85">
                  Instantaneous vs. Average Rate
                </div>
                <div className="flex justify-between text-slate-200">
                  <span>Instantaneous I(t) = dq/dt</span>
                  <span className="text-amber-300 tabular-nums">
                    {result.chargeRate.iAtProbeA.toFixed(2)} A
                  </span>
                </div>
                <div className="flex justify-between text-slate-200">
                  <span>Average I_avg = Δq / Δt</span>
                  <span className="text-sky-300 tabular-nums">
                    {result.chargeRate.avgCurrentA.toFixed(2)} A
                  </span>
                </div>
                <div className="flex justify-between text-slate-200">
                  <span>Cumulative q(6.0 s)</span>
                  <span className="text-emerald-300 tabular-nums">
                    {result.chargeRate.totalCharge6sC.toFixed(2)} C
                  </span>
                </div>
              </div>
            )}

            {params.mode === 'nonuniform_density' && (
              <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20 space-y-1.5 text-[11px] font-mono">
                <div className="text-[10px] uppercase tracking-wider text-sky-300/85">
                  Annular Flux Element dI = J(r) · 2πr cos φ dr
                </div>
                <div className="flex justify-between text-slate-200">
                  <span>Uniform Ref (J₀ π R² cos φ)</span>
                  <span className="text-slate-300 tabular-nums">
                    {result.density.uniformRefCurrentA.toFixed(2)} A
                  </span>
                </div>
                <div className="flex justify-between text-slate-200">
                  <span>Profile Factor</span>
                  <span className="text-amber-300 tabular-nums">
                    {result.density.analyticFactor.toFixed(3)}×
                  </span>
                </div>
                <div className="flex justify-between text-slate-200">
                  <span>Exact Total I_tot</span>
                  <span className="text-sky-300 font-bold tabular-nums">
                    {result.density.totalCurrentA.toFixed(2)} A
                  </span>
                </div>
              </div>
            )}

            {params.mode === 'scalar_junction_step' && (
              <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20 space-y-1.5 text-[11px] font-mono">
                <div className="text-[10px] uppercase tracking-wider text-sky-300/85">
                  Series Step Comparison (R₁ → R₂)
                </div>
                <div className="flex justify-between text-slate-200">
                  <span>Current I₁ : I₂</span>
                  <span className="text-emerald-300 tabular-nums">1.00 : 1.00 (Conserved)</span>
                </div>
                <div className="flex justify-between text-slate-200">
                  <span>Density J₂ / J₁</span>
                  <span className="text-amber-300 tabular-nums">
                    {result.junctionStep.jRatioJ2ToJ1.toFixed(2)}×
                  </span>
                </div>
                <div className="flex justify-between text-slate-200">
                  <span>Drift Speed v_d2 / v_d1</span>
                  <span className="text-sky-300 tabular-nums">
                    {result.junctionStep.vdRatioVd2ToVd1.toFixed(2)}×
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= SKILL 2.A: SYMBOLIC DERIVATION ================= */}
        {activeTab === '2A' && (
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-sky-300/85">
                  Skill 2.A • Symbolic Derivation
                </div>
                <h3 className="text-xs font-semibold text-white mt-0.5">{skill2A.title}</h3>
              </div>
              <span className="shrink-0 text-[9px] font-mono px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-400/30 text-sky-200">
                {skill2A.ekTag}
              </span>
            </div>

            <div className="space-y-2">
              {skill2A.steps.map((s) => (
                <div
                  key={s.stepNum}
                  className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20 space-y-1"
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-200">
                    <span className="w-4 h-4 rounded-full bg-sky-500/20 border border-sky-400/40 text-[10px] font-mono flex items-center justify-center text-sky-200">
                      {s.stepNum}
                    </span>
                    {s.title}
                  </div>
                  <div className="px-2 py-1 rounded bg-[var(--surface-elevated)] border border-sky-500/15 font-mono text-[11px] text-amber-200">
                    {s.equation}
                  </div>
                  <p className="text-[10px] text-slate-300/85 leading-snug">{s.explanation}</p>
                  <div className="text-[10px] font-mono text-sky-300 tabular-nums">
                    ↳ {s.liveValue}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-400/40 space-y-1">
              <div className="text-[9px] font-mono uppercase tracking-wider text-amber-300">
                Derived Law & Live Evaluation
              </div>
              <div className="font-mono text-xs font-bold text-amber-100">{skill2A.finalEquation}</div>
              <div className="font-mono text-[11px] text-emerald-300 tabular-nums">
                {skill2A.finalValue}
              </div>
            </div>
          </div>
        )}

        {/* ================= SKILL 2.D: FUNCTIONAL DEPENDENCE SCALING ================= */}
        {activeTab === '2D' && (
          <div className="space-y-2.5">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-sky-300/85">
                Skill 2.D • Functional Dependence Predictor
              </div>
              <p className="text-[11px] text-slate-300/85 mt-0.5">
                Predict how I, J, or v_d scales when parameters change, then load the apparatus to verify.
              </p>
            </div>

            {skill2D.map((ch) => {
              const picked = scaleAnswers[ch.id];
              const isCorrect = picked === ch.correctOptionId;
              return (
                <div
                  key={ch.id}
                  className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-amber-300">{ch.formulaHint}</span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(ch.preset)}
                      className="flex items-center gap-1 px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/40 text-[10px] font-mono text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                    >
                      <PlayCircle className="w-3 h-3" />
                      Test Live
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-100 leading-snug">{ch.prompt}</p>
                  <div className="grid grid-cols-2 gap-1">
                    {ch.options.map((opt) => {
                      const chosen = picked === opt.id;
                      const showRight = Boolean(picked) && opt.id === ch.correctOptionId;
                      const showWrong = chosen && !isCorrect;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setScaleAnswers((prev) => ({ ...prev, [ch.id]: opt.id }))
                          }
                          className={`px-2 py-1.5 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                            showRight
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100 font-bold'
                              : showWrong
                                ? 'bg-rose-500/25 border-rose-400 text-rose-100'
                                : 'bg-[var(--surface-elevated)] border-sky-500/20 text-slate-200 hover:border-sky-400/50'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {picked && (
                    <div
                      className={`p-2 rounded border text-[10px] leading-snug flex items-start gap-1.5 ${
                        isCorrect
                          ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-200'
                          : 'bg-rose-500/12 border-rose-400/40 text-rose-200'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-300" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-300" />
                      )}
                      <span>{ch.explanation}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ================= SKILL 3.B: APPLY LAW TO MAKE A CLAIM ================= */}
        {activeTab === '3B' && (
          <div className="space-y-2.5">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-sky-300/85">
                Skill 3.B • Apply Law & Evaluate Claims
              </div>
              <p className="text-[11px] text-slate-300/85 mt-0.5">
                Apply Topic 11.1 laws and models to evaluate each AP Physics C claim.
              </p>
            </div>

            {skill3B.map((claim) => {
              const choice = claimAnswers[claim.id];
              const userRight =
                (choice === 'supported' && claim.isSupported) ||
                (choice === 'refuted' && !claim.isSupported);
              return (
                <div
                  key={claim.id}
                  className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-sky-300">{claim.ekTag}</span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(claim.preset)}
                      className="flex items-center gap-1 px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/40 text-[10px] font-mono text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                    >
                      <PlayCircle className="w-3 h-3" />
                      {claim.presetLabel}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-100 leading-snug">{claim.statement}</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setClaimAnswers((prev) => ({ ...prev, [claim.id]: 'supported' }))
                      }
                      className={`py-1.5 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                        choice === 'supported'
                          ? claim.isSupported
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100 font-bold'
                            : 'bg-rose-500/25 border-rose-400 text-rose-100'
                          : 'bg-[var(--surface-elevated)] border-sky-500/20 text-slate-200 hover:border-sky-400/50'
                      }`}
                    >
                      Support Claim
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setClaimAnswers((prev) => ({ ...prev, [claim.id]: 'refuted' }))
                      }
                      className={`py-1.5 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                        choice === 'refuted'
                          ? !claim.isSupported
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100 font-bold'
                            : 'bg-rose-500/25 border-rose-400 text-rose-100'
                          : 'bg-[var(--surface-elevated)] border-sky-500/20 text-slate-200 hover:border-sky-400/50'
                      }`}
                    >
                      Refute Claim
                    </button>
                  </div>
                  {choice && (
                    <div
                      className={`p-2 rounded border text-[10px] leading-snug flex items-start gap-1.5 ${
                        userRight
                          ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-200'
                          : 'bg-rose-500/12 border-rose-400/40 text-rose-200'
                      }`}
                    >
                      {userRight ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-300" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-300" />
                      )}
                      <span>{claim.lawJustification}</span>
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
