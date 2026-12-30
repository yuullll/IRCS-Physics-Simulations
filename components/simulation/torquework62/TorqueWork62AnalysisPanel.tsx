'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FlaskConical,
  LineChart,
  Play,
  Scale,
  Sigma,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  buildSkill1ARepresentation,
  buildSkill2ADerivation,
  buildSkill2CScenarios,
  buildSkill3BApplication,
  buildSkill3BClaims,
  type CurvePoint,
  type TorqueWork62Params,
  type TorqueWork62Result,
  type TorqueWork62SkillTab,
} from '@/lib/physics/torque-work-6-2';

export interface TorqueWork62AnalysisPanelProps {
  params: TorqueWork62Params;
  result: TorqueWork62Result;
  onApplyPreset: (preset: Partial<TorqueWork62Params>) => void;
}

const SKILL_TABS: Array<{
  id: TorqueWork62SkillTab;
  code: string;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: '1A', code: '1.A', label: 'Diagrams', icon: <LineChart className="w-3.5 h-3.5" /> },
  { id: '2A', code: '2.A', label: 'Derive', icon: <Sigma className="w-3.5 h-3.5" /> },
  { id: '2C', code: '2.C', label: 'Compare', icon: <Scale className="w-3.5 h-3.5" /> },
  { id: '3B', code: '3.B', label: 'Apply Law', icon: <FlaskConical className="w-3.5 h-3.5" /> },
];

export function TorqueWork62AnalysisPanel({
  params,
  result,
  onApplyPreset,
}: TorqueWork62AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<TorqueWork62SkillTab>('1A');
  const [deriveCheckAnswer, setDeriveCheckAnswer] = useState<Record<string, string>>({});
  const [compareAnswers, setCompareAnswers] = useState<Record<string, string>>({});
  const [claimAnswers, setClaimAnswers] = useState<Record<string, 'supported' | 'refuted'>>({});

  const repSpec = useMemo(() => buildSkill1ARepresentation(params, result), [params, result]);
  const derivation = useMemo(() => buildSkill2ADerivation(params, result), [params, result]);
  const compareScenarios = useMemo(() => buildSkill2CScenarios(), []);
  const lawApp = useMemo(() => buildSkill3BApplication(params, result), [params, result]);
  const claimCards = useMemo(() => buildSkill3BClaims(), []);

  // SVG plot geometry
  const svgW = 316;
  const svgH = 166;
  const padL = 38;
  const padR = 14;
  const padT = 14;
  const padB = 28;
  const innerW = svgW - padL - padR;
  const innerH = svgH - padT - padB;

  const mapX = (x: number) => {
    const span = Math.max(1e-6, repSpec.xMax - repSpec.xMin);
    return padL + ((x - repSpec.xMin) / span) * innerW;
  };
  const mapY = (y: number) => {
    const span = Math.max(1e-6, repSpec.yMax - repSpec.yMin);
    return padT + innerH - ((y - repSpec.yMin) / span) * innerH;
  };

  const zeroY = mapY(0);
  const zeroX = repSpec.xMin <= 0 && repSpec.xMax >= 0 ? mapX(0) : null;

  const toPolyline = (pts: CurvePoint[]) =>
    pts.map((pt) => `${mapX(pt.theta).toFixed(1)},${mapY(pt.tau).toFixed(1)}`).join(' ');

  // Build shaded signed polygons within [min(start, end), max(start, end)]
  const shadedSegments = useMemo(() => {
    const lo = Math.min(repSpec.shadeStartTheta, repSpec.shadeEndTheta);
    const hi = Math.max(repSpec.shadeStartTheta, repSpec.shadeEndTheta);
    const reverseSign = repSpec.shadeEndTheta < repSpec.shadeStartTheta ? -1 : 1;
    if (Math.abs(hi - lo) < 0.02) return [];

    const segs: Array<{ points: string; isPositiveWork: boolean }> = [];
    const pts = repSpec.primaryCurve;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const x1 = Math.max(lo, Math.min(a.theta, b.theta));
      const x2 = Math.min(hi, Math.max(a.theta, b.theta));
      if (x2 - x1 < 1e-4) continue;
      // Interpolate tau at x1 and x2
      const denom = b.theta - a.theta;
      if (Math.abs(denom) < 1e-6) continue;
      const t1 = (x1 - a.theta) / denom;
      const t2 = (x2 - a.theta) / denom;
      const y1 = a.tau + t1 * (b.tau - a.tau);
      const y2 = a.tau + t2 * (b.tau - a.tau);
      const avgTau = 0.5 * (y1 + y2);
      const isPositiveWork = avgTau * reverseSign >= 0;

      const poly = [
        `${mapX(x1).toFixed(1)},${zeroY.toFixed(1)}`,
        `${mapX(x1).toFixed(1)},${mapY(y1).toFixed(1)}`,
        `${mapX(x2).toFixed(1)},${mapY(y2).toFixed(1)}`,
        `${mapX(x2).toFixed(1)},${zeroY.toFixed(1)}`,
      ].join(' ');
      segs.push({ points: poly, isPositiveWork });
    }
    return segs;
  }, [repSpec, zeroY]);

  const maxEnergyBar = Math.max(
    25,
    repSpec.energyBars.kInitJ,
    Math.abs(repSpec.energyBars.workJ),
    repSpec.energyBars.kFinalJ,
  );

  const toneText = (tone: 'emerald' | 'sky' | 'amber' | 'rose') => {
    if (tone === 'sky') return 'text-sky-300';
    if (tone === 'amber') return 'text-amber-300';
    if (tone === 'rose') return 'text-rose-300';
    return 'text-emerald-300';
  };

  return (
    <aside
      data-testid="torquework62-analysis-panel"
      className="fixed right-4 top-[68px] bottom-14 w-[356px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
    >
      {/* Header + 4 Exact AP CED Topic 6.2 Suggested Skill Tabs */}
      <div className="px-3 pt-3 pb-2 border-b border-emerald-500/20 bg-[var(--surface-canvas)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-emerald-300/85">
            AP CED 6.2 Suggested Skills
          </span>
          <span className="text-[10px] font-mono text-emerald-400/75">1.A · 2.A · 2.C · 3.B</span>
        </div>

        <div className="grid grid-cols-4 gap-1">
          {SKILL_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                data-testid={`torquework62-skill-tab-${t.id}`}
                onClick={() => setActiveTab(t.id)}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg border text-[10px] font-mono transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-500/22 border-emerald-400 text-emerald-50 shadow-sm'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75 hover:border-emerald-400/45 hover:text-emerald-50'
                }`}
              >
                <div className="flex items-center gap-1 font-bold">
                  <span className="text-emerald-300">{t.icon}</span>
                  <span>{t.code}</span>
                </div>
                <span className="text-[9px] text-emerald-200/80 whitespace-nowrap">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Skill Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {/* ================= SKILL 1.A: DIAGRAMS, GRAPHS & TABLES ================= */}
        {activeTab === '1A' && (
          <div data-testid="torquework62-panel-1A" className="space-y-2.5">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                Skill 1.A • Signed Area Graph & Energy Table
              </div>
              <h3 className="text-xs font-bold text-white leading-snug mt-0.5">{repSpec.title}</h3>
              <p className="text-[11px] text-emerald-200/80 leading-relaxed mt-0.5">
                {repSpec.subtitle}
              </p>
            </div>

            {/* Live τ(θ) vs. θ Signed-Area SVG Graph */}
            <div className="p-2 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-auto block"
                role="img"
                aria-label={repSpec.title}
              >
                {/* Horizontal gridlines */}
                {[0.15, 0.35, 0.65, 0.85].map((f) => {
                  const yPos = padT + innerH * f;
                  return (
                    <line
                      key={f}
                      x1={padL}
                      y1={yPos}
                      x2={svgW - padR}
                      y2={yPos}
                      stroke="rgba(16,185,129,0.12)"
                      strokeDasharray="3 3"
                    />
                  );
                })}

                {/* Signed area fill polygons */}
                {shadedSegments.map((seg, i) => (
                  <polygon
                    key={i}
                    points={seg.points}
                    fill={seg.isPositiveWork ? 'rgba(16,185,129,0.28)' : 'rgba(244,63,94,0.28)'}
                  />
                ))}

                {/* Optional Riemann sum rectangles */}
                {repSpec.riemannBars &&
                  repSpec.riemannBars.map((bar, idx) => {
                    const xA = mapX(bar.thetaLeft);
                    const xB = mapX(bar.thetaRight);
                    const xLeft = Math.min(xA, xB);
                    const rectW = Math.max(1.5, Math.abs(xB - xA));
                    const yTop = Math.min(zeroY, mapY(bar.tauMid));
                    const rectH = Math.abs(mapY(bar.tauMid) - zeroY);
                    const isPos = bar.barWorkJ >= 0;
                    return (
                      <rect
                        key={idx}
                        x={xLeft}
                        y={yTop}
                        width={rectW}
                        height={rectH}
                        fill={isPos ? 'rgba(16,185,129,0.14)' : 'rgba(244,63,94,0.14)'}
                        stroke={isPos ? 'rgba(110,231,183,0.55)' : 'rgba(253,164,175,0.55)'}
                        strokeWidth="0.8"
                      />
                    );
                  })}

                {/* τ = 0 axis */}
                <line
                  x1={padL}
                  y1={zeroY}
                  x2={svgW - padR}
                  y2={zeroY}
                  stroke="#34d399"
                  strokeWidth="1.2"
                />

                {/* θ = 0 axis when inside domain */}
                {zeroX !== null && (
                  <line
                    x1={zeroX}
                    y1={padT}
                    x2={zeroX}
                    y2={padT + innerH}
                    stroke="rgba(52,211,153,0.5)"
                    strokeWidth="1.1"
                  />
                )}

                {/* Left frame axis */}
                <line
                  x1={padL}
                  y1={padT}
                  x2={padL}
                  y2={padT + innerH}
                  stroke="#34d399"
                  strokeWidth="1.3"
                />

                {/* Secondary curve */}
                {repSpec.secondaryCurve && repSpec.secondaryCurve.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="1.9"
                    strokeDasharray="5 3"
                    points={toPolyline(repSpec.secondaryCurve)}
                  />
                )}

                {/* Primary curve */}
                {repSpec.primaryCurve.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2.3"
                    points={toPolyline(repSpec.primaryCurve)}
                  />
                )}

                {/* Limit markers θ₁ and θ₂ */}
                <line
                  x1={mapX(repSpec.shadeStartTheta)}
                  y1={padT}
                  x2={mapX(repSpec.shadeStartTheta)}
                  y2={padT + innerH}
                  stroke="rgba(251,191,36,0.5)"
                  strokeDasharray="2 2"
                />
                <line
                  x1={mapX(repSpec.shadeEndTheta)}
                  y1={padT}
                  x2={mapX(repSpec.shadeEndTheta)}
                  y2={padT + innerH}
                  stroke="rgba(251,191,36,0.75)"
                  strokeDasharray="2 2"
                />

                {/* Axis labels & numeric bounds */}
                <text
                  x={padL + innerW / 2}
                  y={svgH - 5}
                  textAnchor="middle"
                  fill="#a7f3d0"
                  fontSize="9"
                  fontFamily="ui-monospace, monospace"
                >
                  {repSpec.xLabel}
                </text>
                <text
                  x={11}
                  y={padT + innerH / 2}
                  textAnchor="middle"
                  fill="#a7f3d0"
                  fontSize="9"
                  fontFamily="ui-monospace, monospace"
                  transform={`rotate(-90 11 ${padT + innerH / 2})`}
                >
                  {repSpec.yLabel}
                </text>
                <text x={padL - 4} y={padT + 6} textAnchor="end" fill="#6ee7b7" fontSize="8" fontFamily="monospace">
                  +{repSpec.yMax.toFixed(0)}
                </text>
                <text x={padL - 4} y={zeroY + 3} textAnchor="end" fill="#6ee7b7" fontSize="8" fontFamily="monospace">
                  0
                </text>
                <text x={padL - 4} y={padT + innerH + 2} textAnchor="end" fill="#fda4af" fontSize="8" fontFamily="monospace">
                  {repSpec.yMin.toFixed(0)}
                </text>
                <text x={padL} y={padT + innerH + 11} textAnchor="start" fill="#6ee7b7" fontSize="8" fontFamily="monospace">
                  {repSpec.xMin.toFixed(1)}
                </text>
                <text x={svgW - padR} y={padT + innerH + 11} textAnchor="end" fill="#6ee7b7" fontSize="8" fontFamily="monospace">
                  {repSpec.xMax.toFixed(1)}
                </text>
              </svg>

              {/* Signed Area Legend */}
              <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5 pt-1.5 border-t border-emerald-500/15 text-[10px] font-mono">
                <div className="flex items-center gap-2.5">
                  <span className="flex items-center gap-1 text-emerald-300">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/45 border border-emerald-400 inline-block" />
                    +Area ({repSpec.positiveAreaJ.toFixed(1)}J)
                  </span>
                  <span className="flex items-center gap-1 text-rose-300">
                    <span className="w-2.5 h-2.5 rounded-sm bg-rose-500/45 border border-rose-400 inline-block" />
                    −Area ({repSpec.negativeAreaJ.toFixed(1)}J)
                  </span>
                </div>
                {repSpec.secondaryLabel && (
                  <span className="text-amber-300 truncate max-w-[125px]">{repSpec.secondaryLabel}</span>
                )}
              </div>
            </div>

            {/* Data Table (Skill 1.A Tabular Representation) */}
            <div className="rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/20 overflow-hidden">
              <div className="px-2.5 py-1.5 bg-[var(--surface-canvas)] border-b border-emerald-500/15 text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                Quantitative Data Table
              </div>
              <div className="divide-y divide-emerald-500/12">
                {repSpec.tableRows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between px-2.5 py-1.5 text-[10.5px] font-mono"
                  >
                    <span className="text-emerald-100/85">{row.label}</span>
                    <span className={`font-semibold tabular-nums ${toneText(row.tone)}`}>
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Energy Transfer Bar Chart (K_i + W = K_f) */}
            <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                Rotational Work-Energy Bar Chart (K_i + W = K_f)
              </div>
              {[
                {
                  label: 'Initial K_i',
                  val: repSpec.energyBars.kInitJ,
                  barClass: 'bg-sky-400',
                  txtClass: 'text-sky-300',
                },
                {
                  label: 'Torque Work W',
                  val: repSpec.energyBars.workJ,
                  barClass: repSpec.energyBars.workJ >= 0 ? 'bg-emerald-400' : 'bg-rose-400',
                  txtClass: repSpec.energyBars.workJ >= 0 ? 'text-emerald-300' : 'text-rose-300',
                },
                {
                  label: 'Final K_f',
                  val: repSpec.energyBars.kFinalJ,
                  barClass: 'bg-amber-400',
                  txtClass: 'text-amber-300',
                },
              ].map((b) => (
                <div key={b.label} className="space-y-0.5">
                  <div className="flex justify-between text-[10px] font-mono">
                    <span className="text-emerald-100/85">{b.label}</span>
                    <span className={`font-semibold tabular-nums ${b.txtClass}`}>
                      {b.val >= 0 && b.label.includes('Work') ? '+' : ''}
                      {b.val.toFixed(1)} J
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded bg-emerald-950 overflow-hidden">
                    <div
                      className={`h-full ${b.barClass} transition-all`}
                      style={{ width: `${Math.min(100, (Math.abs(b.val) / maxEnergyBar) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= SKILL 2.A: SYMBOLIC INTEGRAL DERIVATION ================= */}
        {activeTab === '2A' && (
          <div data-testid="torquework62-panel-2A" className="space-y-2.5">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                  Skill 2.A • Symbolic Mathematical Pathway
                </span>
                <span className="text-[10px] font-mono text-emerald-300">
                  {derivation.objectiveTag}
                </span>
              </div>
              <h3 className="text-xs font-bold text-white mt-0.5">{derivation.title}</h3>
            </div>

            <div className="space-y-2">
              {derivation.steps.map((st) => (
                <div
                  key={st.stepNumber}
                  className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-[10px] font-mono font-bold text-emerald-200 shrink-0">
                      {st.stepNumber}
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-50">{st.title}</span>
                  </div>
                  <div className="px-2 py-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/20 font-mono text-[11px] text-emerald-300">
                    {st.symbolicMath}
                  </div>
                  <p className="text-[11px] text-emerald-100/85 leading-relaxed">
                    {st.explanation}
                  </p>
                  <div className="text-[10px] font-mono text-amber-300/95 tabular-nums">
                    {st.liveNumeric}
                  </div>
                </div>
              ))}
            </div>

            {/* Derived Expression Box */}
            <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 space-y-1">
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                Derived Symbolic Expression
              </div>
              <div className="text-xs font-mono font-bold text-white">
                {derivation.finalExpression}
              </div>
            </div>

            {/* Interactive Skill 2.A Symbolic Derivation Checkpoint */}
            <div className="p-2.5 rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/25 space-y-2">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-amber-300">
                <Sparkles className="w-3 h-3" />
                Skill 2.A Derivation Check
              </div>
              <p className="text-[11px] text-emerald-100/95 leading-snug">
                {derivation.checkpoint.prompt}
              </p>
              <div className="grid grid-cols-1 gap-1">
                {derivation.checkpoint.options.map((opt) => {
                  const chosen = deriveCheckAnswer[params.mode];
                  const selected = chosen === opt.id;
                  const isCorrect = opt.id === derivation.checkpoint.correctId;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setDeriveCheckAnswer((prev) => ({ ...prev, [params.mode]: opt.id }))
                      }
                      className={`px-2.5 py-1.5 rounded border text-[10.5px] font-mono text-left transition-colors cursor-pointer ${
                        selected
                          ? isCorrect
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-50'
                            : 'bg-rose-500/20 border-rose-400 text-rose-100'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {deriveCheckAnswer[params.mode] && (
                <div
                  className={`p-2 rounded border text-[10px] leading-relaxed ${
                    deriveCheckAnswer[params.mode] === derivation.checkpoint.correctId
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                      : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                  }`}
                >
                  {deriveCheckAnswer[params.mode] === derivation.checkpoint.correctId
                    ? derivation.checkpoint.feedbackCorrect
                    : derivation.checkpoint.feedbackWrong}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= SKILL 2.C: COMPARE PHYSICAL QUANTITIES ================= */}
        {activeTab === '2C' && (
          <div data-testid="torquework62-panel-2C" className="space-y-3">
            {/* Live Quantitative Comparison Summary */}
            <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/25 space-y-1.5 text-[10.5px] font-mono">
              <div className="text-[10px] uppercase tracking-wider text-emerald-400">
                Active Apparatus Comparison
              </div>
              {params.mode === 'area_graph_lab' ? (
                <>
                  <div className="flex justify-between p-1.5 rounded bg-[var(--surface-elevated)] border border-sky-500/25">
                    <span className="text-sky-300">Trial A ({result.areaLab.trialA.scheduleLabel})</span>
                    <span className="font-bold text-sky-200 tabular-nums">
                      {result.areaLab.trialA.workExactJ.toFixed(1)} J
                    </span>
                  </div>
                  <div className="flex justify-between p-1.5 rounded bg-[var(--surface-elevated)] border border-amber-500/25">
                    <span className="text-amber-300">Trial B ({result.areaLab.trialB.scheduleLabel})</span>
                    <span className="font-bold text-amber-200 tabular-nums">
                      {result.areaLab.trialB.workExactJ.toFixed(1)} J
                    </span>
                  </div>
                  <div className="flex justify-between p-1.5 rounded bg-emerald-500/15 border border-emerald-400/40">
                    <span className="text-emerald-200 font-bold">Comparison Verdict</span>
                    <span className="font-bold text-emerald-100">{result.areaLab.comparisonVerdict}</span>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/20">
                    <div className="text-[9px] text-emerald-300/75">Active Net Work</div>
                    <div className="text-sm font-bold text-emerald-200 tabular-nums">
                      {result.activeWorkJ >= 0 ? '+' : ''}
                      {result.activeWorkJ.toFixed(1)} J
                    </div>
                  </div>
                  <div className="p-1.5 rounded bg-[var(--surface-elevated)] border border-amber-500/20">
                    <div className="text-[9px] text-amber-300/75">Energy Change ΔK</div>
                    <div className="text-sm font-bold text-amber-200 tabular-nums">
                      {result.activeDeltaKJ >= 0 ? '+' : ''}
                      {result.activeDeltaKJ.toFixed(1)} J
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 4 AP Cross-Scenario Comparison Drills */}
            <div className="space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                Skill 2.C • Cross-Scenario Comparison Drills
              </div>
              {compareScenarios.map((sc) => {
                const chosen = compareAnswers[sc.id];
                const isCorrect = chosen === sc.correctOptionId;
                return (
                  <div
                    key={sc.id}
                    className="p-2.5 rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/20 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono text-emerald-300">{sc.ekRef}</span>
                      <button
                        type="button"
                        onClick={() => onApplyPreset(sc.presetParams)}
                        className="flex items-center gap-1 text-[10px] font-mono text-sky-300 hover:text-sky-200 cursor-pointer"
                      >
                        <Play className="w-2.5 h-2.5" />
                        Load Live
                      </button>
                    </div>
                    <p className="text-[11px] text-emerald-100/95 leading-snug">{sc.question}</p>
                    <div className="text-[10px] font-mono text-emerald-300/80">{sc.relation}</div>

                    <div className="grid grid-cols-2 gap-1">
                      {sc.options.map((opt) => {
                        const selected = chosen === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setCompareAnswers((prev) => ({ ...prev, [sc.id]: opt.id }))
                            }
                            className={`px-2 py-1 rounded border text-[10px] font-mono text-left transition-colors cursor-pointer ${
                              selected
                                ? opt.id === sc.correctOptionId
                                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-50'
                                  : 'bg-rose-500/20 border-rose-400 text-rose-100'
                                : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/45'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    {chosen && (
                      <div
                        className={`p-2 rounded border text-[10px] leading-relaxed ${
                          isCorrect
                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                            : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                        }`}
                      >
                        {sc.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= SKILL 3.B: APPLY PHYSICAL LAW TO MAKE A CLAIM ================= */}
        {activeTab === '3B' && (
          <div data-testid="torquework62-panel-3B" className="space-y-3">
            {/* Live Law Application Summary */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                  Skill 3.B • Law-to-Claim Application
                </span>
                <span className="text-[10px] font-mono text-emerald-300">
                  {lawApp.objectiveTag}
                </span>
              </div>
              <h3 className="text-xs font-bold text-white">{lawApp.title}</h3>

              {lawApp.steps.map((st) => (
                <div
                  key={st.stepNumber}
                  className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-[10px] font-mono font-bold text-emerald-200 shrink-0">
                      {st.stepNumber}
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-50">{st.title}</span>
                  </div>
                  <div className="px-2 py-1 rounded bg-[var(--surface-elevated)] border border-emerald-500/20 font-mono text-[10.5px] text-emerald-300">
                    {st.lawApplied}
                  </div>
                  <p className="text-[11px] text-emerald-100/85 leading-relaxed">
                    {st.claimStatement}
                  </p>
                  <div className="text-[10px] font-mono text-amber-300/95 tabular-nums">
                    {st.liveNumeric}
                  </div>
                </div>
              ))}

              <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                  Active Physical Claim
                </div>
                <div className="text-xs font-mono font-bold text-white">{lawApp.finalLaw}</div>
                <p className="text-[11px] text-emerald-100">{lawApp.finalClaim}</p>
              </div>
            </div>

            {/* Interactive Claim Evaluation Cards */}
            <div className="space-y-2 pt-1 border-t border-emerald-500/15">
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                Evaluate Student Claims with Live Evidence
              </div>
              {claimCards.map((cl) => {
                const userChoice = claimAnswers[cl.id];
                const isRight = userChoice === cl.verdict;
                return (
                  <div
                    key={cl.id}
                    className="p-2.5 rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/20 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono text-emerald-300">{cl.ekRef}</span>
                      <button
                        type="button"
                        onClick={() => onApplyPreset(cl.presetParams)}
                        className="flex items-center gap-1 px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/35 text-[10px] font-mono text-sky-200 hover:bg-sky-500/25 cursor-pointer"
                      >
                        <Play className="w-2.5 h-2.5" />
                        {cl.presetLabel}
                      </button>
                    </div>

                    <p className="text-[11px] text-emerald-50 italic leading-snug">{cl.claim}</p>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setClaimAnswers((prev) => ({ ...prev, [cl.id]: 'supported' }))
                        }
                        className={`flex items-center justify-center gap-1 py-1.5 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                          userChoice === 'supported'
                            ? cl.verdict === 'supported'
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                              : 'bg-rose-500/20 border-rose-400 text-rose-100'
                            : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/50'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        Support Claim
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setClaimAnswers((prev) => ({ ...prev, [cl.id]: 'refuted' }))
                        }
                        className={`flex items-center justify-center gap-1 py-1.5 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                          userChoice === 'refuted'
                            ? cl.verdict === 'refuted'
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                              : 'bg-rose-500/20 border-rose-400 text-rose-100'
                            : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/50'
                        }`}
                      >
                        <XCircle className="w-3 h-3" />
                        Refute Claim
                      </button>
                    </div>

                    {userChoice && (
                      <div
                        className={`p-2 rounded border text-[10px] leading-relaxed ${
                          isRight
                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                            : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                        }`}
                      >
                        {cl.reasoning}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
