'use client';

import React from 'react';

/**
 * Mathematical Typography Helpers for authentic textbook/handwritten notation:
 * - Italic serif variables
 * - True vector arrows overhead
 * - Stacked vertical fractions
 * - Proper mathematical operators (dot, cross, sum, integral, contour integral)
 * - Subscripts, superscripts, Greek symbols
 */

export const Var: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => <span className={`font-serif italic font-normal tracking-tight ${className}`}>{children}</span>;

export const Vec: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <span className={`relative inline-block mx-0.5 align-baseline ${className}`}>
    <span
      aria-hidden="true"
      className="absolute -top-[0.52em] left-0 right-0 text-center text-[0.6em] font-sans font-medium leading-none select-none pointer-events-none opacity-90"
    >
      →
    </span>
    <span className="font-serif italic font-normal tracking-tight inline-block leading-normal">{children}</span>
  </span>
);

export const Frac: React.FC<{
  num: React.ReactNode;
  den: React.ReactNode;
  className?: string;
}> = ({ num, den, className = '' }) => (
  <span className={`inline-flex flex-col items-center justify-center align-middle mx-1 text-[0.88em] leading-tight ${className}`}>
    <span className="border-b border-current px-1 pb-[1px] w-full text-center">{num}</span>
    <span className="px-1 pt-[1px] w-full text-center">{den}</span>
  </span>
);

export const Sub: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <sub className="text-[0.72em] font-serif not-italic ml-[1px] align-baseline relative -bottom-[0.25em]">
    {children}
  </sub>
);

export const Sup: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <sup className="text-[0.72em] font-serif not-italic ml-[1px] align-baseline relative -top-[0.45em]">
    {children}
  </sup>
);

export const Dot: React.FC = () => (
  <span className="mx-1 text-[0.85em] font-bold select-none text-current opacity-80">·</span>
);

export const Cross: React.FC = () => (
  <span className="mx-1 text-[0.85em] font-bold select-none text-current opacity-80">×</span>
);

export const Op: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="mx-1 font-sans font-normal text-current opacity-90 select-none">{children}</span>
);

export const BigSum: React.FC<{ sub?: React.ReactNode; sup?: React.ReactNode }> = ({ sub, sup }) => (
  <span className="inline-flex flex-col items-center justify-center align-middle mx-1 text-base leading-none">
    {sup && <span className="text-[0.65em] font-sans font-normal">{sup}</span>}
    <span className="text-lg font-serif not-italic leading-none">∑</span>
    {sub && <span className="text-[0.65em] font-sans font-normal">{sub}</span>}
  </span>
);

export const BigInt: React.FC<{ sub?: React.ReactNode; sup?: React.ReactNode }> = ({ sub, sup }) => (
  <span className="inline-flex items-center align-middle mx-0.5">
    <span className="text-xl font-serif not-italic leading-none">∫</span>
    {(sub || sup) && (
      <span className="inline-flex flex-col text-[0.68em] leading-none ml-[1px] -translate-y-0.5">
        <span>{sup}</span>
        <span>{sub}</span>
      </span>
    )}
  </span>
);

export const BigContourInt: React.FC = () => (
  <span className="inline-flex items-center align-middle mx-0.5 text-xl font-serif not-italic leading-none">
    ∮
  </span>
);

/**
 * Standard High-Fidelity Mathematical Handwritten / Textbook Formulations for AP Physics C Units
 */
export const AP_MATH_FORMULAS: Record<string, React.ReactNode> = {
  // Unit 1: Kinematics
  'unit-1': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>v</Vec>(<Var>t</Var>) <Op>=</Op> <Frac num={<><Var>d</Var><Vec>r</Vec></>} den={<><Var>d</Var><Var>t</Var></>} />
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Vec>a</Vec>(<Var>t</Var>) <Op>=</Op> <Frac num={<><Var>d</Var><Vec>v</Vec></>} den={<><Var>d</Var><Var>t</Var></>} />
      </span>
    </span>
  ),

  // Unit 2: Force & Translational Dynamics
  'unit-2': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <BigSum /> <Vec>F</Vec> <Op>=</Op> <Frac num={<><Var>d</Var><Vec>p</Vec></>} den={<><Var>d</Var><Var>t</Var></>} /> <Op>=</Op> <Var>m</Var><Vec>a</Vec>
      </span>
    </span>
  ),

  // Unit 3: Work, Energy, and Power
  'unit-3': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>W</Var> <Op>=</Op> <BigInt /> <Vec>F</Vec> <Dot /> <Var>d</Var><Vec>r</Vec> <Op>=</Op> <Var>Δ</Var><Var>K</Var>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>F</Var><Sub>x</Sub> <Op>=</Op> <Op>−</Op><Frac num={<><Var>d</Var><Var>U</Var></>} den={<><Var>d</Var><Var>x</Var></>} />
      </span>
    </span>
  ),

  // Unit 4: Linear Momentum
  'unit-4': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>J</Vec> <Op>=</Op> <BigInt /> <Vec>F</Vec>(<Var>t</Var>)<Var>d</Var><Var>t</Var> <Op>=</Op> <Var>Δ</Var><Vec>p</Vec>
      </span>
    </span>
  ),

  // Unit 5: Torque and Rotational Dynamics
  'unit-5': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <BigSum /> <Vec>τ</Vec> <Op>=</Op> <Var>I</Var><Vec>α</Vec>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Vec>τ</Vec> <Op>=</Op> <Vec>r</Vec> <Cross /> <Vec>F</Vec>
      </span>
    </span>
  ),

  // Unit 6: Energy and Momentum of Rotating Systems
  'unit-6': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>L</Vec> <Op>=</Op> <Vec>r</Vec> <Cross /> <Vec>p</Vec> <Op>=</Op> <Var>I</Var><Vec>ω</Vec>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>K</Var><Sub>rot</Sub> <Op>=</Op> <Frac num="1" den="2" /><Var>I</Var><Var>ω</Var><Sup>2</Sup>
      </span>
    </span>
  ),

  // Unit 7: Oscillations
  'unit-7': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Frac num={<><Var>d</Var><Sup>2</Sup><Var>x</Var></>} den={<><Var>d</Var><Var>t</Var><Sup>2</Sup></>} /> <Op>+</Op> <Var>ω</Var><Sub>0</Sub><Sup>2</Sup><Var>x</Var> <Op>=</Op> 0
      </span>
    </span>
  ),

  // Unit 8: Electric Charges, Fields, and Gauss's Law
  'unit-8': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <BigContourInt /> <Vec>E</Vec> <Dot /> <Var>d</Var><Vec>A</Vec> <Op>=</Op> <Frac num={<><Var>Q</Var><Sub>enc</Sub></>} den={<><Var>ε</Var><Sub>0</Sub></>} />
      </span>
    </span>
  ),

  // Unit 9: Electric Potential
  'unit-9': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>Δ</Var><Var>V</Var> <Op>=</Op> <Op>−</Op><BigInt /> <Vec>E</Vec> <Dot /> <Var>d</Var><Vec>r</Vec>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Vec>E</Vec> <Op>=</Op> <Op>−</Op><Vec>∇</Vec><Var>V</Var>
      </span>
    </span>
  ),

  // Unit 10: Conductors and Capacitors
  'unit-10': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>Q</Var> <Op>=</Op> <Var>C</Var><Var>Δ</Var><Var>V</Var>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>U</Var><Sub>C</Sub> <Op>=</Op> <Frac num="1" den="2" /><Var>C</Var>(<Var>Δ</Var><Var>V</Var>)<Sup>2</Sup>
      </span>
    </span>
  ),

  // Unit 11: Electric Circuits
  'unit-11': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <BigSum /> <Var>I</Var><Sub>in</Sub> <Op>=</Op> <BigSum /> <Var>I</Var><Sub>out</Sub>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <BigSum /> <Var>Δ</Var><Var>V</Var> <Op>=</Op> 0
      </span>
    </span>
  ),

  // Unit 12: Magnetic Fields and Electromagnetism
  'unit-12': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <BigContourInt /> <Vec>B</Vec> <Dot /> <Var>d</Var><Vec>ℓ</Vec> <Op>=</Op> <Var>μ</Var><Sub>0</Sub><Var>I</Var><Sub>enc</Sub>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Vec>F</Vec><Sub>B</Sub> <Op>=</Op> <Var>q</Var>(<Vec>v</Vec> <Cross /> <Vec>B</Vec>)
      </span>
    </span>
  ),

  // Unit 13: Electromagnetic Induction
  'unit-13': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>ℰ</Var> <Op>=</Op> <Op>−</Op><Frac num={<><Var>d</Var><Var>Φ</Var><Sub>B</Sub></>} den={<><Var>d</Var><Var>t</Var></>} /> <Op>=</Op> <BigContourInt /> <Vec>E</Vec> <Dot /> <Var>d</Var><Vec>ℓ</Vec>
      </span>
    </span>
  ),

  // Simulation 1.2: Displacement, Velocity, and Acceleration
  'sim-kinematics12': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>v</Vec><Sub>avg</Sub> <Op>=</Op> <Frac num={<><Var>Δ</Var><Vec>r</Vec></>} den={<><Var>Δ</Var><Var>t</Var></>} />
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Vec>v</Vec> <Op>=</Op> <Frac num={<><Var>d</Var><Vec>r</Vec></>} den={<><Var>d</Var><Var>t</Var></>} />
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Vec>a</Vec> <Op>=</Op> <Frac num={<><Var>d</Var><Vec>v</Vec></>} den={<><Var>d</Var><Var>t</Var></>} />
      </span>
    </span>
  ),

  // Simulation 1.3: Non-Linear Projectile & Drag Ballistics
  'sim-projectile': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>m</Var><Frac num={<><Var>d</Var><Vec>v</Vec></>} den={<><Var>d</Var><Var>t</Var></>} /> <Op>=</Op> <Var>m</Var><Vec>g</Vec> <Op>−</Op> <Var>b</Var><Vec>v</Vec> <Op>−</Op> <Var>c</Var>|<Vec>v</Vec>|<Vec>v</Vec>
      </span>
    </span>
  ),

  // Simulation 1.4: Reference Frames and Relative Motion
  'sim-relative14': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>v</Vec><Sub>P/E</Sub> <Op>=</Op> <Vec>v</Vec><Sub>P/M</Sub> <Op>+</Op> <Vec>v</Vec><Sub>M/E</Sub>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Vec>a</Vec><Sub>P/E</Sub> <Op>=</Op> <Vec>a</Vec><Sub>P/M</Sub>
      </span>
    </span>
  ),

  // Simulation 1.5: Motion in Two or Three Dimensions
  'sim-motion15': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>r</Vec>(<Var>t</Var>) <Op>=</Op> <Var>x</Var>(<Var>t</Var>)<Var>î</Var> <Op>+</Op> <Var>y</Var>(<Var>t</Var>)<Var>ĵ</Var>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Vec>a</Vec> <Op>=</Op> <Frac num={<><Var>d</Var><Vec>v</Vec></>} den={<><Var>d</Var><Var>t</Var></>} />
      </span>
    </span>
  ),

  // Simulation 2.1: Systems and Center of Mass
  'sim-systems21': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>x</Vec><Sub>cm</Sub> <Op>=</Op> <Frac num={<><BigSum /> <Var>m</Var><Sub>i</Sub><Vec>x</Vec><Sub>i</Sub></>} den={<><BigSum /> <Var>m</Var><Sub>i</Sub></>} />
      </span>
    </span>
  ),

  'sim-systems21-int': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>r</Vec><Sub>cm</Sub> <Op>=</Op> <Frac num={<><BigInt /> <Vec>r</Vec> <Var>d</Var><Var>m</Var></>} den={<><BigInt /> <Var>d</Var><Var>m</Var></>} />
      </span>
    </span>
  ),

  'sim-systems21-lambda': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>λ</Var> <Op>=</Op> <Frac num={<><Var>d</Var></>} den={<><Var>d</Var><Var>ℓ</Var></>} /><Var>m</Var>(<Var>ℓ</Var>)
      </span>
    </span>
  ),

  'sim-systems21-mass': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>M</Var><Sub>total</Sub> <Op>=</Op> <BigInt /> <Var>ρ</Var>(<Var>r</Var>) <Var>d</Var><Var>V</Var>
      </span>
    </span>
  ),

  // Simulation 2.2: Forces and Free-Body Diagrams
  'sim-forces22': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <BigSum /> <Vec>F</Vec><Sub>ext</Sub> <Op>=</Op> <Var>m</Var><Vec>a</Vec>
      </span>
    </span>
  ),

  'sim-forces22-incline': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <BigSum /> <Vec>F</Vec><Sub>ext</Sub> <Op>=</Op> <Var>m</Var><Vec>a</Vec>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>F</Var><Sub>N</Sub> <Op>=</Op> <Var>m</Var><Var>g</Var><span className="font-serif not-italic ml-0.5">cos</span><Var>θ</Var>
      </span>
    </span>
  ),

  // Simulation 2.3: Newton's Third Law
  'sim-newton23': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>F</Vec><Sub>A on B</Sub> <Op>=</Op> <Op>−</Op><Vec>F</Vec><Sub>B on A</Sub>
      </span>
    </span>
  ),

  'sim-newton23-full': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>F</Vec><Sub>A on B</Sub> <Op>=</Op> <Op>−</Op><Vec>F</Vec><Sub>B on A</Sub>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <BigSum /> <Vec>F</Vec><Sub>int</Sub> <Op>=</Op> 0
      </span>
    </span>
  ),

  // Simulation 2.4: Newton's First Law
  'sim-newton24': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <BigSum /> <Vec>F</Vec><Sub>i</Sub> <Op>=</Op> 0
      </span>
    </span>
  ),

  'sim-newton24-full': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <BigSum /> <Vec>F</Vec><Sub>i</Sub> <Op>=</Op> 0
      </span>
      <span className="text-slate-500 font-sans mx-1">⇒</span>
      <span>
        <Vec>v</Vec> <Op>=</Op> <span className="font-serif not-italic">const</span>
      </span>
    </span>
  ),

  // Simulation 2.5: Newton's Second Law
  'sim-newton25': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>a</Vec><Sub>sys</Sub> <Op>=</Op>{' '}
        <Frac
          num={
            <>
              <BigSum /> <Vec>F</Vec>
            </>
          }
          den={
            <>
              <Var>m</Var><Sub>sys</Sub>
            </>
          }
        />
      </span>
    </span>
  ),

  'sim-newton25-full': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>a</Vec><Sub>sys</Sub> <Op>=</Op>{' '}
        <Frac
          num={
            <>
              <BigSum /> <Vec>F</Vec>
            </>
          }
          den={
            <>
              <Var>m</Var><Sub>sys</Sub>
            </>
          }
        />{' '}
        <Op>=</Op>{' '}
        <Frac
          num={
            <>
              <Vec>F</Vec><Sub>net</Sub>
            </>
          }
          den={
            <>
              <Var>m</Var><Sub>sys</Sub>
            </>
          }
        />
      </span>
    </span>
  ),

  // Simulation 2.6: Gravitational Force & Shell Theorem
  'sim-gravity26': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        |<Vec>F</Vec><Sub>g</Sub>| <Op>=</Op> <Var>G</Var>
        <Frac
          num={
            <>
              <Var>m</Var><Sub>1</Sub><Var>m</Var><Sub>2</Sub>
            </>
          }
          den={
            <>
              <Var>r</Var><Sup>2</Sup>
            </>
          }
        />
      </span>
    </span>
  ),

  'sim-gravity26-field': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        |<Vec>g</Vec>| <Op>=</Op>{' '}
        <Frac
          num={
            <>
              |<Vec>F</Vec><Sub>g</Sub>|
            </>
          }
          den={<Var>m</Var>}
        />{' '}
        <Op>=</Op> <Var>G</Var>
        <Frac
          num={<Var>M</Var>}
          den={
            <>
              <Var>r</Var><Sup>2</Sup>
            </>
          }
        />
      </span>
    </span>
  ),

  'sim-gravity26-shell': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>F</Vec><Sub>g,partial</Sub> <Op>=</Op> <Op>−</Op><Var>k</Var><Vec>r</Vec><Sub>partial</Sub>
      </span>
    </span>
  ),

  // Simulation 2.7: Kinetic and Static Friction
  'sim-friction27': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        |<Vec>F</Vec><Sub>f,s</Sub>| <Op>≤</Op> |<Var>μ</Var><Sub>s</Sub><Vec>F</Vec><Sub>N</Sub>|
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        |<Vec>F</Vec><Sub>f,k</Sub>| <Op>=</Op> |<Var>μ</Var><Sub>k</Sub><Vec>F</Vec><Sub>N</Sub>|
      </span>
    </span>
  ),

  'sim-friction27-kinetic': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        |<Vec>F</Vec><Sub>f,k</Sub>| <Op>=</Op> |<Var>μ</Var><Sub>k</Sub><Vec>F</Vec><Sub>N</Sub>|
      </span>
    </span>
  ),

  'sim-friction27-static': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        |<Vec>F</Vec><Sub>f,s</Sub>| <Op>≤</Op> |<Var>μ</Var><Sub>s</Sub><Vec>F</Vec><Sub>N</Sub>|
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>F</Var><Sub>f,s,max</Sub> <Op>=</Op> <Var>μ</Var><Sub>s</Sub><Var>F</Var><Sub>N</Sub>
      </span>
    </span>
  ),

  // Simulation 2.8: Spring Forces
  'sim-springs28': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>F</Vec><Sub>s</Sub> <Op>=</Op> <Op>−</Op><Var>k</Var><Op>Δ</Op><Vec>x</Vec>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>k</Var><Sub>eq,par</Sub> <Op>=</Op> <BigSum /><Var>k</Var><Sub>i</Sub>
      </span>
    </span>
  ),

  'sim-springs28-hooke': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>F</Vec><Sub>s</Sub> <Op>=</Op> <Op>−</Op><Var>k</Var><Op>Δ</Op><Vec>x</Vec>
      </span>
    </span>
  ),

  'sim-springs28-series': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Frac num={<span>1</span>} den={<span><Var>k</Var><Sub>eq,ser</Sub></span>} /> <Op>=</Op>{' '}
        <BigSum /><Frac num={<span>1</span>} den={<span><Var>k</Var><Sub>i</Sub></span>} />
      </span>
    </span>
  ),

  'sim-springs28-parallel': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>k</Var><Sub>eq,par</Sub> <Op>=</Op> <BigSum /><Var>k</Var><Sub>i</Sub>
      </span>
    </span>
  ),

  // Simulation 2.9: Resistive Forces
  'sim-resistive29': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>F</Vec><Sub>r</Sub> <Op>=</Op> <Op>−</Op><Var>k</Var><Vec>v</Vec>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>v</Var><Sub>T</Sub> <Op>=</Op> <Frac num={<><Var>m</Var><Var>g</Var></>} den={<Var>k</Var>} />
      </span>
    </span>
  ),

  'sim-resistive29-ode': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>m</Var><Frac num={<><Var>d</Var><Var>v</Var></>} den={<><Var>d</Var><Var>t</Var></>} /> <Op>=</Op> <Var>m</Var><Var>g</Var> <Op>−</Op> <Var>k</Var><Var>v</Var>
      </span>
    </span>
  ),

  'sim-resistive29-exp': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>v</Var>(<Var>t</Var>) <Op>=</Op> <Var>v</Var><Sub>T</Sub> <Op>+</Op> (<Var>v</Var><Sub>0</Sub> <Op>−</Op> <Var>v</Var><Sub>T</Sub>)<Var>e</Var><Sup>−kt/m</Sup>
      </span>
    </span>
  ),

  'sim-resistive29-vt': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>v</Var><Sub>T</Sub> <Op>=</Op> <Frac num={<><Var>F</Var><Sub>drive</Sub></>} den={<Var>k</Var>} />
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>τ</Var> <Op>=</Op> <Frac num={<Var>m</Var>} den={<Var>k</Var>} />
      </span>
    </span>
  ),

  // Simulation 2.10: Circular Motion & Kepler's Third Law
  'sim-circular210': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>a</Var><Sub>c</Sub> <Op>=</Op> <Frac num={<><Var>v</Var><Sup>2</Sup></>} den={<Var>r</Var>} />
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>T</Var><Sup>2</Sup> <Op>=</Op> <Frac num={<>4<Var>π</Var><Sup>2</Sup></>} den={<><Var>G</Var><Var>M</Var></>} /><Var>R</Var><Sup>3</Sup>
      </span>
    </span>
  ),

  'sim-circular210-ac': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>a</Var><Sub>c</Sub> <Op>=</Op> <Frac num={<><Var>v</Var><Sup>2</Sup></>} den={<Var>r</Var>} />
      </span>
    </span>
  ),

  'sim-circular210-vmin': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>v</Var><Sub>min</Sub> <Op>=</Op> <span className="inline-flex items-center"><span className="font-sans mr-[1px]">√</span><span className="border-t border-current px-0.5 leading-tight"><Var>g</Var><Var>r</Var></span></span>
      </span>
    </span>
  ),

  'sim-circular210-period': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>T</Var> <Op>=</Op> <Frac num="1" den={<Var>f</Var>} /> <Op>=</Op> <Frac num={<>2<Var>π</Var><Var>r</Var></>} den={<Var>v</Var>} />
      </span>
    </span>
  ),

  'sim-circular210-kepler': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>T</Var><Sup>2</Sup> <Op>=</Op> <Frac num={<>4<Var>π</Var><Sup>2</Sup></>} den={<><Var>G</Var><Var>M</Var></>} /><Var>R</Var><Sup>3</Sup>
      </span>
    </span>
  ),

  // Simulation 3.1: Translational Kinetic Energy
  'sim-kinetic31': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>K</Var> <Op>=</Op> <Frac num="1" den="2" /><Var>m</Var><Var>v</Var><Sup>2</Sup>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>K</Var><Sub>obs</Sub> <Op>=</Op> <Frac num="1" den="2" /><Var>m</Var>|<Vec>v</Vec><Sub>rel</Sub>|<Sup>2</Sup>
      </span>
    </span>
  ),

  'sim-kinetic31-eq': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>K</Var> <Op>=</Op> <Frac num="1" den="2" /><Var>m</Var><Var>v</Var><Sup>2</Sup>
      </span>
    </span>
  ),

  'sim-kinetic31-components': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>K</Var> <Op>=</Op> <Frac num="1" den="2" /><Var>m</Var>(<Var>v</Var><Sub>x</Sub><Sup>2</Sup> <Op>+</Op> <Var>v</Var><Sub>y</Sub><Sup>2</Sup>)
      </span>
    </span>
  ),

  'sim-kinetic31-frame': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>K</Var><Sub>P/O</Sub> <Op>=</Op> <Frac num="1" den="2" /><Var>m</Var>(<Var>v</Var><Sub>P/E</Sub> <Op>−</Op> <Var>v</Var><Sub>O/E</Sub>)<Sup>2</Sup>
      </span>
    </span>
  ),

  // Simulation 3.2: Work
  'sim-work32': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>W</Var> <Op>=</Op> <BigInt sub="a" sup="b" /><Vec>F</Vec>(<Var>r</Var>) <Op>·</Op> d<Vec>r</Vec>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        Δ<Var>K</Var> <Op>=</Op> <BigSum /><Var>W</Var><Sub>i</Sub>
      </span>
    </span>
  ),

  'sim-work32-int': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>W</Var> <Op>=</Op> <BigInt sub="a" sup="b" /><Vec>F</Vec>(<Var>r</Var>) <Op>·</Op> d<Vec>r</Vec> <Op>=</Op> <Var>F</Var><Var>d</Var><span className="font-sans text-[0.9em] ml-0.5">cos</span><Var>θ</Var>
      </span>
    </span>
  ),

  'sim-work32-dot': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>W</Var> <Op>=</Op> <Var>F</Var><Sub>∥</Sub><Var>d</Var> <Op>=</Op> <Var>F</Var><Var>d</Var><span className="font-sans text-[0.9em] ml-0.5">cos</span><Var>θ</Var>
      </span>
    </span>
  ),

  'sim-work32-wet': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        Δ<Var>K</Var> <Op>=</Op> <BigSum /><Var>W</Var><Sub>i</Sub> <Op>=</Op> <BigSum /><Var>F</Var><Sub>∥,i</Sub><Var>d</Var><Sub>i</Sub>
      </span>
    </span>
  ),

  'sim-work32-fric': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        Δ<Var>E</Var><Sub>mech</Sub> <Op>=</Op> <Var>F</Var><Sub>f</Sub><Var>d</Var><span className="font-sans text-[0.9em] ml-0.5">cos</span><Var>θ</Var>
      </span>
    </span>
  ),

  // Simulation 3.3: Potential Energy
  'sim-potential33': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        Δ<Var>U</Var> <Op>=</Op> <Op>−</Op><BigInt sub="a" sup="b" /><Vec>F</Vec><Sub>cf</Sub>(<Var>r</Var>) <Op>·</Op> d<Vec>r</Vec>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>F</Var><Sub>x</Sub> <Op>=</Op> <Op>−</Op><Frac num={<>d<Var>U</Var></>} den={<>d<Var>x</Var></>} />
      </span>
    </span>
  ),

  'sim-potential33-fx': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>F</Var><Sub>x</Sub> <Op>=</Op> <Op>−</Op><Frac num={<>d<Var>U</Var>(<Var>x</Var>)</>} den={<>d<Var>x</Var></>} />
      </span>
    </span>
  ),

  'sim-potential33-int': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        Δ<Var>U</Var> <Op>=</Op> <Op>−</Op><BigInt sub="a" sup="b" /><Vec>F</Vec><Sub>cf</Sub>(<Var>r</Var>) <Op>·</Op> d<Vec>r</Vec>
      </span>
    </span>
  ),

  'sim-potential33-spring': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>U</Var><Sub>s</Sub> <Op>=</Op> <Frac num="1" den="2" /><Var>k</Var>(Δ<Var>x</Var>)<Sup>2</Sup>
      </span>
    </span>
  ),

  'sim-potential33-grav': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>U</Var><Sub>g</Sub> <Op>=</Op> <Op>−</Op><Var>G</Var><Frac num={<><Var>m</Var><Sub>1</Sub><Var>m</Var><Sub>2</Sub></>} den={<Var>r</Var>} />
      </span>
    </span>
  ),

  'sim-potential33-near': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        Δ<Var>U</Var><Sub>g</Sub> <Op>=</Op> <Var>m</Var><Var>g</Var>Δ<Var>y</Var>
      </span>
    </span>
  ),

  // Simulation 3.4: Conservation of Energy
  'sim-conservation34': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>E</Var><Sub>mech</Sub> <Op>=</Op> <Var>K</Var> <Op>+</Op> <Var>U</Var>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        Δ<Var>E</Var><Sub>sys</Sub> <Op>=</Op> <Var>W</Var><Sub>ext</Sub>
      </span>
    </span>
  ),

  'sim-conservation34-mech': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>E</Var><Sub>mech</Sub> <Op>=</Op> <Var>K</Var> <Op>+</Op> <Var>U</Var>
      </span>
      <span className="text-slate-500 font-sans mx-1">·</span>
      <span>
        Δ<Var>E</Var><Sub>sys</Sub> <Op>=</Op> <Var>W</Var><Sub>ext</Sub>
      </span>
    </span>
  ),

  'sim-conservation34-sys': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        Δ<Var>E</Var><Sub>sys</Sub> <Op>=</Op> <Var>W</Var><Sub>ext</Sub>
      </span>
    </span>
  ),

  'sim-conservation34-cons': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>K</Var><Sub>i</Sub> <Op>+</Op> <Var>U</Var><Sub>i</Sub> <Op>=</Op> <Var>K</Var><Sub>f</Sub> <Op>+</Op> <Var>U</Var><Sub>f</Sub> <Op>+</Op> <Var>E</Var><Sub>th</Sub>
      </span>
    </span>
  ),

  // Simulation 3.5: Power
  'sim-power35': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>P</Var><Sub>avg</Sub> <Op>=</Op> <Frac num={<>Δ<Var>E</Var></>} den={<>Δ<Var>t</Var></>} /> <Op>=</Op> <Frac num={<Var>W</Var>} den={<>Δ<Var>t</Var></>} />
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>P</Var><Sub>inst</Sub> <Op>=</Op> <Frac num={<>d<Var>W</Var></>} den={<>d<Var>t</Var></>} /> <Op>=</Op> <Var>F</Var><Sub>∥</Sub><Var>v</Var>
      </span>
    </span>
  ),

  'sim-power35-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>P</Var><Sub>avg</Sub> <Op>=</Op> <Frac num={<Var>W</Var>} den={<>Δ<Var>t</Var></>} />
      </span>
      <span className="text-slate-500 font-sans mx-1">·</span>
      <span>
        <Var>P</Var><Sub>inst</Sub> <Op>=</Op> <Frac num={<>d<Var>W</Var></>} den={<>d<Var>t</Var></>} /> <Op>=</Op> <Var>F</Var><Var>v</Var> cos <Var>θ</Var>
      </span>
    </span>
  ),

  'sim-power35-avg': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>P</Var><Sub>avg</Sub> <Op>=</Op> <Frac num={<>Δ<Var>E</Var></>} den={<>Δ<Var>t</Var></>} />
      </span>
    </span>
  ),

  'sim-power35-work': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>P</Var><Sub>avg</Sub> <Op>=</Op> <Frac num={<Var>W</Var>} den={<>Δ<Var>t</Var></>} />
      </span>
    </span>
  ),

  'sim-power35-inst': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>P</Var><Sub>inst</Sub> <Op>=</Op> <Frac num={<>d<Var>W</Var></>} den={<>d<Var>t</Var></>} />
      </span>
    </span>
  ),

  'sim-power35-fv': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>P</Var><Sub>inst</Sub> <Op>=</Op> <Var>F</Var><Sub>∥</Sub><Var>v</Var> <Op>=</Op> <Var>F</Var><Var>v</Var> cos <Var>θ</Var>
      </span>
    </span>
  ),

  // Simulation 4.1: Linear Momentum
  'sim-momentum41': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>p</Vec> <Op>=</Op> <Var>m</Var><Vec>v</Vec>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Vec>p</Vec><Sub>sys</Sub> <Op>=</Op> <BigSum /><Var>m</Var><Sub>i</Sub><Vec>v</Vec><Sub>i</Sub>
      </span>
    </span>
  ),

  'sim-momentum41-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>p</Vec> <Op>=</Op> <Var>m</Var><Vec>v</Vec>
      </span>
      <span className="text-slate-500 font-sans mx-1">·</span>
      <span>
        <Vec>p</Vec><Sub>sys</Sub> <Op>=</Op> <BigSum /><Var>m</Var><Sub>i</Sub><Vec>v</Vec><Sub>i</Sub>
      </span>
    </span>
  ),

  'sim-momentum41-def': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>p</Vec> <Op>=</Op> <Var>m</Var><Vec>v</Vec>
      </span>
    </span>
  ),

  'sim-momentum41-sys': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>p</Vec><Sub>sys</Sub> <Op>=</Op> <BigSum /><Var>m</Var><Sub>i</Sub><Vec>v</Vec><Sub>i</Sub>
      </span>
    </span>
  ),

  // Simulation 4.2: Change in Momentum and Impulse
  'sim-impulse42': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>J</Vec> <Op>=</Op> <BigInt /><Vec>F</Vec><Sub>net</Sub>(<Var>t</Var>)<Var>d</Var><Var>t</Var> <Op>=</Op> Δ<Vec>p</Vec>
      </span>
    </span>
  ),

  'sim-impulse42-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>J</Vec> <Op>=</Op> <BigInt /><Vec>F</Vec><Sub>net</Sub><Var>d</Var><Var>t</Var> <Op>=</Op> Δ<Vec>p</Vec>
      </span>
      <span className="text-slate-500 font-sans mx-1">·</span>
      <span>
        <Vec>F</Vec><Sub>net</Sub> <Op>=</Op> <Frac num={<><Var>d</Var><Vec>p</Vec></>} den={<><Var>d</Var><Var>t</Var></>} />
      </span>
    </span>
  ),

  'sim-impulse42-integral': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>J</Vec> <Op>=</Op> <BigInt sub={<><Var>t</Var><Sub>1</Sub></>} sup={<><Var>t</Var><Sub>2</Sub></>} /> <Vec>F</Vec><Sub>net</Sub>(<Var>t</Var>)<Var>d</Var><Var>t</Var>
      </span>
    </span>
  ),

  'sim-impulse42-dpdt': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>F</Vec><Sub>net</Sub> <Op>=</Op> <Frac num={<><Var>d</Var><Vec>p</Vec></>} den={<><Var>d</Var><Var>t</Var></>} /> <Op>=</Op> <Var>m</Var><Vec>a</Vec>
      </span>
    </span>
  ),

  'sim-impulse42-varmass': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>F</Vec><Sub>net</Sub> <Op>=</Op> <Frac num={<><Var>d</Var><Vec>p</Vec></>} den={<><Var>d</Var><Var>t</Var></>} /> <Op>=</Op> <Frac num={<><Var>d</Var><Var>m</Var></>} den={<><Var>d</Var><Var>t</Var></>} /><Vec>v</Vec>
      </span>
    </span>
  ),

  // Simulation 4.3: Conservation of Linear Momentum
  'sim-conservation43': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>v</Vec><Sub>cm</Sub> <Op>=</Op> <Frac num={<><BigSum /><Var>m</Var><Sub>i</Sub><Vec>v</Vec><Sub>i</Sub></>} den={<><BigSum /><Var>m</Var><Sub>i</Sub></>} />
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <BigSum /><Vec>p</Vec><Sub>i</Sub> <Op>=</Op> <BigSum /><Vec>p</Vec><Sub>f</Sub>
      </span>
    </span>
  ),

  'sim-conservation43-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>v</Vec><Sub>cm</Sub> <Op>=</Op> <Frac num={<><BigSum /><Var>m</Var><Sub>i</Sub><Vec>v</Vec><Sub>i</Sub></>} den={<><BigSum /><Var>m</Var><Sub>i</Sub></>} />
      </span>
      <span className="text-slate-500 font-sans mx-1">·</span>
      <span>
        <BigSum /><Vec>p</Vec><Sub>i</Sub> <Op>=</Op> <BigSum /><Vec>p</Vec><Sub>f</Sub>
      </span>
    </span>
  ),

  'sim-conservation43-vcm': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>v</Vec><Sub>cm</Sub> <Op>=</Op> <Frac num={<><BigSum /><Vec>p</Vec><Sub>i</Sub></>} den={<><BigSum /><Var>m</Var><Sub>i</Sub></>} /> <Op>=</Op> <Frac num={<><BigSum /><Var>m</Var><Sub>i</Sub><Vec>v</Vec><Sub>i</Sub></>} den={<><BigSum /><Var>m</Var><Sub>i</Sub></>} />
      </span>
    </span>
  ),

  'sim-conservation43-cons': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <BigSum /><Vec>p</Vec><Sub>i</Sub> <Op>=</Op> <BigSum /><Vec>p</Vec><Sub>f</Sub>
      </span>
    </span>
  ),

  'sim-conservation43-j': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>J</Vec> <Op>=</Op> Δ<Vec>p</Vec>
      </span>
    </span>
  ),

  // Simulation 4.4: Elastic and Inelastic Collisions
  'sim-collisions44': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>K</Var><Sub>sys,i</Sub> <Op>=</Op> <Var>K</Var><Sub>sys,f</Sub>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        Δ<Var>E</Var><Sub>nc</Sub> <Op>=</Op> <Var>K</Var><Sub>i</Sub> <Op>−</Op> <Var>K</Var><Sub>f</Sub>
      </span>
    </span>
  ),

  'sim-collisions44-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>K</Var><Sub>sys,i</Sub> <Op>=</Op> <Var>K</Var><Sub>sys,f</Sub>
      </span>
      <span className="text-slate-500 font-sans mx-1">·</span>
      <span>
        <Var>K</Var><Sub>sys,f</Sub> <Op>&lt;</Op> <Var>K</Var><Sub>sys,i</Sub>
      </span>
    </span>
  ),

  'sim-collisions44-elastic': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>K</Var><Sub>sys,i</Sub> <Op>=</Op> <Var>K</Var><Sub>sys,f</Sub>
      </span>
    </span>
  ),

  'sim-collisions44-inelastic': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>K</Var><Sub>sys,f</Sub> <Op>&lt;</Op> <Var>K</Var><Sub>sys,i</Sub>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        Δ<Var>E</Var><Sub>nc</Sub> <Op>=</Op> −Δ<Var>K</Var><Sub>sys</Sub>
      </span>
    </span>
  ),

  'sim-collisions44-sticky': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>v</Var><Sub>f</Sub> <Op>=</Op>{' '}
        <Frac
          num={<><Var>m</Var><Sub>1</Sub><Var>v</Var><Sub>1i</Sub> <Op>+</Op> <Var>m</Var><Sub>2</Sub><Var>v</Var><Sub>2i</Sub></>}
          den={<><Var>m</Var><Sub>1</Sub> <Op>+</Op> <Var>m</Var><Sub>2</Sub></>}
        />
      </span>
    </span>
  ),

  // Simulation 5.1: Rotational Kinematics
  'sim-rotkin51': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>ω</Var> <Op>=</Op> <Frac num={<>d<Var>θ</Var></>} den={<>d<Var>t</Var></>} />
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>α</Var> <Op>=</Op> <Frac num={<>d<Var>ω</Var></>} den={<>d<Var>t</Var></>} />
      </span>
    </span>
  ),

  'sim-rotkin51-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        Δ<Var>θ</Var> <Op>=</Op> <Var>ω</Var><Sub>0</Sub><Var>t</Var> <Op>+</Op>{' '}
        <Frac num="1" den="2" /><Var>α</Var><Var>t</Var><Sup>2</Sup>
      </span>
      <span className="text-slate-500 font-sans mx-1">·</span>
      <span>
        <Var>ω</Var> <Op>=</Op> <Frac num={<>d<Var>θ</Var></>} den={<>d<Var>t</Var></>} />
      </span>
    </span>
  ),

  'sim-rotkin51-def': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        Δ<Var>θ</Var> <Op>=</Op> <Var>θ</Var> <Op>−</Op> <Var>θ</Var><Sub>0</Sub>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>ω</Var> <Op>=</Op> <Frac num={<>d<Var>θ</Var></>} den={<>d<Var>t</Var></>} />
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>α</Var> <Op>=</Op> <Frac num={<>d<Var>ω</Var></>} den={<>d<Var>t</Var></>} />
      </span>
    </span>
  ),

  'sim-rotkin51-const': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>ω</Var> <Op>=</Op> <Var>ω</Var><Sub>0</Sub> <Op>+</Op> <Var>α</Var><Var>t</Var>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>ω</Var><Sup>2</Sup> <Op>=</Op> <Var>ω</Var><Sub>0</Sub><Sup>2</Sup> <Op>+</Op> 2<Var>α</Var>Δ<Var>θ</Var>
      </span>
    </span>
  ),

  // Simulation 5.2: Connecting Linear and Rotational Motion
  'sim-linrot52': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        Δ<Var>s</Var> <Op>=</Op> <Var>r</Var>Δ<Var>θ</Var>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>v</Var> <Op>=</Op> <Var>r</Var><Var>ω</Var>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>a</Var><Sub>T</Sub> <Op>=</Op> <Var>r</Var><Var>α</Var>
      </span>
    </span>
  ),

  'sim-linrot52-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        Δ<Var>s</Var> <Op>=</Op> <Var>r</Var>Δ<Var>θ</Var>
      </span>
      <span className="text-slate-500 font-sans mx-1">·</span>
      <span>
        <Var>v</Var> <Op>=</Op> <Var>r</Var><Var>ω</Var>
      </span>
      <span className="text-slate-500 font-sans mx-1">·</span>
      <span>
        <Var>a</Var><Sub>T</Sub> <Op>=</Op> <Var>r</Var><Var>α</Var>
      </span>
    </span>
  ),

  'sim-linrot52-arc': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        Δ<Var>s</Var> <Op>=</Op> <Var>r</Var>Δ<Var>θ</Var>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>s</Var> <Op>=</Op> <Var>r</Var><Var>θ</Var>
      </span>
    </span>
  ),

  'sim-linrot52-rates': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>v</Var> <Op>=</Op> <Var>r</Var><Var>ω</Var>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>a</Var><Sub>T</Sub> <Op>=</Op> <Var>r</Var><Var>α</Var>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>a</Var><Sub>c</Sub> <Op>=</Op> <Var>r</Var><Var>ω</Var><Sup>2</Sup>
      </span>
    </span>
  ),

  // Simulation 5.3: Torque
  'sim-torque53': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>τ</Vec> <Op>=</Op> <Vec>r</Vec> <Op>×</Op> <Vec>F</Vec>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>τ</Var> <Op>=</Op> <Var>r</Var><Var>F</Var>sin<Var>θ</Var> <Op>=</Op> <Var>r</Var><Sub>⊥</Sub><Var>F</Var>
      </span>
    </span>
  ),

  'sim-torque53-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>τ</Vec> <Op>=</Op> <Vec>r</Vec> <Op>×</Op> <Vec>F</Vec>
      </span>
      <span className="text-slate-500 font-sans mx-1">·</span>
      <span>
        <Var>τ</Var> <Op>=</Op> <Var>r</Var><Var>F</Var><Sub>⊥</Sub> <Op>=</Op> <Var>r</Var><Sub>⊥</Sub><Var>F</Var>
      </span>
    </span>
  ),

  'sim-torque53-cross': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>τ</Vec> <Op>=</Op> <Vec>r</Vec> <Op>×</Op> <Vec>F</Vec>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        |<Vec>r</Vec> <Op>×</Op> <Vec>F</Vec>| <Op>=</Op> <Var>r</Var><Var>F</Var>sin<Var>θ</Var>
      </span>
    </span>
  ),

  'sim-torque53-lever': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>F</Var><Sub>⊥</Sub> <Op>=</Op> <Var>F</Var>sin<Var>θ</Var>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>r</Var><Sub>⊥</Sub> <Op>=</Op> <Var>r</Var>sin<Var>θ</Var>
      </span>
    </span>
  ),

  // Simulation 5.4: Rotational Inertia
  'sim-inertia54': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>I</Var> <Op>=</Op> <BigInt /><Var>r</Var><Sup>2</Sup><Var>dm</Var>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>I</Var>′ <Op>=</Op> <Var>I</Var><Sub>cm</Sub> <Op>+</Op> <Var>M</Var><Var>d</Var><Sup>2</Sup>
      </span>
    </span>
  ),

  'sim-inertia54-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>I</Var> <Op>=</Op> <BigSum /><Var>m</Var><Sub>i</Sub><Var>r</Var><Sub>i</Sub><Sup>2</Sup> <Op>=</Op> <BigInt /><Var>r</Var><Sup>2</Sup><Var>dm</Var>
      </span>
      <span className="text-slate-500 font-sans mx-1">·</span>
      <span>
        <Var>I</Var>′ <Op>=</Op> <Var>I</Var><Sub>cm</Sub> <Op>+</Op> <Var>M</Var><Var>d</Var><Sup>2</Sup>
      </span>
    </span>
  ),

  'sim-inertia54-int': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>I</Var><Sub>tot</Sub> <Op>=</Op> <BigSum /><Var>m</Var><Sub>i</Sub><Var>r</Var><Sub>i</Sub><Sup>2</Sup>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>I</Var> <Op>=</Op> <BigInt /><Var>r</Var><Sup>2</Sup><Var>dm</Var>
      </span>
    </span>
  ),

  'sim-inertia54-pat': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>I</Var>′ <Op>=</Op> <Var>I</Var><Sub>cm</Sub> <Op>+</Op> <Var>M</Var><Var>d</Var><Sup>2</Sup>
      </span>
    </span>
  ),

  // Simulation 5.5: Rotational Equilibrium and Newton's First Law in Rotational Form
  'sim-roteq55': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <BigSum /><Var>τ</Var><Sub>i</Sub> <Op>=</Op> 0
      </span>
    </span>
  ),

  'sim-roteq55-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <BigSum /><Var>τ</Var><Sub>i</Sub> <Op>=</Op> 0
      </span>
      <span className="text-slate-500 font-sans mx-1">⇔</span>
      <span>
        <Var>ω</Var> <Op>=</Op> const
      </span>
    </span>
  ),

  // Simulation 5.6: Newton's Second Law in Rotational Form
  'sim-rotdyn56': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>α</Var><Sub>sys</Sub> <Op>=</Op>{' '}
        <Frac
          num={
            <>
              <BigSum /><Var>τ</Var>
            </>
          }
          den={
            <>
              <Var>I</Var><Sub>sys</Sub>
            </>
          }
        />{' '}
        <Op>=</Op>{' '}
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
      </span>
    </span>
  ),

  'sim-rotdyn56-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>α</Var><Sub>sys</Sub> <Op>=</Op>{' '}
        <Frac
          num={
            <>
              <BigSum /><Var>τ</Var>
            </>
          }
          den={
            <>
              <Var>I</Var><Sub>sys</Sub>
            </>
          }
        />
      </span>
    </span>
  ),

  // Simulation 6.1: Rotational Kinetic Energy
  'sim-rotke61': (
    <span className="inline-flex items-center flex-wrap gap-x-2 font-serif text-[1.05em]">
      <span>
        <Var>K</Var><Sub>rot</Sub> <Op>=</Op>{' '}
        <Frac num="1" den="2" />
        <Var>I</Var><Var>ω</Var><Sup>2</Sup>
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>K</Var><Sub>tot</Sub> <Op>=</Op>{' '}
        <Frac num="1" den="2" />
        <Var>M</Var><Var>v</Var><Sub>cm</Sub><Sup>2</Sup> <Op>+</Op>{' '}
        <Frac num="1" den="2" />
        <Var>I</Var><Sub>cm</Sub><Var>ω</Var><Sup>2</Sup>
      </span>
    </span>
  ),

  'sim-rotke61-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>K</Var><Sub>rot</Sub> <Op>=</Op>{' '}
        <Frac num="1" den="2" />
        <Var>I</Var><Var>ω</Var><Sup>2</Sup>
      </span>
    </span>
  ),

  // Simulation 6.2: Torque and Work
  'sim-torquework62': (
    <span className="inline-flex items-center flex-wrap gap-x-2 font-serif text-[1.05em]">
      <span>
        <Var>W</Var> <Op>=</Op>{' '}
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
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>W</Var><Sub>net</Sub> <Op>=</Op> <Var>Δ</Var><Var>K</Var><Sub>rot</Sub>
      </span>
    </span>
  ),

  'sim-torquework62-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>W</Var> <Op>=</Op>{' '}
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
      </span>
    </span>
  ),

  // Simulation 6.3: Angular Momentum and Angular Impulse
  'sim-angmom63': (
    <span className="inline-flex items-center flex-wrap gap-x-2 font-serif text-[1.05em]">
      <span>
        <Var>L</Var> <Op>=</Op> <Var>I</Var><Var>ω</Var> <Op>=</Op> <Var>r</Var> <Op>×</Op> <Var>p</Var>
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>Δ</Var><Var>L</Var> <Op>=</Op>{' '}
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
      </span>
    </span>
  ),

  'sim-angmom63-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>L</Var> <Op>=</Op> <Var>I</Var><Var>ω</Var>
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>Δ</Var><Var>L</Var> <Op>=</Op>{' '}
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
      </span>
    </span>
  ),

  // Simulation 6.4: Conservation of Angular Momentum
  'sim-angcons64': (
    <span className="inline-flex items-center flex-wrap gap-x-2 font-serif text-[1.05em]">
      <span>
        <BigSum /><Var>L</Var><Sub>i</Sub> <Op>=</Op> <BigSum /><Var>L</Var><Sub>f</Sub>
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>I</Var><Sub>0</Sub><Var>ω</Var><Sub>0</Sub> <Op>=</Op> <Var>I</Var><Sub>f</Sub><Var>ω</Var><Sub>f</Sub>
      </span>
    </span>
  ),

  'sim-angcons64-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.02em]">
      <span>
        <BigSum /><Var>L</Var><Sub>i</Sub> <Op>=</Op> <BigSum /><Var>L</Var><Sub>f</Sub>
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>I</Var><Sub>0</Sub><Var>ω</Var><Sub>0</Sub> <Op>=</Op> <Var>I</Var><Sub>f</Sub><Var>ω</Var><Sub>f</Sub>
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>J</Var><Sub>2→1</Sub> <Op>=</Op> <Op>−</Op><Var>J</Var><Sub>1→2</Sub>
      </span>
    </span>
  ),

  // Simulation 6.5: Rolling
  'sim-rolling65': (
    <span className="inline-flex items-center flex-wrap gap-x-2 font-serif text-[1.05em]">
      <span>
        <Var>K</Var><Sub>tot</Sub> <Op>=</Op> <Var>K</Var><Sub>trans</Sub> <Op>+</Op> <Var>K</Var><Sub>rot</Sub>
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>v</Var><Sub>cm</Sub> <Op>=</Op> <Var>r</Var><Var>ω</Var>
      </span>
    </span>
  ),

  'sim-rolling65-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.02em]">
      <span>
        <Var>K</Var><Sub>tot</Sub> <Op>=</Op> <Var>K</Var><Sub>trans</Sub> <Op>+</Op> <Var>K</Var><Sub>rot</Sub>
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>v</Var><Sub>cm</Sub> <Op>=</Op> <Var>r</Var><Var>ω</Var>
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>a</Var><Sub>cm</Sub> <Op>=</Op> <Var>r</Var><Var>α</Var>
      </span>
    </span>
  ),

  // Simulation 6.6: Motion of Orbiting Satellites
  'sim-orbits66': (
    <span className="inline-flex items-center flex-wrap gap-x-2 font-serif text-[1.05em]">
      <span>
        <Var>U</Var><Sub>g</Sub> <Op>=</Op> <Op>−</Op><Frac num={<><Var>G</Var><Var>M</Var><Var>m</Var></>} den={<Var>r</Var>} />
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>E</Var><Sub>tot</Sub> <Op>=</Op> <Op>−</Op><Frac num={<><Var>G</Var><Var>M</Var><Var>m</Var></>} den={<>2<Var>r</Var></>} />
      </span>
    </span>
  ),

  'sim-orbits66-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.0em]">
      <span>
        <Var>E</Var><Sub>tot</Sub> <Op>=</Op> <Op>−</Op><Frac num={<><Var>G</Var><Var>M</Var><Var>m</Var></>} den={<>2<Var>r</Var></>} />
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>K</Var> <Op>=</Op> <Op>−</Op>½<Var>U</Var>
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>v</Var><Sub>esc</Sub> <Op>=</Op> √(2<Var>G</Var><Var>M</Var>/<Var>r</Var>)
      </span>
    </span>
  ),

  // Simulation 7.1: Defining Simple Harmonic Motion (SHM)
  'sim-shm71': (
    <span className="inline-flex items-center flex-wrap gap-x-2 font-serif text-[1.05em]">
      <span>
        <Var>F</Var><Sub>x</Sub> <Op>=</Op> <Op>−</Op><Var>k</Var>Δ<Var>x</Var>
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <BigSum /><Var>F</Var> <Op>=</Op> 0 at <Var>x</Var><Sub>eq</Sub>
      </span>
    </span>
  ),

  'sim-shm71-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.02em]">
      <span>
        <Var>F</Var><Sub>x</Sub> <Op>=</Op> <Op>−</Op><Var>k</Var>Δ<Var>x</Var>
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <BigSum /><Var>F</Var><Sub>eq</Sub> <Op>=</Op> 0
      </span>
    </span>
  ),

  // Simulation 7.2: Frequency and Period of SHM
  'sim-shm72': (
    <span className="inline-flex items-center flex-wrap gap-x-2 font-serif text-[1.02em]">
      <span className="inline-flex items-center">
        <Var>T</Var> <Op>=</Op> <Frac num="2π" den={<Var>ω</Var>} /> <Op>=</Op>{' '}
        <Frac num="1" den={<Var>f</Var>} />
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>T</Var><Sub>s</Sub> <Op>=</Op> 2π√(<Var>m</Var>/<Var>k</Var>)
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>T</Var><Sub>p</Sub> <Op>=</Op> 2π√(<Var>l</Var>/<Var>g</Var>)
      </span>
    </span>
  ),

  'sim-shm72-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[0.98em]">
      <span className="inline-flex items-center">
        <Var>T</Var> <Op>=</Op> <Frac num="2π" den={<Var>ω</Var>} /> <Op>=</Op>{' '}
        <Frac num="1" den={<Var>f</Var>} />
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>T</Var><Sub>s</Sub> <Op>=</Op> 2π√(<Var>m</Var>/<Var>k</Var>)
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>T</Var><Sub>p</Sub> <Op>=</Op> 2π√(<Var>l</Var>/<Var>g</Var>)
      </span>
    </span>
  ),

  // Simulation 7.3: Representing and Analyzing SHM
  'sim-shm73': (
    <span className="inline-flex items-center flex-wrap gap-x-2 font-serif text-[1.02em]">
      <span>
        <Var>x</Var> <Op>=</Op> <Var>A</Var>cos(<Var>ω</Var><Var>t</Var> <Op>+</Op> <Var>φ</Var>)
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>a</Var> <Op>=</Op> <Op>−</Op><Var>ω</Var><Sup>2</Sup><Var>x</Var>
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>v</Var><Sub>max</Sub> <Op>=</Op> <Var>A</Var><Var>ω</Var>
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>a</Var><Sub>max</Sub> <Op>=</Op> <Var>A</Var><Var>ω</Var><Sup>2</Sup>
      </span>
    </span>
  ),

  'sim-shm73-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[0.98em]">
      <span>
        <Var>x</Var> <Op>=</Op> <Var>A</Var>cos(<Var>ω</Var><Var>t</Var> <Op>+</Op> <Var>φ</Var>)
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>a</Var> <Op>=</Op> <Op>−</Op><Var>ω</Var><Sup>2</Sup><Var>x</Var>
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>v</Var><Sub>max</Sub> <Op>=</Op> <Var>A</Var><Var>ω</Var>
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>a</Var><Sub>max</Sub> <Op>=</Op> <Var>A</Var><Var>ω</Var><Sup>2</Sup>
      </span>
    </span>
  ),

  // Simulation 7.4: Energy of Simple Harmonic Oscillators
  'sim-shm74': (
    <span className="inline-flex items-center flex-wrap gap-x-2 font-serif text-[1.04em]">
      <span>
        <Var>E</Var><Sub>total</Sub> <Op>=</Op> <Var>U</Var> <Op>+</Op> <Var>K</Var>
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>E</Var><Sub>total</Sub> <Op>=</Op> <Frac num="1" den="2" /><Var>k</Var><Var>A</Var><Sup>2</Sup>
      </span>
    </span>
  ),

  'sim-shm74-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.02em]">
      <span>
        <Var>E</Var><Sub>total</Sub> <Op>=</Op> <Var>U</Var> <Op>+</Op> <Var>K</Var> <Op>=</Op> <Frac num="1" den="2" /><Var>k</Var><Var>A</Var><Sup>2</Sup>
      </span>
    </span>
  ),

  // Simulation 7.5: Simple and Physical Pendulums
  'sim-shm75': (
    <span className="inline-flex items-center flex-wrap gap-x-2 font-serif text-[1.0em]">
      <span>
        <Var>T</Var><Sub>phys</Sub> <Op>=</Op> 2π√(<Var>I</Var>/(<Var>m</Var><Var>g</Var><Var>d</Var>))
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>T</Var><Sub>p</Sub> <Op>=</Op> 2π√(<Var>ℓ</Var>/<Var>g</Var>)
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>I</Var><Var>α</Var> <Op>=</Op> <Op>−</Op><Var>k</Var>Δ<Var>θ</Var>
      </span>
    </span>
  ),

  'sim-shm75-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[0.98em]">
      <span>
        <Var>T</Var><Sub>phys</Sub> <Op>=</Op> 2π√(<Var>I</Var>/(<Var>m</Var><Var>g</Var><Var>d</Var>))
      </span>
      <span className="text-slate-500 font-sans">·</span>
      <span>
        <Var>I</Var><Var>α</Var> <Op>=</Op> <Op>−</Op><Var>k</Var>Δ<Var>θ</Var>
      </span>
    </span>
  ),

  // Simulation 8.2: Conservation of Electric Charge & Process of Charging
  'sim-charging82': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <BigSum /><Var>Q</Var><Sub>i</Sub> <Op>=</Op> <BigSum /><Var>Q</Var><Sub>f</Sub>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>Q</Var> <Op>=</Op> (<Var>N</Var><Sub>p</Sub> <Op>−</Op> <Var>N</Var><Sub>e</Sub>)<Var>e</Var>
      </span>
    </span>
  ),

  // Simulation 8.3: Electrostatic Field & Lorentz Dynamics
  'sim-field': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>F</Vec> <Op>=</Op> <Var>q</Var>(<Vec>E</Vec> <Op>+</Op> <Vec>v</Vec> <Cross /> <Vec>B</Vec>)
      </span>
    </span>
  ),

  // Simulation 8.4: Electric Fields of Charge Distributions
  'sim-distributions84': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>E</Vec> <Op>=</Op> <Frac num="1" den={<>4<Var>π</Var><Var>ε</Var><Sub>0</Sub></>} />{' '}
        <BigInt /> <Frac num={<><Var>d</Var><Var>q</Var></>} den={<><Var>r</Var><Sup>2</Sup></>} />{' '}
        <Var>r̂</Var>
      </span>
    </span>
  ),

  // Simulation 8.5: Electric Flux (Surface Integral & Constant-Field Dot Product)
  'sim-flux85': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>Φ</Var><Sub>E</Sub> <Op>=</Op> <BigInt /> <Vec>E</Vec> <Dot /> <Var>d</Var><Vec>A</Vec>
      </span>
    </span>
  ),

  'sim-flux85-dot': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>Φ</Var><Sub>E</Sub> <Op>=</Op> <Vec>E</Vec> <Dot /> <Vec>A</Vec>
      </span>
    </span>
  ),

  // Simulation 8.6: Gauss's Law & Charge Density Volume Integral
  'sim-gauss86': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <BigContourInt /> <Vec>E</Vec> <Dot /> <Var>d</Var><Vec>A</Vec> <Op>=</Op> <Frac num={<><Var>q</Var><Sub>enc</Sub></>} den={<><Var>ε</Var><Sub>0</Sub></>} />
      </span>
    </span>
  ),

  'sim-gauss86-rho': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>Q</Var><Sub>total</Sub> <Op>=</Op> <BigInt /> <Var>ρ</Var>(<Vec>r</Vec>) <Var>d</Var><Var>V</Var>
      </span>
    </span>
  ),

  // Simulation 9.1: Electric Potential Energy
  'sim-potential91': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>U</Var><Sub>E</Sub> <Op>=</Op>{' '}
        <Frac num={<>1</>} den={<>4<Var>πε</Var><Sub>0</Sub></>} />{' '}
        <Frac num={<><Var>q</Var><Sub>1</Sub><Var>q</Var><Sub>2</Sub></>} den={<Var>r</Var>} />
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>U</Var><Sub>sys</Sub> <Op>=</Op> <BigSum /><Sub>i&lt;j</Sub>{' '}
        <Var>k</Var>
        <Frac num={<><Var>q</Var><Sub>i</Sub><Var>q</Var><Sub>j</Sub></>} den={<><Var>r</Var><Sub>ij</Sub></>} />
      </span>
    </span>
  ),

  'sim-potential91-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.02em]">
      <span>
        <Var>U</Var><Sub>E</Sub> <Op>=</Op>{' '}
        <Frac num={<>1</>} den={<>4<Var>πε</Var><Sub>0</Sub></>} />{' '}
        <Frac num={<><Var>q</Var><Sub>1</Sub><Var>q</Var><Sub>2</Sub></>} den={<Var>r</Var>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>U</Var><Sub>sys</Sub> <Op>=</Op> <BigSum /><Sub>i&lt;j</Sub>{' '}
        <Var>k</Var>
        <Frac num={<><Var>q</Var><Sub>i</Sub><Var>q</Var><Sub>j</Sub></>} den={<><Var>r</Var><Sub>ij</Sub></>} />
      </span>
    </span>
  ),

  'sim-potential91-pair': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>U</Var><Sub>E</Sub> <Op>=</Op>{' '}
        <Frac num={<>1</>} den={<>4<Var>πε</Var><Sub>0</Sub></>} />{' '}
        <Frac num={<><Var>q</Var><Sub>1</Sub><Var>q</Var><Sub>2</Sub></>} den={<Var>r</Var>} />{' '}
        <Op>=</Op> <Var>k</Var>
        <Frac num={<><Var>q</Var><Sub>1</Sub><Var>q</Var><Sub>2</Sub></>} den={<Var>r</Var>} />
      </span>
    </span>
  ),

  'sim-potential91-sum': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>U</Var><Sub>E,sys</Sub> <Op>=</Op> <BigSum /><Sub>i&lt;j</Sub>{' '}
        <Var>k</Var>
        <Frac num={<><Var>q</Var><Sub>i</Sub><Var>q</Var><Sub>j</Sub></>} den={<><Var>r</Var><Sub>ij</Sub></>} />
      </span>
    </span>
  ),

  'sim-potential91-work': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>W</Var><Sub>ext</Sub>(∞ → <Var>r</Var>) <Op>=</Op> <Var>U</Var><Sub>E</Sub> <Op>=</Op> −<Var>W</Var><Sub>E</Sub>
      </span>
    </span>
  ),

  // Simulation 9.2: Electric Potential
  'sim-potential92': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>V</Var> <Op>=</Op>{' '}
        <Frac num={<>1</>} den={<>4<Var>πε</Var><Sub>0</Sub></>} />{' '}
        <BigInt />{' '}
        <Frac num={<><Var>d</Var><Var>q</Var></>} den={<Var>r</Var>} />
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>E</Var><Sub>x</Sub> <Op>=</Op> <Op>−</Op>
        <Frac num={<><Var>d</Var><Var>V</Var></>} den={<><Var>d</Var><Var>x</Var></>} />
      </span>
    </span>
  ),

  'sim-potential92-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.0em]">
      <span>
        <Var>V</Var> <Op>=</Op>{' '}
        <Frac num={<>1</>} den={<>4<Var>πε</Var><Sub>0</Sub></>} />{' '}
        <BigInt />{' '}
        <Frac num={<><Var>d</Var><Var>q</Var></>} den={<Var>r</Var>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>E</Var><Sub>x</Sub> <Op>=</Op> <Op>−</Op>
        <Frac num={<><Var>d</Var><Var>V</Var></>} den={<><Var>d</Var><Var>x</Var></>} />
      </span>
    </span>
  ),

  'sim-potential92-point': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>V</Var> <Op>=</Op>{' '}
        <Frac num={<>1</>} den={<>4<Var>πε</Var><Sub>0</Sub></>} />{' '}
        <BigSum /><Sub>i</Sub>{' '}
        <Frac num={<><Var>q</Var><Sub>i</Sub></>} den={<><Var>r</Var><Sub>i</Sub></>} />
      </span>
    </span>
  ),

  'sim-potential92-diff': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>Δ</Var><Var>V</Var> <Op>=</Op>{' '}
        <Frac num={<><Var>Δ</Var><Var>U</Var><Sub>E</Sub></>} den={<Var>q</Var>} />{' '}
        <Op>=</Op> <Op>−</Op>
        <BigInt sub="a" sup="b" /> <Vec>E</Vec> <Dot /> <Var>d</Var><Vec>r</Vec>
      </span>
    </span>
  ),

  'sim-potential92-grad': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>E</Var><Sub>x</Sub> <Op>=</Op> <Op>−</Op>
        <Frac num={<><Var>d</Var><Var>V</Var></>} den={<><Var>d</Var><Var>x</Var></>} />
      </span>
    </span>
  ),

  // Simulation 9.3: Conservation of Electric Energy
  'sim-energy93': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>Δ</Var><Var>U</Var><Sub>E</Sub> <Op>=</Op> <Var>q</Var><Var>Δ</Var><Var>V</Var>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>Δ</Var><Var>K</Var> <Op>+</Op> <Var>Δ</Var><Var>U</Var><Sub>E</Sub> <Op>=</Op> 0
      </span>
    </span>
  ),

  'sim-energy93-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.0em]">
      <span>
        <Var>Δ</Var><Var>U</Var><Sub>E</Sub> <Op>=</Op> <Var>q</Var><Var>Δ</Var><Var>V</Var>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>Δ</Var><Var>K</Var> <Op>+</Op> <Var>Δ</Var><Var>U</Var><Sub>E</Sub> <Op>=</Op> 0
      </span>
    </span>
  ),

  'sim-energy93-du': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>Δ</Var><Var>U</Var><Sub>E</Sub> <Op>=</Op> <Var>q</Var><Var>Δ</Var><Var>V</Var>
      </span>
    </span>
  ),

  'sim-energy93-cons': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>Δ</Var><Var>K</Var> <Op>+</Op> <Var>Δ</Var><Var>U</Var><Sub>E</Sub> <Op>=</Op> 0
      </span>
      <span className="text-slate-500 font-sans mx-1">⇒</span>
      <span>
        <Var>K</Var><Sub>i</Sub> <Op>+</Op> <Var>q</Var><Var>V</Var><Sub>i</Sub> <Op>=</Op> <Var>K</Var><Sub>f</Sub> <Op>+</Op> <Var>q</Var><Var>V</Var><Sub>f</Sub>
      </span>
    </span>
  ),

  // Simulation 10.1: Electrostatics with Conductors
  'sim-conductors101': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Vec>E</Vec><Sub>in</Sub> <Op>=</Op> 0
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>E</Var><Sub>⊥</Sub> <Op>=</Op>{' '}
        <Frac num={<Var>σ</Var>} den={<><Var>ε</Var><Sub>0</Sub></>} />
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>V</Var> <Op>=</Op> const
      </span>
    </span>
  ),

  'sim-conductors101-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.0em]">
      <span>
        <Var>E</Var><Sub>in</Sub> <Op>=</Op> 0
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>E</Var><Sub>⊥</Sub> <Op>=</Op>{' '}
        <Frac num={<Var>σ</Var>} den={<><Var>ε</Var><Sub>0</Sub></>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>V</Var> <Op>=</Op> const
      </span>
    </span>
  ),

  // Simulation 10.2: Redistribution of Charge Between Conductors
  'sim-redistribution102': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>V</Var><Sub>1</Sub> <Op>=</Op> <Var>V</Var><Sub>2</Sub>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Frac num={<><Var>Q</Var><Sub>1</Sub></>} den={<><Var>R</Var><Sub>1</Sub></>} />{' '}
        <Op>=</Op>{' '}
        <Frac num={<><Var>Q</Var><Sub>2</Sub></>} den={<><Var>R</Var><Sub>2</Sub></>} />
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>V</Var><Sub>ground</Sub> <Op>=</Op> 0
      </span>
    </span>
  ),

  'sim-redistribution102-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.0em]">
      <span>
        <Var>V</Var><Sub>1</Sub> <Op>=</Op> <Var>V</Var><Sub>2</Sub>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Frac num={<><Var>Q</Var><Sub>1</Sub></>} den={<><Var>R</Var><Sub>1</Sub></>} />{' '}
        <Op>=</Op>{' '}
        <Frac num={<><Var>Q</Var><Sub>2</Sub></>} den={<><Var>R</Var><Sub>2</Sub></>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>V</Var><Sub>ground</Sub> <Op>=</Op> 0
      </span>
    </span>
  ),

  // Simulation 10.3: Capacitors
  'sim-capacitors103': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>C</Var> <Op>=</Op>{' '}
        <Frac num={<><Var>κ</Var><Var>ε</Var><Sub>0</Sub><Var>A</Var></>} den={<Var>d</Var>} />
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>E</Var> <Op>=</Op>{' '}
        <Frac num={<Var>Q</Var>} den={<><Var>ε</Var><Sub>0</Sub><Var>A</Var></>} />
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>U</Var><Sub>C</Sub> <Op>=</Op> <Frac num="1" den="2" /><Var>Q</Var><Var>Δ</Var><Var>V</Var>
      </span>
    </span>
  ),

  'sim-capacitors103-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.0em]">
      <span>
        <Var>C</Var> <Op>=</Op>{' '}
        <Frac num={<><Var>κ</Var><Var>ε</Var><Sub>0</Sub><Var>A</Var></>} den={<Var>d</Var>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>E</Var> <Op>=</Op>{' '}
        <Frac num={<Var>Q</Var>} den={<><Var>ε</Var><Sub>0</Sub><Var>A</Var></>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>U</Var><Sub>C</Sub> <Op>=</Op> <Frac num="1" den="2" /><Var>Q</Var><Var>Δ</Var><Var>V</Var>
      </span>
    </span>
  ),

  // Simulation 10.4: Dielectrics
  'sim-dielectrics104': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>κ</Var> <Op>=</Op> <Frac num={<Var>ε</Var>} den={<><Var>ε</Var><Sub>0</Sub></>} /> <Op>=</Op> <Frac num={<><Var>E</Var><Sub>0</Sub></>} den={<Var>E</Var>} />
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <Var>C</Var> <Op>=</Op> <Var>κ</Var><Var>C</Var><Sub>0</Sub>
      </span>
    </span>
  ),

  'sim-dielectrics104-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.0em]">
      <span>
        <Var>κ</Var> <Op>=</Op> <Frac num={<Var>ε</Var>} den={<><Var>ε</Var><Sub>0</Sub></>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>κ</Var> <Op>=</Op> <Frac num={<><Var>E</Var><Sub>0</Sub></>} den={<Var>E</Var>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>C</Var> <Op>=</Op> <Var>κ</Var><Var>C</Var><Sub>0</Sub>
      </span>
    </span>
  ),

  // Simulation 11.1: Electric Current
  'sim-current111': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>I</Var> <Op>=</Op> <Frac num={<><Var>d</Var><Var>q</Var></>} den={<><Var>d</Var><Var>t</Var></>} /> <Op>=</Op> <Var>n</Var><Var>q</Var><Var>v</Var><Sub>d</Sub><Var>A</Var> <Op>=</Op> <BigInt /> <Vec>J</Vec><Dot /><Var>d</Var><Vec>A</Vec>
      </span>
    </span>
  ),

  'sim-current111-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.0em]">
      <span>
        <Var>I</Var> <Op>=</Op> <Frac num={<><Var>d</Var><Var>q</Var></>} den={<><Var>d</Var><Var>t</Var></>} /> <Op>=</Op> <Var>n</Var><Var>q</Var><Var>v</Var><Sub>d</Sub><Var>A</Var>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Vec>E</Vec> <Op>=</Op> <Var>ρ</Var><Vec>J</Vec>
      </span>
    </span>
  ),

  // Simulation 11.2: Simple Circuits
  'sim-circuits112': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>I</Var><Sub>open</Sub> <Op>=</Op> 0
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Op>Δ</Op><Var>V</Var><Sub>short</Sub> <Op>=</Op> 0
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>I</Var> : + <Op>→</Op> −
      </span>
    </span>
  ),

  'sim-circuits112-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.0em]">
      <span>
        <Var>I</Var><Sub>open</Sub> <Op>=</Op> 0
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Op>Δ</Op><Var>V</Var><Sub>short</Sub> <Op>=</Op> 0
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        Conventional <Var>I</Var> (+ <Op>→</Op> −)
      </span>
    </span>
  ),

  // Simulation 11.3: Resistance, Resistivity, and Ohm's Law
  'sim-resistance113': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>R</Var> <Op>=</Op> <Frac num={<><Var>ρ</Var><Var>ℓ</Var></>} den={<Var>A</Var>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>I</Var> <Op>=</Op> <Frac num={<><Op>Δ</Op><Var>V</Var></>} den={<Var>R</Var>} />
      </span>
    </span>
  ),

  'sim-resistance113-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.0em]">
      <span>
        <Var>R</Var> <Op>=</Op> <Frac num={<><Var>ρ</Var><Var>ℓ</Var></>} den={<Var>A</Var>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>R</Var> <Op>=</Op> <BigInt /> <Frac num={<><Var>ρ</Var>(<Var>ℓ</Var>)<Var>d</Var><Var>ℓ</Var></>} den={<Var>A</Var>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>I</Var> <Op>=</Op> <Frac num={<><Op>Δ</Op><Var>V</Var></>} den={<Var>R</Var>} />
      </span>
    </span>
  ),

  // Simulation 11.4: Electric Power
  'sim-power114': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>P</Var> <Op>=</Op> <Var>I</Var><Op>Δ</Op><Var>V</Var>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>P</Var> <Op>=</Op> <Var>I</Var><Sup>2</Sup><Var>R</Var> <Op>=</Op> <Frac num={<><Op>Δ</Op><Var>V</Var><Sup>2</Sup></>} den={<Var>R</Var>} />
      </span>
    </span>
  ),

  'sim-power114-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.0em]">
      <span>
        <Var>P</Var> <Op>=</Op> <Var>I</Var><Op>Δ</Op><Var>V</Var>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>P</Var> <Op>=</Op> <Var>I</Var><Sup>2</Sup><Var>R</Var> <Op>=</Op> <Frac num={<><Op>Δ</Op><Var>V</Var><Sup>2</Sup></>} den={<Var>R</Var>} />
      </span>
    </span>
  ),

  // Simulation 11.5: Compound Direct Current Circuits
  'sim-compound115': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>R</Var><Sub>eq,s</Sub> <Op>=</Op> <BigSum /> <Var>R</Var><Sub>i</Sub>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Frac num="1" den={<><Var>R</Var><Sub>eq,p</Sub></>} /> <Op>=</Op> <BigSum /> <Frac num="1" den={<><Var>R</Var><Sub>i</Sub></>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Op>Δ</Op><Var>V</Var><Sub>term</Sub> <Op>=</Op> <Var>ℰ</Var> <Op>−</Op> <Var>I</Var><Var>r</Var>
      </span>
    </span>
  ),

  'sim-compound115-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.0em]">
      <span>
        <Var>R</Var><Sub>eq,s</Sub> <Op>=</Op> <BigSum /> <Var>R</Var><Sub>i</Sub>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Frac num="1" den={<><Var>R</Var><Sub>eq,p</Sub></>} /> <Op>=</Op> <BigSum /> <Frac num="1" den={<><Var>R</Var><Sub>i</Sub></>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Op>Δ</Op><Var>V</Var><Sub>term</Sub> <Op>=</Op> <Var>ℰ</Var> <Op>−</Op> <Var>I</Var><Var>r</Var>
      </span>
    </span>
  ),

  // Simulation 11.6: Kirchhoff's Loop Rule
  'sim-loop116': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <BigSum /> <Op>Δ</Op><Var>V</Var> <Op>=</Op> 0
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Op>Δ</Op><Var>U</Var><Sub>E</Sub> <Op>=</Op> <Var>q</Var><Op>Δ</Op><Var>V</Var>
      </span>
    </span>
  ),

  'sim-loop116-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.0em]">
      <span>
        <BigSum /> <Op>Δ</Op><Var>V</Var> <Op>=</Op> 0
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Op>Δ</Op><Var>U</Var><Sub>E</Sub> <Op>=</Op> <Var>q</Var><Op>Δ</Op><Var>V</Var>
      </span>
    </span>
  ),

  // Simulation 11.7: Kirchhoff's Junction Rule
  'sim-junction117': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <BigSum /> <Var>I</Var><Sub>in</Sub> <Op>=</Op> <BigSum /> <Var>I</Var><Sub>out</Sub>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Frac num={<span>d<Var>Q</Var><Sub>node</Sub></span>} den={<span>d<Var>t</Var></span>} /> <Op>=</Op> 0
      </span>
    </span>
  ),

  'sim-junction117-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.0em]">
      <span>
        <BigSum /> <Var>I</Var><Sub>in</Sub> <Op>=</Op> <BigSum /> <Var>I</Var><Sub>out</Sub>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Op>Δ</Op><Var>Q</Var><Sub>in</Sub> <Op>=</Op> <Op>Δ</Op><Var>Q</Var><Sub>out</Sub>
      </span>
    </span>
  ),

  // Simulation 11.8: Resistor-Capacitor (RC) Circuits
  'sim-rc118': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <Var>ℰ</Var> <Op>=</Op> <Frac num={<span>d<Var>q</Var></span>} den={<span>d<Var>t</Var></span>} /><Var>R</Var> <Op>+</Op> <Frac num={<Var>q</Var>} den={<Var>C</Var>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>τ</Var> <Op>=</Op> <Var>R</Var><Sub>eq</Sub><Var>C</Var><Sub>eq</Sub>
      </span>
    </span>
  ),

  'sim-rc118-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.0em]">
      <span>
        <Var>τ</Var> <Op>=</Op> <Var>R</Var><Sub>eq</Sub><Var>C</Var><Sub>eq</Sub>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>ℰ</Var> <Op>=</Op> <Var>R</Var><Frac num={<span>d<Var>q</Var></span>} den={<span>d<Var>t</Var></span>} /> <Op>+</Op> <Frac num={<Var>q</Var>} den={<Var>C</Var>} />
      </span>
    </span>
  ),

  // Simulation 12.1: Magnetic Fields
  'sim-mag121': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <BigContourInt /> <Vec>B</Vec> <Dot /> <Var>d</Var><Vec>A</Vec> <Op>=</Op> 0
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>μ</Var><Sub>0</Sub> <Op>=</Op> 4π × 10<sup className="text-[0.72em] leading-none">−7</sup> T·m/A
      </span>
    </span>
  ),

  'sim-mag121-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.0em]">
      <span>
        <BigContourInt /> <Vec>B</Vec> <Dot /> <Var>d</Var><Vec>A</Vec> <Op>=</Op> 0
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>μ</Var><Sub>0</Sub> <Op>=</Op> 4π × 10<sup className="text-[0.72em] leading-none">−7</sup> T·m/A
      </span>
    </span>
  ),

  // Simulation 12.2: Magnetism and Moving Charges
  'sim-mag122': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.02em]">
      <span>
        <Vec>F</Vec><Sub>B</Sub> <Op>=</Op> <Var>q</Var>(<Vec>v</Vec> <Op>×</Op> <Vec>B</Vec>)
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>v</Var><Sub>sel</Sub> <Op>=</Op> <Var>E</Var>/<Var>B</Var>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        Δ<Var>V</Var><Sub>H</Sub> <Op>=</Op> <Var>I</Var><Var>B</Var>/(<Var>n</Var><Var>q</Var><Var>t</Var>)
      </span>
    </span>
  ),

  'sim-mag122-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.0em]">
      <span>
        <Vec>F</Vec><Sub>B</Sub> <Op>=</Op> <Var>q</Var>(<Vec>v</Vec> <Op>×</Op> <Vec>B</Vec>)
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        Δ<Var>V</Var><Sub>H</Sub> <Op>=</Op> <Var>v</Var><Sub>d</Sub><Var>B</Var><Sub>⊥</Sub><Var>w</Var>
      </span>
    </span>
  ),

  // Simulation 12.3: Magnetic Fields of Current-Carrying Wires and the Biot-Savart Law
  'sim-mag123': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.0em]">
      <span>
        <Var>d</Var><Vec>B</Vec> <Op>=</Op>{' '}
        <Frac num={<><Var>μ</Var><Sub>0</Sub></>} den={<>4π</>} />
        <Frac
          num={<><Var>I</Var>(<Var>d</Var><Vec>ℓ</Vec> <Cross /> <Var>r̂</Var>)</>}
          den={<><Var>r</Var><Sup>2</Sup></>}
        />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>B</Var><Sub>loop</Sub> <Op>=</Op> <Frac num={<><Var>μ</Var><Sub>0</Sub><Var>I</Var></>} den={<>2<Var>R</Var></>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Vec>F</Vec><Sub>B</Sub> <Op>=</Op> <BigInt /><Var>I</Var>(<Var>d</Var><Vec>ℓ</Vec> <Cross /> <Vec>B</Vec>)
      </span>
    </span>
  ),

  'sim-mag123-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[0.98em]">
      <span>
        <Var>d</Var><Vec>B</Vec> <Op>=</Op>{' '}
        <Frac num={<><Var>μ</Var><Sub>0</Sub><Var>I</Var>(<Var>d</Var><Vec>ℓ</Vec> <Cross /> <Var>r̂</Var>)</>} den={<>4π<Var>r</Var><Sup>2</Sup></>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Vec>F</Vec><Sub>B</Sub> <Op>=</Op> <BigInt /><Var>I</Var>(<Var>d</Var><Vec>ℓ</Vec> <Cross /> <Vec>B</Vec>)
      </span>
    </span>
  ),

  // Simulation 12.4: Ampère's Law
  'sim-mag124': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.0em]">
      <span>
        <BigContourInt /> <Vec>B</Vec> <Dot /> <Var>d</Var><Vec>ℓ</Vec> <Op>=</Op> <Var>μ</Var><Sub>0</Sub><Var>I</Var><Sub>enc</Sub>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>B</Var><Sub>wire</Sub> <Op>=</Op> <Frac num={<><Var>μ</Var><Sub>0</Sub><Var>I</Var></>} den={<>2π<Var>r</Var></>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>B</Var><Sub>sol</Sub> <Op>=</Op> <Var>μ</Var><Sub>0</Sub><Var>n</Var><Var>I</Var>
      </span>
    </span>
  ),

  'sim-mag124-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[0.98em]">
      <span>
        <BigContourInt /> <Vec>B</Vec> <Dot /> <Var>d</Var><Vec>ℓ</Vec> <Op>=</Op> <Var>μ</Var><Sub>0</Sub><Var>I</Var><Sub>enc</Sub>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>B</Var><Sub>sol</Sub> <Op>=</Op> <Var>μ</Var><Sub>0</Sub><Var>n</Var><Var>I</Var>
      </span>
    </span>
  ),

  // Simulation 13.1: Magnetic Flux
  'sim-flux131': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.02em]">
      <span>
        <Var>Φ</Var><Sub>B</Sub> <Op>=</Op> <Vec>B</Vec> <Dot /> <Vec>A</Vec> <Op>=</Op> <Var>B</Var><Var>A</Var> cos<Var>θ</Var>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>Φ</Var><Sub>B</Sub> <Op>=</Op> <BigInt /> <Vec>B</Vec> <Dot /> <Var>d</Var><Vec>A</Vec>
      </span>
    </span>
  ),

  'sim-flux131-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[0.98em]">
      <span>
        <Var>Φ</Var><Sub>B</Sub> <Op>=</Op> <Vec>B</Vec> <Dot /> <Vec>A</Vec>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>Φ</Var><Sub>B</Sub> <Op>=</Op> <BigInt /> <Vec>B</Vec> <Dot /> <Var>d</Var><Vec>A</Vec>
      </span>
    </span>
  ),

  // Simulation 13.2: Electromagnetic Induction
  'sim-induct132': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[0.98em]">
      <span>
        <Var>ℰ</Var> <Op>=</Op> <BigContourInt /> <Vec>E</Vec> <Dot /> <Var>d</Var><Vec>ℓ</Vec> <Op>=</Op> <Op>−</Op>
        <Frac num={<><Var>d</Var><Var>Φ</Var><Sub>B</Sub></>} den={<><Var>d</Var><Var>t</Var></>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        |<Var>ℰ</Var><Sub>sol</Sub>| <Op>=</Op> <Var>N</Var>|<Var>d</Var><Var>Φ</Var><Sub>B</Sub>/<Var>d</Var><Var>t</Var>|
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>c</Var> <Op>=</Op> 1/√(<Var>ε</Var><Sub>0</Sub><Var>μ</Var><Sub>0</Sub>)
      </span>
    </span>
  ),

  'sim-induct132-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[0.98em]">
      <span>
        <Var>ℰ</Var> <Op>=</Op> <BigContourInt /> <Vec>E</Vec> <Dot /> <Var>d</Var><Vec>ℓ</Vec> <Op>=</Op> <Op>−</Op>
        <Frac num={<><Var>d</Var><Var>Φ</Var><Sub>B</Sub></>} den={<><Var>d</Var><Var>t</Var></>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        |<Var>ℰ</Var><Sub>sol</Sub>| <Op>=</Op> <Var>N</Var>|<Var>d</Var><Var>Φ</Var><Sub>B</Sub>/<Var>d</Var><Var>t</Var>|
      </span>
    </span>
  ),

  // Simulation 13.3: Induced Currents and Magnetic Forces
  'sim-force133': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[0.98em]">
      <span>
        <Vec>F</Vec><Sub>B</Sub> <Op>=</Op> <BigInt /><Var>I</Var>(<Var>d</Var><Vec>ℓ</Vec> <Cross /> <Vec>B</Vec>)
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>F</Var><Sub>B</Sub> <Op>=</Op> <Frac num={<><Var>B</Var><Sup>2</Sup><Var>w</Var><Sup>2</Sup><Var>v</Var></>} den={<Var>R</Var>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>v</Var><Sub>T</Sub> <Op>=</Op> <Frac num={<><Var>m</Var><Var>g</Var><Var>R</Var></>} den={<><Var>B</Var><Sup>2</Sup><Var>w</Var><Sup>2</Sup></>} />
      </span>
    </span>
  ),

  'sim-force133-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[0.98em]">
      <span>
        <Vec>F</Vec><Sub>B</Sub> <Op>=</Op> <BigInt /><Var>I</Var>(<Var>d</Var><Vec>ℓ</Vec> <Cross /> <Vec>B</Vec>)
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>F</Var><Sub>B</Sub> <Op>=</Op> <Frac num={<><Var>B</Var><Sup>2</Sup><Var>w</Var><Sup>2</Sup><Var>v</Var></>} den={<Var>R</Var>} />
      </span>
    </span>
  ),

  // Simulation 13.4: Inductance
  'sim-induct134': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[0.98em]">
      <span>
        <Var>L</Var><Sub>sol</Sub> <Op>=</Op> <Frac num={<><Var>μ</Var><Sub>core</Sub><Var>N</Var><Sup>2</Sup><Var>A</Var></>} den={<Var>ℓ</Var>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>U</Var><Sub>L</Sub> <Op>=</Op> <Frac num="1" den="2" /><Var>L</Var><Var>I</Var><Sup>2</Sup>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>ℰ</Var><Sub>i</Sub> <Op>=</Op> <Op>−</Op><Var>L</Var> <Frac num={<><Var>d</Var><Var>I</Var></>} den={<><Var>d</Var><Var>t</Var></>} />
      </span>
    </span>
  ),

  'sim-induct134-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[0.98em]">
      <span>
        <Var>L</Var><Sub>sol</Sub> <Op>=</Op> <Frac num={<><Var>μ</Var><Sub>core</Sub><Var>N</Var><Sup>2</Sup><Var>A</Var></>} den={<Var>ℓ</Var>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>U</Var><Sub>L</Sub> <Op>=</Op> <Frac num="1" den="2" /><Var>L</Var><Var>I</Var><Sup>2</Sup>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>ℰ</Var><Sub>i</Sub> <Op>=</Op> <Op>−</Op><Var>L</Var><Var>dI</Var>/<Var>dt</Var>
      </span>
    </span>
  ),

  // Simulation 13.5: Circuits with Resistors and Inductors (LR Circuits)
  'sim-lr135': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[0.98em]">
      <span>
        <Var>ℰ</Var> <Op>=</Op> <Var>I</Var><Var>R</Var> <Op>+</Op> <Var>L</Var> <Frac num={<><Var>d</Var><Var>I</Var></>} den={<><Var>d</Var><Var>t</Var></>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>τ</Var> <Op>=</Op> <Frac num={<Var>L</Var>} den={<><Var>R</Var><Sub>eq</Sub></>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>I</Var>(<Var>τ</Var>) <Op>=</Op> 63% / 37%
      </span>
    </span>
  ),

  'sim-lr135-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[0.98em]">
      <span>
        <Var>ℰ</Var> <Op>=</Op> <Var>I</Var><Var>R</Var> <Op>+</Op> <Var>L</Var><Var>dI</Var>/<Var>dt</Var>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>τ</Var> <Op>=</Op> <Frac num={<Var>L</Var>} den={<><Var>R</Var><Sub>eq</Sub></>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>U</Var><Sub>L</Sub> <Op>=</Op> <Frac num="1" den="2" /><Var>L</Var><Var>I</Var><Sup>2</Sup>
      </span>
    </span>
  ),

  // Simulation 13.6: Circuits with Capacitors and Inductors (LC Circuits)
  'sim-lc136': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[0.98em]">
      <span>
        <Frac num={<><Var>d</Var><Sup>2</Sup><Var>q</Var></>} den={<><Var>d</Var><Var>t</Var><Sup>2</Sup></>} />{' '}
        <Op>=</Op> <Op>−</Op><Frac num="1" den={<><Var>L</Var><Var>C</Var></>} /><Var>q</Var>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>ω</Var> <Op>=</Op> <Frac num="1" den={<>√(<Var>LC</Var>)</>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Frac num={<><Var>Q</Var><Sub>0</Sub><Sup>2</Sup></>} den={<>2<Var>C</Var></>} /> <Op>=</Op>{' '}
        <Frac num="1" den="2" /><Var>L</Var><Var>I</Var><Sub>max</Sub><Sup>2</Sup>
      </span>
    </span>
  ),

  'sim-lc136-header': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[0.98em]">
      <span>
        <Frac num={<><Var>d</Var><Sup>2</Sup><Var>q</Var></>} den={<><Var>d</Var><Var>t</Var><Sup>2</Sup></>} />{' '}
        <Op>=</Op> <Op>−</Op><Frac num="1" den={<><Var>L</Var><Var>C</Var></>} /><Var>q</Var>
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>ω</Var> <Op>=</Op> <Frac num="1" den={<>√(<Var>LC</Var>)</>} />
      </span>
      <span className="text-[color:var(--eq-sep,rgba(56,189,248,0.6))] font-sans mx-0.5">·</span>
      <span>
        <Var>U</Var><Sub>C</Sub> <Op>+</Op> <Var>U</Var><Sub>L</Sub> <Op>=</Op> <Frac num="1" den="2" /><Var>L</Var><Var>I</Var><Sub>max</Sub><Sup>2</Sup>
      </span>
    </span>
  ),

  // Simulation 11.S: 3D Circuit Workbench
  'sim-circuit': (
    <span className="inline-flex items-center flex-wrap gap-x-1.5 font-serif text-[1.05em]">
      <span>
        <BigSum /> <Var>I</Var><Sub>in</Sub> <Op>=</Op> <BigSum /> <Var>I</Var><Sub>out</Sub>
      </span>
      <span className="text-slate-500 font-sans mx-1">,</span>
      <span>
        <BigSum /> <Var>Δ</Var><Var>V</Var> <Op>=</Op> 0
      </span>
    </span>
  ),

  // 5 AP Kinematic Equations for Auditor
  'kinematics-1': (
    <span className="inline-flex items-center flex-wrap gap-x-1 font-serif text-[1.1em]">
      <Var>v</Var><Sub>x</Sub> <Op>=</Op> <Var>v</Var><Sub>x0</Sub> <Op>+</Op> <Var>a</Var><Sub>x</Sub><Var>t</Var>
    </span>
  ),

  'kinematics-2': (
    <span className="inline-flex items-center flex-wrap gap-x-1 font-serif text-[1.1em]">
      <Var>x</Var> <Op>=</Op> <Var>x</Var><Sub>0</Sub> <Op>+</Op> <Var>v</Var><Sub>x0</Sub><Var>t</Var> <Op>+</Op> <Frac num="1" den="2" /><Var>a</Var><Sub>x</Sub><Var>t</Var><Sup>2</Sup>
    </span>
  ),

  'kinematics-3': (
    <span className="inline-flex items-center flex-wrap gap-x-1 font-serif text-[1.1em]">
      <Var>v</Var><Sub>x</Sub><Sup>2</Sup> <Op>=</Op> <Var>v</Var><Sub>x0</Sub><Sup>2</Sup> <Op>+</Op> 2<Var>a</Var><Sub>x</Sub>(<Var>x</Var> <Op>−</Op> <Var>x</Var><Sub>0</Sub>)
    </span>
  ),

  'kinematics-4': (
    <span className="inline-flex items-center flex-wrap gap-x-1 font-serif text-[1.1em]">
      <Var>Δ</Var><Var>x</Var> <Op>=</Op> <BigInt /> <Var>v</Var><Sub>x</Sub>(<Var>t</Var>)<Var>d</Var><Var>t</Var>
    </span>
  ),

  'kinematics-5': (
    <span className="inline-flex items-center flex-wrap gap-x-1 font-serif text-[1.1em]">
      <Var>Δ</Var><Var>v</Var><Sub>x</Sub> <Op>=</Op> <BigInt /> <Var>a</Var><Sub>x</Sub>(<Var>t</Var>)<Var>d</Var><Var>t</Var>
    </span>
  ),
};

/**
 * Universal Math Formula Renderer Component
 */
export const MathFormula: React.FC<{
  formulaKey?: string;
  rawLatex?: string;
  fallbackText?: string;
  className?: string;
}> = ({ formulaKey, rawLatex, fallbackText, className = '' }) => {
  if (formulaKey && AP_MATH_FORMULAS[formulaKey]) {
    return <span className={`inline-flex items-center ${className}`}>{AP_MATH_FORMULAS[formulaKey]}</span>;
  }

  // Check if rawLatex or fallbackText maps directly to known kinematic equations
  if (rawLatex) {
    if (rawLatex.includes('v_{x0} + a_x t')) return <span className={`inline-flex items-center ${className}`}>{AP_MATH_FORMULAS['kinematics-1']}</span>;
    if (rawLatex.includes('\\frac{1}{2}') || rawLatex.includes('0.5') || rawLatex.includes('½')) {
      return <span className={`inline-flex items-center ${className}`}>{AP_MATH_FORMULAS['kinematics-2']}</span>;
    }
    if (rawLatex.includes('v_{x0}^2 + 2') || rawLatex.includes('(x - x_0)')) {
      return <span className={`inline-flex items-center ${className}`}>{AP_MATH_FORMULAS['kinematics-3']}</span>;
    }
    if (rawLatex.includes('\\int v_x') || rawLatex.includes('∫ v_x')) {
      return <span className={`inline-flex items-center ${className}`}>{AP_MATH_FORMULAS['kinematics-4']}</span>;
    }
    if (rawLatex.includes('\\int a_x') || rawLatex.includes('∫ a_x')) {
      return <span className={`inline-flex items-center ${className}`}>{AP_MATH_FORMULAS['kinematics-5']}</span>;
    }
  }

  // Parse common mathematical expressions into handwritten notation
  if (fallbackText) {
    // Try to format fallback strings with formatted math elements
    const formatted = parseSimpleMathStringToJSX(fallbackText);
    return <span className={`inline-flex items-center font-serif ${className}`}>{formatted}</span>;
  }

  return <span className={`font-serif italic ${className}`}>{fallbackText || rawLatex || ''}</span>;
};

/**
 * Converts keyboard/computer notation strings into standard math typography
 */
function parseSimpleMathStringToJSX(text: string): React.ReactNode {
  // Exact compound textbook formulas before splitting on ' · '
  if (text.includes('v_P/E') && text.includes('v_M/E')) {
    return AP_MATH_FORMULAS['sim-relative14'];
  }
  if (text.includes('î') && text.includes('ĵ') && text.includes('r(t)')) {
    return AP_MATH_FORMULAS['sim-motion15'];
  }
  if (text.includes('v_avg') && text.includes('dr/dt')) {
    return AP_MATH_FORMULAS['sim-kinematics12'];
  }
  if (text.includes('∑ Q_i = ∑ Q_f') || text.includes('ΣQ_i = ΣQ_f')) {
    return AP_MATH_FORMULAS['sim-charging82'];
  }
  if (text.includes('dq / r²') || text.includes('dq/r²')) {
    return AP_MATH_FORMULAS['sim-distributions84'];
  }
  if (text.includes('q_enc / ε₀')) {
    return AP_MATH_FORMULAS['sim-gauss86'];
  }
  if (text.includes('∮ E · dA')) {
    return AP_MATH_FORMULAS['unit-8'];
  }
  if (text.includes('∫ E · dA') || (text.includes('Φ_E') && text.includes('dA'))) {
    return AP_MATH_FORMULAS['sim-flux85'];
  }
  if (text.includes('Φ_E') && text.includes('E · A')) {
    return AP_MATH_FORMULAS['sim-flux85-dot'];
  }
  if (text.includes('v(t) = dr/dt') && text.includes('a(t) = dv/dt')) {
    return AP_MATH_FORMULAS['unit-1'];
  }
  if (text.includes('F_ext') && text.includes('cosθ')) {
    return AP_MATH_FORMULAS['sim-forces22-incline'];
  }
  if (text.includes('F_A on B') && text.includes('F_int')) {
    return AP_MATH_FORMULAS['sim-newton23-full'];
  }
  if (text.includes('F_A on B')) {
    return AP_MATH_FORMULAS['sim-newton23'];
  }
  if ((text.includes('∑ F_i = 0') || text.includes('ΣF_i = 0')) && text.includes('const')) {
    return AP_MATH_FORMULAS['sim-newton24-full'];
  }
  if (text.includes('∑ F_i = 0') || text.includes('ΣF_i = 0')) {
    return AP_MATH_FORMULAS['sim-newton24'];
  }
  if (text.includes('a_sys =') && text.includes('F_net')) {
    return AP_MATH_FORMULAS['sim-newton25-full'];
  }
  if (text.includes('a_sys =') && text.includes('m_sys')) {
    return AP_MATH_FORMULAS['sim-newton25'];
  }
  if (text.includes('G m_1 m_2 / r²') || text.includes('G m₁ m₂ / r²')) {
    return AP_MATH_FORMULAS['sim-gravity26'];
  }
  if (text.includes('g = G M / r²') || text.includes('|g| = G M / r²')) {
    return AP_MATH_FORMULAS['sim-gravity26-field'];
  }
  if (text.includes('F_g,partial')) {
    return AP_MATH_FORMULAS['sim-gravity26-shell'];
  }
  if (text.includes('μ_s F_N') && text.includes('μ_k F_N')) {
    return AP_MATH_FORMULAS['sim-friction27'];
  }
  if (text.includes('F_f,k') || text.includes('μ_k F_N')) {
    return AP_MATH_FORMULAS['sim-friction27-kinetic'];
  }
  if (text.includes('F_f,s') || text.includes('μ_s F_N')) {
    return AP_MATH_FORMULAS['sim-friction27-static'];
  }
  if (text.includes('F_s = -k Δx') && text.includes('k_eq')) {
    return AP_MATH_FORMULAS['sim-springs28'];
  }
  if (text.includes('F_s = -k Δx') || text.includes('F_s = -kΔx')) {
    return AP_MATH_FORMULAS['sim-springs28-hooke'];
  }
  if (text.includes('1/k_eq') || text.includes('k_eq,ser')) {
    return AP_MATH_FORMULAS['sim-springs28-series'];
  }
  if (text.includes('k_eq,par')) {
    return AP_MATH_FORMULAS['sim-springs28-parallel'];
  }
  if (text.includes('F_r = -k v') || text.includes('F_r = -kv')) {
    return AP_MATH_FORMULAS['sim-resistive29'];
  }
  if (text.includes('m dv/dt = mg - kv')) {
    return AP_MATH_FORMULAS['sim-resistive29-ode'];
  }
  if (text.includes('a_c = v²/r') && text.includes('T² =')) {
    return AP_MATH_FORMULAS['sim-circular210'];
  }
  if (text.includes('4π² / GM') || text.includes('4π²/(GM)')) {
    return AP_MATH_FORMULAS['sim-circular210-kepler'];
  }
  if (text.includes('a_c = v²/r') || text.includes('a_c = v² / r')) {
    return AP_MATH_FORMULAS['sim-circular210-ac'];
  }
  if (text.includes('K = ½ m v²') && text.includes('v_rel')) {
    return AP_MATH_FORMULAS['sim-kinetic31'];
  }
  if (text.includes('K = ½ m v²') || text.includes('K = 1/2 m v²')) {
    return AP_MATH_FORMULAS['sim-kinetic31-eq'];
  }
  if (text.includes('W = ∫ F(r) · dr') && text.includes('ΔK')) {
    return AP_MATH_FORMULAS['sim-work32'];
  }
  if (text.includes('W = ∫ F(r) · dr') || text.includes('Fd cosθ')) {
    return AP_MATH_FORMULAS['sim-work32-int'];
  }
  if (text.includes('ΔU = −∫ F_cf') && text.includes('F_x = −dU/dx')) {
    return AP_MATH_FORMULAS['sim-potential33'];
  }
  if (text.includes('F_x = −dU/dx')) {
    return AP_MATH_FORMULAS['sim-potential33-fx'];
  }
  if (text.includes('E_mech = K + U') && text.includes('ΔE_sys')) {
    return AP_MATH_FORMULAS['sim-conservation34'];
  }
  if (text.includes('ΔE_sys = W_ext')) {
    return AP_MATH_FORMULAS['sim-conservation34-sys'];
  }
  if (text.includes('P_avg = W/Δt') || (text.includes('dW/dt') && text.includes('Fv cosθ'))) {
    return AP_MATH_FORMULAS['sim-power35'];
  }
  if (text.includes('P_inst = dW/dt')) {
    return AP_MATH_FORMULAS['sim-power35-inst'];
  }
  if (text.includes('p = mv') && text.includes('p_sys')) {
    return AP_MATH_FORMULAS['sim-momentum41'];
  }
  if (text.includes('p = mv')) {
    return AP_MATH_FORMULAS['sim-momentum41-def'];
  }
  if (text.includes('F_net(t) dt = Δp') || (text.includes('J = ∫') && text.includes('dp/dt'))) {
    return AP_MATH_FORMULAS['sim-impulse42-header'];
  }
  if (text.includes('(dm/dt) v') || text.includes('dm/dt')) {
    return AP_MATH_FORMULAS['sim-impulse42-varmass'];
  }
  if (text.includes('v_cm = Σp_i') || (text.includes('v_cm') && text.includes('Σp_f'))) {
    return AP_MATH_FORMULAS['sim-conservation43-header'];
  }
  if (text.includes('K_sys,i = K_sys,f') || (text.includes('K_sys,f < K_sys,i') && text.includes('ΔE_nc'))) {
    return AP_MATH_FORMULAS['sim-collisions44'];
  }
  if (text.includes('ω = dθ/dt') || (text.includes('α = dω/dt') && text.includes('Δθ'))) {
    return AP_MATH_FORMULAS['sim-rotkin51'];
  }
  if (text.includes('Δs = rΔθ') || (text.includes('v = rω') && text.includes('a_T = rα'))) {
    return AP_MATH_FORMULAS['sim-linrot52'];
  }
  if (text.includes('τ = r × F') || (text.includes('rF sin θ') && text.includes('r_⊥'))) {
    return AP_MATH_FORMULAS['sim-torque53'];
  }
  if (text.includes('∫ r² dm') || (text.includes('I_cm + Md²') && text.includes('mᵢrᵢ²'))) {
    return AP_MATH_FORMULAS['sim-inertia54'];
  }
  if (text.includes('Στᵢ = 0') || (text.includes('Στ') && text.includes('ω = const'))) {
    return AP_MATH_FORMULAS['sim-roteq55-header'];
  }
  if (text.includes('α_sys = Στ / I_sys') || (text.includes('Στ / I_sys') && text.includes('τ_net'))) {
    return AP_MATH_FORMULAS['sim-rotdyn56'];
  }
  if (text.includes('K_rot = ½Iω²') && text.includes('K_tot')) {
    return AP_MATH_FORMULAS['sim-rotke61'];
  }
  if (text.includes('∫ τ dθ') || (text.includes('W =') && text.includes('ΔK_rot'))) {
    return AP_MATH_FORMULAS['sim-torquework62'];
  }
  if (text.includes('∫ τ dt') || (text.includes('ΔL =') && text.includes('r × p'))) {
    return AP_MATH_FORMULAS['sim-angmom63'];
  }
  if (text.includes('I₀ω₀ = I_fω_f') || text.includes('∑L_i = ∑L_f')) {
    return AP_MATH_FORMULAS['sim-angcons64'];
  }
  if (text.includes('K_tot = K_trans + K_rot') || text.includes('v_cm = rω')) {
    return AP_MATH_FORMULAS['sim-rolling65'];
  }
  if (text.includes('v_esc = √(2GM/r)') || (text.includes('U_g = −GMm/r') && text.includes('E_tot'))) {
    return AP_MATH_FORMULAS['sim-orbits66'];
  }
  if (text.includes('F_x = −k Δx') || (text.includes('ΣF = 0') && text.includes('x_eq'))) {
    return AP_MATH_FORMULAS['sim-shm71'];
  }
  if (
    text.includes('T = 2π/ω = 1/f') ||
    (text.includes('T_s = 2π√(m/k)') && text.includes('T_p = 2π√(l/g)'))
  ) {
    return AP_MATH_FORMULAS['sim-shm72'];
  }
  if (
    text.includes('x = A cos(ωt + φ)') ||
    (text.includes('v_max = Aω') && text.includes('a_max = Aω²'))
  ) {
    return AP_MATH_FORMULAS['sim-shm73'];
  }
  if (
    text.includes('E_total = U + K') ||
    text.includes('E_total = ½kA²')
  ) {
    return AP_MATH_FORMULAS['sim-shm74'];
  }
  if (
    text.includes('T_phys = 2π√(I/(mgd))') ||
    text.includes('Iα = −kΔθ')
  ) {
    return AP_MATH_FORMULAS['sim-shm75'];
  }
  if (text.includes('L = I ω') && text.includes('K_rot')) {
    return AP_MATH_FORMULAS['unit-6'];
  }
  if (text.includes('q₁q₂ / r') || (text.includes('U_E') && text.includes('4πε₀'))) {
    return AP_MATH_FORMULAS['sim-potential91'];
  }
  if (text.includes('dq / r') && text.includes('dV/dx')) {
    return AP_MATH_FORMULAS['sim-potential92'];
  }

  // If text has multiple sub-equations separated by ' · ' or ','
  if (text.includes(' · ')) {
    const parts = text.split(' · ');
    return (
      <span className="inline-flex items-center flex-wrap gap-x-2">
        {parts.map((p, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 && <span className="text-slate-500 font-sans">, </span>}
            {parseSimpleMathStringToJSX(p)}
          </React.Fragment>
        ))}
      </span>
    );
  }

  // Unit 8: ∮ E · dA = Q_enc / ε₀
  if (text.includes('∮ E · dA')) {
    return AP_MATH_FORMULAS['unit-8'];
  }
  // Unit 1: v(t) = dr/dt · a(t) = dv/dt
  if (text.includes('dr/dt')) {
    return AP_MATH_FORMULAS['unit-1'];
  }
  // Topic 2.1: Discrete & Continuous Center of Mass
  if (text.includes('x_cm') && text.includes('m_i')) {
    return AP_MATH_FORMULAS['sim-systems21'];
  }
  if (text.includes('r_cm') && text.includes('dm')) {
    return AP_MATH_FORMULAS['sim-systems21-int'];
  }
  // Topic 2.2: Forces and Free-Body Diagrams
  if (text.includes('F_ext')) {
    return AP_MATH_FORMULAS['sim-forces22'];
  }
  // Unit 2: ∑ F = dp/dt = m a
  if (text.includes('dp/dt')) {
    return AP_MATH_FORMULAS['unit-2'];
  }
  // Unit 3: W = ∫ F · dr = ΔK · F(x) = -dU/dx
  if (text.includes('dU/dx') || text.includes('∫ F · dr')) {
    return AP_MATH_FORMULAS['unit-3'];
  }
  // Unit 4: J = ∫ F(t) dt = Δp
  if (text.includes('J = ∫ F(t) dt')) {
    return AP_MATH_FORMULAS['unit-4'];
  }
  // Unit 5: ∑ τ = I α · τ = r × F
  if (text.includes('∑ τ = I α') || text.includes('r × F')) {
    return AP_MATH_FORMULAS['unit-5'];
  }
  // Unit 6: L = I ω = r × p · K_rot = ½ I ω²
  if (text.includes('K_rot') || text.includes('L = I ω')) {
    return AP_MATH_FORMULAS['unit-6'];
  }
  // Unit 7: d²x/dt² + ω₀² x = 0
  if (text.includes('d²x/dt²')) {
    return AP_MATH_FORMULAS['unit-7'];
  }
  // Topic 9.3: ΔU_E = qΔV · ΔK + ΔU_E = 0
  if (text.includes('ΔU_E = q') || text.includes('ΔK + ΔU_E')) {
    return AP_MATH_FORMULAS['sim-energy93'];
  }
  // Unit 9: ΔV = -∫ E · dr · E = -∇V
  if (text.includes('∇V')) {
    return AP_MATH_FORMULAS['unit-9'];
  }
  // Topic 10.1: E_in = 0 · E_⊥ = σ/ε₀ · V = const
  if (text.includes('E_in = 0') || (text.includes('σ / ε₀') && text.includes('V = const'))) {
    return AP_MATH_FORMULAS['sim-conductors101'];
  }
  // Topic 10.2: V₁ = V₂ · Q₁/R₁ = Q₂/R₂ · V_ground = 0
  if (text.includes('V₁ = V₂') || text.includes('V_ground = 0')) {
    return AP_MATH_FORMULAS['sim-redistribution102'];
  }
  // Topic 10.3: C = κε₀A/d · E = Q/(ε₀A) · U_C = ½QΔV
  if (text.includes('κε₀A/d') || text.includes('Q/(ε₀A)')) {
    return AP_MATH_FORMULAS['sim-capacitors103'];
  }
  // Topic 10.4: κ = ε/ε₀ · κ = E₀/E · C = κC₀
  if (text.includes('ε/ε₀') || text.includes('E₀/E') || text.includes('C = κC₀')) {
    return AP_MATH_FORMULAS['sim-dielectrics104'];
  }
  // Topic 11.1: I = dq/dt = nqv_dA · E = ρJ
  if (text.includes('dq/dt') || text.includes('nqv_d') || text.includes('E = ρJ')) {
    return AP_MATH_FORMULAS['sim-current111'];
  }
  // Topic 11.2: I_open = 0 · ΔV_short = 0 · Conventional I (+ → −)
  if (text.includes('I_open') || text.includes('ΔV_short') || text.includes('Conventional I')) {
    return AP_MATH_FORMULAS['sim-circuits112'];
  }
  // Topic 11.3: R = ρℓ/A · R = ∫ρ(ℓ)dℓ/A · I = ΔV/R
  if (text.includes('ρℓ/A') || text.includes('ρ(ℓ)dℓ') || text.includes('I = ΔV/R')) {
    return AP_MATH_FORMULAS['sim-resistance113'];
  }
  // Topic 11.4: P = I ΔV · P = I²R = ΔV²/R
  if (text.includes('P = I ΔV') || text.includes('P = I²R') || text.includes('ΔV²/R')) {
    return AP_MATH_FORMULAS['sim-power114'];
  }
  // Topic 11.5: R_eq,s = ∑R_i · 1/R_eq,p = ∑1/R_i · ΔV_term = ℰ − Ir
  if (text.includes('R_eq,s') || text.includes('R_eq,p') || text.includes('ΔV_term')) {
    return AP_MATH_FORMULAS['sim-compound115'];
  }
  // Topic 11.6: ∑ΔV = 0 · ΔU_E = qΔV
  if ((text.includes('ΣΔV = 0') || text.includes('∑ΔV = 0')) && text.includes('qΔV')) {
    return AP_MATH_FORMULAS['sim-loop116'];
  }
  // Topic 11.7: ∑I_in = ∑I_out · dQ_node/dt = 0
  if (text.includes('I_in') && text.includes('I_out') && !text.includes('ΔV')) {
    return AP_MATH_FORMULAS['sim-junction117'];
  }
  // Topic 11.8: ℰ = (dq/dt)R + q/C · τ = R_eq C_eq
  if (text.includes('R_eq C_eq') || (text.includes('dq/dt') && text.includes('q/C'))) {
    return AP_MATH_FORMULAS['sim-rc118'];
  }
  // Unit 10: Q = C ΔV · U_C = ½ C (ΔV)²
  if (text.includes('U_C') || text.includes('Q = C ΔV')) {
    return AP_MATH_FORMULAS['unit-10'];
  }
  // Unit 11: ∑ I_in = ∑ I_out · ∑ ΔV = 0
  if (text.includes('I_in') || text.includes('∑ ΔV = 0')) {
    return AP_MATH_FORMULAS['unit-11'];
  }
  // Topic 12.1: ∮ B · dA = 0 · μ₀ = 4π × 10⁻⁷ T·m/A
  if (text.includes('B · dA = 0') || text.includes('B·dA = 0')) {
    return AP_MATH_FORMULAS['sim-mag121'];
  }
  // Topic 12.2: F_B = q(v × B) · v_sel = E/B · ΔV_H = IB/(nqt)
  if (text.includes('F_B = q(v × B)') || text.includes('ΔV_H')) {
    return AP_MATH_FORMULAS['sim-mag122'];
  }
  // Topic 13.3: F_B = ∫ I(dℓ × B) · F_drag = B²w²v/R · v_T = mgR/(B²w²)
  if (text.includes('F_drag') || text.includes('B²w²v/R') || text.includes('v_T = mgR')) {
    return AP_MATH_FORMULAS['sim-force133'];
  }
  // Topic 12.3: dB = (μ₀/4π) I(dℓ × r̂)/r² · B_loop = μ₀I/(2R) · F_B = ∫ I(dℓ × B)
  if (text.includes('dℓ × r̂') || text.includes('B_loop') || text.includes('I(dℓ × B)')) {
    return AP_MATH_FORMULAS['sim-mag123'];
  }
  // Topic 12.4: ∮ B · dℓ = μ₀ I_enc · B_wire = μ₀I/(2πr) · B_sol = μ₀ n I
  if (text.includes('B_sol') || text.includes('B_wire')) {
    return AP_MATH_FORMULAS['sim-mag124'];
  }
  // Unit 12: ∮ B · dl = μ₀ I_enc · F_B = q v × B
  if (text.includes('μ₀ I_enc') || text.includes('F_B = q v × B')) {
    return AP_MATH_FORMULAS['unit-12'];
  }
  // Topic 13.1: Φ_B = B · A = BA cos θ · Φ_B = ∫ B · dA
  if (text.includes('Φ_B = B · A') || text.includes('∫ B · dA')) {
    return AP_MATH_FORMULAS['sim-flux131'];
  }
  // Topic 13.2: ℰ = -dΦ_B/dt = ∮ E · dℓ · |ℰ_sol| = N |dΦ_B/dt| · c = 1/√(ε₀μ₀)
  if (text.includes('ℰ_sol') || text.includes('1/√(ε₀μ₀)')) {
    return AP_MATH_FORMULAS['sim-induct132'];
  }
  // Topic 13.4: L_sol = μ_core N²A/ℓ · U_L = ½LI² · ℰ_i = −L dI/dt
  if (text.includes('L_sol') || text.includes('−L dI/dt') || text.includes('-L dI/dt')) {
    return AP_MATH_FORMULAS['sim-induct134'];
  }
  // Topic 13.5: ℰ = IR + L dI/dt · τ = L/R_eq · I(τ) = 63% / 37%
  if (text.includes('IR + L') || text.includes('L/R_eq') || text.includes('63% / 37%')) {
    return AP_MATH_FORMULAS['sim-lr135'];
  }
  // Topic 13.6: d²q/dt² = −(1/LC) q · ω = 1/√(LC) · Q₀²/(2C) = ½LI_max²
  if (text.includes('d²q/dt²') || text.includes('1/√(LC)') || text.includes('Q₀²/(2C)')) {
    return AP_MATH_FORMULAS['sim-lc136'];
  }
  // Unit 13: ℰ = -dΦ_B / dt = ∮ E · dl
  if (text.includes('dΦ_B / dt') || text.includes('ℰ')) {
    return AP_MATH_FORMULAS['unit-13'];
  }
  // Projectile drag: m dv/dt = m g - b v - c |v| v
  if (text.includes('m g - b v')) {
    return AP_MATH_FORMULAS['sim-projectile'];
  }
  // Field Lorentz: F = q(E + v × B)
  if (text.includes('q(E + v × B)')) {
    return AP_MATH_FORMULAS['sim-field'];
  }

  // Fallback formatting for arbitrary strings
  return (
    <span className="font-serif italic tracking-wide">
      {text.replace(/·/g, ' · ').replace(/\*/g, ' · ').replace(/_/g, ' ')}
    </span>
  );
}

export default MathFormula;
