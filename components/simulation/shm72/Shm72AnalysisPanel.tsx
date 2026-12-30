'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  Calculator,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  PlayCircle,
  RotateCcw,
  Scale,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  QUALITATIVE_CURVE_OPTIONS,
  SCALE_FACTOR_OPTIONS,
  SHM72_QUESTIONS,
  SYMBOLIC_DERIVATIONS,
  buildQualitativeCurve,
  computePendulumScalingPrediction,
  computeShm72Metrics,
  computeSpringScalingPrediction,
  evaluateShm72AtTime,
  type DerivationId,
  type QualitativeCurveId,
  type ScaleFactorOption,
  type Shm72Params,
} from '@/lib/physics/shm-7-2';

export type Shm72SkillTab = '1.C' | '2.A' | '2.D' | '3.B';

interface Shm72AnalysisPanelProps {
  params: Shm72Params;
  simTime: number;
  activeTab: Shm72SkillTab;
  onTabChange: (tab: Shm72SkillTab) => void;
  onApplyPreset: (patch: Partial<Shm72Params>) => void;
}

const FACTOR_QUIZ_CHOICES: { label: string; value: number }[] = [
  { label: '1/2×', value: 0.5 },
  { label: '1/√2×', value: Math.SQRT1_2 },
  { label: '1×', value: 1 },
  { label: '√2×', value: Math.SQRT2 },
  { label: '2×', value: 2 },
  { label: '4×', value: 4 },
];

export default function Shm72AnalysisPanel({
  params,
  simTime,
  activeTab,
  onTabChange,
  onApplyPreset,
}: Shm72AnalysisPanelProps) {
  const metrics = useMemo(() => computeShm72Metrics(params), [params]);
  const instant = useMemo(
    () => evaluateShm72AtTime(params, simTime),
    [params, simTime]
  );

  // Skill 1.C state — derive default qualitative curve from active lab mode unless user overrides
  const [curveOverride, setCurveOverride] = useState<{
    mode: Shm72Params['mode'];
    id: QualitativeCurveId;
  } | null>(null);
  const defaultCurveForMode: QualitativeCurveId =
    params.mode === 'omega_period_freq'
      ? 'f_vs_T'
      : params.mode === 'spring_oscillator'
      ? 'T_vs_m'
      : params.mode === 'simple_pendulum'
      ? 'T_vs_l'
      : 'T_vs_g';
  const curveId =
    curveOverride && curveOverride.mode === params.mode
      ? curveOverride.id
      : defaultCurveForMode;
  const curveSpec = useMemo(
    () => buildQualitativeCurve(curveId, params, 48),
    [curveId, params]
  );

  // Skill 2.A state
  const [derivationId, setDerivationId] =
    useState<DerivationId>('spring_period');
  const [revealedSteps, setRevealedSteps] = useState<number>(4);
  const activeDerivation = useMemo(
    () =>
      SYMBOLIC_DERIVATIONS.find((d) => d.id === derivationId) ??
      SYMBOLIC_DERIVATIONS[0],
    [derivationId]
  );

  // Skill 2.D state
  const [scaleSystem, setScaleSystem] = useState<'spring' | 'pendulum'>(
    'spring'
  );
  const [sM, setSM] = useState<ScaleFactorOption>(4);
  const [sK, setSK] = useState<ScaleFactorOption>(1);
  const [sA, setSA] = useState<ScaleFactorOption>(2);
  const [sL, setSL] = useState<ScaleFactorOption>(4);
  const [sG, setSG] = useState<ScaleFactorOption>(1);
  const [sBobM, setSBobM] = useState<ScaleFactorOption>(4);
  const [predictedPeriodFactor, setPredictedPeriodFactor] = useState<
    number | null
  >(null);

  const scalePrediction = useMemo(
    () =>
      scaleSystem === 'spring'
        ? computeSpringScalingPrediction(sM, sK, sA)
        : computePendulumScalingPrediction(sL, sG, sBobM),
    [scaleSystem, sM, sK, sA, sL, sG, sBobM]
  );

  // Skill 3.B state
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const activeQuestion = SHM72_QUESTIONS[questionIndex] ?? SHM72_QUESTIONS[0];

  // Waveform preview for Skill 1.C bottom oscilloscope
  const wavePaths = useMemo(() => {
    const w = 292;
    const h = 76;
    const midY = h / 2;
    const ampY = 26;
    const spanT = Math.max(3.2, Math.min(8, Math.max(metrics.periodA, metrics.periodB) * 2.2));
    const phiRad = (params.phaseOffsetDeg * Math.PI) / 180;
    const ptsA: string[] = [];
    const ptsB: string[] = [];
    const steps = 64;
    for (let i = 0; i <= steps; i += 1) {
      const frac = i / steps;
      const tSample = simTime - (1 - frac) * spanT;
      const xPx = frac * w;
      const yA = midY - Math.cos(metrics.omegaA * tSample + phiRad) * ampY;
      ptsA.push(`${xPx.toFixed(1)},${yA.toFixed(1)}`);

      const yB = midY - Math.cos(metrics.omegaB * tSample + phiRad) * ampY;
      ptsB.push(`${xPx.toFixed(1)},${yB.toFixed(1)}`);
    }
    const onePeriodPx = Math.min(w - 16, (metrics.periodA / spanT) * w);
    return {
      pathA: `M ${ptsA.join(' L ')}`,
      pathB: `M ${ptsB.join(' L ')}`,
      onePeriodPx,
      showB:
        params.mode === 'paired_race_lab' ||
        ((params.mode === 'spring_oscillator' ||
          params.mode === 'simple_pendulum') &&
          params.compareEnabled),
    };
  }, [metrics, params.mode, params.compareEnabled, params.phaseOffsetDeg, simTime]);

  // SVG plot projection for Skill 1.C qualitative graph
  const curveSvg = useMemo(() => {
    const padL = 34;
    const padR = 12;
    const padT = 14;
    const padB = 26;
    const svgW = 304;
    const svgH = 152;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;
    const xRange = Math.max(1e-6, curveSpec.domainMax - curveSpec.domainMin);
    const yRange = Math.max(1e-6, curveSpec.rangeMax - curveSpec.rangeMin);

    const mapX = (x: number) =>
      padL + ((x - curveSpec.domainMin) / xRange) * plotW;
    const mapY = (y: number) =>
      padT + plotH - ((y - curveSpec.rangeMin) / yRange) * plotH;

    const poly = curveSpec.points
      .map((pt) => `${mapX(pt.x).toFixed(1)},${mapY(pt.y).toFixed(1)}`)
      .join(' ');
    const curX = Math.max(
      padL,
      Math.min(svgW - padR, mapX(curveSpec.currentPoint.x))
    );
    const curY = Math.max(
      padT,
      Math.min(padT + plotH, mapY(curveSpec.currentPoint.y))
    );

    return { svgW, svgH, padL, padR, padT, padB, plotW, plotH, poly, curX, curY };
  }, [curveSpec]);

  const tabs: { id: Shm72SkillTab; label: string; icon: React.ReactNode }[] = [
    { id: '1.C', label: '1.C Sketch', icon: <TrendingUp className="h-3.5 w-3.5" /> },
    { id: '2.A', label: '2.A Derive', icon: <Calculator className="h-3.5 w-3.5" /> },
    { id: '2.D', label: '2.D Scale', icon: <Scale className="h-3.5 w-3.5" /> },
    { id: '3.B', label: '3.B Claim', icon: <HelpCircle className="h-3.5 w-3.5" /> },
  ];

  return (
    <aside
      aria-label="AP Physics C Topic 7.2 Skills Analysis Panel"
      className="flex h-full w-[356px] shrink-0 flex-col border-l border-emerald-500/20 bg-[var(--surface-canvas)] text-emerald-50"
    >
      {/* Skill Tab Switcher */}
      <div className="border-b border-emerald-500/15 px-3 pt-16 pb-2">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[10px] font-semibold tracking-[0.14em] text-emerald-400/80 uppercase">
            CED 7.2 Suggested Skills
          </span>
          <span className="font-mono text-[10px] text-emerald-300/70 tabular-nums">
            t = {simTime.toFixed(2)}s
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1 rounded-lg bg-[var(--surface-canvas)] p-1 border border-emerald-500/15">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-md py-1.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40'
                    : 'text-emerald-200/60 hover:bg-emerald-500/10 hover:text-emerald-100'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Active Skill Body */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
        {/* ================= SKILL 1.C: QUALITATIVE GRAPH SKETCHES ================= */}
        {activeTab === '1.C' && (
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-semibold text-emerald-300">
                Skill 1.C — Qualitative Functional Graphs
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-emerald-100/70">
                Inspect how period T and frequency f curve across parameters — and how squaring T linearizes lab plots.
              </p>
            </div>

            {/* Curve Selector Chips */}
            <div className="grid grid-cols-3 gap-1">
              {QUALITATIVE_CURVE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setCurveOverride({ mode: params.mode, id: opt.id })
                  }
                  className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    curveId === opt.id
                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100'
                      : 'border-emerald-500/15 bg-[var(--surface-elevated)] text-emerald-200/70 hover:border-emerald-400/35'
                  }`}
                >
                  {opt.shortLabel}
                </button>
              ))}
            </div>

            {/* Qualitative Graph Card */}
            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-emerald-100">
                    {curveSpec.title}
                  </div>
                  <div className="font-mono text-[11px] text-emerald-300">
                    {curveSpec.equationLabel}
                  </div>
                </div>
              </div>

              <svg
                viewBox={`0 0 ${curveSvg.svgW} ${curveSvg.svgH}`}
                className="w-full rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/15"
                role="img"
                aria-label={`${curveSpec.title} qualitative graph`}
              >
                {/* Subtle gridlines */}
                {[0.25, 0.5, 0.75].map((f) => {
                  const y = curveSvg.padT + f * curveSvg.plotH;
                  const x = curveSvg.padL + f * curveSvg.plotW;
                  return (
                    <g key={f}>
                      <line
                        x1={curveSvg.padL}
                        y1={y}
                        x2={curveSvg.svgW - curveSvg.padR}
                        y2={y}
                        stroke="#11322b"
                        strokeDasharray="3 3"
                      />
                      <line
                        x1={x}
                        y1={curveSvg.padT}
                        x2={x}
                        y2={curveSvg.padT + curveSvg.plotH}
                        stroke="#11322b"
                        strokeDasharray="3 3"
                      />
                    </g>
                  );
                })}

                {/* Axes */}
                <line
                  x1={curveSvg.padL}
                  y1={curveSvg.padT}
                  x2={curveSvg.padL}
                  y2={curveSvg.padT + curveSvg.plotH}
                  stroke="#34d399"
                  strokeOpacity="0.55"
                  strokeWidth="1.2"
                />
                <line
                  x1={curveSvg.padL}
                  y1={curveSvg.padT + curveSvg.plotH}
                  x2={curveSvg.svgW - curveSvg.padR}
                  y2={curveSvg.padT + curveSvg.plotH}
                  stroke="#34d399"
                  strokeOpacity="0.55"
                  strokeWidth="1.2"
                />

                {/* Curve */}
                <polyline
                  points={curveSvg.poly}
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Drop lines to live operating point */}
                <line
                  x1={curveSvg.curX}
                  y1={curveSvg.curY}
                  x2={curveSvg.curX}
                  y2={curveSvg.padT + curveSvg.plotH}
                  stroke="#38bdf8"
                  strokeDasharray="2.5 2.5"
                  strokeOpacity="0.7"
                />
                <line
                  x1={curveSvg.padL}
                  y1={curveSvg.curY}
                  x2={curveSvg.curX}
                  y2={curveSvg.curY}
                  stroke="#38bdf8"
                  strokeDasharray="2.5 2.5"
                  strokeOpacity="0.7"
                />

                {/* Live operating point marker */}
                <circle
                  cx={curveSvg.curX}
                  cy={curveSvg.curY}
                  r="4.5"
                  fill="#38bdf8"
                  stroke="#ecfdf5"
                  strokeWidth="1.5"
                />

                {/* Axis labels */}
                <text
                  x={curveSvg.padL + curveSvg.plotW / 2}
                  y={curveSvg.svgH - 6}
                  textAnchor="middle"
                  fill="#a7f3d0"
                  fontSize="9.5"
                >
                  {curveSpec.xAxisLabel}
                </text>
                <text
                  x="11"
                  y={curveSvg.padT + curveSvg.plotH / 2}
                  textAnchor="middle"
                  fill="#a7f3d0"
                  fontSize="9.5"
                  transform={`rotate(-90 11 ${curveSvg.padT + curveSvg.plotH / 2})`}
                >
                  {curveSpec.yAxisLabel}
                </text>
              </svg>

              <div className="rounded-md bg-[var(--surface-canvas)] px-2.5 py-1.5 border border-emerald-500/15 space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-semibold text-sky-300">
                    {curveSpec.shapeBadge}
                  </span>
                </div>
                <div className="font-mono text-[11px] text-emerald-100 tabular-nums">
                  {curveSpec.currentReadout}
                </div>
                <p className="text-[10.5px] leading-snug text-emerald-200/75">
                  {curveSpec.linearizationTip}
                </p>
              </div>
            </div>

            {/* Live Oscilloscope Time Trace */}
            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-200">
                  <Activity className="h-3.5 w-3.5 text-emerald-400" />
                  Live Cycle Trace (1 Period T Bracketed)
                </span>
                <span className="font-mono text-[10px] text-emerald-300 tabular-nums">
                  {instant.cyclesA.toFixed(1)} cyc
                </span>
              </div>
              <svg
                viewBox="0 0 292 76"
                className="w-full rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/15"
              >
                <line
                  x1="0"
                  y1="38"
                  x2="292"
                  y2="38"
                  stroke="#133830"
                  strokeWidth="1"
                />
                {wavePaths.showB && (
                  <path
                    d={wavePaths.pathB}
                    fill="none"
                    stroke={
                      params.mode === 'paired_race_lab' ? '#38bdf8' : '#f59e0b'
                    }
                    strokeWidth="1.7"
                    strokeDasharray="4 2"
                    strokeOpacity="0.9"
                  />
                )}
                <path
                  d={wavePaths.pathA}
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="2.1"
                />
                {/* 1-Period T bracket at bottom right */}
                <g transform={`translate(${284 - wavePaths.onePeriodPx}, 66)`}>
                  <line
                    x1="0"
                    y1="0"
                    x2={wavePaths.onePeriodPx}
                    y2="0"
                    stroke="#34d399"
                    strokeWidth="1.4"
                  />
                  <line x1="0" y1="-4" x2="0" y2="3" stroke="#34d399" strokeWidth="1.4" />
                  <line
                    x1={wavePaths.onePeriodPx}
                    y1="-4"
                    x2={wavePaths.onePeriodPx}
                    y2="3"
                    stroke="#34d399"
                    strokeWidth="1.4"
                  />
                  <text
                    x={wavePaths.onePeriodPx / 2}
                    y="-3"
                    textAnchor="middle"
                    fill="#a7f3d0"
                    fontSize="9"
                  >
                    T_A = {metrics.periodA.toFixed(2)}s
                  </text>
                </g>
              </svg>
              {wavePaths.showB && (
                <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-emerald-300">
                    — {params.mode === 'paired_race_lab' ? 'Spring' : 'Osc A'}: T = {metrics.periodA.toFixed(2)}s
                  </span>
                  <span
                    className={
                      params.mode === 'paired_race_lab'
                        ? 'text-sky-300'
                        : 'text-amber-300'
                    }
                  >
                    -- {params.mode === 'paired_race_lab' ? 'Pendulum' : 'Osc B'}: T = {metrics.periodB.toFixed(2)}s
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= SKILL 2.A: SYMBOLIC DERIVATION ================= */}
        {activeTab === '2.A' && (
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-semibold text-emerald-300">
                Skill 2.A — Symbolic Derivation Pathways
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-emerald-100/70">
                Follow the logical mathematical steps from Newton’s 2nd law to the period and frequency formulas.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {SYMBOLIC_DERIVATIONS.map((deriv) => (
                <button
                  key={deriv.id}
                  type="button"
                  onClick={() => {
                    setDerivationId(deriv.id);
                    setRevealedSteps(1);
                  }}
                  className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-semibold transition-colors cursor-pointer ${
                    derivationId === deriv.id
                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100'
                      : 'border-emerald-500/15 bg-[var(--surface-elevated)] text-emerald-200/70 hover:border-emerald-400/35'
                  }`}
                >
                  <div>{deriv.shortTitle}</div>
                  <div className="text-[9.5px] font-normal text-emerald-300/75">
                    {deriv.cedRef}
                  </div>
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-emerald-100">
                    {activeDerivation.goalTitle}
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-emerald-300">
                    Target: {activeDerivation.targetEquation}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {activeDerivation.steps.map((step) => {
                  const visible = step.stepNumber <= revealedSteps;
                  if (!visible) return null;
                  return (
                    <div
                      key={step.stepNumber}
                      className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5"
                    >
                      <div className="flex items-center justify-between text-[10px] font-semibold text-emerald-400">
                        <span>
                          Step {step.stepNumber} • {step.label}
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-xs font-semibold text-emerald-50">
                        {step.equation}
                      </div>
                      <p className="mt-1 text-[10.5px] leading-snug text-emerald-200/75">
                        {step.justification}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 pt-1">
                {revealedSteps < activeDerivation.steps.length ? (
                  <button
                    type="button"
                    onClick={() =>
                      setRevealedSteps((prev) =>
                        Math.min(activeDerivation.steps.length, prev + 1)
                      )
                    }
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-100 ring-1 ring-emerald-400/45 hover:bg-emerald-500/30 cursor-pointer"
                  >
                    <span>Next Step ({revealedSteps + 1}/{activeDerivation.steps.length})</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setRevealedSteps(1)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] px-3 py-1.5 text-xs font-medium text-emerald-200 hover:border-emerald-400/45 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Step Through Again</span>
                  </button>
                )}
                {revealedSteps < activeDerivation.steps.length && (
                  <button
                    type="button"
                    onClick={() => setRevealedSteps(activeDerivation.steps.length)}
                    className="rounded-lg border border-emerald-500/20 px-2.5 py-1.5 text-[11px] text-emerald-300/80 hover:text-emerald-100 cursor-pointer"
                  >
                    All
                  </button>
                )}
              </div>

              {/* Live Numeric Substitution Box */}
              <div className="rounded-lg border border-sky-400/25 bg-sky-950/25 px-2.5 py-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                  Live Slider Substitution
                </div>
                <div className="mt-1 font-mono text-[11px] leading-relaxed text-sky-100 tabular-nums">
                  {activeDerivation.liveSubstitution(params, metrics)}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= SKILL 2.D: FUNCTIONAL DEPENDENCE SCALING ================= */}
        {activeTab === '2.D' && (
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-semibold text-emerald-300">
                Skill 2.D — Predict Factors of Change
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-emerald-100/70">
                Scale system parameters, predict the new period factor T_B / T_A, then verify live in 3D.
              </p>
            </div>

            {/* System selector */}
            <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[var(--surface-canvas)] p-1 border border-emerald-500/15">
              <button
                type="button"
                onClick={() => {
                  setScaleSystem('spring');
                  setPredictedPeriodFactor(null);
                }}
                className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  scaleSystem === 'spring'
                    ? 'bg-emerald-500/25 text-emerald-100'
                    : 'text-emerald-200/65 hover:text-emerald-100'
                }`}
              >
                Spring T_s ∝ √(m/k)
              </button>
              <button
                type="button"
                onClick={() => {
                  setScaleSystem('pendulum');
                  setPredictedPeriodFactor(null);
                }}
                className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  scaleSystem === 'pendulum'
                    ? 'bg-emerald-500/25 text-emerald-100'
                    : 'text-emerald-200/65 hover:text-emerald-100'
                }`}
              >
                Pendulum T_p ∝ √(l/g)
              </button>
            </div>

            {/* Factor Selector Rows */}
            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3 space-y-2.5">
              {scaleSystem === 'spring' ? (
                <>
                  <FactorRow
                    label="Mass m_B / m_A"
                    value={sM}
                    onChange={(v) => {
                      setSM(v);
                      setPredictedPeriodFactor(null);
                    }}
                  />
                  <FactorRow
                    label="Spring Constant k_B / k_A"
                    value={sK}
                    onChange={(v) => {
                      setSK(v);
                      setPredictedPeriodFactor(null);
                    }}
                  />
                  <FactorRow
                    label="Amplitude A_B / A_A"
                    value={sA}
                    onChange={(v) => {
                      setSA(v);
                      setPredictedPeriodFactor(null);
                    }}
                    hint="Does A affect T_s?"
                  />
                </>
              ) : (
                <>
                  <FactorRow
                    label="Length l_B / l_A"
                    value={sL}
                    onChange={(v) => {
                      setSL(v);
                      setPredictedPeriodFactor(null);
                    }}
                  />
                  <FactorRow
                    label="Gravity g_B / g_A"
                    value={sG}
                    onChange={(v) => {
                      setSG(v);
                      setPredictedPeriodFactor(null);
                    }}
                  />
                  <FactorRow
                    label="Bob Mass m_B / m_A"
                    value={sBobM}
                    onChange={(v) => {
                      setSBobM(v);
                      setPredictedPeriodFactor(null);
                    }}
                    hint="Does bob mass affect T_p?"
                  />
                </>
              )}

              {/* Student Prediction Check */}
              <div className="border-t border-emerald-500/15 pt-2.5">
                <div className="mb-1.5 text-[11px] font-semibold text-emerald-200">
                  Your Prediction: What is T_B / T_A?
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {FACTOR_QUIZ_CHOICES.map((ch) => {
                    const isPicked =
                      predictedPeriodFactor !== null &&
                      Math.abs(predictedPeriodFactor - ch.value) < 1e-3;
                    const isCorrect =
                      Math.abs(scalePrediction.periodFactor - ch.value) < 1e-3;
                    let cls =
                      'border-emerald-500/20 bg-[var(--surface-canvas)] text-emerald-100 hover:border-emerald-400/45';
                    if (predictedPeriodFactor !== null) {
                      if (isCorrect) {
                        cls =
                          'border-emerald-400 bg-emerald-500/25 text-emerald-50';
                      } else if (isPicked) {
                        cls = 'border-rose-400 bg-rose-500/20 text-rose-100';
                      }
                    }
                    return (
                      <button
                        key={ch.label}
                        type="button"
                        onClick={() => setPredictedPeriodFactor(ch.value)}
                        className={`rounded-md border py-1.5 text-xs font-mono font-semibold transition-colors cursor-pointer ${cls}`}
                      >
                        {ch.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Exact Functional Dependence Readout */}
              <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5 space-y-1.5">
                {predictedPeriodFactor !== null && (
                  <div className="flex items-center gap-1.5 text-xs font-semibold">
                    {Math.abs(
                      predictedPeriodFactor - scalePrediction.periodFactor
                    ) < 1e-2 ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                        <span className="text-emerald-300">
                          Correct! Functional scaling verified.
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4 text-rose-400 shrink-0" />
                        <span className="text-rose-300">
                          Actual ratio is {scalePrediction.periodFactorExactLabel}
                        </span>
                      </>
                    )}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2 font-mono text-[11px] tabular-nums">
                  <div className="rounded bg-[var(--surface-elevated)] px-2 py-1">
                    <div className="text-[9.5px] text-emerald-300/75">
                      Period Ratio T_B/T_A
                    </div>
                    <div className="font-semibold text-emerald-100">
                      {scalePrediction.periodFactorExactLabel}
                    </div>
                  </div>
                  <div className="rounded bg-[var(--surface-elevated)] px-2 py-1">
                    <div className="text-[9.5px] text-sky-300/75">
                      Freq Ratio f_B/f_A
                    </div>
                    <div className="font-semibold text-sky-100">
                      {scalePrediction.freqFactorExactLabel}
                    </div>
                  </div>
                </div>
                <p className="text-[10.5px] leading-snug text-emerald-200/75">
                  {scalePrediction.explanation}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (scaleSystem === 'spring') {
                    onApplyPreset({
                      mode: 'spring_oscillator',
                      compareEnabled: true,
                      scaleMassB: sM,
                      scaleKB: sK,
                      scaleAmplitudeB: sA,
                    });
                  } else {
                    onApplyPreset({
                      mode: 'simple_pendulum',
                      compareEnabled: true,
                      scaleLengthB: sL,
                      scaleGravityB: sG,
                      scalePendMassB: sBobM,
                    });
                  }
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500/20 px-3 py-2 text-xs font-semibold text-emerald-100 ring-1 ring-emerald-400/45 hover:bg-emerald-500/30 transition-colors cursor-pointer"
              >
                <PlayCircle className="h-4 w-4 text-emerald-300" />
                <span>Apply Scaling to 3D Comparator B</span>
              </button>
            </div>
          </div>
        )}

        {/* ================= SKILL 3.B: APPLY LAW TO MAKE A CLAIM ================= */}
        {activeTab === '3.B' && (
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-semibold text-emerald-300">
                Skill 3.B — Apply SHM Laws to Make a Claim
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-emerald-100/70">
                Test conceptual claims aligned with CED 7.2.A and load each scenario directly into the 3D lab.
              </p>
            </div>

            {/* Question selector dots/buttons */}
            <div className="flex items-center gap-1.5">
              {SHM72_QUESTIONS.map((q, idx) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setQuestionIndex(idx);
                    setSelectedChoice(null);
                  }}
                  className={`flex-1 rounded-md border py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    idx === questionIndex
                      ? 'border-emerald-400 bg-emerald-500/25 text-emerald-50'
                      : 'border-emerald-500/20 bg-[var(--surface-elevated)] text-emerald-200/70 hover:border-emerald-400/40'
                  }`}
                >
                  Q{idx + 1}
                </button>
              ))}
            </div>

            {/* Active Question Card */}
            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3 space-y-2.5">
              <div className="flex items-center justify-between text-[10px] font-semibold">
                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-300">
                  Skill {activeQuestion.skillCode}
                </span>
                <span className="font-mono text-emerald-300/80">
                  {activeQuestion.cedRef}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-emerald-50">
                {activeQuestion.prompt}
              </p>

              <div className="space-y-1.5">
                {activeQuestion.choices.map((choice, idx) => {
                  const picked = selectedChoice === idx;
                  const isCorrect = idx === activeQuestion.correctIndex;
                  let cls =
                    'border-emerald-500/20 bg-[var(--surface-canvas)] text-emerald-100/90 hover:border-emerald-400/45';
                  if (selectedChoice !== null) {
                    if (isCorrect) {
                      cls =
                        'border-emerald-400 bg-emerald-500/20 text-emerald-50';
                    } else if (picked) {
                      cls = 'border-rose-400 bg-rose-500/20 text-rose-100';
                    } else {
                      cls =
                        'border-emerald-500/10 bg-[var(--surface-canvas)] text-emerald-200/45';
                    }
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedChoice(idx)}
                      className={`w-full rounded-lg border px-2.5 py-2 text-left text-[11px] leading-snug transition-colors cursor-pointer ${cls}`}
                    >
                      <span className="mr-1.5 font-mono font-bold text-emerald-300">
                        {String.fromCharCode(65 + idx)}.
                      </span>
                      {choice}
                    </button>
                  );
                })}
              </div>

              {selectedChoice !== null && (
                <div
                  className={`rounded-lg border p-2.5 text-[11px] leading-relaxed ${
                    selectedChoice === activeQuestion.correctIndex
                      ? 'border-emerald-400/45 bg-emerald-950/40 text-emerald-100'
                      : 'border-amber-400/45 bg-amber-950/35 text-amber-100'
                  }`}
                >
                  <div className="mb-1 flex items-center gap-1.5 font-semibold">
                    {selectedChoice === activeQuestion.correctIndex ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Claim Supported!</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3.5 w-3.5 text-amber-400" />
                        <span>Review the Physical Model</span>
                      </>
                    )}
                  </div>
                  <p>{activeQuestion.explanation}</p>
                </div>
              )}

              <button
                type="button"
                onClick={() => onApplyPreset(activeQuestion.presetPatch)}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-500/20 px-3 py-2 text-xs font-semibold text-sky-100 ring-1 ring-sky-400/45 hover:bg-sky-500/30 transition-colors cursor-pointer"
              >
                <PlayCircle className="h-4 w-4 text-sky-300" />
                <span>{activeQuestion.presetLabel}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

function FactorRow({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: ScaleFactorOption;
  onChange: (v: ScaleFactorOption) => void;
  hint?: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-medium text-emerald-100">{label}</span>
        {hint && <span className="text-[10px] text-amber-300/85">{hint}</span>}
      </div>
      <div className="grid grid-cols-5 gap-1">
        {SCALE_FACTOR_OPTIONS.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`rounded border py-1 font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
              value === opt
                ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                : 'border-emerald-500/15 bg-[var(--surface-canvas)] text-emerald-200/70 hover:border-emerald-400/35'
            }`}
          >
            {opt}×
          </button>
        ))}
      </div>
    </div>
  );
}
