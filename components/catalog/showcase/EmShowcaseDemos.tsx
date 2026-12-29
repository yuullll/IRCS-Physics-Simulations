'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { tint, type DiagramTokens } from '@/lib/ui/unit-selection-data';
import {
  InstrumentSvgDefs,
  ShowcaseInstrumentFrame,
  ShowcaseSlider,
  ShowcaseToggle,
  clientToSvgPoint,
} from './ShowcaseInstrumentFrame';

interface DemoProps {
  tokens: DiagramTokens;
  isActive: boolean;
  reducedMotion: boolean;
  cue: string;
}

const VW = 560;
const VH = 350;

// ============================================================================
// UNIT 8 — ELECTROSTATICS: Two draggable charges sculpting a live E-field lattice
// ============================================================================
const ElectrostaticsDemo: React.FC<DemoProps> = ({ tokens: T, cue }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef<null | 'q1' | 'q2'>(null);
  const [q1, setQ1] = useState({ x: 185, y: 175 });
  const [q2, setQ2] = useState({ x: 375, y: 175 });
  const [dipole, setDipole] = useState(true); // true: +q / -q, false: +q / +q

  const q2Sign = dipole ? -1 : 1;

  const vectors = useMemo(() => {
    const out: Array<{ x: number; y: number; dx: number; dy: number; alpha: number }> = [];
    for (let gx = 48; gx <= VW - 48; gx += 46) {
      for (let gy = 44; gy <= VH - 44; gy += 44) {
        const dx1 = gx - q1.x;
        const dy1 = gy - q1.y;
        const r1Sq = dx1 * dx1 + dy1 * dy1 + 420;
        const r1 = Math.sqrt(r1Sq);

        const dx2 = gx - q2.x;
        const dy2 = gy - q2.y;
        const r2Sq = dx2 * dx2 + dy2 * dy2 + 420;
        const r2 = Math.sqrt(r2Sq);

        if (r1 < 28 || r2 < 28) continue;

        const ex = dx1 / (r1Sq * r1) + (q2Sign * dx2) / (r2Sq * r2);
        const ey = dy1 / (r1Sq * r1) + (q2Sign * dy2) / (r2Sq * r2);
        const mag = Math.hypot(ex, ey) || 1e-9;
        const strength = Math.min(1, mag * 65000);
        const len = 13 + strength * 11;
        out.push({
          x: gx,
          y: gy,
          dx: (ex / mag) * len,
          dy: (ey / mag) * len,
          alpha: 0.25 + strength * 0.65,
        });
      }
    }
    return out;
  }, [q1, q2, q2Sign]);

  // Field magnitude at midpoint
  const midX = (q1.x + q2.x) * 0.5;
  const midY = (q1.y + q2.y) * 0.5;
  const distM = Math.max(0.4, Math.hypot(q2.x - q1.x, q2.y - q1.y) / 90);
  const eMid = dipole ? (2 * 8.99) / Math.pow(distM * 0.5, 2) : 0;

  const moveCharge = (clientX: number, clientY: number) => {
    const pt = clientToSvgPoint(svgRef.current, clientX, clientY, VW, VH);
    if (!pt) return;
    const clamped = {
      x: Math.max(54, Math.min(VW - 54, pt.x)),
      y: Math.max(54, Math.min(VH - 54, pt.y)),
    };
    if (draggingRef.current === 'q1') setQ1(clamped);
    else if (draggingRef.current === 'q2') setQ2(clamped);
  };

  return (
    <ShowcaseInstrumentFrame
      tokens={T}
      cue={cue}
      metrics={[
        { label: 'Separation', value: `${distM.toFixed(2)} m`, tone: 'neutral' },
        { id: 'emid', label: <>|E<sub>mid</sub>|</>, value: `${eMid.toFixed(1)} N/C`, tone: 'primary' },
        { id: 'flux', label: <>Φ<sub>E</sub>(q₁)</>, value: '+Q / ε₀', tone: 'warm' },
      ]}
      controls={
        <>
          <ShowcaseToggle active={dipole} onClick={() => setDipole(true)} tokens={T}>
            Dipole (+ / −)
          </ShowcaseToggle>
          <ShowcaseToggle active={!dipole} onClick={() => setDipole(false)} tokens={T}>
            Like charges (+ / +)
          </ShowcaseToggle>
        </>
      }
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VW} ${VH}`}
        className="w-full h-full touch-none select-none"
        onPointerMove={e => {
          if (draggingRef.current) moveCharge(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          draggingRef.current = null;
        }}
        onPointerCancel={() => {
          draggingRef.current = null;
        }}
      >
        <InstrumentSvgDefs id="u8" tokens={T} />
        <rect width={VW} height={VH} fill="url(#sg-grid-u8)" opacity="0.55" />

        {/* Live vector field lattice */}
        {vectors.map((v, i) => (
          <line
            key={i}
            x1={v.x - v.dx * 0.45}
            y1={v.y - v.dy * 0.45}
            x2={v.x + v.dx * 0.55}
            y2={v.y + v.dy * 0.55}
            stroke={tint(T.primary, Number(v.alpha.toFixed(2)))}
            strokeWidth="1.4"
            strokeLinecap="round"
            markerEnd="url(#sg-arw-u8-primary)"
          />
        ))}

        {/* Dashed Gaussian surface centered on q1 */}
        <circle
          cx={q1.x}
          cy={q1.y}
          r="52"
          fill={tint(T.warm, 0.04)}
          stroke={tint(T.warm, 0.55)}
          strokeWidth="1.3"
          strokeDasharray="5 4"
        />

        {/* Midpoint marker */}
        <circle cx={midX} cy={midY} r="3" fill={T.secondary} opacity="0.6" />

        {/* Charge 1 (+q) */}
        <g
          className="cursor-grab active:cursor-grabbing"
          onPointerDown={e => {
            draggingRef.current = 'q1';
            e.currentTarget.setPointerCapture(e.pointerId);
            moveCharge(e.clientX, e.clientY);
          }}
        >
          <circle cx={q1.x} cy={q1.y} r="24" fill={tint(T.red, 0.16)} />
          <circle cx={q1.x} cy={q1.y} r="13" fill={T.blockFill} stroke={T.red} strokeWidth="2.4" />
          <text x={q1.x} y={q1.y + 4.5} textAnchor="middle" fill={T.redSoft} fontSize="14" className="font-tech">
            +
          </text>
        </g>

        {/* Charge 2 (-q or +q) */}
        <g
          className="cursor-grab active:cursor-grabbing"
          onPointerDown={e => {
            draggingRef.current = 'q2';
            e.currentTarget.setPointerCapture(e.pointerId);
            moveCharge(e.clientX, e.clientY);
          }}
        >
          <circle cx={q2.x} cy={q2.y} r="24" fill={tint(dipole ? T.primary : T.red, 0.16)} />
          <circle
            cx={q2.x}
            cy={q2.y}
            r="13"
            fill={T.blockFill}
            stroke={dipole ? T.primary : T.red}
            strokeWidth="2.4"
          />
          <text
            x={q2.x}
            y={q2.y + 4.5}
            textAnchor="middle"
            fill={dipole ? T.highlight : T.redSoft}
            fontSize="14"
            className="font-tech"
          >
            {dipole ? '−' : '+'}
          </text>
        </g>
      </svg>
    </ShowcaseInstrumentFrame>
  );
};

// ============================================================================
// UNIT 9 — ELECTRIC POTENTIAL: Equipotential rings + draggable gradient probe
// ============================================================================
const PotentialDemo: React.FC<DemoProps> = ({ tokens: T, cue }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);
  const [positive, setPositive] = useState(true);
  const [probe, setProbe] = useState({ x: 356, y: 132 });

  const srcX = 240;
  const srcY = 175;
  const dx = probe.x - srcX;
  const dy = probe.y - srcY;
  const rPx = Math.max(36, Math.hypot(dx, dy));
  const rM = rPx / 65;
  const sign = positive ? 1 : -1;
  const V = (sign * 9.0) / rM;
  const E = 9.0 / (rM * rM);

  // Field vector E = -∇V points radially outward for +Q, inward for -Q
  const ux = dx / rPx;
  const uy = dy / rPx;
  const eLen = Math.min(72, Math.max(24, E * 14));
  const ex = probe.x + sign * ux * eLen;
  const ey = probe.y + sign * uy * eLen;

  const moveProbe = (clientX: number, clientY: number) => {
    const pt = clientToSvgPoint(svgRef.current, clientX, clientY, VW, VH);
    if (!pt) return;
    let nx = Math.max(40, Math.min(VW - 40, pt.x));
    let ny = Math.max(40, Math.min(VH - 40, pt.y));
    const d = Math.hypot(nx - srcX, ny - srcY);
    if (d < 40) {
      const a = Math.atan2(ny - srcY, nx - srcX);
      nx = srcX + Math.cos(a) * 40;
      ny = srcY + Math.sin(a) * 40;
    }
    setProbe({ x: nx, y: ny });
  };

  return (
    <ShowcaseInstrumentFrame
      tokens={T}
      cue={cue}
      metrics={[
        { label: 'r', value: `${rM.toFixed(2)} m`, tone: 'neutral' },
        { label: 'V(r)', value: `${V >= 0 ? '+' : ''}${V.toFixed(1)} V`, tone: positive ? 'red' : 'primary' },
        { label: '|E| = |−∇V|', value: `${E.toFixed(1)} V/m`, tone: 'warm' },
      ]}
      controls={
        <>
          <ShowcaseToggle active={positive} onClick={() => setPositive(true)} tokens={T}>
            Source +Q
          </ShowcaseToggle>
          <ShowcaseToggle active={!positive} onClick={() => setPositive(false)} tokens={T}>
            Source −Q
          </ShowcaseToggle>
        </>
      }
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VW} ${VH}`}
        className="w-full h-full touch-none select-none"
        onPointerMove={e => {
          if (draggingRef.current) moveProbe(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
      >
        <InstrumentSvgDefs id="u9" tokens={T} />
        <rect width={VW} height={VH} fill="url(#sg-grid-u9)" opacity="0.6" />

        {/* Concentric equipotential contours (evenly spaced in V => r = k/V) */}
        {[46, 68, 102, 152, 214].map((rad, i) => (
          <g key={rad}>
            <circle
              cx={srcX}
              cy={srcY}
              r={rad}
              fill="none"
              stroke={tint(positive ? T.red : T.primary, Number((0.42 - i * 0.065).toFixed(2)))}
              strokeWidth="1.25"
              strokeDasharray="4 4"
            />
            <text
              x={srcX + rad + 5}
              y={srcY + 3}
              fill={T.dim}
              fontSize="9.5"
              className="font-tech"
            >
              {positive ? '+' : '−'}
              {(9 / (rad / 65)).toFixed(0)}V
            </text>
          </g>
        ))}

        {/* Active equipotential contour passing directly through the probe */}
        <circle
          cx={srcX}
          cy={srcY}
          r={rPx}
          fill="none"
          stroke={T.highlight}
          strokeOpacity="0.65"
          strokeWidth="1.6"
        />

        {/* Source charge */}
        <circle cx={srcX} cy={srcY} r="28" fill={tint(positive ? T.red : T.primary, 0.16)} />
        <circle
          cx={srcX}
          cy={srcY}
          r="14"
          fill={T.blockFill}
          stroke={positive ? T.red : T.primary}
          strokeWidth="2.4"
        />
        <text
          x={srcX}
          y={srcY + 4.5}
          textAnchor="middle"
          fill={positive ? T.redSoft : T.highlight}
          fontSize="13"
          className="font-tech"
        >
          {positive ? '+Q' : '−Q'}
        </text>

        {/* Downhill electric field vector E = -∇V */}
        <line
          x1={probe.x}
          y1={probe.y}
          x2={ex}
          y2={ey}
          stroke={T.warm}
          strokeWidth="2.4"
          strokeLinecap="round"
          markerEnd="url(#sg-arw-u9-warm)"
        />
        <text x={ex + 8} y={ey + 4} fill={T.warmSoft} fontSize="11" className="font-tech">
          E = −∇V
        </text>

        {/* Draggable voltage probe */}
        <g
          className="cursor-grab active:cursor-grabbing"
          onPointerDown={e => {
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            moveProbe(e.clientX, e.clientY);
          }}
        >
          <circle cx={probe.x} cy={probe.y} r="19" fill={tint(T.primary, 0.15)} />
          <circle cx={probe.x} cy={probe.y} r="7.5" fill={T.blockFill} stroke={T.highlight} strokeWidth="2.2" />
        </g>
      </svg>
    </ShowcaseInstrumentFrame>
  );
};

// ============================================================================
// UNIT 10 — CAPACITORS & DIELECTRICS: Slide slab in Battery vs Isolated mode
// ============================================================================
const CapacitorDemo: React.FC<DemoProps> = ({ tokens: T, cue }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);
  const [insertion, setInsertion] = useState(0.55); // 0..1 fraction inside plates
  const [batteryConnected, setBatteryConnected] = useState(true);

  const kappa = 4.0;
  const c0 = 12; // pF
  const v0 = 10; // V
  const q0 = c0 * v0; // 120 pC

  // Effective capacitance of partially filled parallel plate: C = C0 * (1 - f + κ f)
  const factor = 1 + (kappa - 1) * insertion;
  const C = c0 * factor;
  const dV = batteryConnected ? v0 : q0 / C;
  const Q = batteryConnected ? C * v0 : q0;
  const U = 0.5 * Q * dV; // pJ

  const plateLeft = 112;
  const plateW = 280;
  const topY = 92;
  const botY = 248;

  const slabLeft = plateLeft + (1 - insertion) * plateW;

  const updateSlab = (clientX: number) => {
    const pt = clientToSvgPoint(svgRef.current, clientX, 0, VW, VH);
    if (!pt) return;
    // Pointer controls center of slab
    const rawLeft = pt.x - plateW * 0.5;
    const f = 1 - (rawLeft - plateLeft) / plateW;
    setInsertion(Number(Math.max(0, Math.min(1, f)).toFixed(2)));
  };

  const chargeMarks = Math.round(5 + (Q / (c0 * kappa * v0)) * 9);
  const fieldOpacity = Math.max(0.22, dV / v0);

  return (
    <ShowcaseInstrumentFrame
      tokens={T}
      cue={cue}
      metrics={[
        { label: 'C', value: `${C.toFixed(1)} pF`, tone: 'primary' },
        { label: 'ΔV', value: `${dV.toFixed(1)} V`, tone: 'warm' },
        { label: 'Q', value: `${Q.toFixed(0)} pC`, tone: 'red' },
        { id: 'uc', label: <>U<sub>C</sub></>, value: `${(U / 1000).toFixed(2)} nJ`, tone: 'blue' },
      ]}
      controls={
        <>
          <ShowcaseToggle active={batteryConnected} onClick={() => setBatteryConnected(true)} tokens={T}>
            Battery (ΔV fixed)
          </ShowcaseToggle>
          <ShowcaseToggle active={!batteryConnected} onClick={() => setBatteryConnected(false)} tokens={T}>
            Isolated (Q fixed)
          </ShowcaseToggle>
          <ShowcaseSlider
            label="Slab"
            valueLabel={`${Math.round(insertion * 100)}%`}
            min={0}
            max={1}
            step={0.02}
            value={insertion}
            onChange={setInsertion}
            tokens={T}
          />
        </>
      }
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VW} ${VH}`}
        className="w-full h-full touch-none select-none"
        onPointerMove={e => {
          if (draggingRef.current) updateSlab(e.clientX);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
      >
        <InstrumentSvgDefs id="u10" tokens={T} />
        <rect width={VW} height={VH} fill="url(#sg-grid-u10)" opacity="0.6" />

        {/* Battery schematic loop on left when connected */}
        {batteryConnected && (
          <g stroke={T.muted} strokeWidth="1.6" fill="none">
            <path d={`M ${plateLeft} ${topY + 5} H 48 V 156`} />
            <path d={`M ${plateLeft} ${botY + 5} H 48 V 184`} />
            <line x1="34" y1="156" x2="62" y2="156" stroke={T.warm} strokeWidth="2.4" />
            <line x1="40" y1="168" x2="56" y2="168" stroke={T.secondary} strokeWidth="2" />
            <line x1="34" y1="178" x2="62" y2="178" stroke={T.warm} strokeWidth="2.4" />
            <line x1="40" y1="184" x2="56" y2="184" stroke={T.secondary} strokeWidth="2" />
            <text x="48" y="206" textAnchor="middle" fill={T.warmSoft} fontSize="10.5" stroke="none" className="font-tech">
              10V
            </text>
          </g>
        )}

        {/* Electric field lines between plates */}
        {Array.from({ length: 7 }).map((_, i) => {
          const lx = plateLeft + 20 + i * 40;
          const insideSlab = lx >= slabLeft;
          const op = insideSlab && !batteryConnected ? fieldOpacity : 0.72;
          return (
            <line
              key={i}
              x1={lx}
              y1={topY + 18}
              x2={lx}
              y2={botY - 12}
              stroke={tint(T.primary, Number(op.toFixed(2)))}
              strokeWidth="1.5"
              strokeDasharray="4 4"
              markerEnd="url(#sg-arw-u10-primary)"
            />
          );
        })}

        {/* Top plate (+Q) & Bottom plate (-Q) */}
        <rect x={plateLeft} y={topY} width={plateW} height="10" rx="3" fill={T.red} opacity="0.88" />
        <rect x={plateLeft} y={botY} width={plateW} height="10" rx="3" fill={T.primary} opacity="0.88" />

        {/* Dynamic charge density symbols along plates */}
        {Array.from({ length: chargeMarks }).map((_, i) => {
          const cx = plateLeft + 14 + (i / Math.max(1, chargeMarks - 1)) * (plateW - 28);
          return (
            <g key={i} className="font-tech" fontSize="11" textAnchor="middle">
              <text x={cx} y={topY - 8} fill={T.redSoft}>
                +
              </text>
              <text x={cx} y={botY + 25} fill={T.highlight}>
                −
              </text>
            </g>
          );
        })}

        {/* Draggable dielectric slab (κ = 4.0) */}
        <g
          className="cursor-grab active:cursor-grabbing"
          onPointerDown={e => {
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateSlab(e.clientX);
          }}
        >
          <rect
            x={slabLeft}
            y={topY + 24}
            width={plateW}
            height={botY - topY - 38}
            rx="10"
            fill={tint(T.primary, 0.14)}
            stroke={T.highlight}
            strokeWidth="1.8"
          />
          {/* Induced bound dipoles inside the dielectric */}
          {[0.2, 0.4, 0.6, 0.8].map(f => {
            const dx = slabLeft + f * plateW;
            if (dx > VW - 16) return null;
            return (
              <g key={f} opacity="0.8">
                <rect x={dx - 9} y="146" width="18" height="44" rx="9" fill="none" stroke={T.secondary} strokeWidth="1.1" />
                <text x={dx} y="162" textAnchor="middle" fill={T.highlight} fontSize="11" className="font-tech">
                  −
                </text>
                <text x={dx} y="184" textAnchor="middle" fill={T.redSoft} fontSize="11" className="font-tech">
                  +
                </text>
              </g>
            );
          })}
          <text
            x={Math.min(VW - 44, slabLeft + 26)}
            y="136"
            fill={T.highlight}
            fontSize="11.5"
            className="font-tech"
          >
            κ = 4.0
          </text>
        </g>
      </svg>
    </ShowcaseInstrumentFrame>
  );
};

// ============================================================================
// UNIT 11 — ELECTRIC CIRCUITS: Series vs Parallel topology + live carrier flow
// ============================================================================
const CircuitsDemo: React.FC<DemoProps> = ({ tokens: T, isActive, reducedMotion, cue }) => {
  const [parallel, setParallel] = useState(true);
  const [emf, setEmf] = useState(12);
  const [tick, setTick] = useState(0);

  const r1 = 4;
  const r2 = 8;
  const rEq = parallel ? (r1 * r2) / (r1 + r2) : r1 + r2;
  const iTotal = emf / rEq;
  const i1 = parallel ? emf / r1 : iTotal;
  const i2 = parallel ? emf / r2 : iTotal;
  const power = emf * iTotal;

  useEffect(() => {
    if (!isActive || reducedMotion) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setTick(t => (t + dt * iTotal * 14) % 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [isActive, reducedMotion, iTotal]);

  const dotsAlong = (x1: number, y1: number, x2: number, y2: number, count: number, offset: number) => {
    const res: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < count; i++) {
      const f = ((i / count) + offset) % 1;
      res.push({ x: x1 + (x2 - x1) * f, y: y1 + (y2 - y1) * f });
    }
    return res;
  };

  const baseOff = (tick * 0.015) % 1;
  const branch1Off = (tick * 0.015 * (i1 / iTotal)) % 1;
  const branch2Off = (tick * 0.015 * (i2 / iTotal)) % 1;

  return (
    <ShowcaseInstrumentFrame
      tokens={T}
      cue={cue}
      metrics={[
        { id: 'req', label: <>R<sub>eq</sub></>, value: `${rEq.toFixed(2)} Ω`, tone: 'neutral' },
        { id: 'itot', label: <>I<sub>total</sub></>, value: `${iTotal.toFixed(2)} A`, tone: 'primary' },
        { label: 'I₁ / I₂', value: `${i1.toFixed(1)} / ${i2.toFixed(1)} A`, tone: 'blue' },
        { label: 'Power', value: `${power.toFixed(1)} W`, tone: 'warm' },
      ]}
      controls={
        <>
          <ShowcaseToggle active={parallel} onClick={() => setParallel(true)} tokens={T}>
            Parallel
          </ShowcaseToggle>
          <ShowcaseToggle active={!parallel} onClick={() => setParallel(false)} tokens={T}>
            Series
          </ShowcaseToggle>
          <ShowcaseSlider
            label="EMF ℰ"
            valueLabel={`${emf} V`}
            min={3}
            max={18}
            step={1}
            value={emf}
            onChange={setEmf}
            tokens={T}
          />
        </>
      }
    >
      <svg viewBox={`0 0 ${VW} ${VH}`} className="w-full h-full select-none">
        <InstrumentSvgDefs id="u11" tokens={T} />
        <rect width={VW} height={VH} fill="url(#sg-grid-u11)" opacity="0.6" />

        {/* Left battery column */}
        <line x1="92" y1="84" x2="92" y2="154" stroke={T.secondary} strokeWidth="2.2" />
        <line x1="92" y1="196" x2="92" y2="270" stroke={T.secondary} strokeWidth="2.2" />
        <line x1="72" y1="154" x2="112" y2="154" stroke={T.warm} strokeWidth="3" />
        <line x1="81" y1="168" x2="103" y2="168" stroke={T.secondary} strokeWidth="2.2" />
        <line x1="72" y1="182" x2="112" y2="182" stroke={T.warm} strokeWidth="3" />
        <line x1="81" y1="196" x2="103" y2="196" stroke={T.secondary} strokeWidth="2.2" />
        <text x="54" y="180" textAnchor="end" fill={T.warmSoft} fontSize="12" className="font-tech">
          {emf}V
        </text>

        {parallel ? (
          <>
            {/* Parallel bus wires */}
            <path d="M 92 84 H 466 V 270 H 92" fill="none" stroke={T.secondary} strokeWidth="2.2" />
            <line x1="306" y1="84" x2="306" y2="270" stroke={T.secondary} strokeWidth="2.2" />

            {/* Resistor R1 = 4Ω on middle vertical branch */}
            <rect x="292" y="138" width="28" height="74" rx="6" fill={T.blockFill} stroke={T.primary} strokeWidth="2" />
            <text x="330" y="170" fill={T.highlight} fontSize="11.5" className="font-tech">
              R₁ = 4Ω
            </text>
            <text x="330" y="186" fill={T.dim} fontSize="10.5" className="font-tech">
              {i1.toFixed(2)} A
            </text>

            {/* Resistor R2 = 8Ω on outer right branch */}
            <rect x="452" y="138" width="28" height="74" rx="6" fill={T.blockFill} stroke={T.warm} strokeWidth="2" />
            <text x="442" y="170" textAnchor="end" fill={T.warmSoft} fontSize="11.5" className="font-tech">
              R₂ = 8Ω
            </text>
            <text x="442" y="186" textAnchor="end" fill={T.dim} fontSize="10.5" className="font-tech">
              {i2.toFixed(2)} A
            </text>

            {/* Junction nodes */}
            <circle cx="306" cy="84" r="4.5" fill={T.warm} />
            <circle cx="306" cy="270" r="4.5" fill={T.warm} />

            {/* Animated current carrier dots */}
            {dotsAlong(96, 84, 302, 84, 5, baseOff).map((pt, i) => (
              <circle key={`t-${i}`} cx={pt.x} cy={pt.y} r="3.4" fill={T.highlight} />
            ))}
            {dotsAlong(302, 270, 96, 270, 5, baseOff).map((pt, i) => (
              <circle key={`b-${i}`} cx={pt.x} cy={pt.y} r="3.4" fill={T.highlight} />
            ))}
            {dotsAlong(306, 92, 306, 262, 4, branch1Off).map((pt, i) => (
              <circle key={`m-${i}`} cx={pt.x} cy={pt.y} r="3.1" fill={T.primary} />
            ))}
            {dotsAlong(466, 92, 466, 262, 4, branch2Off).map((pt, i) => (
              <circle key={`r-${i}`} cx={pt.x} cy={pt.y} r="3.1" fill={T.warm} />
            ))}
          </>
        ) : (
          <>
            {/* Single series loop */}
            <path d="M 92 84 H 466 V 270 H 92" fill="none" stroke={T.secondary} strokeWidth="2.2" />

            {/* Resistor R1 = 4Ω on top wire */}
            <rect x="176" y="70" width="76" height="28" rx="6" fill={T.blockFill} stroke={T.primary} strokeWidth="2" />
            <text x="214" y="60" textAnchor="middle" fill={T.highlight} fontSize="11.5" className="font-tech">
              R₁ = 4Ω
            </text>

            {/* Resistor R2 = 8Ω on top wire */}
            <rect x="318" y="70" width="76" height="28" rx="6" fill={T.blockFill} stroke={T.warm} strokeWidth="2" />
            <text x="356" y="60" textAnchor="middle" fill={T.warmSoft} fontSize="11.5" className="font-tech">
              R₂ = 8Ω
            </text>

            {/* Uniform current dots around single loop */}
            {dotsAlong(96, 84, 462, 84, 6, baseOff).map((pt, i) => (
              <circle key={`st-${i}`} cx={pt.x} cy={pt.y} r="3.3" fill={T.highlight} />
            ))}
            {dotsAlong(466, 88, 466, 266, 3, baseOff).map((pt, i) => (
              <circle key={`sr-${i}`} cx={pt.x} cy={pt.y} r="3.3" fill={T.highlight} />
            ))}
            {dotsAlong(462, 270, 96, 270, 6, baseOff).map((pt, i) => (
              <circle key={`sb-${i}`} cx={pt.x} cy={pt.y} r="3.3" fill={T.highlight} />
            ))}
          </>
        )}
      </svg>
    </ShowcaseInstrumentFrame>
  );
};

// ============================================================================
// UNIT 12 — MAGNETISM: Lorentz force cyclotron arc in uniform B-field
// ============================================================================
const MagnetismDemo: React.FC<DemoProps> = ({ tokens: T, isActive, reducedMotion, cue }) => {
  const [speed, setSpeed] = useState(5.5); // 3..8
  const [positive, setPositive] = useState(true);
  const [strongB, setStrongB] = useState(false);
  const [tParam, setTParam] = useState(0.45);

  const bField = strongB ? 2.0 : 1.0; // T (into page)
  // Radius r = mv / (|q| B)
  const rMeters = speed / (bField * 2.5);
  const rPx = Math.max(46, Math.min(138, rMeters * 46));

  useEffect(() => {
    if (!isActive || reducedMotion) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      setTParam(p => (p + dt * 0.38) % 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [isActive, reducedMotion]);

  // Particle enters horizontally from left at (120, 175) into uniform B into page (×).
  // For +q moving +x with B into page (-z), v × B points +y (upward on screen = -y SVG).
  const entryX = 112;
  const entryY = 175;
  const dir = positive ? -1 : 1; // SVG y direction of center (-1 = curves upward, +1 = curves downward)
  const centerX = entryX + 90;
  const centerY = entryY + dir * rPx;

  // Particle orbits full circle inside B region centered at (centerX, centerY)
  const startAngle = dir === -1 ? Math.PI / 2 : -Math.PI / 2;
  const sweepDir = dir === -1 ? -1 : 1; // CCW on screen if curving up
  const ang = startAngle + sweepDir * tParam * Math.PI * 2;
  const px = centerX + Math.cos(ang) * rPx;
  const py = centerY + Math.sin(ang) * rPx;

  // Tangent velocity direction
  const tvx = -Math.sin(ang) * sweepDir;
  const tvy = Math.cos(ang) * sweepDir;
  // Inward radial Lorentz force direction
  const fx = (centerX - px) / rPx;
  const fy = (centerY - py) / rPx;

  return (
    <ShowcaseInstrumentFrame
      tokens={T}
      cue={cue}
      metrics={[
        { label: 'r = mv/qB', value: `${rMeters.toFixed(2)} m`, tone: 'primary' },
        { label: 'Charge', value: positive ? '+q' : '−q', tone: positive ? 'red' : 'blue' },
        { label: 'B (into page)', value: `${bField.toFixed(1)} T`, tone: 'warm' },
      ]}
      controls={
        <>
          <ShowcaseToggle active={positive} onClick={() => setPositive(p => !p)} tokens={T}>
            Charge {positive ? '+q' : '−q'}
          </ShowcaseToggle>
          <ShowcaseToggle active={strongB} onClick={() => setStrongB(b => !b)} tokens={T}>
            Field B {strongB ? '2.0 T' : '1.0 T'}
          </ShowcaseToggle>
          <ShowcaseSlider
            label="Speed v"
            valueLabel={`${speed.toFixed(1)}`}
            min={3}
            max={8}
            step={0.5}
            value={speed}
            onChange={setSpeed}
            tokens={T}
          />
        </>
      }
    >
      <svg viewBox={`0 0 ${VW} ${VH}`} className="w-full h-full select-none">
        <InstrumentSvgDefs id="u12" tokens={T} />
        <rect width={VW} height={VH} fill="url(#sg-grid-u12)" opacity="0.5" />

        {/* Uniform B-field into page (×) lattice */}
        {Array.from({ length: 8 }).map((_, col) =>
          Array.from({ length: 5 }).map((__, row) => {
            const bx = 74 + col * 60;
            const by = 52 + row * 62;
            const sz = strongB ? 5.2 : 3.8;
            return (
              <g key={`${col}-${row}`} stroke={T.muted} strokeOpacity={strongB ? 0.65 : 0.42} strokeWidth="1.2">
                <line x1={bx - sz} y1={by - sz} x2={bx + sz} y2={by + sz} />
                <line x1={bx - sz} y1={by + sz} x2={bx + sz} y2={by - sz} />
              </g>
            );
          })
        )}

        {/* Cyclotron circular orbit */}
        <circle
          cx={centerX}
          cy={centerY}
          r={rPx}
          fill="none"
          stroke={tint(T.primary, 0.55)}
          strokeWidth="2"
          strokeDasharray="6 5"
        />
        <line x1={centerX} y1={centerY} x2={px} y2={py} stroke={T.mutedDeep} strokeWidth="1" strokeDasharray="3 3" />
        <circle cx={centerX} cy={centerY} r="2.8" fill={T.dim} />

        {/* Velocity vector v (tangent) */}
        <line
          x1={px}
          y1={py}
          x2={px + tvx * (28 + speed * 4.5)}
          y2={py + tvy * (28 + speed * 4.5)}
          stroke={T.primary}
          strokeWidth="2.2"
          strokeLinecap="round"
          markerEnd="url(#sg-arw-u12-primary)"
        />
        {/* Magnetic Lorentz force F_B (strictly radial inward) */}
        <line
          x1={px}
          y1={py}
          x2={px + fx * (28 + bField * 14)}
          y2={py + fy * (28 + bField * 14)}
          stroke={T.warm}
          strokeWidth="2.2"
          strokeLinecap="round"
          markerEnd="url(#sg-arw-u12-warm)"
        />

        {/* Moving charged particle */}
        <circle cx={px} cy={py} r="16" fill={tint(positive ? T.red : T.primary, 0.22)} />
        <circle
          cx={px}
          cy={py}
          r="8.5"
          fill={T.blockFill}
          stroke={positive ? T.red : T.primary}
          strokeWidth="2.2"
        />
        <text
          x={px}
          y={py + 3.5}
          textAnchor="middle"
          fill={positive ? T.redSoft : T.highlight}
          fontSize="11"
          className="font-tech"
        >
          {positive ? '+' : '−'}
        </text>

        {/* Legend */}
        <g transform="translate(36, 30)" className="font-tech" fontSize="10.5">
          <text x="0" y="0" fill={T.highlight}>
            v (tangent)
          </text>
          <text x="90" y="0" fill={T.warmSoft}>
            F<tspan dy="2.5" fontSize="8">B</tspan><tspan dy="-2.5"> = q(v × B)</tspan>
          </text>
        </g>
      </svg>
    </ShowcaseInstrumentFrame>
  );
};

// ============================================================================
// UNIT 13 — INDUCTION: Drag bar magnet through coil to drive Faraday's emf
// ============================================================================
const InductionDemo: React.FC<DemoProps> = ({ tokens: T, isActive, reducedMotion, cue }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);
  const [flipped, setFlipped] = useState(false); // false: S-N (N faces right toward coil)
  const [autoSweep, setAutoSweep] = useState(true);
  const stateRef = useRef({ magX: 280, lastX: 274, emf: 1.85, phase: 0.26 });
  const [view, setView] = useState({ magX: 280, flux: 0.92, emf: 1.85 });

  const coilCenterX = 338;
  const polarity = flipped ? -1 : 1;

  // Smooth Gaussian magnetic flux through the coil as magnet center passes coilCenterX
  const calcFlux = (mx: number, pol: number) => {
    const d = (mx - coilCenterX) / 86;
    return pol * 1.45 * Math.exp(-d * d);
  };

  useEffect(() => {
    if (!isActive || reducedMotion) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.max(0.008, Math.min(0.04, (now - last) / 1000));
      last = now;
      const st = stateRef.current;

      if (!draggingRef.current && autoSweep) {
        st.phase += dt * 1.35;
        st.magX = 248 + Math.sin(st.phase) * 124;
      }

      const fNow = calcFlux(st.magX, polarity);
      const fPrev = calcFlux(st.lastX, polarity);
      const rawEmf = -((fNow - fPrev) / dt) * 2.2;
      st.emf += (rawEmf - st.emf) * 0.25;
      st.lastX = st.magX;

      setView({ magX: st.magX, flux: fNow, emf: st.emf });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [isActive, reducedMotion, autoSweep, polarity]);

  const moveMagnet = (clientX: number) => {
    const pt = clientToSvgPoint(svgRef.current, clientX, 0, VW, VH);
    if (!pt) return;
    const clamped = Math.max(82, Math.min(410, pt.x));
    stateRef.current.magX = clamped;
    if (reducedMotion) {
      const fNow = calcFlux(clamped, polarity);
      const fPrev = calcFlux(stateRef.current.lastX, polarity);
      const rawEmf = -(fNow - fPrev) * 18;
      stateRef.current.lastX = clamped;
      stateRef.current.emf = rawEmf;
      setView({ magX: clamped, flux: fNow, emf: rawEmf });
    }
  };

  const brightness = Math.min(1, Math.abs(view.emf) / 3.8);
  const coilY = 172;
  const bulbX = 486;
  const bulbY = 172;

  return (
    <ShowcaseInstrumentFrame
      tokens={T}
      cue={cue}
      metrics={[
        { id: 'phib', label: <>Φ<sub>B</sub></>, value: `${view.flux >= 0 ? '+' : ''}${view.flux.toFixed(2)} Wb`, tone: 'primary' },
        { id: 'emf', label: 'ℰ = −dΦ/dt', value: `${view.emf >= 0 ? '+' : ''}${view.emf.toFixed(2)} V`, tone: 'warm' },
        { label: 'Bulb', value: brightness > 0.1 ? `${Math.round(brightness * 100)}%` : 'Idle', tone: brightness > 0.1 ? 'warm' : 'neutral' },
      ]}
      controls={
        <>
          <ShowcaseToggle active={autoSweep} onClick={() => setAutoSweep(a => !a)} tokens={T}>
            Auto sweep {autoSweep ? 'on' : 'off'}
          </ShowcaseToggle>
          <ShowcaseToggle active={flipped} onClick={() => setFlipped(f => !f)} tokens={T}>
            Flip polarity ({flipped ? 'N–S' : 'S–N'})
          </ShowcaseToggle>
        </>
      }
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VW} ${VH}`}
        className="w-full h-full touch-none select-none"
        onPointerMove={e => {
          if (draggingRef.current) moveMagnet(e.clientX);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
      >
        <InstrumentSvgDefs id="u13" tokens={T} />
        <rect width={VW} height={VH} fill="url(#sg-grid-u13)" opacity="0.6" />

        {/* Back halves of copper solenoid loops */}
        {[-36, -18, 0, 18, 36].map(dx => (
          <path
            key={`bk-${dx}`}
            d={`M ${coilCenterX + dx} ${coilY - 58} A 16 58 0 0 0 ${coilCenterX + dx} ${coilY + 58}`}
            fill="none"
            stroke={tint(T.warm, 0.35)}
            strokeWidth="3"
          />
        ))}

        {/* Circuit wire from solenoid to indicator bulb */}
        <path
          d={`M ${coilCenterX - 36} ${coilY + 58} V 286 H ${bulbX} V ${bulbY + 24}`}
          fill="none"
          stroke={T.secondary}
          strokeWidth="2"
        />
        <path
          d={`M ${coilCenterX + 36} ${coilY - 58} V 68 H ${bulbX} V ${bulbY - 24}`}
          fill="none"
          stroke={T.secondary}
          strokeWidth="2"
        />

        {/* Dynamic magnetic field flux ellipses around magnet */}
        {[46, 78].map((ry, i) => (
          <ellipse
            key={ry}
            cx={view.magX}
            cy={coilY}
            rx={78 + i * 26}
            ry={ry}
            fill="none"
            stroke={tint(T.primary, Number((0.35 - i * 0.12).toFixed(2)))}
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
        ))}

        {/* Draggable Bar Magnet */}
        <g
          className="cursor-grab active:cursor-grabbing"
          onPointerDown={e => {
            draggingRef.current = true;
            setAutoSweep(false);
            e.currentTarget.setPointerCapture(e.pointerId);
            moveMagnet(e.clientX);
          }}
        >
          <rect
            x={view.magX - 52}
            y={coilY - 20}
            width="52"
            height="40"
            rx="4"
            fill={tint(flipped ? T.red : T.primary, 0.78)}
            stroke={flipped ? T.redSoft : T.highlight}
            strokeWidth="1.5"
          />
          <rect
            x={view.magX}
            y={coilY - 20}
            width="52"
            height="40"
            rx="4"
            fill={tint(flipped ? T.primary : T.red, 0.78)}
            stroke={flipped ? T.highlight : T.redSoft}
            strokeWidth="1.5"
          />
          <text x={view.magX - 26} y={coilY + 5} textAnchor="middle" fill="#0b0f0e" fontSize="13" fontWeight="700" className="font-tech">
            {flipped ? 'N' : 'S'}
          </text>
          <text x={view.magX + 26} y={coilY + 5} textAnchor="middle" fill="#0b0f0e" fontSize="13" fontWeight="700" className="font-tech">
            {flipped ? 'S' : 'N'}
          </text>
        </g>

        {/* Front halves of copper solenoid loops (over magnet for authentic 3D depth) */}
        {[-36, -18, 0, 18, 36].map(dx => (
          <path
            key={`fr-${dx}`}
            d={`M ${coilCenterX + dx} ${coilY - 58} A 16 58 0 0 1 ${coilCenterX + dx} ${coilY + 58}`}
            fill="none"
            stroke={tint(T.warm, 0.85)}
            strokeWidth="3.2"
          />
        ))}

        {/* Lenz opposing induced B_ind arrow when emf is active */}
        {Math.abs(view.emf) > 0.25 && (
          <g>
            <line
              x1={coilCenterX}
              y1={coilY - 82}
              x2={coilCenterX + Math.sign(view.emf) * Math.min(54, Math.abs(view.emf) * 16)}
              y2={coilY - 82}
              stroke={T.warm}
              strokeWidth="2.2"
              strokeLinecap="round"
              markerEnd="url(#sg-arw-u13-warm)"
            />
            <text x={coilCenterX} y={coilY - 92} textAnchor="middle" fill={T.warmSoft} fontSize="10.5" className="font-tech">
              Lenz B<tspan dy="2.5" fontSize="8">ind</tspan>
            </text>
          </g>
        )}

        {/* Indicator Bulb responding to instantaneous |ℰ| */}
        <circle cx={bulbX} cy={bulbY} r={22 + brightness * 32} fill="url(#sg-warm-u13)" opacity={brightness} />
        <circle
          cx={bulbX}
          cy={bulbY}
          r="21"
          fill={tint(T.warm, Number((0.08 + brightness * 0.52).toFixed(2)))}
          stroke={brightness > 0.12 ? T.warmSoft : T.muted}
          strokeWidth="2"
        />
        <path
          d={`M ${bulbX - 7} ${bulbY + 10} L ${bulbX - 4} ${bulbY - 4} Q ${bulbX} ${bulbY - 10} ${bulbX + 4} ${bulbY - 4} L ${bulbX + 7} ${bulbY + 10}`}
          fill="none"
          stroke={brightness > 0.12 ? '#fff8e1' : T.dim}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </ShowcaseInstrumentFrame>
  );
};

export const EmShowcaseDemo: React.FC<{
  unitNumber: number;
  tokens: DiagramTokens;
  isActive: boolean;
  reducedMotion: boolean;
  cue: string;
}> = ({ unitNumber, tokens, isActive, reducedMotion, cue }) => {
  const props = { tokens, isActive, reducedMotion, cue };
  switch (unitNumber) {
    case 8:
      return <ElectrostaticsDemo {...props} />;
    case 9:
      return <PotentialDemo {...props} />;
    case 10:
      return <CapacitorDemo {...props} />;
    case 11:
      return <CircuitsDemo {...props} />;
    case 12:
      return <MagnetismDemo {...props} />;
    default:
      return <InductionDemo {...props} />;
  }
};
