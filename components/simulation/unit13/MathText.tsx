'use client';

import React from 'react';
import { parseMathTokens } from '@/lib/ui/math-text-parser';

/**
 * Inline vector symbol with a crisp, non-combining overhead arrow.
 * Never uses Unicode U+20D7 so fonts never produce stacked horizontal line glitches.
 */
export const InlineVec: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <span className={`relative inline-block mx-[0.06em] pt-[0.22em] leading-none align-baseline ${className}`}>
    <span
      aria-hidden="true"
      className="absolute -top-[0.18em] left-0 right-0 text-center text-[0.62em] font-sans font-semibold leading-none select-none pointer-events-none opacity-90"
    >
      →
    </span>
    <span className="italic font-serif font-normal inline-block">{children}</span>
  </span>
);

interface MathTextProps {
  text: string;
  className?: string;
}

/**
 * Renders physics labels, equations, derivations, and prose with standard
 * mathematical subscripts, superscripts, and non-glitch overhead vector arrows.
 */
export const MathText: React.FC<MathTextProps> = ({ text, className }) => {
  const tokens = parseMathTokens(text);

  return (
    <span className={className}>
      {tokens.map((tok, idx) => {
        if (tok.type === 'text') {
          return <React.Fragment key={idx}>{tok.value}</React.Fragment>;
        }
        if (tok.type === 'vec') {
          return (
            <span key={idx} className="inline-flex items-baseline whitespace-nowrap">
              <InlineVec>{tok.base}</InlineVec>
              {tok.sub && (
                <sub className="text-[0.72em] leading-none not-italic font-sans ml-[0.5px] align-baseline relative -bottom-[0.22em]">
                  {tok.sub}
                </sub>
              )}
              {tok.sup && (
                <sup className="text-[0.72em] leading-none not-italic font-sans ml-[0.5px] align-baseline relative -top-[0.38em]">
                  {tok.sup}
                </sup>
              )}
            </span>
          );
        }
        // symbol with sub and/or sup
        const isMathVar = /^[A-Za-zΦℰωτμθφℓ]$/.test(tok.base);
        return (
          <span key={idx} className="inline-flex items-baseline whitespace-nowrap">
            <span className={isMathVar ? 'font-serif italic' : undefined}>{tok.base}</span>
            {tok.sub && (
              <sub className="text-[0.72em] leading-none not-italic font-sans ml-[0.5px] align-baseline relative -bottom-[0.22em]">
                {tok.sub}
              </sub>
            )}
            {tok.sup && (
              <sup className="text-[0.72em] leading-none not-italic font-sans ml-[0.5px] align-baseline relative -top-[0.38em]">
                {tok.sup}
              </sup>
            )}
          </span>
        );
      })}
    </span>
  );
};

interface SvgMathTextProps extends React.SVGProps<SVGTextElement> {
  text: string;
  subOffset?: number;
  supOffset?: number;
}

/**
 * SVG <text> wrapper that renders standard subscripts & superscripts via <tspan dy>
 * and bold-italic vector symbols without U+20D7 combining glyphs or raw underscores.
 */
export const SvgMathText: React.FC<SvgMathTextProps> = ({
  text,
  subOffset = 2.0,
  supOffset = -2.4,
  ...svgProps
}) => {
  const tokens = parseMathTokens(text);
  let curDy = 0;

  const nodes: React.ReactNode[] = [];
  tokens.forEach((tok, idx) => {
    if (tok.type === 'text') {
      const resetDy = curDy !== 0 ? -curDy : undefined;
      curDy = 0;
      nodes.push(
        <tspan key={`t-${idx}`} dy={resetDy}>
          {tok.value}
        </tspan>
      );
      return;
    }

    const baseResetDy = curDy !== 0 ? -curDy : undefined;
    curDy = 0;
    nodes.push(
      <tspan
        key={`b-${idx}`}
        dy={baseResetDy}
        fontStyle={tok.type === 'vec' || /^[A-Za-zΦℰωτμθφℓ]$/.test(tok.base) ? 'italic' : undefined}
        fontWeight={tok.type === 'vec' ? '700' : undefined}
      >
        {tok.base}
      </tspan>
    );

    if (tok.sub) {
      nodes.push(
        <tspan key={`sub-${idx}`} dy={subOffset} fontSize="72%" fontStyle="normal" fontWeight="400">
          {tok.sub}
        </tspan>
      );
      curDy = subOffset;
    }

    if (tok.sup) {
      const delta = supOffset - curDy;
      nodes.push(
        <tspan key={`sup-${idx}`} dy={delta} fontSize="72%" fontStyle="normal" fontWeight="400">
          {tok.sup}
        </tspan>
      );
      curDy = supOffset;
    }
  });

  return <text {...svgProps}>{nodes}</text>;
};
