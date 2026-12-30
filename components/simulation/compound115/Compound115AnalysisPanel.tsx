'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  GitCompare,
  Scale,
  Sigma,
  XCircle,
} from 'lucide-react';
import {
  SKILL_2A_QUESTIONS,
  SKILL_2C_CHALLENGES,
  SKILL_3C_CLAIMS,
  buildSkill2ADerivation,
  buildSkill2CMatrix,
  formatOhm,
  type Compound115Params,
  type Compound115Result,
  type Compound115SkillTab,
} from '@/lib/physics/compound-dc-11-5';

export interface Compound115AnalysisPanelProps {
  params: Compound115Params;
  result: Compound115Result;
  onApplyPreset: (preset: Partial<Compound115Params>) => void;
}

function CircuitSchematic1A({
  params,
  result,
}: {
  params: Compound115Params;
  result: Compound115Result;
}) {
  if (params.mode === 'series_parallel') {
    const sp = result.seriesParallel;
    if (sp.kind === 'series') {
      return (
        <svg viewBox="0 0 312 106" className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <path d="M 34 38 V 24 H 282 V 82 H 34 V 64" fill="none" stroke="#38bdf8" strokeWidth="2" />
          <line x1="22" y1="43" x2="46" y2="43" stroke="#fbbf24" strokeWidth="2.5" />
          <line x1="27" y1="53" x2="41" y2="53" stroke="#94a3b8" strokeWidth="2" />
          <text x="8" y="51" fill="#fbbf24" fontSize="8.5" fontFamily="monospace">{sp.emfV}V</text>
          {sp.resistors.map((r, i) => {
            const rx = sp.count === 3 ? 84 + i * 76 : 104 + i * 108;
            return (
              <g key={r.id}>
                <rect x={rx - 18} y="16" width="36" height="16" rx="3" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.6" />
                <text x={rx} y="27" textAnchor="middle" fill="#fde047" fontSize="8" fontFamily="monospace">{r.label}</text>
                <text x={rx} y="44" textAnchor="middle" fill="#7dd3fc" fontSize="7.8" fontFamily="monospace">{r.resistanceOhm}Ω</text>
              </g>
            );
          })}
          <text x="158" y="68" textAnchor="middle" fill="#34d399" fontSize="8.6" fontFamily="monospace">
            SERIES: Same I = {sp.totalCurrentA.toFixed(2)} A · R_eq = {sp.rEqOhm.toFixed(1)} Ω
          </text>
        </svg>
      );
    }

    return (
      <svg viewBox="0 0 312 106" className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
        <path d="M 38 40 V 20 H 264 V 88 H 38 V 64" fill="none" stroke="#38bdf8" strokeWidth="2" />
        <line x1="142" y1="20" x2="142" y2="88" stroke="#38bdf8" strokeWidth="2" />
        {sp.count === 3 && <line x1="204" y1="20" x2="204" y2="88" stroke="#38bdf8" strokeWidth="2" />}
        <line x1="25" y1="45" x2="51" y2="45" stroke="#fbbf24" strokeWidth="2.5" />
        <line x1="30" y1="54" x2="46" y2="54" stroke="#94a3b8" strokeWidth="2" />
        <text x="9" y="53" fill="#fbbf24" fontSize="8.5" fontFamily="monospace">{sp.emfV}V</text>
        {sp.resistors.map((r, i) => {
          const bx = i === 0 ? 142 : i === 1 ? (sp.count === 3 ? 204 : 264) : 264;
          return (
            <g key={r.id}>
              <rect x={bx - 16} y="40" width="32" height="22" rx="3" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.6" />
              <text x={bx} y="53" textAnchor="middle" fill="#e0f2fe" fontSize="8" fontFamily="monospace">{r.resistanceOhm}Ω</text>
              <text x={bx} y="75" textAnchor="middle" fill="#fbbf24" fontSize="7.4" fontFamily="monospace">{r.currentA.toFixed(2)}A</text>
            </g>
          );
        })}
        <text x="92" y="54" textAnchor="middle" fill="#34d399" fontSize="8.2" fontFamily="monospace">
          R_eq={sp.rEqOhm.toFixed(2)}Ω
        </text>
      </svg>
    );
  }

  if (params.mode === 'compound_reduction') {
    const c = result.compound;
    if (c.step === 2) {
      return (
        <svg viewBox="0 0 312 106" className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <path d="M 48 40 V 22 H 264 V 84 H 48 V 64" fill="none" stroke="#34d399" strokeWidth="2.2" />
          <line x1="34" y1="45" x2="62" y2="45" stroke="#fbbf24" strokeWidth="2.5" />
          <line x1="40" y1="54" x2="56" y2="54" stroke="#94a3b8" strokeWidth="2" />
          <rect x="132" y="12" width="66" height="22" rx="4" fill="#052e16" stroke="#4ade80" strokeWidth="2" />
          <text x="165" y="26" textAnchor="middle" fill="#86efac" fontSize="9.5" fontWeight="700">R_eq = {c.rEqOhm.toFixed(2)} Ω</text>
          <text x="156" y="64" textAnchor="middle" fill="#fbbf24" fontSize="9.5" fontFamily="monospace">
            Step 2: Equivalent Single Loop · I_tot = {c.totalCurrentA.toFixed(2)} A
          </text>
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 312 106" className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
        <path d="M 38 40 V 20 H 254 V 88 H 38 V 64" fill="none" stroke="#38bdf8" strokeWidth="2" />
        <line x1="168" y1="20" x2="168" y2="88" stroke="#38bdf8" strokeWidth="2" />
        <line x1="25" y1="45" x2="51" y2="45" stroke="#fbbf24" strokeWidth="2.5" />
        <line x1="30" y1="54" x2="46" y2="54" stroke="#94a3b8" strokeWidth="2" />
        <rect x="78" y="13" width="44" height="14" rx="3" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.5" />
        <text x="100" y="23" textAnchor="middle" fill="#fde047" fontSize="8">R₁ {params.cR1Ohm}Ω</text>
        {c.step === 1 ? (
          <>
            <rect x="148" y="42" width="76" height="20" rx="4" fill="#052e16" stroke="#4ade80" strokeWidth="1.8" />
            <text x="186" y="55" textAnchor="middle" fill="#86efac" fontSize="8.5" fontWeight="700">
              {c.stage1ValueOhm.toFixed(2)} Ω
            </text>
          </>
        ) : (
          <>
            <rect x="152" y="43" width="32" height="18" rx="3" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
            <text x="168" y="55" textAnchor="middle" fill="#7dd3fc" fontSize="8">R₂</text>
            <rect x="238" y="43" width="32" height="18" rx="3" fill="#0f172a" stroke="#34d399" strokeWidth="1.5" />
            <text x="254" y="55" textAnchor="middle" fill="#6ee7b7" fontSize="8">R₃</text>
          </>
        )}
        <rect x="78" y="80" width="44" height="14" rx="3" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.5" />
        <text x="100" y="90" textAnchor="middle" fill="#fde047" fontSize="8">R₄ {params.cR4Ohm}Ω</text>
        <text x="162" y="102" textAnchor="middle" fill="#94a3b8" fontSize="7.6" fontFamily="monospace">
          {c.topology.replace(/_/g, ' ')} · Step {c.step}
        </text>
      </svg>
    );
  }

  if (params.mode === 'nonideal_battery_wires') {
    const bw = result.batteryWire;
    return (
      <svg viewBox="0 0 312 106" className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
        <rect x="18" y="16" width="112" height="74" rx="6" fill="#0b1830" stroke="#fb923c" strokeWidth="1.5" strokeDasharray="4 3" />
        <text x="74" y="84" textAnchor="middle" fill="#fdba74" fontSize="7.5" fontWeight="700">ΔV_term = {bw.terminalVoltageV.toFixed(2)} V</text>
        <path d="M 42 40 V 30 H 78 M 116 30 H 264 V 72 H 42 V 58" fill="none" stroke={bw.wireNegligible ? '#38bdf8' : '#fb923c'} strokeWidth="2" />
        <line x1="30" y1="42" x2="54" y2="42" stroke="#fbbf24" strokeWidth="2.4" />
        <line x1="36" y1="52" x2="48" y2="52" stroke="#94a3b8" strokeWidth="2" />
        <path d="M 78 30 L 84 24 L 91 36 L 98 24 L 105 36 L 112 24 L 116 30" fill="none" stroke="#f87171" strokeWidth="2" />
        <text x="97" y="48" textAnchor="middle" fill="#fca5a5" fontSize="7.8" fontFamily="monospace">r={bw.internalROhm}Ω</text>
        {/* Switch */}
        <circle cx="152" cy="30" r="3" fill="#4ade80" />
        <line x1="152" y1="30" x2={bw.switchClosed ? 182 : 176} y2={bw.switchClosed ? 30 : 14} stroke={bw.switchClosed ? '#4ade80' : '#fb7185'} strokeWidth="2.2" />
        <circle cx="182" cy="30" r="3" fill="#38bdf8" />
        {/* Wire R badge */}
        <rect x="196" y="21" width="54" height="16" rx="3" fill="#0f172a" stroke="#fb923c" strokeWidth="1.3" />
        <text x="223" y="32" textAnchor="middle" fill="#fdba74" fontSize="7.5">R_w={bw.wireROhm}Ω</text>
        {/* Load */}
        <rect x="244" y="42" width="40" height="18" rx="3" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.6" />
        <text x="264" y="54" textAnchor="middle" fill="#fde047" fontSize="7.8">{bw.loadROhm}Ω</text>
        <text x="192" y="66" textAnchor="middle" fill="#7dd3fc" fontSize="8" fontFamily="monospace">
          I = {bw.currentA.toFixed(2)} A
        </text>
      </svg>
    );
  }

  // meters_lab
  const ml = result.meters;
  return (
    <svg viewBox="0 0 312 106" className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
      <path d="M 38 40 V 20 H 244 V 86 H 38 V 64" fill="none" stroke="#38bdf8" strokeWidth="2" />
      <line x1="25" y1="45" x2="51" y2="45" stroke="#fbbf24" strokeWidth="2.4" />
      <line x1="30" y1="54" x2="46" y2="54" stroke="#94a3b8" strokeWidth="2" />
      <rect x="74" y="13" width="38" height="14" rx="3" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.5" />
      <text x="93" y="23" textAnchor="middle" fill="#fde047" fontSize="8">R₁</text>
      <rect x="226" y="42" width="36" height="18" rx="3" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.6" />
      <text x="244" y="54" textAnchor="middle" fill="#7dd3fc" fontSize="8">R₂</text>
      {/* Ammeter glyph */}
      {ml.wiring === 'ammeter_parallel_fault' ? (
        <>
          <line x1="184" y1="20" x2="184" y2="86" stroke="#ef4444" strokeWidth="2" />
          <circle cx="184" cy="52" r="11" fill="#450a0a" stroke="#ef4444" strokeWidth="2" />
          <text x="184" y="55.5" textAnchor="middle" fill="#fecaca" fontSize="10" fontWeight="800">A</text>
        </>
      ) : (
        <>
          <circle cx="152" cy="20" r="10" fill="#052e16" stroke="#34d399" strokeWidth="1.8" />
          <text x="152" y="23.5" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontWeight="800">A</text>
        </>
      )}
      {/* Voltmeter glyph */}
      {ml.wiring === 'voltmeter_series_fault' ? (
        <>
          <circle cx="144" cy="86" r="11" fill="#450a0a" stroke="#ef4444" strokeWidth="2" />
          <text x="144" y="89.5" textAnchor="middle" fill="#fecaca" fontSize="10" fontWeight="800">V</text>
        </>
      ) : (
        <>
          <path d="M 244 26 H 290 V 78 H 244" fill="none" stroke="#7dd3fc" strokeWidth="1.5" strokeDasharray="3 2" />
          <circle cx="290" cy="52" r="10" fill="#082f49" stroke="#38bdf8" strokeWidth="1.8" />
          <text x="290" y="55.5" textAnchor="middle" fill="#bae6fd" fontSize="9.5" fontWeight="800">V</text>
        </>
      )}
      <text x="112" y="60" textAnchor="middle" fill={ml.faultSeverity === 'none' ? '#34d399' : '#fbbf24'} fontSize="8" fontFamily="monospace">
        {ml.wiring === 'correct'
          ? `A: ${ml.measuredCurrentA.toFixed(2)}A · V: ${ml.measuredV2V.toFixed(2)}V`
          : ml.wiring === 'ammeter_parallel_fault'
            ? 'FAULT: Ammeter shorts R₂!'
            : 'FAULT: Voltmeter blocks loop!'}
      </text>
    </svg>
  );
}

function QuantitativeGraph1A({
  params,
  result,
}: {
  params: Compound115Params;
  result: Compound115Result;
}) {
  const W = 312;
  const H = 148;
  const padL = 40;
  const padR = 14;
  const padT = 20;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  if (params.mode === 'series_parallel') {
    const sp = result.seriesParallel;
    const xMin = 2;
    const xMax = 24;
    const serPts: Array<{ x: number; y: number }> = [];
    const parPts: Array<{ x: number; y: number }> = [];
    let maxY = 12;

    for (let k = 0; k <= 36; k++) {
      const r2 = xMin + (k / 36) * (xMax - xMin);
      const rS = params.spCount === 3 ? params.spR1Ohm + r2 + params.spR3Ohm : params.spR1Ohm + r2;
      const rP =
        params.spCount === 3
          ? 1 / (1 / params.spR1Ohm + 1 / r2 + 1 / params.spR3Ohm)
          : (params.spR1Ohm * r2) / (params.spR1Ohm + r2);
      serPts.push({ x: r2, y: rS });
      parPts.push({ x: r2, y: rP });
      if (rS > maxY) maxY = rS;
    }
    maxY *= 1.08;
    const sx = (xv: number) => padL + ((xv - xMin) / (xMax - xMin)) * plotW;
    const sy = (yv: number) => padT + plotH - Math.min(1, yv / maxY) * plotH;
    const dSer = serPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ');
    const dPar = parPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ');

    return (
      <div className="space-y-1">
        <div className="text-[10.5px] font-bold text-sky-300">
          R_eq vs. R₂: Series (Amber) vs. Parallel (Sky)
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
          <path d={dSer} fill="none" stroke="#fbbf24" strokeWidth="2" opacity={sp.kind === 'series' ? 1 : 0.45} />
          <path d={dPar} fill="none" stroke="#38bdf8" strokeWidth="2.2" opacity={sp.kind === 'parallel' ? 1 : 0.45} />
          <circle cx={sx(params.spR2Ohm)} cy={sy(sp.rEqOhm)} r="4.8" fill="#4ade80" stroke="#fff" strokeWidth="1.4" />
          <text x={padL - 4} y={padT + 4} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">{maxY.toFixed(0)}Ω</text>
          <text x={padL + plotW / 2} y={H - 7} textAnchor="middle" fill="#cbd5e1" fontSize="9">R₂ (Ω) · Parallel always &lt; min R</text>
        </svg>
      </div>
    );
  }

  if (params.mode === 'compound_reduction') {
    const c = result.compound;
    const maxI = Math.max(2, c.totalCurrentA * 1.15);
    return (
      <div className="space-y-1">
        <div className="text-[10.5px] font-bold text-sky-300">
          Element Current Distribution (Main vs. Branches)
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
          {c.resistors.map((r, idx) => {
            const cx = padL + 36 + idx * 62;
            const barH = (r.currentA / maxI) * (plotH - 10);
            return (
              <g key={r.id}>
                <rect x={cx - 14} y={padT + plotH - barH} width="28" height={Math.max(2, barH)} rx="3" fill={idx === 0 || idx === 3 ? '#fbbf24' : '#38bdf8'} />
                <text x={cx} y={padT + plotH - barH - 4} textAnchor="middle" fill="#e2e8f0" fontSize="8" fontFamily="monospace">
                  {r.currentA.toFixed(2)}A
                </text>
                <text x={cx} y={H - 8} textAnchor="middle" fill="#cbd5e1" fontSize="9" fontWeight="700">{r.id}</text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  if (params.mode === 'nonideal_battery_wires') {
    const bw = result.batteryWire;
    const iMax = Math.max(2, bw.shortCircuitCurrentMaxA);
    const x1 = padL;
    const y1 = padT + plotH - (bw.emfV / Math.max(24, bw.emfV)) * plotH;
    const x2 = padL + plotW;
    const y2 = padT + plotH;
    const sx = (iVal: number) => padL + Math.min(1, iVal / iMax) * plotW;
    const sy = (vVal: number) => padT + plotH - Math.min(1, vVal / Math.max(24, bw.emfV)) * plotH;

    return (
      <div className="space-y-1">
        <div className="text-[10.5px] font-bold text-sky-300">
          ΔV_terminal vs. Current I (Slope = −r, Intercept = ℰ)
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
          <line x1={x1} y1={sy(bw.emfV)} x2={x2} y2={y2} stroke="#fb923c" strokeWidth="2.2" />
          {params.recordedTerminalPoints.map((pt, idx) => (
            <circle
              key={`${idx}-${pt.loadROhm}`}
              cx={sx(pt.currentA)}
              cy={sy(pt.terminalVoltageV)}
              r="3.2"
              fill="#34d399"
              stroke="#052e16"
              strokeWidth="1"
            />
          ))}
          <circle cx={sx(bw.currentA)} cy={sy(bw.terminalVoltageV)} r="4.8" fill="#38bdf8" stroke="#fff" strokeWidth="1.5" />
          <text x={padL - 4} y={y1 + 4} textAnchor="end" fill="#fbbf24" fontSize="8" fontFamily="monospace">{bw.emfV}V</text>
          <text x={padL + plotW / 2} y={H - 7} textAnchor="middle" fill="#cbd5e1" fontSize="9">
            Battery Current I (A) · Short limit {bw.shortCircuitCurrentMaxA.toFixed(1)} A
          </text>
        </svg>
      </div>
    );
  }

  // meters_lab: Voltmeter % Error vs Voltmeter Resistance R_V
  const ml = result.meters;
  const xMin = 5;
  const xMax = 120;
  const pts: Array<{ x: number; y: number }> = [];
  for (let k = 0; k <= 36; k++) {
    const rv = xMin + (k / 36) * (xMax - xMin);
    const r2eff = (ml.r2Ohm * rv) / (ml.r2Ohm + rv);
    const vMeas = (ml.emfV * r2eff) / (ml.r1Ohm + ml.effectiveAmmeterROhm + r2eff);
    const absErrPct = Math.abs(((vMeas - ml.trueV2V) / ml.trueV2V) * 100);
    pts.push({ x: rv, y: absErrPct });
  }
  const sx = (xv: number) => padL + ((xv - xMin) / (xMax - xMin)) * plotW;
  const sy = (yv: number) => padT + plotH - Math.min(1, yv / 60) * plotH;
  const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ');

  return (
    <div className="space-y-1">
      <div className="text-[10.5px] font-bold text-sky-300">
        Voltmeter Loading Error % vs. R_V (Goal: R_V ≫ R₂)
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
        <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
        <path d={d} fill="none" stroke="#fbbf24" strokeWidth="2.2" />
        {Number.isFinite(ml.effectiveVoltmeterROhm) && ml.effectiveVoltmeterROhm <= xMax && (
          <circle
            cx={sx(ml.effectiveVoltmeterROhm)}
            cy={sy(Math.min(60, Math.abs(ml.voltageErrorPct)))}
            r="4.5"
            fill="#38bdf8"
            stroke="#fff"
            strokeWidth="1.4"
          />
        )}
        <text x={padL - 4} y={padT + 4} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">60%</text>
        <text x={padL + plotW / 2} y={H - 7} textAnchor="middle" fill="#cbd5e1" fontSize="9">Voltmeter Resistance R_V (Ω)</text>
      </svg>
    </div>
  );
}

export function Compound115AnalysisPanel({
  params,
  result,
  onApplyPreset,
}: Compound115AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<Compound115SkillTab>('1A');
  const [answers2A, setAnswers2A] = useState<Record<string, number>>({});
  const [answers2C, setAnswers2C] = useState<Record<string, number>>({});
  const [claimAnswers, setClaimAnswers] = useState<Record<string, 'Supported' | 'Refuted'>>({});

  const deriv2A = useMemo(() => buildSkill2ADerivation(params, result), [params, result]);
  const matrix2C = useMemo(() => buildSkill2CMatrix(params, result), [params, result]);

  const tabs: Array<{ id: Compound115SkillTab; label: string; icon: React.ReactNode }> = [
    { id: '1A', label: '1.A', icon: <Activity className="w-3 h-3" /> },
    { id: '2A', label: '2.A', icon: <Sigma className="w-3 h-3" /> },
    { id: '2C', label: '2.C', icon: <GitCompare className="w-3 h-3" /> },
    { id: '3C', label: '3.C', icon: <Scale className="w-3 h-3" /> },
  ];

  const activeTableRows = useMemo(() => {
    if (params.mode === 'series_parallel') return result.seriesParallel.resistors;
    if (params.mode === 'compound_reduction') return result.compound.resistors;
    return null;
  }, [params.mode, result]);

  return (
    <aside
      aria-label="Topic 11.5 AP Skills Analysis Panel"
      className="fixed right-4 top-[68px] bottom-14 w-[352px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden text-slate-100"
    >
      <div className="px-3.5 pt-3 pb-2.5 border-b border-sky-500/20 bg-[var(--surface-elevated)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
            AP Physics C · Topic 11.5 Skills
          </span>
          <span className="text-[10px] font-semibold text-slate-400">LO 11.5.A–C</span>
        </div>

        <div className="grid grid-cols-4 gap-1">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-bold transition-colors border ${
                  active
                    ? 'bg-sky-500/25 text-sky-200 border-sky-400/60'
                    : 'bg-slate-900/70 text-slate-400 border-slate-700/60 hover:text-slate-200 hover:border-slate-500'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 custom-scrollbar">
        {/* SKILL 1.A */}
        {activeTab === '1A' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">1.A · Schematics, Tables &amp; Graphs</h3>
              <span className="text-[10px] text-amber-300 font-semibold">VIRP Table</span>
            </div>

            <CircuitSchematic1A params={params} result={result} />

            {activeTableRows && (
              <div className="rounded-lg border border-sky-500/20 bg-slate-950/75 overflow-hidden">
                <table className="w-full text-[10.5px] font-mono">
                  <thead>
                    <tr className="bg-sky-950/50 border-b border-sky-500/20 text-sky-300 font-sans">
                      <th className="py-1 px-2 text-left">Elem</th>
                      <th className="py-1 px-1.5 text-right">R (Ω)</th>
                      <th className="py-1 px-1.5 text-right">I (A)</th>
                      <th className="py-1 px-2 text-right">ΔV (V)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {activeTableRows.map((row) => (
                      <tr key={row.id}>
                        <td className="py-1 px-2 font-sans text-slate-200">{row.id}</td>
                        <td className="py-1 px-1.5 text-right text-amber-300">{row.resistanceOhm.toFixed(1)}</td>
                        <td className="py-1 px-1.5 text-right text-emerald-300">{row.currentA.toFixed(2)}</td>
                        <td className="py-1 px-2 text-right text-sky-200">{row.deltaVV.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {params.mode === 'nonideal_battery_wires' && (
              <div className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-1 font-mono text-[10.5px]">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Terminal ΔV = ℰ − Ir:</span>
                  <span className="text-amber-300 font-bold">{result.batteryWire.terminalVoltageV.toFixed(2)} V</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Wire Drop I R_w:</span>
                  <span className="text-orange-300">{result.batteryWire.wireDropV.toFixed(2)} V ({result.batteryWire.wireFractionPct.toFixed(1)}%)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Load Voltage ΔV_L:</span>
                  <span className="text-sky-200">{result.batteryWire.loadVoltageV.toFixed(2)} V</span>
                </div>
              </div>
            )}

            {params.mode === 'meters_lab' && (
              <div className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-1 font-mono text-[10.5px]">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Ammeter ({result.meters.currentErrorPct.toFixed(1)}%):</span>
                  <span className="text-emerald-300 font-bold">{result.meters.measuredCurrentA.toFixed(3)} A</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">Voltmeter ({result.meters.voltageErrorPct.toFixed(1)}%):</span>
                  <span className="text-sky-300 font-bold">{result.meters.measuredV2V.toFixed(2)} V</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-sans">True Ideal Ref:</span>
                  <span className="text-slate-300">{result.meters.trueCurrentA.toFixed(3)} A · {result.meters.trueV2V.toFixed(2)} V</span>
                </div>
              </div>
            )}

            <QuantitativeGraph1A params={params} result={result} />
          </div>
        )}

        {/* SKILL 2.A: Symbolic Derivation */}
        {activeTab === '2A' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">2.A · Symbolic Derivation Pathway</h3>
              <span className="text-[10px] text-amber-300 font-semibold">Algebraic</span>
            </div>

            <div className="rounded-lg border border-sky-500/25 bg-slate-950/80 p-2.5 space-y-2">
              <div className="text-[11px] font-bold text-amber-300">{deriv2A.title}</div>
              <div className="text-[10.5px] font-mono text-sky-200 bg-sky-950/45 border border-sky-500/25 rounded px-2 py-1">
                {deriv2A.finalExpression}
              </div>
              <div className="space-y-1.5">
                {deriv2A.steps.map((st) => (
                  <div key={st.stepNumber} className="rounded-md bg-slate-900/90 border border-slate-800 px-2.5 py-1.5 text-[10.5px]">
                    <div className="font-bold text-sky-300">
                      {st.stepNumber}. {st.title}
                    </div>
                    <div className="font-mono text-amber-200 mt-0.5">{st.symbolic}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{st.meaning}</div>
                  </div>
                ))}
              </div>
              <div className="text-[10px] font-mono text-emerald-300 bg-emerald-950/35 border border-emerald-500/25 rounded px-2 py-1">
                Live Check: {deriv2A.numericalCheck}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
                2.A Symbolic Practice
              </div>
              {SKILL_2A_QUESTIONS.map((q, idx) => {
                const chosen = answers2A[q.id];
                const answered = chosen !== undefined;
                const correct = answered && chosen === q.correctIndex;
                return (
                  <div key={q.id} className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-sky-400">Derivation {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => onApplyPreset(q.preset)}
                        className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-[10px] font-bold text-sky-200"
                      >
                        Load in 3D
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-200 leading-snug">{q.prompt}</p>
                    <div className="space-y-1">
                      {q.choices.map((c, ci) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAnswers2A((prev) => ({ ...prev, [q.id]: ci }))}
                          className={`w-full px-2 py-1.5 rounded text-[10px] font-mono border text-left transition-colors ${
                            chosen === ci
                              ? ci === q.correctIndex
                                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                                : 'bg-rose-500/25 border-rose-400 text-rose-200'
                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                    {answered && (
                      <div
                        className={`rounded-md p-2 text-[10.5px] leading-snug border ${
                          correct
                            ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                            : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                        }`}
                      >
                        <div className="flex items-center gap-1 font-bold mb-0.5">
                          {correct ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                          <span>{correct ? 'Derived Correctly!' : 'Trace the Algebra:'}</span>
                        </div>
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SKILL 2.C: Compare Scenarios */}
        {activeTab === '2C' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">2.C · Compare Scenarios</h3>
              <span className="text-[10px] text-amber-300 font-semibold">Side-by-Side</span>
            </div>

            <div className="rounded-lg border border-sky-500/25 bg-slate-950/80 overflow-hidden">
              <table className="w-full text-[10.5px]">
                <thead>
                  <tr className="bg-sky-950/55 border-b border-sky-500/20 text-sky-300 text-left">
                    <th className="py-1.5 px-2">Quantity</th>
                    <th className="py-1.5 px-1.5">{matrix2C.headerA}</th>
                    <th className="py-1.5 px-1.5">{matrix2C.headerB}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {matrix2C.rows.map((row) => (
                    <tr key={row.quantity}>
                      <td className="py-1.5 px-2 text-slate-300 font-semibold">
                        <div>{row.quantity}</div>
                        <div className="text-[9.5px] text-amber-300/90 font-normal">{row.takeaway}</div>
                      </td>
                      <td className="py-1.5 px-1.5 font-mono text-slate-200">{row.scenarioA}</td>
                      <td className="py-1.5 px-1.5 font-mono text-sky-200">{row.scenarioB}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-2">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
                2.C Comparison Challenges
              </div>
              {SKILL_2C_CHALLENGES.map((ch, idx) => {
                const chosen = answers2C[ch.id];
                const answered = chosen !== undefined;
                const correct = answered && chosen === ch.correctIndex;
                return (
                  <div key={ch.id} className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-sky-400">Comparison {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => onApplyPreset(ch.preset)}
                        className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-[10px] font-bold text-sky-200"
                      >
                        Test in 3D
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-200 leading-snug">{ch.prompt}</p>
                    <div className="space-y-1">
                      {ch.choices.map((c, ci) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAnswers2C((prev) => ({ ...prev, [ch.id]: ci }))}
                          className={`w-full px-2 py-1.5 rounded text-[10.5px] border text-left transition-colors ${
                            chosen === ci
                              ? ci === ch.correctIndex
                                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                                : 'bg-rose-500/25 border-rose-400 text-rose-200'
                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                    {answered && (
                      <div
                        className={`rounded-md p-2 text-[10.5px] leading-snug border ${
                          correct
                            ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                            : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                        }`}
                      >
                        <div className="flex items-center gap-1 font-bold mb-0.5">
                          {correct ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                          <span>{correct ? 'Correct Comparison!' : 'Compare Carefully:'}</span>
                        </div>
                        {ch.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SKILL 3.C: Justify / Support Claim with Evidence */}
        {activeTab === '3C' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">3.C · Justify Claims with Evidence</h3>
              <span className="text-[10px] text-amber-300 font-semibold">Principles &amp; Data</span>
            </div>

            {SKILL_3C_CLAIMS.map((cl) => {
              const userChoice = claimAnswers[cl.id];
              const answered = userChoice !== undefined;
              const isCorrect = answered && userChoice === cl.verdict;
              return (
                <div key={cl.id} className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-sky-400">{cl.cedRef}</span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(cl.preset)}
                      className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-[10px] font-bold text-sky-200"
                    >
                      Verify in 3D
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-200 leading-snug italic">&ldquo;{cl.claim}&rdquo;</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setClaimAnswers((prev) => ({ ...prev, [cl.id]: 'Supported' }))}
                      className={`py-1.5 rounded-md text-[11px] font-bold border transition-colors ${
                        userChoice === 'Supported'
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      Supported
                    </button>
                    <button
                      type="button"
                      onClick={() => setClaimAnswers((prev) => ({ ...prev, [cl.id]: 'Refuted' }))}
                      className={`py-1.5 rounded-md text-[11px] font-bold border transition-colors ${
                        userChoice === 'Refuted'
                          ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      Refuted
                    </button>
                  </div>
                  {answered && (
                    <div
                      className={`rounded-md p-2 text-[10.5px] leading-snug border ${
                        isCorrect
                          ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                          : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                      }`}
                    >
                      <div className="flex items-center gap-1 font-bold mb-0.5">
                        {isCorrect ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                        <span>{isCorrect ? 'Evidence Verified!' : 'Check Circuit Evidence:'}</span>
                      </div>
                      {cl.evidenceExplanation}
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
