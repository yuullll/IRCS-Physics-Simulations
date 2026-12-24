/**
 * Unified cursor-responsive unit previews for the catalog homepage.
 * Every preview on a course page shares one frame, one stroke hierarchy
 * (guide 1 · standard 1.5 · emphasis 2), one marker size, and the course's
 * semantic diagram tokens so the seven Mechanics (or six E&M) previews read as a set.
 */
'use client';

import React from 'react';
import { tint, type DiagramTokens } from '@/lib/ui/unit-selection-data';

const W = 260;
const H = 92;
const GUIDE = 1;
const STD = 1.5;
const EMPH = 2;

interface UnitPreviewProps {
  unitNumber: number;
  normX: number;
  normY: number;
  isHovered: boolean;
  cursorSpeed?: number;
  tokens: DiagramTokens;
}

const Frame: React.FC<{ id: string; T: DiagramTokens; children: React.ReactNode }> = ({
  id,
  T,
  children,
}) => (
  <svg
    viewBox={`0 0 ${W} ${H}`}
    className="w-full h-[104px] rounded-xl border border-white/[0.05] bg-black/[0.18] overflow-hidden"
    aria-hidden="true"
  >
    <defs>
      <pattern id={`grid-${id}`} width="13" height="13" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r="0.6" fill={T.mutedDeep} />
      </pattern>
      {(['primary', 'warm', 'blue', 'secondary'] as const).map(k => (
        <marker
          key={k}
          id={`arw-${id}-${k}`}
          viewBox="0 0 8 8"
          refX="6.4"
          refY="4"
          markerWidth="4.6"
          markerHeight="4.6"
          orient="auto-start-reverse"
        >
          <path d="M1 1.2L6.8 4L1 6.8" fill="none" stroke={T[k]} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </marker>
      ))}
    </defs>
    <rect width={W} height={H} fill={`url(#grid-${id})`} opacity="0.55" />
    {children}
  </svg>
);

export const UnitCursorPreview: React.FC<UnitPreviewProps> = ({
  unitNumber,
  normX,
  normY,
  isHovered,
  cursorSpeed = 0,
  tokens: T,
}) => {
  const cx = Math.max(0.08, Math.min(0.92, normX));
  const cy = Math.max(0.12, Math.min(0.88, normY));
  const targetX = 24 + cx * 212;
  const targetY = 12 + cy * 68;
  const id = `u${unitNumber}`;
  const arrow = (k: 'primary' | 'warm' | 'blue' | 'secondary') => `url(#arw-${id}-${k})`;

  switch (unitNumber) {
    case 1: {
      // Kinematics — trajectory to cursor with launch velocity tangent at t = 0
      const startX = 24;
      const startY = 76;
      const ctrlX = (startX + targetX) * 0.5;
      const ctrlY = Math.min(startY, targetY) - 34;
      const tanDx = ctrlX - startX;
      const tanDy = ctrlY - startY;
      const tanDist = Math.hypot(tanDx, tanDy) || 1;
      const vLen = Math.min(34, Math.max(22, tanDist * 0.5));
      return (
        <Frame id={id} T={T}>
          <line x1="14" y1="76" x2="246" y2="76" stroke={T.muted} strokeWidth={GUIDE} />
          <path
            d={`M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${targetX} ${targetY}`}
            fill="none"
            stroke={T.primary}
            strokeWidth={STD}
            strokeDasharray="4 3"
          />
          <line
            x1={startX}
            y1={startY}
            x2={startX + (tanDx / tanDist) * vLen}
            y2={startY + (tanDy / tanDist) * vLen}
            stroke={T.blue}
            strokeWidth={EMPH}
            strokeLinecap="round"
            markerEnd={arrow('blue')}
          />
          <circle cx={startX} cy={startY} r="3" fill={T.secondary} />
          <circle cx={targetX} cy={targetY} r={isHovered ? 4.5 : 3.5} fill={T.primary} />
        </Frame>
      );
    }

    case 2: {
      // Dynamics — free-body diagram; applied force follows the cursor
      const centerX = 110 + (cx - 0.5) * 45;
      const centerY = 50;
      const pullDx = Math.max(-55, Math.min(65, targetX - centerX));
      const pullDy = Math.max(-30, Math.min(30, targetY - centerY));
      return (
        <Frame id={id} T={T}>
          <line x1="14" y1="63" x2="246" y2="63" stroke={T.muted} strokeWidth={GUIDE} />
          <line x1={centerX} y1={centerY - 12} x2={centerX} y2={centerY - 32} stroke={T.secondary} strokeWidth={STD} strokeLinecap="round" markerEnd={arrow('secondary')} />
          <line x1={centerX} y1={centerY + 12} x2={centerX} y2={centerY + 34} stroke={T.secondary} strokeWidth={STD} strokeLinecap="round" markerEnd={arrow('secondary')} />
          <line
            x1={centerX}
            y1={centerY}
            x2={centerX + pullDx}
            y2={centerY + pullDy}
            stroke={T.warm}
            strokeWidth={EMPH}
            strokeLinecap="round"
            markerEnd={arrow('warm')}
          />
          <rect x={centerX - 12} y={centerY - 12} width="24" height="24" rx="3" fill={T.blockFill} stroke={T.primary} strokeWidth={STD} />
        </Frame>
      );
    }

    case 3: {
      // Work & energy — bead in a potential well with live K and U bars
      const beadX = Math.max(35, Math.min(205, targetX));
      const normU = Math.pow((beadX - 120) / 85, 2);
      const beadY = 72 - normU * 48;
      const kH = Math.max(3, (1 - normU) * 44);
      const uH = Math.max(3, normU * 44);
      return (
        <Frame id={id} T={T}>
          <path d="M 35 24 Q 120 120 205 24" fill="none" stroke={T.primary} strokeWidth={STD} />
          <circle cx={beadX} cy={beadY} r="4.5" fill={T.blockFill} stroke={T.light} strokeWidth={STD} />
          <line x1="218" y1="75" x2="248" y2="75" stroke={T.muted} strokeWidth={GUIDE} />
          <rect x="222" y={75 - kH} width="8" height={kH} fill={tint(T.primary, 0.75)} rx="1.5" />
          <rect x="236" y={75 - uH} width="8" height={uH} fill={tint(T.warm, 0.75)} rx="1.5" />
        </Frame>
      );
    }

    case 4: {
      // Momentum — equal-mass elastic scattering (θ₁ + θ₂ = 90°)
      const colX = 130;
      const colY = 46;
      const R = 6;
      const D = 2 * R;
      const b = Math.max(-D * 0.88, Math.min(D * 0.88, targetY - colY));
      const sinA = b / D;
      const alpha = Math.asin(sinA);
      const cosA = Math.cos(alpha);
      const cX1 = colX - D * cosA;
      const cY1 = colY - D * sinA;
      const v0 = 54;
      const v2 = v0 * cosA;
      const v1 = v0 * Math.abs(sinA);
      const v2x = v2 * cosA;
      const v2y = v2 * sinA;
      const v1x = v1 * Math.abs(sinA);
      const v1y = -Math.sign(b || 1) * v1 * cosA;
      return (
        <Frame id={id} T={T}>
          <line x1="14" y1={colY} x2="246" y2={colY} stroke={T.mutedDeep} strokeWidth={GUIDE} strokeDasharray="2 3" />
          <line x1={28} y1={colY + b} x2={cX1} y2={cY1} stroke={T.primary} strokeWidth={STD} />
          <line x1={cX1} y1={cY1} x2={colX} y2={colY} stroke={T.muted} strokeWidth={GUIDE} strokeDasharray="2 2" />
          <line x1={cX1} y1={cY1} x2={cX1 + v1x * 0.9} y2={cY1 + v1y * 0.9} stroke={T.primary} strokeWidth={EMPH} strokeLinecap="round" markerEnd={arrow('primary')} />
          <line x1={colX} y1={colY} x2={colX + v2x * 0.9} y2={colY + v2y * 0.9} stroke={T.blue} strokeWidth={EMPH} strokeLinecap="round" markerEnd={arrow('blue')} />
          <circle cx={28} cy={colY + b} r={R - 1} fill={T.primary} />
          <circle cx={cX1} cy={cY1} r={R} fill="none" stroke={T.primary} strokeWidth={GUIDE} strokeOpacity="0.6" />
          <circle cx={colX} cy={colY} r={R} fill={T.blockFill} stroke={T.blue} strokeWidth={STD} />
        </Frame>
      );
    }

    case 5: {
      // Torque — lever arm with perpendicular applied force toward the cursor
      const pivX = 85;
      const pivY = 46;
      const dist = Math.hypot(targetX - pivX, targetY - pivY);
      const armLen = isHovered ? Math.max(16, Math.min(46, 12 + dist * 0.44)) : 28;
      const armAngle = Math.atan2(targetY - pivY, targetX - pivX) * 0.72;
      const endX = pivX + Math.cos(armAngle) * armLen;
      const endY = pivY + Math.sin(armAngle) * armLen;
      const perp = -Math.sin(armAngle) * (targetX - endX) + Math.cos(armAngle) * (targetY - endY);
      const sign = perp >= 0 ? 1 : -1;
      const tanX = sign * -Math.sin(armAngle);
      const tanY = sign * Math.cos(armAngle);
      const tail = isHovered ? Math.max(12, Math.min(44, 14 + cursorSpeed * 0.45)) : 18;
      return (
        <Frame id={id} T={T}>
          <circle cx={pivX} cy={pivY} r={armLen} fill="none" stroke={T.mutedDeep} strokeWidth={GUIDE} strokeDasharray="3 3" />
          <line x1={pivX} y1={pivY} x2={endX} y2={endY} stroke={T.primary} strokeWidth={EMPH} strokeLinecap="round" />
          <line x1={endX} y1={endY} x2={endX + tanX * tail} y2={endY + tanY * tail} stroke={T.warm} strokeWidth={EMPH} strokeLinecap="round" markerEnd={arrow('warm')} />
          <circle cx={pivX} cy={pivY} r="3.5" fill={T.light} />
          <circle cx={endX} cy={endY} r="3.5" fill={T.primary} />
        </Frame>
      );
    }

    case 6: {
      // Rotating systems — orbiting body with tangential velocity
      const cX = 125;
      const cY = 46;
      const dist = Math.hypot(targetX - cX, targetY - cY);
      const r = isHovered ? Math.max(18, Math.min(42, 14 + dist * 0.38)) : 28;
      const ang = Math.atan2(targetY - cY, targetX - cX) * 0.72;
      const sX = cX + Math.cos(ang) * r;
      const sY = cY + Math.sin(ang) * r;
      const perp = -Math.sin(ang) * (targetX - sX) + Math.cos(ang) * (targetY - sY);
      const sign = perp >= 0 ? 1 : -1;
      const tail = isHovered ? Math.max(12, Math.min(44, 14 + cursorSpeed * 0.45)) : 18;
      return (
        <Frame id={id} T={T}>
          <circle cx={cX} cy={cY} r={r} fill="none" stroke={T.muted} strokeWidth={GUIDE} strokeDasharray="3 3" />
          <line x1={cX} y1={cY} x2={sX} y2={sY} stroke={T.muted} strokeWidth={GUIDE} />
          <circle cx={cX} cy={cY} r="5" fill={T.blockFill} stroke={T.secondary} strokeWidth={STD} />
          <line
            x1={sX}
            y1={sY}
            x2={sX + sign * -Math.sin(ang) * tail}
            y2={sY + sign * Math.cos(ang) * tail}
            stroke={T.blue}
            strokeWidth={EMPH}
            strokeLinecap="round"
            markerEnd={arrow('blue')}
          />
          <circle cx={sX} cy={sY} r="3.5" fill={T.primary} />
        </Frame>
      );
    }

    case 7: {
      // Oscillations — spring–mass displaced by the cursor
      const wallX = 22;
      const massX = Math.max(68, Math.min(205, targetX));
      const coils = 7;
      const step = (massX - 12 - wallX) / coils;
      let pts = `${wallX},46 `;
      for (let i = 0; i < coils; i++) {
        pts += `${(wallX + (i + 0.25) * step).toFixed(1)},36 ${(wallX + (i + 0.75) * step).toFixed(1)},56 `;
      }
      pts += `${massX - 12},46`;
      return (
        <Frame id={id} T={T}>
          <line x1={wallX} y1="24" x2={wallX} y2="68" stroke={T.secondary} strokeWidth={EMPH} />
          <line x1="14" y1="70" x2="246" y2="70" stroke={T.muted} strokeWidth={GUIDE} />
          <line x1="130" y1="20" x2="130" y2="70" stroke={T.mutedDeep} strokeWidth={GUIDE} strokeDasharray="2 2" />
          <polyline points={pts} fill="none" stroke={T.warm} strokeWidth={STD} strokeLinejoin="round" />
          <rect x={massX - 12} y="34" width="24" height="24" rx="3" fill={T.blockFill} stroke={T.primary} strokeWidth={STD} />
        </Frame>
      );
    }

    case 8: {
      // Electrostatics — source charge, Gaussian surface, field toward cursor probe
      const srcX = 95;
      const srcY = 46;
      return (
        <Frame id={id} T={T}>
          <circle cx={srcX} cy={srcY} r="28" fill="none" stroke={T.muted} strokeWidth={GUIDE} strokeDasharray="4 3" />
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return (
              <line
                key={i}
                x1={srcX + Math.cos(a) * 10}
                y1={srcY + Math.sin(a) * 10}
                x2={srcX + Math.cos(a) * 34 + (targetX - srcX) * 0.18}
                y2={srcY + Math.sin(a) * 34 + (targetY - srcY) * 0.18}
                stroke={T.primary}
                strokeWidth={STD}
                strokeLinecap="round"
                markerEnd={arrow('primary')}
              />
            );
          })}
          <line x1={srcX} y1={srcY} x2={targetX} y2={targetY} stroke={T.muted} strokeWidth={GUIDE} strokeDasharray="2 2" />
          <circle cx={srcX} cy={srcY} r="6" fill={T.red} />
          <circle cx={targetX} cy={targetY} r="3.5" fill={T.primary} />
        </Frame>
      );
    }

    case 9: {
      // Potential — equipotential rings around the probe and E = −∇V
      const gDx = (130 - targetX) * 0.35;
      const gDy = (46 - targetY) * 0.35;
      return (
        <Frame id={id} T={T}>
          {[14, 26, 40].map((rad, i) => (
            <circle
              key={rad}
              cx={targetX}
              cy={targetY}
              r={rad}
              fill="none"
              stroke={i === 0 ? T.primary : i === 1 ? tint(T.primary, 0.55) : T.muted}
              strokeWidth={GUIDE}
              strokeDasharray="3 3"
            />
          ))}
          <line x1={targetX} y1={targetY} x2={targetX + gDx} y2={targetY + gDy} stroke={T.warm} strokeWidth={EMPH} strokeLinecap="round" markerEnd={arrow('warm')} />
          <circle cx={targetX} cy={targetY} r="3.5" fill={T.primary} />
        </Frame>
      );
    }

    case 10: {
      // Capacitors — parallel plates with a dielectric slab that follows the cursor
      const dX = Math.max(60, Math.min(150, targetX - 20));
      return (
        <Frame id={id} T={T}>
          <line x1="52" y1="20" x2="192" y2="20" stroke={T.red} strokeWidth="3" strokeLinecap="round" />
          <line x1="52" y1="70" x2="192" y2="70" stroke={T.primary} strokeWidth="3" strokeLinecap="round" />
          {[70, 98, 126, 154, 180].map(lx => (
            <line key={lx} x1={lx} y1="26" x2={lx} y2="62" stroke={tint(T.primary, 0.6)} strokeWidth={GUIDE} markerEnd={arrow('primary')} />
          ))}
          <rect x={dX} y="29" width="44" height="33" rx="3" fill={tint(T.primary, 0.1)} stroke={T.secondary} strokeWidth={STD} />
        </Frame>
      );
    }

    case 11: {
      // Circuits — closed loop with drifting carriers and a probe
      const offset = (cx * 28) % 14;
      return (
        <Frame id={id} T={T}>
          <path d="M 98 20 H 50 Q 44 20 44 26 V 66 Q 44 72 50 72 H 194 Q 200 72 200 66 V 26 Q 200 20 194 20 H 142" fill="none" stroke={T.secondary} strokeWidth={STD} />
          <polyline points="98,20 104,13 112,27 120,13 128,27 136,13 142,20" fill="none" stroke={T.warm} strokeWidth={STD} strokeLinejoin="round" />
          {[60, 88, 156, 182].map(bx => (
            <circle key={bx} cx={bx + offset - 7} cy="72" r="2.5" fill={T.primary} />
          ))}
          <circle cx={targetX} cy={targetY} r="3.5" fill={T.warm} />
        </Frame>
      );
    }

    case 12: {
      // Magnetism — uniform B into page; F = qv × B perpendicular to v
      const vx = (targetX - 130) * 0.38;
      const vy = (targetY - 46) * 0.38;
      return (
        <Frame id={id} T={T}>
          {[40, 85, 130, 175, 220].map(bx =>
            [24, 68].map(by => (
              <g key={`${bx}-${by}`} stroke={T.muted} strokeWidth={GUIDE}>
                <line x1={bx - 3} y1={by - 3} x2={bx + 3} y2={by + 3} />
                <line x1={bx - 3} y1={by + 3} x2={bx + 3} y2={by - 3} />
              </g>
            ))
          )}
          <line x1={targetX} y1={targetY} x2={targetX + vx} y2={targetY + vy} stroke={T.primary} strokeWidth={EMPH} strokeLinecap="round" markerEnd={arrow('primary')} />
          <line x1={targetX} y1={targetY} x2={targetX - vy * 0.85} y2={targetY + vx * 0.85} stroke={T.warm} strokeWidth={EMPH} strokeLinecap="round" markerEnd={arrow('warm')} />
          <circle cx={targetX} cy={targetY} r="4" fill={T.red} />
        </Frame>
      );
    }

    default: {
      // Induction — bar magnet approaching a coil; flux linkage brightens
      const magX = Math.max(30, Math.min(140, targetX - 24));
      const coilX = 190;
      const flux = Math.max(0.2, 1 - Math.abs(coilX - (magX + 44)) / 140);
      return (
        <Frame id={id} T={T}>
          <ellipse
            cx={(magX + 44 + coilX) * 0.5}
            cy="46"
            rx="42"
            ry="22"
            fill="none"
            stroke={tint(T.primary, Number(flux.toFixed(2)))}
            strokeWidth={STD}
            strokeDasharray="4 3"
          />
          <rect x={magX} y="37" width="22" height="18" rx="2" fill={tint(T.primary, 0.7)} />
          <rect x={magX + 22} y="37" width="22" height="18" rx="2" fill={tint(T.red, 0.75)} />
          <ellipse cx={coilX} cy="46" rx="11" ry="27" fill="none" stroke={T.warm} strokeWidth={EMPH} />
          <ellipse cx={coilX + 7} cy="46" rx="11" ry="27" fill="none" stroke={T.warm} strokeWidth={STD} strokeOpacity="0.5" />
        </Frame>
      );
    }
  }
};
