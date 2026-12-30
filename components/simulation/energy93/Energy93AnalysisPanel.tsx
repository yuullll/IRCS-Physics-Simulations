'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  FlaskConical,
  GitCompare,
  ShieldCheck,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  Energy93Evaluation,
  Energy93Params,
  SKILL_3A_PROCEDURES_93,
  SKILL_3C_CLAIMS_93,
  evaluateScalingPrediction93,
} from '@/lib/physics/electric-energy-conservation-9-3';

export type AnalysisTab93 = 'charts' | 'compare' | 'predict' | 'lab' | 'claims';

interface Energy93AnalysisPanelProps {
  params: Energy93Params;
  evaluation: Energy93Evaluation;
  activeTab: AnalysisTab93;
  onTabChange: (tab: AnalysisTab93) => void;
  onApplyPreset: (preset: Partial<Energy93Params>, toastText: string) => void;
}

const TABS: Array<{
  id: AnalysisTab93;
  code: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'charts', code: '1.A', label: 'Charts', icon: BarChart3 },
  { id: 'compare', code: '2.C', label: 'Compare', icon: GitCompare },
  { id: 'predict', code: '2.D', label: 'Predict', icon: TrendingUp },
  { id: 'lab', code: '3.A', label: 'Lab', icon: FlaskConical },
  { id: 'claims', code: '3.C', label: 'Claims', icon: ShieldCheck },
];

export const Energy93AnalysisPanel: React.FC<Energy93AnalysisPanelProps> = ({
  params,
  evaluation,
  activeTab,
  onTabChange,
  onApplyPreset,
}) => {
  // Skill 2.D scaling multipliers
  const [multQ, setMultQ] = useState(2);
  const [multDV, setMultDV] = useState(2);
  const [multM, setMultM] = useState(4);

  // Skill 3.A interactive experimental procedure designer state
  const [selectedLabId, setSelectedLabId] = useState<'measure_q_over_m' | 'verify_dk_qdv'>(
    'measure_q_over_m',
  );
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({
    hv_voltmeter: true,
    photogate_pair: true,
    repeat_trials: true,
    plot_v2_dv: true,
  });
  const [labGraded, setLabGraded] = useState(false);

  // Skill 3.C revealed claim verdicts
  const [revealedClaims, setRevealedClaims] = useState<Record<string, boolean>>({});

  const scalingResult = useMemo(() => {
    const baseQ =
      params.mode === 'particle_race'
        ? params.raceQaMicroC
        : Math.max(0.5, Math.abs(params.plateQMicroC));
    const baseDV =
      params.mode === 'particle_race'
        ? params.raceDeltaVKV
        : Math.max(1.0, Math.abs(params.plateVaKV - params.plateVbKV));
    const baseM = params.mode === 'particle_race' ? params.raceMaG : params.plateMassG;
    return evaluateScalingPrediction93(baseQ, baseDV, baseM, multQ, multDV, multM);
  }, [
    params.mode,
    params.raceQaMicroC,
    params.raceDeltaVKV,
    params.raceMaG,
    params.plateQMicroC,
    params.plateVaKV,
    params.plateVbKV,
    params.plateMassG,
    multQ,
    multDV,
    multM,
  ]);

  const activeLab =
    SKILL_3A_PROCEDURES_93.find(s => s.id === selectedLabId) ?? SKILL_3A_PROCEDURES_93[0];

  const labScore = useMemo(() => {
    const essentials = activeLab.steps.filter(s => s.role === 'essential');
    const distractors = activeLab.steps.filter(s => s.role === 'distractor');
    const hitEssentials = essentials.filter(s => checkedSteps[s.id]).length;
    const hitDistractors = distractors.filter(s => checkedSteps[s.id]).length;
    const perfect = hitEssentials === essentials.length && hitDistractors === 0;
    return {
      hitEssentials,
      totalEssentials: essentials.length,
      hitDistractors,
      perfect,
    };
  }, [activeLab, checkedSteps]);

  // SVG plot geometry for Skill 1.A energy vs. position curve
  const chartSvg = useMemo(() => {
    const pts = evaluation.energyCurve;
    if (pts.length < 2) return null;
    const W = 296;
    const H = 132;
    const padL = 34;
    const padR = 12;
    const padT = 12;
    const padB = 22;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const minS = Math.min(...pts.map(p => p.s));
    const maxS = Math.max(...pts.map(p => p.s));
    const sSpan = Math.max(0.01, maxS - minS);

    const allVals = pts.flatMap(p => [p.uMJ, p.kMJ, p.eTotalMJ, 0]);
    const minY = Math.min(...allVals);
    const maxY = Math.max(...allVals);
    const ySpan = Math.max(2, maxY - minY);

    const sx = (s: number) => padL + ((s - minS) / sSpan) * plotW;
    const sy = (y: number) => padT + (1 - (y - minY) / ySpan) * plotH;

    const polyU = pts.map(p => `${sx(p.s).toFixed(1)},${sy(p.uMJ).toFixed(1)}`).join(' ');
    const polyK = pts.map(p => `${sx(p.s).toFixed(1)},${sy(p.kMJ).toFixed(1)}`).join(' ');
    const eY = sy(pts[0].eTotalMJ);
    const zeroY = sy(0);
    const curX = sx(evaluation.curveCurrentX);

    return { W, H, padL, padR, padT, padB, minS, maxS, minY, maxY, polyU, polyK, eY, zeroY, curX };
  }, [evaluation.energyCurve, evaluation.curveCurrentX]);

  return (
    <aside className="pointer-events-auto absolute top-20 right-3 bottom-16 z-20 w-[348px] max-w-[calc(100vw-24px)] flex flex-col rounded-2xl border border-sky-400/25 bg-[var(--surface-elevated)]/95 shadow-2xl overflow-hidden">
      {/* 5-Skill AP Tab Bar (1.A · 2.C · 2.D · 3.A · 3.C) */}
      <div className="grid grid-cols-5 border-b border-sky-400/20 bg-[var(--surface-elevated)] shrink-0">
        {TABS.map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 px-1 border-b-2 transition-colors ${
                active
                  ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                  : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="text-[9.5px] font-bold tracking-tight">
                {tab.code} {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Live Conservation Telemetry Strip */}
      <div className="grid grid-cols-3 gap-1.5 px-3 py-2 border-b border-sky-400/15 bg-[var(--surface-elevated)] shrink-0">
        <div className="rounded-lg border border-emerald-400/25 bg-emerald-950/25 px-2 py-1">
          <div className="text-[9px] font-bold uppercase text-emerald-400">Kinetic K</div>
          <div className="text-xs font-mono font-bold text-emerald-200">
            {evaluation.activeKMJ.toFixed(2)} mJ
          </div>
        </div>
        <div className="rounded-lg border border-rose-400/25 bg-rose-950/20 px-2 py-1">
          <div className="text-[9px] font-bold uppercase text-rose-300">Potential U_E</div>
          <div className="text-xs font-mono font-bold text-rose-200">
            {evaluation.activeUMJ >= 0 ? '+' : ''}
            {evaluation.activeUMJ.toFixed(2)} mJ
          </div>
        </div>
        <div className="rounded-lg border border-amber-400/30 bg-amber-950/25 px-2 py-1">
          <div className="text-[9px] font-bold uppercase text-amber-300">Total E_tot</div>
          <div className="text-xs font-mono font-bold text-amber-200">
            {evaluation.activeETotalMJ >= 0 ? '+' : ''}
            {evaluation.activeETotalMJ.toFixed(2)} mJ
          </div>
        </div>
      </div>

      {/* Scrollable Active Skill Tab Body */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3 text-xs">
        {/* ============================================================ */}
        {/* SKILL 1.A: ENERGY CHARTS, SCHEMATIC & STATE TABLE            */}
        {/* ============================================================ */}
        {activeTab === 'charts' && (
          <div className="space-y-3">
            <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-elevated)] p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                  1.A · Energy vs. {evaluation.curveXLabel}
                </span>
                <div className="flex items-center gap-2 text-[9.5px] font-mono">
                  <span className="text-emerald-300">● K</span>
                  <span className="text-rose-300">● U_E</span>
                  <span className="text-amber-300">— E_tot</span>
                </div>
              </div>

              {chartSvg && (
                <svg
                  viewBox={`0 0 ${chartSvg.W} ${chartSvg.H}`}
                  className="w-full h-[132px] rounded-lg bg-[var(--surface-canvas)] border border-slate-800"
                >
                  {/* Zero energy axis */}
                  <line
                    x1={chartSvg.padL}
                    y1={chartSvg.zeroY}
                    x2={chartSvg.W - chartSvg.padR}
                    y2={chartSvg.zeroY}
                    stroke="#334155"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                  {/* E_tot constant line */}
                  <line
                    x1={chartSvg.padL}
                    y1={chartSvg.eY}
                    x2={chartSvg.W - chartSvg.padR}
                    y2={chartSvg.eY}
                    stroke="#f59e0b"
                    strokeDasharray="5 3"
                    strokeWidth="1.6"
                  />
                  {/* U_E(s) curve */}
                  <polyline
                    fill="none"
                    stroke="#f43f5e"
                    strokeWidth="2.1"
                    points={chartSvg.polyU}
                  />
                  {/* K(s) curve */}
                  <polyline
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2.1"
                    points={chartSvg.polyK}
                  />
                  {/* Live cursor vertical line */}
                  <line
                    x1={chartSvg.curX}
                    y1={chartSvg.padT}
                    x2={chartSvg.curX}
                    y2={chartSvg.H - chartSvg.padB}
                    stroke="#38bdf8"
                    strokeWidth="1.5"
                    strokeDasharray="2 2"
                  />
                  {/* Axis labels */}
                  <text x={4} y={chartSvg.padT + 8} fill="#94a3b8" fontSize="9" fontFamily="monospace">
                    {chartSvg.maxY.toFixed(0)}
                  </text>
                  <text
                    x={4}
                    y={chartSvg.H - chartSvg.padB}
                    fill="#94a3b8"
                    fontSize="9"
                    fontFamily="monospace"
                  >
                    {chartSvg.minY.toFixed(0)}
                  </text>
                  <text
                    x={chartSvg.padL}
                    y={chartSvg.H - 6}
                    fill="#94a3b8"
                    fontSize="9"
                    fontFamily="monospace"
                  >
                    {chartSvg.minS.toFixed(1)}
                  </text>
                  <text
                    x={chartSvg.W / 2}
                    y={chartSvg.H - 6}
                    textAnchor="middle"
                    fill="#7dd3fc"
                    fontSize="9"
                    fontFamily="monospace"
                  >
                    {evaluation.curveXLabel}
                  </text>
                  <text
                    x={chartSvg.W - chartSvg.padR}
                    y={chartSvg.H - 6}
                    textAnchor="end"
                    fill="#94a3b8"
                    fontSize="9"
                    fontFamily="monospace"
                  >
                    {chartSvg.maxS.toFixed(1)}
                  </text>
                </svg>
              )}

              <div className="flex items-center justify-between text-[10.5px] font-mono bg-[var(--surface-canvas)] rounded-lg px-2.5 py-1.5 border border-sky-400/15">
                <span className="text-rose-300">
                  ΔU_E = {evaluation.activeDeltaUMJ >= 0 ? '+' : ''}
                  {evaluation.activeDeltaUMJ.toFixed(2)} mJ
                </span>
                <span className="text-slate-500">|</span>
                <span className="text-emerald-300">
                  ΔK = {evaluation.activeDeltaKMJ >= 0 ? '+' : ''}
                  {evaluation.activeDeltaKMJ.toFixed(2)} mJ
                </span>
              </div>
            </div>

            {/* Skill 1.A Quantitative Energy State Table */}
            <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-elevated)] p-2.5 space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                1.A · Energy Conservation State Table
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[10.5px] font-mono border-collapse">
                  <thead>
                    <tr className="border-b border-slate-700/80 text-slate-400 text-left">
                      <th className="py-1 pr-1.5">State</th>
                      <th className="py-1 px-1 text-right">V(kV)</th>
                      <th className="py-1 px-1 text-right text-rose-300">U(mJ)</th>
                      <th className="py-1 px-1 text-right text-emerald-300">K(mJ)</th>
                      <th className="py-1 pl-1 text-right text-sky-300">v(m/s)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {evaluation.stateTable.map((row, idx) => (
                      <tr
                        key={row.label}
                        className={`border-b border-slate-800/80 ${
                          idx === 1 ? 'bg-sky-500/10 text-slate-100 font-semibold' : 'text-slate-300'
                        }`}
                      >
                        <td className="py-1.5 pr-1.5">
                          <div>{row.label}</div>
                          <div className="text-[9px] text-slate-400 font-sans">
                            {row.positionLabel}
                          </div>
                        </td>
                        <td className="py-1.5 px-1 text-right">{row.vKV.toFixed(1)}</td>
                        <td className="py-1.5 px-1 text-right text-rose-200">{row.uMJ.toFixed(1)}</td>
                        <td className="py-1.5 px-1 text-right text-emerald-200">
                          {row.kMJ.toFixed(1)}
                        </td>
                        <td className="py-1.5 pl-1 text-right text-sky-200">
                          {row.speedMS.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* SKILL 2.C: QUANTITATIVE COMPARISON MATRIX                    */}
        {/* ============================================================ */}
        {activeTab === 'compare' && (
          <div className="space-y-2.5">
            <div className="rounded-xl border border-sky-400/25 bg-[var(--surface-elevated)] p-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-0.5">
                2.C · Side-by-Side Scenario Comparison
              </div>
              <div className="text-[11px] font-semibold text-slate-200">
                {evaluation.comparisonHeading}
              </div>
            </div>

            {evaluation.comparisons.map(item => (
              <div
                key={item.metric}
                className="rounded-xl border border-slate-700/70 bg-[var(--surface-elevated)] p-2.5 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-100 text-[11px]">
                    {item.metric}{' '}
                    <span className="font-mono text-sky-300">({item.symbol})</span>
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/35 text-amber-200 font-mono text-[10px] font-bold">
                    {item.ratioText}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[10.5px] font-mono">
                  <div className="rounded-lg bg-[var(--surface-canvas)] px-2 py-1 border border-slate-800">
                    <div className="text-[9px] text-slate-400 font-sans">{item.scenarioALabel}</div>
                    <div className="text-sky-200 font-semibold">{item.valueA}</div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] px-2 py-1 border border-slate-800">
                    <div className="text-[9px] text-slate-400 font-sans">{item.scenarioBLabel}</div>
                    <div className="text-emerald-200 font-semibold">{item.valueB}</div>
                  </div>
                </div>
                <div className="text-[10px] text-slate-400">{item.physicsLaw}</div>
              </div>
            ))}

            {params.mode !== 'particle_race' && (
              <button
                type="button"
                onClick={() =>
                  onApplyPreset(
                    { mode: 'particle_race', racePreset: 'proton_alpha', raceTimeS: 1.0 },
                    'Switched to Dual-Particle Race to compare Proton vs. Alpha across identical ΔV!',
                  )
                }
                className="w-full py-2 px-3 rounded-xl border border-sky-400/45 bg-sky-500/20 hover:bg-sky-500/30 text-sky-100 text-[11px] font-bold transition-colors"
              >
                Compare Proton vs. Alpha in 3D Race →
              </button>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* SKILL 2.D: FUNCTIONAL DEPENDENCE SCALING PREDICTOR           */}
        {/* ============================================================ */}
        {activeTab === 'predict' && (
          <div className="space-y-3">
            <div className="rounded-xl border border-sky-400/25 bg-[var(--surface-elevated)] p-3 space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                2.D · Predict Factor Changes from Functional Dependence
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Adjust variable multipliers for a particle released from rest across potential drop ΔV to predict exact scaling factors for ΔU_E, ΔK, and exit speed v_f = √(2|qΔV|/m).
              </p>

              {/* Multiplier button groups */}
              {(
                [
                  {
                    label: 'Charge q multiplier',
                    value: multQ,
                    setter: setMultQ,
                    options: [0.5, 1, 2, 3, 4],
                  },
                  {
                    label: 'Potential ΔV multiplier',
                    value: multDV,
                    setter: setMultDV,
                    options: [0.5, 1, 2, 3, 4],
                  },
                  {
                    label: 'Mass m multiplier',
                    value: multM,
                    setter: setMultM,
                    options: [0.5, 1, 2, 4, 8],
                  },
                ] as const
              ).map(row => (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-slate-300">{row.label}</span>
                    <span className="font-mono font-bold text-sky-300">{row.value}×</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {row.options.map(opt => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => row.setter(opt)}
                        className={`py-1 rounded-lg border text-[10.5px] font-mono font-bold transition-colors ${
                          row.value === opt
                            ? 'border-sky-400 bg-sky-500/25 text-sky-100'
                            : 'border-slate-700/80 bg-[var(--surface-canvas)] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt}×
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Predicted Scaling Factors */}
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-950/25 p-2.5">
                <div className="text-[9.5px] font-bold uppercase text-emerald-400">
                  ΔK & |ΔU_E| Factor
                </div>
                <div className="text-lg font-mono font-bold text-emerald-200">
                  {scalingResult.factorDeltaK.toFixed(2)}×
                </div>
                <div className="text-[10px] font-mono text-slate-300">
                  {scalingResult.baseDeltaKMJ.toFixed(1)} → {scalingResult.newDeltaKMJ.toFixed(1)} mJ
                </div>
              </div>
              <div className="rounded-xl border border-amber-400/30 bg-amber-950/25 p-2.5">
                <div className="text-[9.5px] font-bold uppercase text-amber-300">
                  Exit Speed v_f Factor
                </div>
                <div className="text-lg font-mono font-bold text-amber-200">
                  {scalingResult.factorSpeed.toFixed(3)}×
                </div>
                <div className="text-[10px] font-mono text-slate-300">
                  {scalingResult.baseSpeedMS.toFixed(2)} → {scalingResult.newSpeedMS.toFixed(2)} m/s
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-elevated)] p-2.5 text-[11px] text-slate-200 leading-relaxed">
              {scalingResult.summary}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* SKILL 3.A: EXPERIMENTAL PROCEDURE BUILDER                    */}
        {/* ============================================================ */}
        {activeTab === 'lab' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                3.A · AP Experimental Procedure Designer
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {SKILL_3A_PROCEDURES_93.map(proc => (
                  <button
                    key={proc.id}
                    type="button"
                    onClick={() => {
                      setSelectedLabId(proc.id);
                      setLabGraded(false);
                      onApplyPreset(proc.preset, `Loaded 3D apparatus for: ${proc.title}`);
                    }}
                    className={`py-1.5 px-2 rounded-lg border text-[10px] font-bold text-left transition-colors ${
                      selectedLabId === proc.id
                        ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                        : 'border-slate-700/80 bg-[var(--surface-elevated)] text-slate-300 hover:border-sky-400/40'
                    }`}
                  >
                    {proc.id === 'measure_q_over_m' ? 'Measure q / m' : 'Verify Turning Pt'}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-sky-400/20 bg-[var(--surface-elevated)] p-2.5 space-y-1.5">
              <div className="text-[11px] font-bold text-slate-100">{activeLab.title}</div>
              <p className="text-[10.5px] text-slate-300 leading-relaxed">
                {activeLab.researchQuestion}
              </p>
              <div className="rounded-lg bg-[var(--surface-canvas)] border border-slate-800 px-2 py-1.5 text-[10px] font-mono text-sky-200">
                Linearize: plot <strong>{activeLab.linearPlotY}</strong> vs.{' '}
                <strong>{activeLab.linearPlotX}</strong> → {activeLab.expectedSlope}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Select Essential Steps (Avoid Distractors)
              </div>
              {activeLab.steps.map(step => {
                const checked = !!checkedSteps[step.id];
                const isDistractor = step.role === 'distractor';
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => {
                      setCheckedSteps(prev => ({ ...prev, [step.id]: !prev[step.id] }));
                      setLabGraded(false);
                    }}
                    className={`w-full text-left rounded-xl border p-2 transition-colors ${
                      checked
                        ? 'border-sky-400/60 bg-sky-500/15 text-slate-100'
                        : 'border-slate-700/70 bg-[var(--surface-elevated)] text-slate-300'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span
                        className={`mt-0.5 w-3.5 h-3.5 rounded flex items-center justify-center border text-[9px] font-bold shrink-0 ${
                          checked
                            ? 'border-sky-300 bg-sky-400 text-slate-950'
                            : 'border-slate-500'
                        }`}
                      >
                        {checked ? '✓' : ''}
                      </span>
                      <div className="space-y-1">
                        <div className="text-[10.5px] leading-snug">{step.label}</div>
                        {labGraded && (
                          <div
                            className={`text-[10px] font-semibold ${
                              isDistractor ? 'text-rose-300' : 'text-emerald-300'
                            }`}
                          >
                            {step.rationale}
                          </div>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setLabGraded(true)}
              className="w-full py-2 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-bold transition-colors"
            >
              Check Experimental Procedure Rubric
            </button>

            {labGraded && (
              <div
                className={`rounded-xl border p-2.5 text-[11px] font-semibold flex items-center gap-2 ${
                  labScore.perfect
                    ? 'border-emerald-400/50 bg-emerald-950/30 text-emerald-200'
                    : 'border-amber-400/50 bg-amber-950/30 text-amber-200'
                }`}
              >
                {labScore.perfect ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-amber-400 shrink-0" />
                )}
                <span>
                  {labScore.perfect
                    ? `Full AP Credit! All ${labScore.totalEssentials}/${labScore.totalEssentials} essential lab steps selected with 0 distractors.`
                    : `Selected ${labScore.hitEssentials}/${labScore.totalEssentials} essential steps and ${labScore.hitDistractors} distractor(s). Review rationales above!`}
                </span>
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* SKILL 3.C: JUSTIFY CLAIMS WITH EVIDENCE                      */}
        {/* ============================================================ */}
        {activeTab === 'claims' && (
          <div className="space-y-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
              3.C · Justify AP Claims Using 3D Evidence & Conservation Laws
            </div>
            {SKILL_3C_CLAIMS_93.map(card => {
              const revealed = !!revealedClaims[card.id];
              return (
                <div
                  key={card.id}
                  className="rounded-xl border border-slate-700/80 bg-[var(--surface-elevated)] p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[9.5px] font-mono font-bold text-sky-400">
                      {card.code}
                    </span>
                    {revealed && (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold ${
                          card.verdict === 'TRUE'
                            ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                            : 'bg-rose-500/20 border border-rose-400/50 text-rose-200'
                        }`}
                      >
                        {card.verdict}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-200 leading-snug">{card.statement}</p>

                  {revealed && (
                    <div className="rounded-lg border border-sky-400/20 bg-[var(--surface-canvas)] p-2 text-[10.5px] text-slate-300 leading-relaxed">
                      {card.evidence}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onApplyPreset(card.preset, `Loaded 3D test scenario for ${card.code}.`)
                      }
                      className="py-1.5 px-2 rounded-lg border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 text-[10px] font-bold transition-colors"
                    >
                      Test in 3D Lab
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRevealedClaims(prev => ({ ...prev, [card.id]: !prev[card.id] }))
                      }
                      className="py-1.5 px-2 rounded-lg border border-slate-600/80 bg-slate-800/70 hover:bg-slate-700/80 text-slate-200 text-[10px] font-semibold transition-colors"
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

export default Energy93AnalysisPanel;
