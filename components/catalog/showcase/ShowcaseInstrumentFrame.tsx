'use client';

import React from 'react';
import { tint, type DiagramTokens } from '@/lib/ui/unit-selection-data';

export interface TelemetryMetric {
  id?: string;
  label: React.ReactNode;
  value: string;
  tone?: 'primary' | 'warm' | 'blue' | 'red' | 'neutral';
}

interface ShowcaseInstrumentFrameProps {
  tokens: DiagramTokens;
  metrics: TelemetryMetric[];
  controls: React.ReactNode;
  cue: string;
  children: React.ReactNode;
}

export function clientToSvgPoint(
  svg: SVGSVGElement | null,
  clientX: number,
  clientY: number,
  viewBoxWidth: number,
  viewBoxHeight: number
): { x: number; y: number } | null {
  if (!svg) return null;
  const rect = svg.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  return {
    x: ((clientX - rect.left) / rect.width) * viewBoxWidth,
    y: ((clientY - rect.top) / rect.height) * viewBoxHeight,
  };
}

export const ShowcaseToggle: React.FC<{
  active: boolean;
  onClick: () => void;
  tokens: DiagramTokens;
  children: React.ReactNode;
}> = ({ active, onClick, tokens: T, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    style={
      active
        ? {
            backgroundColor: tint(T.primary, 0.16),
            borderColor: tint(T.primary, 0.45),
            color: T.highlight,
          }
        : undefined
    }
    className={`px-3 py-1.5 rounded-full border text-[12px] font-medium transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
      active
        ? ''
        : 'bg-white/[0.025] border-white/[0.08] text-[#aeb3b5] hover:text-white hover:border-white/20'
    }`}
  >
    {children}
  </button>
);

export const ShowcaseSlider: React.FC<{
  label: string;
  valueLabel: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (val: number) => void;
  tokens: DiagramTokens;
}> = ({ label, valueLabel, min, max, step, value, onChange, tokens: T }) => (
  <label className="inline-flex items-center gap-2.5 text-[12px] text-[#aeb3b5] select-none">
    <span>{label}</span>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={e => onChange(parseFloat(e.target.value))}
      style={{ accentColor: T.primary }}
      className="w-24 sm:w-28 h-1 rounded-full bg-white/15 cursor-pointer"
    />
    <span className="font-tech text-[11px] tabular-nums text-[#e6e4de] min-w-[44px]">
      {valueLabel}
    </span>
  </label>
);

/** Reusable SVG defs: architectural dot grid + semantic arrowheads + focal halo. */
export const InstrumentSvgDefs: React.FC<{ id: string; tokens: DiagramTokens }> = ({
  id,
  tokens: T,
}) => (
  <defs>
    <pattern id={`sg-grid-${id}`} width="22" height="22" patternUnits="userSpaceOnUse">
      <circle cx="1.2" cy="1.2" r="0.7" fill={T.mutedDeep} />
    </pattern>
    <radialGradient id={`sg-glow-${id}`} cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor={T.primary} stopOpacity="0.34" />
      <stop offset="100%" stopColor={T.primary} stopOpacity="0" />
    </radialGradient>
    <radialGradient id={`sg-warm-${id}`} cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor={T.warm} stopOpacity="0.45" />
      <stop offset="100%" stopColor={T.warm} stopOpacity="0" />
    </radialGradient>
    {(['primary', 'warm', 'blue', 'red', 'secondary'] as const).map(k => (
      <marker
        key={k}
        id={`sg-arw-${id}-${k}`}
        viewBox="0 0 10 10"
        refX="7.6"
        refY="5"
        markerWidth="5.4"
        markerHeight="5.4"
        orient="auto-start-reverse"
      >
        <path
          d="M 1.5 1.8 L 8.2 5 L 1.5 8.2"
          fill="none"
          stroke={T[k]}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </marker>
    ))}
  </defs>
);

export const ShowcaseInstrumentFrame: React.FC<ShowcaseInstrumentFrameProps> = ({
  tokens: T,
  metrics,
  controls,
  cue,
  children,
}) => {
  const toneColor = (tone?: TelemetryMetric['tone']) => {
    switch (tone) {
      case 'primary':
        return T.highlight;
      case 'warm':
        return T.warmSoft;
      case 'blue':
        return T.blueSoft;
      case 'red':
        return T.redSoft;
      default:
        return '#ece9e1';
    }
  };

  return (
    <div className="w-full rounded-[26px] border border-white/[0.08] bg-[#0d1211]/80 backdrop-blur-xl shadow-[0_32px_90px_-42px_rgba(0,0,0,0.92)] overflow-hidden flex flex-col">
      {/* Top quantitative telemetry strip — strictly single-row uniform height */}
      <div className="px-5 py-3 border-b border-white/[0.06] flex flex-wrap items-center gap-x-5 gap-y-1 bg-white/[0.015]">
        {metrics.map((m, i) => (
          <div key={m.id ?? (typeof m.label === 'string' ? m.label : String(i))} className="inline-flex items-baseline gap-2">
            <span className="text-[11px] text-[#7c8383]">{m.label}</span>
            <span
              className="font-tech text-[12.5px] font-medium tabular-nums"
              style={{ color: toneColor(m.tone) }}
            >
              {m.value}
            </span>
          </div>
        ))}
      </div>

      {/* Main interactive stage */}
      <div className="relative w-full aspect-[16/10] min-h-[260px] max-h-[430px] flex items-center justify-center bg-black/25">
        {children}
      </div>

      {/* Bottom tactile controls bar + quiet interaction cue */}
      <div className="px-5 py-3 border-t border-white/[0.06] bg-white/[0.012] flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-2.5">{controls}</div>
        <span className="text-[11px] text-[#6d7474]">{cue}</span>
      </div>
    </div>
  );
};
