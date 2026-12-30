'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FlaskConical,
  LineChart,
  Play,
  Scale,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  buildSkill1CSketch,
  buildSkill2CScenarios,
  buildSkill3BApplication,
  buildSkill3CClaims,
  type RotKe61Params,
  type RotKe61Result,
  type RotKe61SkillTab,
} from '@/lib/physics/rotational-kinetic-energy-6-1';

export interface RotKe61AnalysisPanelProps {
  params: RotKe61Params;
  result: RotKe61Result;
  onApplyPreset: (preset: Partial<RotKe61Params>) => void;
}

const SKILL_TABS: Array<{
  id: RotKe61SkillTab;
  code: string;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: '1C', code: '1.C', label: 'Sketch', icon: <LineChart className="w-3.5 h-3.5" /> },
  { id: '2C', code: '2.C', label: 'Compare', icon: <Scale className="w-3.5 h-3.5" /> },
  { id: '3B', code: '3.B', label: 'Apply Law', icon: <FlaskConical className="w-3.5 h-3.5" /> },
  { id: '3C', code: '3.C', label: 'Justify', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
];

export function RotKe61AnalysisPanel({
  params,
  result,
  onApplyPreset,
}: RotKe61AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<RotKe61SkillTab>('1C');
  const [sketchVariant, setSketchVariant] = useState<'primary' | 'secondary'>('primary');
  const [sketchCheckAnswer, setSketchCheckAnswer] = useState<string | null>(null);
  const [compareAnswers, setCompareAnswers] = useState<Record<string, string>>({});
  const [claimAnswers, setClaimAnswers] = useState<Record<string, 'supported' | 'refuted'>>({});

  const sketchSpec = useMemo(
    () => buildSkill1CSketch(params, result, sketchVariant),
    [params, result, sketchVariant],
  );
  const compareScenarios = useMemo(() => buildSkill2CScenarios(), []);
  const lawApplication = useMemo(() => buildSkill3BApplication(params, result), [params, result]);
  const claimsList = useMemo(() => buildSkill3CClaims(), []);

  // SVG plot coordinate helpers
  const svgW = 316;
  const svgH = 166;
  const padL = 36;
  const padR = 14;
  const padT = 14;
  const padB = 28;
  const innerW = svgW - padL - padR;
  const innerH = svgH - padT - padB;

  const mapX = (x: number) => {
    const span = Math.max(1e-6, sketchSpec.xMax - sketchSpec.xMin);
    return padL + ((x - sketchSpec.xMin) / span) * innerW;
  };
  const mapY = (y: number) => {
    const span = Math.max(1e-6, sketchSpec.yMax - sketchSpec.yMin);
    return padT + innerH - ((y - sketchSpec.yMin) / span) * innerH;
  };

  const toPolyline = (pts: Array<{ x: number; y: number }>) =>
    pts.map((pt) => `${mapX(pt.x).toFixed(1)},${mapY(pt.y).toFixed(1)}`).join(' ');

  const zeroXInside = sketchSpec.xMin < 0 && sketchSpec.xMax > 0 ? mapX(0) : null;

  return (
    <aside
      data-testid="rotke61-analysis-panel"
      className="fixed right-4 top-[68px] bottom-14 w-[356px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
    >
      {/* Header + 4 Exact AP CED Topic 6.1 Suggested Skill Tabs */}
      <div className="px-3 pt-3 pb-2 border-b border-emerald-500/20 bg-[var(--surface-canvas)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-emerald-300/85">
            AP CED 6.1 Suggested Skills
          </span>
          <span className="text-[10px] font-mono text-emerald-400/75">1.C · 2.C · 3.B · 3.C</span>
        </div>

        <div className="grid grid-cols-4 gap-1">
          {SKILL_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                data-testid={`rotke61-skill-tab-${t.id}`}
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
                <span className="text-[9px] text-emerald-200/80">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Skill Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {/* ================= SKILL 1.C: QUALITATIVE GRAPH SKETCHES ================= */}
        {activeTab === '1C' && (
          <div data-testid="rotke61-panel-1C" className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                  Skill 1.C • Qualitative Model Sketch
                </div>
                <h3 className="text-xs font-bold text-white leading-snug">{sketchSpec.title}</h3>
              </div>
              {params.mode === 'cm_at_rest_elements' && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    data-testid="rotke61-sketch-vs-omega"
                    onClick={() => setSketchVariant('primary')}
                    className={`px-2 py-0.5 rounded border text-[10px] font-mono cursor-pointer ${
                      sketchVariant === 'primary'
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-50'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-300/75'
                    }`}
                  >
                    vs ω
                  </button>
                  <button
                    type="button"
                    data-testid="rotke61-sketch-vs-I"
                    onClick={() => setSketchVariant('secondary')}
                    className={`px-2 py-0.5 rounded border text-[10px] font-mono cursor-pointer ${
                      sketchVariant === 'secondary'
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-50'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-300/75'
                    }`}
                  >
                    vs I
                  </button>
                </div>
              )}
            </div>

            <p className="text-[11px] text-emerald-200/80 leading-relaxed">{sketchSpec.subtitle}</p>

            {/* Live Qualitative SVG Graph */}
            <div className="p-2 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="w-full h-auto block"
                role="img"
                aria-label={sketchSpec.title}
              >
                {/* Gridlines */}
                {[0.25, 0.5, 0.75, 1].map((f) => {
                  const yPos = padT + innerH * (1 - f);
                  return (
                    <line
                      key={f}
                      x1={padL}
                      y1={yPos}
                      x2={svgW - padR}
                      y2={yPos}
                      stroke="rgba(16,185,129,0.14)"
                      strokeDasharray="3 3"
                    />
                  );
                })}

                {/* Center ω = 0 axis when signed */}
                {zeroXInside !== null && (
                  <line
                    x1={zeroXInside}
                    y1={padT}
                    x2={zeroXInside}
                    y2={padT + innerH}
                    stroke="rgba(52,211,153,0.4)"
                    strokeWidth="1.2"
                  />
                )}

                {/* Axes */}
                <line
                  x1={padL}
                  y1={padT + innerH}
                  x2={svgW - padR}
                  y2={padT + innerH}
                  stroke="#34d399"
                  strokeWidth="1.4"
                />
                <line
                  x1={padL}
                  y1={padT}
                  x2={padL}
                  y2={padT + innerH}
                  stroke="#34d399"
                  strokeWidth="1.4"
                />

                {/* Secondary curve */}
                {sketchSpec.secondaryPoints && sketchSpec.secondaryPoints.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.8"
                    strokeDasharray="5 3"
                    points={toPolyline(sketchSpec.secondaryPoints)}
                  />
                )}

                {/* Tertiary curve */}
                {sketchSpec.tertiaryPoints && sketchSpec.tertiaryPoints.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="1.8"
                    strokeDasharray="3 2"
                    points={toPolyline(sketchSpec.tertiaryPoints)}
                  />
                )}

                {/* Primary curve */}
                {sketchSpec.points.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2.4"
                    points={toPolyline(sketchSpec.points)}
                  />
                )}

                {/* Current Live Operating Marker */}
                {sketchSpec.currentMarker && (
                  <g>
                    <circle
                      cx={mapX(sketchSpec.currentMarker.x)}
                      cy={mapY(sketchSpec.currentMarker.y)}
                      r="5"
                      fill="#fbbf24"
                      stroke="#04100d"
                      strokeWidth="1.8"
                    />
                    <text
                      x={Math.min(svgW - 68, Math.max(padL + 6, mapX(sketchSpec.currentMarker.x) + 7))}
                      y={Math.max(padT + 12, mapY(sketchSpec.currentMarker.y) - 8)}
                      fill="#fde68a"
                      fontSize="9"
                      fontFamily="ui-monospace, monospace"
                      fontWeight="700"
                    >
                      {sketchSpec.currentMarker.label}
                    </text>
                  </g>
                )}

                {/* Axis labels & numeric bounds */}
                <text
                  x={padL + innerW / 2}
                  y={svgH - 5}
                  textAnchor="middle"
                  fill="#a7f3d0"
                  fontSize="9"
                  fontFamily="ui-monospace, monospace"
                >
                  {sketchSpec.xLabel}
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
                  {sketchSpec.yLabel}
                </text>
                <text x={padL - 4} y={padT + 6} textAnchor="end" fill="#6ee7b7" fontSize="8" fontFamily="monospace">
                  {sketchSpec.yMax.toFixed(0)}
                </text>
                <text
                  x={padL - 4}
                  y={padT + innerH + 3}
                  textAnchor="end"
                  fill="#6ee7b7"
                  fontSize="8"
                  fontFamily="monospace"
                >
                  0
                </text>
                <text x={padL} y={padT + innerH + 11} textAnchor="start" fill="#6ee7b7" fontSize="8" fontFamily="monospace">
                  {sketchSpec.xMin.toFixed(0)}
                </text>
                <text
                  x={svgW - padR}
                  y={padT + innerH + 11}
                  textAnchor="end"
                  fill="#6ee7b7"
                  fontSize="8"
                  fontFamily="monospace"
                >
                  {sketchSpec.xMax.toFixed(0)}
                </text>
              </svg>

              {/* Curve Legend */}
              <div className="flex flex-wrap items-center gap-3 mt-1.5 pt-1.5 border-t border-emerald-500/15 text-[10px] font-mono">
                <span className="flex items-center gap-1 text-emerald-300">
                  <span className="w-3 h-0.5 bg-emerald-400 inline-block" /> Primary
                </span>
                {sketchSpec.secondaryLabel && (
                  <span className="flex items-center gap-1 text-sky-300">
                    <span className="w-3 h-0.5 bg-sky-400 inline-block" /> {sketchSpec.secondaryLabel}
                  </span>
                )}
                {sketchSpec.tertiaryLabel && (
                  <span className="flex items-center gap-1 text-amber-300">
                    <span className="w-3 h-0.5 bg-amber-400 inline-block" /> {sketchSpec.tertiaryLabel}
                  </span>
                )}
              </div>
            </div>

            {/* Qualitative Graph Features */}
            <div className="p-2.5 rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/20 space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                Required Sketch Features (AP Scoring)
              </div>
              <ul className="space-y-1 text-[11px] text-emerald-100/90 list-disc pl-4">
                {sketchSpec.keyFeatures.map((feat, i) => (
                  <li key={i}>{feat}</li>
                ))}
              </ul>
            </div>

            {/* Interactive Skill 1.C Quick Check */}
            <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-2">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-amber-300">
                <Sparkles className="w-3 h-3" />
                Quick 1.C Sketch Check
              </div>
              <p className="text-[11px] text-emerald-100/90">
                If a flywheel slows down from <span className="font-mono text-emerald-300">+ω</span> through{' '}
                <span className="font-mono">0</span> to <span className="font-mono text-amber-300">−ω</span>, what shape is{' '}
                <span className="font-mono">K_rot</span> vs. <span className="font-mono">ω</span>?
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'parabola', label: 'Symmetric U-Parabola (≥ 0)' },
                  { id: 'line', label: 'Straight Line Through 0' },
                  { id: 'odd', label: 'Negative for −ω (Odd)' },
                  { id: 'flat', label: 'Constant Horizontal' },
                ].map((opt) => {
                  const chosen = sketchCheckAnswer === opt.id;
                  const isCorrect = opt.id === 'parabola';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSketchCheckAnswer(opt.id)}
                      className={`px-2 py-1.5 rounded-md border text-[10px] font-mono text-left transition-colors cursor-pointer ${
                        chosen
                          ? isCorrect
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                            : 'bg-rose-500/20 border-rose-400 text-rose-100'
                          : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {sketchCheckAnswer && (
                <div
                  className={`text-[10px] p-2 rounded border ${
                    sketchCheckAnswer === 'parabola'
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                      : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                  }`}
                >
                  {sketchCheckAnswer === 'parabola'
                    ? 'Correct! Because K_rot = ½Iω² squares ω, the graph is a symmetric upward parabola staying ≥ 0 on both sides of ω = 0.'
                    : 'Not quite — remember ω is squared in K_rot = ½Iω², so K_rot is symmetric and never negative even when ω < 0.'}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= SKILL 2.C: COMPARE PHYSICAL QUANTITIES ================= */}
        {activeTab === '2C' && (
          <div data-testid="rotke61-panel-2C" className="space-y-3">
            {/* Live Apparatus Breakdown Card */}
            <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/25 space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                Live Quantitative Comparison
              </div>

              {params.mode === 'cm_at_rest_elements' && (
                <div className="space-y-1.5">
                  <div className="text-[10px] text-emerald-200/80">
                    Discrete zone energies summing to K_rot = {result.cmLab.kRotJ.toFixed(2)} J (v_cm = 0):
                  </div>
                  {result.cmLab.elementSamples.map((el) => (
                    <div key={el.id} className="space-y-0.5">
                      <div className="flex justify-between text-[10px] font-mono">
                        <span className="text-emerald-100">{el.label}</span>
                        <span className="text-amber-300 tabular-nums">
                          {el.elementKeJ.toFixed(2)} J ({el.fractionOfTotalPct.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded bg-emerald-950 overflow-hidden">
                        <div
                          className="h-full bg-emerald-400"
                          style={{ width: `${Math.min(100, el.fractionOfTotalPct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {params.mode === 'fixed_axis_equiv' && (
                <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono">
                  <div className="p-2 rounded bg-[var(--surface-elevated)] border border-emerald-500/20">
                    <div className="text-emerald-300/75">½ I_axis ω²</div>
                    <div className="text-sm font-bold text-emerald-200 tabular-nums">
                      {result.fixedAxis.kRotAboutAxisJ.toFixed(2)} J
                    </div>
                  </div>
                  <div className="p-2 rounded bg-[var(--surface-elevated)] border border-sky-500/20">
                    <div className="text-sky-300/75">
                      {result.fixedAxis.isPointMassPureEquiv ? '½ m v²' : 'K_tr + K_cm'}
                    </div>
                    <div className="text-sm font-bold text-sky-200 tabular-nums">
                      {result.fixedAxis.kSumCmPlusTransJ.toFixed(2)} J
                    </div>
                  </div>
                </div>
              )}

              {params.mode === 'rolling_energy_split' && (
                <div className="space-y-1.5">
                  <div className="text-[10px] text-emerald-200/80">
                    All 4 geometries at same M = {params.rollingMassKg.toFixed(1)} kg, v_cm ={' '}
                    {result.rolling.vCmMps.toFixed(1)} m/s:
                  </div>
                  {result.rolling.shapeComparison.map((row) => {
                    const isCurrent = row.id === params.rollingShape;
                    return (
                      <div
                        key={row.id}
                        className={`p-1.5 rounded border text-[10px] font-mono ${
                          isCurrent
                            ? 'bg-emerald-500/15 border-emerald-400/50'
                            : 'bg-[var(--surface-elevated)] border-emerald-500/15'
                        }`}
                      >
                        <div className="flex justify-between">
                          <span className="font-semibold text-emerald-100">
                            {row.label} (c={row.cFraction})
                          </span>
                          <span className="text-emerald-300 tabular-nums">
                            {row.kTotalJ.toFixed(1)} J · {row.rotSharePct.toFixed(0)}% rot
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full rounded overflow-hidden flex bg-emerald-950">
                          <div className="h-full bg-sky-400" style={{ width: `${row.transSharePct}%` }} />
                          <div className="h-full bg-amber-400" style={{ width: `${row.rotSharePct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {params.mode === 'scalar_comparison' && (
                <div className="space-y-1.5 text-[10px] font-mono">
                  <div className="flex justify-between p-1.5 rounded bg-[var(--surface-elevated)] border border-sky-500/25">
                    <span className="text-sky-300">
                      Rotor A ({result.comparison.rotorA.shapeLabel}, {result.comparison.rotorA.spinSense})
                    </span>
                    <span className="font-bold text-sky-200 tabular-nums">
                      {result.comparison.rotorA.kRotJ.toFixed(1)} J
                    </span>
                  </div>
                  <div className="flex justify-between p-1.5 rounded bg-[var(--surface-elevated)] border border-amber-500/25">
                    <span className="text-amber-300">
                      Rotor B ({result.comparison.rotorB.shapeLabel}, {result.comparison.rotorB.spinSense})
                    </span>
                    <span className="font-bold text-amber-200 tabular-nums">
                      {result.comparison.rotorB.kRotJ.toFixed(1)} J
                    </span>
                  </div>
                  <div className="flex justify-between p-1.5 rounded bg-emerald-500/15 border border-emerald-400/40">
                    <span className="text-emerald-200 font-bold">Scalar Sum K_A + K_B</span>
                    <span className="font-bold text-emerald-100 tabular-nums">
                      {result.comparison.totalSystemKeJ.toFixed(1)} J
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Skill 2.C Interactive Comparison Drills */}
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
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                        {sc.ekRef}
                      </span>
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
          <div data-testid="rotke61-panel-3B" className="space-y-2.5">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                  Skill 3.B • Law & Model Application
                </span>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                  {lawApplication.objectiveTag}
                </span>
              </div>
              <h3 className="text-xs font-bold text-white mt-0.5">{lawApplication.title}</h3>
            </div>

            <div className="space-y-2">
              {lawApplication.steps.map((st) => (
                <div
                  key={st.stepNumber}
                  className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-[10px] font-mono font-bold text-emerald-200">
                      {st.stepNumber}
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-50">{st.title}</span>
                  </div>
                  <div className="px-2 py-1 rounded bg-[var(--surface-elevated)] border border-emerald-500/20 font-mono text-[11px] text-emerald-300">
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
            </div>

            {/* Final Model Claim Summary */}
            <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 space-y-1">
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                Resulting Physical Claim
              </div>
              <div className="text-xs font-mono font-bold text-white">{lawApplication.finalLaw}</div>
              <p className="text-[11px] text-emerald-100">{lawApplication.finalClaim}</p>
            </div>
          </div>
        )}

        {/* ================= SKILL 3.C: JUSTIFY OR REFUTE CLAIMS WITH EVIDENCE ================= */}
        {activeTab === '3C' && (
          <div data-testid="rotke61-panel-3C" className="space-y-2.5">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                Skill 3.C • Claim & Evidence Justification
              </div>
              <p className="text-[11px] text-emerald-200/80 mt-0.5">
                Evaluate each AP Physics C student claim, test it in the live 3D apparatus, and inspect the physical justification.
              </p>
            </div>

            {claimsList.map((cl) => {
              const userChoice = claimAnswers[cl.id];
              const isRight = userChoice === cl.verdict;
              return (
                <div
                  key={cl.id}
                  className="p-2.5 rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/20 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
                      {cl.ekRef}
                    </span>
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
                      {cl.evidenceReasoning}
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
