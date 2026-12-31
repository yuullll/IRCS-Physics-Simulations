'use client';

import React from 'react';
import { Unit1PhysicsDiagram } from '@/components/catalog/unit1/Unit1PhysicsDiagrams';
import { getUnitThemePalette, tint, type UnitThemeVariant } from '@/lib/ui/unit-selection-data';
import { SvgMathText } from '@/components/simulation/unit13/MathText';

interface UnitPhysicsDiagramProps {
  subtopicId: string;
  course: UnitThemeVariant;
  label: string;
}

const layerStyle = (xScale: number, yScale: number): React.CSSProperties => ({
  transform: `translate3d(calc(var(--px, 0) * ${xScale}px), calc(var(--py, 0) * ${yScale}px), 0)`,
  transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
  willChange: 'transform',
});

/**
 * Tailored minimalist inline SVG physics diagrams for all live subtopics across
 * Units 1, 2, 8, and Unit 11 Summary. Reacts smoothly to parent CSS vars --px/--py.
 */
export const UnitPhysicsDiagram: React.FC<UnitPhysicsDiagramProps> = ({
  subtopicId,
  course,
  label,
}) => {
  if (subtopicId.startsWith('sub-1-')) {
    return <Unit1PhysicsDiagram subtopicId={subtopicId} label={label} />;
  }

  const palette = getUnitThemePalette(course);
  const primary = palette.svgPrimaryStroke;
  const highlight = palette.svgHighlightStroke;
  const secondary = palette.svgSecondaryStroke;
  const muted = palette.svgMutedStroke;
  const T = palette.diagram;
  const darkFill = T.darkFill;
  const blockFill = T.blockFill;

  const arrowPrimary = `arrow-p-${subtopicId}`;
  const arrowSecondary = `arrow-s-${subtopicId}`;
  const arrowWarm = `arrow-w-${subtopicId}`;
  const arrowRed = `arrow-r-${subtopicId}`;
  const arrowBlue = `arrow-b-${subtopicId}`;
  const glowId = `glow-${subtopicId}`;

  return (
    <div
      className="relative w-[114px] sm:w-[130px] h-[78px] sm:h-[86px] shrink-0 flex items-center justify-center select-none pointer-events-none transition-transform duration-300 ease-out group-hover:scale-[1.03] motion-reduce:transform-none"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 132 88"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={label}
        className="w-full h-full overflow-visible"
      >
        <defs>
          <marker
            id={arrowPrimary}
            viewBox="0 0 8 8"
            refX="6.4"
            refY="4"
            markerWidth="5.2"
            markerHeight="5.2"
            orient="auto-start-reverse"
          >
            <path
              d="M1 1.2L6.8 4L1 6.8"
              stroke={primary}
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </marker>
          <marker
            id={arrowSecondary}
            viewBox="0 0 8 8"
            refX="6.4"
            refY="4"
            markerWidth="4.8"
            markerHeight="4.8"
            orient="auto-start-reverse"
          >
            <path
              d="M1.2 1.4L6.6 4L1.2 6.6"
              stroke={secondary}
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </marker>
          <marker
            id={arrowWarm}
            viewBox="0 0 8 8"
            refX="6.4"
            refY="4"
            markerWidth="5.2"
            markerHeight="5.2"
            orient="auto-start-reverse"
          >
            <path
              d="M1 1.2L6.8 4L1 6.8"
              stroke={T.warm}
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </marker>
          <marker
            id={arrowRed}
            viewBox="0 0 8 8"
            refX="6.4"
            refY="4"
            markerWidth="5.2"
            markerHeight="5.2"
            orient="auto-start-reverse"
          >
            <path
              d="M1 1.2L6.8 4L1 6.8"
              stroke={T.red}
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </marker>
          <marker
            id={arrowBlue}
            viewBox="0 0 8 8"
            refX="6.4"
            refY="4"
            markerWidth="5.2"
            markerHeight="5.2"
            orient="auto-start-reverse"
          >
            <path
              d="M1 1.2L6.8 4L1 6.8"
              stroke={T.blue}
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </marker>
          <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={palette.svgGlowColor} stopOpacity="0.22" />
            <stop offset="100%" stopColor={palette.svgGlowColor} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* 2.1 Systems & Center of Mass */}
        {subtopicId === 'sub-2-1' && (
          <>
            <g style={layerStyle(-2, -1.5)}>
              <line x1="28" y1="22" x2="66" y2="46" stroke={muted} strokeWidth="1.35" strokeDasharray="3 3" />
              <line x1="98" y1="26" x2="66" y2="46" stroke={muted} strokeWidth="1.35" strokeDasharray="3 3" />
              <line x1="108" y1="62" x2="66" y2="46" stroke={muted} strokeWidth="1.35" strokeDasharray="3 3" />
              <line x1="36" y1="70" x2="66" y2="46" stroke={muted} strokeWidth="1.35" strokeDasharray="3 3" />
            </g>
            <g style={layerStyle(3.2, 2.4)}>
              <circle cx="28" cy="22" r="7.5" fill={blockFill} stroke={primary} strokeWidth="1.35" />
              <circle cx="36" cy="70" r="8.5" fill={blockFill} stroke={secondary} strokeWidth="1.35" />
              <circle cx="98" cy="26" r="5" fill={blockFill} stroke={secondary} strokeWidth="1.35" />
              <circle cx="108" cy="62" r="6" fill={blockFill} stroke={secondary} strokeWidth="1.35" />
            </g>
            <g style={layerStyle(6.4, 4.8)}>
              <circle cx="66" cy="46" r="12" fill={`url(#${glowId})`} />
              <circle cx="66" cy="46" r="4.5" fill={T.warm} stroke={darkFill} strokeWidth="1.35" />
              <line x1="66" y1="38" x2="66" y2="54" stroke={T.warmSoft} strokeWidth="1" />
              <line x1="58" y1="46" x2="74" y2="46" stroke={T.warmSoft} strokeWidth="1" />
              <text x="74" y="42" fill={T.warmSoft} fontSize="7.5" fontFamily="monospace">CM</text>
            </g>
          </>
        )}

        {/* 2.2 Forces & Free-Body Diagrams */}
        {subtopicId === 'sub-2-2' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              <path d="M18 74 L114 74 L114 24 Z" fill={blockFill} fillOpacity="0.45" stroke={muted} strokeWidth="1.35" />
              <path d="M36 74 A18 18 0 0 0 33.8 65.5" stroke={secondary} strokeWidth="1" />
              <text x="39" y="70" fill={secondary} fontSize="8" fontFamily="serif" fontStyle="italic">θ</text>
            </g>
            <g style={layerStyle(3.2, 2.4)}>
              <g transform="translate(68 48) rotate(-27.5)">
                <rect x="-13" y="-16" width="26" height="16" rx="2.5" fill={blockFill} stroke={secondary} strokeWidth="1.35" />
              </g>
              {/* Gravity mg straight down (subtle warm brass accent) */}
              <line x1="64" y1="41" x2="64" y2="71" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowWarm})`} />
              <text x="68" y="69" fill={T.warmSoft} fontSize="8" fontFamily="serif" fontStyle="italic">mg</text>
            </g>
            <g style={layerStyle(6.4, 4.8)}>
              <circle cx="64" cy="41" r="9.5" fill={`url(#${glowId})`} />
              {/* Normal force perpendicular to ramp */}
              <line x1="64" y1="41" x2="50" y2="15" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              {/* Up-ramp tension / friction */}
              <line x1="64" y1="41" x2="90" y2="27" stroke={highlight} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <circle cx="64" cy="41" r="2.8" fill={highlight} />
              <text x="37" y="20" fill={highlight} fontSize="8" fontFamily="serif" fontStyle="italic">Fₙ</text>
            </g>
          </>
        )}

        {/* 2.3 Newton's Third Law & Tension */}
        {subtopicId === 'sub-2-3' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              <line x1="34" y1="12" x2="98" y2="12" stroke={muted} strokeWidth="1.75" strokeLinecap="round" />
              <line x1="66" y1="12" x2="66" y2="27" stroke={secondary} strokeWidth="1.35" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Pulley wheel */}
              <circle cx="66" cy="27" r="10.5" fill={blockFill} stroke={secondary} strokeWidth="1.35" />
              <circle cx="66" cy="27" r="2.5" fill={T.warm} />
              {/* Rope lines */}
              <line x1="55.5" y1="27" x2="55.5" y2="56" stroke={secondary} strokeWidth="1.35" />
              <line x1="76.5" y1="27" x2="76.5" y2="48" stroke={secondary} strokeWidth="1.35" />
              {/* Suspended masses */}
              <rect x="46.5" y="56" width="18" height="18" rx="3" fill={blockFill} stroke={T.warm} strokeWidth="1.35" />
              <rect x="69" y="48" width="15" height="14" rx="2.5" fill={blockFill} stroke={secondary} strokeWidth="1.35" />
            </g>
            <g style={layerStyle(6.2, 4.6)}>
              {/* Action-reaction tension arrows */}
              <line x1="41" y1="62" x2="41" y2="39" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="91" y1="39" x2="91" y2="62" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="31" y="52" fill={highlight} fontSize="8" fontFamily="serif" fontStyle="italic">T</text>
              <text x="95" y="52" fill={highlight} fontSize="8" fontFamily="serif" fontStyle="italic">T</text>
            </g>
          </>
        )}

        {/* 2.4 Newton's First Law & Equilibrium */}
        {subtopicId === 'sub-2-4' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              <line x1="42" y1="12" x2="90" y2="12" stroke={muted} strokeWidth="1.75" strokeLinecap="round" />
              <circle cx="66" cy="46" r="24" stroke={muted} strokeWidth="1" strokeDasharray="2.5 3" />
            </g>
            <g style={layerStyle(3.2, 2.4)}>
              <rect x="57" y="37" width="18" height="18" rx="3" fill={blockFill} stroke={secondary} strokeWidth="1.35" />
            </g>
            <g style={layerStyle(6.4, 4.8)}>
              <circle cx="66" cy="46" r="11" fill={`url(#${glowId})`} />
              <line x1="66" y1="37" x2="66" y2="16" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="66" y1="55" x2="66" y2="76" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="57" y1="46" x2="36" y2="46" stroke={T.blue} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowBlue})`} />
              <line x1="75" y1="46" x2="96" y2="46" stroke={T.blue} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowBlue})`} />
              <circle cx="66" cy="46" r="2.6" fill={T.warm} />
            </g>
          </>
        )}

        {/* 2.5 Newton's Second Law & Dynamics (Modified Atwood) */}
        {subtopicId === 'sub-2-5' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Table & pulley edge */}
              <line x1="14" y1="48" x2="96" y2="48" stroke={muted} strokeWidth="1.75" strokeLinecap="round" />
              <line x1="96" y1="48" x2="96" y2="80" stroke={muted} strokeWidth="1.35" />
              {/* Motion trails */}
              <line x1="16" y1="34" x2="28" y2="34" stroke={primary} strokeOpacity="0.55" strokeWidth="1.35" strokeLinecap="round" />
              <line x1="12" y1="39" x2="25" y2="39" stroke={primary} strokeOpacity="0.35" strokeWidth="1.35" strokeLinecap="round" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Cart */}
              <rect x="32" y="29" width="26" height="13" rx="3" fill={blockFill} stroke={secondary} strokeWidth="1.35" />
              <circle cx="38" cy="45" r="3" fill={darkFill} stroke={secondary} strokeWidth="1.35" />
              <circle cx="52" cy="45" r="3" fill={darkFill} stroke={secondary} strokeWidth="1.35" />
              {/* Pulley & string */}
              <circle cx="99" cy="45" r="5.5" fill={blockFill} stroke={secondary} strokeWidth="1.35" />
              <line x1="58" y1="39.5" x2="99" y2="39.5" stroke={secondary} strokeWidth="1.35" />
              <line x1="104.5" y1="45" x2="104.5" y2="62" stroke={secondary} strokeWidth="1.35" />
              {/* Hanging block (subtle warm brass accent) */}
              <rect x="97.5" y="62" width="14" height="14" rx="2.5" fill={blockFill} stroke={T.warm} strokeWidth="1.5" />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Acceleration arrows */}
              <line x1="44" y1="20" x2="72" y2="20" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="117" y1="56" x2="117" y2="77" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="56" y="16" fill={highlight} fontSize="8" fontFamily="serif" fontStyle="italic">a</text>
            </g>
          </>
        )}

        {/* 2.6 Gravitational Force & Shell Theorem */}
        {subtopicId === 'sub-2-6' && (
          <>
            <g style={layerStyle(-2, -1.5)}>
              <ellipse cx="66" cy="46" rx="44" ry="28" stroke={muted} strokeWidth="1.35" strokeDasharray="3 3" transform="rotate(-14 66 46)" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Primary planet / shell */}
              <circle cx="44" cy="52" r="14" fill={blockFill} stroke={secondary} strokeWidth="1.35" />
              <circle cx="44" cy="52" r="8" stroke={muted} strokeWidth="1" strokeDasharray="2 2" />
              {/* Satellite (subtle warm brass accent) */}
              <circle cx="98" cy="34" r="6" fill={blockFill} stroke={T.warm} strokeWidth="1.5" />
            </g>
            <g style={layerStyle(6.4, 4.8)}>
              <circle cx="98" cy="34" r="11" fill={`url(#${glowId})`} />
              {/* Mutual gravitational attraction arrows */}
              <line x1="59" y1="47" x2="73" y2="42.4" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="91" y1="36.4" x2="77" y2="41" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="72" y="33" fill={highlight} fontSize="8" fontFamily="serif" fontStyle="italic">F_g</text>
            </g>
          </>
        )}

        {/* 2.7 Kinetic & Static Friction */}
        {subtopicId === 'sub-2-7' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Textured rough floor */}
              <line x1="12" y1="64" x2="120" y2="64" stroke={muted} strokeWidth="1.75" strokeLinecap="round" />
              <path d="M22 64 L16 71 M36 64 L30 71 M50 64 L44 71 M64 64 L58 71 M78 64 L72 71 M92 64 L86 71 M106 64 L100 71" stroke={muted} strokeWidth="1" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              <rect x="48" y="38" width="34" height="25" rx="3" fill={blockFill} stroke={secondary} strokeWidth="1.35" />
              {/* Normal arrow */}
              <line x1="65" y1="38" x2="65" y2="16" stroke={secondary} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowSecondary})`} />
              <text x="69" y="22" fill={secondary} fontSize="8" fontFamily="serif" fontStyle="italic">Fₙ</text>
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Applied pull right */}
              <line x1="82" y1="50" x2="114" y2="50" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              {/* Opposing friction left along contact surface (subtle soft coral accent) */}
              <line x1="48" y1="60" x2="19" y2="60" stroke={T.red} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowRed})`} />
              <text x="100" y="45" fill={highlight} fontSize="8" fontFamily="serif" fontStyle="italic">F</text>
              <text x="20" y="55" fill={T.redSoft} fontSize="8" fontFamily="serif" fontStyle="italic">f</text>
            </g>
          </>
        )}

        {/* 2.8 Spring Forces & Equivalent k */}
        {subtopicId === 'sub-2-8' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Fixed left wall */}
              <line x1="18" y1="20" x2="18" y2="70" stroke={muted} strokeWidth="1.75" strokeLinecap="round" />
              <path d="M18 26 L12 31 M18 38 L12 43 M18 50 L12 55 M18 62 L12 67" stroke={muted} strokeWidth="1" />
              {/* Equilibrium dashed vertical */}
              <line x1="78" y1="16" x2="78" y2="74" stroke={muted} strokeWidth="1" strokeDasharray="3 3" />
              <text x="73" y="82" fill={secondary} fontSize="7.5" fontFamily="serif" fontStyle="italic">x₀</text>
            </g>
            <g style={layerStyle(3.6, 2.2)}>
              {/* Coiled spring (subtle warm brass accent) */}
              <path
                d="M18 46 L27 46 L31 35 L38 57 L45 35 L52 57 L59 35 L66 57 L71 46 L82 46"
                stroke={T.warm}
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Mass block */}
              <rect x="82" y="33" width="24" height="26" rx="3.5" fill={blockFill} stroke={primary} strokeWidth="1.75" />
              <text x="90" y="49" fill={highlight} fontSize="9" fontFamily="serif" fontStyle="italic">m</text>
            </g>
            <g style={layerStyle(6.6, 4.4)}>
              <circle cx="94" cy="46" r="10" fill={`url(#${glowId})`} />
              {/* Restoring force arrow back toward x0 */}
              <line x1="94" y1="22" x2="68" y2="22" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="74" y="16" fill={highlight} fontSize="8" fontFamily="serif" fontStyle="italic">Fₛ</text>
            </g>
          </>
        )}

        {/* 2.9 Resistive Forces & Terminal Velocity */}
        {subtopicId === 'sub-2-9' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Axes */}
              <line x1="18" y1="74" x2="118" y2="74" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              <line x1="18" y1="74" x2="18" y2="12" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              {/* Horizontal terminal velocity asymptote v_T (subtle warm brass accent) */}
              <line x1="18" y1="24" x2="116" y2="24" stroke={T.warm} strokeOpacity="0.65" strokeWidth="1.35" strokeDasharray="3.5 3" />
              <text x="106" y="19" fill={T.warmSoft} fontSize="8" fontFamily="serif" fontStyle="italic">v_T</text>
              <text x="120" y="77" fill={secondary} fontSize="8" fontFamily="serif" fontStyle="italic">t</text>
            </g>
            <g style={layerStyle(3.2, 2.4)}>
              {/* Exponential curve v(t) = v_T(1 - e^-t/tau) */}
              <path d="M18 74 C32 42, 54 27, 114 25" stroke={primary} strokeWidth="1.75" strokeLinecap="round" />
              {/* Time constant vertical tick */}
              <line x1="44" y1="42" x2="44" y2="74" stroke={muted} strokeWidth="1" strokeDasharray="2.5 2.5" />
              <text x="41" y="83" fill={secondary} fontSize="8" fontFamily="serif" fontStyle="italic">τ</text>
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              <circle cx="76" cy="28" r="10" fill={`url(#${glowId})`} />
              <circle cx="76" cy="28" r="3.4" fill={T.warm} stroke={darkFill} strokeWidth="1.35" />
            </g>
          </>
        )}

        {/* 2.10 Circular Motion & Orbits */}
        {subtopicId === 'sub-2-10' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              <circle cx="64" cy="46" r="30" stroke={muted} strokeWidth="1.35" strokeDasharray="3.5 3" />
              <circle cx="64" cy="46" r="3" fill={secondary} />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Radius line */}
              <line x1="64" y1="46" x2="88" y2="28" stroke={muted} strokeWidth="1" strokeDasharray="2 2" />
              <text x="77" y="42" fill={secondary} fontSize="8" fontFamily="serif" fontStyle="italic">r</text>
            </g>
            <g style={layerStyle(6.6, 4.8)}>
              <circle cx="88" cy="28" r="10.5" fill={`url(#${glowId})`} />
              {/* Centripetal acceleration inward */}
              <line x1="88" y1="28" x2="70" y2="41.5" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              {/* Tangential velocity (subtle warm brass accent) */}
              <line x1="88" y1="28" x2="105" y2="50" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowWarm})`} />
              <circle cx="88" cy="28" r="3.6" fill={highlight} stroke={darkFill} strokeWidth="1.35" />
              <text x="106" y="47" fill={T.warmSoft} fontSize="8.5" fontFamily="serif" fontStyle="italic">v</text>
              <text x="54" y="34" fill={primary} fontSize="8" fontFamily="serif" fontStyle="italic">a_c</text>
            </g>
          </>
        )}

        {/* 3.1 Translational Kinetic Energy */}
        {subtopicId === 'sub-3-1' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* K(v) axes and parabolic curve */}
              <line x1="20" y1="68" x2="112" y2="68" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              <line x1="24" y1="72" x2="24" y2="14" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              <path d="M24 68 Q 56 64 90 18" stroke={primary} strokeOpacity="0.65" strokeWidth="1.75" strokeLinecap="round" />
              <text x="92" y="18" fill={highlight} fontSize="7.5" fontFamily="serif" fontStyle="italic">K∝v²</text>
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Sliding mass block */}
              <rect x="44" y="47" width="24" height="20" rx="3" fill={blockFill} stroke={secondary} strokeWidth="1.35" />
              <text x="52" y="60" fill={highlight} fontSize="8.5" fontFamily="serif" fontStyle="italic">m</text>
            </g>
            <g style={layerStyle(6.4, 4.8)}>
              <circle cx="80" cy="30" r="10" fill={`url(#${glowId})`} />
              {/* Velocity vector */}
              <line x1="68" y1="57" x2="104" y2="57" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="107" y="60" fill={highlight} fontSize="8.5" fontFamily="serif" fontStyle="italic">v</text>
              {/* Operating point on parabola (subtle warm brass accent) */}
              <circle cx="80" cy="30" r="3.4" fill={T.warm} stroke={darkFill} strokeWidth="1.35" />
            </g>
          </>
        )}

        {/* 3.2 Work */}
        {subtopicId === 'sub-3-2' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Track surface and shaded F(x) area silhouette in background */}
              <line x1="16" y1="68" x2="116" y2="68" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              <path d="M22 68 L22 36 Q56 26 88 46 L88 68 Z" fill={primary} fillOpacity="0.14" stroke={primary} strokeOpacity="0.45" strokeWidth="1.35" />
              <line x1="34" y1="75" x2="94" y2="75" stroke={secondary} strokeWidth="1.35" strokeDasharray="3 2" markerEnd={`url(#${arrowPrimary})`} />
              <text x="61" y="83" fill={secondary} fontSize="7.5" fontFamily="serif" fontStyle="italic">d</text>
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Sled mass block */}
              <rect x="30" y="48" width="26" height="19" rx="3" fill={blockFill} stroke={secondary} strokeWidth="1.35" />
              <text x="39" y="61" fill={highlight} fontSize="8.5" fontFamily="serif" fontStyle="italic">m</text>
            </g>
            <g style={layerStyle(6.4, 4.8)}>
              <circle cx="84" cy="28" r="10" fill={`url(#${glowId})`} />
              {/* Angled applied force F (subtle warm brass accent) */}
              <line x1="56" y1="53" x2="96" y2="27" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowWarm})`} />
              {/* Parallel projection F_parallel */}
              <line x1="56" y1="53" x2="96" y2="53" stroke={highlight} strokeWidth="1.35" strokeDasharray="3 2" />
              {/* Angle arc */}
              <path d="M68 53 A12 12 0 0 0 65 47" fill="none" stroke={T.warm} strokeWidth="1.35" />
              <text x="72" y="49" fill={T.warmSoft} fontSize="7.5" fontFamily="serif" fontStyle="italic">θ</text>
              <text x="98" y="27" fill={T.warmSoft} fontSize="8.5" fontFamily="serif" fontStyle="italic">F</text>
              <text x="86" y="63" fill={primary} fontSize="7.5" fontFamily="serif" fontStyle="italic">F∥</text>
            </g>
          </>
        )}

        {/* 3.3 Potential Energy */}
        {subtopicId === 'sub-3-3' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Coordinate axes and total energy E reference line */}
              <line x1="18" y1="74" x2="114" y2="74" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              <line x1="22" y1="16" x2="22" y2="78" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              <line x1="22" y1="30" x2="112" y2="30" stroke={secondary} strokeWidth="1" strokeDasharray="3 3" />
              <text x="14" y="23" fill={secondary} fontSize="7.5" fontFamily="serif" fontStyle="italic">U</text>
              <text x="108" y="82" fill={secondary} fontSize="7.5" fontFamily="serif" fontStyle="italic">x</text>
              <text x="101" y="26" fill={secondary} fontSize="7" fontFamily="serif" fontStyle="italic">E</text>
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Double-well U(x) curve with shaded potential basin */}
              <path
                d="M24 22 C30 68, 46 68, 56 44 C64 26, 72 26, 80 44 C90 68, 104 68, 110 22"
                fill="none"
                stroke={primary}
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              {/* Stable minima dots */}
              <circle cx="40" cy="60" r="3" fill={primary} stroke={darkFill} strokeWidth="1" />
              <circle cx="94" cy="60" r="3" fill={primary} stroke={darkFill} strokeWidth="1" />
              {/* Unstable maximum dot */}
              <circle cx="68" cy="31" r="3" fill={T.red} stroke={darkFill} strokeWidth="1" />
            </g>
            <g style={layerStyle(6.4, 4.8)}>
              <circle cx="84" cy="49" r="9" fill={`url(#${glowId})`} />
              {/* Marble on slope + tangent line + downhill force vector F_x = -dU/dx */}
              <line x1="76" y1="37" x2="92" y2="61" stroke={T.warm} strokeWidth="1.35" strokeDasharray="2 2" />
              <circle cx="84" cy="49" r="3.6" fill={highlight} stroke={darkFill} strokeWidth="1.35" />
              <line x1="84" y1="49" x2="100" y2="49" stroke={highlight} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="95" y="44" fill={highlight} fontSize="7.5" fontFamily="serif" fontStyle="italic">Fₓ</text>
            </g>
          </>
        )}

        {/* 3.4 Conservation of Energy */}
        {subtopicId === 'sub-3-4' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Ground baseline & constant total energy dashed reference line */}
              <line x1="14" y1="74" x2="118" y2="74" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              <line x1="14" y1="22" x2="116" y2="22" stroke={T.warm} strokeOpacity="0.65" strokeWidth="1.35" strokeDasharray="3.5 2.5" />
              <text x="16" y="18" fill={T.warm} fontSize="7.5" fontFamily="serif" fontStyle="italic">E_tot = const</text>
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Roller coaster curve dropping to valley and rising to hill */}
              <path
                d="M16 26 C28 28, 34 68, 50 68 C64 68, 68 38, 82 38"
                fill="none"
                stroke={primary}
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              {/* Live K & U energy bars on the right */}
              <rect x="92" y="34" width="9" height="40" rx="1.5" fill={T.blue} fillOpacity="0.82" />
              <rect x="104" y="54" width="9" height="20" rx="1.5" fill={primary} fillOpacity="0.85" />
              <text x="93" y="83" fill={T.blueSoft} fontSize="7.2" fontFamily="monospace">K</text>
              <text x="105" y="83" fill={highlight} fontSize="7.2" fontFamily="monospace">U</text>
            </g>
            <g style={layerStyle(6.4, 4.8)}>
              <circle cx="50" cy="65" r="9.5" fill={`url(#${glowId})`} />
              {/* Coaster car in valley with velocity vector */}
              <rect x="44" y="60" width="12" height="7" rx="2" fill={blockFill} stroke={highlight} strokeWidth="1.35" />
              <line x1="56" y1="63" x2="74" y2="63" stroke={highlight} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="69" y="58" fill={highlight} fontSize="7.5" fontFamily="serif" fontStyle="italic">v</text>
            </g>
          </>
        )}

        {/* 3.5 Power */}
        {subtopicId === 'sub-3-5' && (
          <>
            <g style={layerStyle(-2, -1.3)}>
              {/* W(t) axes on the left */}
              <line x1="16" y1="74" x2="72" y2="74" stroke={muted} strokeWidth="1.35" />
              <line x1="16" y1="74" x2="16" y2="20" stroke={muted} strokeWidth="1.35" />
              <line x1="16" y1="28" x2="70" y2="28" stroke={T.warm} strokeOpacity="0.45" strokeWidth="1" strokeDasharray="3 3" />
              <text x="19" y="25" fill={T.warm} fontSize="7" fontFamily="serif" fontStyle="italic">W = mgh</text>
              <text x="67" y="82" fill={secondary} fontSize="7" fontFamily="serif" fontStyle="italic">t</text>
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* High power steep slope vs low power gentle slope */}
              <path
                d="M16 74 L38 28"
                fill="none"
                stroke={primary}
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              <path
                d="M16 74 L68 28"
                fill="none"
                stroke={T.blue}
                strokeWidth="1.75"
                strokeDasharray="4 2"
                strokeLinecap="round"
              />
              <text x="27" y="45" fill={highlight} fontSize="7" fontFamily="monospace">P_A</text>
              <text x="51" y="54" fill={T.blueSoft} fontSize="7" fontFamily="monospace">P_B</text>
              {/* Right side gantry hoist & mass */}
              <line x1="88" y1="22" x2="114" y2="22" stroke={secondary} strokeWidth="1.75" strokeLinecap="round" />
              <line x1="101" y1="22" x2="101" y2="54" stroke={T.warm} strokeWidth="1.35" />
            </g>
            <g style={layerStyle(6.4, 4.8)}>
              <circle cx="101" cy="60" r="10" fill={`url(#${glowId})`} />
              <rect x="93" y="54" width="16" height="12" rx="2" fill={blockFill} stroke={highlight} strokeWidth="1.35" />
              <line x1="101" y1="52" x2="101" y2="34" stroke={highlight} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="106" y="42" fill={highlight} fontSize="7.2" fontFamily="serif" fontStyle="italic">v</text>
            </g>
          </>
        )}

        {/* 4.1 Linear Momentum: Two Dynamics Carts, Co-Aligned p = mv Vectors & Internal Impact */}
        {subtopicId === 'sub-4-1' && (
          <>
            <g style={layerStyle(-2, -1.3)}>
              {/* Optical air track rail + scale ticks */}
              <line x1="12" y1="64" x2="118" y2="64" stroke={muted} strokeWidth="1.75" strokeLinecap="round" />
              {[22, 38, 54, 70, 86, 102].map(xPos => (
                <line key={xPos} x1={xPos} y1="64" x2={xPos} y2="68" stroke={muted} strokeWidth="1" />
              ))}
              {/* Center-of-mass vertical reference */}
              <line x1="65" y1="18" x2="65" y2="74" stroke={T.warm} strokeOpacity="0.45" strokeWidth="1" strokeDasharray="3 2.5" />
              <text x="58" y="80" fill={T.warm} fontSize="6.8" fontFamily="monospace">COM</text>
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Left Cart m1 (emerald) */}
              <rect x="20" y="47" width="24" height="14" rx="3" fill={blockFill} stroke={primary} strokeWidth="1.75" />
              <circle cx="26" cy="62" r="2.2" fill={secondary} />
              <circle cx="38" cy="62" r="2.2" fill={secondary} />
              <text x="27.5" y="56.5" fill={highlight} fontSize="7.2" fontFamily="serif" fontStyle="italic">m₁</text>
              {/* Right Cart m2 (amber) */}
              <rect x="84" y="45" width="26" height="16" rx="3" fill={blockFill} stroke={T.warm} strokeWidth="1.75" />
              <circle cx="90" cy="62" r="2.2" fill={secondary} />
              <circle cx="104" cy="62" r="2.2" fill={secondary} />
              <text x="92" y="56" fill={T.warmSoft} fontSize="7.2" fontFamily="serif" fontStyle="italic">m₂</text>
              {/* Co-aligned velocity arrows above carts */}
              <line x1="25" y1="40" x2="43" y2="40" stroke={T.blue} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowSecondary})`} />
              <line x1="103" y1="39" x2="86" y2="39" stroke={T.blue} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowSecondary})`} />
            </g>
            <g style={layerStyle(6.4, 4.8)}>
              <circle cx="65" cy="52" r="10" fill={`url(#${glowId})`} />
              {/* Primary momentum vectors p1 (right) and p2 (left) */}
              <line x1="22" y1="31" x2="54" y2="31" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="108" y1="31" x2="76" y2="31" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="33" y="25" fill={highlight} fontSize="7.8" fontFamily="serif" fontStyle="italic">p₁</text>
              <text x="89" y="25" fill={T.warmSoft} fontSize="7.8" fontFamily="serif" fontStyle="italic">p₂</text>
              {/* Opposing internal contact burst spark */}
              <circle cx="65" cy="53" r="3" fill={highlight} />
            </g>
          </>
        )}

        {/* 4.2 Change in Momentum and Impulse */}
        {subtopicId === 'sub-4-2' && (
          <>
            <g style={layerStyle(-2, -1.3)}>
              {/* F(t) axes on the left */}
              <line x1="14" y1="70" x2="72" y2="70" stroke={muted} strokeWidth="1.35" />
              <line x1="14" y1="70" x2="14" y2="18" stroke={muted} strokeWidth="1.35" />
              <text x="68" y="79" fill={secondary} fontSize="7" fontFamily="serif" fontStyle="italic">t</text>
              <text x="8" y="23" fill={secondary} fontSize="7" fontFamily="serif" fontStyle="italic">F</text>
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Shaded force pulse area J = ∫F dt */}
              <path
                d="M18 70 Q 41 16 64 70 Z"
                fill={primary}
                fillOpacity="0.24"
                stroke={primary}
                strokeWidth="1.75"
                strokeLinejoin="round"
              />
              <text x="37" y="57" fill={highlight} fontSize="7.8" fontFamily="serif" fontStyle="italic">J</text>
              {/* Right side cart track */}
              <line x1="74" y1="68" x2="122" y2="68" stroke={muted} strokeWidth="1.75" strokeLinecap="round" />
              <rect x="86" y="49" width="22" height="14" rx="3" fill={blockFill} stroke={secondary} strokeWidth="1.35" />
              <circle cx="91" cy="65" r="2.2" fill={secondary} />
              <circle cx="103" cy="65" r="2.2" fill={secondary} />
            </g>
            <g style={layerStyle(6.4, 4.8)}>
              <circle cx="97" cy="44" r="9.5" fill={`url(#${glowId})`} />
              {/* Impulse / Momentum change arrow */}
              <line x1="78" y1="36" x2="115" y2="36" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="89" y="29" fill={T.warmSoft} fontSize="7.6" fontFamily="serif" fontStyle="italic">Δp = J</text>
            </g>
          </>
        )}

        {/* 4.3 Conservation of Linear Momentum */}
        {subtopicId === 'sub-4-3' && (
          <>
            <g style={layerStyle(-2, -1.3)}>
              {/* Dashed closed system boundary box */}
              <rect
                x="14"
                y="24"
                width="104"
                height="48"
                rx="8"
                fill={primary}
                fillOpacity="0.06"
                stroke={primary}
                strokeWidth="1.35"
                strokeDasharray="4 3"
              />
              {/* Track rail */}
              <line x1="18" y1="64" x2="114" y2="64" stroke={muted} strokeWidth="1.75" strokeLinecap="round" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Cart 1 and Cart 2 */}
              <rect x="26" y="45" width="22" height="15" rx="3" fill={blockFill} stroke={primary} strokeWidth="1.75" />
              <rect x="82" y="43" width="24" height="17" rx="3" fill={blockFill} stroke={T.warm} strokeWidth="1.75" />
              <text x="33" y="55" fill={highlight} fontSize="7.5" fontFamily="serif" fontStyle="italic">m₁</text>
              <text x="90" y="54" fill={T.warmSoft} fontSize="7.5" fontFamily="serif" fontStyle="italic">m₂</text>
              {/* Equal & opposite internal impulses */}
              <line x1="60" y1="52" x2="50" y2="52" stroke={T.red} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowSecondary})`} />
              <line x1="70" y1="52" x2="80" y2="52" stroke={T.red} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowSecondary})`} />
            </g>
            <g style={layerStyle(6.4, 4.8)}>
              <circle cx="65" cy="18" r="9" fill={`url(#${glowId})`} />
              {/* Invariant COM velocity beacon & vector */}
              <circle cx="65" cy="18" r="3.4" fill={T.blue} stroke={darkFill} strokeWidth="1.35" />
              <line x1="69" y1="18" x2="96" y2="18" stroke={T.blue} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="77" y="13" fill={T.bluePale} fontSize="7.5" fontFamily="serif" fontStyle="italic">v_cm</text>
            </g>
          </>
        )}

        {/* 4.4 Elastic and Inelastic Collisions */}
        {subtopicId === 'sub-4-4' && (
          <>
            <g style={layerStyle(-2, -1.3)}>
              {/* Track baseline and K_i reference ceiling */}
              <line x1="14" y1="68" x2="118" y2="68" stroke={muted} strokeWidth="1.75" strokeLinecap="round" />
              <line x1="20" y1="18" x2="112" y2="18" stroke={T.blue} strokeWidth="1" strokeDasharray="3 3" strokeOpacity="0.7" />
              <text x="98" y="15" fill={T.bluePale} fontSize="6.5" fontFamily="serif" fontStyle="italic">K_i</text>
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Two carts separated by coiled spring bumper */}
              <rect x="20" y="49" width="24" height="15" rx="3" fill={blockFill} stroke={primary} strokeWidth="1.75" />
              <rect x="82" y="47" width="26" height="17" rx="3" fill={blockFill} stroke={T.warm} strokeWidth="1.75" />
              <path
                d="M44 56 L49 51 L54 61 L59 51 L64 61 L69 51 L74 61 L78 56 L82 56"
                fill="none"
                stroke={T.green}
                strokeWidth="1.35"
                strokeLinejoin="round"
              />
              <text x="27" y="59" fill={highlight} fontSize="7.5" fontFamily="serif" fontStyle="italic">m₁</text>
              <text x="91" y="58" fill={T.warmSoft} fontSize="7.5" fontFamily="serif" fontStyle="italic">m₂</text>
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Live Kinetic vs Nonconservative Energy bars */}
              <rect x="30" y="21" width="12" height="20" rx="2" fill={T.blue} fillOpacity="0.82" />
              <rect x="48" y="29" width="12" height="12" rx="2" fill={primary} fillOpacity="0.85" />
              <rect x="66" y="33" width="12" height="8" rx="2" fill={T.red} fillOpacity="0.88" />
              <text x="30" y="16" fill={T.bluePale} fontSize="6.5" fontFamily="serif" fontStyle="italic">K_sys</text>
              <text x="64" y="29" fill={T.redSoft} fontSize="6.5" fontFamily="serif" fontStyle="italic">E_nc</text>
            </g>
          </>
        )}

        {/* 5.1 Rotational Kinematics */}
        {subtopicId === 'sub-5-1' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Protractor reference line and swept Δθ sector */}
              <line x1="66" y1="46" x2="104" y2="46" stroke={muted} strokeWidth="1" strokeDasharray="3 3" />
              <path d="M66 46 L94 46 A28 28 0 0 0 82 23 Z" fill={primary} fillOpacity="0.22" stroke={primary} strokeWidth="1.35" />
              <text x="86" y="39" fill={highlight} fontSize="7" fontFamily="serif" fontStyle="italic">Δθ</text>
            </g>
            <g style={layerStyle(3.2, 2.3)}>
              {/* Rigid flywheel rim, hub, and spokes */}
              <circle cx="66" cy="46" r="26" fill={blockFill} stroke={primary} strokeWidth="1.75" />
              <line x1="66" y1="46" x2="82" y2="25" stroke={highlight} strokeWidth="1.75" strokeLinecap="round" />
              <line x1="66" y1="46" x2="50" y2="67" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              <circle cx="66" cy="46" r="4" fill={primary} />
              {/* Probe points A (rim) and C (opposite rim) */}
              <circle cx="82" cy="25" r="3" fill={highlight} />
              <circle cx="50" cy="67" r="3" fill={T.warm} />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Curved CCW ω indicator arc */}
              <path
                d="M44 21 A33 33 0 0 1 88 21"
                fill="none"
                stroke={T.blue}
                strokeWidth="1.75"
                strokeLinecap="round"
                markerStart={`url(#${arrowPrimary})`}
              />
              <text x="61" y="13" fill={T.bluePale} fontSize="7.5" fontFamily="serif" fontStyle="italic">ω (CCW)</text>
              {/* Opposing tangential velocity vectors */}
              <line x1="82" y1="25" x2="70" y2="16" stroke={highlight} strokeWidth="1.35" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="50" y1="67" x2="62" y2="76" stroke={T.warm} strokeWidth="1.35" markerEnd={`url(#${arrowSecondary})`} />
            </g>
          </>
        )}

        {/* 5.2 Connecting Linear and Rotational Motion */}
        {subtopicId === 'sub-5-2' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Calibrated linear track below wheel showing unwound Δs = rΔθ */}
              <line x1="22" y1="76" x2="112" y2="76" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              <line x1="36" y1="73" x2="36" y2="79" stroke={muted} strokeWidth="1" />
              <line x1="60" y1="73" x2="60" y2="79" stroke={muted} strokeWidth="1" />
              <line x1="84" y1="73" x2="84" y2="79" stroke={muted} strokeWidth="1" />
              <line x1="36" y1="76" x2="92" y2="76" stroke={primary} strokeWidth="3.2" strokeLinecap="round" />
              <text x="54" y="87" fill={highlight} fontSize="7" fontFamily="serif" fontStyle="italic">Δs = rΔθ</text>
              {/* Dashed drop link from rim to unrolled ribbon */}
              <line x1="56" y1="64" x2="92" y2="76" stroke={primary} strokeWidth="1" strokeDasharray="2.5 2.5" opacity="0.7" />
            </g>
            <g style={layerStyle(3.2, 2.3)}>
              {/* Rotating drum & concentric inner probe ring */}
              <circle cx="56" cy="40" r="24" fill={blockFill} stroke={primary} strokeWidth="1.75" />
              <circle cx="56" cy="40" r="12" fill="none" stroke={T.blue} strokeWidth="1" strokeDasharray="2.5 2.5" opacity="0.7" />
              {/* Swept rim arc */}
              <path d="M80 40 A24 24 0 0 0 68 19" fill="none" stroke={T.warm} strokeWidth="2.4" strokeLinecap="round" />
              {/* Shared rigid spoke with inner and outer probes */}
              <line x1="56" y1="40" x2="68" y2="19" stroke={highlight} strokeWidth="1.75" strokeLinecap="round" />
              <circle cx="56" cy="40" r="3.5" fill={primary} />
              <circle cx="62" cy="29.5" r="2.6" fill={T.blue} />
              <circle cx="68" cy="19" r="3.2" fill={highlight} />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Proportional tangential velocity arrows v = rω */}
              <line x1="62" y1="29.5" x2="52" y2="24" stroke={T.blue} strokeWidth="1.35" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="68" y1="19" x2="48" y2="8" stroke={highlight} strokeWidth="1.75" markerEnd={`url(#${arrowPrimary})`} />
              {/* Linear speed envelope from axis through arrow tips */}
              <line x1="56" y1="40" x2="48" y2="8" stroke={T.blue} strokeWidth="1" strokeDasharray="2 2" opacity="0.75" />
              <text x="80" y="21" fill={T.bluePale} fontSize="7.2" fontFamily="serif" fontStyle="italic">v = rω</text>
              <text x="84" y="34" fill={T.warmSoft} fontSize="7" fontFamily="serif" fontStyle="italic">a_T = rα</text>
            </g>
          </>
        )}

        {/* 5.3 Torque */}
        {subtopicId === 'sub-5-3' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Dashed infinite line of action of F */}
              <line x1="60" y1="84" x2="112" y2="14" stroke={T.warm} strokeWidth="1.35" strokeDasharray="3 2.5" opacity="0.8" />
              {/* Perpendicular lever arm r_perp from pivot (32,54) to line of action */}
              <line x1="32" y1="54" x2="71" y2="69" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" />
              {/* Right angle box */}
              <path d="M67 67.5 L69 62.5 L74 64.5" fill="none" stroke={T.warm} strokeWidth="1" />
              <text x="45" y="75" fill={T.warmSoft} fontSize="7.5" fontFamily="serif" fontStyle="italic">r_⊥</text>
            </g>
            <g style={layerStyle(3.2, 2.3)}>
              {/* Rigid wrench bar pivoted at (32, 54) */}
              <rect x="30" y="49" width="60" height="10" rx="4" fill={blockFill} stroke={primary} strokeWidth="1.75" />
              {/* Hex pivot hub */}
              <circle cx="32" cy="54" r="7" fill={blockFill} stroke={T.warm} strokeWidth="1.75" />
              <circle cx="32" cy="54" r="2.6" fill={T.warm} />
              {/* Position vector r along wrench */}
              <line x1="32" y1="54" x2="82" y2="54" stroke={T.blue} strokeWidth="1.75" markerEnd={`url(#${arrowPrimary})`} />
              <text x="55" y="46" fill={T.bluePale} fontSize="7.5" fontFamily="serif" fontStyle="italic">r</text>
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Angled applied force F at x=82, y=54 */}
              <line x1="82" y1="54" x2="104" y2="24" stroke={highlight} strokeWidth="1.75" markerEnd={`url(#${arrowPrimary})`} />
              {/* Perpendicular force component F_perp */}
              <line x1="82" y1="54" x2="82" y2="24" stroke={primary} strokeWidth="1.35" strokeDasharray="2 2" markerEnd={`url(#${arrowPrimary})`} />
              {/* Curved CCW torque tendency arc around pivot */}
              <path d="M39 43 A14 14 0 0 0 21 44" fill="none" stroke={T.violetSoft} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="103" y="23" fill={highlight} fontSize="8" fontFamily="serif" fontStyle="italic">F</text>
              <text x="15" y="34" fill={T.violetSoft} fontSize="8" fontFamily="serif" fontStyle="italic">τ</text>
            </g>
          </>
        )}

        {/* 5.4 Rotational Inertia */}
        {subtopicId === 'sub-5-4' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Center of mass vertical axis */}
              <line x1="48" y1="16" x2="48" y2="82" stroke={T.blue} strokeWidth="1.35" strokeDasharray="3 2.5" />
              {/* Parallel offset axis separated by d */}
              <line x1="88" y1="16" x2="88" y2="82" stroke={T.warm} strokeWidth="1.75" strokeDasharray="3 2.5" />
              {/* Horizontal d bridge between axes */}
              <line x1="48" y1="24" x2="88" y2="24" stroke={T.warm} strokeWidth="1.35" />
              <text x="65" y="20" fill={T.warmSoft} fontSize="7.8" fontFamily="serif" fontStyle="italic">d</text>
              <text x="35" y="13" fill={T.blueSoft} fontSize="6.8" fontFamily="serif">CM</text>
              <text x="82" y="13" fill={T.warmSoft} fontSize="6.8" fontFamily="serif">I′</text>
            </g>
            <g style={layerStyle(3.2, 2.3)}>
              {/* Annular ring / disk body centered on CM axis */}
              <circle cx="48" cy="52" r="24" fill={blockFill} stroke={primary} strokeWidth="1.75" />
              <circle cx="48" cy="52" r="14" fill="none" stroke={secondary} strokeWidth="1.35" strokeDasharray="2.5 2" />
              {/* Highlighted differential ring element dm */}
              <circle cx="48" cy="52" r="19" fill="none" stroke={T.warm} strokeWidth="2.4" opacity="0.85" />
              {/* CM pivot dot */}
              <circle cx="48" cy="52" r="3" fill={T.blue} />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Radius arrow r to differential ring dm */}
              <line x1="48" y1="52" x2="64" y2="41" stroke={highlight} strokeWidth="1.75" markerEnd={`url(#${arrowPrimary})`} />
              {/* Offset axis hub pin */}
              <circle cx="88" cy="52" r="4" fill={blockFill} stroke={T.warm} strokeWidth="1.75" />
              <circle cx="88" cy="52" r="1.6" fill={T.warm} />
              <text x="58" y="42" fill={highlight} fontSize="7.4" fontFamily="serif" fontStyle="italic">r</text>
              <text x="74" y="76" fill={T.greenPale} fontSize="7.2" fontFamily="serif" fontStyle="italic">dm</text>
            </g>
          </>
        )}

        {/* 5.5 Rotational Equilibrium & Newton's First Law in Rotational Form */}
        {subtopicId === 'sub-5-5' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Horizontal equilibrium reference line */}
              <line x1="16" y1="52" x2="116" y2="52" stroke={muted} strokeWidth="1" strokeDasharray="3 3" />
              {/* Fulcrum / pivot base */}
              <polygon points="66,54 57,74 75,74" fill={blockFill} stroke={secondary} strokeWidth="1.35" />
              <line x1="48" y1="74" x2="84" y2="74" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              {/* Constant-omega circular guide around pivot */}
              <path
                d="M 54 39 A 16 16 0 0 1 78 39"
                fill="none"
                stroke={T.blue}
                strokeWidth="1.35"
                strokeDasharray="3 2"
                markerEnd={`url(#${arrowPrimary})`}
              />
              <text x="53" y="29" fill={T.blueSoft} fontSize="7.2" fontFamily="serif" fontStyle="italic">
                ω = const
              </text>
            </g>
            <g style={layerStyle(3.2, 2.3)}>
              {/* Rigid balanced beam */}
              <rect
                x="22"
                y="48"
                width="88"
                height="7.5"
                rx="3.5"
                fill={blockFill}
                stroke={primary}
                strokeWidth="1.75"
              />
              {/* Lever arm ticks */}
              <line x1="34" y1="45" x2="34" y2="58" stroke={T.warm} strokeWidth="1.35" opacity="0.7" />
              <line x1="98" y1="45" x2="98" y2="58" stroke={T.green} strokeWidth="1.35" opacity="0.7" />
              {/* Pivot pin */}
              <circle cx="66" cy="51.8" r="3.4" fill={T.warm} stroke={T.darkFill} strokeWidth="1" />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Left balanced upward force F1 (CW torque) */}
              <line
                x1="34"
                y1="47"
                x2="34"
                y2="24"
                stroke={T.blue}
                strokeWidth="1.75"
                strokeLinecap="round"
                markerEnd={`url(#${arrowPrimary})`}
              />
              {/* Right balanced upward force F2 (CCW torque) */}
              <line
                x1="98"
                y1="47"
                x2="98"
                y2="24"
                stroke={T.green}
                strokeWidth="1.75"
                strokeLinecap="round"
                markerEnd={`url(#${arrowPrimary})`}
              />
              <text x="20" y="27" fill={T.blueSoft} fontSize="7.6" fontFamily="serif" fontStyle="italic">F₁</text>
              <text x="103" y="27" fill={T.greenPale} fontSize="7.6" fontFamily="serif" fontStyle="italic">F₂</text>
              <text x="51" y="84" fill={T.warmSoft} fontSize="7.6" fontFamily="serif">Στ = 0</text>
            </g>
          </>
        )}

        {/* 5.6 Newton's Second Law in Rotational Form */}
        {subtopicId === 'sub-5-6' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Vertical guide & support bracket */}
              <line x1="56" y1="14" x2="56" y2="38" stroke={muted} strokeWidth="1.35" />
              <line x1="42" y1="14" x2="70" y2="14" stroke={muted} strokeWidth="1.75" strokeLinecap="round" />
              {/* Reference dashed radius */}
              <line x1="56" y1="42" x2="80" y2="42" stroke={T.warm} strokeWidth="1.35" strokeDasharray="3 2" />
              <text x="64" y="38.5" fill={T.warmSoft} fontSize="7.4" fontFamily="serif" fontStyle="italic">R</text>
            </g>
            <g style={layerStyle(3.2, 2.3)}>
              {/* Massive rotating pulley / rotor disk */}
              <circle cx="56" cy="42" r="22" fill={blockFill} stroke={primary} strokeWidth="1.75" />
              <circle cx="56" cy="42" r="14" fill="none" stroke={secondary} strokeWidth="1" strokeDasharray="3 2.5" opacity="0.7" />
              {/* Spoke index lines */}
              <line x1="56" y1="22" x2="56" y2="62" stroke={secondary} strokeWidth="1" opacity="0.45" />
              <line x1="36" y1="42" x2="76" y2="42" stroke={secondary} strokeWidth="1" opacity="0.45" />
              {/* Axle pin */}
              <circle cx="56" cy="42" r="3.4" fill={T.warm} stroke={T.darkFill} strokeWidth="1" />
              {/* Cord descending from right rim to hanging mass */}
              <line x1="78" y1="42" x2="78" y2="63" stroke={T.light} strokeWidth="1.75" />
              {/* Hanging mass block */}
              <rect x="70" y="63" width="16" height="14" rx="2.5" fill={blockFill} stroke={T.warm} strokeWidth="1.75" />
              <text x="74.5" y="72.8" fill={T.warmPale} fontSize="7.6" fontFamily="serif" fontStyle="italic">m</text>
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Tangential torque force vector F */}
              <line
                x1="78"
                y1="44"
                x2="78"
                y2="58"
                stroke={T.green}
                strokeWidth="1.75"
                strokeLinecap="round"
                markerEnd={`url(#${arrowPrimary})`}
              />
              {/* Angular acceleration arc alpha */}
              <path
                d="M 41 26 A 22 22 0 0 1 70 25"
                fill="none"
                stroke={T.blue}
                strokeWidth="1.75"
                strokeLinecap="round"
                markerEnd={`url(#${arrowPrimary})`}
              />
              <text x="30" y="21" fill={T.blueSoft} fontSize="8.2" fontFamily="serif" fontStyle="italic">α</text>
              <text x="84" y="54" fill={T.greenPale} fontSize="7.8" fontFamily="serif" fontStyle="italic">T</text>
              <text x="16" y="83" fill={T.warmSoft} fontSize="7.5" fontFamily="serif">α = Στ / I</text>
            </g>
          </>
        )}

        {/* 6.1 Rotational Kinetic Energy */}
        {subtopicId === 'sub-6-1' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Stationary CM reference crosshairs */}
              <line x1="28" y1="44" x2="96" y2="44" stroke={muted} strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
              <line x1="62" y1="14" x2="62" y2="74" stroke={muted} strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
              {/* Pedestal stem */}
              <line x1="62" y1="68" x2="62" y2="80" stroke={muted} strokeWidth="1.75" />
              <line x1="48" y1="80" x2="76" y2="80" stroke={muted} strokeWidth="1.75" strokeLinecap="round" />
            </g>
            <g style={layerStyle(3.2, 2.3)}>
              {/* Outer flywheel and concentric energy rings */}
              <circle cx="62" cy="44" r="23" fill={blockFill} stroke={primary} strokeWidth="1.75" />
              <circle cx="62" cy="44" r="15.5" fill="none" stroke={T.green} strokeWidth="1.35" strokeDasharray="3 2.5" opacity="0.85" />
              <circle cx="62" cy="44" r="8.5" fill="none" stroke={T.blue} strokeWidth="1" opacity="0.7" />
              {/* Stationary CM hub pin */}
              <circle cx="62" cy="44" r="3.4" fill={T.blue} stroke={T.darkFill} strokeWidth="1" />
              {/* Moving outer mass element nodes */}
              <circle cx="85" cy="44" r="2.8" fill={T.warm} />
              <circle cx="39" cy="44" r="2.8" fill={T.warm} />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Opposing tangential rim velocity arrows v = Rω */}
              <line
                x1="85"
                y1="41"
                x2="85"
                y2="24"
                stroke={T.warm}
                strokeWidth="1.75"
                strokeLinecap="round"
                markerEnd={`url(#${arrowPrimary})`}
              />
              <line
                x1="39"
                y1="47"
                x2="39"
                y2="64"
                stroke={T.warm}
                strokeWidth="1.75"
                strokeLinecap="round"
                markerEnd={`url(#${arrowPrimary})`}
              />
              {/* Curved ω spin arc */}
              <path
                d="M 48 24 A 24 24 0 0 1 76 24"
                fill="none"
                stroke={T.green}
                strokeWidth="1.75"
                strokeLinecap="round"
                markerEnd={`url(#${arrowPrimary})`}
              />
              <text x="58" y="16" fill={T.greenSoft} fontSize="8" fontFamily="serif" fontStyle="italic">ω</text>
              <text x="90" y="34" fill={T.warmSoft} fontSize="7.4" fontFamily="serif" fontStyle="italic">v=Rω</text>
              <text x="14" y="83" fill={T.greenPale} fontSize="7.3" fontFamily="serif">K = ½Iω²</text>
            </g>
          </>
        )}

        {/* 6.2 Torque and Work */}
        {subtopicId === 'sub-6-2' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Subtle reference axes for τ(θ) signed area graph on right */}
              <line x1="72" y1="22" x2="72" y2="70" stroke={muted} strokeWidth="1" />
              <line x1="69" y1="52" x2="122" y2="52" stroke={muted} strokeWidth="1" />
              {/* Swept angle sector on left rotor */}
              <path
                d="M 38 46 L 56 46 A 18 18 0 0 0 47 30 Z"
                fill={tint(T.green, 0.22)}
                stroke={tint(T.green, 0.55)}
                strokeWidth="1"
              />
            </g>
            <g style={layerStyle(3.2, 2.4)}>
              {/* Rotating flywheel on left */}
              <circle cx="38" cy="46" r="18" fill={blockFill} stroke={primary} strokeWidth="1.75" />
              <circle cx="38" cy="46" r="11" fill="none" stroke={tint(T.green, 0.4)} strokeWidth="1" strokeDasharray="2.5 2" />
              <line x1="38" y1="46" x2="56" y2="46" stroke={secondary} strokeWidth="1.35" />
              <line x1="38" y1="46" x2="47" y2="30" stroke={T.green} strokeWidth="1.35" />
              <circle cx="38" cy="46" r="3.1" fill={T.blockFill} stroke={T.greenSoft} strokeWidth="1.35" />
              {/* Shaded positive and negative area under τ(θ) curve */}
              <path
                d="M 72 52 L 72 34 Q 88 26 101 52 Z"
                fill={tint(T.green, 0.34)}
                stroke={T.green}
                strokeWidth="1.35"
              />
              <path
                d="M 101 52 Q 110 66 119 60 L 119 52 Z"
                fill={tint(T.red, 0.32)}
                stroke={T.red}
                strokeWidth="1.35"
              />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Curved applied torque arc τ */}
              <path
                d="M 55 36 A 21 21 0 0 0 42 25"
                fill="none"
                stroke={T.warm}
                strokeWidth="1.75"
                strokeLinecap="round"
                markerEnd={`url(#${arrowPrimary})`}
              />
              <text x="53" y="25" fill={T.warmSoft} fontSize="8" fontFamily="serif" fontStyle="italic">τ</text>
              <text x="45" y="42" fill={T.greenSoft} fontSize="7" fontFamily="serif" fontStyle="italic">Δθ</text>
              <text x="66" y="19" fill={T.greenPale} fontSize="7.4" fontFamily="serif" fontStyle="italic">τ(θ)</text>
              <text x="118" y="49" fill={T.secondary} fontSize="7" fontFamily="serif" fontStyle="italic">θ</text>
              <text x="77" y="46" fill={T.greenSoft} fontSize="6.8" fontFamily="serif">+W</text>
              <text x="103" y="61" fill={T.redSoft} fontSize="6.4" fontFamily="serif">−W</text>
              <text x="15" y="83" fill={T.greenPale} fontSize="7.2" fontFamily="serif">W = ∫ τ dθ</text>
            </g>
          </>
        )}

        {/* 6.3 Angular Momentum and Angular Impulse */}
        {subtopicId === 'sub-6-3' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Subtle reference axes for τ(t) impulse graph on right */}
              <line x1="74" y1="22" x2="74" y2="70" stroke={muted} strokeWidth="1" />
              <line x1="70" y1="62" x2="122" y2="62" stroke={muted} strokeWidth="1" />
              {/* Straight-line trajectory & perpendicular lever arm r_perp on left */}
              <line x1="14" y1="54" x2="64" y2="54" stroke={muted} strokeWidth="1" strokeDasharray="2.5 2" />
              <line x1="36" y1="31" x2="36" y2="54" stroke={T.blue} strokeWidth="1" strokeDasharray="2.5 2" />
            </g>
            <g style={layerStyle(3.2, 2.4)}>
              {/* Pivot P and straight-line puck with position vector r */}
              <line x1="36" y1="31" x2="54" y2="54" stroke={T.warm} strokeWidth="1.35" />
              <circle cx="36" cy="31" r="4" fill={T.blockFill} stroke={T.warm} strokeWidth="1.35" />
              <circle cx="54" cy="54" r="4.5" fill={blockFill} stroke={T.blue} strokeWidth="1.35" />
              {/* Triangular angular impulse area under τ(t) on right */}
              <path
                d="M 74 62 L 97 29 L 120 62 Z"
                fill={tint(T.green, 0.34)}
                stroke={T.green}
                strokeWidth="1.35"
              />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Momentum vector p = mv */}
              <line
                x1="58"
                y1="54"
                x2="68"
                y2="54"
                stroke={T.blue}
                strokeWidth="1.75"
                strokeLinecap="round"
                markerEnd={`url(#${arrowPrimary})`}
              />
              {/* Curved L / ω arc around pivot P */}
              <path
                d="M 27 33 A 10 10 0 1 1 39 21"
                fill="none"
                stroke={T.green}
                strokeWidth="1.75"
                strokeLinecap="round"
                markerEnd={`url(#${arrowPrimary})`}
              />
              <text x="27" y="21" fill={T.greenSoft} fontSize="7.4" fontFamily="serif" fontStyle="italic">L</text>
              <text x="46" y="42" fill={T.warmSoft} fontSize="7.2" fontFamily="serif" fontStyle="italic">r</text>
              <text x="23" y="47" fill={T.blueSoft} fontSize="6.6" fontFamily="serif" fontStyle="italic">r⊥</text>
              <text x="69" y="19" fill={T.greenPale} fontSize="7.2" fontFamily="serif" fontStyle="italic">τ(t)</text>
              <text x="118" y="70" fill={T.secondary} fontSize="7" fontFamily="serif" fontStyle="italic">t</text>
              <text x="89" y="55" fill={T.greenSoft} fontSize="6.8" fontFamily="serif">J=ΔL</text>
              <text x="14" y="83" fill={T.greenPale} fontSize="7.1" fontFamily="serif">ΔL = ∫ τ dt</text>
            </g>
          </>
        )}

        {/* 6.4 Conservation of Angular Momentum */}
        {subtopicId === 'sub-6-4' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Vertical spin axis & system boundary dashed ring on left */}
              <line x1="39" y1="16" x2="39" y2="74" stroke={muted} strokeWidth="1.35" strokeDasharray="2.5 2" />
              <ellipse cx="39" cy="48" rx="26" ry="11" fill="none" stroke={T.green} strokeOpacity="0.45" strokeWidth="1.35" strokeDasharray="3 2.5" />
              {/* Qualitative graph axes on right */}
              <line x1="76" y1="22" x2="76" y2="68" stroke={muted} strokeWidth="1" />
              <line x1="76" y1="68" x2="118" y2="68" stroke={muted} strokeWidth="1" />
            </g>
            <g style={layerStyle(3.2, 2.4)}>
              {/* Horizontal nonrigid rotor bar + inward-sliding golden weights */}
              <line x1="17" y1="48" x2="61" y2="48" stroke={T.secondary} strokeWidth="1.75" strokeLinecap="round" />
              <circle cx="39" cy="48" r="5" fill={tint(T.green, 0.28)} stroke={T.green} strokeWidth="1.35" />
              <circle cx="24" cy="48" r="4.5" fill={T.warm} stroke={T.warmSoft} strokeWidth="1.35" />
              <circle cx="54" cy="48" r="4.5" fill={T.warm} stroke={T.warmSoft} strokeWidth="1.35" />
              {/* Flat constant L(t) line & rising ω(t) curve */}
              <line x1="76" y1="36" x2="116" y2="36" stroke={T.green} strokeWidth="1.75" />
              <path d="M 76 58 Q 95 57, 116 26" fill="none" stroke={T.blue} strokeWidth="1.75" strokeLinecap="round" />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Upward L vector along spin axis */}
              <line x1="39" y1="40" x2="39" y2="21" stroke={T.green} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="45" y="25" fill={T.greenSoft} fontSize="7.5" fontFamily="serif" fontStyle="italic">L</text>
              <text x="86" y="32" fill={T.greenSoft} fontSize="6.8" fontFamily="serif">L=const</text>
              <text x="108" y="24" fill={T.blueSoft} fontSize="7.2" fontFamily="serif" fontStyle="italic">ω↑</text>
              <text x="39" y="82" textAnchor="middle" fill={T.greenPale} fontSize="7" fontFamily="serif">I₀ω₀ = I_fω_f</text>
            </g>
          </>
        )}

        {/* 6.5 Rolling */}
        {subtopicId === 'sub-6-5' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Horizontal track & faint cycloid cusp arc */}
              <line x1="12" y1="68" x2="120" y2="68" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              <path d="M 16 68 Q 36 22, 58 68 Q 82 22, 108 68" fill="none" stroke={T.warm} strokeOpacity="0.45" strokeWidth="1.35" strokeDasharray="3 2" />
            </g>
            <g style={layerStyle(3.2, 2.4)}>
              {/* Rolling disk with spokes */}
              <circle cx="58" cy="48" r="19" fill={blockFill} stroke={T.green} strokeWidth="1.75" />
              <line x1="58" y1="29" x2="58" y2="67" stroke={T.greenSoft} strokeWidth="1" strokeOpacity="0.65" />
              <line x1="39" y1="48" x2="77" y2="48" stroke={T.greenSoft} strokeWidth="1" strokeOpacity="0.65" />
              <circle cx="58" cy="67" r="3" fill={T.green} />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Top 2v arrow and center v_cm arrow */}
              <line x1="58" y1="29" x2="94" y2="29" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="58" y1="48" x2="78" y2="48" stroke={T.blue} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="98" y="31" fill={T.warmSoft} fontSize="7" fontFamily="serif" fontStyle="italic">2v</text>
              <text x="82" y="50" fill={T.blueSoft} fontSize="7" fontFamily="serif" fontStyle="italic">v_cm</text>
              <text x="58" y="80" textAnchor="middle" fill={T.greenPale} fontSize="7" fontFamily="serif">v_contact = 0 · v_cm = rω</text>
            </g>
          </>
        )}

        {/* 6.6 Motion of Orbiting Satellites */}
        {subtopicId === 'sub-6-6' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Elliptical orbit path & dashed parabolic escape branch */}
              <ellipse cx="52" cy="46" rx="34" ry="20" fill="none" stroke={T.green} strokeOpacity="0.65" strokeWidth="1.35" />
              <path d="M 86 46 Q 94 22, 118 16" fill="none" stroke={T.warm} strokeWidth="1.35" strokeDasharray="3 2" />
            </g>
            <g style={layerStyle(3.2, 2.4)}>
              {/* Central focal planet M */}
              <circle cx="68" cy="46" r="10.5" fill={`url(#${glowId})`} />
              <circle cx="68" cy="46" r="6.8" fill={tint(T.blue, 0.4)} stroke={T.blueSoft} strokeWidth="1.35" />
              {/* Orbiting satellite at upper left */}
              <circle cx="32" cy="30" r="3.4" fill={T.warm} stroke={T.warmSoft} strokeWidth="1.35" />
              {/* Kepler swept sector shading */}
              <path d="M 68 46 L 86 46 A 34 20 0 0 0 78 32 Z" fill={tint(T.green, 0.25)} />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Gravity F_g vector toward planet & velocity v tangent */}
              <line x1="35" y1="31.5" x2="56" y2="41" stroke={T.red} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="32" y1="30" x2="18" y2="39" stroke={T.blue} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="68" y="48.5" textAnchor="middle" fill={T.bluePale} fontSize="6.8" fontFamily="serif" fontStyle="italic">M</text>
              <text x="15" y="34" fill={T.blueSoft} fontSize="7" fontFamily="serif" fontStyle="italic">v</text>
              <text x="108" y="27" fill={T.warm} fontSize="6.8" fontFamily="serif" fontStyle="italic">v_esc</text>
              <text x="64" y="79" textAnchor="middle" fill={T.greenPale} fontSize="7" fontFamily="serif">E = −GMm/(2r) · E = 0</text>
            </g>
          </>
        )}

        {/* 7.1 Defining Simple Harmonic Motion (SHM) */}
        {subtopicId === 'sub-7-1' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Anchor wall & horizontal track */}
              <rect x="10" y="34" width="5" height="28" rx="1" fill={blockFill} stroke={muted} strokeWidth="1.35" />
              <line x1="14" y1="62" x2="92" y2="62" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              {/* Equilibrium dashed reference line x_eq = 0 */}
              <line x1="48" y1="22" x2="48" y2="68" stroke={primary} strokeWidth="1.35" strokeDasharray="3 2.5" />
              {/* Mini F_x vs Δx linear graph inset on right */}
              <line x1="94" y1="42" x2="124" y2="42" stroke={muted} strokeWidth="1" />
              <line x1="109" y1="25" x2="109" y2="59" stroke={muted} strokeWidth="1" />
              <line x1="97" y1="29" x2="121" y2="55" stroke={primary} strokeWidth="1.75" strokeLinecap="round" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Stretched helical spring zig-zag from wall to displaced block */}
              <path
                d="M15 48 L21 48 L24 41 L29 55 L34 41 L39 55 L44 41 L49 55 L54 41 L59 55 L63 48 L67 48"
                fill="none"
                stroke={secondary}
                strokeWidth="1.35"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {/* Displaced mass block at +Δx */}
              <rect x="67" y="38" width="18" height="20" rx="3" fill={blockFill} stroke={highlight} strokeWidth="1.75" />
              <text x="76" y="51" textAnchor="middle" fill={highlight} fontSize="7.5" fontFamily="serif" fontStyle="italic">m</text>
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Displacement arrow +Δx (emerald, rightward from equilibrium) */}
              <line x1="48" y1="27" x2="73" y2="27" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              {/* Opposing restoring force arrow F_x = -k Δx (rose, leftward) */}
              <line x1="76" y1="17" x2="52" y2="17" stroke={T.red} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="61" y="24.5" textAnchor="middle" fill={primary} fontSize="6.8" fontFamily="serif" fontStyle="italic">+Δx</text>
              <text x="64" y="13.5" textAnchor="middle" fill={T.redSoft} fontSize="7" fontFamily="serif" fontStyle="italic">F_x</text>
              <text x="48" y="77" textAnchor="middle" fill={secondary} fontSize="6.8" fontFamily="serif" fontStyle="italic">x_eq (ΣF=0)</text>
              <text x="109" y="69" textAnchor="middle" fill={highlight} fontSize="6.6" fontFamily="serif">F=−kΔx</text>
            </g>
          </>
        )}

        {/* 7.2 Frequency and Period of SHM */}
        {subtopicId === 'sub-7-2' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Left horizontal spring anchor & track */}
              <rect x="10" y="20" width="4.5" height="22" rx="1" fill={blockFill} stroke={muted} strokeWidth="1.35" />
              <line x1="14" y1="42" x2="62" y2="42" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              {/* Right pendulum pivot beam & vertical plumb */}
              <line x1="74" y1="14" x2="118" y2="14" stroke={muted} strokeWidth="1.75" strokeLinecap="round" />
              <line x1="96" y1="14" x2="96" y2="54" stroke={primary} strokeWidth="1" strokeDasharray="2.5 2.5" />
              {/* Lower sinusoidal period wave baseline */}
              <line x1="14" y1="67" x2="118" y2="67" stroke={muted} strokeWidth="1" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Spring-mass oscillator on left (subtle warm brass coil) */}
              <path
                d="M14.5 31 L19 31 L22 25 L26 37 L30 25 L34 37 L38 25 L41 31 L44 31"
                fill="none"
                stroke={T.warm}
                strokeWidth="1.35"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <rect x="44" y="23" width="14" height="16" rx="2.5" fill={blockFill} stroke={highlight} strokeWidth="1.35" />
              <text x="51" y="33.5" textAnchor="middle" fill={highlight} fontSize="6.8" fontFamily="serif" fontStyle="italic">m</text>

              {/* Simple pendulum displaced by small angle on right */}
              <path
                d="M84 48 A 34 34 0 0 0 108 48"
                fill="none"
                stroke={primary}
                strokeWidth="1"
                strokeDasharray="2 2"
                opacity="0.7"
              />
              <line x1="96" y1="14" x2="108" y2="47" stroke={secondary} strokeWidth="1.35" strokeLinecap="round" />
              <circle cx="108" cy="47" r="5.5" fill={blockFill} stroke={primary} strokeWidth="1.35" />

              {/* One-period sinusoidal wave across bottom */}
              <path
                d="M16 67 Q28 53 40 67 T64 67 T88 67 T112 67"
                fill="none"
                stroke={primary}
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Period T bracket over one full wave cycle */}
              <line x1="16" y1="77" x2="64" y2="77" stroke={T.warm} strokeWidth="1.35" />
              <line x1="16" y1="74" x2="16" y2="80" stroke={T.warm} strokeWidth="1.35" />
              <line x1="64" y1="74" x2="64" y2="80" stroke={T.warm} strokeWidth="1.35" />
              <text x="40" y="84.5" textAnchor="middle" fill={T.warmSoft} fontSize="6.8" fontFamily="serif" fontStyle="italic">T = 2π/ω = 1/f</text>
              <text x="36" y="16" textAnchor="middle" fill={secondary} fontSize="6.5" fontFamily="serif" fontStyle="italic">k</text>
              <text x="109" y="30" fill={secondary} fontSize="6.8" fontFamily="serif" fontStyle="italic">l</text>
              <text x="96" y="84.5" textAnchor="middle" fill={primary} fontSize="6.5" fontFamily="serif">T_s · T_p</text>
            </g>
          </>
        )}

        {/* 7.3 Representing and Analyzing SHM */}
        {subtopicId === 'sub-7-3' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Horizontal zero axes for x(t), v(t), a(t) on left */}
              <line x1="12" y1="24" x2="78" y2="24" stroke={muted} strokeWidth="0.8" />
              <line x1="12" y1="46" x2="78" y2="46" stroke={muted} strokeWidth="0.8" />
              <line x1="12" y1="68" x2="78" y2="68" stroke={muted} strokeWidth="0.8" />
              {/* Vertical T/4 landmark alignment line */}
              <line x1="30" y1="12" x2="30" y2="78" stroke={primary} strokeWidth="1" strokeDasharray="2.5 2.5" opacity="0.7" />
              {/* Resonance curve inset axes on right */}
              <line x1="86" y1="68" x2="122" y2="68" stroke={muted} strokeWidth="1" />
              <line x1="88" y1="22" x2="88" y2="70" stroke={muted} strokeWidth="1" />
              <line x1="104" y1="24" x2="104" y2="68" stroke={T.warm} strokeWidth="1" strokeDasharray="2 2" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* x(t) = A cos(wt) emerald wave */}
              <path
                d="M14 15 C20 15 24 24 30 24 C36 24 40 33 46 33 C52 33 56 24 62 24 C68 24 72 15 76 15"
                fill="none"
                stroke={primary}
                strokeWidth="1.35"
                strokeLinecap="round"
              />
              {/* v(t) = -Aw sin(wt) sky wave */}
              <path
                d="M14 46 C20 46 24 55 30 55 C36 55 40 46 46 46 C52 46 56 37 62 37 C68 37 72 46 76 46"
                fill="none"
                stroke={T.blue}
                strokeWidth="1.35"
                strokeLinecap="round"
              />
              {/* a(t) = -Aw^2 cos(wt) rose wave */}
              <path
                d="M14 77 C20 77 24 68 30 68 C36 68 40 59 46 59 C52 59 56 68 62 68 C68 68 72 77 76 77"
                fill="none"
                stroke={T.red}
                strokeWidth="1.35"
                strokeLinecap="round"
              />
              {/* Resonance peak curve on right */}
              <path
                d="M89 60 Q97 58 101 44 Q104 24 107 44 Q111 60 120 65"
                fill="none"
                stroke={T.warm}
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Aligned T/4 landmark dots: x=0, v=-v_max, a=0 */}
              <circle cx="30" cy="24" r="2.2" fill={primary} />
              <circle cx="30" cy="55" r="2.2" fill={T.blue} />
              <circle cx="30" cy="68" r="2.2" fill={T.red} />
              {/* Resonance peak dot */}
              <circle cx="104" cy="29" r="2.5" fill={T.warm} />
              <text x="8" y="26" textAnchor="end" fill={primary} fontSize="6.6" fontFamily="serif" fontStyle="italic">x</text>
              <text x="8" y="48" textAnchor="end" fill={T.blue} fontSize="6.6" fontFamily="serif" fontStyle="italic">v</text>
              <text x="8" y="70" textAnchor="end" fill={T.red} fontSize="6.6" fontFamily="serif" fontStyle="italic">a</text>
              <text x="104" y="79" textAnchor="middle" fill={T.warmSoft} fontSize="6.4" fontFamily="serif">f_d = f₀</text>
              <text x="45" y="85" textAnchor="middle" fill={highlight} fontSize="6.5" fontFamily="serif">a = −ω²x</text>
            </g>
          </>
        )}

        {/* 7.4 Energy of Simple Harmonic Oscillators */}
        {subtopicId === 'sub-7-4' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Energy well axes on left */}
              <line x1="12" y1="68" x2="84" y2="68" stroke={muted} strokeWidth="1" />
              <line x1="48" y1="16" x2="48" y2="70" stroke={muted} strokeWidth="1" strokeDasharray="2.5 2.5" />
              {/* Constant total energy ceiling E_total = 1/2 k A^2 */}
              <line x1="18" y1="22" x2="78" y2="22" stroke={primary} strokeWidth="1.35" strokeDasharray="3.5 2.5" />
              {/* Mini stacked bar baseline on right */}
              <line x1="90" y1="68" x2="124" y2="68" stroke={muted} strokeWidth="1" />
              <line x1="90" y1="22" x2="124" y2="22" stroke={primary} strokeWidth="1.35" strokeDasharray="3 2" opacity="0.7" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Upward U(x) = 1/2 k x^2 parabola (amber) */}
              <path
                d="M18 22 Q48 114 78 22"
                fill="none"
                stroke={T.warm}
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              {/* Downward K(x) = E - 1/2 k x^2 arch (sky) */}
              <path
                d="M18 68 Q48 -24 78 68"
                fill="none"
                stroke={T.blue}
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              {/* Stacked Energy Bars: U, K, and U+K = E */}
              <rect x="93" y="45" width="7.5" height="23" rx="1.2" fill={T.warm} fillOpacity="0.82" />
              <rect x="103" y="45" width="7.5" height="23" rx="1.2" fill={T.blue} fillOpacity="0.82" />
              <rect x="113" y="45" width="7.5" height="23" rx="1.2" fill={T.warm} fillOpacity="0.82" />
              <rect x="113" y="22" width="7.5" height="23" rx="1.2" fill={T.blue} fillOpacity="0.82" />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Equal-split crossing dots U = K = E/2 at ±A/sqrt(2) */}
              <circle cx="27" cy="45" r="2.6" fill={highlight} stroke={darkFill} strokeWidth="1" />
              <circle cx="69" cy="45" r="2.6" fill={highlight} stroke={darkFill} strokeWidth="1" />
              <text x="18" y="77" textAnchor="middle" fill={muted} fontSize="6.6" fontFamily="serif">−A</text>
              <text x="48" y="77" textAnchor="middle" fill={primary} fontSize="6.6" fontFamily="serif">0</text>
              <text x="78" y="77" textAnchor="middle" fill={muted} fontSize="6.6" fontFamily="serif">+A</text>
              <text x="48" y="15.5" textAnchor="middle" fill={primary} fontSize="6.8" fontFamily="serif">E = U + K = ½kA²</text>
              <text x="96.5" y="77" textAnchor="middle" fill={T.warmSoft} fontSize="6.3" fontFamily="serif" fontStyle="italic">U</text>
              <text x="106.5" y="77" textAnchor="middle" fill={T.blueSoft} fontSize="6.3" fontFamily="serif" fontStyle="italic">K</text>
              <text x="116.5" y="77" textAnchor="middle" fill={primary} fontSize="6.3" fontFamily="serif" fontStyle="italic">E</text>
            </g>
          </>
        )}

        {/* 7.5 Simple and Physical Pendulums */}
        {subtopicId === 'sub-7-5' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Overhead support bar */}
              <line x1="16" y1="14" x2="116" y2="14" stroke={muted} strokeWidth="1.75" strokeLinecap="round" />
              {/* Vertical equilibrium plumb lines */}
              <line x1="40" y1="14" x2="40" y2="74" stroke={muted} strokeWidth="1" strokeDasharray="3 2.5" />
              {/* Torsion suspension wire on right */}
              <line x1="94" y1="14" x2="94" y2="50" stroke={secondary} strokeWidth="1.35" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Pivoted rigid physical rod tilted by θ on left */}
              <path
                d="M36 16 L44 16 L60 66 L52 68 Z"
                fill={blockFill}
                stroke={primary}
                strokeWidth="1.35"
                strokeLinejoin="round"
              />
              {/* Angle arc θ */}
              <path d="M40 32 A18 18 0 0 0 46.5 31" fill="none" stroke={secondary} strokeWidth="1.35" />
              {/* Horizontal torsion disk on right */}
              <ellipse cx="94" cy="54" rx="22" ry="7.5" fill={blockFill} stroke={primary} strokeWidth="1.75" />
              <line x1="94" y1="54" x2="112" y2="57.5" stroke={T.warm} strokeWidth="1.35" strokeLinecap="round" />
              {/* Curved torsion oscillation arrow */}
              <path d="M78 65 Q94 72 110 65" fill="none" stroke={T.blue} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Pivot pin & CM marker + mg gravity vector */}
              <circle cx="40" cy="17" r="2.7" fill={highlight} />
              <circle cx="49" cy="44" r="3" fill={T.warm} />
              <line x1="49" y1="47" x2="49" y2="66" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="53.5" y="45" fill={T.warmSoft} fontSize="6.4" fontFamily="serif">CM</text>
              <text x="53.5" y="65" fill={T.warm} fontSize="6.4" fontFamily="serif" fontStyle="italic">mg</text>
              <text x="45.5" y="29" fill={secondary} fontSize="6.8" fontFamily="serif" fontStyle="italic">θ</text>
              <text x="94" y="80" textAnchor="middle" fill={highlight} fontSize="6.5" fontFamily="serif">Iα = −kΔθ</text>
              <text x="38" y="82" textAnchor="middle" fill={primary} fontSize="6.3" fontFamily="serif">T = 2π√(I/mgd)</text>
            </g>
          </>
        )}

        {/* 8.1 Electric Charge & Coulomb Force */}
        {subtopicId === 'sub-8-1' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              <line x1="34" y1="46" x2="98" y2="46" stroke={muted} strokeWidth="1.35" strokeDasharray="3 3" />
              <text x="64" y="61" fill={secondary} fontSize="8.5" fontFamily="serif" fontStyle="italic">r</text>
            </g>
            <g style={layerStyle(3.2, 2.4)}>
              {/* Positive charge q1 (subtle soft coral polarity accent) */}
              <circle cx="34" cy="46" r="11" fill={blockFill} stroke={T.red} strokeWidth="1.75" />
              <path d="M30 46 H38 M34 42 V50" stroke={T.redSoft} strokeWidth="1.75" strokeLinecap="round" />
              {/* Negative charge q2 */}
              <circle cx="98" cy="46" r="11" fill={blockFill} stroke={secondary} strokeWidth="1.75" />
              <path d="M94 46 H102" stroke={secondary} strokeWidth="1.75" strokeLinecap="round" />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              <circle cx="34" cy="46" r="14" fill={`url(#${glowId})`} />
              {/* Attractive Coulomb force vectors */}
              <line x1="47" y1="46" x2="61" y2="46" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="85" y1="46" x2="71" y2="46" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="58" y="35" fill={highlight} fontSize="8" fontFamily="serif" fontStyle="italic">F_E</text>
            </g>
          </>
        )}

        {/* 8.2 Conservation of Charge & Charging */}
        {subtopicId === 'sub-8-2' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Ground symbol under right sphere */}
              <line x1="94" y1="62" x2="94" y2="73" stroke={muted} strokeWidth="1.35" />
              <line x1="85" y1="73" x2="103" y2="73" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              <line x1="88.5" y1="77" x2="99.5" y2="77" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              <line x1="92" y1="81" x2="96" y2="81" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              <circle cx="38" cy="44" r="16" fill={blockFill} stroke={secondary} strokeWidth="1.35" />
              <circle cx="94" cy="44" r="16" fill={blockFill} stroke={primary} strokeWidth="1.35" />
              {/* Polarized signs */}
              <text x="33.5" y="47.5" fill={secondary} fontSize="11" fontFamily="monospace">−</text>
              <text x="86" y="47.5" fill={highlight} fontSize="10" fontFamily="monospace">+</text>
              <text x="97" y="47.5" fill={secondary} fontSize="10" fontFamily="monospace">−</text>
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Electron transfer arc (subtle warm copper accent) */}
              <path d="M44 25 Q 66 10 86 24" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowWarm})`} />
              <circle cx="65" cy="18" r="8" fill={`url(#${glowId})`} />
              <text x="61" y="14" fill={T.warmSoft} fontSize="8" fontFamily="serif" fontStyle="italic">e⁻</text>
            </g>
          </>
        )}

        {/* 8.3 Electric Fields & Lorentz Dynamics */}
        {subtopicId === 'sub-8-3' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Dipole field arcs */}
              <path d="M30 46 C44 16, 88 16, 102 46" stroke={muted} strokeWidth="1.35" />
              <path d="M30 46 C44 76, 88 76, 102 46" stroke={muted} strokeWidth="1.35" />
              <path d="M30 46 C50 30, 82 30, 102 46" stroke={primary} strokeOpacity="0.65" strokeWidth="1.35" />
              <path d="M30 46 C50 62, 82 62, 102 46" stroke={primary} strokeOpacity="0.65" strokeWidth="1.35" />
              <line x1="30" y1="46" x2="102" y2="46" stroke={muted} strokeWidth="1" strokeDasharray="3 3" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              <circle cx="28" cy="46" r="7.5" fill={blockFill} stroke={T.red} strokeWidth="1.5" />
              <path d="M25 46 H31 M28 43 V49" stroke={T.redSoft} strokeWidth="1.35" strokeLinecap="round" />
              <circle cx="104" cy="46" r="7.5" fill={blockFill} stroke={secondary} strokeWidth="1.35" />
              <path d="M101 46 H107" stroke={secondary} strokeWidth="1.35" strokeLinecap="round" />
            </g>
            <g style={layerStyle(6.6, 4.8)}>
              {/* Glowing test charge + tangent E vector */}
              <circle cx="66" cy="34" r="10.5" fill={`url(#${glowId})`} />
              <line x1="66" y1="34" x2="84" y2="34" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <circle cx="66" cy="34" r="3.4" fill={T.warm} stroke={darkFill} strokeWidth="1.35" />
              <text x="74" y="29" fill={highlight} fontSize="8" fontFamily="serif" fontStyle="italic">E</text>
            </g>
          </>
        )}

        {/* 8.4 Electric Fields of Charge Distributions */}
        {subtopicId === 'sub-8-4' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Central axis */}
              <line x1="16" y1="46" x2="116" y2="46" stroke={muted} strokeWidth="1.35" strokeDasharray="3 3" />
              {/* Differential rays from top & bottom of ring */}
              <line x1="36" y1="18" x2="88" y2="46" stroke={muted} strokeWidth="1" strokeDasharray="2.5 2.5" />
              <line x1="36" y1="74" x2="88" y2="46" stroke={muted} strokeWidth="1" strokeDasharray="2.5 2.5" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Charged ring seen in perspective */}
              <ellipse cx="36" cy="46" rx="10" ry="28" fill={blockFill} fillOpacity="0.4" stroke={secondary} strokeWidth="1.75" />
              {/* Highlighted dq element (subtle warm copper accent) */}
              <circle cx="36" cy="18" r="3.6" fill={T.warm} />
              <text x="20" y="16" fill={T.warmSoft} fontSize="8" fontFamily="serif" fontStyle="italic">dq</text>
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Resultant axial electric field E at point P */}
              <circle cx="88" cy="46" r="10" fill={`url(#${glowId})`} />
              <line x1="88" y1="46" x2="114" y2="46" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="88" y1="46" x2="104" y2="55" stroke={secondary} strokeWidth="1.35" strokeDasharray="2 2" />
              <line x1="88" y1="46" x2="104" y2="37" stroke={secondary} strokeWidth="1.35" strokeDasharray="2 2" />
              <circle cx="88" cy="46" r="3" fill={highlight} />
              <text x="106" y="40" fill={highlight} fontSize="8.5" fontFamily="serif" fontStyle="italic">E</text>
            </g>
          </>
        )}

        {/* 8.5 Electric Flux & Surface Integrals */}
        {subtopicId === 'sub-8-5' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Parallel E field lines entering left */}
              <line x1="12" y1="30" x2="48" y2="30" stroke={muted} strokeWidth="1.35" />
              <line x1="12" y1="46" x2="54" y2="46" stroke={muted} strokeWidth="1.35" />
              <line x1="12" y1="62" x2="44" y2="62" stroke={muted} strokeWidth="1.35" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Tilted translucent area patch */}
              <polygon
                points="48,18 82,28 72,72 38,62"
                fill={primary}
                fillOpacity="0.14"
                stroke={primary}
                strokeWidth="1.75"
                strokeLinejoin="round"
              />
              {/* Emerging field arrows */}
              <line x1="68" y1="30" x2="112" y2="30" stroke={secondary} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowSecondary})`} />
              <line x1="64" y1="46" x2="114" y2="46" stroke={secondary} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowSecondary})`} />
              <line x1="60" y1="62" x2="108" y2="62" stroke={secondary} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowSecondary})`} />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Outward normal vector dA (subtle warm copper accent) */}
              <circle cx="60" cy="45" r="9.5" fill={`url(#${glowId})`} />
              <line x1="60" y1="45" x2="96" y2="27" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowWarm})`} />
              <circle cx="60" cy="45" r="2.8" fill={T.warmSoft} />
              <text x="95" y="23" fill={T.warmSoft} fontSize="8" fontFamily="serif" fontStyle="italic">dA</text>
            </g>
          </>
        )}

        {/* 8.6 Gauss's Law & Symmetry */}
        {subtopicId === 'sub-8-6' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Dashed spherical Gaussian surface */}
              <circle cx="66" cy="44" r="29" fill={primary} fillOpacity="0.06" stroke={primary} strokeWidth="1.35" strokeDasharray="4 3" />
              <ellipse cx="66" cy="44" rx="29" ry="9" stroke={primary} strokeOpacity="0.35" strokeWidth="1" strokeDasharray="3 3" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Radial E arrows piercing Gaussian sphere */}
              <line x1="66" y1="24" x2="66" y2="8" stroke={primary} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="66" y1="64" x2="66" y2="80" stroke={primary} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="46" y1="44" x2="28" y2="44" stroke={primary} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="86" y1="44" x2="104" y2="44" stroke={primary} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="80" y1="30" x2="92" y2="18" stroke={secondary} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowSecondary})`} />
              <line x1="52" y1="58" x2="40" y2="70" stroke={secondary} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowSecondary})`} />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Enclosed central charge Q_enc (subtle soft coral accent) */}
              <circle cx="66" cy="44" r="12" fill={`url(#${glowId})`} />
              <circle cx="66" cy="44" r="7" fill={blockFill} stroke={T.red} strokeWidth="1.75" />
              <path d="M63 44 H69 M66 41 V47" stroke={T.redSoft} strokeWidth="1.35" strokeLinecap="round" />
            </g>
          </>
        )}

        {/* 9.1 Electric Potential Energy */}
        {subtopicId === 'sub-9-1' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Axes & U_E = 0 reference line */}
              <line x1="20" y1="45" x2="114" y2="45" stroke={muted} strokeWidth="1.35" strokeDasharray="3 2.5" />
              <line x1="26" y1="12" x2="26" y2="78" stroke={muted} strokeWidth="1.35" />
              <text x="109" y="42" fill={muted} fontSize="7.5" fontFamily="serif" fontStyle="italic">r</text>
              <text x="15" y="18" fill={muted} fontSize="7.5" fontFamily="serif" fontStyle="italic">U</text>
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Repulsive +U_E(r) = +k q1 q2 / r curve (subtle warm copper accent) */}
              <path
                d="M32 15 Q42 36 108 42"
                fill="none"
                stroke={T.warm}
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              {/* Attractive -U_E(r) = -k |q1 q2| / r curve */}
              <path
                d="M32 75 Q42 54 108 48"
                fill="none"
                stroke={primary}
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              {/* Separation brace between q1 and q2 */}
              <line x1="56" y1="24" x2="90" y2="24" stroke={secondary} strokeWidth="1.35" strokeDasharray="2.5 2" />
              <text x="71" y="20" fill={secondary} fontSize="7.5" fontFamily="serif" fontStyle="italic">r</text>
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Interacting point charges q1 (+) and q2 (+) */}
              <circle cx="52" cy="24" r="9.5" fill={`url(#${glowId})`} />
              <circle cx="52" cy="24" r="5.2" fill={blockFill} stroke={T.warm} strokeWidth="1.35" />
              <path d="M50 24 H54 M52 22 V26" stroke={T.warmSoft} strokeWidth="1.35" strokeLinecap="round" />
              <circle cx="94" cy="24" r="5.2" fill={blockFill} stroke={primary} strokeWidth="1.35" />
              <path d="M92 24 H96 M94 22 V26" stroke={primary} strokeWidth="1.35" strokeLinecap="round" />
              <text x="97" y="64" fill={primary} fontSize="7" fontFamily="serif" fontStyle="italic">−U</text>
              <text x="97" y="34" fill={T.warmSoft} fontSize="7" fontFamily="serif" fontStyle="italic">+U</text>
            </g>
          </>
        )}

        {/* 9.2 Electric Potential: Concentric Isolines & Perpendicular E-Field */}
        {subtopicId === 'sub-9-2' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Outer equipotential isolines (dashed V = const rings) */}
              <circle cx="52" cy="45" r="33" fill="none" stroke={muted} strokeWidth="1.35" strokeDasharray="3.5 2.5" />
              <circle cx="52" cy="45" r="22" fill="none" stroke={secondary} strokeWidth="1.35" strokeDasharray="3 2.2" />
              <circle cx="52" cy="45" r="12.5" fill="none" stroke={T.warm} strokeWidth="1.35" strokeDasharray="2.5 2" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Perpendicular E field arrows pointing outward toward lower V */}
              <line x1="65" y1="45" x2="96" y2="45" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="52" y1="32" x2="52" y2="12" stroke={primary} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="52" y1="58" x2="52" y2="78" stroke={primary} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="39" y1="45" x2="18" y2="45" stroke={primary} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Central positive source charge +Q (subtle warm copper core) */}
              <circle cx="52" cy="45" r="10.5" fill={`url(#${glowId})`} />
              <circle cx="52" cy="45" r="5.4" fill={blockFill} stroke={T.warm} strokeWidth="1.35" />
              <path d="M50 45 H54 M52 43 V47" stroke={T.warmSoft} strokeWidth="1.35" strokeLinecap="round" />
              {/* V1 > V2 and E labels */}
              <text x="89" y="25" fill={highlight} fontSize="7.2" fontFamily="serif" fontStyle="italic">V₁ &gt; V₂</text>
              <text x="98" y="42" fill={primary} fontSize="7.8" fontFamily="serif" fontStyle="italic">E</text>
              <text x="88" y="69" fill={secondary} fontSize="6.8" fontFamily="serif" fontStyle="italic">E ⊥ iso</text>
            </g>
          </>
        )}

        {/* 9.3 Conservation of Electric Energy: Parallel-Plate Accelerator & Energy Bars */}
        {subtopicId === 'sub-9-3' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Left high-potential plate (+V, subtle warm copper) & right low-potential plate (0 V) */}
              <rect x="16" y="16" width="5" height="58" rx="1.5" fill={blockFill} stroke={T.warm} strokeWidth="1.5" />
              <rect x="74" y="16" width="5" height="58" rx="1.5" fill={blockFill} stroke={muted} strokeWidth="1.35" />
              {/* Equipotential dashed lines between plates */}
              <line x1="36" y1="20" x2="36" y2="70" stroke={muted} strokeWidth="1" strokeDasharray="2.5 2.5" />
              <line x1="56" y1="20" x2="56" y2="70" stroke={muted} strokeWidth="1" strokeDasharray="2.5 2.5" />
              {/* Constant E_tot dashed bar baseline on right */}
              <line x1="88" y1="24" x2="118" y2="24" stroke={highlight} strokeWidth="1" strokeDasharray="2.5 2" />
              <line x1="88" y1="70" x2="118" y2="70" stroke={muted} strokeWidth="1" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Accelerating particle path + velocity vector */}
              <line x1="25" y1="45" x2="66" y2="45" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              {/* Complementary U_E (warm copper) and K (periwinkle) energy conservation bars */}
              <rect x="91" y="48" width="9" height="22" rx="1.5" fill={tint(T.warm, 0.3)} stroke={T.warm} strokeWidth="1.35" />
              <rect x="104" y="34" width="9" height="36" rx="1.5" fill={primary} fillOpacity="0.35" stroke={primary} strokeWidth="1.35" />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Glowing accelerated charge +q */}
              <circle cx="42" cy="45" r="9.5" fill={`url(#${glowId})`} />
              <circle cx="42" cy="45" r="4.8" fill={blockFill} stroke={T.warm} strokeWidth="1.35" />
              <path d="M40 45 H44 M42 43 V47" stroke={T.warmSoft} strokeWidth="1.35" strokeLinecap="round" />
              {/* Crisp physics notation labels */}
              <text x="14" y="13" fill={T.warmSoft} fontSize="6.8" fontFamily="serif" fontStyle="italic">+V</text>
              <text x="72" y="13" fill={secondary} fontSize="6.8" fontFamily="serif" fontStyle="italic">0V</text>
              <text x="53" y="39" fill={primary} fontSize="7.4" fontFamily="serif" fontStyle="italic">v</text>
              <text x="92" y="80" fill={T.warmSoft} fontSize="6.6" fontFamily="serif" fontStyle="italic">U</text>
              <text x="106" y="80" fill={primary} fontSize="6.6" fontFamily="serif" fontStyle="italic">K</text>
              <text x="96" y="20" fill={highlight} fontSize="6.6" fontFamily="serif" fontStyle="italic">E</text>
            </g>
          </>
        )}

        {/* 10.1 Electrostatics with Conductors: Surface Charges, E_in = 0 & E ⊥ Surface */}
        {subtopicId === 'sub-10-1' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Outer equipotential dashed ring */}
              <circle cx="64" cy="45" r="34" fill="none" stroke={muted} strokeWidth="1" strokeDasharray="3 3" />
              {/* Conducting metal shell ring & E=0 interior */}
              <circle cx="64" cy="45" r="22" fill={blockFill} stroke={secondary} strokeWidth="2.4" />
              <circle cx="64" cy="45" r="15" fill={darkFill} stroke={muted} strokeWidth="1" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Perpendicular normal outward E field arrows around conductor */}
              <line x1="88" y1="45" x2="108" y2="45" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="40" y1="45" x2="20" y2="45" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="64" y1="21" x2="64" y2="8" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="64" y1="69" x2="64" y2="82" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="81" y1="28" x2="94" y2="15" stroke={primary} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="47" y1="62" x2="34" y2="75" stroke={primary} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Surface excess charge markers residing strictly on outer surface (subtle warm copper beads) */}
              {[0, 60, 120, 180, 240, 300].map(deg => {
                const rad = (deg * Math.PI) / 180;
                const sx = 64 + Math.cos(rad) * 22;
                const sy = 45 + Math.sin(rad) * 22;
                return (
                  <g key={deg}>
                    <circle cx={sx} cy={sy} r="3.4" fill={T.warm} />
                    <path
                      d={`M${sx - 1.5} ${sy} H${sx + 1.5} M${sx} ${sy - 1.5} V${sy + 1.5}`}
                      stroke={darkFill}
                      strokeWidth="1"
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}
              {/* Crisp physics labels */}
              <text x="53.5" y="47.5" fill={secondary} fontSize="7.4" fontFamily="serif" fontStyle="italic">E=0</text>
              <text x="95" y="38" fill={primary} fontSize="7.2" fontFamily="serif" fontStyle="italic">E⊥</text>
              <text x="92" y="75" fill={highlight} fontSize="6.6" fontFamily="serif" fontStyle="italic">V=const</text>
            </g>
          </>
        )}

        {/* 10.2 Redistribution of Charge Between Conductors: Equipotential Spheres, Wire & Earth Ground */}
        {subtopicId === 'sub-10-2' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Connecting conducting wire arch between unequal spheres */}
              <path
                d="M36 27 Q62 10 88 33"
                fill="none"
                stroke={secondary}
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              {/* Ground lead down from right sphere to 3-bar IEC Earth symbol */}
              <path
                d="M88 57 V69"
                fill="none"
                stroke={muted}
                strokeWidth="1.35"
                strokeDasharray="2.5 2"
                strokeLinecap="round"
              />
              <line x1="79" y1="69" x2="97" y2="69" stroke={secondary} strokeWidth="1.75" strokeLinecap="round" />
              <line x1="82.5" y1="73.5" x2="93.5" y2="73.5" stroke={secondary} strokeWidth="1.35" strokeLinecap="round" />
              <line x1="85.5" y1="78" x2="90.5" y2="78" stroke={secondary} strokeWidth="1.35" strokeLinecap="round" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Left larger sphere R1 and right smaller sphere R2 */}
              <circle cx="36" cy="45" r="18" fill={blockFill} stroke={primary} strokeWidth="1.75" />
              <circle cx="88" cy="45" r="12" fill={blockFill} stroke={highlight} strokeWidth="1.75" />
              {/* Charge transfer direction arrow along the wire (subtle warm copper) */}
              <path
                d="M52 21 L72 22.5"
                fill="none"
                stroke={T.warm}
                strokeWidth="1.75"
                strokeLinecap="round"
                markerEnd={`url(#${arrowWarm})`}
              />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Surface charge markers on R1 and R2 */}
              {[
                { cx: 24, cy: 36 },
                { cx: 24, cy: 54 },
                { cx: 48, cy: 36 },
                { cx: 48, cy: 54 },
                { cx: 88, cy: 35.5 },
                { cx: 97, cy: 45 },
              ].map((pt, idx) => (
                <g key={idx}>
                  <circle cx={pt.cx} cy={pt.cy} r="2.9" fill={T.warm} />
                  <path
                    d={`M${pt.cx - 1.3} ${pt.cy} H${pt.cx + 1.3} M${pt.cx} ${pt.cy - 1.3} V${pt.cy + 1.3}`}
                    stroke={darkFill}
                    strokeWidth="1"
                    strokeLinecap="round"
                  />
                </g>
              ))}
              <text x="30" y="47.5" fill={primary} fontSize="7.4" fontFamily="serif" fontStyle="italic">R₁</text>
              <text x="82.5" y="47.5" fill={highlight} fontSize="7.2" fontFamily="serif" fontStyle="italic">R₂</text>
              <text x="48.5" y="13.5" fill={primary} fontSize="6.7" fontFamily="serif" fontStyle="italic">V₁ = V₂</text>
              <text x="100" y="75.5" fill={secondary} fontSize="6.6" fontFamily="serif" fontStyle="italic">V=0</text>
            </g>
          </>
        )}

        {/* 10.3 Capacitors: Parallel Plates (±Q), Uniform Electric Field, Dielectric & Separation d */}
        {subtopicId === 'sub-10-3' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Subtle dielectric slab region between plates */}
              <rect
                x="24"
                y="29"
                width="64"
                height="30"
                rx="3"
                fill={blockFill}
                stroke={muted}
                strokeWidth="1"
                strokeDasharray="2.5 2"
                opacity="0.78"
              />
              {/* Edge fringing field arcs */}
              <path
                d="M21 29 Q13 44 21 59"
                fill="none"
                stroke={muted}
                strokeWidth="1"
                strokeDasharray="2 2"
                strokeLinecap="round"
              />
              <path
                d="M91 29 Q99 44 91 59"
                fill="none"
                stroke={muted}
                strokeWidth="1"
                strokeDasharray="2 2"
                strokeLinecap="round"
              />
              {/* Plate separation dimension bracket d */}
              <path
                d="M104 26 H108 V62 H104"
                fill="none"
                stroke={secondary}
                strokeWidth="1.35"
                strokeLinecap="round"
              />
              {/* Top & bottom terminal leads */}
              <line x1="56" y1="10" x2="56" y2="23" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              <line x1="56" y1="65" x2="56" y2="78" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Top (+Q, subtle soft coral) and bottom (-Q, periwinkle) conducting plates */}
              <rect x="20" y="22.5" width="72" height="5" rx="2" fill={blockFill} stroke={T.red} strokeWidth="1.75" />
              <rect x="20" y="60.5" width="72" height="5" rx="2" fill={blockFill} stroke={primary} strokeWidth="1.75" />
              {/* Uniform vertical electric field arrows from +Q to -Q */}
              {[34, 56, 78].map((xPos) => (
                <line
                  key={xPos}
                  x1={xPos}
                  y1="32"
                  x2={xPos}
                  y2="54.5"
                  stroke={primary}
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  markerEnd={`url(#${arrowPrimary})`}
                />
              ))}
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* + charge markers on top plate */}
              {[29, 47, 65, 83].map((cx) => (
                <g key={`p-${cx}`}>
                  <circle cx={cx} cy="25" r="2.7" fill={T.red} />
                  <path
                    d={`M${cx - 1.2} 25 H${cx + 1.2} M${cx} 23.8 V26.2`}
                    stroke={darkFill}
                    strokeWidth="1"
                    strokeLinecap="round"
                  />
                </g>
              ))}
              {/* - charge markers on bottom plate */}
              {[29, 47, 65, 83].map((cx) => (
                <g key={`n-${cx}`}>
                  <circle cx={cx} cy="63" r="2.7" fill={primary} />
                  <path
                    d={`M${cx - 1.2} 63 H${cx + 1.2}`}
                    stroke={darkFill}
                    strokeWidth="1"
                    strokeLinecap="round"
                  />
                </g>
              ))}
              <text x="64" y="16.5" fill={T.redSoft} fontSize="7.2" fontFamily="serif" fontStyle="italic">+Q</text>
              <text x="64" y="76" fill={primary} fontSize="7.2" fontFamily="serif" fontStyle="italic">−Q</text>
              <text x="60.5" y="46.5" fill={primary} fontSize="7.4" fontFamily="serif" fontStyle="italic">E</text>
              <text x="111.5" y="46.5" fill={secondary} fontSize="7.3" fontFamily="serif" fontStyle="italic">d</text>
            </g>
          </>
        )}

        {/* 10.4 Dielectrics */}
        {subtopicId === 'sub-10-4' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Terminal leads */}
              <line x1="60" y1="7" x2="60" y2="19" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              <line x1="60" y1="69" x2="60" y2="81" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              {/* Inserted dielectric slab */}
              <rect
                x="24"
                y="27"
                width="72"
                height="34"
                rx="3.5"
                fill={primary}
                fillOpacity="0.14"
                stroke={secondary}
                strokeWidth="1.35"
                strokeDasharray="3 2"
              />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Top (+Q) and bottom (-Q) conducting plates */}
              <rect x="18" y="18.5" width="84" height="5" rx="2" fill={blockFill} stroke={highlight} strokeWidth="1.75" />
              <rect x="18" y="64.5" width="84" height="5" rx="2" fill={blockFill} stroke={primary} strokeWidth="1.75" />
              {/* External downward E₀ arrow on left */}
              <line
                x1="31"
                y1="30"
                x2="31"
                y2="56"
                stroke={primary}
                strokeWidth="1.75"
                strokeLinecap="round"
                markerEnd={`url(#${arrowPrimary})`}
              />
              {/* Opposing upward induced field E_ind arrow on right (subtle warm copper) */}
              <line
                x1="89"
                y1="56"
                x2="89"
                y2="34"
                stroke={T.warm}
                strokeWidth="1.75"
                strokeLinecap="round"
                markerEnd={`url(#${arrowWarm})`}
              />
              {/* Aligned bound molecular dipoles inside slab (- facing up, + facing down) */}
              {[48, 60, 72].map((dx) => (
                <g key={dx}>
                  <line x1={dx} y1="35" x2={dx} y2="53" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
                  <circle cx={dx} cy="34" r="3.1" fill={primary} />
                  <circle cx={dx} cy="54" r="3.1" fill={T.warm} />
                </g>
              ))}
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              <text x="67" y="14.5" fill={highlight} fontSize="7.2" fontFamily="serif" fontStyle="italic">+Q</text>
              <text x="67" y="79" fill={primary} fontSize="7.2" fontFamily="serif" fontStyle="italic">−Q</text>
              <text x="15" y="46.5" fill={primary} fontSize="7" fontFamily="serif" fontStyle="italic">E₀</text>
              <text x="95" y="46.5" fill={T.warmSoft} fontSize="6.8" fontFamily="serif" fontStyle="italic">E_ind</text>
              <text x="103" y="32" fill={secondary} fontSize="7.8" fontFamily="serif" fontStyle="italic">κ</text>
            </g>
          </>
        )}

        {/* 11.1 Electric Current */}
        {subtopicId === 'sub-11-1' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Cylindrical wire body */}
              <rect
                x="18"
                y="26"
                width="84"
                height="36"
                rx="3"
                fill={primary}
                fillOpacity="0.13"
                stroke={secondary}
                strokeWidth="1.35"
              />
              {/* Central cross-sectional area A slice */}
              <ellipse
                cx="60"
                cy="44"
                rx="6.5"
                ry="18"
                fill={primary}
                fillOpacity="0.18"
                stroke={highlight}
                strokeWidth="1.35"
                strokeDasharray="3 2"
              />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Wire end caps */}
              <ellipse cx="18" cy="44" rx="5.5" ry="18" fill={blockFill} stroke={secondary} strokeWidth="1.75" />
              <ellipse cx="102" cy="44" rx="5.5" ry="18" fill={blockFill} stroke={secondary} strokeWidth="1.75" />
              {/* Conventional current I & internal E field pointing right (subtle warm copper) */}
              <line
                x1="28"
                y1="15"
                x2="92"
                y2="15"
                stroke={T.warm}
                strokeWidth="1.75"
                strokeLinecap="round"
                markerEnd={`url(#${arrowWarm})`}
              />
              {/* Drifting electrons (e-) inside conductor */}
              {[
                { x: 37, y: 37 },
                { x: 60, y: 47 },
                { x: 82, y: 39 },
              ].map((e, idx) => (
                <g key={idx}>
                  <circle cx={e.x} cy={e.y} r="4.2" fill={primary} stroke={darkFill} strokeWidth="1" />
                  <line x1={e.x - 2} y1={e.y} x2={e.x + 2} y2={e.y} stroke={darkFill} strokeWidth="1.35" strokeLinecap="round" />
                </g>
              ))}
              {/* Electron drift velocity v_d arrow pointing left */}
              <line
                x1="86"
                y1="73"
                x2="34"
                y2="73"
                stroke={primary}
                strokeWidth="1.75"
                strokeLinecap="round"
                markerEnd={`url(#${arrowPrimary})`}
              />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              <text x="53" y="10.5" fill={T.warmSoft} fontSize="7.4" fontFamily="serif" fontStyle="italic">I, E</text>
              <text x="67.5" y="34" fill={secondary} fontSize="7.2" fontFamily="serif" fontStyle="italic">A</text>
              <text x="55" y="83.5" fill={primary} fontSize="7.3" fontFamily="serif" fontStyle="italic">v_d (e⁻)</text>
            </g>
          </>
        )}

        {/* 11.2 Simple Circuits */}
        {subtopicId === 'sub-11-2' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Outer closed electrical loop */}
              <path
                d="M22 36 V20 H102 V68 H22 V52"
                fill="none"
                stroke={muted}
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Soft glow halo around lightbulb */}
              <circle cx="102" cy="44" r="14" fill={`url(#${glowId})`} />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Official CED Battery plates on left */}
              <line x1="14" y1="36" x2="30" y2="36" stroke={primary} strokeWidth="1.75" strokeLinecap="round" />
              <line x1="18" y1="42" x2="26" y2="42" stroke={secondary} strokeWidth="2.6" strokeLinecap="round" />
              <line x1="14" y1="47" x2="30" y2="47" stroke={primary} strokeWidth="1.75" strokeLinecap="round" />
              <line x1="18" y1="52" x2="26" y2="52" stroke={secondary} strokeWidth="2.6" strokeLinecap="round" />
              {/* Knife switch on top-left */}
              <rect x="38" y="16" width="22" height="8" fill={darkFill} />
              <circle cx="40" cy="20" r="2" fill={secondary} />
              <circle cx="58" cy="20" r="2" fill={secondary} />
              <line x1="40" y1="20" x2="57" y2="14" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" />
              {/* Official CED Lightbulb on right (warm copper filament accent) */}
              <circle cx="102" cy="44" r="9.5" fill={blockFill} stroke={highlight} strokeWidth="1.75" />
              <path d="M97 48 C97 38, 107 38, 107 48" fill="none" stroke={T.warm} strokeWidth="1.45" />
              {/* Ammeter circle (A) on bottom rail */}
              <circle cx="62" cy="68" r="8.5" fill={blockFill} stroke={primary} strokeWidth="1.75" />
              <text x="62" y="71" textAnchor="middle" fill={highlight} fontSize="8.5" fontWeight="700" fontFamily="sans-serif">
                A
              </text>
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Clockwise conventional current I arrow */}
              <line
                x1="68"
                y1="20"
                x2="90"
                y2="20"
                stroke={primary}
                strokeWidth="1.75"
                strokeLinecap="round"
                markerEnd={`url(#${arrowPrimary})`}
              />
              <text x="77" y="13.5" fill={highlight} fontSize="7.6" fontFamily="serif" fontStyle="italic">I</text>
              <text x="8" y="37" fill={highlight} fontSize="7.2" fontWeight="700">+</text>
              <text x="9" y="55" fill={secondary} fontSize="7.5" fontWeight="700">−</text>
            </g>
          </>
        )}

        {/* 11.3 Resistance, Resistivity, and Ohm's Law */}
        {subtopicId === 'sub-11-3' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Cylindrical resistor body */}
              <rect
                x="14"
                y="26"
                width="54"
                height="28"
                rx="3"
                fill={primary}
                fillOpacity="0.16"
                stroke={secondary}
                strokeWidth="1.35"
              />
              {/* Mini I vs ΔV graph box on right */}
              <line x1="78" y1="68" x2="112" y2="68" stroke={muted} strokeWidth="1.35" />
              <line x1="78" y1="68" x2="78" y2="20" stroke={muted} strokeWidth="1.35" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Cylinder end caps */}
              <ellipse cx="14" cy="40" rx="4.5" ry="14" fill={blockFill} stroke={secondary} strokeWidth="1.35" />
              <ellipse cx="68" cy="40" rx="4.5" ry="14" fill={primary} fillOpacity="0.28" stroke={highlight} strokeWidth="1.75" />
              {/* Length caliper line below cylinder */}
              <line x1="14" y1="63" x2="68" y2="63" stroke={primary} strokeWidth="1.35" strokeLinecap="round" />
              <line x1="14" y1="59" x2="14" y2="67" stroke={primary} strokeWidth="1.35" />
              <line x1="68" y1="59" x2="68" y2="67" stroke={primary} strokeWidth="1.35" />
              {/* Ohmic straight line + non-ohmic dashed curve (subtle warm copper accent) */}
              <line x1="78" y1="68" x2="109" y2="26" stroke={highlight} strokeWidth="1.75" strokeLinecap="round" />
              <path d="M78 68 Q94 42, 110 39" fill="none" stroke={T.warm} strokeWidth="1.45" strokeDasharray="3 2" />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              <text x="38" y="42.5" textAnchor="middle" fill={highlight} fontSize="8" fontFamily="serif" fontStyle="italic">ρ(ℓ)</text>
              <text x="68" y="21" textAnchor="middle" fill={secondary} fontSize="7.4" fontFamily="serif" fontStyle="italic">A</text>
              <text x="41" y="75" textAnchor="middle" fill={primary} fontSize="7.6" fontFamily="serif" fontStyle="italic">ℓ</text>
              <text x="78" y="16" textAnchor="middle" fill={highlight} fontSize="7.2" fontFamily="serif" fontStyle="italic">I</text>
              <text x="108" y="77" textAnchor="middle" fill={secondary} fontSize="7" fontFamily="serif" fontStyle="italic">ΔV</text>
            </g>
          </>
        )}

        {/* 11.4 Electric Power */}
        {subtopicId === 'sub-11-4' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Simple circuit loop connecting battery on left to glowing bulb on center-left */}
              <path
                d="M20 35 V20 H56 V28 M56 60 V68 H20 V51"
                fill="none"
                stroke={muted}
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Right mini P vs ΔV parabola axes */}
              <line x1="78" y1="68" x2="112" y2="68" stroke={muted} strokeWidth="1.35" />
              <line x1="78" y1="68" x2="78" y2="20" stroke={muted} strokeWidth="1.35" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Battery terminals */}
              <line x1="13" y1="38" x2="27" y2="38" stroke={primary} strokeWidth="1.75" strokeLinecap="round" />
              <line x1="16.5" y1="45" x2="23.5" y2="45" stroke={secondary} strokeWidth="1.75" strokeLinecap="round" />
              {/* Glowing lightbulb envelope & filament */}
              <circle cx="56" cy="43" r="15.5" fill={`url(#${glowId})`} />
              <circle cx="56" cy="43" r="10.5" fill={primary} fillOpacity="0.22" stroke={highlight} strokeWidth="1.75" />
              <path d="M51 45 L53.5 39 L56 44 L58.5 39 L61 45" fill="none" stroke={T.warm} strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
              {/* Radiating brightness rays */}
              <line x1="56" y1="28" x2="56" y2="24" stroke={T.warm} strokeWidth="1.35" strokeLinecap="round" />
              <line x1="43" y1="34" x2="40" y2="31" stroke={T.warm} strokeWidth="1.35" strokeLinecap="round" />
              <line x1="69" y1="34" x2="72" y2="31" stroke={T.warm} strokeWidth="1.35" strokeLinecap="round" />
              {/* Quadratic P = ΔV²/R curve on right */}
              <path d="M78 68 Q96 66, 110 24" fill="none" stroke={highlight} strokeWidth="1.75" strokeLinecap="round" />
              <circle cx="102" cy="45" r="2.6" fill={T.warm} stroke={darkFill} strokeWidth="1" />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              <line x1="30" y1="20" x2="45" y2="20" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="36" y="14" textAnchor="middle" fill={highlight} fontSize="7.4" fontFamily="serif" fontStyle="italic">I</text>
              <text x="56" y="76" textAnchor="middle" fill={T.warm} fontSize="7.4" fontFamily="serif" fontStyle="italic">P = IΔV</text>
              <text x="78" y="16" textAnchor="middle" fill={highlight} fontSize="7.3" fontFamily="serif" fontStyle="italic">P</text>
              <text x="108" y="77" textAnchor="middle" fill={secondary} fontSize="7" fontFamily="serif" fontStyle="italic">ΔV</text>
            </g>
          </>
        )}

        {/* 11.5 Compound Direct Current Circuits */}
        {subtopicId === 'sub-11-5' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Compound series + parallel circuit tracks */}
              <path
                d="M18 35 V20 H108 V68 H18 V50"
                fill="none"
                stroke={muted}
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <line x1="74" y1="20" x2="74" y2="68" stroke={muted} strokeWidth="1.35" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Nonideal battery with internal r */}
              <line x1="11" y1="38" x2="25" y2="38" stroke={primary} strokeWidth="1.75" strokeLinecap="round" />
              <line x1="14.5" y1="45" x2="21.5" y2="45" stroke={secondary} strokeWidth="1.75" strokeLinecap="round" />
              {/* Series resistor R1 on top */}
              <path d="M32 20 L35 15 L39 25 L43 15 L47 25 L51 20" fill="none" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              {/* Parallel branch R2 & R3 */}
              <path d="M74 32 L79 36 L69 41 L79 46 L69 51 L74 55" fill="none" stroke={highlight} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M108 32 L113 36 L103 41 L113 46 L103 51 L108 55" fill="none" stroke={secondary} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Series Ammeter (A) and Parallel Voltmeter (V) */}
              <circle cx="62" cy="20" r="6.2" fill={blockFill} stroke={T.green} strokeWidth="1.35" />
              <text x="62" y="22.4" textAnchor="middle" fill={T.greenSoft} fontSize="6.6" fontWeight="700">A</text>
              <circle cx="91" cy="44" r="6.2" fill={blockFill} stroke={highlight} strokeWidth="1.35" />
              <text x="91" y="46.4" textAnchor="middle" fill={highlight} fontSize="6.6" fontWeight="700">V</text>
              <text x="19" y="61" textAnchor="middle" fill={T.warm} fontSize="7" fontFamily="serif" fontStyle="italic">ℰ−Ir</text>
              <text x="64" y="77" textAnchor="middle" fill={primary} fontSize="7.4" fontFamily="serif" fontStyle="italic">R_eq</text>
            </g>
          </>
        )}

        {/* 11.6 Kirchhoff's Loop Rule */}
        {subtopicId === 'sub-11-6' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Closed loop schematic on left */}
              <path
                d="M16 36 V20 H56 V66 H16 V48"
                fill="none"
                stroke={muted}
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Mini V(s) graph axes on right */}
              <line x1="72" y1="64" x2="118" y2="64" stroke={muted} strokeWidth="1.35" />
              <line x1="72" y1="18" x2="72" y2="64" stroke={muted} strokeWidth="1.35" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Battery on left branch */}
              <line x1="10" y1="38" x2="22" y2="38" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" />
              <line x1="13" y1="44" x2="19" y2="44" stroke={secondary} strokeWidth="1.75" strokeLinecap="round" />
              {/* Top & right resistors */}
              <path d="M26 20 L29 16 L33 24 L37 16 L41 24 L44 20" fill="none" stroke={T.red} strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M56 32 L60 35 L52 40 L60 45 L52 50 L56 53" fill="none" stroke={T.violet} strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
              {/* Stepped V(s) potential profile returning to start level */}
              <path
                d="M72 58 H78 V24 H91 V42 H104 V58 H115"
                fill="none"
                stroke={T.warm}
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Loop traversal curved arrow inside circuit */}
              <path d="M29 49 A9 9 0 1 1 43 49" fill="none" stroke={primary} strokeWidth="1.35" markerEnd={`url(#${arrowPrimary})`} />
              <text x="36" y="47" textAnchor="middle" fill={highlight} fontSize="6.6" fontFamily="serif" fontStyle="italic">ΣΔV=0</text>
              {/* Start & return dots on V(s) */}
              <circle cx="72" cy="58" r="2.2" fill={T.green} />
              <circle cx="115" cy="58" r="2.2" fill={T.green} />
              <text x="95" y="75" textAnchor="middle" fill={secondary} fontSize="7" fontFamily="serif" fontStyle="italic">V(s)</text>
            </g>
          </>
        )}

        {/* 11.7 Kirchhoff's Junction Rule */}
        {subtopicId === 'sub-11-7' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Inbound trunk & three outbound branch rails */}
              <line x1="12" y1="44" x2="54" y2="44" stroke={muted} strokeWidth="1.75" strokeLinecap="round" />
              <path d="M54 44 L80 22 H116" fill="none" stroke={muted} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="54" y1="44" x2="116" y2="44" stroke={muted} strokeWidth="1.75" strokeLinecap="round" />
              <path d="M54 44 L80 66 H116" fill="none" stroke={muted} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Directional current arrows entering and splitting out */}
              <line x1="18" y1="44" x2="43" y2="44" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="78" y1="22" x2="105" y2="22" stroke={T.red} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="74" y1="44" x2="105" y2="44" stroke={T.violet} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="78" y1="66" x2="105" y2="66" stroke={T.green} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Glowing central charge-conservation junction node */}
              <circle cx="54" cy="44" r="10.5" fill={`url(#${glowId})`} />
              <circle cx="54" cy="44" r="4.2" fill={highlight} stroke={darkFill} strokeWidth="1.35" />
              <text x="27" y="36" textAnchor="middle" fill={T.warm} fontSize="7.4" fontFamily="serif" fontStyle="italic">I_in</text>
              <text x="108" y="16" textAnchor="middle" fill={T.redSoft} fontSize="7" fontFamily="serif" fontStyle="italic">I₁</text>
              <text x="108" y="38" textAnchor="middle" fill={T.violetSoft} fontSize="7" fontFamily="serif" fontStyle="italic">I₂</text>
              <text x="108" y="77" textAnchor="middle" fill={T.greenSoft} fontSize="7" fontFamily="serif" fontStyle="italic">I₃</text>
            </g>
          </>
        )}

        {/* 11.8 Resistor-Capacitor (RC) Circuits */}
        {subtopicId === 'sub-11-8' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Compact RC loop on left */}
              <path d="M14 38 V22 H56 V66 H14 V50" fill="none" stroke={muted} strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
              {/* Quantitative V_C(t) axes on right */}
              <path d="M72 20 V66 H118" fill="none" stroke={muted} strokeWidth="1.35" strokeLinecap="round" />
              <line x1="72" y1="24" x2="116" y2="24" stroke={muted} strokeWidth="1" strokeDasharray="2.5 2.5" />
              <line x1="87" y1="24" x2="87" y2="66" stroke={T.warm} strokeOpacity="0.6" strokeWidth="1" strokeDasharray="2 2" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Battery, Resistor zigzag, and Parallel-Plate Capacitor */}
              <line x1="9" y1="38" x2="19" y2="38" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" />
              <line x1="11.5" y1="45" x2="16.5" y2="45" stroke={secondary} strokeWidth="1.75" strokeLinecap="round" />
              <path d="M24 22 L27 17 L32 27 L37 17 L42 27 L45 22" fill="none" stroke={T.red} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="49" y1="41" x2="63" y2="41" stroke={primary} strokeWidth="1.75" strokeLinecap="round" />
              <line x1="49" y1="48" x2="63" y2="48" stroke={primary} strokeWidth="1.75" strokeLinecap="round" />
              {/* Exponential charging rise curve */}
              <path d="M72 66 Q 82 32 116 25" fill="none" stroke={T.blue} strokeWidth="1.75" strokeLinecap="round" />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Glowing 1-tau (63%) marker */}
              <circle cx="87" cy="40" r="8" fill={`url(#${glowId})`} />
              <circle cx="87" cy="40" r="2.8" fill={T.warm} stroke={darkFill} strokeWidth="1.35" />
              <text x="35" y="13" textAnchor="middle" fill={T.redSoft} fontSize="6.8" fontFamily="serif" fontStyle="italic">R</text>
              <text x="64" y="57" textAnchor="middle" fill={highlight} fontSize="6.8" fontFamily="serif" fontStyle="italic">C</text>
              <text x="87" y="75" textAnchor="middle" fill={T.warm} fontSize="7" fontFamily="serif" fontStyle="italic">τ</text>
              <text x="108" y="75" textAnchor="middle" fill={secondary} fontSize="6.8" fontFamily="serif" fontStyle="italic">V_C(t)</text>
            </g>
          </>
        )}

        {/* Unit 11 Summary: 3D Circuit Workbench & MNA Solver */}
        {subtopicId === 'sub-11-summary' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Outer closed loop wire */}
              <path d="M24 38 V20 H108 V68 H24 V50" stroke={muted} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              {/* Parallel branch */}
              <line x1="68" y1="20" x2="68" y2="68" stroke={muted} strokeWidth="1.35" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Battery symbol on left */}
              <line x1="16" y1="38" x2="32" y2="38" stroke={primary} strokeWidth="1.75" strokeLinecap="round" />
              <line x1="20" y1="45" x2="28" y2="45" stroke={secondary} strokeWidth="1.75" strokeLinecap="round" />
              {/* Top resistor zigzag (subtle warm copper accent) */}
              <path d="M40 20 L44 14 L50 26 L56 14 L62 20" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              {/* Right resistor zigzag */}
              <path d="M108 32 L114 36 L102 42 L114 48 L108 52" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
              {/* Center capacitor plates */}
              <line x1="60" y1="41" x2="76" y2="41" stroke={primary} strokeWidth="1.75" strokeLinecap="round" />
              <line x1="60" y1="47" x2="76" y2="47" stroke={primary} strokeWidth="1.75" strokeLinecap="round" />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Junction node + live current arrow */}
              <circle cx="68" cy="20" r="9.5" fill={`url(#${glowId})`} />
              <circle cx="68" cy="20" r="3.2" fill={highlight} stroke={darkFill} strokeWidth="1.35" />
              <line x1="76" y1="20" x2="96" y2="20" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="84" y="14" fill={highlight} fontSize="8" fontFamily="serif" fontStyle="italic">I</text>
            </g>
          </>
        )}

        {/* 12.1 Magnetic Fields — Bar Magnet Closed Loops, Compass & Gauss Surface */}
        {subtopicId === 'sub-12-1' && (
          <>
            <g style={layerStyle(-2.2, -1.5)}>
              {/* Upper & lower closed dipolar magnetic field loops */}
              <path
                d="M 88 44 C 110 14, 22 14, 44 44"
                fill="none"
                stroke={secondary}
                strokeWidth="1.35"
                strokeOpacity="0.82"
              />
              <path
                d="M 88 44 C 110 74, 22 74, 44 44"
                fill="none"
                stroke={secondary}
                strokeWidth="1.35"
                strokeOpacity="0.82"
              />
              <path
                d="M 84 44 C 100 24, 32 24, 48 44"
                fill="none"
                stroke={primary}
                strokeWidth="1.35"
                strokeOpacity="0.65"
              />
              <path
                d="M 84 44 C 100 64, 32 64, 48 44"
                fill="none"
                stroke={primary}
                strokeWidth="1.35"
                strokeOpacity="0.65"
              />
              {/* Dashed closed Gaussian box around North pole */}
              <rect
                x="66"
                y="26"
                width="32"
                height="36"
                rx="4"
                fill="none"
                stroke={T.green}
                strokeWidth="1.35"
                strokeDasharray="3.2 2.4"
              />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Bar magnet South (left, blue) & North (right, red) */}
              <rect x="44" y="37" width="22" height="14" rx="2" fill={tint(T.blue, 0.55)} stroke={T.blue} strokeWidth="1.35" />
              <rect x="66" y="37" width="22" height="14" rx="2" fill={tint(T.red, 0.55)} stroke={T.red} strokeWidth="1.35" />
              {/* Internal S -> N field arrow closing the loop */}
              <line x1="50" y1="44" x2="80" y2="44" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="53" y="47" textAnchor="middle" fill={T.bluePale} fontSize="7.2" fontWeight="700" fontFamily="monospace">S</text>
              <text x="79" y="47" textAnchor="middle" fill={T.redSoft} fontSize="7.2" fontWeight="700" fontFamily="monospace">N</text>
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Aligned external magnetic compass on upper arc */}
              <circle cx="66" cy="18" r="7.5" fill={darkFill} stroke={T.warm} strokeWidth="1.35" />
              <polygon points="59.5,18 66,15.5 66,20.5" fill={T.red} />
              <polygon points="72.5,18 66,15.5 66,20.5" fill={T.secondary} />
              <circle cx="66" cy="18" r="1.4" fill={T.warm} />
              <text x="106" y="34" fill={T.green} fontSize="6.6" fontFamily="monospace" fontWeight="700">Φ=0</text>
            </g>
          </>
        )}

        {/* 12.2 Magnetism and Moving Charges — Cyclotron Arc + Crossed B & Hall Slab */}
        {subtopicId === 'sub-12-2' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Uniform into-page B-field ⊗ markers on left */}
              {[24, 46, 68].map((bx) =>
                [22, 44, 66].map((by) => (
                  <g key={`b-${bx}-${by}`} opacity="0.55">
                    <circle cx={bx} cy={by} r="3.6" fill="none" stroke={secondary} strokeWidth="1" />
                    <path d={`M${bx - 2} ${by - 2} L${bx + 2} ${by + 2} M${bx + 2} ${by - 2} L${bx - 2} ${by + 2}`} stroke={secondary} strokeWidth="1" />
                  </g>
                )),
              )}
              {/* Hall conductor ribbon silhouette on right */}
              <rect x="84" y="28" width="36" height="28" rx="3" fill={blockFill} stroke={secondary} strokeWidth="1.35" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Circular cyclotron trajectory arc */}
              <path
                d="M18 64 A25 25 0 1 0 68 38"
                fill="none"
                stroke={primary}
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              {/* Hall top (−) and bottom (+) edge charges */}
              {[92, 102, 112].map((hx) => (
                <g key={`h-${hx}`}>
                  <circle cx={hx} cy="31" r="2.2" fill={T.blue} />
                  <circle cx={hx} cy="53" r="2.2" fill={T.red} />
                </g>
              ))}
              {/* Hall conventional current I arrow */}
              <line x1="88" y1="42" x2="114" y2="42" stroke={T.green} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Orbiting +q particle with perpendicular v and F_B arrows */}
              <circle cx="43" cy="64" r="4.2" fill={T.red} stroke={darkFill} strokeWidth="1" />
              <line x1="47" y1="64" x2="64" y2="64" stroke={T.blue} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="43" y1="60" x2="43" y2="42" stroke={T.red} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="64" y="73" textAnchor="middle" fill={T.blueSoft} fontSize="7" fontFamily="serif" fontStyle="italic">v</text>
              <text x="51" y="47" fill={T.redSoft} fontSize="6.8" fontFamily="serif" fontStyle="italic">F_B</text>
              <text x="102" y="23" textAnchor="middle" fill={T.blueSoft} fontSize="6.6" fontFamily="serif">ΔV_H</text>
              <text x="102" y="67" textAnchor="middle" fill={highlight} fontSize="6.4" fontFamily="serif">q(v × B)</text>
            </g>
          </>
        )}

        {/* 12.3 Magnetic Fields of Current-Carrying Wires & Biot-Savart Law */}
        {subtopicId === 'sub-12-3' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Concentric tilted tangential B-field rings around straight wire on left */}
              <ellipse cx="36" cy="44" rx="22" ry="8.5" fill="none" stroke={secondary} strokeWidth="1" strokeDasharray="3 2" opacity="0.78" />
              <ellipse cx="36" cy="44" rx="13" ry="5" fill="none" stroke={primary} strokeWidth="1.35" opacity="0.88" />
              {/* Circular current loop axis dashed line on right */}
              <line x1="72" y1="44" x2="122" y2="44" stroke={muted} strokeWidth="1" strokeDasharray="2.5 2.5" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Straight copper current-carrying wire with highlighted dℓ element */}
              <line x1="36" y1="14" x2="36" y2="74" stroke={T.warm} strokeWidth="2.8" strokeLinecap="round" />
              <line x1="36" y1="36" x2="36" y2="49" stroke={T.warm} strokeWidth="3.2" strokeLinecap="round" />
              {/* Upward current arrow I beside wire */}
              <line x1="27" y1="30" x2="27" y2="16" stroke={T.green} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              {/* Circular current loop (tilted perspective ellipse) on right */}
              <ellipse cx="94" cy="44" rx="12" ry="22" fill="none" stroke={T.warm} strokeWidth="1.75" />
              {/* Axial magnetic field vector B along loop central axis */}
              <line x1="88" y1="44" x2="118" y2="44" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Tangential dB arrow on front of concentric ring */}
              <line x1="26" y1="51.5" x2="46" y2="51.5" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              {/* Radial displacement vector r from dℓ to field point */}
              <line x1="36" y1="43" x2="55" y2="44" stroke={T.violet} strokeWidth="1.35" strokeDasharray="2 1.5" />
              <circle cx="57" cy="44" r="2.3" fill={highlight} />
              <text x="20" y="24" textAnchor="middle" fill={T.greenSoft} fontSize="6.8" fontFamily="serif" fontStyle="italic">I</text>
              <text x="45" y="38" fill={T.warm} fontSize="6.4" fontFamily="serif" fontStyle="italic">dℓ</text>
              <text x="36" y="64" textAnchor="middle" fill={highlight} fontSize="6.6" fontFamily="serif" fontStyle="italic">dB</text>
              <text x="94" y="17" textAnchor="middle" fill={T.warmSoft} fontSize="6.4" fontFamily="serif">R</text>
              <text x="112" y="38" textAnchor="middle" fill={T.blueSoft} fontSize="6.8" fontFamily="serif" fontStyle="italic">B_loop</text>
              <text x="95" y="77" textAnchor="middle" fill={highlight} fontSize="6.3" fontFamily="serif">μ₀I / (2R)</text>
            </g>
          </>
        )}

        {/* 12.4 Ampère's Law — Cylindrical Amperian Loop + Long Solenoid Rectangular Loop */}
        {subtopicId === 'sub-12-4' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Solid current-carrying cylinder cross-section on left */}
              <circle cx="34" cy="44" r="11" fill={blockFill} stroke={T.warm} strokeWidth="1.35" />
              {/* Concentric dashed circular Amperian loop */}
              <circle cx="34" cy="44" r="20" fill="none" stroke={T.blue} strokeWidth="1.35" strokeDasharray="3.2 2.2" />
              {/* Long solenoid outer dashed envelope on right */}
              <rect x="70" y="31" width="48" height="26" rx="4" fill={tint(T.blue, 0.08)} stroke={muted} strokeWidth="1" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Out-of-page current dots inside left cylinder */}
              <circle cx="34" cy="44" r="2.2" fill={T.green} />
              <circle cx="29" cy="40" r="1.4" fill={T.green} />
              <circle cx="39" cy="40" r="1.4" fill={T.green} />
              <circle cx="29" cy="48" r="1.4" fill={T.green} />
              <circle cx="39" cy="48" r="1.4" fill={T.green} />
              {/* Helical solenoid coil windings on right */}
              {[76, 84, 92, 100, 108].map((sx) => (
                <ellipse key={`sol-${sx}`} cx={sx} cy="44" rx="3.4" ry="13" fill="none" stroke={T.warm} strokeWidth="1.35" />
              ))}
              {/* Uniform interior solenoid B_sol field arrow */}
              <line x1="72" y1="44" x2="115" y2="44" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Tangential B & dℓ vector on top of left Amperian loop */}
              <line x1="42" y1="24" x2="25" y2="24" stroke={primary} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              {/* Rectangular 4-leg Amperian loop cutting top coil wall of solenoid */}
              <rect x="81" y="18" width="24" height="26" fill="none" stroke={T.blue} strokeWidth="1.35" strokeDasharray="3 1.8" />
              <circle cx="84" cy="31" r="1.8" fill={T.green} />
              <circle cx="92" cy="31" r="1.8" fill={T.green} />
              <circle cx="100" cy="31" r="1.8" fill={T.green} />
              <text x="34" y="18" textAnchor="middle" fill={T.blueSoft} fontSize="6.6" fontFamily="serif" fontStyle="italic">B · dℓ</text>
              <text x="34" y="75" textAnchor="middle" fill={highlight} fontSize="6.3" fontFamily="serif">∮ B·dℓ = μ₀I_enc</text>
              <text x="93" y="14" textAnchor="middle" fill={T.greenSoft} fontSize="6.2" fontFamily="serif">B_out ≈ 0</text>
              <text x="94" y="75" textAnchor="middle" fill={T.blueSoft} fontSize="6.5" fontFamily="serif">B_sol = μ₀nI</text>
            </g>
          </>
        )}

        {/* 13.1 Magnetic Flux — Tilted Surface, Uniform B Lines, Normal A & Projected Shadow */}
        {subtopicId === 'sub-13-1' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Uniform horizontal magnetic field lines piercing tilted loop */}
              {[24, 38, 52, 66].map((fy) => (
                <line
                  key={`bline-${fy}`}
                  x1="12"
                  y1={fy}
                  x2="114"
                  y2={fy}
                  stroke={secondary}
                  strokeWidth="1"
                  strokeOpacity="0.65"
                  markerEnd={`url(#${arrowPrimary})`}
                />
              ))}
              {/* Projected vertical effective area A_⊥ dashed bar on right */}
              <line x1="100" y1="26" x2="100" y2="62" stroke={T.blue} strokeWidth="1.75" strokeDasharray="3 2" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Tilted planar area surface (emerald translucent parallelogram) */}
              <polygon
                points="46,18 68,26 60,70 38,62"
                fill={tint(T.green, 0.28)}
                stroke={T.green}
                strokeWidth="1.75"
                strokeLinejoin="round"
              />
              {/* Angle arc θ between B (+x) and normal A */}
              <path d="M 67 44 A 14 14 0 0 0 64 35" fill="none" stroke={T.warm} strokeWidth="1.35" />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Perpendicular area normal vector A */}
              <line x1="53" y1="44" x2="82" y2="27" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              {/* Reference horizontal B arrow from center */}
              <line x1="53" y1="44" x2="84" y2="44" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <circle cx="53" cy="44" r="2.2" fill={T.warmSoft} />
              <text x="84" y="24" fill={T.warmSoft} fontSize="7" fontFamily="serif" fontStyle="italic">A</text>
              <text x="72" y="38" fill={T.warm} fontSize="6.6" fontFamily="serif" fontStyle="italic">θ</text>
              <text x="20" y="19" fill={T.blueSoft} fontSize="6.8" fontFamily="serif" fontStyle="italic">B</text>
              <SvgMathText x="104" y="74" textAnchor="middle" fill={T.blueSoft} fontSize="6.4" fontFamily="serif" subOffset={1.6} text="A_⊥" />
              <SvgMathText x="56" y="81" textAnchor="middle" fill={highlight} fontSize="6.4" fontFamily="serif" subOffset={1.6} text="Φ_B = ∫ B·dA" />
            </g>
          </>
        )}

        {/* 13.2 Electromagnetic Induction — Changing-B Coil with Lenz Arrow + Motional Rail Rod */}
        {subtopicId === 'sub-13-2' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* External changing B lines through left coil */}
              <line x1="12" y1="36" x2="54" y2="36" stroke={secondary} strokeWidth="1.35" strokeOpacity="0.7" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="12" y1="50" x2="54" y2="50" stroke={secondary} strokeWidth="1.35" strokeOpacity="0.7" markerEnd={`url(#${arrowPrimary})`} />
              {/* Parallel conducting rails on right */}
              <line x1="70" y1="28" x2="118" y2="28" stroke={muted} strokeWidth="1.75" strokeLinecap="round" />
              <line x1="70" y1="60" x2="118" y2="60" stroke={muted} strokeWidth="1.75" strokeLinecap="round" />
              <line x1="70" y1="28" x2="70" y2="60" stroke={muted} strokeWidth="1.35" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Copper multi-turn coil on left */}
              <ellipse cx="33" cy="43" rx="8.5" ry="18" fill="none" stroke={T.warm} strokeWidth="1.75" />
              <ellipse cx="37" cy="43" rx="8.5" ry="18" fill="none" stroke={T.warm} strokeWidth="1.35" strokeOpacity="0.8" />
              {/* Load resistor zigzag on left end of rails */}
              <path d="M70 36 L66 39 L74 43 L66 47 L70 50" fill="none" stroke={T.warm} strokeWidth="1.35" strokeLinejoin="round" />
              {/* Sliding brass rod on right rails */}
              <line x1="99" y1="24" x2="99" y2="64" stroke={T.warm} strokeWidth="2.6" strokeLinecap="round" />
              {/* Into-page B markers inside rail loop */}
              <circle cx="84" cy="44" r="3.2" fill="none" stroke={secondary} strokeWidth="1" opacity="0.7" />
              <path d="M82.2 42.2 L85.8 45.8 M85.8 42.2 L82.2 45.8" stroke={secondary} strokeWidth="1" opacity="0.7" />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Opposing Lenz induced B_ind arrow pointing left through coil */}
              <line x1="46" y1="43" x2="21" y2="43" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              {/* Velocity arrow v (emerald) & braking force arrow F_B (rose) on sliding rod */}
              <line x1="101" y1="36" x2="117" y2="36" stroke={T.green} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <line x1="97" y1="52" x2="83" y2="52" stroke={T.red} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <SvgMathText x="34" y="19" textAnchor="middle" fill={T.warmSoft} fontSize="6.4" fontFamily="serif" subOffset={1.5} text="B_ind (Lenz)" />
              <SvgMathText x="34" y="75" textAnchor="middle" fill={highlight} fontSize="6.4" fontFamily="serif" subOffset={1.5} text="ℰ = −N dΦ_B/dt" />
              <text x="112" y="32" textAnchor="middle" fill={T.greenSoft} fontSize="6.6" fontFamily="serif" fontStyle="italic">v</text>
              <text x="87" y="75" textAnchor="middle" fill={T.blueSoft} fontSize="6.4" fontFamily="serif">ℰ = Bℓv</text>
            </g>
          </>
        )}

        {/* 13.3 Induced Currents and Magnetic Forces — Loop Entering B-Zone + Terminal v(t) Curve */}
        {subtopicId === 'sub-13-3' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Dashed uniform into-page magnetic field zone */}
              <rect x="42" y="16" width="42" height="54" rx="3" fill={tint(T.blue, 0.14)} stroke={secondary} strokeWidth="1" strokeDasharray="3 2" />
              {[52, 66, 76].map((bx) =>
                [26, 43, 60].map((by) => (
                  <g key={`f133-${bx}-${by}`} opacity="0.55">
                    <circle cx={bx} cy={by} r="2.8" fill="none" stroke={secondary} strokeWidth="0.8" />
                    <path d={`M${bx - 1.5} ${by - 1.5} L${bx + 1.5} ${by + 1.5} M${bx + 1.5} ${by - 1.5} L${bx - 1.5} ${by + 1.5}`} stroke={secondary} strokeWidth="0.8" />
                  </g>
                )),
              )}
              {/* Terminal velocity inset axes on right */}
              <line x1="92" y1="64" x2="122" y2="64" stroke={muted} strokeWidth="1" />
              <line x1="94" y1="22" x2="94" y2="66" stroke={muted} strokeWidth="1" />
              <line x1="94" y1="28" x2="121" y2="28" stroke={T.green} strokeWidth="1" strokeDasharray="2.5 2" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Rectangular copper conducting loop half-entering B zone */}
              <rect x="18" y="28" width="40" height="30" fill="none" stroke={T.warm} strokeWidth="1.75" rx="1.5" />
              {/* Exponential v(t) -> v_T curve on right */}
              <path d="M94 64 Q102 34 121 29" fill="none" stroke={primary} strokeWidth="1.75" strokeLinecap="round" />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Leftward magnetic braking force F_B ONLY on leading edge inside B */}
              <line x1="58" y1="43" x2="40" y2="43" stroke={T.red} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              {/* Canceling inward vertical forces on overlapping top/bottom edges */}
              <line x1="50" y1="28" x2="50" y2="35" stroke={T.warm} strokeWidth="1.35" strokeLinecap="round" />
              <line x1="50" y1="58" x2="50" y2="51" stroke={T.warm} strokeWidth="1.35" strokeLinecap="round" />
              {/* Rightward velocity arrow v on trailing half */}
              <line x1="12" y1="43" x2="27" y2="43" stroke={T.green} strokeWidth="1.35" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <text x="16" y="38" fill={T.greenSoft} fontSize="6.6" fontFamily="serif" fontStyle="italic">v</text>
              <SvgMathText x="48" y="24" textAnchor="middle" fill={T.redSoft} fontSize="6.6" fontFamily="serif" subOffset={1.5} text="F_B" />
              <SvgMathText x="109" y="24" textAnchor="middle" fill={T.greenSoft} fontSize="6.4" fontFamily="serif" subOffset={1.5} text="v_T" />
              <SvgMathText x="58" y="80" textAnchor="middle" fill={highlight} fontSize="6.3" fontFamily="serif" subOffset={1.5} text="F_B = B²w²v / R" />
            </g>
          </>
        )}

        {/* 13.4 Inductance — Solenoid with Magnetic Core, Self-EMF & Energy Towers */}
        {subtopicId === 'sub-13-4' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Translucent ferromagnetic core cylinder inside solenoid */}
              <rect x="16" y="34" width="60" height="20" rx="4" fill={tint(T.violet, 0.2)} stroke={T.violet} strokeWidth="1" strokeDasharray="3 2" />
              {/* Energy tower baseline & conserved total ceiling on right */}
              <line x1="86" y1="64" x2="122" y2="64" stroke={muted} strokeWidth="1" />
              <line x1="86" y1="24" x2="122" y2="24" stroke={T.green} strokeWidth="1" strokeDasharray="2.5 2" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Coiled copper solenoid windings */}
              {[22, 31, 40, 49, 58, 67].map((cx) => (
                <ellipse key={`l134-${cx}`} cx={cx} cy="44" rx="4.2" ry="14" fill="none" stroke={T.warm} strokeWidth="1.75" />
              ))}
              {/* Interior axial magnetic field arrow B */}
              <line x1="16" y1="44" x2="78" y2="44" stroke={primary} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              {/* Conserved Energy Bars: U_L (sky) & U_C / E_th (amber) */}
              <rect x="91" y="36" width="10" height="28" rx="1.5" fill={tint(T.blue, 0.72)} stroke={T.blue} strokeWidth="1" />
              <rect x="106" y="48" width="10" height="16" rx="1.5" fill={tint(T.warm, 0.72)} stroke={T.warm} strokeWidth="1" />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              {/* Opposing self-induced emf arrow above solenoid */}
              <line x1="60" y1="21" x2="32" y2="21" stroke={T.warm} strokeWidth="1.75" strokeLinecap="round" markerEnd={`url(#${arrowPrimary})`} />
              <SvgMathText x="46" y="16" textAnchor="middle" fill={T.warmSoft} fontSize="6.4" fontFamily="serif" subOffset={1.5} text="ℰ_i = −L dI/dt" />
              <text x="46" y="75" textAnchor="middle" fill={highlight} fontSize="6.3" fontFamily="serif">L = μ N²A / ℓ</text>
              <SvgMathText x="96" y="74" textAnchor="middle" fill={T.blueSoft} fontSize="6.2" fontFamily="serif" subOffset={1.5} text="U_L" />
              <SvgMathText x="111" y="74" textAnchor="middle" fill={T.warmSoft} fontSize="6.2" fontFamily="serif" subOffset={1.5} text="U_C" />
            </g>
          </>
        )}

        {/* 13.5 Circuits with Resistors and Inductors (LR Circuits) — Loop + Exponential I(t) & τ Tangent */}
        {subtopicId === 'sub-13-5' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* Series LR wire frame on left */}
              <rect x="14" y="24" width="52" height="40" rx="3" fill="none" stroke={muted} strokeWidth="1.35" />
              {/* Right graph axes & steady-state asymptote ℰ/R */}
              <line x1="78" y1="64" x2="124" y2="64" stroke={muted} strokeWidth="1" />
              <line x1="78" y1="20" x2="78" y2="64" stroke={muted} strokeWidth="1" />
              <line x1="78" y1="26" x2="123" y2="26" stroke={T.green} strokeWidth="1" strokeDasharray="2.5 2" />
              {/* Vertical marker at t = τ */}
              <line x1="92" y1="26" x2="92" y2="64" stroke={T.warm} strokeWidth="1" strokeDasharray="2 2" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Battery plates on left leg */}
              <rect x="10" y="38" width="8" height="12" fill={T.darkFill} />
              <line x1="9" y1="41" x2="19" y2="41" stroke={T.green} strokeWidth="1.75" />
              <line x1="11.5" y1="47" x2="16.5" y2="47" stroke={T.secondary} strokeWidth="1.35" />
              {/* Resistor zigzag on top leg */}
              <rect x="27" y="20" width="26" height="8" fill={T.darkFill} />
              <polyline points="27,24 30,20 34,28 38,20 42,28 46,20 50,28 53,24" fill="none" stroke={T.warm} strokeWidth="1.75" strokeLinejoin="round" />
              {/* Coiled inductor loops on bottom leg */}
              <rect x="25" y="59" width="30" height="10" fill={T.darkFill} />
              <path d="M 26 64 C 26 57 33 57 33 64 C 33 57 40 57 40 64 C 40 57 47 57 47 64 C 47 57 54 57 54 64" fill="none" stroke={primary} strokeWidth="1.75" />
              {/* Initial tangent line intersecting asymptote at t = τ */}
              <line x1="78" y1="64" x2="92" y2="26" stroke={T.warm} strokeWidth="1" strokeDasharray="2.5 1.8" />
              {/* Exponential current curve I(t) = (ℰ/R)(1 - e^-t/τ) */}
              <path d="M 78 64 Q 84 44 92 40 T 123 27.5" fill="none" stroke={T.blue} strokeWidth="1.75" strokeLinecap="round" />
              <circle cx="92" cy="40" r="2.3" fill={T.warm} />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              <text x="40" y="16" textAnchor="middle" fill={T.warmSoft} fontSize="6.4" fontFamily="serif">R</text>
              <text x="40" y="75" textAnchor="middle" fill={highlight} fontSize="6.4" fontFamily="serif">L</text>
              <text x="108" y="22" textAnchor="middle" fill={T.greenSoft} fontSize="6.2" fontFamily="serif">ℰ/R</text>
              <text x="92" y="74" textAnchor="middle" fill={T.warmSoft} fontSize="6.3" fontFamily="serif">τ</text>
              <text x="111" y="42" textAnchor="middle" fill={T.blueSoft} fontSize="6" fontFamily="serif">63%</text>
            </g>
          </>
        )}

        {/* 13.6 Circuits with Capacitors and Inductors (LC Circuits) — LC Loop + Harmonic Quadrature Waves */}
        {subtopicId === 'sub-13-6' && (
          <>
            <g style={layerStyle(-2, -1.4)}>
              {/* LC rectangular wire loop on left */}
              <rect x="16" y="24" width="46" height="40" rx="3" fill="none" stroke={muted} strokeWidth="1.35" />
              {/* Quadrature SHM graph baseline on right */}
              <line x1="74" y1="44" x2="124" y2="44" stroke={muted} strokeWidth="1" />
              <line x1="74" y1="22" x2="74" y2="66" stroke={muted} strokeWidth="1" />
              <line x1="86.5" y1="24" x2="86.5" y2="64" stroke={T.warm} strokeWidth="0.8" strokeDasharray="2 2" />
            </g>
            <g style={layerStyle(3.2, 2.2)}>
              {/* Parallel-plate capacitor on left leg */}
              <rect x="10" y="38" width="12" height="12" fill={T.darkFill} />
              <line x1="10" y1="40" x2="22" y2="40" stroke={T.green} strokeWidth="1.75" />
              <line x1="10" y1="48" x2="22" y2="48" stroke={T.blue} strokeWidth="1.75" />
              {/* Coiled inductor loops on right leg */}
              <rect x="57" y="29" width="10" height="30" fill={T.darkFill} />
              <path d="M 62 30 C 69 30 69 37 62 37 C 69 37 69 44 62 44 C 69 44 69 51 62 51 C 69 51 69 58 62 58" fill="none" stroke={T.warm} strokeWidth="1.75" />
              {/* Cosine q(t) curve (emerald) */}
              <path d="M 74 26 C 80 26 83 36 86.5 44 C 90 52 93 62 99 62 C 105 62 108 52 111.5 44 C 115 36 118 26 124 26" fill="none" stroke={T.green} strokeWidth="1.75" strokeLinecap="round" />
              {/* Sine I(t) curve (sky, 90 deg out of phase) */}
              <path d="M 74 44 C 78 34 81 26 86.5 26 C 92 26 95 36 99 44 C 103 52 106 62 111.5 62 C 117 62 120 52 124 44" fill="none" stroke={primary} strokeWidth="1.75" strokeDasharray="3 1.8" strokeLinecap="round" />
              <circle cx="86.5" cy="26" r="2.2" fill={T.warm} />
            </g>
            <g style={layerStyle(6.4, 4.6)}>
              <text x="16" y="18" textAnchor="middle" fill={T.greenSoft} fontSize="6.4" fontFamily="serif">C</text>
              <text x="62" y="18" textAnchor="middle" fill={T.warmSoft} fontSize="6.4" fontFamily="serif">L</text>
              <text x="39" y="75" textAnchor="middle" fill={highlight} fontSize="6.2" fontFamily="serif">ω = 1/√LC</text>
              <text x="86.5" y="75" textAnchor="middle" fill={T.warmSoft} fontSize="6" fontFamily="serif">T/4</text>
              <text x="113" y="21" textAnchor="middle" fill={T.blueSoft} fontSize="5.8" fontFamily="serif">q ↔ I</text>
            </g>
          </>
        )}
      </svg>
    </div>
  );
};
