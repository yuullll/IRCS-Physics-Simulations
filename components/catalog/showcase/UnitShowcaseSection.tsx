'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { PhysicsUnitModule } from '@/lib/catalog/physics-catalog';
import { getUnitPath } from '@/lib/routes';
import type { UnitThemePalette } from '@/lib/ui/unit-selection-data';
import {
  UNIT_SHOWCASE_COPY,
  computeScrollProgress,
  computeShowcaseLayerTransform,
  computeTargetScrollTop,
} from '@/lib/ui/showcase-data';
import { UnitHeroLawFormula } from '@/components/catalog/unit-selection/UnitSelectionEquations';
import { MechanicsShowcaseDemo } from './MechanicsShowcaseDemos';
import { EmShowcaseDemo } from './EmShowcaseDemos';

interface UnitShowcaseSectionProps {
  units: PhysicsUnitModule[];
  palette: UnitThemePalette;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
}

const STAGE_HEIGHT_VH = 112;

export const UnitShowcaseSection: React.FC<UnitShowcaseSectionProps> = ({
  units,
  palette,
  scrollContainerRef,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const textLayerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const stageLayerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [inView, setInView] = useState(false);
  const [mobileVisibleMap, setMobileVisibleMap] = useState<Record<number, boolean>>({ 0: true });
  const [isDesktopSticky, setIsDesktopSticky] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const mobileCardRefs = useRef<Array<HTMLElement | null>>([]);

  // Media queries: desktop sticky (>= 1024px) & prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const desktopMq = window.matchMedia('(min-width: 1024px)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setIsDesktopSticky(desktopMq.matches && !motionMq.matches);
      setReducedMotion(motionMq.matches);
    };
    sync();
    desktopMq.addEventListener('change', sync);
    motionMq.addEventListener('change', sync);
    return () => {
      desktopMq.removeEventListener('change', sync);
      motionMq.removeEventListener('change', sync);
    };
  }, []);

  // Gate interactive demo animation loops on viewport intersection (desktop sticky track)
  useEffect(() => {
    const track = trackRef.current;
    const root = scrollContainerRef.current;
    if (!track || !root || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      entries => {
        const entry = entries[0];
        setInView(Boolean(entry?.isIntersecting));
      },
      { root, rootMargin: '140px 0px 140px 0px', threshold: 0.01 }
    );
    io.observe(track);
    return () => io.disconnect();
  }, [scrollContainerRef, units.length]);

  // Per-chapter IntersectionObserver for narrow/mobile & reduced-motion stacked layout
  useEffect(() => {
    if (isDesktopSticky) return;
    const root = scrollContainerRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      entries => {
        setMobileVisibleMap(prev => {
          let changed = false;
          const next = { ...prev };
          for (const entry of entries) {
            const idx = Number((entry.target as HTMLElement).dataset.unitIndex);
            if (!Number.isNaN(idx) && next[idx] !== entry.isIntersecting) {
              next[idx] = entry.isIntersecting;
              changed = true;
            }
          }
          return changed ? next : prev;
        });
      },
      { root, rootMargin: '80px 0px 80px 0px', threshold: 0.12 }
    );
    for (const el of mobileCardRefs.current) {
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [isDesktopSticky, scrollContainerRef, units.length]);

  // Continuous GPU-composited scroll choreography (only transform, opacity, clip-path)
  useEffect(() => {
    if (!isDesktopSticky) return;
    const container = scrollContainerRef.current;
    const track = trackRef.current;
    if (!container || !track) return;

    let targetProgress = 0;
    let currentProgress = 0;
    let lastActiveIndex = 0;
    let rafId = 0;

    const applyDom = (p: number) => {
      const normalized = units.length > 1 ? p / (units.length - 1) : 0;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleY(${Math.max(0.02, normalized).toFixed(4)})`;
      }

      for (let i = 0; i < units.length; i++) {
        const st = computeShowcaseLayerTransform(i, p, reducedMotion);
        const textEl = textLayerRefs.current[i];
        if (textEl) {
          textEl.style.opacity = String(st.textOpacity);
          textEl.style.transform = `translate3d(0, ${st.textTranslateY}px, 0)`;
          textEl.style.pointerEvents = st.interactive ? 'auto' : 'none';
          textEl.style.visibility = st.visible ? 'visible' : 'hidden';
        }
        const stageEl = stageLayerRefs.current[i];
        if (stageEl) {
          stageEl.style.opacity = String(st.stageOpacity);
          stageEl.style.transform = `translate3d(0, ${st.stageTranslateY}px, 0) scale(${st.stageScale})`;
          stageEl.style.clipPath =
            st.clipTopPct > 0 || st.clipBottomPct > 0
              ? `inset(${st.clipTopPct}% 0% ${st.clipBottomPct}% 0% round 26px)`
              : 'inset(0% 0% 0% 0% round 26px)';
          stageEl.style.pointerEvents = st.interactive ? 'auto' : 'none';
          stageEl.style.visibility = st.visible ? 'visible' : 'hidden';
        }
      }
    };

    const readTarget = () => {
      const cRect = container.getBoundingClientRect();
      const tRect = track.getBoundingClientRect();
      const trackOffsetTop = container.scrollTop + (tRect.top - cRect.top);
      const { progress } = computeScrollProgress(
        container.scrollTop,
        trackOffsetTop,
        track.offsetHeight,
        container.clientHeight,
        units.length
      );
      targetProgress = progress;
    };

    const tick = () => {
      const diff = targetProgress - currentProgress;
      if (Math.abs(diff) < 0.0008) {
        currentProgress = targetProgress;
        rafId = 0;
      } else {
        currentProgress += diff * 0.16;
        rafId = requestAnimationFrame(tick);
      }

      applyDom(currentProgress);

      const nextActive = Math.max(0, Math.min(units.length - 1, Math.round(currentProgress)));
      if (nextActive !== lastActiveIndex) {
        lastActiveIndex = nextActive;
        setActiveIndex(nextActive);
      }
    };

    const schedule = () => {
      readTarget();
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    // Initial synchronous sync so frame 0 renders crisply
    readTarget();
    currentProgress = targetProgress;
    applyDom(currentProgress);
    const initialIdx = Math.max(0, Math.min(units.length - 1, Math.round(currentProgress)));
    lastActiveIndex = initialIdx;
    setActiveIndex(initialIdx);

    container.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      container.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [isDesktopSticky, reducedMotion, scrollContainerRef, units.length]);

  const jumpToUnit = useCallback(
    (index: number) => {
      const container = scrollContainerRef.current;
      if (!container) return;

      if (isDesktopSticky && trackRef.current) {
        const cRect = container.getBoundingClientRect();
        const tRect = trackRef.current.getBoundingClientRect();
        const trackOffsetTop = container.scrollTop + (tRect.top - cRect.top);
        const targetTop = computeTargetScrollTop(
          index,
          trackOffsetTop,
          trackRef.current.offsetHeight,
          container.clientHeight,
          units.length
        );
        container.scrollTo({
          top: targetTop,
          behavior: reducedMotion ? 'auto' : 'smooth',
        });
      } else {
        const el = mobileCardRefs.current[index];
        if (el) {
          const cRect = container.getBoundingClientRect();
          const eRect = el.getBoundingClientRect();
          container.scrollTo({
            top: Math.max(0, container.scrollTop + (eRect.top - cRect.top) - 88),
            behavior: reducedMotion ? 'auto' : 'smooth',
          });
        }
      }
    },
    [isDesktopSticky, reducedMotion, scrollContainerRef, units.length]
  );

  const renderDemo = (unit: PhysicsUnitModule, active: boolean, cue: string) =>
    unit.course === 'mechanics' ? (
      <MechanicsShowcaseDemo
        unitNumber={unit.unitNumber}
        tokens={palette.diagram}
        isActive={active}
        reducedMotion={reducedMotion}
        cue={cue}
      />
    ) : (
      <EmShowcaseDemo
        unitNumber={unit.unitNumber}
        tokens={palette.diagram}
        isActive={active}
        reducedMotion={reducedMotion}
        cue={cue}
      />
    );

  return (
    <section
      id="unit-showcase"
      aria-label={`${palette.shortName} interactive unit showcase`}
      className="relative z-10 mt-16 sm:mt-24 pb-24"
    >
      {/* Quiet chapter transition divider */}
      <div className="max-w-[1180px] mx-auto px-6 sm:px-10 pb-8 sm:pb-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-t border-white/[0.07] pt-12 sm:pt-16">
          <div className="space-y-2.5 max-w-[56ch]">
            <div className={`font-tech text-[11px] tracking-[0.2em] uppercase ${palette.accentTextClass}`}>
              Interactive walkthrough
            </div>
            <h2 className="font-display text-[2rem] sm:text-[2.7rem] leading-[1.08] tracking-[-0.024em] text-[#f2efe9]">
              Explore each unit in motion
            </h2>
          </div>
          <p className="text-[14px] leading-relaxed text-[#8d9393] max-w-[38ch]">
            Scroll to move through the curriculum. Every stage is live — drag, toggle, and test the law directly.
          </p>
        </div>
      </div>

      {/* ================================================================= */}
      {/* DESKTOP STICKY 100VH SCROLL-CHOREOGRAPHED EXHIBITION               */}
      {/* ================================================================= */}
      {isDesktopSticky ? (
        <div
          id="unit-showcase-track"
          ref={trackRef}
          style={{ height: `${units.length * STAGE_HEIGHT_VH}vh` }}
          className="relative w-full"
        >
          <div className="sticky top-0 h-[100dvh] w-full flex items-center overflow-x-clip">
            <div className="w-full max-w-[1280px] mx-auto px-10 xl:px-14 grid grid-cols-12 gap-10 xl:gap-12 items-center relative">
              {/* Left Column: Unboxed Editorial Overview (5 cols) */}
              <div className="col-span-5 relative min-h-[420px] flex items-center">
                {units.map((unit, idx) => {
                  const copy = UNIT_SHOWCASE_COPY[unit.unitNumber];
                  const liveCount = unit.subtopics.filter(s => s.simulation?.status === 'live').length;
                  const shortTitle = unit.title.replace(/^Unit\s+\d+:\s*/, '');
                  return (
                    <div
                      key={unit.id}
                      ref={el => {
                        textLayerRefs.current[idx] = el;
                      }}
                      aria-hidden={idx !== activeIndex}
                      data-testid={`showcase-text-unit-${unit.unitNumber}`}
                      style={{
                        willChange: 'transform, opacity',
                        opacity: idx === 0 ? 1 : 0,
                        visibility: idx === 0 ? 'visible' : 'hidden',
                        pointerEvents: idx === 0 ? 'auto' : 'none',
                      }}
                      className="absolute inset-0 flex items-center pr-2"
                    >
                      <div className="w-full space-y-6">
                        <div className="flex items-center gap-3 font-tech text-[11px] tracking-[0.18em]">
                          <span className={`uppercase ${palette.accentTextClass}`}>{unit.code}</span>
                          <span className="text-white/20">/</span>
                          <span className="text-[#7c8383]">
                            {idx + 1} of {units.length}
                          </span>
                        </div>

                        <div className="space-y-2.5">
                          <div className="text-[13.5px] font-medium text-[#8d9393]">{shortTitle}</div>
                          <h3 className="font-display text-[2.45rem] xl:text-[2.95rem] leading-[1.06] tracking-[-0.026em] text-[#f2efe9]">
                            {copy?.headline ?? shortTitle}
                          </h3>
                        </div>

                        <p className="text-[15.5px] leading-[1.65] text-[#a6acab] max-w-[44ch]">
                          {copy?.overview ?? unit.intro}
                        </p>

                        {/* Governing law rendered without box clutter */}
                        <div className="pt-1 opacity-90">
                          <UnitHeroLawFormula unitId={unit.id} fallbackEquation={unit.equation} />
                        </div>

                        <div className="pt-2 flex items-center gap-5">
                          <Link
                            href={getUnitPath(unit)}
                            className={`group inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[13.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 ${palette.cardFocusRingClass} ${palette.accentSolidClass}`}
                          >
                            <span>{copy?.ctaLabel ?? `Open ${shortTitle}`}</span>
                            <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                          </Link>
                          <span className="font-tech text-[11px] tracking-[0.1em] uppercase text-[#6f7676]">
                            {liveCount} simulations
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Right Column: Interactive Precision Instrument Stage (7 cols with right margin for rail) */}
              <div className="col-span-7 relative min-h-[480px] flex items-center pr-12">
                {units.map((unit, idx) => {
                  const copy = UNIT_SHOWCASE_COPY[unit.unitNumber];
                  const isNearActive = Math.abs(idx - activeIndex) <= 1;
                  const isDemoLive = inView && idx === activeIndex;
                  return (
                    <div
                      key={unit.id}
                      ref={el => {
                        stageLayerRefs.current[idx] = el;
                      }}
                      aria-hidden={idx !== activeIndex}
                      data-testid={`showcase-stage-unit-${unit.unitNumber}`}
                      style={{
                        willChange: 'transform, opacity, clip-path',
                        opacity: idx === 0 ? 1 : 0,
                        visibility: idx === 0 ? 'visible' : 'hidden',
                        pointerEvents: idx === 0 ? 'auto' : 'none',
                      }}
                      className="absolute inset-y-0 left-0 right-12 flex items-center"
                    >
                      <div className="w-full">
                        {isNearActive ? (
                          renderDemo(unit, isDemoLive, copy?.interactionCue ?? 'Interact directly')
                        ) : (
                          <div className="w-full h-[380px] rounded-[26px] border border-white/[0.06] bg-white/[0.015]" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Unobtrusive Vertical Unit Progress Rail (Right Edge) */}
              <nav
                aria-label="Jump to showcase unit"
                data-testid="showcase-progress-rail"
                className="absolute right-3 xl:right-4 top-1/2 -translate-y-1/2 flex flex-col items-center gap-3 z-20"
              >
                <div className="relative flex flex-col items-center gap-3.5 py-1">
                  {/* Continuous hairline progress line behind dots */}
                  <div
                    aria-hidden="true"
                    className="absolute top-2 bottom-2 left-1/2 -translate-x-1/2 w-px bg-white/[0.08] overflow-hidden rounded-full"
                  >
                    <div
                      ref={progressBarRef}
                      style={{
                        backgroundColor: palette.diagram.primary,
                        transformOrigin: 'top center',
                        transform: 'scaleY(0.02)',
                        willChange: 'transform',
                      }}
                      className="w-full h-full"
                    />
                  </div>

                  {units.map((unit, idx) => {
                    const isCurrent = idx === activeIndex;
                    const shortTitle = unit.title.replace(/^Unit\s+\d+:\s*/, '');
                    return (
                      <button
                        key={unit.id}
                        type="button"
                        onClick={e => {
                          jumpToUnit(idx);
                          e.currentTarget.blur();
                        }}
                        aria-label={`Jump to ${unit.code}: ${shortTitle}`}
                        aria-current={isCurrent ? 'step' : undefined}
                        className="group relative flex items-center justify-center w-6 h-6 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-full"
                      >
                        <span
                          style={{
                            backgroundColor: isCurrent ? palette.diagram.primary : 'rgba(255,255,255,0.22)',
                            transform: isCurrent ? 'scale(1.35)' : 'scale(1)',
                          }}
                          className="w-2 h-2 rounded-full transition-transform duration-200 group-hover:scale-125"
                        />
                        {/* Quiet hover tooltip (appears only on hover or keyboard focus, never lingers after click) */}
                        <span className="pointer-events-none opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 transition-all duration-200 absolute right-8 whitespace-nowrap px-2.5 py-1 rounded-lg bg-[#121817]/95 border border-white/[0.09] text-[11px] text-[#e6e4de] shadow-lg">
                          <span className={`font-tech mr-1.5 ${palette.accentTextClass}`}>
                            {unit.unitNumber}
                          </span>
                          {shortTitle}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </nav>
            </div>
          </div>
        </div>
      ) : (
        /* ================================================================= */
        /* RESPONSIVE NARROW / REDUCED-MOTION STACKED CHAPTER LAYOUT          */
        /* ================================================================= */
        <div className="max-w-[1180px] mx-auto px-6 sm:px-10 pb-20 space-y-16">
          {/* Compact sticky horizontal unit jump strip */}
          <nav
            aria-label="Jump to showcase unit"
            data-testid="showcase-progress-rail-mobile"
            className="sticky top-2 z-20 -mx-2 px-2 py-2 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] rounded-full bg-black/55 backdrop-blur-xl border border-white/[0.07]"
          >
            {units.map((unit, idx) => {
              const visible = Boolean(mobileVisibleMap[idx]);
              return (
                <button
                  key={unit.id}
                  type="button"
                  onClick={() => jumpToUnit(idx)}
                  className={`shrink-0 px-3 py-1 rounded-full font-tech text-[11px] tracking-[0.08em] transition-colors cursor-pointer ${
                    visible
                      ? palette.accentSolidClass
                      : 'text-[#9aa09f] hover:text-white bg-white/[0.03]'
                  }`}
                >
                  {unit.code}
                </button>
              );
            })}
          </nav>

          {units.map((unit, idx) => {
            const copy = UNIT_SHOWCASE_COPY[unit.unitNumber];
            const liveCount = unit.subtopics.filter(s => s.simulation?.status === 'live').length;
            const shortTitle = unit.title.replace(/^Unit\s+\d+:\s*/, '');
            const active = Boolean(mobileVisibleMap[idx]);
            return (
              <article
                key={unit.id}
                ref={el => {
                  mobileCardRefs.current[idx] = el;
                }}
                data-unit-index={idx}
                data-testid={`showcase-mobile-unit-${unit.unitNumber}`}
                className="space-y-6 pt-4 border-t border-white/[0.06] first:border-t-0 first:pt-0"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5 font-tech text-[11px] tracking-[0.16em]">
                    <span className={`uppercase ${palette.accentTextClass}`}>{unit.code}</span>
                    <span className="text-white/20">/</span>
                    <span className="text-[#7c8383]">{shortTitle}</span>
                  </div>
                  <h3 className="font-display text-[2rem] leading-[1.1] tracking-[-0.022em] text-[#f2efe9]">
                    {copy?.headline ?? shortTitle}
                  </h3>
                  <p className="text-[15px] leading-relaxed text-[#a6acab] max-w-[54ch]">
                    {copy?.overview ?? unit.intro}
                  </p>
                </div>

                {renderDemo(unit, active, copy?.interactionCue ?? 'Interact directly')}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <div className="opacity-85" style={{ zoom: 0.9 }}>
                    <UnitHeroLawFormula unitId={unit.id} fallbackEquation={unit.equation} />
                  </div>
                  <Link
                    href={getUnitPath(unit)}
                    className={`group inline-flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-semibold transition-colors ${palette.accentSolidClass}`}
                  >
                    <span>{copy?.ctaLabel ?? `Open ${shortTitle}`}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <div className="sr-only">{liveCount} simulations</div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
