'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  Calculator,
  CheckCircle2,
  FlaskConical,
  Scale,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  CALCULATION_QUIZZES_51,
  CLAIM_CARDS_51,
  SCALING_QUIZZES_51,
  SKETCH_CHALLENGES_51,
  TOTAL_WINDOW_51_S,
  buildCalculationSteps51,
  buildKinematicCurves51,
  buildScalingRows51,
  type RotKin51Evaluation,
  type RotKin51Params,
  type RotKin51TrialPoint,
} from '@/lib/physics/rotational-kinematics-5-1';

export type RotKin51AnalysisTab = '1C' | '2B' | '2D' | '3B';

export interface RotKin51AnalysisPanelProps {
  params: RotKin51Params;
  evaluation: RotKin51Evaluation;
  trials: RotKin51TrialPoint[];
  onApplyPreset: (preset: Partial<RotKin51Params>) => void;
  onClearTrials: () => void;
}

// ---------------------------------------------------------------------------
// Compact Synchronized Kinematic Graph (θ(t), ω(t), α(t)) for Skill 1.C
// ---------------------------------------------------------------------------

interface MiniGraphProps {
  title: string;
  unit: string;
  color: string;
  points: Array<{ t: number; y: number }>;
  yRange: [number, number];
  simTimeS: number;
  currentY: number;
  shadeArea?: boolean;
  reversalTimeS?: number | null;
  trialDots?: Array<{ t: number; y: number }>;
}

function MiniKinematicGraph({
  title,
  unit,
  color,
  points,
  yRange,
  simTimeS,
  currentY,
  shadeArea = false,
  reversalTimeS = null,
  trialDots = [],
}: MiniGraphProps) {
  const W = 296;
  const H = 74;
  const padL = 32;
  const padR = 10;
  const padT = 10;
  const padB = 14;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const [yMin, yMax] = yRange;
  const toX = (t: number) => padL + (t / TOTAL_WINDOW_51_S) * plotW;
  const toY = (y: number) =>
    padT + (1 - (y - yMin) / Math.max(1e-5, yMax - yMin)) * plotH;

  const zeroY = toY(0);
  const pathD = points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${toX(pt.t).toFixed(1)},${toY(pt.y).toFixed(1)}`)
    .join(' ');

  // Signed integral shading under ω(t) from 0 to simTimeS
  let areaD = '';
  if (shadeArea) {
    const upto = points.filter((pt) => pt.t <= simTimeS);
    if (upto.length >= 1) {
      const clampedZeroY = Math.max(padT, Math.min(padT + plotH, zeroY));
      const startX = toX(0).toFixed(1);
      const endX = toX(simTimeS).toFixed(1);
      const segs = upto
        .map((pt) => `L${toX(pt.t).toFixed(1)},${toY(pt.y).toFixed(1)}`)
        .join(' ');
      areaD = `M${startX},${clampedZeroY.toFixed(1)} ${segs} L${endX},${toY(currentY).toFixed(1)} L${endX},${clampedZeroY.toFixed(1)} Z`;
    }
  }

  const curX = toX(simTimeS);
  const curY = toY(currentY);

  return (
    <div className="rounded-lg border border-emerald-500/20 bg-[var(--surface-elevated)]/90 px-2 py-1.5">
      <div className="flex items-center justify-between mb-0.5">
        <span className="text-[10px] font-semibold tracking-wide text-slate-200">{title}</span>
        <span className="text-[10px] font-mono tabular-nums" style={{ color }}>
          {currentY >= 0 ? '+' : ''}
          {currentY.toFixed(2)} {unit}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[74px] block">
        {/* Zero line */}
        {zeroY >= padT && zeroY <= padT + plotH && (
          <line
            x1={padL}
            y1={zeroY}
            x2={W - padR}
            y2={zeroY}
            stroke="rgba(148,163,184,0.35)"
            strokeDasharray="3 3"
            strokeWidth={1}
          />
        )}
        {/* Plot frame */}
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="rgba(148,163,184,0.3)" />
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="rgba(148,163,184,0.3)" />

        {/* Y axis bounds */}
        <text x={padL - 4} y={padT + 4} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">
          {yMax.toFixed(0)}
        </text>
        <text x={padL - 4} y={H - padB} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">
          {yMin.toFixed(0)}
        </text>

        {/* Signed integral area under ω(t) */}
        {areaD && <path d={areaD} fill={color} fillOpacity={0.22} />}

        {/* Curve */}
        <path d={pathD} fill="none" stroke={color} strokeWidth={2} />

        {/* Reversal time vertical marker */}
        {reversalTimeS !== null && (
          <line
            x1={toX(reversalTimeS)}
            y1={padT}
            x2={toX(reversalTimeS)}
            y2={H - padB}
            stroke="#f59e0b"
            strokeDasharray="2 2"
            strokeWidth={1.2}
          />
        )}

        {/* Plotted trial markers */}
        {trialDots.map((td, idx) => (
          <circle
            key={idx}
            cx={toX(td.t)}
            cy={toY(td.y)}
            r={3}
            fill="#f8fafc"
            stroke={color}
            strokeWidth={1.3}
          />
        ))}

        {/* Live time cursor */}
        <line
          x1={curX}
          y1={padT}
          x2={curX}
          y2={H - padB}
          stroke="rgba(226,232,240,0.45)"
          strokeWidth={1}
        />
        <circle cx={curX} cy={curY} r={3.6} fill={color} stroke="#04100d" strokeWidth={1.4} />
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Qualitative Sketch Thumbnail for Skill 1.C
// ---------------------------------------------------------------------------

function SketchShapeIcon({ shape }: { shape: 'parabola_up' | 'parabola_turn' | 'line_down' | 'sine_wave' }) {
  const pathMap = {
    parabola_up: 'M4,22 Q16,21 30,4',
    parabola_turn: 'M4,20 Q16,2 30,22',
    line_down: 'M4,6 L30,22',
    sine_wave: 'M4,14 C10,2 18,26 30,10',
  };
  return (
    <svg viewBox="0 0 34 26" className="w-8 h-6 shrink-0 rounded bg-[var(--surface-elevated)] border border-emerald-500/20">
      <line x1="3" y1="22" x2="31" y2="22" stroke="rgba(148,163,184,0.35)" strokeWidth="1" />
      <path d={pathMap[shape]} fill="none" stroke="#34d399" strokeWidth="2" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Main Analysis Panel
// ---------------------------------------------------------------------------

export function RotKin51AnalysisPanel({
  params,
  evaluation,
  trials,
  onApplyPreset,
  onClearTrials,
}: RotKin51AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<RotKin51AnalysisTab>('1C');
  const [sketchAnswers, setSketchAnswers] = useState<Record<string, string>>({});
  const [calcAnswers, setCalcAnswers] = useState<Record<string, number>>({});
  const [scaleAnswers, setScaleAnswers] = useState<Record<string, number>>({});
  const [claimAnswers, setClaimAnswers] = useState<Record<string, boolean>>({});

  const curves = useMemo(() => buildKinematicCurves51(params), [params]);
  const calcSteps = useMemo(() => buildCalculationSteps51(params, evaluation), [params, evaluation]);
  const scalingRows = useMemo(() => buildScalingRows51(params, evaluation), [params, evaluation]);

  const tabs: Array<{ id: RotKin51AnalysisTab; label: string; sub: string; icon: React.ReactNode }> = [
    { id: '1C', label: '1.C', sub: 'Graphs', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: '2B', label: '2.B', sub: 'Calculate', icon: <Calculator className="w-3.5 h-3.5" /> },
    { id: '2D', label: '2.D', sub: 'Scaling', icon: <Scale className="w-3.5 h-3.5" /> },
    { id: '3B', label: '3.B', sub: 'Claims', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
  ];

  const k = evaluation.kin;

  return (
    <aside
      data-testid="rotkin51-analysis-panel"
      className="fixed right-3 top-[68px] z-20 w-[348px] max-h-[calc(100vh-146px)] flex flex-col rounded-2xl border border-emerald-500/25 bg-[var(--surface-elevated)]/92 shadow-2xl overflow-hidden text-slate-100"
    >
      {/* Header & 4 CED Suggested Skill Tabs */}
      <div className="px-3 pt-2.5 pb-2 border-b border-emerald-500/20 bg-[var(--surface-elevated)]/90">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
            CED 5.1 Analysis &amp; Skills
          </span>
          <span className="text-[10px] font-mono text-slate-400">
            {params.signConvention === 'ccw_pos' ? 'CCW = +' : 'CW = +'}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                data-testid={`rotkin51-tab-${t.id}`}
                onClick={() => setActiveTab(t.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-lg border text-[10px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                    : 'bg-[var(--surface-elevated)] border-emerald-500/15 text-slate-400 hover:text-slate-200 hover:border-emerald-500/35'
                }`}
              >
                <span className="flex items-center gap-1">
                  {t.icon}
                  {t.label}
                </span>
                <span className="text-[9px] font-normal opacity-85">{t.sub}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Tab Body */}
      <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5">
        {/* =============================================================== */}
        {/* TAB 1.C — Synchronized θ(t), ω(t), α(t) Graphs & Sketch Matcher */}
        {/* =============================================================== */}
        {activeTab === '1C' && (
          <>
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-emerald-200">
                Synchronized θ(t), ω(t), α(t) Suite (EK 5.1.A.4.ii)
              </p>
              {trials.length > 0 && (
                <button
                  type="button"
                  onClick={onClearTrials}
                  className="text-[10px] text-slate-400 hover:text-emerald-300 underline cursor-pointer"
                >
                  Clear {trials.length} pts
                </button>
              )}
            </div>

            <MiniKinematicGraph
              title="Angular Position θ(t)"
              unit="rad"
              color="#34d399"
              points={curves.thetaPts}
              yRange={curves.thetaRange}
              simTimeS={k.timeS}
              currentY={k.thetaSignedRad}
              reversalTimeS={k.reversalTimeS}
              trialDots={trials.map((tr) => ({ t: tr.timeS, y: tr.thetaRad }))}
            />

            <MiniKinematicGraph
              title="Angular Velocity ω(t) = dθ/dt (shaded = Δθ)"
              unit="rad/s"
              color="#38bdf8"
              points={curves.omegaPts}
              yRange={curves.omegaRange}
              simTimeS={k.timeS}
              currentY={k.omegaSignedRadS}
              shadeArea
              reversalTimeS={k.reversalTimeS}
              trialDots={trials.map((tr) => ({ t: tr.timeS, y: tr.omegaRadS }))}
            />

            <MiniKinematicGraph
              title="Angular Acceleration α(t) = dω/dt"
              unit="rad/s²"
              color="#fbbf24"
              points={curves.alphaPts}
              yRange={curves.alphaRange}
              simTimeS={k.timeS}
              currentY={k.alphaSignedRadS2}
              reversalTimeS={k.reversalTimeS}
              trialDots={trials.map((tr) => ({ t: tr.timeS, y: tr.alphaRadS2 }))}
            />

            <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono tabular-nums">
              <div className="rounded-lg border border-sky-500/20 bg-sky-950/30 px-2 py-1">
                <div className="text-slate-400 text-[9px]">∫ω dt (Area)</div>
                <div className="text-sky-300 font-semibold">
                  Δθ = {curves.areaDeltaThetaRad >= 0 ? '+' : ''}
                  {curves.areaDeltaThetaRad.toFixed(2)} rad
                </div>
              </div>
              <div className="rounded-lg border border-amber-500/20 bg-amber-950/30 px-2 py-1">
                <div className="text-slate-400 text-[9px]">∫α dt (Area)</div>
                <div className="text-amber-300 font-semibold">
                  Δω = {curves.areaDeltaOmegaRadS >= 0 ? '+' : ''}
                  {curves.areaDeltaOmegaRadS.toFixed(2)} rad/s
                </div>
              </div>
            </div>

            {/* Skill 1.C Qualitative Sketch Matcher */}
            <div className="pt-1 border-t border-emerald-500/20 space-y-2">
              <div className="text-[11px] font-semibold text-emerald-300">
                Skill 1.C Qualitative Graph Check
              </div>
              {SKETCH_CHALLENGES_51.map((ch) => {
                const chosen = sketchAnswers[ch.id];
                const isCorrect = chosen === ch.correctShape;
                return (
                  <div
                    key={ch.id}
                    className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2 space-y-1.5"
                  >
                    <p className="text-[11px] leading-snug text-slate-200">{ch.prompt}</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {ch.options.map((opt) => {
                        const selected = chosen === opt.id;
                        const style = selected
                          ? opt.id === ch.correctShape
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                            : 'border-rose-400 bg-rose-500/20 text-rose-200'
                          : 'border-emerald-500/15 bg-[var(--surface-elevated)] text-slate-300 hover:border-emerald-400/40';
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSketchAnswers((prev) => ({ ...prev, [ch.id]: opt.id }))}
                            className={`flex items-center gap-1.5 p-1.5 rounded-lg border text-left text-[10px] leading-tight transition-colors cursor-pointer ${style}`}
                          >
                            <SketchShapeIcon shape={opt.id} />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                    {chosen && (
                      <p
                        className={`text-[10px] leading-snug ${
                          isCorrect ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {isCorrect ? 'Correct: ' : 'Check slope: '}
                        {ch.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* =============================================================== */}
        {/* TAB 2.B — Live SI Calculation Pathway & AP Practice Problems     */}
        {/* =============================================================== */}
        {activeTab === '2B' && (
          <>
            <div className="text-[11px] font-semibold text-emerald-200">
              Live Computational Pathway (Skill 2.B)
            </div>
            <div className="space-y-1.5">
              {calcSteps.map((st, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2 space-y-0.5"
                >
                  <div className="text-[10px] font-semibold text-emerald-300">{st.step}</div>
                  <div className="text-[11px] font-mono text-sky-200">{st.equation}</div>
                  <div className="text-[10px] font-mono text-slate-400">{st.substitution}</div>
                  <div className="text-[11px] font-mono font-semibold text-emerald-200 pt-0.5">
                    ⇒ {st.result}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-1 border-t border-emerald-500/20 space-y-2">
              <div className="text-[11px] font-semibold text-emerald-300">
                AP Physics C Quantitative Checks (2.B)
              </div>
              {CALCULATION_QUIZZES_51.map((q) => {
                const chosen = calcAnswers[q.id];
                const answered = chosen !== undefined;
                const correct = chosen === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-1.5"
                  >
                    <p className="text-[11px] text-slate-200 leading-snug">{q.prompt}</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {q.options.map((opt, idx) => {
                        const isPicked = chosen === idx;
                        const cls = isPicked
                          ? idx === q.correctIndex
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                            : 'border-rose-400 bg-rose-500/20 text-rose-200'
                          : 'border-emerald-500/15 bg-[var(--surface-elevated)] text-slate-300 hover:border-emerald-400/40';
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setCalcAnswers((p) => ({ ...p, [q.id]: idx }))}
                            className={`px-2 py-1.5 rounded-lg border text-[11px] font-mono text-left transition-colors cursor-pointer ${cls}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {answered && (
                      <p className={`text-[10px] leading-snug ${correct ? 'text-emerald-300' : 'text-amber-300'}`}>
                        {correct ? 'Correct — ' : 'Review — '}
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* =============================================================== */}
        {/* TAB 2.D — Functional Dependence & Factor-of-Change Scaling      */}
        {/* =============================================================== */}
        {activeTab === '2D' && (
          <>
            <div className="text-[11px] font-semibold text-emerald-200">
              Functional Dependence Matrix (Skill 2.D)
            </div>
            <div className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] overflow-hidden">
              <table className="w-full text-[10px] text-left">
                <thead className="bg-emerald-950/60 text-emerald-300 border-b border-emerald-500/20">
                  <tr>
                    <th className="px-2 py-1.5">Change</th>
                    <th className="px-2 py-1.5">Relation</th>
                    <th className="px-2 py-1.5 text-right">Factor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-emerald-500/10 font-mono tabular-nums">
                  {scalingRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-emerald-500/5">
                      <td className="px-2 py-1.5 font-sans">
                        <div className="text-slate-200 font-medium">{row.variable}</div>
                        <div className="text-[9px] text-sky-300">{row.change}</div>
                      </td>
                      <td className="px-2 py-1.5">
                        <div className="text-slate-300 text-[9px] font-sans">{row.quantity}</div>
                        <div className="text-[9px] text-slate-400">
                          {row.currentValue} → {row.scaledValue}
                        </div>
                      </td>
                      <td className="px-2 py-1.5 text-right font-semibold text-emerald-300">
                        {row.predictedFactor}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pt-1 border-t border-emerald-500/20 space-y-2">
              <div className="text-[11px] font-semibold text-emerald-300">
                Factor-of-Change Predictions (2.D)
              </div>
              {SCALING_QUIZZES_51.map((q) => {
                const chosen = scaleAnswers[q.id];
                const answered = chosen !== undefined;
                const correct = chosen === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-1.5"
                  >
                    <p className="text-[11px] text-slate-200 leading-snug">{q.prompt}</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {q.options.map((opt, idx) => {
                        const isPicked = chosen === idx;
                        const cls = isPicked
                          ? idx === q.correctIndex
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                            : 'border-rose-400 bg-rose-500/20 text-rose-200'
                          : 'border-emerald-500/15 bg-[var(--surface-elevated)] text-slate-300 hover:border-emerald-400/40';
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setScaleAnswers((p) => ({ ...p, [q.id]: idx }))}
                            className={`px-2 py-1.5 rounded-lg border text-[10px] leading-tight text-left transition-colors cursor-pointer ${cls}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {answered && (
                      <p className={`text-[10px] leading-snug ${correct ? 'text-emerald-300' : 'text-amber-300'}`}>
                        {correct ? 'Correct — ' : 'Check scaling — '}
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* =============================================================== */}
        {/* TAB 3.B — Claim-Evidence-Model Cards & Interactive Lab Testing  */}
        {/* =============================================================== */}
        {activeTab === '3B' && (
          <div className="space-y-2.5">
            <div className="text-[11px] font-semibold text-emerald-200">
              Evaluate Scientific Claims (Skill 3.B)
            </div>
            {CLAIM_CARDS_51.map((card) => {
              const userChoice = claimAnswers[card.id];
              const answered = userChoice !== undefined;
              const isRight = answered && userChoice === card.isTrue;
              return (
                <div
                  key={card.id}
                  className="rounded-xl border border-emerald-500/20 bg-[var(--surface-elevated)] p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[9px] font-mono text-emerald-300">
                      EK {card.ekCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(card.preset)}
                      className="flex items-center gap-1 text-[10px] font-semibold text-sky-300 hover:text-sky-200 cursor-pointer"
                    >
                      <FlaskConical className="w-3 h-3" />
                      Test in 3D Lab
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-200 leading-snug">{card.statement}</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setClaimAnswers((p) => ({ ...p, [card.id]: true }))}
                      className={`flex items-center justify-center gap-1 py-1.5 rounded-lg border text-[10px] font-semibold transition-colors cursor-pointer ${
                        userChoice === true
                          ? card.isTrue
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                            : 'border-rose-400 bg-rose-500/20 text-rose-200'
                          : 'border-emerald-500/15 bg-[var(--surface-elevated)] text-slate-300 hover:border-emerald-400/40'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      Support (True)
                    </button>
                    <button
                      type="button"
                      onClick={() => setClaimAnswers((p) => ({ ...p, [card.id]: false }))}
                      className={`flex items-center justify-center gap-1 py-1.5 rounded-lg border text-[10px] font-semibold transition-colors cursor-pointer ${
                        userChoice === false
                          ? !card.isTrue
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                            : 'border-rose-400 bg-rose-500/20 text-rose-200'
                          : 'border-emerald-500/15 bg-[var(--surface-elevated)] text-slate-300 hover:border-emerald-400/40'
                      }`}
                    >
                      <XCircle className="w-3 h-3" />
                      Refute (False)
                    </button>
                  </div>
                  {answered && (
                    <p
                      className={`text-[10px] leading-snug pt-0.5 ${
                        isRight ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {card.justification}
                    </p>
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
