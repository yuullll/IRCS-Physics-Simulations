'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import type { PhysicsModelSlot, PhysicsUnitModule } from '@/components/catalog/ModelCatalogPortal';
import { getCoursePath, getSimulationPathBySubtopicId } from '@/lib/routes';
import {
  getSubtopicDisplayMeta,
  getUnitHeroSummary,
  getUnitThemePalette,
  type UnitThemeVariant,
} from '@/lib/ui/unit-selection-data';
import {
  UnitHeroLawFormula,
  UnitSubtopicEquation,
} from '@/components/catalog/unit-selection/UnitSelectionEquations';
import { UnitPhysicsDiagram } from '@/components/catalog/unit-selection/UnitPhysicsDiagrams';
import { Unit1SpotlightCard } from '@/components/catalog/unit1/Unit1SpotlightCard';

interface UnitModelSelectionViewProps {
  unit: PhysicsUnitModule;
  onBack?: () => void;
  onSelectModel: (sim: PhysicsModelSlot) => void;
}

const TECH = 'font-tech';

/** Shared editorial card body: code, title, equation + diagram plate, one-line note. */
const SubtopicCardBody: React.FC<{
  code: string;
  title: string;
  description: string;
  subtopicId: string;
  course: UnitThemeVariant;
  equation: string;
  diagramLabel: string;
  eqBoxClass: string;
  accentTextClass: string;
  showArrow: boolean;
}> = ({
  code,
  title,
  description,
  subtopicId,
  course,
  equation,
  diagramLabel,
  eqBoxClass,
  accentTextClass,
  showArrow,
}) => (
  <>
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <span className={`${TECH} block text-[11px] tracking-[0.14em] ${accentTextClass}`}>
            {code}
          </span>
          <h2 className="font-display text-[1.32rem] leading-[1.2] font-medium tracking-[-0.01em] text-[#efece6]">
            {title}
          </h2>
        </div>
        {showArrow && (
          <ArrowUpRight
            className={`mt-1 w-4 h-4 shrink-0 opacity-0 -translate-x-1 translate-y-1 transition-all duration-300 ease-out group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0 group-focus-visible:opacity-100 motion-reduce:transition-none ${accentTextClass}`}
            aria-hidden="true"
          />
        )}
      </div>

      <div
        className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-3 transition-colors duration-300 ${eqBoxClass}`}
      >
        {/* Safe centering: auto margins collapse when content overflows, so nothing clips on the left */}
        <div className="min-w-0 flex-1 flex items-center overflow-x-auto min-h-[72px] [scrollbar-width:none]">
          <div className="m-auto">
            <UnitSubtopicEquation subtopicId={subtopicId} course={course} fallbackEquation={equation} />
          </div>
        </div>
        <UnitPhysicsDiagram subtopicId={subtopicId} course={course} label={diagramLabel} />
      </div>
    </div>

    <p className="pt-4 text-[13px] leading-[1.5] text-[#a9aeb0] line-clamp-2">
      {description}
    </p>
  </>
);

export const UnitModelSelectionView: React.FC<UnitModelSelectionViewProps> = ({
  unit,
  onSelectModel,
}) => {
  const course: UnitThemeVariant = unit.course === 'mechanics' ? 'mechanics' : 'em';
  const palette = getUnitThemePalette(course);

  const regularSubtopics = unit.subtopics.filter(s => !s.isSummaryBlock);
  const summaryBlocks = unit.subtopics.filter(s => s.isSummaryBlock);
  const heroSummary = getUnitHeroSummary(unit.id, unit.intro);
  const liveCount = unit.subtopics.filter(s => s.simulation?.status === 'live').length;

  return (
    <div
      data-testid={`unit-model-selection-${unit.unitNumber}`}
      data-unit-course={course}
      style={palette.cssVars as React.CSSProperties}
      className="relative min-h-full font-ui text-[#e8e6e1]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{ background: palette.canvasGlow }}
      />

      <div className="relative z-10 max-w-[1260px] mx-auto">
        {/* ================================================================= */}
        {/* EDITORIAL UNIT HEADER                                              */}
        {/* ================================================================= */}
        <header
          aria-label={`${unit.title} overview`}
          data-testid={`unit-hero-card-${unit.unitNumber}`}
          className="pt-6 sm:pt-10 pb-10 sm:pb-12"
        >
          <Link
            href={getCoursePath(unit.course)}
            className={`group/back inline-flex items-center gap-1.5 text-[12.5px] text-[#9aa09f] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 rounded-md ${palette.cardFocusRingClass}`}
          >
            <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover/back:-translate-x-0.5" />
            <span>{palette.shortName}</span>
          </Link>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8 space-y-4">
              <div className={`${TECH} text-[11px] tracking-[0.18em] uppercase ${palette.accentTextClass}`}>
                {unit.code}
              </div>
              <h1 className="font-display text-[2.4rem] sm:text-[3.4rem] leading-[1.04] font-normal tracking-[-0.02em] text-[#f2efe9]">
                {unit.title.replace(/^Unit\s+\d+:\s*/, '')}
              </h1>
              <p className="text-[15px] sm:text-base leading-relaxed text-[#a9aeb0] max-w-[60ch]">
                {heroSummary}
              </p>
            </div>

            <div className="lg:col-span-4 lg:justify-self-end flex flex-col items-start lg:items-end gap-3">
              <div className="[--eq-ink:#f2efe9]">
                <UnitHeroLawFormula unitId={unit.id} fallbackEquation={unit.equation} />
              </div>
              <span className={`${TECH} text-[11px] tracking-[0.12em] uppercase text-[#7d8484]`}>
                {liveCount} simulations
              </span>
            </div>
          </div>

          <div className="mt-10 h-px bg-gradient-to-r from-white/[0.09] via-white/[0.05] to-transparent" />
        </header>

        {/* ================================================================= */}
        {/* SUBTOPIC GRID                                                      */}
        {/* ================================================================= */}
        <section aria-label={`${unit.code} subtopics and simulations`}>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {regularSubtopics.map(sub => {
              const sim = sub.simulation;

              if (sim) {
                const display = getSubtopicDisplayMeta(sub.id, sub.code, sim.title, sim.description);
                const simHref =
                  sim.status === 'live' && sim.simulationMode
                    ? getSimulationPathBySubtopicId(sub.id)
                    : null;

                const body = (
                  <SubtopicCardBody
                    code={sub.code}
                    title={display.title}
                    description={display.description}
                    subtopicId={sub.id}
                    course={course}
                    equation={sim.equation}
                    diagramLabel={display.diagramLabel}
                    eqBoxClass={palette.eqBoxClass}
                    accentTextClass={palette.accentTextClass}
                    showArrow
                  />
                );

                return simHref ? (
                  <Unit1SpotlightCard
                    key={sub.id}
                    as="link"
                    href={simHref}
                    theme={course}
                    enableTilt
                    maxTiltDeg={0.8}
                    spotlightRadius={360}
                    data-testid={`unit-card-${sub.code}`}
                    aria-label={`Subtopic ${sub.code}: ${display.title} — open simulation`}
                    className="p-5"
                  >
                    {body}
                  </Unit1SpotlightCard>
                ) : (
                  <Unit1SpotlightCard
                    key={sub.id}
                    as="button"
                    theme={course}
                    enableTilt
                    maxTiltDeg={0.8}
                    spotlightRadius={360}
                    data-testid={`unit-card-${sub.code}`}
                    aria-label={`Subtopic ${sub.code}: ${display.title} — open simulation`}
                    onClick={() => onSelectModel(sim)}
                    className="p-5"
                  >
                    {body}
                  </Unit1SpotlightCard>
                );
              }

              return (
                <div
                  key={sub.id}
                  data-testid={`unit-card-dev-${sub.code}`}
                  className="rounded-2xl p-5 sm:p-6 min-h-[180px] flex flex-col justify-between border border-dashed border-white/[0.08] bg-white/[0.01]"
                >
                  <div className="space-y-1.5">
                    <span className={`${TECH} block text-[11px] tracking-[0.14em] text-[#6f7676]`}>
                      {sub.code}
                    </span>
                    <h2 className="font-display text-[1.2rem] leading-snug text-[#8d9393]">
                      {sub.title}
                    </h2>
                  </div>
                  {sub.title !== 'Under Development' && (
                    <span className={`${TECH} text-[10.5px] tracking-[0.14em] uppercase text-[#5f6666]`}>
                      Under Development
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* ================================================================= */}
        {/* UNIT SUMMARY WORKBENCH (E.G., UNIT 11)                             */}
        {/* ================================================================= */}
        {summaryBlocks.length > 0 && (
          <section aria-label={`${unit.code} synthesis workbench`} className="pt-14 space-y-5">
            <div className="flex items-baseline gap-4">
              <h2 className="font-display text-2xl text-[#f2efe9]">Unit summary</h2>
              <div className="flex-1 h-px bg-white/[0.06]" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {summaryBlocks.map(summaryItem => {
                const sim = summaryItem.simulation;
                if (!sim) return null;
                const display = getSubtopicDisplayMeta(
                  summaryItem.id,
                  summaryItem.code,
                  sim.title,
                  sim.description
                );

                return (
                  <Unit1SpotlightCard
                    key={summaryItem.id}
                    as="link"
                    href={getSimulationPathBySubtopicId(summaryItem.id)}
                    theme={course}
                    enableTilt
                    maxTiltDeg={0.7}
                    spotlightRadius={420}
                    data-testid={`unit-summary-card-${unit.unitNumber}`}
                    aria-label={`${summaryItem.title}: ${display.title} — open circuit workbench`}
                    className="p-5"
                  >
                    <SubtopicCardBody
                      code={summaryItem.title}
                      title={display.title}
                      description={display.description}
                      subtopicId={summaryItem.id}
                      course={course}
                      equation={sim.equation}
                      diagramLabel={display.diagramLabel}
                      eqBoxClass={palette.eqBoxClass}
                      accentTextClass={palette.accentTextClass}
                      showArrow
                    />
                  </Unit1SpotlightCard>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
