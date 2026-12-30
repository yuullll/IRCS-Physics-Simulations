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
  buildSkill1CGraphs,
  buildSkill2ADerivation,
  buildSkill2CScenarios,
  buildSkill3CClaims,
  buildSkill3CEvidenceFrame,
  type AngMom63Params,
  type AngMom63Result,
  type AngMom63SkillTab,
  type TimeRiemannBar,
} from '@/lib/physics/ang-mom-6-3';

export interface AngMom63AnalysisPanelProps {
  params: AngMom63Params;
  result: AngMom63Result;
  onApplyPreset: (preset: Partial<AngMom63Params>) => void;
}

const SKILL_TABS: Array<{
  id: AngMom63SkillTab;
  code: string;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: '1C', code: '1.C', label: 'Graphs', icon: <LineChart className="w-3.5 h-3.5" /> },
  { id: '2A', code: '2.A', label: 'Derive', icon: <Sigma className="w-3.5 h-3.5" /> },
  { id: '2C', code: '2.C', label: 'Compare', icon: <Scale className="w-3.5 h-3.5" /> },
  { id: '3C', code: '3.C', label: 'Justify', icon: <FlaskConical className="w-3.5 h-3.5" /> },
];

interface MiniPlotProps {
  label: string;
  xLabel: string;
  yLabel: string;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  primaryPts: Array<{ x: number; y: number }>;
  primaryTag: string;
  primaryColor: string;
  secondaryPts?: Array<{ x: number; y: number }>;
  secondaryTag?: string;
  secondaryColor?: string;
  shadeArea?: boolean;
  riemannBars?: TimeRiemannBar[];
  caption: string;
}

function MiniSvgPlot({
  label,
  xLabel,
  yLabel,
  xMin,
  xMax,
  yMin,
  yMax,
  primaryPts,
  primaryTag,
  primaryColor,
  secondaryPts,
  secondaryTag,
  secondaryColor = '#f59e0b',
  shadeArea = false,
  riemannBars,
  caption,
}: MiniPlotProps) {
  const svgW = 316;
  const svgH = 128;
  const padL = 38;
  const padR = 12;
  const padT = 12;
  const padB = 22;
  const innerW = svgW - padL - padR;
  const innerH = svgH - padT - padB;

  const mapX = (x: number) => padL + ((x - xMin) / Math.max(1e-6, xMax - xMin)) * innerW;
  const mapY = (y: number) =>
    padT + innerH - ((y - yMin) / Math.max(1e-6, yMax - yMin)) * innerH;

  const zeroY = Math.max(padT, Math.min(padT + innerH, mapY(0)));
  const zeroX = xMin <= 0 && xMax >= 0 ? mapX(0) : null;

  const toPoly = (pts: Array<{ x: number; y: number }>) =>
    pts.map((pt) => `${mapX(pt.x).toFixed(1)},${mapY(pt.y).toFixed(1)}`).join(' ');

  const shadedSegs = useMemo(() => {
    if (!shadeArea || primaryPts.length < 2) return [];
    const dx = Math.max(1e-6, xMax - xMin);
    const dy = Math.max(1e-6, yMax - yMin);
    const toX = (x: number) => padL + ((x - xMin) / dx) * innerW;
    const toY = (y: number) => padT + innerH - ((y - yMin) / dy) * innerH;
    const segs: Array<{ points: string; pos: boolean }> = [];
    for (let i = 0; i < primaryPts.length - 1; i++) {
      const a = primaryPts[i];
      const b = primaryPts[i + 1];
      const pos = 0.5 * (a.y + b.y) >= 0;
      const poly = [
        `${toX(a.x).toFixed(1)},${zeroY.toFixed(1)}`,
        `${toX(a.x).toFixed(1)},${toY(a.y).toFixed(1)}`,
        `${toX(b.x).toFixed(1)},${toY(b.y).toFixed(1)}`,
        `${toX(b.x).toFixed(1)},${zeroY.toFixed(1)}`,
      ].join(' ');
      segs.push({ points: poly, pos });
    }
    return segs;
  }, [shadeArea, primaryPts, zeroY, xMin, xMax, yMin, yMax, padL, padT, innerW, innerH]);

  return (
    <div className="p-2 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-1">
      <div className="flex items-center justify-between gap-1 text-[10px] font-mono text-emerald-200">
        <span className="font-semibold truncate">{label}</span>
      </div>
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="w-full h-auto block"
        role="img"
        aria-label={label}
      >
        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1={padL}
            y1={padT + innerH * f}
            x2={svgW - padR}
            y2={padT + innerH * f}
            stroke="rgba(16,185,129,0.12)"
            strokeDasharray="3 3"
          />
        ))}

        {shadedSegs.map((s, idx) => (
          <polygon
            key={idx}
            points={s.points}
            fill={s.pos ? 'rgba(16,185,129,0.26)' : 'rgba(244,63,94,0.28)'}
          />
        ))}

        {riemannBars &&
          riemannBars.map((bar, idx) => {
            const xL = mapX(bar.tLeft);
            const xR = mapX(bar.tRight);
            const yTop = Math.min(zeroY, mapY(bar.tauMid));
            const h = Math.abs(mapY(bar.tauMid) - zeroY);
            const pos = bar.barImpulseNms >= 0;
            return (
              <rect
                key={idx}
                x={Math.min(xL, xR)}
                y={yTop}
                width={Math.max(1.5, Math.abs(xR - xL))}
                height={h}
                fill={pos ? 'rgba(16,185,129,0.14)' : 'rgba(244,63,94,0.14)'}
                stroke={pos ? 'rgba(110,231,183,0.5)' : 'rgba(253,164,175,0.5)'}
                strokeWidth="0.7"
              />
            );
          })}

        {/* Zero horizontal axis */}
        <line
          x1={padL}
          y1={zeroY}
          x2={svgW - padR}
          y2={zeroY}
          stroke="rgba(148,163,184,0.55)"
          strokeWidth="1"
        />
        {/* Left Y axis */}
        <line
          x1={padL}
          y1={padT}
          x2={padL}
          y2={padT + innerH}
          stroke="rgba(148,163,184,0.45)"
          strokeWidth="1"
        />
        {zeroX !== null && zeroX > padL + 2 && (
          <line
            x1={zeroX}
            y1={padT}
            x2={zeroX}
            y2={padT + innerH}
            stroke="rgba(148,163,184,0.28)"
            strokeDasharray="2 2"
          />
        )}

        {secondaryPts && secondaryPts.length > 1 && (
          <polyline
            fill="none"
            stroke={secondaryColor}
            strokeWidth="2"
            strokeDasharray="4 2"
            points={toPoly(secondaryPts)}
          />
        )}

        {primaryPts.length > 1 && (
          <polyline
            fill="none"
            stroke={primaryColor}
            strokeWidth="2.2"
            points={toPoly(primaryPts)}
          />
        )}

        {/* Axis labels */}
        <text x={padL - 4} y={padT + 8} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">
          {yMax.toFixed(0)}
        </text>
        <text x={padL - 4} y={padT + innerH} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">
          {yMin.toFixed(0)}
        </text>
        <text x={padL} y={svgH - 4} textAnchor="start" fill="#94a3b8" fontSize="8" fontFamily="monospace">
          {xMin.toFixed(1)}
        </text>
        <text x={svgW - padR} y={svgH - 4} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">
          {xMax.toFixed(1)}
        </text>
        <text
          x={padL + innerW / 2}
          y={svgH - 4}
          textAnchor="middle"
          fill="#6ee7b7"
          fontSize="8"
          fontFamily="monospace"
        >
          {xLabel}
        </text>
        <text
          x={10}
          y={padT + innerH / 2}
          textAnchor="middle"
          fill="#6ee7b7"
          fontSize="8"
          fontFamily="monospace"
          transform={`rotate(-90, 10, ${padT + innerH / 2})`}
        >
          {yLabel}
        </text>
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono">
        <span className="text-emerald-300 truncate">{primaryTag}</span>
        {secondaryTag && <span className="text-amber-300 truncate">{secondaryTag}</span>}
      </div>
      <div className="text-[10px] font-mono text-sky-300/95">{caption}</div>
    </div>
  );
}

export function AngMom63AnalysisPanel({
  params,
  result,
  onApplyPreset,
}: AngMom63AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<AngMom63SkillTab>('1C');
  const [deriveCheckAnswer, setDeriveCheckAnswer] = useState<Record<string, string>>({});
  const [compareAnswers, setCompareAnswers] = useState<Record<string, string>>({});
  const [claimAnswers, setClaimAnswers] = useState<Record<string, 'supported' | 'refuted'>>({});

  const graphSpec = useMemo(() => buildSkill1CGraphs(params, result), [params, result]);
  const derivation = useMemo(() => buildSkill2ADerivation(params, result), [params, result]);
  const compareScenarios = useMemo(() => buildSkill2CScenarios(), []);
  const evidenceFrame = useMemo(() => buildSkill3CEvidenceFrame(params, result), [params, result]);
  const claimCards = useMemo(() => buildSkill3CClaims(), []);

  return (
    <aside
      data-testid="angmom63-analysis-panel"
      className="fixed right-4 top-[68px] bottom-14 w-[356px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
    >
      {/* Header + 4 Exact AP CED Topic 6.3 Suggested Skill Tabs */}
      <div className="px-3 pt-3 pb-2 border-b border-emerald-500/20 bg-[var(--surface-canvas)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-emerald-300/85">
            AP CED 6.3 Suggested Skills
          </span>
          <span className="text-[10px] font-mono text-emerald-400/75">1.C · 2.A · 2.C · 3.C</span>
        </div>

        <div className="grid grid-cols-4 gap-1">
          {SKILL_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                data-testid={`angmom63-skill-tab-${t.id}`}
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

      {/* Scrollable Skill Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {/* ================= SKILL 1.C: QUALITATIVE GRAPH SKETCHES ================= */}
        {activeTab === '1C' && (
          <div data-testid="angmom63-panel-1C" className="space-y-2.5">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                Skill 1.C • Qualitative Graphs &amp; Features
              </div>
              <h3 className="text-xs font-bold text-white leading-snug mt-0.5">{graphSpec.title}</h3>
              <p className="text-[11px] text-emerald-200/80 leading-relaxed mt-0.5">
                {graphSpec.subtitle}
              </p>
            </div>

            <MiniSvgPlot
              label={graphSpec.topPlot.label}
              xLabel={graphSpec.topPlot.xLabel}
              yLabel={graphSpec.topPlot.yLabel}
              xMin={graphSpec.topPlot.xMin}
              xMax={graphSpec.topPlot.xMax}
              yMin={graphSpec.topPlot.yMin}
              yMax={graphSpec.topPlot.yMax}
              primaryPts={graphSpec.topPlot.primaryPts}
              primaryTag={graphSpec.topPlot.primaryTag}
              primaryColor="#34d399"
              secondaryPts={graphSpec.topPlot.secondaryPts}
              secondaryTag={graphSpec.topPlot.secondaryTag}
              shadeArea={graphSpec.topPlot.shadeArea}
              riemannBars={graphSpec.topPlot.riemannBars}
              caption={graphSpec.topPlot.areaCaption}
            />

            <MiniSvgPlot
              label={graphSpec.bottomPlot.label}
              xLabel={graphSpec.bottomPlot.xLabel}
              yLabel={graphSpec.bottomPlot.yLabel}
              xMin={graphSpec.bottomPlot.xMin}
              xMax={graphSpec.bottomPlot.xMax}
              yMin={graphSpec.bottomPlot.yMin}
              yMax={graphSpec.bottomPlot.yMax}
              primaryPts={graphSpec.bottomPlot.primaryPts}
              primaryTag={graphSpec.bottomPlot.primaryTag}
              primaryColor="#38bdf8"
              secondaryPts={graphSpec.bottomPlot.secondaryPts}
              secondaryTag={graphSpec.bottomPlot.secondaryTag}
              caption={graphSpec.bottomPlot.slopeCallout}
            />

            {/* Qualitative Graph Feature Checklist */}
            <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300/85">
                Qualitative Sketch Features to Verify
              </div>
              {graphSpec.qualitativeFeatures.map((item) => (
                <div
                  key={item.feature}
                  className="text-[11px] leading-snug border-t border-emerald-500/10 pt-1.5 first:border-0 first:pt-0"
                >
                  <span className="font-mono font-semibold text-emerald-300">{item.feature}: </span>
                  <span className="text-emerald-100/85">{item.behavior}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= SKILL 2.A: SYMBOLIC DERIVATION ================= */}
        {activeTab === '2A' && (
          <div data-testid="angmom63-panel-2A" className="space-y-2.5">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                  Skill 2.A • Symbolic Derivation
                </span>
                <span className="text-[10px] font-mono text-emerald-300/75">
                  {derivation.objectiveTag}
                </span>
              </div>
              <h3 className="text-xs font-bold text-white leading-snug mt-0.5">
                {derivation.title}
              </h3>
            </div>

            <div className="space-y-2">
              {derivation.steps.map((step) => (
                <div
                  key={step.stepNumber}
                  className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-1"
                >
                  <div className="text-[10px] font-mono text-emerald-400">
                    Step {step.stepNumber} · {step.title}
                  </div>
                  <div className="px-2 py-1 rounded bg-[var(--surface-elevated)] border border-emerald-500/25 font-mono text-[11px] font-bold text-emerald-100">
                    {step.symbolicMath}
                  </div>
                  <p className="text-[11px] text-emerald-200/80 leading-relaxed">
                    {step.explanation}
                  </p>
                  <div className="text-[10px] font-mono text-amber-300/95 tabular-nums">
                    Live: {step.liveNumeric}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-2.5 rounded-lg bg-emerald-500/12 border border-emerald-400/40">
              <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300">
                Derived Law
              </div>
              <div className="text-xs font-mono font-bold text-white mt-0.5">
                {derivation.finalExpression}
              </div>
            </div>

            {/* Interactive Symbolic Checkpoint */}
            <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/25 space-y-2">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-amber-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AP Derivation Check</span>
              </div>
              <p className="text-[11px] text-emerald-100 leading-relaxed">
                {derivation.checkpoint.prompt}
              </p>
              <div className="grid grid-cols-1 gap-1">
                {derivation.checkpoint.options.map((opt) => {
                  const chosen = deriveCheckAnswer[params.mode];
                  const isPicked = chosen === opt.id;
                  const isRight = opt.id === derivation.checkpoint.correctId;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setDeriveCheckAnswer((prev) => ({ ...prev, [params.mode]: opt.id }))
                      }
                      className={`text-left px-2.5 py-1.5 rounded-md border font-mono text-[11px] transition-colors cursor-pointer ${
                        isPicked
                          ? isRight
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                            : 'bg-rose-500/25 border-rose-400 text-rose-100'
                          : 'bg-[var(--surface-elevated)] border-emerald-500/20 text-emerald-200 hover:border-emerald-400/50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {deriveCheckAnswer[params.mode] && (
                <div
                  className={`p-2 rounded text-[11px] leading-snug border ${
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

        {/* ================= SKILL 2.C: CROSS-SCENARIO COMPARISON ================= */}
        {activeTab === '2C' && (
          <div data-testid="angmom63-panel-2C" className="space-y-3">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                Skill 2.C • Compare Quantities Across Scenarios
              </div>
              <h3 className="text-xs font-bold text-white mt-0.5">
                Impulse, Axis Choice &amp; Straight-Line Comparisons
              </h3>
            </div>

            {/* Active Live Comparison Banner */}
            <div className="p-2.5 rounded-lg bg-[var(--surface-elevated)] border border-emerald-400/35 space-y-1">
              <div className="text-[10px] font-mono uppercase text-emerald-300">
                Active Live Comparison
              </div>
              <div className="text-xs font-mono font-bold text-white tabular-nums">
                {result.graphSlopeArea.comparisonVerdict}
              </div>
              <div className="text-[10px] font-mono text-emerald-200/85 tabular-nums">
                Trial A: {result.graphSlopeArea.trialA.exactImpulseNms.toFixed(1)} N·m·s · Trial B:{' '}
                {result.graphSlopeArea.trialB.exactImpulseNms.toFixed(1)} N·m·s
              </div>
            </div>

            {compareScenarios.map((sc) => {
              const picked = compareAnswers[sc.id];
              const isCorrect = picked === sc.correctOptionId;
              return (
                <div
                  key={sc.id}
                  className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-emerald-400">{sc.ekRef}</span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(sc.presetParams)}
                      className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/18 border border-emerald-400/40 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/30 cursor-pointer"
                    >
                      <Play className="w-2.5 h-2.5" />
                      Load Live
                    </button>
                  </div>
                  <p className="text-[11px] text-emerald-100 leading-relaxed">{sc.question}</p>
                  <div className="text-[10px] font-mono text-sky-300/90 bg-[var(--surface-elevated)] px-2 py-1 rounded">
                    {sc.relation}
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {sc.options.map((opt) => {
                      const active = picked === opt.id;
                      const right = opt.id === sc.correctOptionId;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setCompareAnswers((prev) => ({ ...prev, [sc.id]: opt.id }))
                          }
                          className={`px-2 py-1.5 rounded border text-[10px] font-mono text-left transition-colors cursor-pointer ${
                            active
                              ? right
                                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                                : 'bg-rose-500/25 border-rose-400 text-rose-100'
                              : 'bg-[var(--surface-elevated)] border-emerald-500/20 text-emerald-200 hover:border-emerald-400/45'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {picked && (
                    <div
                      className={`p-2 rounded text-[11px] border ${
                        isCorrect
                          ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                          : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                      }`}
                    >
                      {isCorrect ? '✓ ' : '✗ '}
                      {sc.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ================= SKILL 3.C: JUSTIFY CLAIMS WITH EVIDENCE ================= */}
        {activeTab === '3C' && (
          <div data-testid="angmom63-panel-3C" className="space-y-3">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                Skill 3.C • Justify Claim Using Evidence &amp; Laws
              </div>
              <h3 className="text-xs font-bold text-white mt-0.5">{evidenceFrame.lawTitle}</h3>
            </div>

            {/* Live Evidence -> Law -> Justification Chain */}
            <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/25 space-y-2">
              <div className="px-2 py-1 rounded bg-[var(--surface-elevated)] border border-emerald-500/25 font-mono text-[11px] font-bold text-emerald-200">
                {evidenceFrame.lawEquation}
              </div>
              <div className="text-[11px] text-sky-200 leading-relaxed">
                <span className="font-mono font-semibold text-sky-300">Evidence: </span>
                {evidenceFrame.evidenceSummary}
              </div>
              <div className="text-[11px] text-emerald-100/90 leading-relaxed">
                <span className="font-mono font-semibold text-emerald-300">Principle: </span>
                {evidenceFrame.reasoningChain}
              </div>
              <div className="p-2 rounded bg-emerald-500/15 border border-emerald-400/40 text-[11px] text-emerald-100 font-medium leading-snug">
                {evidenceFrame.claimConclusion}
              </div>
            </div>

            {/* Interactive Claim Justification Cards */}
            <div className="space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-300/85">
                Evaluate &amp; Justify AP Physics C Claims
              </div>
              {claimCards.map((card) => {
                const picked = claimAnswers[card.id];
                const isCorrect = picked === card.verdict;
                return (
                  <div
                    key={card.id}
                    className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-emerald-400">{card.ekRef}</span>
                      <button
                        type="button"
                        onClick={() => onApplyPreset(card.presetParams)}
                        className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/18 border border-emerald-400/40 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/30 cursor-pointer"
                      >
                        <Play className="w-2.5 h-2.5" />
                        Test Live
                      </button>
                    </div>
                    <p className="text-[11px] text-white italic leading-relaxed">
                      {card.statement}
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setClaimAnswers((prev) => ({ ...prev, [card.id]: 'supported' }))
                        }
                        className={`flex items-center justify-center gap-1 py-1.5 rounded border text-[10px] font-mono cursor-pointer ${
                          picked === 'supported'
                            ? card.verdict === 'supported'
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                              : 'bg-rose-500/25 border-rose-400 text-rose-100'
                            : 'bg-[var(--surface-elevated)] border-emerald-500/20 text-emerald-200 hover:border-emerald-400/50'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        Supported
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setClaimAnswers((prev) => ({ ...prev, [card.id]: 'refuted' }))
                        }
                        className={`flex items-center justify-center gap-1 py-1.5 rounded border text-[10px] font-mono cursor-pointer ${
                          picked === 'refuted'
                            ? card.verdict === 'refuted'
                              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                              : 'bg-rose-500/25 border-rose-400 text-rose-100'
                            : 'bg-[var(--surface-elevated)] border-emerald-500/20 text-emerald-200 hover:border-emerald-400/50'
                        }`}
                      >
                        <XCircle className="w-3 h-3" />
                        Refuted
                      </button>
                    </div>
                    {picked && (
                      <div
                        className={`p-2 rounded text-[11px] border leading-snug ${
                          isCorrect
                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                            : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                        }`}
                      >
                        {isCorrect ? '✓ Correct! ' : '✗ Re-check evidence: '}
                        {card.justification}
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
