'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  GitCompare,
  HelpCircle,
  Scale,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  CED_CIRCUIT_SYMBOLS,
  buildSkill2CComparison,
  buildSkill3BClaims,
  buildSkill3CJustifications,
  type CedSymbolId,
  type Circuits112Params,
  type Circuits112Result,
  type Circuits112SkillTab,
} from '@/lib/physics/simple-circuits-11-2';

export interface Circuits112AnalysisPanelProps {
  params: Circuits112Params;
  result: Circuits112Result;
  onApplyPreset: (preset: Partial<Circuits112Params>) => void;
}

const CED_SYMBOL_ORDER: CedSymbolId[] = [
  'battery',
  'bulb',
  'switch',
  'capacitor',
  'resistor',
  'ammeter',
  'voltmeter',
  'inductor',
];

/**
 * Renders an official AP Physics C: E&M CED Topic 11.2 circuit symbol centered at (cx, cy),
 * with optional diagonal strikethrough arrow for variable elements (EK 11.2.A.4.ii).
 */
export function CedSymbolGlyphSvg({
  symbol,
  cx,
  cy,
  variable = false,
  switchClosed = true,
  stroke = '#e2e8f0',
}: {
  symbol: CedSymbolId;
  cx: number;
  cy: number;
  variable?: boolean;
  switchClosed?: boolean;
  stroke?: string;
}) {
  return (
    <g>
      {symbol === 'battery' && (
        <g stroke={stroke} strokeLinecap="round">
          <line x1={cx - 22} y1={cy} x2={cx - 7} y2={cy} strokeWidth="2" />
          {/* Positive long thin plate */}
          <line x1={cx - 7} y1={cy - 13} x2={cx - 7} y2={cy + 13} strokeWidth="2" />
          {/* Negative short thick plate */}
          <line x1={cx - 1} y1={cy - 7} x2={cx - 1} y2={cy + 7} strokeWidth="3.5" />
          {/* Second cell pair matching CED page 68 */}
          <line x1={cx + 5} y1={cy - 13} x2={cx + 5} y2={cy + 13} strokeWidth="2" />
          <line x1={cx + 11} y1={cy - 7} x2={cx + 11} y2={cy + 7} strokeWidth="3.5" />
          <line x1={cx + 11} y1={cy} x2={cx + 22} y2={cy} strokeWidth="2" />
        </g>
      )}
      {symbol === 'bulb' && (
        <g stroke={stroke} fill="none" strokeWidth="2" strokeLinecap="round">
          <line x1={cx - 22} y1={cy} x2={cx - 10} y2={cy} />
          <line x1={cx + 10} y1={cy} x2={cx + 22} y2={cy} />
          <circle cx={cx} cy={cy} r="10" fill="#071122" />
          {/* Official CED filament loop inside circle */}
          <path d={`M ${cx - 6} ${cy + 5} C ${cx - 6} ${cy - 7}, ${cx + 6} ${cy - 7}, ${cx + 6} ${cy + 5}`} />
          <circle cx={cx} cy={cy - 1} r="2.2" />
        </g>
      )}
      {symbol === 'switch' && (
        <g stroke={stroke} fill="none" strokeWidth="2" strokeLinecap="round">
          <line x1={cx - 22} y1={cy} x2={cx - 9} y2={cy} />
          <line x1={cx + 9} y1={cy} x2={cx + 22} y2={cy} />
          <circle cx={cx - 9} cy={cy} r="2.2" fill={stroke} />
          <circle cx={cx + 9} cy={cy} r="2.2" fill={stroke} />
          <line
            x1={cx - 9}
            y1={cy}
            x2={switchClosed ? cx + 9 : cx + 7}
            y2={switchClosed ? cy : cy - 10}
            stroke={switchClosed ? '#34d399' : '#f87171'}
            strokeWidth="2.4"
          />
        </g>
      )}
      {symbol === 'capacitor' && (
        <g stroke={stroke} strokeWidth="2.2" strokeLinecap="round">
          <line x1={cx - 22} y1={cy} x2={cx - 4} y2={cy} />
          <line x1={cx - 4} y1={cy - 12} x2={cx - 4} y2={cy + 12} />
          <line x1={cx + 4} y1={cy - 12} x2={cx + 4} y2={cy + 12} />
          <line x1={cx + 4} y1={cy} x2={cx + 22} y2={cy} />
        </g>
      )}
      {symbol === 'resistor' && (
        <g stroke={stroke} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path
            d={`M ${cx - 22} ${cy} L ${cx - 13} ${cy} L ${cx - 10} ${cy - 6} L ${cx - 5} ${cy + 6} L ${cx} ${cy - 6} L ${cx + 5} ${cy + 6} L ${cx + 10} ${cy - 6} L ${cx + 13} ${cy} L ${cx + 22} ${cy}`}
          />
        </g>
      )}
      {symbol === 'ammeter' && (
        <g>
          <line x1={cx - 22} y1={cy} x2={cx - 10} y2={cy} stroke={stroke} strokeWidth="2" />
          <line x1={cx + 10} y1={cy} x2={cx + 22} y2={cy} stroke={stroke} strokeWidth="2" />
          <circle cx={cx} cy={cy} r="10" fill="#071122" stroke="#38bdf8" strokeWidth="2" />
          <text
            x={cx}
            y={cy + 4}
            textAnchor="middle"
            fill="#e0f2fe"
            fontSize="11"
            fontWeight="700"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
          >
            A
          </text>
        </g>
      )}
      {symbol === 'voltmeter' && (
        <g>
          <line x1={cx - 22} y1={cy} x2={cx - 10} y2={cy} stroke={stroke} strokeWidth="2" />
          <line x1={cx + 10} y1={cy} x2={cx + 22} y2={cy} stroke={stroke} strokeWidth="2" />
          <circle cx={cx} cy={cy} r="10" fill="#071122" stroke="#34d399" strokeWidth="2" />
          <text
            x={cx}
            y={cy + 4}
            textAnchor="middle"
            fill="#d1fae5"
            fontSize="11"
            fontWeight="700"
            fontFamily="ui-sans-serif, system-ui, sans-serif"
          >
            V
          </text>
        </g>
      )}
      {symbol === 'inductor' && (
        <g stroke={stroke} fill="none" strokeWidth="2" strokeLinecap="round">
          <path
            d={`M ${cx - 22} ${cy} L ${cx - 14} ${cy} C ${cx - 14} ${cy - 10}, ${cx - 6} ${cy - 10}, ${cx - 6} ${cy} C ${cx - 6} ${cy - 10}, ${cx + 2} ${cy - 10}, ${cx + 2} ${cy} C ${cx + 2} ${cy - 10}, ${cx + 10} ${cy - 10}, ${cx + 10} ${cy} C ${cx + 10} ${cy - 10}, ${cx + 16} ${cy - 10}, ${cx + 16} ${cy} L ${cx + 22} ${cy}`}
          />
        </g>
      )}

      {/* Official AP CED Variable Element Diagonal Strikethrough Arrow (EK 11.2.A.4.ii) */}
      {variable && (
        <g stroke="#fbbf24" fill="#fbbf24" strokeWidth="2" strokeLinecap="round">
          <line x1={cx - 14} y1={cy + 13} x2={cx + 14} y2={cy - 13} />
          <polygon points={`${cx + 15},${cy - 14} ${cx + 8},${cy - 12} ${cx + 12},${cy - 7}`} />
        </g>
      )}
    </g>
  );
}

function LiveCedSchematicSvg({
  params,
  result,
}: {
  params: Circuits112Params;
  result: Circuits112Result;
}) {
  // Renders the live AP CED Schematic corresponding to the active mode,
  // strictly drawn with conventional current arrows (Boundary Statement).
  return (
    <svg
      viewBox="0 0 308 156"
      className="w-full h-[156px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20"
      role="img"
      aria-label="Live AP Physics C Circuit Schematic"
    >
      {/* Subtle blueprint dots */}
      <defs>
        <marker
          id="convArrow112"
          viewBox="0 0 10 10"
          refX="7"
          refY="5"
          markerWidth="5"
          markerHeight="5"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#fbbf24" />
        </marker>
      </defs>

      {/* Boundary Statement tag */}
      <text x="10" y="14" fill="#7dd3fc" fontSize="8.5" fontWeight="700" letterSpacing="0.06em">
        AP CED SCHEMATIC · CONVENTIONAL I (+ → −)
      </text>

      {params.mode === 'loop_states' && (
        <g>
          {/* Outer loop */}
          <rect
            x="44"
            y="34"
            width="220"
            height="88"
            rx="2"
            fill="none"
            stroke={params.loopState === 'open_switch' ? '#475569' : '#38bdf8'}
            strokeWidth="2"
          />
          {/* Battery on left vertical */}
          <g transform="translate(44, 78) rotate(-90)">
            <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
            <CedSymbolGlyphSvg symbol="battery" cx={0} cy={0} />
          </g>
          <text x="14" y="68" fill="#fbbf24" fontSize="9.5" fontWeight="700">
            +
          </text>
          <text x="14" y="95" fill="#94a3b8" fontSize="9.5" fontWeight="700">
            −
          </text>
          <text x="10" y="81" fill="#e2e8f0" fontSize="8.5" fontWeight="700">
            {params.emfV.toFixed(0)}V
          </text>

          {/* Switch S1 on top-left */}
          <rect x="82" y="24" width="44" height="20" fill="#050c1a" />
          <CedSymbolGlyphSvg
            symbol="switch"
            cx={104}
            cy={34}
            switchClosed={params.loopState !== 'open_switch'}
          />
          <text x="104" y="22" textAnchor="middle" fill="#cbd5e1" fontSize="8">
            S₁
          </text>

          {/* Ammeter A on top-right */}
          <rect x="172" y="22" width="44" height="24" fill="#050c1a" />
          <CedSymbolGlyphSvg symbol="ammeter" cx={194} cy={34} />

          {/* Bulb B1 on right vertical */}
          <g transform="translate(264, 78) rotate(90)">
            <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
            <CedSymbolGlyphSvg
              symbol="bulb"
              cx={0}
              cy={0}
              stroke={result.loopStates.b1Glow > 0.1 ? '#fde047' : '#94a3b8'}
            />
          </g>
          <text x="278" y="81" fill="#fde047" fontSize="8.5" fontWeight="700">
            B₁
          </text>

          {/* Bulb B2 on bottom rail */}
          <rect x="132" y="110" width="44" height="24" fill="#050c1a" />
          <CedSymbolGlyphSvg
            symbol="bulb"
            cx={154}
            cy={122}
            stroke={result.loopStates.b2Glow > 0.1 ? '#fde047' : '#64748b'}
          />
          <text x="154" y="146" textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontWeight="700">
            B₂ (ΔV={result.loopStates.vBulb2V.toFixed(1)}V)
          </text>

          {/* Parallel Voltmeter across B2 or Short Bypass */}
          {params.loopState === 'short_b2' && (
            <g>
              <path
                d="M 122 122 L 122 92 L 186 92 L 186 122"
                fill="none"
                stroke="#f87171"
                strokeWidth="2.4"
                strokeDasharray="4 2"
              />
              <text x="154" y="86" textAnchor="middle" fill="#fca5a5" fontSize="8.5" fontWeight="700">
                SHORT (ΔV₂ = 0 V)
              </text>
            </g>
          )}
          {params.loopState === 'short_battery' && (
            <g>
              <line
                x1="78"
                y1="34"
                x2="78"
                y2="122"
                stroke="#f87171"
                strokeWidth="2.6"
                strokeDasharray="4 2"
              />
              <text x="128" y="80" textAnchor="middle" fill="#fca5a5" fontSize="8.5" fontWeight="700">
                DIRECT SHORT
              </text>
            </g>
          )}

          {/* Conventional current arrow if flowing */}
          {result.loopStates.batteryCurrentA > 0.01 && (
            <line
              x1="132"
              y1="34"
              x2="164"
              y2="34"
              stroke="#fbbf24"
              strokeWidth="2.2"
              markerEnd="url(#convArrow112)"
            />
          )}
        </g>
      )}

      {params.mode === 'multi_loop_shared' && (
        <g>
          {/* Left window (Loop 1) */}
          <rect x="44" y="34" width="112" height="90" fill="none" stroke="#38bdf8" strokeWidth="2" />
          {/* Right window (Loop 2) */}
          <rect
            x="156"
            y="34"
            width="112"
            height="90"
            fill="none"
            stroke={params.switchS2Closed ? '#fbbf24' : '#475569'}
            strokeWidth="2"
          />

          {/* Battery */}
          <g transform="translate(44, 79) rotate(-90)">
            <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
            <CedSymbolGlyphSvg symbol="battery" cx={0} cy={0} />
          </g>
          <text x="14" y="82" fill="#e2e8f0" fontSize="8.5" fontWeight="700">
            {params.multiEmfV.toFixed(0)}V
          </text>

          {/* R1 top-left */}
          <rect x="78" y="24" width="44" height="20" fill="#050c1a" />
          <CedSymbolGlyphSvg symbol="bulb" cx={100} cy={34} stroke="#fde047" />
          <text x="100" y="21" textAnchor="middle" fill="#e2e8f0" fontSize="8">
            R₁ ({result.multiLoop.iMainA.toFixed(1)}A)
          </text>

          {/* Shared Rc center vertical */}
          <g transform="translate(156, 79) rotate(90)">
            <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
            <CedSymbolGlyphSvg symbol="bulb" cx={0} cy={0} stroke="#fbbf24" />
          </g>
          <text x="156" y="141" textAnchor="middle" fill="#fbbf24" fontSize="8.5" fontWeight="700">
            Shared R_c ({result.multiLoop.iSharedCenterA.toFixed(2)}A)
          </text>

          {/* Switch S2 top-right */}
          <rect x="190" y="24" width="44" height="20" fill="#050c1a" />
          <CedSymbolGlyphSvg symbol="switch" cx={212} cy={34} switchClosed={params.switchS2Closed} />
          <text x="212" y="21" textAnchor="middle" fill="#cbd5e1" fontSize="8">
            S₂
          </text>

          {/* R2 right vertical */}
          <g transform="translate(268, 79) rotate(90)">
            <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
            <CedSymbolGlyphSvg
              symbol="bulb"
              cx={0}
              cy={0}
              stroke={params.switchS2Closed ? '#fde047' : '#64748b'}
            />
          </g>
          <text x="282" y="82" fill="#e2e8f0" fontSize="8.5" fontWeight="700">
            R₂
          </text>

          {/* Loop labels */}
          <text x="100" y="83" textAnchor="middle" fill="#38bdf8" fontSize="8.5" fontWeight="700">
            LOOP 1
          </text>
          <text
            x="212"
            y="83"
            textAnchor="middle"
            fill={params.switchS2Closed ? '#fbbf24' : '#64748b'}
            fontSize="8.5"
            fontWeight="700"
          >
            {params.switchS2Closed ? 'LOOP 2' : 'OPEN'}
          </text>
        </g>
      )}

      {params.mode === 'arrangement_compare' && (
        <g>
          {params.arrangement === 'series' && (
            <g>
              <rect
                x="44"
                y="34"
                width="220"
                height="88"
                fill="none"
                stroke={params.unscrewBulb2 ? '#475569' : '#38bdf8'}
                strokeWidth="2"
              />
              <g transform="translate(44, 78) rotate(-90)">
                <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
                <CedSymbolGlyphSvg symbol="battery" cx={0} cy={0} />
              </g>
              <rect x="86" y="22" width="44" height="24" fill="#050c1a" />
              <CedSymbolGlyphSvg symbol="ammeter" cx={108} cy={34} />
              <rect x="174" y="22" width="44" height="24" fill="#050c1a" />
              <CedSymbolGlyphSvg
                symbol="bulb"
                cx={196}
                cy={34}
                stroke={result.arrangement.glowB1 > 0.05 ? '#fde047' : '#64748b'}
              />
              <g transform="translate(264, 78) rotate(90)">
                <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
                <CedSymbolGlyphSvg
                  symbol="bulb"
                  cx={0}
                  cy={0}
                  stroke={params.unscrewBulb2 ? '#f87171' : '#fde047'}
                />
              </g>
              <text x="154" y="142" textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontWeight="700">
                SERIES · Single Path · I = {result.arrangement.batteryCurrentA.toFixed(2)} A
              </text>
            </g>
          )}

          {params.arrangement === 'parallel' && (
            <g>
              <rect x="44" y="34" width="112" height="88" fill="none" stroke="#38bdf8" strokeWidth="2" />
              <rect
                x="156"
                y="34"
                width="108"
                height="88"
                fill="none"
                stroke={params.unscrewBulb2 ? '#475569' : '#38bdf8'}
                strokeWidth="2"
              />
              <g transform="translate(44, 78) rotate(-90)">
                <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
                <CedSymbolGlyphSvg symbol="battery" cx={0} cy={0} />
              </g>
              <rect x="78" y="22" width="44" height="24" fill="#050c1a" />
              <CedSymbolGlyphSvg symbol="ammeter" cx={100} cy={34} />
              <g transform="translate(156, 78) rotate(90)">
                <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
                <CedSymbolGlyphSvg symbol="bulb" cx={0} cy={0} stroke="#fde047" />
              </g>
              <g transform="translate(264, 78) rotate(90)">
                <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
                <CedSymbolGlyphSvg
                  symbol="bulb"
                  cx={0}
                  cy={0}
                  stroke={params.unscrewBulb2 ? '#f87171' : '#fde047'}
                />
              </g>
              <text x="154" y="142" textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontWeight="700">
                PARALLEL · Independent Loops · I_bat = {result.arrangement.batteryCurrentA.toFixed(2)} A
              </text>
            </g>
          )}

          {params.arrangement === 'series_parallel' && (
            <g>
              <rect x="44" y="34" width="220" height="88" fill="none" stroke="#38bdf8" strokeWidth="2" />
              <line
                x1="176"
                y1="34"
                x2="176"
                y2="122"
                stroke={params.unscrewBulb2 ? '#475569' : '#38bdf8'}
                strokeWidth="2"
              />
              <g transform="translate(44, 78) rotate(-90)">
                <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
                <CedSymbolGlyphSvg symbol="battery" cx={0} cy={0} />
              </g>
              <rect x="92" y="22" width="44" height="24" fill="#050c1a" />
              <CedSymbolGlyphSvg symbol="bulb" cx={114} cy={34} stroke="#fde047" />
              <g transform="translate(176, 78) rotate(90)">
                <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
                <CedSymbolGlyphSvg
                  symbol="bulb"
                  cx={0}
                  cy={0}
                  stroke={params.unscrewBulb2 ? '#f87171' : '#fde047'}
                />
              </g>
              <g transform="translate(264, 78) rotate(90)">
                <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
                <CedSymbolGlyphSvg symbol="bulb" cx={0} cy={0} stroke="#fde047" />
              </g>
              <text x="154" y="142" textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontWeight="700">
                COMBO (B₁ + B₂∥B₃) · I_main = {result.arrangement.iB1A.toFixed(2)} A
              </text>
            </g>
          )}

          {params.arrangement === 'meter_lab' && (
            <g>
              <rect
                x="44"
                y="34"
                width="220"
                height="88"
                fill="none"
                stroke={params.meterWiring === 'voltmeter_series' ? '#475569' : '#38bdf8'}
                strokeWidth="2"
              />
              <g transform="translate(44, 78) rotate(-90)">
                <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
                <CedSymbolGlyphSvg symbol="battery" cx={0} cy={0} />
              </g>
              <g transform="translate(264, 78) rotate(90)">
                <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
                <CedSymbolGlyphSvg
                  symbol="bulb"
                  cx={0}
                  cy={0}
                  stroke={result.arrangement.glowB1 > 0.1 ? '#fde047' : '#64748b'}
                />
              </g>
              {params.meterWiring === 'correct' && (
                <>
                  <rect x="122" y="22" width="44" height="24" fill="#050c1a" />
                  <CedSymbolGlyphSvg symbol="ammeter" cx={144} cy={34} />
                  <line x1="196" y1="34" x2="196" y2="122" stroke="#34d399" strokeWidth="1.8" />
                  <g transform="translate(196, 78) rotate(90)">
                    <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
                    <CedSymbolGlyphSvg symbol="voltmeter" cx={0} cy={0} />
                  </g>
                </>
              )}
              {params.meterWiring === 'ammeter_parallel' && (
                <>
                  <line x1="186" y1="34" x2="186" y2="122" stroke="#f87171" strokeWidth="2.4" />
                  <g transform="translate(186, 78) rotate(90)">
                    <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
                    <CedSymbolGlyphSvg symbol="ammeter" cx={0} cy={0} />
                  </g>
                </>
              )}
              {params.meterWiring === 'voltmeter_series' && (
                <>
                  <rect x="132" y="22" width="44" height="24" fill="#050c1a" />
                  <CedSymbolGlyphSvg symbol="voltmeter" cx={154} cy={34} />
                </>
              )}
              <text
                x="154"
                y="142"
                textAnchor="middle"
                fill={params.meterWiring === 'correct' ? '#34d399' : '#fca5a5'}
                fontSize="8.5"
                fontWeight="700"
              >
                {result.arrangement.arrangementLabel}
              </text>
            </g>
          )}
        </g>
      )}

      {params.mode === 'schematic_symbols' && (
        <g>
          <rect
            x="44"
            y="36"
            width="220"
            height="84"
            fill="none"
            stroke={result.symbolLab.testLoopCurrentA > 0.01 ? '#38bdf8' : '#475569'}
            strokeWidth="2"
          />
          <g transform="translate(44, 78) rotate(-90)">
            <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
            <CedSymbolGlyphSvg
              symbol="battery"
              cx={0}
              cy={0}
              variable={params.selectedSymbol === 'battery' && result.symbolLab.effectiveVariableActive}
            />
          </g>
          <g transform="translate(264, 78) rotate(90)">
            <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
            <CedSymbolGlyphSvg
              symbol="bulb"
              cx={0}
              cy={0}
              stroke={result.symbolLab.testBulbGlow > 0.05 ? '#fde047' : '#94a3b8'}
            />
          </g>
          {params.selectedSymbol !== 'battery' &&
            params.selectedSymbol !== 'bulb' &&
            params.selectedSymbol !== 'voltmeter' && (
              <>
                <rect x="132" y="22" width="44" height="28" fill="#050c1a" />
                <CedSymbolGlyphSvg
                  symbol={params.selectedSymbol}
                  cx={154}
                  cy={36}
                  variable={result.symbolLab.effectiveVariableActive}
                  switchClosed={params.symbolSwitchClosed}
                  stroke="#38bdf8"
                />
              </>
            )}
          {params.selectedSymbol === 'voltmeter' && (
            <>
              <line x1="154" y1="36" x2="154" y2="120" stroke="#34d399" strokeWidth="1.8" />
              <g transform="translate(154, 78) rotate(90)">
                <rect x="-22" y="-12" width="44" height="24" fill="#050c1a" />
                <CedSymbolGlyphSvg symbol="voltmeter" cx={0} cy={0} />
              </g>
            </>
          )}
          {result.symbolLab.testLoopCurrentA > 0.01 && (
            <line
              x1="184"
              y1="120"
              x2="132"
              y2="120"
              stroke="#fbbf24"
              strokeWidth="2.2"
              markerEnd="url(#convArrow112)"
            />
          )}
          <text x="154" y="143" textAnchor="middle" fill="#e2e8f0" fontSize="8.5" fontWeight="700">
            {result.symbolLab.symbol.name}
            {result.symbolLab.effectiveVariableActive ? ' (Variable ↗ Arrow)' : ''} ·{' '}
            {result.symbolLab.liveParameterDisplay}
          </text>
        </g>
      )}
    </svg>
  );
}

export function Circuits112AnalysisPanel({
  params,
  result,
  onApplyPreset,
}: Circuits112AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<Circuits112SkillTab>('1A');
  const [claimAnswers, setClaimAnswers] = useState<Record<string, boolean>>({});
  const [justAnswers, setJustAnswers] = useState<Record<string, string>>({});

  const comparison = useMemo(() => buildSkill2CComparison(params), [params]);
  const claims = useMemo(() => buildSkill3BClaims(), []);
  const justifications = useMemo(() => buildSkill3CJustifications(), []);

  const maxCmpCurrent = useMemo(() => {
    return Math.max(0.5, ...comparison.rows.map((row) => row.currentA));
  }, [comparison]);

  const tabItems: Array<{ id: Circuits112SkillTab; label: string; icon: React.ReactNode }> = [
    { id: '1A', label: '1.A', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: '2C', label: '2.C', icon: <GitCompare className="w-3.5 h-3.5" /> },
    { id: '3B', label: '3.B', icon: <Scale className="w-3.5 h-3.5" /> },
    { id: '3C', label: '3.C', icon: <HelpCircle className="w-3.5 h-3.5" /> },
  ];

  return (
    <aside
      aria-label="Topic 11.2 AP Skills Analysis Panel"
      className="fixed right-4 top-[68px] bottom-14 w-[352px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden text-slate-100"
    >
      {/* Header + 4 AP CED Topic 11.2 Suggested Skills Tabs */}
      <div className="px-3.5 pt-3 pb-2.5 border-b border-sky-500/20 bg-[var(--surface-elevated)]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
            AP Physics C · Topic 11.2 Skills
          </span>
          <span className="text-[10px] font-semibold text-slate-400">LO 11.2.A</span>
        </div>

        <div className="grid grid-cols-4 gap-1">
          {tabItems.map((t) => {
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

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 custom-scrollbar">
        {/* SKILL 1.A: Schematics, Diagrams & Tables */}
        {activeTab === '1A' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">1.A · Live Circuit Schematic &amp; Table</h3>
              <span className="text-[10px] text-amber-300 font-semibold">EK 11.2.A.4</span>
            </div>

            <LiveCedSchematicSvg params={params} result={result} />

            {/* Structured Table tailored to active mode */}
            {params.mode === 'loop_states' && (
              <div className="rounded-lg border border-sky-500/20 bg-slate-950/75 overflow-hidden">
                <div className="px-2.5 py-1.5 bg-sky-950/50 border-b border-sky-500/20 flex items-center justify-between text-[10px] font-bold text-sky-300">
                  <span>ELEMENT TELEMETRY</span>
                  <span>{result.loopStates.ekTag}</span>
                </div>
                <table className="w-full text-[11px]">
                  <thead>
                    <tr className="text-slate-400 border-b border-slate-800 text-left">
                      <th className="py-1.5 px-2.5 font-semibold">Element</th>
                      <th className="py-1.5 px-2 font-semibold text-right">I (A)</th>
                      <th className="py-1.5 px-2.5 font-semibold text-right">ΔV (V)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 font-mono">
                    <tr>
                      <td className="py-1.5 px-2.5 font-sans text-slate-200">Battery (ℰ)</td>
                      <td className="py-1.5 px-2 text-right text-amber-300">
                        {result.loopStates.batteryCurrentA.toFixed(2)}
                      </td>
                      <td className="py-1.5 px-2.5 text-right text-sky-300">
                        {result.loopStates.vTerminalV.toFixed(2)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-2.5 font-sans text-slate-200">Bulb B₁</td>
                      <td className="py-1.5 px-2 text-right text-amber-300">
                        {result.loopStates.iBulb1A.toFixed(2)}
                      </td>
                      <td className="py-1.5 px-2.5 text-right text-sky-300">
                        {result.loopStates.vBulb1V.toFixed(2)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-2.5 font-sans text-slate-200">Bulb B₂</td>
                      <td className="py-1.5 px-2 text-right text-amber-300">
                        {result.loopStates.iBulb2A.toFixed(2)}
                      </td>
                      <td className="py-1.5 px-2.5 text-right text-sky-300">
                        {result.loopStates.vBulb2V.toFixed(2)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1.5 px-2.5 font-sans text-slate-200">Switch S₁ Gap</td>
                      <td className="py-1.5 px-2 text-right text-slate-400">
                        {result.loopStates.iBulb1A.toFixed(2)}
                      </td>
                      <td className="py-1.5 px-2.5 text-right text-emerald-300">
                        {result.loopStates.vSwitchGapV.toFixed(2)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {params.mode === 'multi_loop_shared' && (
              <div className="rounded-lg border border-sky-500/20 bg-slate-950/75 overflow-hidden">
                <div className="px-2.5 py-1.5 bg-sky-950/50 border-b border-sky-500/20 flex items-center justify-between text-[10px] font-bold text-sky-300">
                  <span>ELEMENT LOOP MEMBERSHIP</span>
                  <span>EK 11.2.A.3</span>
                </div>
                <div className="divide-y divide-slate-800/70">
                  {result.multiLoop.elementLoopMembership.map((item) => (
                    <div key={item.id} className="px-2.5 py-2 flex items-center justify-between gap-2 text-[11px]">
                      <div>
                        <div className="font-semibold text-slate-100">{item.label}</div>
                        <div className="text-[10px] text-amber-300">{item.loops.join(' · ')}</div>
                      </div>
                      <div className="text-right font-mono">
                        <div className="text-sky-300">{item.currentA.toFixed(2)} A</div>
                        <div className="text-[10px] text-slate-400">ΔV {item.deltaVV.toFixed(1)} V</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {params.mode === 'arrangement_compare' && (
              <div className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-2 text-[11px]">
                <div className="flex items-center justify-between text-[10px] font-bold text-sky-300">
                  <span>BRANCH READINGS</span>
                  <span>EK 11.2.A.4.i</span>
                </div>
                <div className="grid grid-cols-2 gap-2 font-mono">
                  <div className="rounded bg-slate-900/90 p-2 border border-slate-800">
                    <div className="text-[10px] text-slate-400 font-sans">Bulb B₁</div>
                    <div className="text-sky-200 font-bold">
                      {result.arrangement.iB1A.toFixed(2)} A · {result.arrangement.pB1W.toFixed(1)} W
                    </div>
                  </div>
                  <div className="rounded bg-slate-900/90 p-2 border border-slate-800">
                    <div className="text-[10px] text-slate-400 font-sans">
                      {params.arrangement === 'meter_lab' ? 'Meter A / V' : 'Bulb B₂'}
                    </div>
                    <div className="text-amber-200 font-bold">
                      {params.arrangement === 'meter_lab'
                        ? `${result.arrangement.ammeterReadingA.toFixed(1)}A / ${result.arrangement.voltmeterReadingV.toFixed(1)}V`
                        : `${result.arrangement.iB2A.toFixed(2)} A · ${result.arrangement.pB2W.toFixed(1)} W`}
                    </div>
                  </div>
                </div>
                {result.arrangement.faultWarning && (
                  <div className="rounded-md bg-rose-950/60 border border-rose-500/40 p-2 text-[11px] text-rose-200 leading-snug">
                    {result.arrangement.faultWarning}
                  </div>
                )}
              </div>
            )}

            {params.mode === 'schematic_symbols' && (
              <div className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-bold text-sky-300">
                  <span>OFFICIAL CED 8-SYMBOL LEGEND</span>
                  <span>EK 11.2.A.4.ii</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {CED_SYMBOL_ORDER.map((symId) => {
                    const meta = CED_CIRCUIT_SYMBOLS[symId];
                    const selected = params.selectedSymbol === symId;
                    return (
                      <button
                        key={symId}
                        type="button"
                        onClick={() => onApplyPreset({ mode: 'schematic_symbols', selectedSymbol: symId })}
                        className={`flex items-center gap-1.5 px-2 py-1.5 rounded-md border text-left transition-colors ${
                          selected
                            ? 'bg-sky-500/20 border-sky-400/60 text-sky-100'
                            : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <svg viewBox="0 0 52 28" className="w-11 h-6 shrink-0">
                          <CedSymbolGlyphSvg
                            symbol={symId}
                            cx={26}
                            cy={14}
                            variable={selected && result.symbolLab.effectiveVariableActive}
                          />
                        </svg>
                        <span className="text-[10.5px] font-semibold truncate">{meta.name}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  {result.symbolLab.testStateNote}
                </p>
              </div>
            )}
          </div>
        )}

        {/* SKILL 2.C: Compare Physical Quantities Across Scenarios */}
        {activeTab === '2C' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">2.C · Compare Scenarios</h3>
              <span className="text-[10px] text-amber-300 font-semibold">{comparison.ekTag}</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">{comparison.summary}</p>

            <div className="space-y-2">
              {comparison.rows.map((row) => {
                const barPct = Math.min(100, (row.currentA / maxCmpCurrent) * 100);
                return (
                  <div
                    key={row.id}
                    className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-100">{row.label}</span>
                      <button
                        type="button"
                        onClick={() => onApplyPreset(row.preset)}
                        className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-[10px] font-bold text-sky-200 transition-colors"
                      >
                        Load
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-amber-300">I = {row.currentA.toFixed(2)} A</span>
                      <span className="text-sky-300">ΔV = {row.voltageV.toFixed(2)} V</span>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 to-amber-400"
                        style={{ width: `${barPct}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>{row.powerOrMetric}</span>
                      <span className="text-emerald-300 font-medium">{row.highlightNote}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SKILL 3.B: Apply Law / Definition to Make a Claim */}
        {activeTab === '3B' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">3.B · Evaluate Circuit Claims</h3>
              <span className="text-[10px] text-amber-300 font-semibold">Apply Law / Model</span>
            </div>

            {claims.map((claim) => {
              const userChoice = claimAnswers[claim.id];
              const answered = userChoice !== undefined;
              const isCorrect = answered && userChoice === claim.isSupported;
              return (
                <div
                  key={claim.id}
                  className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-sky-400">{claim.ekTag}</span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(claim.preset)}
                      className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-[10px] font-bold text-sky-200"
                    >
                      {claim.presetLabel}
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-200 leading-snug italic">{claim.statement}</p>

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
                      Support Claim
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
                      Refute Claim
                    </button>
                  </div>

                  {answered && (
                    <div
                      className={`rounded-md p-2 text-[11px] leading-snug border ${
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
                        <span>{isCorrect ? 'Correct!' : 'Review the Principle:'}</span>
                      </div>
                      {claim.lawJustification}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* SKILL 3.C: Justify a Claim Using Evidence / Physical Principles */}
        {activeTab === '3C' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-sky-200">3.C · Evidence-Based Justification</h3>
              <span className="text-[10px] text-amber-300 font-semibold">Circuit Reasoning</span>
            </div>

            {justifications.map((item) => {
              const selected = justAnswers[item.id];
              const isCorrect = selected === item.correctOptionId;
              return (
                <div
                  key={item.id}
                  className="rounded-lg border border-sky-500/20 bg-slate-950/75 p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-sky-400">{item.ekTag}</span>
                    <button
                      type="button"
                      onClick={() => onApplyPreset(item.preset)}
                      className="px-2 py-0.5 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-[10px] font-bold text-sky-200"
                    >
                      {item.presetLabel}
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-200 leading-snug">{item.observation}</p>

                  <div className="space-y-1.5">
                    {item.options.map((opt) => {
                      const picked = selected === opt.id;
                      const showRight = selected && opt.id === item.correctOptionId;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setJustAnswers((prev) => ({ ...prev, [item.id]: opt.id }))}
                          className={`w-full text-left px-2.5 py-1.5 rounded-md border text-[11px] leading-snug transition-colors ${
                            picked
                              ? isCorrect
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                : 'bg-rose-500/20 border-rose-400 text-rose-100'
                              : showRight
                                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                                : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {selected && (
                    <div
                      className={`rounded-md p-2 text-[11px] leading-snug border ${
                        isCorrect
                          ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                          : 'bg-amber-950/50 border-amber-500/40 text-amber-200'
                      }`}
                    >
                      {item.evidenceExplanation}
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
