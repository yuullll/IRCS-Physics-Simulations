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
// UNIT 1 — KINEMATICS: Draggable launch velocity vector + real quadratic drag
// ============================================================================
const KinematicsDemo: React.FC<DemoProps> = ({ tokens: T, isActive, reducedMotion, cue }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);
  const [speed, setSpeed] = useState(24); // m/s (12..34)
  const [angleDeg, setAngleDeg] = useState(44); // deg (15..78)
  const [airDrag, setAirDrag] = useState(true);
  const [phase, setPhase] = useState(0.38);

  useEffect(() => {
    if (!isActive || reducedMotion) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setPhase(p => (p + dt * 0.28) % 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isActive, reducedMotion]);

  const originX = 56;
  const groundY = 296;
  const pxPerM = 4.6;
  const g = 9.81;

  const { vacPath, dragPath, activePts, rangeM, peakM, tipX, tipY } = useMemo(() => {
    const rad = (angleDeg * Math.PI) / 180;
    const vx0 = speed * Math.cos(rad);
    const vy0 = speed * Math.sin(rad);

    // Ideal vacuum trajectory
    const tFlightVac = (2 * vy0) / g;
    const vacPts: Array<{ x: number; y: number; vx: number; vy: number }> = [];
    for (let i = 0; i <= 56; i++) {
      const t = (i / 56) * tFlightVac;
      const xm = vx0 * t;
      const ym = Math.max(0, vy0 * t - 0.5 * g * t * t);
      vacPts.push({
        x: originX + xm * pxPerM,
        y: groundY - ym * pxPerM,
        vx: vx0,
        vy: vy0 - g * t,
      });
    }

    // Quadratic drag trajectory (RK2 integration)
    const k = 0.016;
    const dPts: Array<{ x: number; y: number; vx: number; vy: number }> = [];
    let x = 0;
    let y = 0;
    let vx = vx0;
    let vy = vy0;
    const dt = 0.04;
    let maxY = 0;
    dPts.push({ x: originX, y: groundY, vx, vy });
    for (let step = 0; step < 260; step++) {
      const v = Math.hypot(vx, vy);
      const ax = -k * v * vx;
      const ay = -g - k * v * vy;
      const mx = vx + 0.5 * ax * dt;
      const my = vy + 0.5 * ay * dt;
      const mv = Math.hypot(mx, my);
      const ax2 = -k * mv * mx;
      const ay2 = -g - k * mv * my;
      const nx = x + mx * dt;
      const ny = y + my * dt;
      vx += ax2 * dt;
      vy += ay2 * dt;
      if (ny <= 0 && step > 1) {
        const frac = y / Math.max(1e-5, y - ny);
        const lx = x + (nx - x) * frac;
        dPts.push({ x: originX + lx * pxPerM, y: groundY, vx, vy });
        x = lx;
        break;
      }
      x = nx;
      y = ny;
      if (y > maxY) maxY = y;
      dPts.push({ x: originX + x * pxPerM, y: groundY - y * pxPerM, vx, vy });
    }

    const toPath = (pts: Array<{ x: number; y: number }>) =>
      pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

    const chosen = airDrag ? dPts : vacPts;
    const chosenRange = airDrag ? x : vx0 * tFlightVac;
    const chosenPeak = airDrag ? maxY : (vy0 * vy0) / (2 * g);
    const vecScale = 3.2;

    return {
      vacPath: toPath(vacPts),
      dragPath: toPath(dPts),
      activePts: chosen,
      rangeM: chosenRange,
      peakM: chosenPeak,
      tipX: originX + vx0 * vecScale,
      tipY: groundY - vy0 * vecScale,
    };
  }, [speed, angleDeg, airDrag]);

  const idx = Math.min(activePts.length - 1, Math.floor(phase * (activePts.length - 1)));
  const cur = activePts[idx] ?? activePts[0];
  const vMag = Math.hypot(cur.vx, cur.vy) || 1;
  const tanScale = Math.min(44, vMag * 1.55);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const pt = clientToSvgPoint(svgRef.current, clientX, clientY, VW, VH);
    if (!pt) return;
    const dx = Math.max(12, pt.x - originX);
    const dy = Math.max(12, groundY - pt.y);
    const rawAngle = (Math.atan2(dy, dx) * 180) / Math.PI;
    const clampedAngle = Math.max(15, Math.min(78, rawAngle));
    const rawSpeed = Math.hypot(dx, dy) / 3.2;
    const clampedSpeed = Math.max(12, Math.min(34, rawSpeed));
    setAngleDeg(Math.round(clampedAngle));
    setSpeed(Number(clampedSpeed.toFixed(1)));
  };

  return (
    <ShowcaseInstrumentFrame
      tokens={T}
      cue={cue}
      metrics={[
        { label: 'v₀', value: `${speed.toFixed(1)} m/s`, tone: 'primary' },
        { label: 'θ', value: `${angleDeg}°`, tone: 'warm' },
        { label: 'Range', value: `${rangeM.toFixed(1)} m`, tone: 'blue' },
        { label: 'Apex', value: `${peakM.toFixed(1)} m`, tone: 'neutral' },
      ]}
      controls={
        <>
          <ShowcaseToggle active={airDrag} onClick={() => setAirDrag(d => !d)} tokens={T}>
            Air drag {airDrag ? 'on' : 'off'}
          </ShowcaseToggle>
          <ShowcaseToggle
            active={false}
            onClick={() => {
              setSpeed(24);
              setAngleDeg(44);
              setAirDrag(true);
            }}
            tokens={T}
          >
            Reset launch
          </ShowcaseToggle>
        </>
      }
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VW} ${VH}`}
        className="w-full h-full touch-none select-none"
        onPointerMove={e => {
          if (draggingRef.current) updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
      >
        <InstrumentSvgDefs id="u1" tokens={T} />
        <rect width={VW} height={VH} fill="url(#sg-grid-u1)" opacity="0.65" />

        {/* Ground & altitude axis */}
        <line x1="28" y1={groundY} x2={VW - 24} y2={groundY} stroke={T.muted} strokeWidth="1.2" />
        <line x1={originX} y1={groundY} x2={originX} y2="34" stroke={T.mutedDeep} strokeWidth="1" strokeDasharray="3 4" />
        {[20, 40, 60, 80].map(m => (
          <g key={m}>
            <line
              x1={originX + m * pxPerM}
              y1={groundY - 4}
              x2={originX + m * pxPerM}
              y2={groundY + 4}
              stroke={T.muted}
              strokeWidth="1"
            />
            <text
              x={originX + m * pxPerM}
              y={groundY + 18}
              textAnchor="middle"
              fill={T.dim}
              fontSize="10"
              className="font-tech"
            >
              {m}m
            </text>
          </g>
        ))}

        {/* Vacuum parabola (reference dashed when drag on, solid when drag off) */}
        <path
          d={vacPath}
          fill="none"
          stroke={airDrag ? T.muted : T.primary}
          strokeWidth={airDrag ? 1.5 : 2.4}
          strokeDasharray={airDrag ? '5 5' : undefined}
        />

        {/* Dragged trajectory */}
        {airDrag && (
          <path d={dragPath} fill="none" stroke={T.primary} strokeWidth="2.4" strokeLinecap="round" />
        )}

        {/* Angle arc */}
        <path
          d={`M ${originX + 34} ${groundY} A 34 34 0 0 0 ${(originX + 34 * Math.cos((angleDeg * Math.PI) / 180)).toFixed(1)} ${(groundY - 34 * Math.sin((angleDeg * Math.PI) / 180)).toFixed(1)}`}
          fill="none"
          stroke={T.warm}
          strokeOpacity="0.65"
          strokeWidth="1.3"
        />

        {/* Live particle & instantaneous velocity vector */}
        <circle cx={cur.x} cy={cur.y} r="14" fill="url(#sg-glow-u1)" />
        <line
          x1={cur.x}
          y1={cur.y}
          x2={cur.x + (cur.vx / vMag) * tanScale}
          y2={cur.y - (cur.vy / vMag) * tanScale}
          stroke={T.blue}
          strokeWidth="1.8"
          strokeLinecap="round"
          markerEnd="url(#sg-arw-u1-blue)"
        />
        <circle cx={cur.x} cy={cur.y} r="4.8" fill={T.highlight} stroke={T.darkFill} strokeWidth="1.4" />

        {/* Launch velocity vector & draggable handle */}
        <line
          x1={originX}
          y1={groundY}
          x2={tipX}
          y2={tipY}
          stroke={T.warm}
          strokeWidth="2.4"
          strokeLinecap="round"
          markerEnd="url(#sg-arw-u1-warm)"
        />
        <circle cx={originX} cy={groundY} r="4" fill={T.secondary} />
        <g
          className="cursor-grab active:cursor-grabbing"
          onPointerDown={e => {
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateFromPointer(e.clientX, e.clientY);
          }}
        >
          <circle cx={tipX} cy={tipY} r="18" fill={tint(T.warm, 0.14)} />
          <circle cx={tipX} cy={tipY} r="7" fill={T.blockFill} stroke={T.warm} strokeWidth="2.2" />
          <text
            x={tipX + 14}
            y={tipY - 10}
            fill={T.warmSoft}
            fontSize="11"
            className="font-tech"
          >
            v₀
          </text>
        </g>

        {/* Legend inside stage */}
        <g transform="translate(382, 26)" className="font-tech" fontSize="10.5">
          <line x1="0" y1="0" x2="18" y2="0" stroke={T.primary} strokeWidth="2.2" />
          <text x="24" y="3.5" fill={T.light}>
            {airDrag ? 'Quadratic drag' : 'Vacuum parabola'}
          </text>
          {airDrag && (
            <>
              <line x1="0" y1="18" x2="18" y2="18" stroke={T.muted} strokeWidth="1.5" strokeDasharray="4 4" />
              <text x="24" y="21.5" fill={T.dim}>
                Ideal vacuum
              </text>
            </>
          )}
        </g>
      </svg>
    </ShowcaseInstrumentFrame>
  );
};

// ============================================================================
// UNIT 2 — DYNAMICS: Draggable incline ramp + live FBD + static breakaway
// ============================================================================
const DynamicsDemo: React.FC<DemoProps> = ({ tokens: T, isActive, reducedMotion, cue }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);
  const [thetaDeg, setThetaDeg] = useState(26);
  const [frictionOn, setFrictionOn] = useState(true);
  const [slidePos, setSlidePos] = useState(0.28); // 0..1 down ramp
  const velRef = useRef(0);

  const g = 9.81;
  const muS = 0.42;
  const muK = 0.34;
  const rad = (thetaDeg * Math.PI) / 180;
  const sinT = Math.sin(rad);
  const cosT = Math.cos(rad);
  const slipping = !frictionOn || Math.tan(rad) > muS;
  const accel = slipping ? Math.max(0, g * (sinT - (frictionOn ? muK * cosT : 0))) : 0;

  useEffect(() => {
    if (!slipping) {
      velRef.current = 0;
    }
  }, [slipping]);

  useEffect(() => {
    if (!isActive || reducedMotion || !slipping) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      velRef.current += accel * dt * 0.14;
      setSlidePos(prev => {
        const next = prev + velRef.current * dt;
        if (next > 0.84) {
          velRef.current = 0;
          return 0.18;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isActive, reducedMotion, slipping, accel]);

  const pivotX = 96;
  const pivotY = 290;
  const rampLen = 360;
  const topX = pivotX + rampLen * cosT;
  const topY = pivotY - rampLen * sinT;

  // Block sits at fractional distance from top along ramp
  const s = (1 - slidePos) * rampLen;
  const bx = pivotX + s * cosT;
  const by = pivotY - s * sinT;
  // Block center offset perpendicular up from surface
  const nx = -sinT;
  const ny = -cosT;
  const cx = bx + nx * 18;
  const cy = by + ny * 18;

  const fScale = 64;
  const mgLen = fScale;
  const fnLen = fScale * cosT;
  const fricMag = frictionOn ? (slipping ? muK * cosT : sinT) : 0;
  const fricLen = fScale * fricMag;

  const updateAngleFromPointer = (clientX: number, clientY: number) => {
    const pt = clientToSvgPoint(svgRef.current, clientX, clientY, VW, VH);
    if (!pt) return;
    const dx = Math.max(40, pt.x - pivotX);
    const dy = Math.max(10, pivotY - pt.y);
    const deg = Math.round(Math.max(6, Math.min(50, (Math.atan2(dy, dx) * 180) / Math.PI)));
    setThetaDeg(deg);
  };

  return (
    <ShowcaseInstrumentFrame
      tokens={T}
      cue={cue}
      metrics={[
        { label: 'θ', value: `${thetaDeg}°`, tone: 'warm' },
        { label: 'Status', value: slipping ? 'Accelerating' : 'Static grip', tone: slipping ? 'primary' : 'blue' },
        { label: 'a', value: `${accel.toFixed(2)} m/s²`, tone: 'primary' },
        { label: 'μₛ', value: frictionOn ? muS.toFixed(2) : '0.00', tone: 'neutral' },
      ]}
      controls={
        <>
          <ShowcaseToggle active={frictionOn} onClick={() => setFrictionOn(f => !f)} tokens={T}>
            Friction {frictionOn ? 'on' : 'off'}
          </ShowcaseToggle>
          <ShowcaseToggle
            active={false}
            onClick={() => {
              velRef.current = 0;
              setSlidePos(0.24);
            }}
            tokens={T}
          >
            Reset block
          </ShowcaseToggle>
        </>
      }
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VW} ${VH}`}
        className="w-full h-full touch-none select-none"
        onPointerMove={e => {
          if (draggingRef.current) updateAngleFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
      >
        <InstrumentSvgDefs id="u2" tokens={T} />
        <rect width={VW} height={VH} fill="url(#sg-grid-u2)" opacity="0.65" />

        {/* Base & ramp wedge */}
        <polygon
          points={`${pivotX},${pivotY} ${topX.toFixed(1)},${pivotY} ${topX.toFixed(1)},${topY.toFixed(1)}`}
          fill={tint(T.primary, 0.05)}
          stroke={T.muted}
          strokeWidth="1.4"
        />
        <line x1="40" y1={pivotY} x2={VW - 36} y2={pivotY} stroke={T.muted} strokeWidth="1.4" />

        {/* Critical angle reference mark */}
        {frictionOn && (
          <line
            x1={pivotX}
            y1={pivotY}
            x2={pivotX + 120 * Math.cos(Math.atan(muS))}
            y2={pivotY - 120 * Math.sin(Math.atan(muS))}
            stroke={T.warm}
            strokeOpacity="0.35"
            strokeWidth="1.1"
            strokeDasharray="4 4"
          />
        )}

        {/* Angle arc */}
        <path
          d={`M ${pivotX + 44} ${pivotY} A 44 44 0 0 0 ${(pivotX + 44 * cosT).toFixed(1)} ${(pivotY - 44 * sinT).toFixed(1)}`}
          fill="none"
          stroke={T.warm}
          strokeWidth="1.4"
        />
        <text x={pivotX + 54} y={pivotY - 10} fill={T.warmSoft} fontSize="11" className="font-tech">
          {thetaDeg}°
        </text>

        {/* Mass block */}
        <g transform={`translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${-thetaDeg})`}>
          <rect
            x="-24"
            y="-34"
            width="48"
            height="34"
            rx="5"
            fill={T.blockFill}
            stroke={T.primary}
            strokeWidth="2"
          />
          <text x="0" y="-13" textAnchor="middle" fill={T.light} fontSize="12" fontStyle="italic" className="font-display">
            m
          </text>
        </g>

        {/* FBD vectors from block center */}
        {/* Weight mg */}
        <line
          x1={cx}
          y1={cy}
          x2={cx}
          y2={cy + mgLen}
          stroke={T.red}
          strokeWidth="2.1"
          strokeLinecap="round"
          markerEnd="url(#sg-arw-u2-red)"
        />
        <text x={cx + 8} y={cy + mgLen - 4} fill={T.redSoft} fontSize="11" className="font-tech">
          mg
        </text>

        {/* Normal force F_N */}
        <line
          x1={cx}
          y1={cy}
          x2={cx + nx * fnLen}
          y2={cy + ny * fnLen}
          stroke={T.blue}
          strokeWidth="2.1"
          strokeLinecap="round"
          markerEnd="url(#sg-arw-u2-blue)"
        />
        <text
          x={cx + nx * fnLen - 18}
          y={cy + ny * fnLen - 4}
          fill={T.blueSoft}
          fontSize="11"
          className="font-tech"
        >
          Fₙ
        </text>

        {/* Friction force up the ramp */}
        {fricLen > 2 && (
          <>
            <line
              x1={cx}
              y1={cy}
              x2={cx + cosT * fricLen}
              y2={cy - sinT * fricLen}
              stroke={T.warm}
              strokeWidth="2.1"
              strokeLinecap="round"
              markerEnd="url(#sg-arw-u2-warm)"
            />
            <text
              x={cx + cosT * fricLen + 8}
              y={cy - sinT * fricLen - 4}
              fill={T.warmSoft}
              fontSize="11"
              className="font-tech"
            >
              {slipping ? 'fₖ' : 'fₛ'}
            </text>
          </>
        )}

        {/* Draggable angle handle at top of incline */}
        <g
          className="cursor-grab active:cursor-grabbing"
          onPointerDown={e => {
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateAngleFromPointer(e.clientX, e.clientY);
          }}
        >
          <circle cx={topX} cy={topY} r="18" fill={tint(T.warm, 0.14)} />
          <circle cx={topX} cy={topY} r="7" fill={T.blockFill} stroke={T.warm} strokeWidth="2.2" />
        </g>
      </svg>
    </ShowcaseInstrumentFrame>
  );
};

// ============================================================================
// UNIT 3 — WORK & ENERGY: Drag & release bead in U(x) potential well
// ============================================================================
const EnergyWellDemo: React.FC<DemoProps> = ({ tokens: T, isActive, reducedMotion, cue }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);
  const stateRef = useRef({ x: -0.78, v: 0, eInit: 0.78 * 0.78 });
  const [renderState, setRenderState] = useState({ x: -0.78, v: 0, eInit: 0.6084 });
  const [damping, setDamping] = useState(false);

  // Potential well U(x) = x^2 for x in [-1, 1]
  useEffect(() => {
    if (!isActive || reducedMotion) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.03, (now - last) / 1000);
      last = now;
      if (!draggingRef.current) {
        const st = stateRef.current;
        const omega2 = 5.2;
        const drag = damping ? 0.42 : 0;
        // Symplectic semi-implicit Euler
        const a = -omega2 * st.x - drag * st.v;
        st.v += a * dt;
        st.x = Math.max(-1, Math.min(1, st.x + st.v * dt));
        setRenderState({ x: st.x, v: st.v, eInit: st.eInit });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isActive, reducedMotion, damping]);

  const wellLeft = 56;
  const wellRight = 384;
  const wellCenter = (wellLeft + wellRight) / 2;
  const wellHalf = (wellRight - wellLeft) / 2;
  const wellBottomY = 286;
  const wellHeight = 204;

  const toX = (nx: number) => wellCenter + nx * wellHalf;
  const toY = (nu: number) => wellBottomY - nu * wellHeight;

  const uNorm = Math.min(1, renderState.x * renderState.x);
  const kNorm = Math.min(1, (renderState.v * renderState.v) / 5.2);
  const eTot = Math.min(1, uNorm + kNorm);
  const thermNorm = Math.max(0, renderState.eInit - eTot);

  const curveD = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 48; i++) {
      const nx = -1 + (2 * i) / 48;
      const px = wellCenter + nx * wellHalf;
      const py = wellBottomY - nx * nx * wellHeight;
      pts.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [wellCenter, wellHalf, wellBottomY, wellHeight]);

  const updateBeadFromPointer = (clientX: number) => {
    const pt = clientToSvgPoint(svgRef.current, clientX, 0, VW, VH);
    if (!pt) return;
    const nx = Math.max(-0.96, Math.min(0.96, (pt.x - wellCenter) / wellHalf));
    stateRef.current = { x: nx, v: 0, eInit: nx * nx };
    setRenderState({ x: nx, v: 0, eInit: nx * nx });
  };

  const beadX = toX(renderState.x);
  const beadY = toY(uNorm);
  const barBaseY = 286;
  const barMaxH = 196;

  return (
    <ShowcaseInstrumentFrame
      tokens={T}
      cue={cue}
      metrics={[
        { label: 'K', value: `${(kNorm * 100).toFixed(0)} J`, tone: 'primary' },
        { label: 'U', value: `${(uNorm * 100).toFixed(0)} J`, tone: 'blue' },
        { id: 'emech', label: <>E<sub>mech</sub></>, value: `${(eTot * 100).toFixed(0)} J`, tone: 'warm' },
      ]}
      controls={
        <>
          <ShowcaseToggle active={damping} onClick={() => setDamping(d => !d)} tokens={T}>
            Friction damping {damping ? 'on' : 'off'}
          </ShowcaseToggle>
          <ShowcaseToggle
            active={false}
            onClick={() => {
              stateRef.current = { x: -0.82, v: 0, eInit: 0.82 * 0.82 };
              setRenderState({ x: -0.82, v: 0, eInit: 0.82 * 0.82 });
            }}
            tokens={T}
          >
            Release from peak
          </ShowcaseToggle>
        </>
      }
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VW} ${VH}`}
        className="w-full h-full touch-none select-none"
        onPointerMove={e => {
          if (draggingRef.current) updateBeadFromPointer(e.clientX);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
      >
        <InstrumentSvgDefs id="u3" tokens={T} />
        <rect width={VW} height={VH} fill="url(#sg-grid-u3)" opacity="0.65" />

        {/* Axes */}
        <line x1={wellLeft - 14} y1={wellBottomY} x2={wellRight + 16} y2={wellBottomY} stroke={T.muted} strokeWidth="1.2" />
        <line x1={wellCenter} y1="62" x2={wellCenter} y2={wellBottomY + 8} stroke={T.mutedDeep} strokeWidth="1" strokeDasharray="3 4" />

        {/* Constant total energy horizon */}
        <line
          x1={wellLeft}
          y1={toY(eTot)}
          x2={wellRight}
          y2={toY(eTot)}
          stroke={T.warm}
          strokeOpacity="0.6"
          strokeWidth="1.3"
          strokeDasharray="5 4"
        />
        <text x={wellLeft + 4} y={toY(eTot) - 7} fill={T.warmSoft} fontSize="10.5" className="font-tech">
          E = K + U
        </text>

        {/* Potential well curve */}
        <path d={curveD} fill="none" stroke={T.primary} strokeWidth="2.4" strokeLinecap="round" />

        {/* Restoring force arrow F = -dU/dx */}
        {Math.abs(renderState.x) > 0.08 && (
          <line
            x1={beadX}
            y1={beadY}
            x2={beadX - renderState.x * 56}
            y2={beadY}
            stroke={T.warm}
            strokeWidth="2"
            strokeLinecap="round"
            markerEnd="url(#sg-arw-u3-warm)"
          />
        )}

        {/* Draggable bead */}
        <g
          className="cursor-grab active:cursor-grabbing"
          onPointerDown={e => {
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateBeadFromPointer(e.clientX);
          }}
        >
          <circle cx={beadX} cy={beadY} r="20" fill="url(#sg-glow-u3)" />
          <circle cx={beadX} cy={beadY} r="9" fill={T.blockFill} stroke={T.highlight} strokeWidth="2.4" />
        </g>

        {/* Right-hand Energy Bar Meter */}
        <g transform="translate(424, 0)">
          <line x1="-6" y1={barBaseY} x2="108" y2={barBaseY} stroke={T.muted} strokeWidth="1.2" />
          {[
            { label: 'K', val: kNorm, color: T.primary, x: 6 },
            { label: 'U', val: uNorm, color: T.blue, x: 40 },
            { label: 'Q', val: thermNorm, color: T.red, x: 74 },
          ].map(bar => {
            const h = Math.max(3, bar.val * barMaxH);
            return (
              <g key={bar.label}>
                <rect x={bar.x} y={barBaseY - barMaxH} width="22" height={barMaxH} rx="4" fill="rgba(255,255,255,0.03)" />
                <rect
                  x={bar.x}
                  y={barBaseY - h}
                  width="22"
                  height={h}
                  rx="4"
                  fill={tint(bar.color, 0.78)}
                />
                <text x={bar.x + 11} y={barBaseY + 18} textAnchor="middle" fill={T.secondary} fontSize="11" className="font-tech">
                  {bar.label}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    </ShowcaseInstrumentFrame>
  );
};

// ============================================================================
// UNIT 4 — LINEAR MOMENTUM: Interactive 1D Elastic vs Perfectly Inelastic Carts
// ============================================================================
const MomentumDemo: React.FC<DemoProps> = ({ tokens: T, isActive, reducedMotion, cue }) => {
  const [elastic, setElastic] = useState(true);
  const [massRatio, setMassRatio] = useState(1.5); // m1 in kg, m2 = 1.5 kg
  const [v1Init, setV1Init] = useState(6.0);
  const [sim, setSim] = useState({ x1: 112, x2: 292, v1: 6.0, v2: 0, collided: false });
  const simRef = useRef(sim);

  const m1 = massRatio;
  const m2 = 1.5;

  const resetCarts = (nextElastic = elastic, nextM1 = massRatio, nextV1 = v1Init) => {
    const init = { x1: 112, x2: 292, v1: nextV1, v2: 0, collided: false };
    simRef.current = init;
    setSim(init);
    void nextElastic;
    void nextM1;
  };

  useEffect(() => {
    if (!isActive || reducedMotion) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const s = { ...simRef.current };
      const speedPx = 28;
      s.x1 += s.v1 * speedPx * dt;
      s.x2 += s.v2 * speedPx * dt;

      if (!s.collided && s.x1 + 48 >= s.x2) {
        s.x1 = s.x2 - 48;
        s.collided = true;
        if (elastic) {
          const u1 = s.v1;
          const u2 = s.v2;
          s.v1 = ((m1 - m2) * u1 + 2 * m2 * u2) / (m1 + m2);
          s.v2 = ((m2 - m1) * u2 + 2 * m1 * u1) / (m1 + m2);
        } else {
          const vf = (m1 * s.v1 + m2 * s.v2) / (m1 + m2);
          s.v1 = vf;
          s.v2 = vf;
        }
      }

      if (s.x2 > VW - 44 || s.x1 < 36) {
        s.x1 = 112;
        s.x2 = 292;
        s.v1 = v1Init;
        s.v2 = 0;
        s.collided = false;
      }

      simRef.current = s;
      setSim(s);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isActive, reducedMotion, elastic, m1, m2, v1Init]);

  const p1 = m1 * sim.v1;
  const p2 = m2 * sim.v2;
  const pTotal = p1 + p2;
  const keInit = 0.5 * m1 * v1Init * v1Init;
  const keNow = 0.5 * m1 * sim.v1 * sim.v1 + 0.5 * m2 * sim.v2 * sim.v2;
  const kePct = keInit > 0 ? Math.round((keNow / keInit) * 100) : 100;

  return (
    <ShowcaseInstrumentFrame
      tokens={T}
      cue={cue}
      metrics={[
        { id: 'ptot', label: <>p<sub>total</sub></>, value: `${pTotal.toFixed(1)} kg·m/s`, tone: 'warm' },
        { label: 'p₁', value: `${p1.toFixed(1)}`, tone: 'primary' },
        { label: 'p₂', value: `${p2.toFixed(1)}`, tone: 'blue' },
        { label: 'K kept', value: `${kePct}%`, tone: elastic ? 'primary' : 'red' },
      ]}
      controls={
        <>
          <ShowcaseToggle
            active={elastic}
            onClick={() => {
              const next = !elastic;
              setElastic(next);
              resetCarts(next, massRatio, v1Init);
            }}
            tokens={T}
          >
            {elastic ? 'Elastic (e = 1)' : 'Inelastic (sticky)'}
          </ShowcaseToggle>
          <ShowcaseSlider
            label="m₁"
            valueLabel={`${massRatio.toFixed(1)} kg`}
            min={0.5}
            max={3.5}
            step={0.5}
            value={massRatio}
            onChange={v => {
              setMassRatio(v);
              resetCarts(elastic, v, v1Init);
            }}
            tokens={T}
          />
          <ShowcaseSlider
            label="v₁"
            valueLabel={`${v1Init.toFixed(0)} m/s`}
            min={3}
            max={9}
            step={1}
            value={v1Init}
            onChange={v => {
              setV1Init(v);
              resetCarts(elastic, massRatio, v);
            }}
            tokens={T}
          />
        </>
      }
    >
      <svg viewBox={`0 0 ${VW} ${VH}`} className="w-full h-full select-none">
        <InstrumentSvgDefs id="u4" tokens={T} />
        <rect width={VW} height={VH} fill="url(#sg-grid-u4)" opacity="0.65" />

        {/* Air track */}
        <line x1="32" y1="196" x2={VW - 32} y2="196" stroke={T.muted} strokeWidth="2" />

        {/* Cart 1 */}
        <g transform={`translate(${sim.x1.toFixed(1)}, 152)`}>
          <rect width="48" height="36" rx="6" fill={T.blockFill} stroke={T.primary} strokeWidth="2" />
          <circle cx="12" cy="40" r="4" fill={T.secondary} />
          <circle cx="36" cy="40" r="4" fill={T.secondary} />
          <text x="24" y="22" textAnchor="middle" fill={T.highlight} fontSize="11.5" className="font-tech">
            {m1.toFixed(1)}kg
          </text>
          {Math.abs(sim.v1) > 0.25 && (
            <line
              x1="24"
              y1="-12"
              x2={24 + sim.v1 * 9}
              y2="-12"
              stroke={T.primary}
              strokeWidth="2.2"
              strokeLinecap="round"
              markerEnd="url(#sg-arw-u4-primary)"
            />
          )}
        </g>

        {/* Cart 2 */}
        <g transform={`translate(${sim.x2.toFixed(1)}, 152)`}>
          <rect width="48" height="36" rx="6" fill={T.blockFill} stroke={T.blue} strokeWidth="2" />
          <circle cx="12" cy="40" r="4" fill={T.secondary} />
          <circle cx="36" cy="40" r="4" fill={T.secondary} />
          <text x="24" y="22" textAnchor="middle" fill={T.blueSoft} fontSize="11.5" className="font-tech">
            {m2.toFixed(1)}kg
          </text>
          {Math.abs(sim.v2) > 0.25 && (
            <line
              x1="24"
              y1="-12"
              x2={24 + sim.v2 * 9}
              y2="-12"
              stroke={T.blue}
              strokeWidth="2.2"
              strokeLinecap="round"
              markerEnd="url(#sg-arw-u4-blue)"
            />
          )}
        </g>

        {/* Horizontal momentum conservation bar chart */}
        <g transform="translate(56, 240)">
          {[
            { label: 'p₁', sub: '', val: p1, color: T.primary, y: 0 },
            { label: 'p₂', sub: '', val: p2, color: T.blue, y: 26 },
            { label: 'p', sub: 'sys', val: pTotal, color: T.warm, y: 52 },
          ].map(row => {
            const zeroX = 140;
            const scale = 10.5;
            const w = Math.min(260, Math.abs(row.val) * scale);
            const x = row.val >= 0 ? zeroX : zeroX - w;
            return (
              <g key={`${row.label}${row.sub}`} transform={`translate(0, ${row.y})`}>
                <text x="0" y="12" fill={T.secondary} fontSize="11" className="font-tech">
                  {row.label}
                  {row.sub && <tspan dy="2.5" fontSize="8">{row.sub}</tspan>}
                </text>
                <line x1={zeroX} y1="-2" x2={zeroX} y2="18" stroke={T.muted} strokeWidth="1" />
                <rect x={x} y="2" width={Math.max(2, w)} height="12" rx="3" fill={tint(row.color, 0.78)} />
              </g>
            );
          })}
        </g>
      </svg>
    </ShowcaseInstrumentFrame>
  );
};

// ============================================================================
// UNIT 5 — TORQUE & ROTATIONAL DYNAMICS: Drag force handle on a pivoted wrench
// ============================================================================
const TorqueDemo: React.FC<DemoProps> = ({ tokens: T, isActive, reducedMotion, cue }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);
  const [applyFrac, setApplyFrac] = useState(0.76); // along rod
  const [forceAngleDeg, setForceAngleDeg] = useState(-64); // relative to +x rod
  const [spinDeg, setSpinDeg] = useState(0);

  const pivX = 162;
  const pivY = 186;
  const rodLen = 250;
  const forceMag = 18; // N

  const rMeters = applyFrac * 1.2;
  const phiRad = (forceAngleDeg * Math.PI) / 180;
  const torque = rMeters * forceMag * Math.sin(-phiRad); // CCW positive
  const inertia = 2.4;
  const alpha = torque / inertia;

  useEffect(() => {
    if (!isActive || reducedMotion) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      setSpinDeg(prev => (prev - alpha * 14 * dt) % 360);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isActive, reducedMotion, alpha]);

  const appX = pivX + applyFrac * rodLen;
  const appY = pivY;
  const fVecLen = 96;
  const tipX = appX + Math.cos(phiRad) * fVecLen;
  const tipY = appY + Math.sin(phiRad) * fVecLen;

  // Foot of perpendicular from pivot onto line of action
  const ux = Math.cos(phiRad);
  const uy = Math.sin(phiRad);
  const proj = (pivX - appX) * ux + (pivY - appY) * uy;
  const footX = appX + proj * ux;
  const footY = appY + proj * uy;

  const updateFromPointer = (clientX: number, clientY: number) => {
    const pt = clientToSvgPoint(svgRef.current, clientX, clientY, VW, VH);
    if (!pt) return;
    const dx = pt.x - appX;
    const dy = pt.y - appY;
    setForceAngleDeg(Math.round((Math.atan2(dy, dx) * 180) / Math.PI));
  };

  return (
    <ShowcaseInstrumentFrame
      tokens={T}
      cue={cue}
      metrics={[
        { id: 'rperp', label: <>r<sub>⊥</sub></>, value: `${Math.abs(rMeters * Math.sin(phiRad)).toFixed(2)} m`, tone: 'blue' },
        { label: 'τ', value: `${torque >= 0 ? '+' : ''}${torque.toFixed(1)} N·m`, tone: 'warm' },
        { label: 'α', value: `${alpha >= 0 ? '+' : ''}${alpha.toFixed(1)} rad/s²`, tone: 'primary' },
      ]}
      controls={
        <>
          <ShowcaseSlider
            label="Lever arm r"
            valueLabel={`${rMeters.toFixed(2)} m`}
            min={0.25}
            max={0.96}
            step={0.02}
            value={applyFrac}
            onChange={setApplyFrac}
            tokens={T}
          />
          <ShowcaseToggle
            active={false}
            onClick={() => setForceAngleDeg(a => -a)}
            tokens={T}
          >
            Flip torque
          </ShowcaseToggle>
        </>
      }
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VW} ${VH}`}
        className="w-full h-full touch-none select-none"
        onPointerMove={e => {
          if (draggingRef.current) updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
      >
        <InstrumentSvgDefs id="u5" tokens={T} />
        <rect width={VW} height={VH} fill="url(#sg-grid-u5)" opacity="0.65" />

        {/* Subtle rotating flywheel dial behind pivot */}
        <g transform={`translate(${pivX}, ${pivY}) rotate(${spinDeg.toFixed(1)})`}>
          <circle r="48" fill="none" stroke={T.mutedDeep} strokeWidth="1.2" strokeDasharray="4 6" />
          {[0, 90, 180, 270].map(a => (
            <line
              key={a}
              x1="0"
              y1="0"
              x2={Math.cos((a * Math.PI) / 180) * 44}
              y2={Math.sin((a * Math.PI) / 180) * 44}
              stroke={T.mutedDeep}
              strokeWidth="1"
            />
          ))}
        </g>

        {/* Line of action of F */}
        <line
          x1={appX - ux * 160}
          y1={appY - uy * 160}
          x2={appX + ux * 150}
          y2={appY + uy * 150}
          stroke={T.muted}
          strokeWidth="1.1"
          strokeDasharray="4 4"
        />

        {/* Perpendicular lever arm r_⊥ */}
        <line x1={pivX} y1={pivY} x2={footX} y2={footY} stroke={T.blue} strokeWidth="1.8" strokeDasharray="4 3" />
        <text
          x={(pivX + footX) / 2 - 14}
          y={(pivY + footY) / 2 + 16}
          fill={T.blueSoft}
          fontSize="11"
          className="font-tech"
        >
          r⊥
        </text>

        {/* Rigid beam */}
        <rect
          x={pivX - 10}
          y={pivY - 10}
          width={rodLen + 20}
          height="20"
          rx="10"
          fill={T.blockFill}
          stroke={T.primary}
          strokeWidth="2"
        />
        <circle cx={pivX} cy={pivY} r="7" fill={T.light} stroke={T.darkFill} strokeWidth="2" />
        <circle cx={appX} cy={appY} r="4.5" fill={T.warm} />

        {/* Applied force vector & draggable tip */}
        <line
          x1={appX}
          y1={appY}
          x2={tipX}
          y2={tipY}
          stroke={T.warm}
          strokeWidth="2.6"
          strokeLinecap="round"
          markerEnd="url(#sg-arw-u5-warm)"
        />
        <g
          className="cursor-grab active:cursor-grabbing"
          onPointerDown={e => {
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateFromPointer(e.clientX, e.clientY);
          }}
        >
          <circle cx={tipX} cy={tipY} r="19" fill={tint(T.warm, 0.14)} />
          <circle cx={tipX} cy={tipY} r="7.5" fill={T.blockFill} stroke={T.warm} strokeWidth="2.2" />
          <text x={tipX + 14} y={tipY + 4} fill={T.warmSoft} fontSize="11.5" className="font-tech">
            F
          </text>
        </g>
      </svg>
    </ShowcaseInstrumentFrame>
  );
};

// ============================================================================
// UNIT 6 — ROTATING SYSTEMS: Sliding masses conserving L = Iω
// ============================================================================
const AngularMomentumDemo: React.FC<DemoProps> = ({ tokens: T, isActive, reducedMotion, cue }) => {
  const [radius, setRadius] = useState(0.76); // normalized 0.28..1.0
  const [angle, setAngle] = useState(0);

  const Irod = 0.22;
  const I = Irod + 2 * radius * radius;
  const L = 1.8; // conserved angular momentum
  const omega = L / I;
  const kRot = (L * L) / (2 * I);

  useEffect(() => {
    if (!isActive || reducedMotion) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      setAngle(a => (a + omega * dt * 1.15) % (Math.PI * 2));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isActive, reducedMotion, omega]);

  const cx = 216;
  const cy = 175;
  const maxArm = 128;
  const armPx = radius * maxArm;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  const m1x = cx + cosA * armPx;
  const m1y = cy + sinA * armPx;
  const m2x = cx - cosA * armPx;
  const m2y = cy - sinA * armPx;

  const vTanLen = Math.min(68, omega * radius * 22);

  return (
    <ShowcaseInstrumentFrame
      tokens={T}
      cue={cue}
      metrics={[
        { label: 'L = Iω', value: `${L.toFixed(2)} N·m·s`, tone: 'warm' },
        { label: 'ω', value: `${omega.toFixed(2)} rad/s`, tone: 'primary' },
        { label: 'I', value: `${I.toFixed(2)} kg·m²`, tone: 'blue' },
        { id: 'krot', label: <>K<sub>rot</sub></>, value: `${kRot.toFixed(2)} J`, tone: 'neutral' },
      ]}
      controls={
        <>
          <ShowcaseSlider
            label="Mass radius r"
            valueLabel={`${radius.toFixed(2)} m`}
            min={0.28}
            max={1.0}
            step={0.02}
            value={radius}
            onChange={setRadius}
            tokens={T}
          />
          <ShowcaseToggle active={radius < 0.45} onClick={() => setRadius(r => (r < 0.5 ? 0.92 : 0.34))} tokens={T}>
            {radius < 0.5 ? 'Extend arms' : 'Pull inward'}
          </ShowcaseToggle>
        </>
      }
    >
      <svg viewBox={`0 0 ${VW} ${VH}`} className="w-full h-full select-none">
        <InstrumentSvgDefs id="u6" tokens={T} />
        <rect width={VW} height={VH} fill="url(#sg-grid-u6)" opacity="0.65" />

        {/* Orbital path circle */}
        <circle cx={cx} cy={cy} r={armPx} fill="none" stroke={tint(T.primary, 0.35)} strokeWidth="1.3" strokeDasharray="5 5" />
        <circle cx={cx} cy={cy} r={maxArm} fill="none" stroke={T.mutedDeep} strokeWidth="1" />

        {/* Rigid lightweight rail */}
        <line
          x1={cx - cosA * maxArm}
          y1={cy - sinA * maxArm}
          x2={cx + cosA * maxArm}
          y2={cy + sinA * maxArm}
          stroke={T.muted}
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Tangential velocity vectors */}
        <line
          x1={m1x}
          y1={m1y}
          x2={m1x - sinA * vTanLen}
          y2={m1y + cosA * vTanLen}
          stroke={T.blue}
          strokeWidth="2.1"
          strokeLinecap="round"
          markerEnd="url(#sg-arw-u6-blue)"
        />
        <line
          x1={m2x}
          y1={m2y}
          x2={m2x + sinA * vTanLen}
          y2={m2y - cosA * vTanLen}
          stroke={T.blue}
          strokeWidth="2.1"
          strokeLinecap="round"
          markerEnd="url(#sg-arw-u6-blue)"
        />

        {/* Sliding masses & central hub */}
        <circle cx={m1x} cy={m1y} r="15" fill="url(#sg-glow-u6)" />
        <circle cx={m2x} cy={m2y} r="15" fill="url(#sg-glow-u6)" />
        <circle cx={m1x} cy={m1y} r="10.5" fill={T.blockFill} stroke={T.primary} strokeWidth="2.2" />
        <circle cx={m2x} cy={m2y} r="10.5" fill={T.blockFill} stroke={T.primary} strokeWidth="2.2" />
        <circle cx={cx} cy={cy} r="7" fill={T.warm} stroke={T.darkFill} strokeWidth="2" />

        {/* Right-side live meters: L (constant), ω, K_rot */}
        <g transform="translate(394, 72)">
          {[
            { label: 'L (const)', sub: '', frac: L / 2.2, color: T.warm, y: 0 },
            { label: 'ω', sub: '', frac: Math.min(1, omega / 5.2), color: T.primary, y: 74 },
            { label: 'K', sub: 'rot', frac: Math.min(1, kRot / 4.6), color: T.blue, y: 148 },
          ].map(m => (
            <g key={`${m.label}${m.sub}`} transform={`translate(0, ${m.y})`}>
              <text x="0" y="0" fill={T.secondary} fontSize="11" className="font-tech">
                {m.label}
                {m.sub && <tspan dy="2.5" fontSize="8">{m.sub}</tspan>}
              </text>
              <rect x="0" y="10" width="128" height="10" rx="5" fill="rgba(255,255,255,0.05)" />
              <rect x="0" y="10" width={Math.max(4, m.frac * 128)} height="10" rx="5" fill={tint(m.color, 0.8)} />
            </g>
          ))}
        </g>
      </svg>
    </ShowcaseInstrumentFrame>
  );
};

// ============================================================================
// UNIT 7 — OSCILLATIONS: Pull & release spring-mass tracing a live x(t) wave
// ============================================================================
const INITIAL_SHM_HISTORY = Array.from({ length: 84 }, (_, i) => 0.72 * Math.cos(i * 0.14));

const OscillationsDemo: React.FC<DemoProps> = ({ tokens: T, isActive, reducedMotion, cue }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef(false);
  const [stiff, setStiff] = useState(false);
  const [damped, setDamped] = useState(false);

  const physRef = useRef({ x: 0.72, v: 0, history: [...INITIAL_SHM_HISTORY] });
  const [frame, setFrame] = useState({ x: 0.72, v: 0, history: INITIAL_SHM_HISTORY });

  const kVal = stiff ? 24 : 10;
  const omega = Math.sqrt(kVal);
  const period = (2 * Math.PI) / omega;

  useEffect(() => {
    if (!isActive || reducedMotion) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.035, (now - last) / 1000);
      last = now;
      if (!draggingRef.current) {
        const p = physRef.current;
        const c = damped ? 0.55 : 0;
        const a = -kVal * p.x - c * p.v;
        p.v += a * dt;
        p.x = Math.max(-1, Math.min(1, p.x + p.v * dt));
        p.history = [p.x, ...p.history.slice(0, 83)];
        setFrame({ x: p.x, v: p.v, history: p.history });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isActive, reducedMotion, kVal, damped]);

  const wallX = 48;
  const eqX = 186;
  const ampPx = 82;
  const massX = eqX + frame.x * ampPx;
  const midY = 120;

  const coils = 9;
  const springEnd = massX - 24;
  const step = (springEnd - wallX) / coils;
  let springPts = `${wallX},${midY} `;
  for (let i = 0; i < coils; i++) {
    springPts += `${(wallX + (i + 0.25) * step).toFixed(1)},${midY - 16} ${(wallX + (i + 0.75) * step).toFixed(1)},${midY + 16} `;
  }
  springPts += `${springEnd.toFixed(1)},${midY}`;

  // Waveform plot below
  const waveLeft = 56;
  const waveWidth = 456;
  const waveMidY = 258;
  const waveAmp = 48;
  const wavePath = frame.history
    .map((val, i) => {
      const wx = waveLeft + (i / (frame.history.length - 1)) * waveWidth;
      const wy = waveMidY - val * waveAmp;
      return `${i === 0 ? 'M' : 'L'} ${wx.toFixed(1)} ${wy.toFixed(1)}`;
    })
    .join(' ');

  const pullMass = (clientX: number) => {
    const pt = clientToSvgPoint(svgRef.current, clientX, 0, VW, VH);
    if (!pt) return;
    const nx = Math.max(-0.92, Math.min(0.92, (pt.x - eqX) / ampPx));
    physRef.current.x = nx;
    physRef.current.v = 0;
    physRef.current.history = [nx, ...physRef.current.history.slice(0, 83)];
    setFrame({ x: nx, v: 0, history: physRef.current.history });
  };

  return (
    <ShowcaseInstrumentFrame
      tokens={T}
      cue={cue}
      metrics={[
        { label: 'x(t)', value: `${frame.x >= 0 ? '+' : ''}${frame.x.toFixed(2)} m`, tone: 'primary' },
        { label: 'Period T', value: `${period.toFixed(2)} s`, tone: 'warm' },
        { label: 'k', value: `${kVal} N/m`, tone: 'blue' },
      ]}
      controls={
        <>
          <ShowcaseToggle active={stiff} onClick={() => setStiff(s => !s)} tokens={T}>
            Stiff spring {stiff ? '(2.4× k)' : '(1× k)'}
          </ShowcaseToggle>
          <ShowcaseToggle active={damped} onClick={() => setDamped(d => !d)} tokens={T}>
            Damping {damped ? 'on' : 'off'}
          </ShowcaseToggle>
        </>
      }
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VW} ${VH}`}
        className="w-full h-full touch-none select-none"
        onPointerMove={e => {
          if (draggingRef.current) pullMass(e.clientX);
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
      >
        <InstrumentSvgDefs id="u7" tokens={T} />
        <rect width={VW} height={VH} fill="url(#sg-grid-u7)" opacity="0.65" />

        {/* Wall & floor & equilibrium line */}
        <line x1={wallX} y1="74" x2={wallX} y2="164" stroke={T.secondary} strokeWidth="3" />
        <line x1={wallX} y1="150" x2={VW - 48} y2="150" stroke={T.muted} strokeWidth="1.2" />
        <line x1={eqX} y1="68" x2={eqX} y2="168" stroke={T.mutedDeep} strokeWidth="1.1" strokeDasharray="4 4" />
        <text x={eqX + 6} y="80" fill={T.dim} fontSize="10" className="font-tech">
          x = 0
        </text>

        {/* Spring */}
        <polyline points={springPts} fill="none" stroke={T.warm} strokeWidth="2.1" strokeLinejoin="round" />

        {/* Restoring force arrow F = -kx */}
        {Math.abs(frame.x) > 0.06 && (
          <line
            x1={massX}
            y1={midY - 34}
            x2={massX - frame.x * 58}
            y2={midY - 34}
            stroke={T.blue}
            strokeWidth="2"
            strokeLinecap="round"
            markerEnd="url(#sg-arw-u7-blue)"
          />
        )}

        {/* Draggable mass block */}
        <g
          className="cursor-grab active:cursor-grabbing"
          onPointerDown={e => {
            draggingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            pullMass(e.clientX);
          }}
        >
          <rect
            x={massX - 24}
            y={midY - 24}
            width="48"
            height="48"
            rx="7"
            fill={T.blockFill}
            stroke={T.primary}
            strokeWidth="2.2"
          />
          <text x={massX} y={midY + 4} textAnchor="middle" fill={T.highlight} fontSize="13" fontStyle="italic" className="font-display">
            m
          </text>
        </g>

        {/* Live x(t) trace below */}
        <line x1={waveLeft} y1={waveMidY} x2={waveLeft + waveWidth} y2={waveMidY} stroke={T.mutedDeep} strokeWidth="1" />
        <path d={wavePath} fill="none" stroke={T.primary} strokeWidth="2.1" strokeLinecap="round" />
        <circle cx={waveLeft} cy={waveMidY - frame.x * waveAmp} r="4.5" fill={T.highlight} />
        <text x={waveLeft + waveWidth - 28} y={waveMidY - 56} fill={T.dim} fontSize="10.5" className="font-tech">
          x(t)
        </text>
      </svg>
    </ShowcaseInstrumentFrame>
  );
};

export const MechanicsShowcaseDemo: React.FC<{
  unitNumber: number;
  tokens: DiagramTokens;
  isActive: boolean;
  reducedMotion: boolean;
  cue: string;
}> = ({ unitNumber, tokens, isActive, reducedMotion, cue }) => {
  const props = { tokens, isActive, reducedMotion, cue };
  switch (unitNumber) {
    case 1:
      return <KinematicsDemo {...props} />;
    case 2:
      return <DynamicsDemo {...props} />;
    case 3:
      return <EnergyWellDemo {...props} />;
    case 4:
      return <MomentumDemo {...props} />;
    case 5:
      return <TorqueDemo {...props} />;
    case 6:
      return <AngularMomentumDemo {...props} />;
    default:
      return <OscillationsDemo {...props} />;
  }
};
