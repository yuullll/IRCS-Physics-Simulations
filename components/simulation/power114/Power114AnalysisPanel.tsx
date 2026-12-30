'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  Calculator,
  CheckCircle2,
  GitCompare,
  Scale,
  XCircle,
} from 'lucide-react';
import {
  GRAVITY_G,
  SKILL_2B_QUESTIONS,
  SKILL_2C_CHALLENGES,
  SKILL_3B_CLAIMS,
  buildSkill2BPathway,
  buildSkill2CMatrix,
  formatEnergyJ,
  formatPowerW,
  type Power114Params,
  type Power114Result,
  type Power114SkillTab,
} from '@/lib/physics/electric-power-11-4';

export interface Power114AnalysisPanelProps {
  params: Power114Params;
  result: Power114Result;
  onApplyPreset: (preset: Partial<Power114Params>) => void;
}

/**
 * Skill 1.A — Live SVG Circuit Schematic reflecting the active 11.4 mode & values.
 */
function CircuitSchematic1A({
  params,
  result,
}: {
  params: Power114Params;
  result: Power114Result;
}) {
  if (params.mode === 'single_element') {
    const s = result.single;
    const isConstV = s.constraint === 'constant_v';
    return (
      <svg viewBox="0 0 312 108" className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
        {/* Outer loop */}
        <path
          d="M 48 34 V 18 H 264 V 88 H 48 V 72"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="2"
        />
        {/* Source on left */}
        {isConstV ? (
          <>
            <line x1="34" y1="45" x2="62" y2="45" stroke="#fbbf24" strokeWidth="2.6" />
            <line x1="41" y1="56" x2="55" y2="56" stroke="#94a3b8" strokeWidth="2" />
            <line x1="48" y1="34" x2="48" y2="45" stroke="#38bdf8" strokeWidth="2" />
            <line x1="48" y1="56" x2="48" y2="72" stroke="#38bdf8" strokeWidth="2" />
            <text x="16" y="42" fill="#fbbf24" fontSize="9.5" fontWeight="700">+</text>
            <text x="14" y="64" fill="#94a3b8" fontSize="9" fontWeight="700">ΔV</text>
          </>
        ) : (
          <>
            <circle cx="48" cy="53" r="14" fill="#0f172a" stroke="#a78bfa" strokeWidth="2" />
            <line x1="48" y1="62" x2="48" y2="44" stroke="#a78bfa" strokeWidth="2" />
            <polygon points="44,47 52,47 48,40" fill="#a78bfa" />
            <text x="8" y="56" fill="#c4b5fd" fontSize="9" fontWeight="700">I₀</text>
          </>
        )}
        {/* Ammeter on top left */}
        <circle cx="110" cy="18" r="10" fill="#06201a" stroke="#34d399" strokeWidth="1.8" />
        <text x="110" y="21.5" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontWeight="700">A</text>
        {/* Lightbulb symbol on right */}
        <circle cx="264" cy="53" r="15" fill="#1e1b0a" stroke="#fbbf24" strokeWidth="2" />
        <line x1="254" y1="43" x2="274" y2="63" stroke="#fde047" strokeWidth="1.8" />
        <line x1="274" y1="43" x2="254" y2="63" stroke="#fde047" strokeWidth="1.8" />
        {/* Parallel Voltmeter across bulb */}
        <path d="M 264 26 H 214 V 80 H 264" fill="none" stroke="#64748b" strokeWidth="1.3" strokeDasharray="3 2" />
        <circle cx="214" cy="53" r="10" fill="#091529" stroke="#38bdf8" strokeWidth="1.6" />
        <text x="214" y="56.5" textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontWeight="700">V</text>
        {/* Live values */}
        <text x="156" y="13" textAnchor="middle" fill="#fbbf24" fontSize="8.8" fontFamily="monospace">
          I = {s.currentA.toFixed(2)} A →
        </text>
        <text x="156" y="56" textAnchor="middle" fill="#fde047" fontSize="10" fontWeight="700" fontFamily="monospace">
          P = {formatPowerW(s.powerW)}
        </text>
        <text x="156" y="70" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
          R = {s.resistanceOhm.toFixed(1)} Ω · ΔV = {s.deltaVV.toFixed(1)} V
        </text>
      </svg>
    );
  }

  if (params.mode === 'bulb_brightness') {
    const a = result.bulbs.active;
    if (params.bulbTopology === 'series') {
      const [b1, b2] = a.bulbs;
      return (
        <svg viewBox="0 0 312 108" className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <path d="M 42 40 V 20 H 274 V 88 H 42 V 64" fill="none" stroke="#38bdf8" strokeWidth="2" />
          <line x1="28" y1="44" x2="56" y2="44" stroke="#fbbf24" strokeWidth="2.5" />
          <line x1="35" y1="54" x2="49" y2="54" stroke="#94a3b8" strokeWidth="2" />
          <text x="13" y="52" fill="#fbbf24" fontSize="8.5" fontFamily="monospace">{params.bulbEmfV}V</text>
          {/* Bulb 1 */}
          <circle cx="122" cy="20" r="12" fill="#1e1b0a" stroke="#fbbf24" strokeWidth="2" />
          <line x1="114" y1="12" x2="130" y2="28" stroke="#fde047" strokeWidth="1.6" />
          <line x1="130" y1="12" x2="114" y2="28" stroke="#fde047" strokeWidth="1.6" />
          <text x="122" y="45" textAnchor="middle" fill="#fde047" fontSize="8.5" fontFamily="monospace">
            B1 ({b1.resistanceOhm}Ω)
          </text>
          <text x="122" y="56" textAnchor="middle" fill="#38bdf8" fontSize="8.5" fontFamily="monospace">
            {b1.powerW.toFixed(1)} W
          </text>
          {/* Bulb 2 */}
          <circle cx="218" cy="20" r="12" fill="#1e1b0a" stroke="#38bdf8" strokeWidth="2" />
          <line x1="210" y1="12" x2="226" y2="28" stroke="#7dd3fc" strokeWidth="1.6" />
          <line x1="226" y1="12" x2="210" y2="28" stroke="#7dd3fc" strokeWidth="1.6" />
          <text x="218" y="45" textAnchor="middle" fill="#7dd3fc" fontSize="8.5" fontFamily="monospace">
            B2 ({b2.resistanceOhm}Ω)
          </text>
          <text x="218" y="56" textAnchor="middle" fill="#38bdf8" fontSize="8.5" fontFamily="monospace">
            {b2.powerW.toFixed(1)} W
          </text>
          <text x="158" y="79" textAnchor="middle" fill="#fbbf24" fontSize="8.8" fontFamily="monospace">
            SERIES (Same I = {a.totalCurrentA.toFixed(2)} A) → P = I²R
          </text>
        </svg>
      );
    }

    if (params.bulbTopology === 'parallel') {
      const [b1, b2] = a.bulbs;
      return (
        <svg viewBox="0 0 312 108" className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <path d="M 40 42 V 20 H 254 V 88 H 40 V 62" fill="none" stroke="#38bdf8" strokeWidth="2" />
          <line x1="158" y1="20" x2="158" y2="88" stroke="#38bdf8" strokeWidth="2" />
          <line x1="26" y1="45" x2="54" y2="45" stroke="#fbbf24" strokeWidth="2.5" />
          <line x1="33" y1="55" x2="47" y2="55" stroke="#94a3b8" strokeWidth="2" />
          <text x="10" y="53" fill="#fbbf24" fontSize="8.5" fontFamily="monospace">{params.bulbEmfV}V</text>
          {/* Branch 1 bulb */}
          <circle cx="158" cy="54" r="12" fill="#1e1b0a" stroke="#fbbf24" strokeWidth="2" />
          <line x1="150" y1="46" x2="166" y2="62" stroke="#fde047" strokeWidth="1.6" />
          <line x1="166" y1="46" x2="150" y2="62" stroke="#fde047" strokeWidth="1.6" />
          <text x="112" y="51" textAnchor="middle" fill="#fde047" fontSize="8.3" fontFamily="monospace">B1: {b1.resistanceOhm}Ω</text>
          <text x="112" y="63" textAnchor="middle" fill="#fbbf24" fontSize="8.3" fontFamily="monospace">{b1.powerW.toFixed(1)}W</text>
          {/* Branch 2 bulb */}
          <circle cx="254" cy="54" r="12" fill="#1e1b0a" stroke="#38bdf8" strokeWidth="2" />
          <line x1="246" y1="46" x2="262" y2="62" stroke="#7dd3fc" strokeWidth="1.6" />
          <line x1="262" y1="46" x2="246" y2="62" stroke="#7dd3fc" strokeWidth="1.6" />
          <text x="208" y="51" textAnchor="middle" fill="#7dd3fc" fontSize="8.3" fontFamily="monospace">B2: {b2.resistanceOhm}Ω</text>
          <text x="208" y="63" textAnchor="middle" fill="#38bdf8" fontSize="8.3" fontFamily="monospace">{b2.powerW.toFixed(1)}W</text>
          <text x="156" y="13" textAnchor="middle" fill="#38bdf8" fontSize="8.6" fontFamily="monospace">
            PARALLEL (Same ΔV = {params.bulbEmfV} V) → P = ΔV²/R
          </text>
        </svg>
      );
    }

    const [b1, b2, b3] = a.bulbs;
    return (
      <svg viewBox="0 0 312 108" className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
        <path d="M 34 42 V 20 H 264 V 88 H 34 V 62" fill="none" stroke="#38bdf8" strokeWidth="2" />
        <line x1="176" y1="20" x2="176" y2="88" stroke="#38bdf8" strokeWidth="2" />
        <line x1="22" y1="45" x2="46" y2="45" stroke="#fbbf24" strokeWidth="2.5" />
        <line x1="28" y1="55" x2="40" y2="55" stroke="#94a3b8" strokeWidth="2" />
        {/* Main series Bulb 1 */}
        <circle cx="104" cy="20" r="11" fill="#1e1b0a" stroke="#fbbf24" strokeWidth="2" />
        <line x1="97" y1="13" x2="111" y2="27" stroke="#fde047" strokeWidth="1.5" />
        <line x1="111" y1="13" x2="97" y2="27" stroke="#fde047" strokeWidth="1.5" />
        <text x="104" y="43" textAnchor="middle" fill="#fde047" fontSize="8.2" fontFamily="monospace">B1 {b1.powerW.toFixed(1)}W</text>
        {/* Parallel Bulb 2 */}
        <circle cx="176" cy="54" r="11" fill="#1e1b0a" stroke="#38bdf8" strokeWidth="2" />
        <line x1="169" y1="47" x2="183" y2="61" stroke="#7dd3fc" strokeWidth="1.5" />
        <line x1="183" y1="47" x2="169" y2="61" stroke="#7dd3fc" strokeWidth="1.5" />
        <text x="135" y="60" textAnchor="middle" fill="#7dd3fc" fontSize="8.2" fontFamily="monospace">B2 {b2.powerW.toFixed(1)}W</text>
        {/* Switch + Parallel Bulb 3 */}
        <circle cx="264" cy="60" r="11" fill="#1e1b0a" stroke={params.branch3Closed ? '#4ade80' : '#64748b'} strokeWidth="2" />
        <line x1="257" y1="53" x2="271" y2="67" stroke={params.branch3Closed ? '#86efac' : '#475569'} strokeWidth="1.5" />
        <line x1="271" y1="53" x2="257" y2="67" stroke={params.branch3Closed ? '#86efac' : '#475569'} strokeWidth="1.5" />
        {/* Switch indicator on top right branch */}
        <rect x="210" y="13" width="38" height="14" rx="3" fill={params.branch3Closed ? '#052e16' : '#4c0519'} stroke={params.branch3Closed ? '#4ade80' : '#fb7185'} strokeWidth="1.3" />
        <text x="229" y="23" textAnchor="middle" fill={params.branch3Closed ? '#86efac' : '#fda4af'} fontSize="8" fontWeight="700">
          {params.branch3Closed ? 'S: ON' : 'S: OFF'}
        </text>
        <text x="222" y="64" textAnchor="middle" fill={params.branch3Closed ? '#86efac' : '#94a3b8'} fontSize="8.2" fontFamily="monospace">
          B3 {b3.powerW.toFixed(1)}W
        </text>
        <text x="102" y="79" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
          I₁ = {a.totalCurrentA.toFixed(2)} A
        </text>
      </svg>
    );
  }

  if (params.mode === 'mech_elec_transfer') {
    const m = result.mechElec;
    const isMotor = m.direction === 'motor_hoist';
    return (
      <svg viewBox="0 0 312 108" className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
        <path d="M 46 38 V 22 H 188 V 86 H 46 V 68" fill="none" stroke="#38bdf8" strokeWidth="2" />
        {isMotor ? (
          <>
            <line x1="32" y1="44" x2="60" y2="44" stroke="#fbbf24" strokeWidth="2.5" />
            <line x1="39" y1="54" x2="53" y2="54" stroke="#94a3b8" strokeWidth="2" />
            <text x="14" y="53" fill="#fbbf24" fontSize="8.5" fontFamily="monospace">{params.motorEmfV}V</text>
          </>
        ) : (
          <>
            <circle cx="46" cy="53" r="13" fill="#1e1b0a" stroke="#fbbf24" strokeWidth="2" />
            <line x1="38" y1="45" x2="54" y2="61" stroke="#fde047" strokeWidth="1.6" />
            <line x1="54" y1="45" x2="38" y2="61" stroke="#fde047" strokeWidth="1.6" />
            <text x="16" y="56" fill="#fde047" fontSize="8.2" fontFamily="monospace">R_L</text>
          </>
        )}
        {/* Armature resistor R_arm */}
        <path d="M 88 22 L 94 15 L 102 29 L 110 15 L 118 29 L 126 15 L 132 22" fill="none" stroke="#fb923c" strokeWidth="2" />
        <text x="110" y="42" textAnchor="middle" fill="#fdba74" fontSize="8" fontFamily="monospace">
          R_arm={params.armatureROhm}Ω ({m.powerThermalW.toFixed(1)}W)
        </text>
        {/* Motor / Generator circle */}
        <circle cx="188" cy="54" r="16" fill="#0f2544" stroke={m.isStalled ? '#f87171' : '#38bdf8'} strokeWidth="2.2" />
        <text x="188" y="58" textAnchor="middle" fill="#e0f2fe" fontSize="11" fontWeight="800">
          {isMotor ? 'M' : 'G'}
        </text>
        {/* Mechanical shaft & hanging mass */}
        <line x1="204" y1="54" x2="254" y2="54" stroke="#94a3b8" strokeWidth="2.2" strokeDasharray="4 2" />
        <circle cx="258" cy="54" r="7" fill="none" stroke="#cbd5e1" strokeWidth="1.8" />
        <line x1="265" y1="54" x2="265" y2="74" stroke="#e2e8f0" strokeWidth="1.8" />
        <rect x="252" y="74" width="26" height="20" rx="3" fill="#065f46" stroke="#34d399" strokeWidth="1.8" />
        <text x="265" y="87" textAnchor="middle" fill="#a7f3d0" fontSize="8.5" fontWeight="700">{params.loadMassKg}kg</text>
        <text x="258" y="34" textAnchor="middle" fill="#34d399" fontSize="8.2" fontFamily="monospace">
          {m.isStalled ? 'STALL v=0' : `${isMotor ? '↑' : '↓'} ${m.speedMs.toFixed(2)}m/s`}
        </text>
        <text x="112" y="79" textAnchor="middle" fill="#7dd3fc" fontSize="8.2" fontFamily="monospace">
          {isMotor ? 'Iε = mgv + I²R_arm' : 'mgv = I²R_L + I²R_arm'}
        </text>
      </svg>
    );
  }

  // real_battery
  const rb = result.realBattery;
  return (
    <svg viewBox="0 0 312 108" className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
      {/* Dashed Real Battery box */}
      <rect x="22" y="16" width="122" height="76" rx="7" fill="#0b1830" stroke="#fb923c" strokeWidth="1.5" strokeDasharray="4 3" />
      <text x="83" y="86" textAnchor="middle" fill="#fdba74" fontSize="7.8" fontWeight="700">REAL BATTERY (ΔV_term={rb.terminalVoltageV.toFixed(1)}V)</text>
      {/* Loop wires */}
      <path d="M 48 40 V 32 H 84 M 126 32 H 254 V 72 H 48 V 58" fill="none" stroke="#38bdf8" strokeWidth="2" />
      {/* EMF */}
      <line x1="36" y1="42" x2="60" y2="42" stroke="#fbbf24" strokeWidth="2.4" />
      <line x1="42" y1="52" x2="54" y2="52" stroke="#94a3b8" strokeWidth="2" />
      <text x="36" y="68" fill="#fbbf24" fontSize="8.5" fontFamily="monospace">ε={rb.emfV}V</text>
      {/* Internal resistor r */}
      <path d="M 84 32 L 89 25 L 96 39 L 103 25 L 110 39 L 117 25 L 126 32" fill="none" stroke="#f87171" strokeWidth="2" />
      <text x="105" y="54" textAnchor="middle" fill="#fca5a5" fontSize="8" fontFamily="monospace">r={rb.internalROhm}Ω</text>
      <text x="105" y="64" textAnchor="middle" fill="#f87171" fontSize="7.8" fontFamily="monospace">{rb.powerInternalW.toFixed(1)}W</text>
      {/* External Load Bulb */}
      <circle cx="254" cy="52" r="14" fill="#1e1b0a" stroke={rb.isMatchedLoad ? '#fde047' : '#fbbf24'} strokeWidth="2.2" />
      <line x1="245" y1="43" x2="263" y2="61" stroke="#fde047" strokeWidth="1.7" />
      <line x1="263" y1="43" x2="245" y2="61" stroke="#fde047" strokeWidth="1.7" />
      <text x="200" y="48" textAnchor="middle" fill="#fde047" fontSize="8.5" fontFamily="monospace">R_L={rb.loadROhm.toFixed(1)}Ω</text>
      <text x="200" y="60" textAnchor="middle" fill="#fbbf24" fontSize="8.8" fontWeight="700" fontFamily="monospace">P_L={rb.powerLoadW.toFixed(1)}W</text>
    </svg>
  );
}

/**
 * Skill 1.A — Live Quantitative SVG Graph tailored to active 11.4 mode.
 */
function QuantitativePowerChart1A({
  params,
  result,
}: {
  params: Power114Params;
  result: Power114Result;
}) {
  const [singleAxis, setSingleAxis] = useState<'drive' | 'resistance'>('drive');
  const W = 312;
  const H = 152;
  const padL = 38;
  const padR = 14;
  const padT = 20;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  if (params.mode === 'single_element') {
    const s = result.single;
    const isConstV = s.constraint === 'constant_v';
    const xMin = singleAxis === 'drive' ? 0 : 2;
    const xMax = singleAxis === 'drive' ? (isConstV ? 24 : 6) : 30;
    const pts: Array<{ x: number; y: number }> = [];
    let maxY = 10;

    for (let k = 0; k <= 40; k++) {
      const x = xMin + (k / 40) * (xMax - xMin);
      let y = 0;
      if (singleAxis === 'drive') {
        y = isConstV ? (x * x) / s.resistanceOhm : x * x * s.resistanceOhm;
      } else {
        y = isConstV ? (s.deltaVV * s.deltaVV) / x : s.currentA * s.currentA * x;
      }
      pts.push({ x, y });
      if (y > maxY) maxY = y;
    }
    maxY = Math.max(maxY * 1.08, s.powerW * 1.15);

    const sx = (xv: number) => padL + ((xv - xMin) / (xMax - xMin)) * plotW;
    const sy = (yv: number) => padT + plotH - Math.min(1, yv / maxY) * plotH;
    const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ');
    const curX = singleAxis === 'drive' ? (isConstV ? s.deltaVV : s.currentA) : s.resistanceOhm;

    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-bold text-sky-300">
            {singleAxis === 'drive'
              ? isConstV
                ? 'P vs. ΔV (Parabola ∝ ΔV²)'
                : 'P vs. I (Parabola ∝ I²)'
              : isConstV
                ? 'P vs. R at Fixed ΔV (∝ 1/R)'
                : 'P vs. R at Fixed I (Linear ∝ R)'}
          </span>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setSingleAxis('drive')}
              className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold border ${
                singleAxis === 'drive'
                  ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              {isConstV ? 'P(ΔV)' : 'P(I)'}
            </button>
            <button
              type="button"
              onClick={() => setSingleAxis('resistance')}
              className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold border ${
                singleAxis === 'resistance'
                  ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              P(R)
            </button>
          </div>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
          <path d={d} fill="none" stroke="#fbbf24" strokeWidth="2.2" />
          {/* Recorded experimental points */}
          {params.recordedPoints.map((pt, idx) => {
            const px = singleAxis === 'drive' ? (isConstV ? pt.deltaVV : pt.currentA) : pt.resistanceOhm;
            if (px < xMin || px > xMax) return null;
            return (
              <circle
                key={`${idx}-${pt.powerW}`}
                cx={sx(px)}
                cy={sy(pt.powerW)}
                r="3.2"
                fill="#34d399"
                stroke="#064e3b"
                strokeWidth="1"
              />
            );
          })}
          <circle cx={sx(curX)} cy={sy(s.powerW)} r="4.8" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.5" />
          <text x={padL - 4} y={padT + 4} textAnchor="end" fill="#94a3b8" fontSize="8.2" fontFamily="monospace">
            {maxY.toFixed(0)}W
          </text>
          <text x={padL + plotW / 2} y={H - 7} textAnchor="middle" fill="#cbd5e1" fontSize="9">
            {singleAxis === 'drive' ? (isConstV ? 'Potential Difference ΔV (V)' : 'Current I (A)') : 'Resistance R (Ω)'}
          </text>
          <text x={padL + 6} y={padT + 10} fill="#38bdf8" fontSize="8.5" fontFamily="monospace">
            Live: ({curX.toFixed(1)}, {s.powerW.toFixed(1)} W)
          </text>
        </svg>
      </div>
    );
  }

  if (params.mode === 'bulb_brightness') {
    // Compare P1 and P2 across R2 = 2..24 Ω in active Series or Parallel mode (or show B1, B2, B3 bar chart in combo)
    if (params.bulbTopology === 'three_bulb_combo') {
      const closed = result.bulbs.comboClosedCounterpart;
      const open = result.bulbs.comboOpenCounterpart;
      const maxP = Math.max(
        10,
        ...closed.bulbs.map((b) => b.powerW),
        ...open.bulbs.map((b) => b.powerW),
      );
      return (
        <div className="space-y-1.5">
          <div className="text-[10.5px] font-bold text-sky-300">
            Switch Effect Chart: Closed (Amber) vs. Open (Sky)
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
            <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
            {[0, 1, 2].map((i) => {
              const cx = padL + 42 + i * 86;
              const hClosed = (closed.bulbs[i].powerW / maxP) * (plotH - 12);
              const hOpen = (open.bulbs[i].powerW / maxP) * (plotH - 12);
              return (
                <g key={i}>
                  <rect x={cx - 22} y={padT + plotH - hClosed} width="18" height={Math.max(2, hClosed)} rx="2" fill="#f59e0b" opacity="0.88" />
                  <rect x={cx + 2} y={padT + plotH - hOpen} width="18" height={Math.max(2, hOpen)} rx="2" fill="#38bdf8" opacity="0.88" />
                  <text x={cx} y={H - 8} textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="700">
                    B{i + 1}
                  </text>
                </g>
              );
            })}
            <text x={padL} y={13} fill="#fbbf24" fontSize="8.5">■ Closed S</text>
            <text x={padL + 74} y={13} fill="#38bdf8" fontSize="8.5">■ Open S</text>
          </svg>
        </div>
      );
    }

    const isSeries = params.bulbTopology === 'series';
    const xMin = 2;
    const xMax = 24;
    const pts1: Array<{ x: number; y: number }> = [];
    const pts2: Array<{ x: number; y: number }> = [];
    let maxY = 12;
    for (let k = 0; k <= 36; k++) {
      const r2 = xMin + (k / 36) * (xMax - xMin);
      let p1: number;
      let p2: number;
      if (isSeries) {
        const I = params.bulbEmfV / (params.bulbR1Ohm + r2);
        p1 = I * I * params.bulbR1Ohm;
        p2 = I * I * r2;
      } else {
        p1 = (params.bulbEmfV * params.bulbEmfV) / params.bulbR1Ohm;
        p2 = (params.bulbEmfV * params.bulbEmfV) / r2;
      }
      pts1.push({ x: r2, y: p1 });
      pts2.push({ x: r2, y: p2 });
      maxY = Math.max(maxY, p1, p2);
    }
    maxY *= 1.1;
    const sx = (xv: number) => padL + ((xv - xMin) / (xMax - xMin)) * plotW;
    const sy = (yv: number) => padT + plotH - Math.min(1, yv / maxY) * plotH;
    const d1 = pts1.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ');
    const d2 = pts2.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ');
    const curB1 = result.bulbs.active.bulbs[0].powerW;
    const curB2 = result.bulbs.active.bulbs[1].powerW;

    return (
      <div className="space-y-1.5">
        <div className="text-[10.5px] font-bold text-sky-300">
          {isSeries ? 'Series: P₁ (Amber) vs P₂ (Sky) as R₂ Varies' : 'Parallel: P₁ (Amber) vs P₂ (Sky) as R₂ Varies'}
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
          {/* Vertical crossover reference R2 = R1 */}
          <line x1={sx(params.bulbR1Ohm)} y1={padT} x2={sx(params.bulbR1Ohm)} y2={padT + plotH} stroke="#64748b" strokeDasharray="3 3" strokeWidth="1" />
          <path d={d1} fill="none" stroke="#f59e0b" strokeWidth="2" />
          <path d={d2} fill="none" stroke="#38bdf8" strokeWidth="2.2" />
          <circle cx={sx(params.bulbR2Ohm)} cy={sy(curB1)} r="4" fill="#f59e0b" stroke="#fff" strokeWidth="1.2" />
          <circle cx={sx(params.bulbR2Ohm)} cy={sy(curB2)} r="4" fill="#38bdf8" stroke="#fff" strokeWidth="1.2" />
          <text x={padL - 4} y={padT + 4} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">{maxY.toFixed(0)}W</text>
          <text x={padL + plotW / 2} y={H - 7} textAnchor="middle" fill="#cbd5e1" fontSize="9">
            Bulb 2 Resistance R₂ (Ω) · Crossover at R₂ = R₁ ({params.bulbR1Ohm} Ω)
          </text>
        </svg>
      </div>
    );
  }

  if (params.mode === 'mech_elec_transfer') {
    const m = result.mechElec;
    const isMotor = m.direction === 'motor_hoist';
    const xMin = 0.2;
    const xMax = 6.0;
    const usefulPts: Array<{ x: number; y: number }> = [];
    const thermPts: Array<{ x: number; y: number }> = [];
    let maxY = 15;
    for (let k = 0; k <= 40; k++) {
      const mass = xMin + (k / 40) * (xMax - xMin);
      const w = mass * GRAVITY_G;
      if (isMotor) {
        const iStall = params.motorEmfV / params.armatureROhm;
        const I = Math.min(iStall, w / params.motorConstantKm);
        const eb = Math.max(0, params.motorEmfV - I * params.armatureROhm);
        const pMech = I * eb;
        const pTh = I * I * params.armatureROhm;
        usefulPts.push({ x: mass, y: pMech });
        thermPts.push({ x: mass, y: pTh });
        maxY = Math.max(maxY, pMech, pTh);
      } else {
        const I = w / params.motorConstantKm;
        const pBulb = I * I * params.generatorLoadROhm;
        const pTh = I * I * params.armatureROhm;
        usefulPts.push({ x: mass, y: pBulb });
        thermPts.push({ x: mass, y: pTh });
        maxY = Math.max(maxY, pBulb, pTh);
      }
    }
    maxY *= 1.1;
    const sx = (xv: number) => padL + ((xv - xMin) / (xMax - xMin)) * plotW;
    const sy = (yv: number) => padT + plotH - Math.min(1, yv / maxY) * plotH;
    const dUse = usefulPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ');
    const dTh = thermPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ');

    return (
      <div className="space-y-1.5">
        <div className="text-[10.5px] font-bold text-sky-300">
          {isMotor ? 'Motor Output P_mech (Green) vs Thermal I²R (Orange)' : 'Generator Bulb P_L (Green) vs Coil I²R (Orange)'}
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
          <path d={dUse} fill="none" stroke="#34d399" strokeWidth="2.2" />
          <path d={dTh} fill="none" stroke="#fb923c" strokeWidth="1.8" strokeDasharray="4 2" />
          <circle cx={sx(params.loadMassKg)} cy={sy(m.powerElectricalUsefulW)} r="4.3" fill="#34d399" stroke="#fff" strokeWidth="1.3" />
          <circle cx={sx(params.loadMassKg)} cy={sy(m.powerThermalW)} r="3.6" fill="#fb923c" stroke="#fff" strokeWidth="1.2" />
          <text x={padL - 4} y={padT + 4} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">{maxY.toFixed(0)}W</text>
          <text x={padL + plotW / 2} y={H - 7} textAnchor="middle" fill="#cbd5e1" fontSize="9">
            Hanging Load Mass m (kg)
          </text>
        </svg>
      </div>
    );
  }

  // real_battery: P_load(R_L) peaking at R_L = r!
  const rb = result.realBattery;
  const xMin = 0.25;
  const xMax = 25;
  const loadPts: Array<{ x: number; y: number }> = [];
  const effPts: Array<{ x: number; y: number }> = [];
  const maxY = Math.max(10, rb.maxPossibleLoadPowerW * 1.18);
  for (let k = 0; k <= 48; k++) {
    const rL = xMin + (k / 48) * (xMax - xMin);
    const I = rb.emfV / (rL + rb.internalROhm);
    const pL = I * I * rL;
    const effScaled = (rL / (rL + rb.internalROhm)) * maxY;
    loadPts.push({ x: rL, y: pL });
    effPts.push({ x: rL, y: effScaled });
  }
  const sx = (xv: number) => padL + ((xv - xMin) / (xMax - xMin)) * plotW;
  const sy = (yv: number) => padT + plotH - Math.min(1, yv / maxY) * plotH;
  const dLoad = loadPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ');
  const dEff = effPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(' ');

  return (
    <div className="space-y-1.5">
      <div className="text-[10.5px] font-bold text-sky-300">
        Load Power P_L(R_L) Peaks at R_L = r ({rb.internalROhm} Ω)
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
        <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
        <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="#475569" strokeWidth="1.2" />
        <line x1={sx(rb.internalROhm)} y1={padT} x2={sx(rb.internalROhm)} y2={padT + plotH} stroke="#fde047" strokeWidth="1.2" strokeDasharray="3 3" />
        <path d={dEff} fill="none" stroke="#38bdf8" strokeWidth="1.4" strokeDasharray="4 2" opacity="0.7" />
        <path d={dLoad} fill="none" stroke="#fbbf24" strokeWidth="2.4" />
        <circle cx={sx(rb.loadROhm)} cy={sy(rb.powerLoadW)} r="4.6" fill="#fde047" stroke="#0f172a" strokeWidth="1.5" />
        <text x={sx(rb.internalROhm) + 4} y={padT + 10} fill="#fde047" fontSize="8" fontFamily="monospace">
          Peak: {rb.maxPossibleLoadPowerW.toFixed(1)}W
        </text>
        <text x={padL - 4} y={padT + 4} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">{maxY.toFixed(0)}W</text>
        <text x={padL + plotW / 2} y={H - 7} textAnchor="middle" fill="#cbd5e1" fontSize="9">
          External Load R_L (Ω) · Dashed Sky = Efficiency η
        </text>
      </svg>
    </div>
  );
}

/**
 * Skill 1.A — Stacked Energy/Power Conservation Balance Bar
 */
function PowerBalanceChart1A({
  params,
  result,
}: {
  params: Power114Params;
  result: Power114Result;
}) {
  if (params.mode === 'single_element') {
    const s = result.single;
    return (
      <div className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-1.5 text-[11px]">
        <div className="flex justify-between items-center">
          <span className="text-[10px] font-bold uppercase tracking-wide text-sky-300">
            Power Equivalence Check (EK 11.4.A.1)
          </span>
          <span className="text-[10px] font-mono text-amber-300 font-bold">
            {formatPowerW(s.powerW)}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 font-mono text-[10.5px]">
          <div className="rounded bg-slate-900 border border-slate-800 px-2 py-1 text-center">
            <div className="text-[9px] text-slate-400">I · ΔV</div>
            <div className="text-amber-300 font-bold">{s.powerFromIV.toFixed(2)} W</div>
          </div>
          <div className="rounded bg-slate-900 border border-slate-800 px-2 py-1 text-center">
            <div className="text-[9px] text-slate-400">I² · R</div>
            <div className="text-sky-300 font-bold">{s.powerFromI2R.toFixed(2)} W</div>
          </div>
          <div className="rounded bg-slate-900 border border-slate-800 px-2 py-1 text-center">
            <div className="text-[9px] text-slate-400">ΔV² / R</div>
            <div className="text-emerald-300 font-bold">{s.powerFromV2OverR.toFixed(2)} W</div>
          </div>
        </div>
        <div className="flex justify-between text-[10.5px] pt-0.5 text-slate-300">
          <span>Energy transferred in {s.intervalS} s:</span>
          <span className="font-mono text-sky-200 font-bold">{formatEnergyJ(s.energyTransferredJ)}</span>
        </div>
      </div>
    );
  }

  if (params.mode === 'bulb_brightness') {
    const a = result.bulbs.active;
    const total = Math.max(1e-6, a.totalPowerW);
    const colors = ['bg-amber-400', 'bg-sky-400', 'bg-emerald-400'];
    return (
      <div className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-2 text-[11px]">
        <div className="flex justify-between items-center">
          <span className="text-[10px] font-bold uppercase tracking-wide text-sky-300">
            Circuit Power Share (Σ P_k = I_tot ε)
          </span>
          <span className="font-mono text-amber-300 font-bold">{formatPowerW(a.totalPowerW)}</span>
        </div>
        <div className="w-full h-3.5 rounded-full overflow-hidden bg-slate-900 flex">
          {a.bulbs.map((b, i) => (
            <div
              key={b.id}
              style={{ width: `${(b.powerW / total) * 100}%` }}
              className={`${colors[i]} h-full transition-all duration-200`}
              title={`${b.id}: ${b.powerW.toFixed(2)} W`}
            />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-1.5 text-[10.5px] font-mono">
          {a.bulbs.map((b) => (
            <div key={b.id} className="flex justify-between rounded bg-slate-900/90 px-2 py-1 border border-slate-800">
              <span className="text-slate-300">{b.id} ({b.resistanceOhm}Ω)</span>
              <span className="text-amber-300 font-bold">{b.powerW.toFixed(1)} W</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (params.mode === 'mech_elec_transfer') {
    const m = result.mechElec;
    const tot = Math.max(1e-6, m.powerInputW);
    const usefulPct = (m.powerElectricalUsefulW / tot) * 100;
    const thermPct = (m.powerThermalW / tot) * 100;
    const isMotor = m.direction === 'motor_hoist';
    return (
      <div className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-2 text-[11px]">
        <div className="flex justify-between items-center">
          <span className="text-[10px] font-bold uppercase tracking-wide text-sky-300">
            Energy Transfer Conservation (η = {m.efficiencyPct.toFixed(1)}%)
          </span>
          <span className="font-mono text-sky-200 font-bold">In: {formatPowerW(m.powerInputW)}</span>
        </div>
        <div className="w-full h-3.5 rounded-full overflow-hidden bg-slate-900 flex">
          <div style={{ width: `${usefulPct}%` }} className="bg-emerald-400 h-full transition-all" />
          <div style={{ width: `${thermPct}%` }} className="bg-orange-500 h-full transition-all" />
        </div>
        <div className="flex justify-between text-[10.5px] font-mono">
          <span className="text-emerald-300">
            {isMotor ? 'P_mech' : 'P_bulb'}: {formatPowerW(m.powerElectricalUsefulW)} ({usefulPct.toFixed(0)}%)
          </span>
          <span className="text-orange-300">
            P_therm: {formatPowerW(m.powerThermalW)} ({thermPct.toFixed(0)}%)
          </span>
        </div>
      </div>
    );
  }

  const rb = result.realBattery;
  const tot = Math.max(1e-6, rb.powerSourceW);
  const loadPct = (rb.powerLoadW / tot) * 100;
  const intPct = (rb.powerInternalW / tot) * 100;
  return (
    <div className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-2 text-[11px]">
      <div className="flex justify-between items-center">
        <span className="text-[10px] font-bold uppercase tracking-wide text-sky-300">
          Battery Power Split (P_source = P_L + P_r)
        </span>
        <span className="font-mono text-sky-200 font-bold">{formatPowerW(rb.powerSourceW)}</span>
      </div>
      <div className="w-full h-3.5 rounded-full overflow-hidden bg-slate-900 flex">
        <div style={{ width: `${loadPct}%` }} className="bg-amber-400 h-full transition-all" />
        <div style={{ width: `${intPct}%` }} className="bg-rose-500 h-full transition-all" />
      </div>
      <div className="flex justify-between text-[10.5px] font-mono">
        <span className="text-amber-300">
          P_load: {formatPowerW(rb.powerLoadW)} ({loadPct.toFixed(0)}%)
        </span>
        <span className="text-rose-300">
          P_int(r): {formatPowerW(rb.powerInternalW)} ({intPct.toFixed(0)}%)
        </span>
      </div>
    </div>
  );
}

export function Power114AnalysisPanel({
  params,
  result,
  onApplyPreset,
}: Power114AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<Power114SkillTab>('1A');
  const [answers2B, setAnswers2B] = useState<Record<string, number>>({});
  const [answers2C, setAnswers2C] = useState<Record<string, number>>({});
  const [claimAnswers, setClaimAnswers] = useState<Record<string, boolean>>({});

  const pathway2B = useMemo(() => buildSkill2BPathway(params, result), [params, result]);
  const matrix2C = useMemo(() => buildSkill2CMatrix(params, result), [params, result]);

  const tabs: Array<{ id: Power114SkillTab; label: string; icon: React.ReactNode }> = [
    { id: '1A', label: '1.A', icon: <Activity className="w-3 h-3" /> },
    { id: '2B', label: '2.B', icon: <Calculator className="w-3 h-3" /> },
    { id: '2C', label: '2.C', icon: <GitCompare className="w-3 h-3" /> },
    { id: '3B', label: '3.B', icon: <Scale className="w-3 h-3" /> },
  ];

  return (
    <aside
      aria-label="Topic 11.4 AP Skills Analysis Panel"
      className="fixed right-4 top-[68px] bottom-14 w-[352px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden text-slate-100"
    >
      {/* Header + 4 Exact AP CED Topic 11.4 Suggested Skills Tabs */}
      <div className="px-3.5 pt-3 pb-2.5 border-b border-sky-500/20 bg-[var(--surface-elevated)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
            AP Physics C · Topic 11.4 Skills
          </span>
          <span className="text-[10px] font-semibold text-slate-400">LO 11.4.A</span>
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

      {/* Scrollable Panel Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 custom-scrollbar">
        {/* SKILL 1.A: Diagrams, Tables, Charts & Schematics */}
        {activeTab === '1A' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">1.A · Schematics &amp; Power Charts</h3>
              <span className="text-[10px] text-amber-300 font-semibold">EK 11.4.A.1–2</span>
            </div>

            <CircuitSchematic1A params={params} result={result} />
            <PowerBalanceChart1A params={params} result={result} />
            <QuantitativePowerChart1A params={params} result={result} />
          </div>
        )}

        {/* SKILL 2.B: Calculate Unknown Quantity with Units */}
        {activeTab === '2B' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">2.B · Computational Pathway</h3>
              <span className="text-[10px] text-amber-300 font-semibold">With SI Units</span>
            </div>

            <div className="rounded-lg border border-sky-500/25 bg-slate-950/80 p-2.5 space-y-2">
              <div className="text-[11px] font-bold text-amber-300">{pathway2B.title}</div>
              <div className="text-[10.5px] font-mono text-sky-200 bg-sky-950/45 border border-sky-500/25 rounded px-2 py-1">
                {pathway2B.chosenEquation}
              </div>
              <p className="text-[10.5px] text-slate-300 leading-snug">{pathway2B.rationale}</p>

              <div className="space-y-1.5 pt-1">
                {pathway2B.steps.map((st) => (
                  <div
                    key={st.stepNumber}
                    className="rounded-md bg-slate-900/90 border border-slate-800 px-2.5 py-1.5 text-[10.5px]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sky-300">
                        {st.stepNumber}. {st.label}
                      </span>
                      <span className="font-mono font-bold text-amber-300">{st.result}</span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                      {st.formula} = {st.substitution}
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-[10px] font-mono text-emerald-300/95 bg-emerald-950/35 border border-emerald-500/25 rounded px-2 py-1">
                Units: {pathway2B.unitCheck}
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-sky-300">
                2.B Practice Calculations
              </div>
              {SKILL_2B_QUESTIONS.map((q, idx) => {
                const chosen = answers2B[q.id];
                const answered = chosen !== undefined;
                const correct = answered && chosen === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-sky-400">Problem {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => onApplyPreset(q.preset)}
                        className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-[10px] font-bold text-sky-200"
                      >
                        Load in 3D
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-200 leading-snug">{q.prompt}</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {q.choices.map((c, ci) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAnswers2B((prev) => ({ ...prev, [q.id]: ci }))}
                          className={`px-2 py-1 rounded text-[10.5px] font-mono border text-left transition-colors ${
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
                          <span>{correct ? 'Exact Match!' : 'Check Calculation:'}</span>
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

        {/* SKILL 2.C: Compare Physical Quantities Across Scenarios */}
        {activeTab === '2C' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">2.C · Compare Scenarios &amp; Bulbs</h3>
              <span className="text-[10px] text-amber-300 font-semibold">EK 11.4.A.2</span>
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
                    <tr key={row.metric}>
                      <td className="py-1.5 px-2 text-slate-300 font-semibold">
                        <div>{row.metric}</div>
                        <div className="text-[9.5px] text-amber-300/90 font-normal">{row.verdict}</div>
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
                  <div
                    key={ch.id}
                    className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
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
                          <span>{correct ? 'Spot On!' : 'Key Comparison:'}</span>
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

        {/* SKILL 3.B: Apply Law / Model to Make or Evaluate Claims */}
        {activeTab === '3B' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">3.B · Evaluate Physical Claims</h3>
              <span className="text-[10px] text-amber-300 font-semibold">Apply Law / Model</span>
            </div>

            {SKILL_3B_CLAIMS.map((claim) => {
              const userChoice = claimAnswers[claim.id];
              const answered = userChoice !== undefined;
              const isCorrect = answered && userChoice === claim.isTrue;
              return (
                <div
                  key={claim.id}
                  className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-sky-400">{claim.cedRef}</span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(claim.preset)}
                      className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-[10px] font-bold text-sky-200"
                    >
                      Test in 3D Lab
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-200 leading-snug italic">&ldquo;{claim.statement}&rdquo;</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setClaimAnswers((prev) => ({ ...prev, [claim.id]: true }))}
                      className={`py-1.5 rounded-md text-[11px] font-bold border transition-colors ${
                        userChoice === true
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      Support (True)
                    </button>
                    <button
                      type="button"
                      onClick={() => setClaimAnswers((prev) => ({ ...prev, [claim.id]: false }))}
                      className={`py-1.5 rounded-md text-[11px] font-bold border transition-colors ${
                        userChoice === false
                          ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      Refute (False)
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
                        {isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{isCorrect ? 'Correct Claim Evaluation!' : 'Review the Power Law:'}</span>
                      </div>
                      {claim.lawExplanation}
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
