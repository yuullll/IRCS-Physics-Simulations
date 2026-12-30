'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  Calculator,
  CheckCircle2,
  FlaskConical,
  HelpCircle,
  Scale,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  buildCalculationPathway,
  buildInsertionSweepCurves,
  buildKappaSweepCurves,
  buildScalingComparison,
  CLAIM_SCENARIOS_104,
  computeLabLinearFit,
  Dielectrics104Config,
  Dielectrics104Metrics,
  getMysterySample,
  GraphCurvePoint,
  LAB_PROCEDURE_STEPS,
  LabTrialPoint,
} from '@/lib/physics/dielectrics-10-4';

export type AnalysisTab104 = 'graphs' | 'calc_scale' | 'lab' | 'claim';

interface Dielectrics104AnalysisPanelProps {
  config: Dielectrics104Config;
  metrics: Dielectrics104Metrics;
  activeTab: AnalysisTab104;
  onTabChange: (tab: AnalysisTab104) => void;
  labTrials: LabTrialPoint[];
  onRecordLabPoint: () => void;
  onClearLabTrials: () => void;
  onLoadClaimPreset: (preset: Partial<Dielectrics104Config>) => void;
}

interface MiniPlotProps {
  title: string;
  xLabel: string;
  yLabel: string;
  points: GraphCurvePoint[];
  xMin: number;
  xMax: number;
  yMax: number;
  currentX: number;
  currentY1: number;
  currentY2?: number;
  label1: string;
  label2?: string;
  color1: string;
  color2?: string;
  scatterPoints?: { x: number; y: number }[];
}

const QuantitativePlot: React.FC<MiniPlotProps> = ({
  title,
  xLabel,
  yLabel,
  points,
  xMin,
  xMax,
  yMax,
  currentX,
  currentY1,
  currentY2,
  label1,
  label2,
  color1,
  color2,
  scatterPoints,
}) => {
  const W = 296;
  const H = 132;
  const padL = 42;
  const padR = 12;
  const padT = 22;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const safeYMax = Math.max(0.01, yMax * 1.12);

  const toX = (x: number) =>
    padL + ((x - xMin) / Math.max(1e-6, xMax - xMin)) * plotW;
  const toY = (y: number) =>
    padT + plotH - (Math.min(safeYMax, Math.max(0, y)) / safeYMax) * plotH;

  const path1 = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.x).toFixed(1)} ${toY(p.y1).toFixed(1)}`)
    .join(' ');
  const path2 =
    color2 && points[0]?.y2 !== undefined
      ? points
          .map(
            (p, i) =>
              `${i === 0 ? 'M' : 'L'} ${toX(p.x).toFixed(1)} ${toY(p.y2 ?? 0).toFixed(1)}`
          )
          .join(' ')
      : null;

  return (
    <div className="rounded-xl border border-slate-800 bg-[var(--surface-elevated)] p-2.5">
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-[11px] font-semibold text-slate-200">{title}</span>
        <div className="flex items-center gap-2 text-[10px]">
          <span className="flex items-center gap-1 text-slate-300">
            <span
              className="w-2 h-2 rounded-full inline-block"
              style={{ backgroundColor: color1 }}
            />
            {label1}
          </span>
          {label2 && color2 && (
            <span className="flex items-center gap-1 text-slate-300">
              <span
                className="w-2 h-2 rounded-full inline-block"
                style={{ backgroundColor: color2 }}
              />
              {label2}
            </span>
          )}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[126px] block">
        {/* Horizontal gridlines */}
        {[0, 0.5, 1].map((t) => {
          const gy = padT + plotH * (1 - t);
          const tickVal = safeYMax * t;
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={gy}
                x2={W - padR}
                y2={gy}
                stroke="#1e293b"
                strokeWidth={1}
              />
              <text
                x={padL - 5}
                y={gy + 3}
                textAnchor="end"
                fontSize="8.5"
                fill="#94a3b8"
              >
                {tickVal >= 100
                  ? tickVal.toFixed(0)
                  : tickVal >= 10
                    ? tickVal.toFixed(1)
                    : tickVal.toFixed(2)}
              </text>
            </g>
          );
        })}

        {/* Axes */}
        <line
          x1={padL}
          y1={padT}
          x2={padL}
          y2={padT + plotH}
          stroke="#475569"
          strokeWidth={1.2}
        />
        <line
          x1={padL}
          y1={padT + plotH}
          x2={W - padR}
          y2={padT + plotH}
          stroke="#475569"
          strokeWidth={1.2}
        />

        {/* X tick labels */}
        <text x={padL} y={H - 8} textAnchor="start" fontSize="8.5" fill="#94a3b8">
          {xMin}
        </text>
        <text
          x={padL + plotW / 2}
          y={H - 5}
          textAnchor="middle"
          fontSize="9"
          fill="#cbd5e1"
        >
          {xLabel}
        </text>
        <text x={W - padR} y={H - 8} textAnchor="end" fontSize="8.5" fill="#94a3b8">
          {xMax}
        </text>
        <text x={4} y={11} fontSize="8.5" fontWeight="600" fill="#94a3b8">
          {yLabel}
        </text>

        {/* Curves */}
        {path2 && (
          <path
            d={path2}
            fill="none"
            stroke={color2}
            strokeWidth={2}
            strokeDasharray="4 3"
          />
        )}
        <path d={path1} fill="none" stroke={color1} strokeWidth={2.2} />

        {/* Recorded experimental scatter points */}
        {scatterPoints?.map((pt, idx) => (
          <circle
            key={idx}
            cx={toX(pt.x)}
            cy={toY(pt.y)}
            r={3.5}
            fill="#fbbf24"
            stroke="#061124"
            strokeWidth={1.2}
          />
        ))}

        {/* Current live state marker(s) */}
        <line
          x1={toX(currentX)}
          y1={padT}
          x2={toX(currentX)}
          y2={padT + plotH}
          stroke="#64748b"
          strokeWidth={1}
          strokeDasharray="2 2"
        />
        <circle
          cx={toX(currentX)}
          cy={toY(currentY1)}
          r={4}
          fill={color1}
          stroke="#f8fafc"
          strokeWidth={1.4}
        />
        {currentY2 !== undefined && color2 && (
          <circle
            cx={toX(currentX)}
            cy={toY(currentY2)}
            r={3.6}
            fill={color2}
            stroke="#f8fafc"
            strokeWidth={1.2}
          />
        )}
      </svg>
    </div>
  );
};

export const Dielectrics104AnalysisPanel: React.FC<
  Dielectrics104AnalysisPanelProps
> = ({
  config,
  metrics,
  activeTab,
  onTabChange,
  labTrials,
  onRecordLabPoint,
  onClearLabTrials,
  onLoadClaimPreset,
}) => {
  const [selectedScenarioIdx, setSelectedScenarioIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({
    'step-zero': true,
    'step-depths': true,
  });
  const [revealedSample, setRevealedSample] = useState(false);

  const kappaSweeps = useMemo(() => buildKappaSweepCurves(config), [config]);
  const insertionSweeps = useMemo(
    () => buildInsertionSweepCurves(config),
    [config]
  );
  const scalingRows = useMemo(
    () => buildScalingComparison(metrics.effectiveKappa, metrics.insertionFraction),
    [metrics.effectiveKappa, metrics.insertionFraction]
  );
  const calcSteps = useMemo(
    () => buildCalculationPathway(config, metrics),
    [config, metrics]
  );

  const labFit = useMemo(
    () =>
      computeLabLinearFit(
        labTrials,
        config.labMethod,
        metrics.C0_pF,
        metrics.V0_V
      ),
    [labTrials, config.labMethod, metrics.C0_pF, metrics.V0_V]
  );

  const mysterySample = getMysterySample(config.labSampleId);
  const activeClaim = CLAIM_SCENARIOS_104[selectedScenarioIdx];
  const chosenIdx = selectedAnswers[activeClaim.id];

  const tabs: { id: AnalysisTab104; label: string; icon: React.ReactNode }[] = [
    { id: 'graphs', label: '1.B Graphs', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'calc_scale', label: '2.B · 2.D', icon: <Calculator className="w-3.5 h-3.5" /> },
    { id: 'lab', label: '3.A Lab', icon: <FlaskConical className="w-3.5 h-3.5" /> },
    { id: 'claim', label: '3.B Claim', icon: <HelpCircle className="w-3.5 h-3.5" /> },
  ];

  const isPartialOrLab =
    config.mode === 'partial_slab' || config.mode === 'unknown_kappa_lab';

  return (
    <aside
      aria-label="Topic 10.4 AP Analysis Panel"
      className="fixed right-4 top-[132px] bottom-[84px] w-[348px] z-20 flex flex-col rounded-2xl border border-slate-700/80 bg-[var(--surface-elevated)]/95 shadow-2xl overflow-hidden"
    >
      {/* Tab Header */}
      <div
        role="tablist"
        aria-label="AP Physics C Skills Tabs"
        className="grid grid-cols-4 border-b border-slate-800 bg-[var(--surface-elevated)] p-1 gap-1 shrink-0"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(tab.id)}
              className={`flex items-center justify-center gap-1 py-2 px-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-sky-500/20 text-sky-300 border border-sky-400/50'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-slate-200">
        {activeTab === 'graphs' && (
          <>
            <div className="rounded-xl border border-sky-500/30 bg-sky-950/30 px-3 py-2 text-[11px] leading-relaxed text-sky-100">
              <span className="font-semibold text-sky-300">AP Skill 1.B:</span>{' '}
              Quantitative scaling plots with SI units & live operating markers.
            </div>

            {!isPartialOrLab ? (
              <>
                <QuantitativePlot
                  title="Capacitance C vs. Dielectric Constant κ"
                  xLabel="Dielectric constant κ"
                  yLabel="C (pF)"
                  points={kappaSweeps.capacitanceVsKappa}
                  xMin={1}
                  xMax={10}
                  yMax={metrics.C0_pF * 10}
                  currentX={metrics.effectiveKappa}
                  currentY1={metrics.C0_pF * metrics.effectiveKappa}
                  label1="C = κ C₀"
                  color1="#38bdf8"
                />

                <QuantitativePlot
                  title="Interior Electric Field E vs. κ"
                  xLabel="Dielectric constant κ"
                  yLabel="E (kV/m)"
                  points={kappaSweeps.fieldVsKappa}
                  xMin={1}
                  xMax={10}
                  yMax={metrics.E0_kVPerM}
                  currentX={metrics.effectiveKappa}
                  currentY1={metrics.E0_kVPerM / metrics.effectiveKappa}
                  currentY2={metrics.E0_kVPerM}
                  label1="Isolated (E₀/κ)"
                  label2="Battery (E₀)"
                  color1="#fbbf24"
                  color2="#34d399"
                />

                <QuantitativePlot
                  title="Stored Energy U_C vs. κ"
                  xLabel="Dielectric constant κ"
                  yLabel="U_C (nJ)"
                  points={kappaSweeps.energyVsKappa}
                  xMin={1}
                  xMax={10}
                  yMax={metrics.U0_nJ * 10}
                  currentX={metrics.effectiveKappa}
                  currentY1={metrics.U0_nJ / metrics.effectiveKappa}
                  currentY2={metrics.U0_nJ * metrics.effectiveKappa}
                  label1="Isolated (U₀/κ)"
                  label2="Battery (κ U₀)"
                  color1="#f472b6"
                  color2="#a78bfa"
                />
              </>
            ) : (
              <>
                <QuantitativePlot
                  title={
                    config.mode === 'unknown_kappa_lab' &&
                    config.labMethod === 'isolated_voltmeter'
                      ? 'Linearized 1/ΔV vs. Insertion Fraction f'
                      : 'Capacitance C(f) vs. Insertion Fraction f'
                  }
                  xLabel="Insertion fraction f = x / L"
                  yLabel={
                    config.mode === 'unknown_kappa_lab' &&
                    config.labMethod === 'isolated_voltmeter'
                      ? '1/ΔV (1/V)'
                      : 'C (pF)'
                  }
                  points={
                    config.mode === 'unknown_kappa_lab' &&
                    config.labMethod === 'isolated_voltmeter'
                      ? insertionSweeps.capacitanceVsF.map((p) => ({
                          x: p.x,
                          y1: p.y1 / Math.max(1e-6, metrics.C0_pF * metrics.V0_V),
                        }))
                      : insertionSweeps.capacitanceVsF
                  }
                  xMin={0}
                  xMax={1}
                  yMax={
                    config.mode === 'unknown_kappa_lab' &&
                    config.labMethod === 'isolated_voltmeter'
                      ? metrics.effectiveKappa / Math.max(0.1, metrics.V0_V)
                      : metrics.C0_pF * metrics.effectiveKappa
                  }
                  currentX={metrics.insertionFraction}
                  currentY1={
                    config.mode === 'unknown_kappa_lab' &&
                    config.labMethod === 'isolated_voltmeter'
                      ? 1 / Math.max(0.01, metrics.V_V)
                      : metrics.C_pF
                  }
                  label1={
                    config.mode === 'unknown_kappa_lab' &&
                    config.labMethod === 'isolated_voltmeter'
                      ? '1/ΔV(f)'
                      : 'C(f)'
                  }
                  color1="#38bdf8"
                  scatterPoints={
                    config.mode === 'unknown_kappa_lab'
                      ? labTrials.map((t) => ({
                          x: t.insertionFraction,
                          y:
                            config.labMethod === 'isolated_voltmeter'
                              ? t.invVoltage_perV
                              : t.capacitance_pF,
                        }))
                      : undefined
                  }
                />

                <QuantitativePlot
                  title="Stored Energy U_C(f) vs. Insertion Fraction f"
                  xLabel="Insertion fraction f = x / L"
                  yLabel="U_C (nJ)"
                  points={insertionSweeps.energyVsF}
                  xMin={0}
                  xMax={1}
                  yMax={metrics.U0_nJ * metrics.effectiveKappa}
                  currentX={metrics.insertionFraction}
                  currentY1={metrics.U0_nJ / metrics.ratioC}
                  currentY2={metrics.U0_nJ * metrics.ratioC}
                  label1="Isolated"
                  label2="Battery"
                  color1="#fbbf24"
                  color2="#34d399"
                />

                <QuantitativePlot
                  title="Pull-In Force F_slab(f) vs. Insertion Fraction f"
                  xLabel="Insertion fraction f = x / L"
                  yLabel="F (μN)"
                  points={insertionSweeps.forceVsF}
                  xMin={0}
                  xMax={1}
                  yMax={Math.max(
                    0.5,
                    insertionSweeps.forceVsF[0]?.y2 ?? 1
                  )}
                  currentX={metrics.insertionFraction}
                  currentY1={
                    insertionSweeps.forceVsF[
                      Math.round(metrics.insertionFraction * 40)
                    ]?.y1 ?? 0
                  }
                  currentY2={
                    insertionSweeps.forceVsF[
                      Math.round(metrics.insertionFraction * 40)
                    ]?.y2 ?? 0
                  }
                  label1="Isolated F(f)"
                  label2="Battery (const)"
                  color1="#f472b6"
                  color2="#e879f9"
                />
              </>
            )}
          </>
        )}

        {activeTab === 'calc_scale' && (
          <>
            {/* 2.D Scaling Table */}
            <div className="rounded-xl border border-slate-800 bg-[var(--surface-elevated)] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                  <Scale className="w-3.5 h-3.5" />
                  2.D Scaling Factors (κ = {metrics.effectiveKappa.toFixed(1)}, f ={' '}
                  {Math.round(metrics.insertionFraction * 100)}%)
                </span>
              </div>

              <div className="overflow-hidden rounded-lg border border-slate-800 text-[11px]">
                <div className="grid grid-cols-[1.05fr_1fr_1fr] bg-slate-900/90 px-2 py-1.5 font-semibold text-slate-400">
                  <span>Quantity</span>
                  <span className="text-amber-300">Isolated (Q)</span>
                  <span className="text-emerald-300">Battery (ΔV)</span>
                </div>
                {scalingRows.map((row) => (
                  <div
                    key={row.symbol}
                    className="grid grid-cols-[1.05fr_1fr_1fr] items-center border-t border-slate-800/80 px-2 py-1.5"
                  >
                    <span className="font-mono font-semibold text-slate-200">
                      {row.symbol}
                    </span>
                    <span className="font-mono text-[10.5px] text-amber-200">
                      {row.isolatedFactor.toFixed(2)}×{' '}
                      <span className="text-slate-400">
                        ({row.isolatedTrend === 'up' ? '↑' : row.isolatedTrend === 'down' ? '↓' : '='})
                      </span>
                    </span>
                    <span className="font-mono text-[10.5px] text-emerald-200">
                      {row.batteryFactor.toFixed(2)}×{' '}
                      <span className="text-slate-400">
                        ({row.batteryTrend === 'up' ? '↑' : row.batteryTrend === 'down' ? '↓' : '='})
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 2.B Worked Pathway */}
            <div className="rounded-xl border border-slate-800 bg-[var(--surface-elevated)] p-3 space-y-2.5">
              <div className="text-xs font-semibold text-emerald-300">
                2.B Step-by-Step Calculation Pathway
              </div>
              {calcSteps.map((s) => (
                <div
                  key={s.step}
                  className="rounded-lg border border-slate-800/90 bg-slate-950/70 p-2.5 space-y-1"
                >
                  <div className="text-[11px] font-semibold text-slate-200">
                    {s.step}. {s.label}
                  </div>
                  <div className="font-mono text-[10.5px] text-sky-300">
                    {s.equation}
                  </div>
                  <div className="font-mono text-[10.5px] text-slate-400">
                    {s.substitution}
                  </div>
                  <div className="font-mono text-[11.5px] font-semibold text-emerald-300">
                    = {s.result}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {activeTab === 'lab' && (
          <>
            <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 px-3 py-2 text-[11px] leading-relaxed text-amber-100">
              <span className="font-semibold text-amber-300">AP Skill 3.A:</span>{' '}
              Design a repeatable procedure and collect multi-depth trials to determine an unknown dielectric constant κ.
            </div>

            {/* Data Collection Actions */}
            <div className="rounded-xl border border-slate-800 bg-[var(--surface-elevated)] p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">
                  {mysterySample.label}
                </span>
                <span className="font-mono text-[11px] text-sky-300">
                  f = {Math.round(metrics.insertionFraction * 100)}%
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onRecordLabPoint}
                  className="py-2 px-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition-colors"
                >
                  Record Data Point
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearLabTrials();
                    setRevealedSample(false);
                  }}
                  className="flex items-center justify-center gap-1 py-2 px-2.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 font-semibold text-xs transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear ({labTrials.length})
                </button>
              </div>

              {/* Recorded Trials Table */}
              {labTrials.length > 0 ? (
                <div className="rounded-lg border border-slate-800 overflow-hidden text-[11px]">
                  <div className="grid grid-cols-3 bg-slate-900 px-2 py-1 font-semibold text-slate-400">
                    <span>f = x/L</span>
                    <span>C (pF)</span>
                    <span>ΔV (V)</span>
                  </div>
                  {labTrials.map((tr) => (
                    <div
                      key={tr.id}
                      className="grid grid-cols-3 border-t border-slate-800/70 px-2 py-1 font-mono text-slate-200"
                    >
                      <span>{tr.insertionFraction.toFixed(2)}</span>
                      <span className="text-sky-300">{tr.capacitance_pF.toFixed(1)}</span>
                      <span className="text-amber-300">{tr.voltage_V.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-400">
                  Slide insertion depth f (e.g., 0%, 35%, 70%, 100%) and click Record Data Point to extract κ from the linear slope.
                </p>
              )}

              {/* Linear Fit Summary */}
              {labFit.estimatedKappa !== null && (
                <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-2.5 space-y-1 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-emerald-200 font-semibold">
                      Linear Fit κ_exp
                    </span>
                    <span className="font-mono text-sm font-bold text-emerald-300">
                      {labFit.estimatedKappa.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between font-mono text-[10.5px] text-slate-300">
                    <span>Slope m = {labFit.slope.toFixed(3)}</span>
                    <span>R² = {labFit.rSquared?.toFixed(4)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRevealedSample((r) => !r)}
                    className="mt-1 w-full py-1.5 rounded-md border border-emerald-400/40 bg-emerald-900/40 hover:bg-emerald-900/60 text-emerald-200 font-semibold text-[11px]"
                  >
                    {revealedSample ? 'Hide True Material' : 'Verify Against True κ'}
                  </button>
                  {revealedSample && (
                    <div className="pt-1 text-[11px] text-slate-200">
                      True material: <span className="font-semibold text-white">{mysterySample.materialName}</span>{' '}
                      (κ_true = <span className="font-mono text-sky-300">{mysterySample.trueKappa.toFixed(2)}</span>,{' '}
                      error{' '}
                      <span className="font-mono text-amber-300">
                        {(
                          (Math.abs(labFit.estimatedKappa - mysterySample.trueKappa) /
                            mysterySample.trueKappa) *
                          100
                        ).toFixed(1)}
                        %
                      </span>
                      )
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 3.A Experimental Procedure Checklist */}
            <div className="rounded-xl border border-slate-800 bg-[var(--surface-elevated)] p-3 space-y-2">
              <div className="text-xs font-semibold text-slate-200">
                Experimental Procedure Checklist
              </div>
              {LAB_PROCEDURE_STEPS.map((st) => {
                const checked = !!checkedSteps[st.id];
                return (
                  <label
                    key={st.id}
                    className="flex items-start gap-2 rounded-lg border border-slate-800/80 bg-slate-950/60 p-2 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setCheckedSteps((prev) => ({
                          ...prev,
                          [st.id]: !prev[st.id],
                        }))
                      }
                      className="mt-0.5 accent-sky-400"
                    />
                    <div className="text-[11px] leading-snug">
                      <div className="font-semibold text-slate-200">{st.title}</div>
                      <div className="text-slate-400 mt-0.5">{st.detail}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </>
        )}

        {activeTab === 'claim' && (
          <>
            <div className="rounded-xl border border-violet-500/30 bg-violet-950/25 px-3 py-2 text-[11px] leading-relaxed text-violet-100">
              <span className="font-semibold text-violet-300">AP Skill 3.B:</span>{' '}
              Apply Topic 10.4 laws & dipole models to justify a physical claim.
            </div>

            {/* Scenario Selector */}
            <div className="grid grid-cols-4 gap-1">
              {CLAIM_SCENARIOS_104.map((sc, idx) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSelectedScenarioIdx(idx)}
                  className={`py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                    idx === selectedScenarioIdx
                      ? 'bg-violet-500/25 border-violet-400/60 text-violet-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Q{idx + 1}
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-slate-800 bg-[var(--surface-elevated)] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-mono font-semibold text-violet-300">
                  {activeClaim.ekTag}
                </span>
                <button
                  type="button"
                  onClick={() => onLoadClaimPreset(activeClaim.preset)}
                  className="text-[10.5px] font-semibold text-sky-300 hover:text-sky-200 underline underline-offset-2"
                >
                  Load in 3D Stage
                </button>
              </div>

              <div className="text-xs font-semibold text-white">
                {activeClaim.title}
              </div>
              <p className="text-[11.5px] leading-relaxed text-slate-300">
                {activeClaim.prompt}
              </p>

              <div className="space-y-1.5">
                {activeClaim.options.map((opt, idx) => {
                  const isSelected = chosenIdx === idx;
                  const isCorrect = idx === activeClaim.correctIndex;
                  const answered = chosenIdx !== undefined;
                  let cls =
                    'border-slate-700/90 bg-slate-900/75 text-slate-200 hover:border-sky-400/50';
                  if (answered && isSelected && isCorrect) {
                    cls =
                      'border-emerald-400/70 bg-emerald-950/50 text-emerald-100';
                  } else if (answered && isSelected && !isCorrect) {
                    cls = 'border-rose-400/70 bg-rose-950/50 text-rose-100';
                  } else if (answered && isCorrect) {
                    cls =
                      'border-emerald-500/40 bg-emerald-950/25 text-emerald-200';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setSelectedAnswers((prev) => ({
                          ...prev,
                          [activeClaim.id]: idx,
                        }))
                      }
                      className={`w-full text-left rounded-lg border px-2.5 py-2 text-[11px] leading-snug transition-colors flex items-start gap-2 ${cls}`}
                    >
                      <span className="font-mono font-bold text-slate-400 shrink-0">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {chosenIdx !== undefined && (
                <div
                  className={`rounded-lg border p-2.5 text-[11px] leading-relaxed ${
                    chosenIdx === activeClaim.correctIndex
                      ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-100'
                      : 'border-rose-500/50 bg-rose-950/40 text-rose-100'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold mb-1">
                    {chosenIdx === activeClaim.correctIndex ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Correct AP Claim</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5 text-rose-400" />
                        <span>Re-check the Physical Constraint</span>
                      </>
                    )}
                  </div>
                  <p>{activeClaim.explanation}</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </aside>
  );
};

export default Dielectrics104AnalysisPanel;
