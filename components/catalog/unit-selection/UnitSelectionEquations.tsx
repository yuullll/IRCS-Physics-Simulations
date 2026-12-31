'use client';

import React from 'react';
import {
  BigContourInt,
  BigInt,
  BigSum,
  Cross,
  Dot,
  Frac,
  MathFormula,
  Op,
  Sub,
  Sup,
  Var,
  Vec,
} from '@/components/ui/MathFormula';
import {
  Unit1HeroLawFormula,
  Unit1SubtopicEquation,
} from '@/components/catalog/unit1/Unit1Equations';
import type { UnitThemeVariant } from '@/lib/ui/unit-selection-data';

const UnitHat: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="relative inline-block mx-[1px] align-baseline">
    <span
      aria-hidden="true"
      className="absolute -top-[0.3em] left-0 right-0 text-center text-[0.62em] font-sans font-semibold leading-none select-none pointer-events-none opacity-95"
    >
      ^
    </span>
    <span className="font-serif italic font-normal tracking-tight inline-block leading-normal">
      {children}
    </span>
  </span>
);

const TightOp: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="mx-[2.5px] font-sans font-normal text-current opacity-90 select-none">
    {children}
  </span>
);

export const UnitHeroLawFormula: React.FC<{
  unitId: string;
  fallbackEquation: string;
}> = ({ unitId, fallbackEquation }) => {
  const wrap = (content: React.ReactNode) => (
    <span className="inline-flex items-center flex-wrap gap-x-2.5 font-serif text-[1.06rem] sm:text-[1.12rem] text-[color:var(--eq-ink,#f1f5f9)] leading-none">
      {content}
    </span>
  );

  switch (unitId) {
    case 'unit-1-kinematics':
      return <Unit1HeroLawFormula />;

    case 'unit-2-dynamics':
      return wrap(
        <span className="inline-flex items-center">
          <BigSum /> <Vec>F</Vec> <Op>=</Op>{' '}
          <Frac
            num={
              <>
                <Var>d</Var>
                <Vec>p</Vec>
              </>
            }
            den={
              <>
                <Var>d</Var>
                <Var>t</Var>
              </>
            }
          />{' '}
          <Op>=</Op> <Var>m</Var>
          <Vec>a</Vec>
        </span>
      );

    case 'unit-3-work-energy':
      return wrap(
        <>
          <span className="inline-flex items-center">
            <Var>W</Var> <Op>=</Op> <BigInt /> <Vec>F</Vec> <Dot /> <Var>d</Var>
            <Vec>r</Vec> <Op>=</Op> <Var>Δ</Var>
            <Var>K</Var>
          </span>
          <span className="text-slate-500 font-sans select-none">,</span>
          <span className="inline-flex items-center">
            <Var>F</Var>
            <Sub>x</Sub> <Op>=</Op> <Op>−</Op>
            <Frac
              num={
                <>
                  <Var>d</Var>
                  <Var>U</Var>
                </>
              }
              den={
                <>
                  <Var>d</Var>
                  <Var>x</Var>
                </>
              }
            />
          </span>
        </>
      );

    case 'unit-4-momentum':
      return wrap(
        <span className="inline-flex items-center">
          <Vec>J</Vec> <Op>=</Op> <BigInt /> <Vec>F</Vec>(<Var>t</Var>)<Var>d</Var>
          <Var>t</Var> <Op>=</Op> <Var>Δ</Var>
          <Vec>p</Vec>
        </span>
      );

    case 'unit-5-rotation':
      return wrap(
        <>
          <span className="inline-flex items-center">
            <BigSum /> <Vec>τ</Vec> <Op>=</Op> <Var>I</Var>
            <Vec>α</Vec>
          </span>
          <span className="text-slate-500 font-sans select-none">,</span>
          <span className="inline-flex items-center">
            <Vec>τ</Vec> <Op>=</Op> <Vec>r</Vec> <Cross /> <Vec>F</Vec>
          </span>
        </>
      );

    case 'unit-6-rotating-energy':
      return wrap(
        <>
          <span className="inline-flex items-center">
            <Vec>L</Vec> <Op>=</Op> <Vec>r</Vec> <Cross /> <Vec>p</Vec> <Op>=</Op> <Var>I</Var>
            <Vec>ω</Vec>
          </span>
          <span className="text-slate-500 font-sans select-none">,</span>
          <span className="inline-flex items-center">
            <Var>K</Var>
            <Sub>rot</Sub> <Op>=</Op> <Frac num="1" den="2" />
            <Var>I</Var>
            <Var>ω</Var>
            <Sup>2</Sup>
          </span>
        </>
      );

    case 'unit-7-oscillations':
      return wrap(
        <span className="inline-flex items-center">
          <Frac
            num={
              <>
                <Var>d</Var>
                <Sup>2</Sup>
                <Var>x</Var>
              </>
            }
            den={
              <>
                <Var>d</Var>
                <Var>t</Var>
                <Sup>2</Sup>
              </>
            }
          />{' '}
          <Op>+</Op> <Var>ω</Var>
          <Sub>0</Sub>
          <Sup>2</Sup>
          <Var>x</Var> <Op>=</Op> 0
        </span>
      );

    case 'unit-8-electrostatics':
      return wrap(
        <span className="inline-flex items-center">
          <BigContourInt /> <Vec>E</Vec> <Dot /> <Var>d</Var>
          <Vec>A</Vec> <Op>=</Op>{' '}
          <Frac
            num={
              <>
                <Var>Q</Var>
                <Sub>enc</Sub>
              </>
            }
            den={
              <>
                <Var>ε</Var>
                <Sub>0</Sub>
              </>
            }
          />
        </span>
      );

    case 'unit-9-potential':
      return wrap(
        <>
          <span className="inline-flex items-center">
            <Var>Δ</Var>
            <Var>V</Var> <Op>=</Op> <Op>−</Op>
            <BigInt /> <Vec>E</Vec> <Dot /> <Var>d</Var>
            <Vec>r</Vec>
          </span>
          <span className="text-slate-500 font-sans select-none">,</span>
          <span className="inline-flex items-center">
            <Vec>E</Vec> <Op>=</Op> <Op>−</Op>
            <Vec>∇</Vec>
            <Var>V</Var>
          </span>
        </>
      );

    case 'unit-10-capacitors':
      return wrap(
        <>
          <span className="inline-flex items-center">
            <Var>Q</Var> <Op>=</Op> <Var>C</Var>
            <Var>Δ</Var>
            <Var>V</Var>
          </span>
          <span className="text-slate-500 font-sans select-none">,</span>
          <span className="inline-flex items-center">
            <Var>U</Var>
            <Sub>C</Sub> <Op>=</Op> <Frac num="1" den="2" />
            <Var>C</Var>(<Var>Δ</Var>
            <Var>V</Var>)<Sup>2</Sup>
          </span>
        </>
      );

    case 'unit-11-circuits':
      return wrap(
        <>
          <span className="inline-flex items-center">
            <BigSum /> <Var>I</Var>
            <Sub>in</Sub> <Op>=</Op> <BigSum /> <Var>I</Var>
            <Sub>out</Sub>
          </span>
          <span className="text-slate-500 font-sans select-none">,</span>
          <span className="inline-flex items-center">
            <BigSum /> <Var>Δ</Var>
            <Var>V</Var> <Op>=</Op> 0
          </span>
        </>
      );

    case 'unit-12-magnetism':
      return wrap(
        <>
          <span className="inline-flex items-center">
            <BigContourInt /> <Vec>B</Vec> <Dot /> <Var>d</Var>
            <Vec>ℓ</Vec> <Op>=</Op> <Var>μ</Var>
            <Sub>0</Sub>
            <Var>I</Var>
            <Sub>enc</Sub>
          </span>
          <span className="text-slate-500 font-sans select-none">,</span>
          <span className="inline-flex items-center">
            <Vec>F</Vec>
            <Sub>B</Sub> <Op>=</Op> <Var>q</Var>(<Vec>v</Vec> <Cross /> <Vec>B</Vec>)
          </span>
        </>
      );

    case 'unit-13-induction':
      return wrap(
        <span className="inline-flex items-center">
          <Var>ℰ</Var> <Op>=</Op> <Op>−</Op>
          <Frac
            num={
              <>
                <Var>d</Var>
                <Var>Φ</Var>
                <Sub>B</Sub>
              </>
            }
            den={
              <>
                <Var>d</Var>
                <Var>t</Var>
              </>
            }
          />{' '}
          <Op>=</Op> <BigContourInt /> <Vec>E</Vec> <Dot /> <Var>d</Var>
          <Vec>ℓ</Vec>
        </span>
      );

    default:
      return wrap(<MathFormula rawLatex={fallbackEquation} fallbackText={fallbackEquation} />);
  }
};

export const UnitSubtopicEquation: React.FC<{
  subtopicId: string;
  course: UnitThemeVariant;
  fallbackEquation: string;
}> = ({ subtopicId, course, fallbackEquation }) => {
  // Shared per-page equation ink tokens (CSS vars set by the unit page root)
  void course;
  const secondaryTone = 'text-[color:var(--eq-soft,rgba(203,213,225,0.85))]';

  if (subtopicId.startsWith('sub-1-')) {
    return <Unit1SubtopicEquation subtopicId={subtopicId} />;
  }

  switch (subtopicId) {
    // ── Unit 2: Force & Translational Dynamics ──────────────────────────
    case 'sub-2-1':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            <Var>x</Var>
            <Sub>cm</Sub> <TightOp>=</TightOp>{' '}
            <Frac
              num={
                <>
                  ∑ <Var>m</Var>
                  <Sub>i</Sub>
                  <Var>x</Var>
                  <Sub>i</Sub>
                </>
              }
              den={
                <>
                  ∑ <Var>m</Var>
                  <Sub>i</Sub>
                </>
              }
            />
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Vec>r</Vec>
            <Sub>cm</Sub> <TightOp>=</TightOp>{' '}
            <Frac
              num={
                <>
                  ∫ <Vec>r</Vec> <Var>dm</Var>
                </>
              }
              den={
                <>
                  ∫ <Var>dm</Var>
                </>
              }
            />
          </div>
        </div>
      );

    case 'sub-2-2':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <BigSum /> <Vec>F</Vec>
            <Sub>ext</Sub> <TightOp>=</TightOp> <Var>m</Var>
            <Vec>a</Vec>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>F</Var>
            <Sub>N</Sub> <TightOp>=</TightOp> <Var>mg</Var> cos<Var>θ</Var>
          </div>
        </div>
      );

    case 'sub-2-3':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <Vec>F</Vec>
            <Sub>A on B</Sub> <TightOp>=</TightOp> <TightOp>−</TightOp>
            <Vec>F</Vec>
            <Sub>B on A</Sub>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <BigSum /> <Vec>F</Vec>
            <Sub>int</Sub> <TightOp>=</TightOp> 0
          </div>
        </div>
      );

    case 'sub-2-4':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <BigSum /> <Vec>F</Vec>
            <Sub>i</Sub> <TightOp>=</TightOp> 0
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Vec>v</Vec> <TightOp>=</TightOp> <span className="font-sans not-italic text-[0.9em]">const</span>
          </div>
        </div>
      );

    case 'sub-2-5':
      return (
        <div className="flex items-center justify-center font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-none">
          <span className="whitespace-nowrap">
            <Vec>a</Vec>
            <Sub>sys</Sub> <TightOp>=</TightOp>{' '}
            <Frac
              num={
                <>
                  ∑ <Vec>F</Vec>
                  <Sub>ext</Sub>
                </>
              }
              den={
                <>
                  <Var>m</Var>
                  <Sub>sys</Sub>
                </>
              }
            />
          </span>
        </div>
      );

    case 'sub-2-6':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            <Var>F</Var>
            <Sub>g</Sub> <TightOp>=</TightOp> <Var>G</Var>
            <Frac
              num={
                <>
                  <Var>m</Var>
                  <Sub>1</Sub>
                  <Var>m</Var>
                  <Sub>2</Sub>
                </>
              }
              den={
                <>
                  <Var>r</Var>
                  <Sup>2</Sup>
                </>
              }
            />
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>g</Var> <TightOp>=</TightOp> <Var>G</Var>
            <Frac
              num={<Var>M</Var>}
              den={
                <>
                  <Var>r</Var>
                  <Sup>2</Sup>
                </>
              }
            />
          </div>
        </div>
      );

    case 'sub-2-7':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <Var>F</Var>
            <Sub>f,s</Sub> <TightOp>≤</TightOp> <Var>μ</Var>
            <Sub>s</Sub>
            <Var>F</Var>
            <Sub>N</Sub>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>F</Var>
            <Sub>f,k</Sub> <TightOp>=</TightOp> <Var>μ</Var>
            <Sub>k</Sub>
            <Var>F</Var>
            <Sub>N</Sub>
          </div>
        </div>
      );

    case 'sub-2-8':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <Vec>F</Vec>
            <Sub>s</Sub> <TightOp>=</TightOp> <TightOp>−</TightOp>
            <Var>k</Var>
            <Var>Δ</Var>
            <Vec>x</Vec>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>k</Var>
            <Sub>par</Sub> <TightOp>=</TightOp> ∑ <Var>k</Var>
            <Sub>i</Sub>
          </div>
        </div>
      );

    case 'sub-2-9':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            <Vec>F</Vec>
            <Sub>r</Sub> <TightOp>=</TightOp> <TightOp>−</TightOp>
            <Var>k</Var>
            <Vec>v</Vec>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>v</Var>
            <Sub>T</Sub> <TightOp>=</TightOp> <Frac num={<Var>mg</Var>} den={<Var>k</Var>} />
          </div>
        </div>
      );

    case 'sub-2-10':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            <Var>a</Var>
            <Sub>c</Sub> <TightOp>=</TightOp>{' '}
            <Frac
              num={
                <>
                  <Var>v</Var>
                  <Sup>2</Sup>
                </>
              }
              den={<Var>r</Var>}
            />
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>T</Var>
            <Sup>2</Sup> <TightOp>=</TightOp>{' '}
            <Frac
              num={
                <>
                  4π<Sup>2</Sup>
                </>
              }
              den={<Var>GM</Var>}
            />
            <Var>R</Var>
            <Sup>3</Sup>
          </div>
        </div>
      );

    // ── Unit 3: Work, Energy, and Power ─────────────────────────────────
    case 'sub-3-1':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            <Var>K</Var> <TightOp>=</TightOp> <Frac num="1" den="2" />
            <Var>m</Var>
            <Var>v</Var>
            <Sup>2</Sup>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>K</Var>
            <Sub>obs</Sub> <TightOp>=</TightOp> <Frac num="1" den="2" />
            <Var>m</Var>|<Vec>v</Vec>
            <Sub>rel</Sub>|<Sup>2</Sup>
          </div>
        </div>
      );

    case 'sub-3-2':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            <Var>W</Var> <TightOp>=</TightOp> <BigInt sub="a" sup="b" />
            <Vec>F</Vec> <TightOp>·</TightOp> d<Vec>r</Vec>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            Δ<Var>K</Var> <TightOp>=</TightOp> Σ<Var>W</Var>
            <Sub>i</Sub> <TightOp>=</TightOp> <Var>F</Var>
            <Var>d</Var> cos<Var>θ</Var>
          </div>
        </div>
      );

    case 'sub-3-3':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            Δ<Var>U</Var> <TightOp>=</TightOp> <TightOp>−</TightOp>
            <BigInt sub="a" sup="b" />
            <Vec>F</Vec>
            <Sub>cf</Sub> <TightOp>·</TightOp> d<Vec>r</Vec>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>F</Var>
            <Sub>x</Sub> <TightOp>=</TightOp> <TightOp>−</TightOp>
            <Frac num={<>d<Var>U</Var></>} den={<>d<Var>x</Var></>} />
            <span className="mx-1.5 text-slate-500">·</span>
            <Var>U</Var>
            <Sub>s</Sub> <TightOp>=</TightOp> <Frac num="1" den="2" />
            <Var>k</Var>(Δ<Var>x</Var>)<Sup>2</Sup>
          </div>
        </div>
      );

    case 'sub-3-4':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            <Var>E</Var>
            <Sub>mech</Sub> <TightOp>=</TightOp> <Var>K</Var> <TightOp>+</TightOp> <Var>U</Var>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            Δ<Var>E</Var>
            <Sub>sys</Sub> <TightOp>=</TightOp> <Var>W</Var>
            <Sub>ext</Sub>
            <span className="mx-1.5 text-slate-500">·</span>
            Δ<Var>K</Var> <TightOp>+</TightOp> Δ<Var>U</Var> <TightOp>=</TightOp> 0
          </div>
        </div>
      );

    case 'sub-3-5':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            <Var>P</Var>
            <Sub>avg</Sub> <TightOp>=</TightOp>{' '}
            <Frac num={<>Δ<Var>E</Var></>} den={<>Δ<Var>t</Var></>} /> <TightOp>=</TightOp>{' '}
            <Frac num={<Var>W</Var>} den={<>Δ<Var>t</Var></>} />
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>P</Var>
            <Sub>inst</Sub> <TightOp>=</TightOp>{' '}
            <Frac num={<>d<Var>W</Var></>} den={<>d<Var>t</Var></>} /> <TightOp>=</TightOp>{' '}
            <Var>F</Var>
            <Sub>∥</Sub>
            <Var>v</Var>
          </div>
        </div>
      );

    // ── Unit 4: Linear Momentum ─────────────────────────────────────────
    case 'sub-4-1':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            <Vec>p</Vec> <TightOp>=</TightOp> <Var>m</Var>
            <Vec>v</Vec>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Vec>p</Vec>
            <Sub>sys</Sub> <TightOp>=</TightOp> <BigSum />
            <Var>m</Var>
            <Sub>i</Sub>
            <Vec>v</Vec>
            <Sub>i</Sub>
          </div>
        </div>
      );

    case 'sub-4-2':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            <Vec>J</Vec> <TightOp>=</TightOp> <BigInt /> <Vec>F</Vec>
            <Sub>net</Sub> <Var>dt</Var> <TightOp>=</TightOp> Δ<Vec>p</Vec>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Vec>F</Vec>
            <Sub>net</Sub> <TightOp>=</TightOp>{' '}
            <Frac num={<>d<Vec>p</Vec></>} den={<>d<Var>t</Var></>} /> <TightOp>=</TightOp>{' '}
            <Frac num={<>d<Var>m</Var></>} den={<>d<Var>t</Var></>} />
            <Vec>v</Vec>
          </div>
        </div>
      );

    case 'sub-4-3':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            <Vec>v</Vec>
            <Sub>cm</Sub> <TightOp>=</TightOp>{' '}
            <Frac num={<><BigSum /> <Var>m</Var><Sub>i</Sub><Vec>v</Vec><Sub>i</Sub></>} den={<><BigSum /> <Var>m</Var><Sub>i</Sub></>} />
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <BigSum /> <Vec>p</Vec>
            <Sub>i</Sub> <TightOp>=</TightOp> <BigSum /> <Vec>p</Vec>
            <Sub>f</Sub>
          </div>
        </div>
      );

    case 'sub-4-4':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            <Var>K</Var>
            <Sub>sys,i</Sub> <TightOp>=</TightOp> <Var>K</Var>
            <Sub>sys,f</Sub>
            <span className="font-sans text-[0.78rem] text-[color:var(--eq-sep,rgba(148,163,184,0.7))] ml-1.5">(elastic)</span>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>K</Var>
            <Sub>sys,f</Sub> <TightOp>&lt;</TightOp> <Var>K</Var>
            <Sub>sys,i</Sub>
            <span className="mx-1 text-slate-500">·</span>Δ<Var>E</Var>
            <Sub>nc</Sub> <TightOp>&gt;</TightOp> 0
          </div>
        </div>
      );

    // ── Unit 5: Torque and Rotational Dynamics ──────────────────────────
    case 'sub-5-1':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            <Var>ω</Var> <TightOp>=</TightOp> <Frac num={<>d<Var>θ</Var></>} den={<>d<Var>t</Var></>} />
            <span className="mx-1.5 text-slate-500">·</span>
            <Var>α</Var> <TightOp>=</TightOp> <Frac num={<>d<Var>ω</Var></>} den={<>d<Var>t</Var></>} />
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            Δ<Var>θ</Var> <TightOp>=</TightOp> <Var>ω</Var>
            <Sub>0</Sub>
            <Var>t</Var> <TightOp>+</TightOp> <Frac num="1" den="2" />
            <Var>α</Var>
            <Var>t</Var>
            <Sup>2</Sup>
          </div>
        </div>
      );

    case 'sub-5-2':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            Δ<Var>s</Var> <TightOp>=</TightOp> <Var>r</Var>Δ<Var>θ</Var>
            <span className="mx-1.5 text-slate-500">·</span>
            <Var>v</Var> <TightOp>=</TightOp> <Var>r</Var><Var>ω</Var>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>a</Var><Sub>T</Sub> <TightOp>=</TightOp> <Var>r</Var><Var>α</Var>
            <span className="mx-1.5 text-slate-500">·</span>
            <Var>a</Var><Sub>c</Sub> <TightOp>=</TightOp> <Var>r</Var><Var>ω</Var><Sup>2</Sup>
          </div>
        </div>
      );

    case 'sub-5-3':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            <Vec>τ</Vec> <TightOp>=</TightOp> <Vec>r</Vec> <TightOp>×</TightOp> <Vec>F</Vec>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>τ</Var> <TightOp>=</TightOp> <Var>r</Var><Var>F</Var>sin<Var>θ</Var>
            <span className="mx-1.5 text-slate-500">·</span>
            <Var>r</Var><Sub>⊥</Sub><Var>F</Var>
          </div>
        </div>
      );

    case 'sub-5-4':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            <Var>I</Var> <TightOp>=</TightOp> ∫ <Var>r</Var><Sup>2</Sup> <Var>dm</Var>
            <span className="mx-1.5 text-slate-500">·</span>
            ∑<Var>m</Var><Sub>i</Sub><Var>r</Var><Sub>i</Sub><Sup>2</Sup>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>I</Var>′ <TightOp>=</TightOp> <Var>I</Var><Sub>cm</Sub> <TightOp>+</TightOp> <Var>M</Var><Var>d</Var><Sup>2</Sup>
          </div>
        </div>
      );

    case 'sub-5-5':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            ∑<Var>τ</Var><Sub>i</Sub> <TightOp>=</TightOp> 0
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>ω</Var> <TightOp>=</TightOp> const <span className="mx-1 text-slate-500">⇔</span> <Var>α</Var> <TightOp>=</TightOp> 0
          </div>
        </div>
      );

    case 'sub-5-6':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            <Var>α</Var><Sub>sys</Sub> <TightOp>=</TightOp>{' '}
            <Frac
              num={
                <>
                  ∑<Var>τ</Var>
                </>
              }
              den={
                <>
                  <Var>I</Var><Sub>sys</Sub>
                </>
              }
            />{' '}
            <TightOp>=</TightOp>{' '}
            <Frac
              num={
                <>
                  <Var>τ</Var><Sub>net</Sub>
                </>
              }
              den={
                <>
                  <Var>I</Var><Sub>sys</Sub>
                </>
              }
            />
          </div>
        </div>
      );

    // ── Unit 6: Energy and Momentum of Rotating Systems ─────────────────
    case 'sub-6-1':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap">
            <Var>K</Var><Sub>rot</Sub> <TightOp>=</TightOp> <Frac num="1" den="2" /><Var>I</Var><Var>ω</Var><Sup>2</Sup>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>K</Var><Sub>tot</Sub> <TightOp>=</TightOp> <Frac num="1" den="2" /><Var>M</Var><Var>v</Var><Sub>cm</Sub><Sup>2</Sup> <TightOp>+</TightOp> <Frac num="1" den="2" /><Var>I</Var><Sub>cm</Sub><Var>ω</Var><Sup>2</Sup>
          </div>
        </div>
      );

    case 'sub-6-2':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap inline-flex items-center">
            <Var>W</Var> <TightOp>=</TightOp>{' '}
            <BigInt
              sub={
                <>
                  <Var>θ</Var><Sub>1</Sub>
                </>
              }
              sup={
                <>
                  <Var>θ</Var><Sub>2</Sub>
                </>
              }
            />
            <Var>τ</Var> <Var>d</Var><Var>θ</Var>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>W</Var><Sub>net</Sub> <TightOp>=</TightOp> <Var>Δ</Var><Var>K</Var><Sub>rot</Sub> <TightOp>=</TightOp> <Var>τ</Var><Var>Δ</Var><Var>θ</Var>
          </div>
        </div>
      );

    case 'sub-6-3':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap inline-flex items-center">
            <Var>Δ</Var><Var>L</Var> <TightOp>=</TightOp>{' '}
            <BigInt
              sub={
                <>
                  <Var>t</Var><Sub>1</Sub>
                </>
              }
              sup={
                <>
                  <Var>t</Var><Sub>2</Sub>
                </>
              }
            />
            <Var>τ</Var> <Var>d</Var><Var>t</Var>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>L</Var> <TightOp>=</TightOp> <Var>I</Var><Var>ω</Var> <TightOp>=</TightOp> <Var>r</Var> <TightOp>×</TightOp> <Var>p</Var>
          </div>
        </div>
      );

    case 'sub-6-4':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap inline-flex items-center">
            <BigSum /> <Var>L</Var><Sub>i</Sub> <TightOp>=</TightOp> <BigSum /> <Var>L</Var><Sub>f</Sub>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>I</Var><Sub>0</Sub><Var>ω</Var><Sub>0</Sub> <TightOp>=</TightOp> <Var>I</Var><Sub>f</Sub><Var>ω</Var><Sub>f</Sub>
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1">·</span>
            <BigSum /><Var>τ</Var><Sub>ext</Sub> <TightOp>=</TightOp> 0
          </div>
        </div>
      );

    case 'sub-6-5':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap inline-flex items-center">
            <Var>K</Var><Sub>tot</Sub> <TightOp>=</TightOp> <Var>K</Var><Sub>trans</Sub> <TightOp>+</TightOp> <Var>K</Var><Sub>rot</Sub>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>v</Var><Sub>cm</Sub> <TightOp>=</TightOp> <Var>r</Var><Var>ω</Var>
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1">·</span>
            <Var>a</Var><Sub>cm</Sub> <TightOp>=</TightOp> <Var>r</Var><Var>α</Var>
          </div>
        </div>
      );

    case 'sub-6-6':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap inline-flex items-center">
            <Var>E</Var><Sub>tot</Sub> <TightOp>=</TightOp> <TightOp>−</TightOp>
            <Frac num={<><Var>G</Var><Var>M</Var><Var>m</Var></>} den={<>2<Var>r</Var></>} />
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>v</Var><Sub>esc</Sub> <TightOp>=</TightOp> √(2<Var>G</Var><Var>M</Var>/<Var>r</Var>)
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1">·</span>
            <Var>K</Var> <TightOp>=</TightOp> <TightOp>−</TightOp>½<Var>U</Var>
          </div>
        </div>
      );

    // ── Unit 7: Oscillations ────────────────────────────────────────────
    case 'sub-7-1':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap inline-flex items-center">
            <Var>F</Var><Sub>x</Sub> <TightOp>=</TightOp> <TightOp>−</TightOp><Var>k</Var>Δ<Var>x</Var>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <BigSum /><Var>F</Var> <TightOp>=</TightOp> 0 at <Var>x</Var><Sub>eq</Sub>
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1">·</span>
            <Var>F</Var><Sub>x</Sub> ∥ −Δ<Var>x</Var>
          </div>
        </div>
      );

    case 'sub-7-2':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap inline-flex items-center">
            <Var>T</Var> <TightOp>=</TightOp>{' '}
            <Frac num={<>2π</>} den={<Var>ω</Var>} /> <TightOp>=</TightOp>{' '}
            <Frac num="1" den={<Var>f</Var>} />
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>T</Var><Sub>s</Sub> <TightOp>=</TightOp> 2π√(<Var>m</Var>/<Var>k</Var>)
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1">·</span>
            <Var>T</Var><Sub>p</Sub> <TightOp>=</TightOp> 2π√(<Var>l</Var>/<Var>g</Var>)
          </div>
        </div>
      );

    case 'sub-7-3':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap inline-flex items-center">
            <Var>x</Var> <TightOp>=</TightOp> <Var>A</Var>cos(<Var>ω</Var><Var>t</Var> <TightOp>+</TightOp> <Var>φ</Var>)
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>a</Var> <TightOp>=</TightOp> <TightOp>−</TightOp><Var>ω</Var><Sup>2</Sup><Var>x</Var>
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1">·</span>
            <Var>v</Var><Sub>max</Sub> <TightOp>=</TightOp> <Var>A</Var><Var>ω</Var>
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1">·</span>
            <Var>a</Var><Sub>max</Sub> <TightOp>=</TightOp> <Var>A</Var><Var>ω</Var><Sup>2</Sup>
          </div>
        </div>
      );

    case 'sub-7-4':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap inline-flex items-center">
            <Var>E</Var><Sub>total</Sub> <TightOp>=</TightOp> <Var>U</Var> <TightOp>+</TightOp> <Var>K</Var> <TightOp>=</TightOp>{' '}
            <Frac num="1" den="2" /><Var>k</Var><Var>A</Var><Sup>2</Sup>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>K</Var><Sub>min</Sub> <TightOp>=</TightOp> 0 at ±<Var>A</Var>
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1">·</span>
            <Var>K</Var><Sub>max</Sub> at <Var>U</Var><Sub>min</Sub>
          </div>
        </div>
      );

    case 'sub-7-5':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap inline-flex items-center">
            <Var>T</Var><Sub>phys</Sub> <TightOp>=</TightOp> 2π√(<Var>I</Var>/(<Var>m</Var><Var>g</Var><Var>d</Var>))
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>T</Var><Sub>p</Sub> <TightOp>=</TightOp> 2π√(<Var>ℓ</Var>/<Var>g</Var>)
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1">·</span>
            <Var>I</Var><Var>α</Var> <TightOp>=</TightOp> <TightOp>−</TightOp><Var>k</Var>Δ<Var>θ</Var>
          </div>
        </div>
      );

    // ── Unit 8: Electric Charges, Fields, and Gauss's Law ───────────────
    case 'sub-8-1':
      return (
        <div className="flex items-center justify-center font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <span className="whitespace-nowrap">
            |<Vec>F</Vec>
            <Sub>E</Sub>| <TightOp>=</TightOp>{' '}
            <Frac
              num="1"
              den={
                <>
                  4π<Var>ε</Var>
                </>
              }
            />
            <Frac
              num={
                <>
                  |<Var>q</Var>
                  <Sub>1</Sub>
                  <Var>q</Var>
                  <Sub>2</Sub>|
                </>
              }
              den={
                <>
                  <Var>r</Var>
                  <Sup>2</Sup>
                </>
              }
            />
          </span>
        </div>
      );

    case 'sub-8-2':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <BigSum /> <Var>Q</Var>
            <Sub>i</Sub> <TightOp>=</TightOp> <BigSum /> <Var>Q</Var>
            <Sub>f</Sub>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>Q</Var> <TightOp>=</TightOp> (<Var>N</Var>
            <Sub>p</Sub> <TightOp>−</TightOp> <Var>N</Var>
            <Sub>e</Sub>)<Var>e</Var>
          </div>
        </div>
      );

    case 'sub-8-3':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <Vec>F</Vec> <TightOp>=</TightOp> <Var>q</Var>(<Vec>E</Vec> <TightOp>+</TightOp>{' '}
            <Vec>v</Vec> <Cross /> <Vec>B</Vec>)
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Vec>E</Vec> <TightOp>=</TightOp> <Frac num={<Vec>F</Vec>} den={<Var>q</Var>} />
          </div>
        </div>
      );

    case 'sub-8-4':
      return (
        <div className="flex items-center justify-center font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <span className="whitespace-nowrap">
            <Vec>E</Vec> <TightOp>=</TightOp>{' '}
            <Frac
              num="1"
              den={
                <>
                  4π<Var>ε</Var>
                  <Sub>0</Sub>
                </>
              }
            />
            <BigInt />
            <Frac
              num={<Var>dq</Var>}
              den={
                <>
                  <Var>r</Var>
                  <Sup>2</Sup>
                </>
              }
            />
            <UnitHat>r</UnitHat>
          </span>
        </div>
      );

    case 'sub-8-5':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <Var>Φ</Var>
            <Sub>E</Sub> <TightOp>=</TightOp> <BigInt /> <Vec>E</Vec> <Dot /> <Var>d</Var>
            <Vec>A</Vec>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>Φ</Var>
            <Sub>E</Sub> <TightOp>=</TightOp> <Var>EA</Var> cos<Var>θ</Var>
          </div>
        </div>
      );

    case 'sub-8-6':
      return (
        <div className="flex items-center justify-center font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <span className="whitespace-nowrap">
            <BigContourInt /> <Vec>E</Vec> <Dot /> <Var>d</Var>
            <Vec>A</Vec> <TightOp>=</TightOp>{' '}
            <Frac
              num={
                <>
                  <Var>Q</Var>
                  <Sub>enc</Sub>
                </>
              }
              den={
                <>
                  <Var>ε</Var>
                  <Sub>0</Sub>
                </>
              }
            />
          </span>
        </div>
      );

    // ── Unit 9: Electric Potential ──────────────────────────────────────
    case 'sub-9-1':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <Var>U</Var>
            <Sub>E</Sub> <TightOp>=</TightOp>{' '}
            <Frac
              num={<>1</>}
              den={
                <>
                  4<Var>πε</Var>
                  <Sub>0</Sub>
                </>
              }
            />{' '}
            <Frac
              num={
                <>
                  <Var>q</Var>
                  <Sub>1</Sub>
                  <Var>q</Var>
                  <Sub>2</Sub>
                </>
              }
              den={<Var>r</Var>}
            />
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>U</Var>
            <Sub>sys</Sub> <TightOp>=</TightOp> <BigSum />
            <Sub>i&lt;j</Sub> <Var>k</Var>
            <Frac
              num={
                <>
                  <Var>q</Var>
                  <Sub>i</Sub>
                  <Var>q</Var>
                  <Sub>j</Sub>
                </>
              }
              den={
                <>
                  <Var>r</Var>
                  <Sub>ij</Sub>
                </>
              }
            />
          </div>
        </div>
      );

    case 'sub-9-2':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <Var>V</Var> <TightOp>=</TightOp>{' '}
            <Frac
              num={<>1</>}
              den={
                <>
                  4<Var>πε</Var>
                  <Sub>0</Sub>
                </>
              }
            />{' '}
            <BigInt />{' '}
            <Frac
              num={
                <>
                  <Var>d</Var>
                  <Var>q</Var>
                </>
              }
              den={<Var>r</Var>}
            />
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>E</Var>
            <Sub>x</Sub> <TightOp>=</TightOp> <TightOp>−</TightOp>
            <Frac
              num={
                <>
                  <Var>d</Var>
                  <Var>V</Var>
                </>
              }
              den={
                <>
                  <Var>d</Var>
                  <Var>x</Var>
                </>
              }
            />
          </div>
        </div>
      );

    case 'sub-9-3':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <Var>Δ</Var>
            <Var>U</Var>
            <Sub>E</Sub> <TightOp>=</TightOp> <Var>q</Var>
            <Var>Δ</Var>
            <Var>V</Var>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>Δ</Var>
            <Var>K</Var> <TightOp>+</TightOp> <Var>Δ</Var>
            <Var>U</Var>
            <Sub>E</Sub> <TightOp>=</TightOp> 0
          </div>
        </div>
      );

    // ── Unit 10: Conductors and Capacitors ─────────────────────────────
    case 'sub-10-1':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <Vec>E</Vec>
            <Sub>in</Sub> <TightOp>=</TightOp> 0<span className="text-slate-500 font-sans mx-1.5">,</span>
            <Var>E</Var>
            <Sub>⊥</Sub> <TightOp>=</TightOp>{' '}
            <Frac
              num={<Var>σ</Var>}
              den={
                <>
                  <Var>ε</Var>
                  <Sub>0</Sub>
                </>
              }
            />
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>V</Var>
            <Sub>surf</Sub> <TightOp>=</TightOp> const
          </div>
        </div>
      );

    case 'sub-10-2':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <Var>V</Var>
            <Sub>1</Sub> <TightOp>=</TightOp> <Var>V</Var>
            <Sub>2</Sub>
            <span className="text-slate-500 font-sans mx-1.5">,</span>
            <Frac
              num={
                <>
                  <Var>Q</Var>
                  <Sub>1</Sub>
                </>
              }
              den={
                <>
                  <Var>R</Var>
                  <Sub>1</Sub>
                </>
              }
            />{' '}
            <TightOp>=</TightOp>{' '}
            <Frac
              num={
                <>
                  <Var>Q</Var>
                  <Sub>2</Sub>
                </>
              }
              den={
                <>
                  <Var>R</Var>
                  <Sub>2</Sub>
                </>
              }
            />
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>V</Var>
            <Sub>ground</Sub> <TightOp>=</TightOp> 0
          </div>
        </div>
      );

    case 'sub-10-3':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <Var>C</Var> <TightOp>=</TightOp>{' '}
            <Frac
              num={<Var>Q</Var>}
              den={
                <>
                  <Var>Δ</Var>
                  <Var>V</Var>
                </>
              }
            />{' '}
            <TightOp>=</TightOp>{' '}
            <Frac
              num={
                <>
                  <Var>κ</Var>
                  <Var>ε</Var>
                  <Sub>0</Sub>
                  <Var>A</Var>
                </>
              }
              den={<Var>d</Var>}
            />
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>U</Var>
            <Sub>C</Sub> <TightOp>=</TightOp> <Frac num="1" den="2" />
            <Var>Q</Var>
            <Var>Δ</Var>
            <Var>V</Var>
            <span className="text-slate-500 font-sans mx-1.5">,</span>
            <Var>E</Var> <TightOp>=</TightOp>{' '}
            <Frac
              num={<Var>Q</Var>}
              den={
                <>
                  <Var>ε</Var>
                  <Sub>0</Sub>
                  <Var>A</Var>
                </>
              }
            />
          </div>
        </div>
      );

    case 'sub-10-4':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <Var>κ</Var> <TightOp>=</TightOp>{' '}
            <Frac
              num={<Var>ε</Var>}
              den={
                <>
                  <Var>ε</Var>
                  <Sub>0</Sub>
                </>
              }
            />{' '}
            <TightOp>=</TightOp>{' '}
            <Frac
              num={
                <>
                  <Var>E</Var>
                  <Sub>0</Sub>
                </>
              }
              den={<Var>E</Var>}
            />
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>C</Var> <TightOp>=</TightOp> <Var>κ</Var>
            <Var>C</Var>
            <Sub>0</Sub>
            <span className="text-slate-500 font-sans mx-1.5">,</span>
            <Vec>E</Vec>
            <Sub>net</Sub> <TightOp>=</TightOp> <Vec>E</Vec>
            <Sub>0</Sub> <TightOp>+</TightOp> <Vec>E</Vec>
            <Sub>ind</Sub>
          </div>
        </div>
      );

    // ── Unit 11: Electric Circuits ──────────────────────────────────────
    case 'sub-11-1':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <Var>I</Var> <TightOp>=</TightOp>{' '}
            <Frac
              num={
                <>
                  <Var>d</Var>
                  <Var>q</Var>
                </>
              }
              den={
                <>
                  <Var>d</Var>
                  <Var>t</Var>
                </>
              }
            />{' '}
            <TightOp>=</TightOp> <Var>n</Var>
            <Var>q</Var>
            <Var>v</Var>
            <Sub>d</Sub>
            <Var>A</Var>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Vec>E</Vec> <TightOp>=</TightOp> <Var>ρ</Var>
            <Vec>J</Vec>
            <span className="text-slate-500 font-sans mx-1.5">,</span>
            <Var>I</Var> <TightOp>=</TightOp> <BigInt /> <Vec>J</Vec>
            <Dot />
            <Var>d</Var>
            <Vec>A</Vec>
          </div>
        </div>
      );

    case 'sub-11-2':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <Var>I</Var>
            <Sub>open</Sub> <TightOp>=</TightOp> 0{' '}
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1">·</span>{' '}
            <TightOp>Δ</TightOp>
            <Var>V</Var>
            <Sub>short</Sub> <TightOp>=</TightOp> 0
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            Conventional <Var>I</Var> (+ <TightOp>→</TightOp> −)
          </div>
        </div>
      );

    case 'sub-11-3':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <Var>R</Var> <TightOp>=</TightOp>{' '}
            <Frac
              num={
                <>
                  <Var>ρ</Var>
                  <Var>ℓ</Var>
                </>
              }
              den={<Var>A</Var>}
            />
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1.5">·</span>
            <Var>I</Var> <TightOp>=</TightOp>{' '}
            <Frac
              num={
                <>
                  <TightOp>Δ</TightOp>
                  <Var>V</Var>
                </>
              }
              den={<Var>R</Var>}
            />
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>R</Var> <TightOp>=</TightOp> <BigInt />{' '}
            <Frac
              num={
                <>
                  <Var>ρ</Var>(<Var>ℓ</Var>)<Var>d</Var>
                  <Var>ℓ</Var>
                </>
              }
              den={<Var>A</Var>}
            />
          </div>
        </div>
      );

    case 'sub-11-4':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <Var>P</Var> <TightOp>=</TightOp> <Var>I</Var>
            <TightOp>Δ</TightOp>
            <Var>V</Var>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>P</Var> <TightOp>=</TightOp> <Var>I</Var>
            <Sup>2</Sup>
            <Var>R</Var> <TightOp>=</TightOp>{' '}
            <Frac
              num={
                <>
                  <TightOp>Δ</TightOp>
                  <Var>V</Var>
                  <Sup>2</Sup>
                </>
              }
              den={<Var>R</Var>}
            />
          </div>
        </div>
      );

    case 'sub-11-5':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.82rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <Var>R</Var>
            <Sub>eq,s</Sub>
            <TightOp>=</TightOp>
            <BigSum />
            <Var>R</Var>
            <Sub>i</Sub>
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1">·</span>
            <Frac num="1" den={<><Var>R</Var><Sub>eq,p</Sub></>} />
            <TightOp>=</TightOp>
            <BigSum />
            <Frac num="1" den={<><Var>R</Var><Sub>i</Sub></>} />
          </div>
          <div className={`text-[0.76rem] ${secondaryTone} whitespace-nowrap`}>
            <TightOp>Δ</TightOp>
            <Var>V</Var>
            <Sub>term</Sub> <TightOp>=</TightOp> <Var>ℰ</Var> <TightOp>−</TightOp>{' '}
            <Var>I</Var>
            <Var>r</Var>
          </div>
        </div>
      );

    case 'sub-11-6':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <BigSum /> <TightOp>Δ</TightOp>
            <Var>V</Var> <TightOp>=</TightOp> 0
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <TightOp>Δ</TightOp>
            <Var>U</Var>
            <Sub>E</Sub> <TightOp>=</TightOp> <Var>q</Var>
            <TightOp>Δ</TightOp>
            <Var>V</Var>
          </div>
        </div>
      );

    case 'sub-11-7':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <BigSum /> <Var>I</Var>
            <Sub>in</Sub> <TightOp>=</TightOp> <BigSum /> <Var>I</Var>
            <Sub>out</Sub>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <TightOp>Δ</TightOp>
            <Var>Q</Var>
            <Sub>in</Sub> <TightOp>=</TightOp> <TightOp>Δ</TightOp>
            <Var>Q</Var>
            <Sub>out</Sub>
          </div>
        </div>
      );

    case 'sub-11-8':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <Var>τ</Var> <TightOp>=</TightOp> <Var>R</Var>
            <Sub>eq</Sub>
            <Var>C</Var>
            <Sub>eq</Sub>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>ℰ</Var> <TightOp>=</TightOp> <Var>R</Var>
            <Frac num={<>d<Var>q</Var></>} den={<>d<Var>t</Var></>} /> <TightOp>+</TightOp>{' '}
            <Frac num={<Var>q</Var>} den={<Var>C</Var>} />
          </div>
        </div>
      );

    // ── Unit 11 Summary: 3D Circuit Workbench & MNA Solver ──────────────
    case 'sub-11-summary':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap">
            <BigSum /> <Var>I</Var>
            <Sub>in</Sub> <TightOp>=</TightOp> <BigSum /> <Var>I</Var>
            <Sub>out</Sub>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <BigSum /> <Var>Δ</Var>
            <Var>V</Var> <TightOp>=</TightOp> 0
          </div>
        </div>
      );

    // ── Unit 12: Magnetic Fields and Electromagnetism ───────────────────
    case 'sub-12-1':
      return (
        <div className="flex flex-col items-center gap-1.5 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-snug">
          <div className="whitespace-nowrap inline-flex items-center">
            <BigContourInt /> <Vec>B</Vec> <Dot /> <Var>d</Var>
            <Vec>A</Vec> <TightOp>=</TightOp> 0
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>μ</Var>
            <Sub>0</Sub> <TightOp>=</TightOp> 4π × 10<sup className="text-[0.72em] leading-none">−7</sup> T·m/A
          </div>
        </div>
      );

    case 'sub-12-2':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap inline-flex items-center">
            <Vec>F</Vec><Sub>B</Sub> <TightOp>=</TightOp> <Var>q</Var>(<Vec>v</Vec> <Cross /> <Vec>B</Vec>)
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap`}>
            <Var>v</Var> <TightOp>=</TightOp> <Var>E</Var>/<Var>B</Var>
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1">·</span>
            Δ<Var>V</Var><Sub>H</Sub> <TightOp>=</TightOp> <Var>I</Var><Var>B</Var><Sub>⊥</Sub>/(<Var>n</Var><Var>q</Var><Var>t</Var>)
          </div>
        </div>
      );

    case 'sub-12-3':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap inline-flex items-center">
            d<Vec>B</Vec> <TightOp>=</TightOp>{' '}
            <Frac num={<><Var>μ</Var><Sub>0</Sub></>} den={<>4π</>} />
            <Frac
              num={<><Var>I</Var>(d<Vec>ℓ</Vec> <Cross /> <Var>r̂</Var>)</>}
              den={<><Var>r</Var><Sup>2</Sup></>}
            />
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap inline-flex items-center`}>
            <Var>B</Var><Sub>loop</Sub> <TightOp>=</TightOp> <Var>μ</Var><Sub>0</Sub><Var>I</Var>/(2<Var>R</Var>)
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1">·</span>
            <Vec>F</Vec><Sub>B</Sub> <TightOp>=</TightOp> <BigInt /><Var>I</Var>(d<Vec>ℓ</Vec> <Cross /> <Vec>B</Vec>)
          </div>
        </div>
      );

    case 'sub-12-4':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap inline-flex items-center">
            <BigContourInt /> <Vec>B</Vec> <Dot /> d<Vec>ℓ</Vec> <TightOp>=</TightOp> <Var>μ</Var><Sub>0</Sub><Var>I</Var><Sub>enc</Sub>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap inline-flex items-center`}>
            <Var>B</Var><Sub>wire</Sub> <TightOp>=</TightOp> <Var>μ</Var><Sub>0</Sub><Var>I</Var>/(2π<Var>r</Var>)
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1">·</span>
            <Var>B</Var><Sub>sol</Sub> <TightOp>=</TightOp> <Var>μ</Var><Sub>0</Sub><Var>n</Var><Var>I</Var>
          </div>
        </div>
      );

    // ── Unit 13: Electromagnetic Induction ───────────────────────────────
    case 'sub-13-1':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap inline-flex items-center">
            <Var>Φ</Var><Sub>B</Sub> <TightOp>=</TightOp> <BigInt /> <Vec>B</Vec> <Dot /> d<Vec>A</Vec>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap inline-flex items-center`}>
            <Var>Φ</Var><Sub>B</Sub> <TightOp>=</TightOp> <Vec>B</Vec> <Dot /> <Vec>A</Vec> <TightOp>=</TightOp> <Var>B</Var><Var>A</Var> cos<Var>θ</Var>
          </div>
        </div>
      );

    case 'sub-13-2':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap inline-flex items-center">
            <Var>ℰ</Var> <TightOp>=</TightOp> <BigContourInt /> <Vec>E</Vec> <Dot /> d<Vec>ℓ</Vec> <TightOp>=</TightOp> <TightOp>−</TightOp>
            <Frac num={<>d<Var>Φ</Var><Sub>B</Sub></>} den={<>d<Var>t</Var></>} />
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap inline-flex items-center`}>
            |<Var>ℰ</Var><Sub>sol</Sub>| <TightOp>=</TightOp> <Var>N</Var>|d<Var>Φ</Var><Sub>B</Sub>/d<Var>t</Var>|
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1">·</span>
            <Var>c</Var> <TightOp>=</TightOp> 1/√(<Var>ε</Var><Sub>0</Sub><Var>μ</Var><Sub>0</Sub>)
          </div>
        </div>
      );

    case 'sub-13-3':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap inline-flex items-center">
            <Vec>F</Vec><Sub>B</Sub> <TightOp>=</TightOp> <BigInt /><Var>I</Var>(d<Vec>ℓ</Vec> <Cross /> <Vec>B</Vec>)
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap inline-flex items-center`}>
            <Var>F</Var><Sub>B</Sub> <TightOp>=</TightOp> <Var>B</Var><Sup>2</Sup><Var>w</Var><Sup>2</Sup><Var>v</Var>/<Var>R</Var>
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1">·</span>
            <Var>v</Var><Sub>T</Sub> <TightOp>=</TightOp> <Var>mgR</Var>/(<Var>B</Var><Sup>2</Sup><Var>w</Var><Sup>2</Sup>)
          </div>
        </div>
      );

    case 'sub-13-4':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap inline-flex items-center">
            <Var>L</Var><Sub>sol</Sub> <TightOp>=</TightOp>{' '}
            <Frac num={<><Var>μ</Var><Sub>core</Sub><Var>N</Var><Sup>2</Sup><Var>A</Var></>} den={<Var>ℓ</Var>} />
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1">·</span>
            <Var>U</Var><Sub>L</Sub> <TightOp>=</TightOp> <Frac num="1" den="2" /><Var>L</Var><Var>I</Var><Sup>2</Sup>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap inline-flex items-center`}>
            <Var>ℰ</Var><Sub>i</Sub> <TightOp>=</TightOp> <TightOp>−</TightOp><Var>L</Var>{' '}
            <Frac num={<>d<Var>I</Var></>} den={<>d<Var>t</Var></>} />
          </div>
        </div>
      );

    case 'sub-13-5':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap inline-flex items-center">
            <Var>ℰ</Var> <TightOp>=</TightOp> <Var>I</Var><Var>R</Var> <TightOp>+</TightOp> <Var>L</Var>{' '}
            <Frac num={<>d<Var>I</Var></>} den={<>d<Var>t</Var></>} />
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap inline-flex items-center`}>
            <Var>τ</Var> <TightOp>=</TightOp> <Frac num={<Var>L</Var>} den={<><Var>R</Var><Sub>eq</Sub></>} />
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1">·</span>
            <Var>I</Var>(<Var>τ</Var>) <TightOp>=</TightOp> 63% / 37%
          </div>
        </div>
      );

    case 'sub-13-6':
      return (
        <div className="flex flex-col items-center gap-1 font-serif text-[0.9rem] text-[color:var(--eq-ink,#f1f5f9)] leading-tight">
          <div className="whitespace-nowrap inline-flex items-center">
            <Frac num={<>d<Sup>2</Sup><Var>q</Var></>} den={<>d<Var>t</Var><Sup>2</Sup></>} />{' '}
            <TightOp>=</TightOp> <TightOp>−</TightOp>
            <Frac num="1" den={<><Var>L</Var><Var>C</Var></>} /><Var>q</Var>
          </div>
          <div className={`text-[0.78rem] ${secondaryTone} whitespace-nowrap inline-flex items-center`}>
            <Var>ω</Var> <TightOp>=</TightOp> <Frac num="1" den={<>√(<Var>LC</Var>)</>} />
            <span className="font-sans text-[color:var(--eq-sep,rgba(148,163,184,0.7))] mx-1">·</span>
            <Frac num={<><Var>Q</Var><Sub>0</Sub><Sup>2</Sup></>} den={<>2<Var>C</Var></>} /> <TightOp>=</TightOp>{' '}
            <Frac num="1" den="2" /><Var>L</Var><Var>I</Var><Sub>max</Sub><Sup>2</Sup>
          </div>
        </div>
      );

    default:
      return (
        <div className="text-xs font-serif text-[color:var(--eq-ink,#f1f5f9)]">
          <MathFormula rawLatex={fallbackEquation} fallbackText={fallbackEquation} />
        </div>
      );
  }
};
