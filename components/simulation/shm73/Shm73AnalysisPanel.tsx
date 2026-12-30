'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  Calculator,
  CheckCircle2,
  ChevronRight,
  GitCompare,
  HelpCircle,
  PlayCircle,
  RotateCcw,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  SHM73_DERIVATIONS,
  SHM73_QUESTIONS,
  buildResonanceCurve,
  computeShm73Metrics,
  evaluateShm73AtPosition,
  evaluateShm73AtTime,
  type Shm73CompareView,
  type Shm73DerivationId,
  type Shm73Params,
} from '@/lib/physics/shm-7-3';

export type Shm73SkillTab = '1.C' | '2.A' | '2.C' | '3.B';

interface Shm73AnalysisPanelProps {
  params: Shm73Params;
  simTime: number;
  activeTab: Shm73SkillTab;
  onTabChange: (tab: Shm73SkillTab) => void;
  onApplyPreset: (patch: Partial<Shm73Params>, snapTime?: number) => void;
}

export default function Shm73AnalysisPanel({
  params,
  simTime,
  activeTab,
  onTabChange,
  onApplyPreset,
}: Shm73AnalysisPanelProps) {
  const metrics = useMemo(() => computeShm73Metrics(params), [params]);
  const instant = useMemo(
    () => evaluateShm73AtTime(params, simTime),
    [params, simTime]
  );

  // Skill 1.C state — auto-show resonance curve in Mode 4 unless overridden
  const [graphSubOverride, setGraphSubOverride] = useState<{
    mode: Shm73Params['mode'];
    view: 'xva' | 'ode' | 'resonance';
  } | null>(null);
  const defaultGraphSub: 'xva' | 'ode' | 'resonance' =
    params.mode === 'resonance_driver'
      ? 'resonance'
      : params.mode === 'ode_phase_lab'
      ? 'ode'
      : 'xva';
  const graphSubView =
    graphSubOverride && graphSubOverride.mode === params.mode
      ? graphSubOverride.view
      : defaultGraphSub;

  // Skill 2.A state
  const [derivationId, setDerivationId] = useState<Shm73DerivationId>(
    'derivatives_vmax_amax'
  );
  const [revealedSteps, setRevealedSteps] = useState(4);
  const activeDerivation = useMemo(
    () =>
      SHM73_DERIVATIONS.find((d) => d.id === derivationId) ??
      SHM73_DERIVATIONS[0],
    [derivationId]
  );

  // Skill 2.C state
  const [compareView, setCompareView] = useState<Shm73CompareView>('locations');
  const [locAFrac, setLocAFrac] = useState(0); // x = 0 (equilibrium)
  const [locBFrac, setLocBFrac] = useState(1); // x = +A (turning point)

  const locAData = useMemo(
    () =>
      evaluateShm73AtPosition(
        params.amplitude,
        metrics.omegaA,
        locAFrac * params.amplitude
      ),
    [params.amplitude, metrics.omegaA, locAFrac]
  );
  const locBData = useMemo(
    () =>
      evaluateShm73AtPosition(
        params.amplitude,
        metrics.omegaA,
        locBFrac * params.amplitude
      ),
    [params.amplitude, metrics.omegaA, locBFrac]
  );

  // Skill 3.B state
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const activeQuestion = SHM73_QUESTIONS[questionIndex] ?? SHM73_QUESTIONS[0];

  // Stacked x(t), v(t), a(t) graph data across [0, 1.5*T]
  const stackedTraces = useMemo(() => {
    const w = 296;
    const h = 52;
    const midY = h / 2;
    const ampY = 19;
    const spanT = metrics.periodA * 1.5;
    const phiRad = (params.phaseDeg * Math.PI) / 180;
    const steps = 72;
    const ptsX: string[] = [];
    const ptsV: string[] = [];
    const ptsA: string[] = [];
    for (let i = 0; i <= steps; i += 1) {
      const frac = i / steps;
      const tVal = frac * spanT;
      const th = metrics.omegaA * tVal + phiRad;
      const px = frac * w;
      ptsX.push(`${px.toFixed(1)},${(midY - Math.cos(th) * ampY).toFixed(1)}`);
      ptsV.push(`${px.toFixed(1)},${(midY + Math.sin(th) * ampY).toFixed(1)}`);
      ptsA.push(`${px.toFixed(1)},${(midY + Math.cos(th) * ampY).toFixed(1)}`);
    }
    const wrappedT = simTime % spanT;
    const cursorX = (wrappedT / spanT) * w;
    const curTh = metrics.omegaA * wrappedT + phiRad;
    return {
      w,
      h,
      midY,
      pathX: `M ${ptsX.join(' L ')}`,
      pathV: `M ${ptsV.join(' L ')}`,
      pathA: `M ${ptsA.join(' L ')}`,
      cursorX,
      dotXy: midY - Math.cos(curTh) * ampY,
      dotVy: midY + Math.sin(curTh) * ampY,
      dotAy: midY + Math.cos(curTh) * ampY,
    };
  }, [metrics.omegaA, metrics.periodA, params.phaseDeg, simTime]);

  // Resonance curve SVG points
  const resSvg = useMemo(() => {
    const pts = buildResonanceCurve(params, 64);
    const svgW = 300;
    const svgH = 152;
    const padL = 32;
    const padR = 12;
    const padT = 14;
    const padB = 26;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;
    const maxGain = Math.max(metrics.peakResonanceGain * 1.12, 3.0);

    const mapX = (r: number) => padL + ((r - 0.1) / 2.1) * plotW;
    const mapY = (g: number) => padT + plotH - (g / maxGain) * plotH;

    const poly = pts
      .map((pt) => `${mapX(pt.ratio).toFixed(1)},${mapY(pt.gain).toFixed(1)}`)
      .join(' ');
    const curX = Math.max(padL, Math.min(svgW - padR, mapX(params.driveFreqRatio)));
    const curY = Math.max(padT, Math.min(padT + plotH, mapY(metrics.resonanceGain)));
    const natX = mapX(1.0);

    return { svgW, svgH, padL, padR, padT, padB, plotW, plotH, poly, curX, curY, natX };
  }, [metrics.peakResonanceGain, metrics.resonanceGain, params]);

  const tabs: { id: Shm73SkillTab; label: string; icon: React.ReactNode }[] = [
    { id: '1.C', label: '1.C Sketch', icon: <TrendingUp className="h-3.5 w-3.5" /> },
    { id: '2.A', label: '2.A Derive', icon: <Calculator className="h-3.5 w-3.5" /> },
    { id: '2.C', label: '2.C Compare', icon: <GitCompare className="h-3.5 w-3.5" /> },
    { id: '3.B', label: '3.B Claim', icon: <HelpCircle className="h-3.5 w-3.5" /> },
  ];

  return (
    <aside
      aria-label="AP Physics C Topic 7.3 Skills Analysis Panel"
      className="flex h-full w-[356px] shrink-0 flex-col border-l border-emerald-500/20 bg-[var(--surface-canvas)] text-emerald-50"
    >
      {/* Skill Tab Switcher (pt-16 clears the fixed top-right global pod) */}
      <div className="border-b border-emerald-500/15 px-3 pt-16 pb-2">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[10px] font-semibold tracking-[0.14em] text-emerald-400/80 uppercase">
            CED 7.3 Suggested Skills
          </span>
          <span className="font-mono text-[10px] text-emerald-300/75 tabular-nums">
            t = {simTime.toFixed(2)}s
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1 rounded-lg border border-emerald-500/15 bg-[var(--surface-canvas)] p-1">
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
        {/* ================= SKILL 1.C: QUALITATIVE GRAPHS ================= */}
        {activeTab === '1.C' && (
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-semibold text-emerald-300">
                Skill 1.C — Qualitative SHM Graphs
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-emerald-100/70">
                Inspect aligned extrema and zeros of x(t), v(t), and a(t), the linear ODE slope a = −ω²x, and the resonance peak.
              </p>
            </div>

            {/* Sub-view selector */}
            <div className="grid grid-cols-3 gap-1">
              {[
                { id: 'xva' as const, label: 'x, v, a vs. t' },
                { id: 'ode' as const, label: 'a vs. x (−ω²)' },
                { id: 'resonance' as const, label: 'Resonance A(f)' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setGraphSubOverride({ mode: params.mode, view: opt.id })
                  }
                  className={`rounded-md border px-2 py-1 text-[10.5px] font-semibold transition-colors cursor-pointer ${
                    graphSubView === opt.id
                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-100'
                      : 'border-emerald-500/15 bg-[var(--surface-elevated)] text-emerald-200/70 hover:border-emerald-400/35'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {graphSubView === 'xva' && (
              <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2">
                <StackedTraceRow
                  title="Position x(t) = A cos(ωt + φ)"
                  valueText={`${instant.xA >= 0 ? '+' : ''}${instant.xA.toFixed(2)} m`}
                  color="#34d399"
                  path={stackedTraces.pathX}
                  cursorX={stackedTraces.cursorX}
                  dotY={stackedTraces.dotXy}
                  w={stackedTraces.w}
                  h={stackedTraces.h}
                  midY={stackedTraces.midY}
                />
                <StackedTraceRow
                  title="Velocity v(t) = −Aω sin(ωt + φ)"
                  valueText={`${instant.vA >= 0 ? '+' : ''}${instant.vA.toFixed(2)} m/s`}
                  color="#38bdf8"
                  path={stackedTraces.pathV}
                  cursorX={stackedTraces.cursorX}
                  dotY={stackedTraces.dotVy}
                  w={stackedTraces.w}
                  h={stackedTraces.h}
                  midY={stackedTraces.midY}
                />
                <StackedTraceRow
                  title="Acceleration a(t) = −Aω² cos(ωt + φ)"
                  valueText={`${instant.aA >= 0 ? '+' : ''}${instant.aA.toFixed(2)} m/s²`}
                  color="#fb7185"
                  path={stackedTraces.pathA}
                  cursorX={stackedTraces.cursorX}
                  dotY={stackedTraces.dotAy}
                  w={stackedTraces.w}
                  h={stackedTraces.h}
                  midY={stackedTraces.midY}
                />

                <div className="rounded-lg border border-emerald-500/15 bg-[var(--surface-canvas)] px-2.5 py-2 text-[10.5px] leading-snug text-emerald-200/80">
                  <strong className="text-emerald-200">EK 7.3.A.1.i–ii Pattern:</strong>{' '}
                  Whenever x(t) hits ±A, v(t) crosses 0 and a(t) hits ∓a_max. Whenever x(t) crosses 0, |v(t)| hits v_max and a(t) = 0.
                </div>
              </div>
            )}

            {graphSubView === 'ode' && (
              <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-100">
                    Linear Restoring Law: a = −ω²x
                  </span>
                  <span className="font-mono text-[10.5px] text-rose-300 tabular-nums">
                    slope = {metrics.odeSlope.toFixed(2)} s⁻²
                  </span>
                </div>
                <svg
                  viewBox="0 0 300 152"
                  className="w-full rounded-lg border border-emerald-500/15 bg-[var(--surface-canvas)]"
                  role="img"
                  aria-label="Acceleration versus position linear SHM graph"
                >
                  {/* Axes centered at (150, 76) */}
                  <line x1="20" y1="76" x2="280" y2="76" stroke="#34d399" strokeOpacity="0.45" />
                  <line x1="150" y1="14" x2="150" y2="138" stroke="#34d399" strokeOpacity="0.45" />
                  {/* Straight negative slope line */}
                  <line
                    x1="44"
                    y1="24"
                    x2="256"
                    y2="128"
                    stroke="#fb7185"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  {/* Live dot (x(t), a(t)) */}
                  {(() => {
                    const xNorm = instant.xA / Math.max(params.amplitude, 1e-4);
                    const dotX = 150 + xNorm * 106;
                    const dotY = 76 + xNorm * 52;
                    return (
                      <circle
                        cx={dotX}
                        cy={dotY}
                        r="5"
                        fill="#38bdf8"
                        stroke="#ecfdf5"
                        strokeWidth="1.5"
                      />
                    );
                  })()}
                  <text x="276" y="70" textAnchor="end" fill="#a7f3d0" fontSize="9.5">
                    +x (+A)
                  </text>
                  <text x="24" y="70" textAnchor="start" fill="#a7f3d0" fontSize="9.5">
                    −x (−A)
                  </text>
                  <text x="156" y="22" fill="#fda4af" fontSize="9.5">
                    +a (+Aω²)
                  </text>
                  <text x="156" y="136" fill="#fda4af" fontSize="9.5">
                    −a (−Aω²)
                  </text>
                </svg>
                <div className="rounded-lg border border-emerald-500/15 bg-[var(--surface-canvas)] px-2.5 py-2 font-mono text-[10.5px] text-emerald-100 tabular-nums space-y-0.5">
                  <div>a(t) = {instant.aA.toFixed(2)} m/s²</div>
                  <div>−ω²x(t) = {instant.negOmegaSqXA.toFixed(2)} m/s²</div>
                </div>
              </div>
            )}

            {graphSubView === 'resonance' && (
              <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-100">
                    Resonance Curve: Gain vs. f_d / f₀
                  </span>
                  <span className="font-mono text-[10.5px] text-amber-300 tabular-nums">
                    {metrics.resonanceGain.toFixed(2)}× gain
                  </span>
                </div>
                <svg
                  viewBox={`0 0 ${resSvg.svgW} ${resSvg.svgH}`}
                  className="w-full rounded-lg border border-emerald-500/15 bg-[var(--surface-canvas)]"
                  role="img"
                  aria-label="Resonance amplitude versus driving frequency graph"
                >
                  {/* Natural frequency f_d / f_0 = 1 dashed line */}
                  <line
                    x1={resSvg.natX}
                    y1={resSvg.padT}
                    x2={resSvg.natX}
                    y2={resSvg.padT + resSvg.plotH}
                    stroke="#f59e0b"
                    strokeDasharray="3 3"
                    strokeOpacity="0.65"
                  />
                  {/* Axes */}
                  <line
                    x1={resSvg.padL}
                    y1={resSvg.padT}
                    x2={resSvg.padL}
                    y2={resSvg.padT + resSvg.plotH}
                    stroke="#34d399"
                    strokeOpacity="0.55"
                  />
                  <line
                    x1={resSvg.padL}
                    y1={resSvg.padT + resSvg.plotH}
                    x2={resSvg.svgW - resSvg.padR}
                    y2={resSvg.padT + resSvg.plotH}
                    stroke="#34d399"
                    strokeOpacity="0.55"
                  />
                  {/* Resonance response curve */}
                  <polyline
                    points={resSvg.poly}
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="2.3"
                  />
                  {/* Current driving point */}
                  <circle
                    cx={resSvg.curX}
                    cy={resSvg.curY}
                    r="4.8"
                    fill="#f59e0b"
                    stroke="#ecfdf5"
                    strokeWidth="1.5"
                  />
                  <text
                    x={resSvg.natX}
                    y={resSvg.padT + 10}
                    textAnchor="middle"
                    fill="#fcd34d"
                    fontSize="9"
                  >
                    f_d = f₀
                  </text>
                  <text
                    x={resSvg.padL + resSvg.plotW / 2}
                    y={resSvg.svgH - 6}
                    textAnchor="middle"
                    fill="#a7f3d0"
                    fontSize="9.5"
                  >
                    Driving Ratio f_d / f₀
                  </text>
                  <text
                    x="11"
                    y={resSvg.padT + resSvg.plotH / 2}
                    textAnchor="middle"
                    fill="#a7f3d0"
                    fontSize="9.5"
                    transform={`rotate(-90 11 ${resSvg.padT + resSvg.plotH / 2})`}
                  >
                    Amplitude Gain
                  </text>
                </svg>
                <p className="text-[10.5px] leading-snug text-emerald-200/80">
                  EK 7.3.A.4: Driving at natural frequency f₀ ({metrics.naturalFreqHz.toFixed(2)} Hz) feeds energy in phase each cycle, driving amplitude up to {metrics.steadyStateAmp.toFixed(2)} m.
                </p>
              </div>
            )}
          </div>
        )}

        {/* ================= SKILL 2.A: SYMBOLIC DERIVATIONS ================= */}
        {activeTab === '2.A' && (
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-semibold text-emerald-300">
                Skill 2.A — Calculus & Symbolic Pathways
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-emerald-100/70">
                Derive v(t), a(t), v_max = Aω, a_max = Aω², and d²x/dt² = −ω²x step by step.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {SHM73_DERIVATIONS.map((deriv) => (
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
              <div>
                <div className="text-xs font-semibold text-emerald-100">
                  {activeDerivation.goalTitle}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-emerald-300">
                  {activeDerivation.targetEquation}
                </div>
              </div>

              <div className="space-y-2">
                {activeDerivation.steps.map((step) => {
                  if (step.stepNumber > revealedSteps) return null;
                  return (
                    <div
                      key={step.stepNumber}
                      className="rounded-lg border border-emerald-500/20 bg-[var(--surface-canvas)] p-2.5"
                    >
                      <div className="text-[10px] font-semibold text-emerald-400">
                        Step {step.stepNumber} • {step.label}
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
                    <span>
                      Next Step ({revealedSteps + 1}/
                      {activeDerivation.steps.length})
                    </span>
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
                    onClick={() =>
                      setRevealedSteps(activeDerivation.steps.length)
                    }
                    className="rounded-lg border border-emerald-500/20 px-2.5 py-1.5 text-[11px] text-emerald-300/80 hover:text-emerald-100 cursor-pointer"
                  >
                    All
                  </button>
                )}
              </div>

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

        {/* ================= SKILL 2.C: COMPARE QUANTITIES ================= */}
        {activeTab === '2.C' && (
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-semibold text-emerald-300">
                Skill 2.C — Compare Locations & Scenarios
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-emerald-100/70">
                Contrast |v| and |a| at two positions inside one cycle, or compare two oscillators A and B side by side.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-emerald-500/15 bg-[var(--surface-canvas)] p-1">
              <button
                type="button"
                onClick={() => setCompareView('locations')}
                className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  compareView === 'locations'
                    ? 'bg-emerald-500/25 text-emerald-100'
                    : 'text-emerald-200/65 hover:text-emerald-100'
                }`}
              >
                Two Positions (x₁ vs x₂)
              </button>
              <button
                type="button"
                onClick={() => setCompareView('scenarios')}
                className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  compareView === 'scenarios'
                    ? 'bg-emerald-500/25 text-emerald-100'
                    : 'text-emerald-200/65 hover:text-emerald-100'
                }`}
              >
                Two Oscillators (A vs B)
              </button>
            </div>

            {compareView === 'locations' ? (
              <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3 space-y-3">
                <LocationPicker
                  label="Location 1 (x₁ / A)"
                  value={locAFrac}
                  onChange={setLocAFrac}
                />
                <LocationPicker
                  label="Location 2 (x₂ / A)"
                  value={locBFrac}
                  onChange={setLocBFrac}
                />

                <div className="grid grid-cols-2 gap-2 font-mono text-[11px] tabular-nums">
                  <div className="rounded-lg border border-emerald-500/25 bg-[var(--surface-canvas)] p-2 space-y-1">
                    <div className="text-[10px] font-bold text-emerald-300">
                      At x₁ = {(locAFrac * params.amplitude).toFixed(2)} m
                    </div>
                    <div>|v₁| = {locAData.speed.toFixed(2)} m/s</div>
                    <div className="text-[10px] text-sky-300">
                      ({(locAData.speedFracOfMax * 100).toFixed(0)}% of v_max)
                    </div>
                    <div>a₁ = {locAData.acc.toFixed(2)} m/s²</div>
                    <div className="text-[10px] text-rose-300">
                      ({(locAData.accAbsFracOfMax * 100).toFixed(0)}% of a_max)
                    </div>
                  </div>
                  <div className="rounded-lg border border-amber-500/25 bg-[var(--surface-canvas)] p-2 space-y-1">
                    <div className="text-[10px] font-bold text-amber-300">
                      At x₂ = {(locBFrac * params.amplitude).toFixed(2)} m
                    </div>
                    <div>|v₂| = {locBData.speed.toFixed(2)} m/s</div>
                    <div className="text-[10px] text-sky-300">
                      ({(locBData.speedFracOfMax * 100).toFixed(0)}% of v_max)
                    </div>
                    <div>a₂ = {locBData.acc.toFixed(2)} m/s²</div>
                    <div className="text-[10px] text-rose-300">
                      ({(locBData.accAbsFracOfMax * 100).toFixed(0)}% of a_max)
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-emerald-500/15 bg-[var(--surface-canvas)] p-2 text-[10.5px] leading-snug text-emerald-200/80">
                  <strong className="text-emerald-100">Exact Comparison:</strong>{' '}
                  At x = ±0.5 A, speed is STILL √3/2 ≈ 86.6% of v_max while |a| is 50% of a_max!
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-3 space-y-2.5">
                <div className="grid grid-cols-3 gap-1.5 font-mono text-[10.5px] tabular-nums">
                  <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-emerald-500/15">
                    <div className="text-[9.5px] text-emerald-300/75">T_B / T_A</div>
                    <div className="mt-0.5 text-sm font-bold text-emerald-100">
                      {metrics.periodRatioBtoA.toFixed(2)}×
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-sky-500/20">
                    <div className="text-[9.5px] text-sky-300/75">v_max B/A</div>
                    <div className="mt-0.5 text-sm font-bold text-sky-100">
                      {metrics.vMaxRatioBtoA.toFixed(2)}×
                    </div>
                  </div>
                  <div className="rounded-lg bg-[var(--surface-canvas)] p-2 border border-rose-500/20">
                    <div className="text-[9.5px] text-rose-300/75">a_max B/A</div>
                    <div className="mt-0.5 text-sm font-bold text-rose-100">
                      {metrics.aMaxRatioBtoA.toFixed(2)}×
                    </div>
                  </div>
                </div>

                <div className="space-y-1 text-[11px] font-mono tabular-nums text-emerald-100/90">
                  <div className="flex justify-between rounded bg-[var(--surface-canvas)] px-2.5 py-1.5">
                    <span className="text-emerald-300">Osc A:</span>
                    <span>
                      A={params.amplitude.toFixed(2)}m · ω={metrics.omegaA.toFixed(1)} · v_max={metrics.vMaxA.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between rounded bg-[var(--surface-canvas)] px-2.5 py-1.5">
                    <span className="text-amber-300">Osc B:</span>
                    <span>
                      A={metrics.amplitudeB.toFixed(2)}m · ω={metrics.omegaB.toFixed(1)} · v_max={metrics.vMaxB.toFixed(2)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onApplyPreset({ mode: 'amplitude_compare' }, 0)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500/20 px-3 py-2 text-xs font-semibold text-emerald-100 ring-1 ring-emerald-400/45 hover:bg-emerald-500/30 cursor-pointer"
                >
                  <PlayCircle className="h-4 w-4 text-emerald-300" />
                  <span>Open A vs. B Dual Comparator in 3D</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* ================= SKILL 3.B: CLAIM & EVIDENCE ================= */}
        {activeTab === '3.B' && (
          <div className="space-y-3">
            <div>
              <div className="text-[11px] font-semibold text-emerald-300">
                Skill 3.B — Apply SHM Models to Make a Claim
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-emerald-100/70">
                Evaluate AP-style conceptual claims for Topic 7.3 and verify each directly in 3D.
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              {SHM73_QUESTIONS.map((q, idx) => (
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
                      cls = 'border-emerald-400 bg-emerald-500/20 text-emerald-50';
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
                        <span>Claim Verified!</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3.5 w-3.5 text-amber-400" />
                        <span>Check the SHM Law</span>
                      </>
                    )}
                  </div>
                  <p>{activeQuestion.explanation}</p>
                </div>
              )}

              <button
                type="button"
                onClick={() => onApplyPreset(activeQuestion.presetPatch, 0)}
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

function StackedTraceRow({
  title,
  valueText,
  color,
  path,
  cursorX,
  dotY,
  w,
  h,
  midY,
}: {
  title: string;
  valueText: string;
  color: string;
  path: string;
  cursorX: number;
  dotY: number;
  w: number;
  h: number;
  midY: number;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[10.5px]">
        <span className="flex items-center gap-1 font-medium text-emerald-100/90">
          <Activity className="h-3 w-3" style={{ color }} />
          <span>{title}</span>
        </span>
        <span className="font-mono font-semibold tabular-nums" style={{ color }}>
          {valueText}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full rounded-md border border-emerald-500/15 bg-[var(--surface-canvas)]"
      >
        <line x1="0" y1={midY} x2={w} y2={midY} stroke="#133830" strokeWidth="1" />
        <line
          x1={cursorX}
          y1="2"
          x2={cursorX}
          y2={h - 2}
          stroke="#e2e8f0"
          strokeOpacity="0.3"
          strokeDasharray="2 2"
        />
        <path d={path} fill="none" stroke={color} strokeWidth="2" />
        <circle cx={cursorX} cy={dotY} r="3.6" fill={color} stroke="#ecfdf5" strokeWidth="1.2" />
      </svg>
    </div>
  );
}

function LocationPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  const presets = [
    { label: '−A', val: -1 },
    { label: '−A/2', val: -0.5 },
    { label: '0', val: 0 },
    { label: '+A/2', val: 0.5 },
    { label: '+A', val: 1 },
  ];
  return (
    <div className="space-y-1">
      <div className="text-[10.5px] font-medium text-emerald-200">{label}</div>
      <div className="grid grid-cols-5 gap-1">
        {presets.map((pr) => (
          <button
            key={pr.label}
            type="button"
            onClick={() => onChange(pr.val)}
            className={`rounded border py-1 font-mono text-[10.5px] font-semibold transition-colors cursor-pointer ${
              value === pr.val
                ? 'border-emerald-400 bg-emerald-500/25 text-emerald-50'
                : 'border-emerald-500/15 bg-[var(--surface-canvas)] text-emerald-200/70 hover:border-emerald-400/40'
            }`}
          >
            {pr.label}
          </button>
        ))}
      </div>
    </div>
  );
}
