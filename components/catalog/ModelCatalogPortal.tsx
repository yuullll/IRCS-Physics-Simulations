'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowUpRight,
  BookOpen,
  ClipboardList,
  ExternalLink,
  FolderOpen,
  GraduationCap,
  LogIn,
  Shield,
  Users,
} from 'lucide-react';
import { UserProfile } from '@/lib/types/lab';
import { UnitHeroLawFormula } from '@/components/catalog/unit-selection/UnitSelectionEquations';
import { getCoursePath, getUnitPath } from '@/lib/routes';
import { getUnitThemePalette } from '@/lib/ui/unit-selection-data';
import { UnitCursorPreview } from '@/components/catalog/UnitCursorPreview';
import { UnitShowcaseSection } from '@/components/catalog/showcase/UnitShowcaseSection';

import {
  MECHANICS_UNITS,
  EM_UNITS,
  type PhysicsCourseId,
  type PhysicsUnitModule,
} from '@/lib/catalog/physics-catalog';

export {
  LIVE_SIMULATION_SLOTS,
  MECHANICS_UNITS,
  EM_UNITS,
  ALL_PHYSICS_UNITS,
  PHYSICS_MODEL_SLOTS,
} from '@/lib/catalog/physics-catalog';

export type {
  PhysicsCourseId,
  PhysicsSimulationMode,
  PhysicsModelSlot,
  PhysicsSubtopic,
  PhysicsUnitModule,
} from '@/lib/catalog/physics-catalog';

interface ModelCatalogPortalProps {
  activeCourse: PhysicsCourseId;
  onChangeCourse?: (course: PhysicsCourseId) => void;
  onSelectUnit?: (unit: PhysicsUnitModule) => void;
  onOpenClassroom: () => void;
  onOpenAdminPanel?: () => void;
  onOpenAuthModal?: () => void;
  onOpenStudentAccount?: () => void;
  onOpenSavedScenes: () => void;
  onOpenGuidedLab: () => void;
  onOpenTheory: () => void;
  onHeaderVisibilityChange?: (visible: boolean) => void;
  currentUser: UserProfile;
  studentCount: number;
  submissionCount: number;
}

const COURSE_COPY: Record<PhysicsCourseId, { summary: string; ced: string }> = {
  mechanics: {
    summary: 'Seven units of calculus-based motion, energy, momentum, rotation, and oscillation.',
    ced: 'https://apcentral.collegeboard.org/media/pdf/ap-physics-c-mechanics-course-and-exam-description.pdf',
  },
  em: {
    summary: 'Six units of calculus-based fields, potential, circuits, magnetism, and induction.',
    ced: 'https://apcentral.collegeboard.org/media/pdf/ap-physics-c-electricity-and-magnetism-course-and-exam-description.pdf',
  },
};

function hexToRgb(hex: string): string {
  const h = hex.replace('#', '');
  return `${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)}`;
}

export const ModelCatalogPortal: React.FC<ModelCatalogPortalProps> = ({
  activeCourse,
  onOpenClassroom,
  onOpenAdminPanel,
  onOpenAuthModal,
  onOpenStudentAccount,
  onOpenSavedScenes,
  onOpenGuidedLab,
  onOpenTheory,
  onHeaderVisibilityChange,
  currentUser,
  studentCount,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lastScrollTopRef = useRef<number>(0);

  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [cursorSpeed, setCursorSpeed] = useState(0);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [cardCoords, setCardCoords] = useState<
    Record<string, { x: number; y: number; rx: number; ry: number; normX: number; normY: number }>
  >({});

  const isMechanics = activeCourse === 'mechanics';
  const activeUnits = isMechanics ? MECHANICS_UNITS : EM_UNITS;
  const palette = getUnitThemePalette(isMechanics ? 'mechanics' : 'em');
  const T = palette.diagram;
  const copy = COURSE_COPY[activeCourse];
  const simulationCount = activeUnits.reduce(
    (sum, u) => sum + u.subtopics.filter(s => s.simulation?.status === 'live').length,
    0
  );

  // Reset scroll to top cleanly when switching between Mechanics and E&M
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
    lastScrollTopRef.current = 0;
    onHeaderVisibilityChange?.(true);
  }, [activeCourse, onHeaderVisibilityChange]);

  // Hide the floating top pods while scrolling down; reveal on scroll up.
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const currentTop = e.currentTarget.scrollTop;
    const delta = currentTop - lastScrollTopRef.current;
    if (currentTop < 50) onHeaderVisibilityChange?.(true);
    else if (delta > 5 && currentTop > 70) onHeaderVisibilityChange?.(false);
    else if (delta < -5) onHeaderVisibilityChange?.(true);
    lastScrollTopRef.current = currentTop;
  };

  // Quiet cursor-responsive background field (Mechanics: central-force orbits · E&M: dipole lattice)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ink = hexToRgb(T.primary);
    const warm = hexToRgb(T.warm);
    const neutral = hexToRgb(T.secondary);

    let animId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const mouse = { x: width * 0.62, y: height * 0.3 };
    const smooth = { x: mouse.x, y: mouse.y };

    const particles = Array.from({ length: 26 }, (_, i) => {
      const x = Math.random() * width;
      const y = Math.random() * height;
      return {
        x,
        y,
        vx: (Math.random() - 0.5) * (isMechanics ? 1.1 : 0.4),
        vy: (Math.random() - 0.5) * (isMechanics ? 1.1 : 0.4),
        q: i % 2 === 0 ? 1 : -1,
        mass: 1 + (i % 3) * 0.6,
        radius: 1.2 + Math.random() * 1.3,
        trail: [{ x, y }],
      };
    });

    const handleMouseMove = (e: MouseEvent) => {
      const dvx = e.clientX - mouse.x;
      const dvy = e.clientY - mouse.y;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      setCursorPos({ x: e.clientX, y: e.clientY });
      setCursorSpeed(Math.min(99.9, Math.hypot(dvx, dvy) * 0.8));
    };
    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('resize', handleResize);

    const render = (time: number) => {
      animId = requestAnimationFrame(render);
      const t = time * 0.001;
      smooth.x += (mouse.x - smooth.x) * 0.08;
      smooth.y += (mouse.y - smooth.y) * 0.08;
      ctx.clearRect(0, 0, width, height);

      const glow = ctx.createRadialGradient(smooth.x, smooth.y, 10, smooth.x, smooth.y, 440);
      glow.addColorStop(0, `rgba(${ink}, 0.07)`);
      glow.addColorStop(1, `rgba(${ink}, 0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      if (isMechanics) {
        [72, 144, 232].forEach((radius, idx) => {
          ctx.beginPath();
          ctx.arc(smooth.x, smooth.y, radius + Math.sin(t * 1.2 + idx) * 2.5, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${idx === 2 ? warm : ink}, ${[0.08, 0.05, 0.035][idx]})`;
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 8]);
          ctx.stroke();
          ctx.setLineDash([]);
        });
      }

      const spacing = 72;
      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const gx = c * spacing;
          const gy = r * spacing;
          const dx = smooth.x - gx;
          const dy = smooth.y - gy;
          const influence = Math.max(0, 1 - Math.hypot(dx, dy) / 460);
          const wave = isMechanics
            ? Math.cos(gx * 0.003 + t * 0.6) * Math.sin(gy * 0.003 + t * 0.45) * Math.PI
            : Math.sin(gx * 0.003 + t * 0.5) * Math.cos(gy * 0.003 + t * 0.35) * Math.PI;
          const radial = Math.atan2(dy, dx) + (isMechanics ? Math.PI * 0.36 : 0);
          const angle = wave * (1 - influence) + radial * influence;
          const len = 6 + influence * 9;
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.lineTo(gx + Math.cos(angle) * len, gy + Math.sin(angle) * len);
          ctx.strokeStyle =
            influence > 0.3
              ? `rgba(${ink}, ${(0.05 + influence * 0.22).toFixed(3)})`
              : `rgba(${neutral}, ${(0.035 + influence * 0.1).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      for (const p of particles) {
        const dx = smooth.x - p.x;
        const dy = smooth.y - p.y;
        if (isMechanics) {
          const dSq = dx * dx + dy * dy + 1600;
          const d = Math.sqrt(dSq);
          if (d < 420) {
            const g = (32 * p.mass) / dSq;
            const swirl = 0.03 / Math.max(1, d * 0.015);
            p.vx += (dx / d) * g + (-dy / d) * swirl * p.q;
            p.vy += (dy / d) * g + (dx / d) * swirl * p.q;
          }
          p.vx *= 0.985;
          p.vy *= 0.985;
        } else {
          const d = Math.sqrt(dx * dx + dy * dy + 1200);
          if (d < 320) {
            const f = (p.q * 16) / (d * d);
            p.vx += (dx / d) * f + (-dy / d) * 0.012;
            p.vy += (dy / d) * f + (dx / d) * 0.012;
          }
          p.vx *= 0.97;
          p.vy *= 0.97;
        }
        p.x += p.vx;
        p.y += p.vy;
        let wrapped = false;
        if (p.x < 0) { p.x = width; wrapped = true; }
        if (p.x > width) { p.x = 0; wrapped = true; }
        if (p.y < 0) { p.y = height; wrapped = true; }
        if (p.y > height) { p.y = 0; wrapped = true; }
        if (isMechanics) {
          if (wrapped) p.trail = [{ x: p.x, y: p.y }];
          else {
            p.trail.push({ x: p.x, y: p.y });
            if (p.trail.length > 8) p.trail.shift();
          }
          if (p.trail.length > 1) {
            ctx.beginPath();
            ctx.moveTo(p.trail[0].x, p.trail[0].y);
            for (let k = 1; k < p.trail.length; k++) ctx.lineTo(p.trail[k].x, p.trail[k].y);
            ctx.strokeStyle = `rgba(${p.q > 0 ? ink : warm}, 0.12)`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.q > 0 ? ink : warm}, 0.32)`;
        ctx.fill();
      }

      if (reduced) cancelAnimationFrame(animId);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
    };
  }, [isMechanics, T.primary, T.warm, T.secondary]);

  const handleCardMouseMove = (id: string, e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rx = ((y - rect.height / 2) / (rect.height / 2)) * -2.2;
    const ry = ((x - rect.width / 2) / (rect.width / 2)) * 2.2;
    const normX = rect.width > 0 ? x / rect.width : 0.5;
    const normY = rect.height > 0 ? y / rect.height : 0.5;
    setCardCoords(prev => ({ ...prev, [id]: { x, y, rx, ry, normX, normY } }));
  };

  // Page-wide cursor fallback so previews respond subtly anywhere (0.5 on SSR to avoid hydration mismatch)
  const globalNormX =
    cursorPos && typeof window !== 'undefined' && window.innerWidth > 0
      ? Math.max(0.1, Math.min(0.9, cursorPos.x / window.innerWidth))
      : 0.5;
  const globalNormY =
    cursorPos && typeof window !== 'undefined' && window.innerHeight > 0
      ? Math.max(0.1, Math.min(0.9, cursorPos.y / window.innerHeight))
      : 0.5;

  const spotRgb = hexToRgb(T.primary);

  const quietAction =
    'inline-flex items-center gap-2 px-3.5 py-2 rounded-full border border-white/[0.08] text-[13px] text-[#c9c7c0] hover:text-white hover:border-white/20 hover:bg-white/[0.03] transition-colors focus-visible:outline-none focus-visible:ring-2 ' +
    palette.cardFocusRingClass;
  const iconClass = `w-3.5 h-3.5 ${palette.accentTextClass}`;

  const roleAction =
    currentUser.role === 'admin' || currentUser.role === 'super_admin' ? (
      <button type="button" onClick={onOpenAdminPanel} className={quietAction}>
        <Shield className={iconClass} />
        <span>Admin panel</span>
      </button>
    ) : currentUser.role === 'instructor' ? (
      <button type="button" onClick={onOpenClassroom} className={quietAction}>
        <Users className={iconClass} />
        <span>Class panel{studentCount > 0 ? ` · ${studentCount}` : ''}</span>
      </button>
    ) : currentUser.role === 'student' ? (
      <button type="button" onClick={onOpenStudentAccount} className={quietAction}>
        <GraduationCap className={iconClass} />
        <span>My account</span>
      </button>
    ) : (
      <button type="button" onClick={onOpenAuthModal} className={quietAction}>
        <LogIn className={iconClass} />
        <span>Sign in</span>
      </button>
    );

  const courseTab = (course: PhysicsCourseId, label: string) => {
    const active = course === activeCourse;
    return (
      <Link
        href={getCoursePath(course)}
        aria-current={active ? 'page' : undefined}
        className={`relative font-display tracking-[-0.025em] leading-[1.02] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 rounded-md ${palette.cardFocusRingClass} ${
          active ? 'text-[#f2efe9]' : 'text-[#f2efe9]/[0.22] hover:text-[#f2efe9]/50'
        }`}
      >
        {label}
      </Link>
    );
  };

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handleScroll}
      style={{ backgroundColor: palette.canvasBg, ...(palette.cssVars as React.CSSProperties) }}
      className="catalog-scroll relative w-full h-full overflow-y-auto overflow-x-hidden font-ui text-[#e8e6e1] transition-colors duration-500"
    >
      <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-0" />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{ background: palette.canvasGlow }}
      />

      <div className="relative z-10 max-w-[1180px] mx-auto px-6 sm:px-10 pt-28 sm:pt-32 pb-6">
        {/* ================================================================= */}
        {/* EDITORIAL HERO — COURSE TITLES DOUBLE AS THE COURSE SWITCHER       */}
        {/* ================================================================= */}
        <header>
          <div className={`font-tech text-[11px] tracking-[0.22em] uppercase ${palette.accentTextClass}`}>
            AP Physics C
          </div>
          <h1 className="sr-only">
            AP Physics C: {isMechanics ? 'Mechanics' : 'Electricity & Magnetism'}
          </h1>
          <nav
            aria-label="Course"
            className="mt-5 flex flex-wrap items-baseline gap-x-7 gap-y-1 text-[2.6rem] sm:text-[4.1rem]"
          >
            {courseTab('mechanics', 'Mechanics')}
            {courseTab('em', 'Electricity & Magnetism')}
          </nav>
          <p className="mt-6 text-[16px] sm:text-[17px] leading-relaxed text-[#a9aeb0] max-w-[58ch]">
            {copy.summary}
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-2.5">
            <a
              href={copy.ced}
              target="_blank"
              rel="noopener noreferrer"
              className={`group inline-flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 ${palette.cardFocusRingClass} ${palette.accentSolidClass}`}
            >
              <span>Course &amp; exam description</span>
              <ExternalLink className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </a>
            <button type="button" onClick={onOpenTheory} className={quietAction}>
              <BookOpen className={iconClass} />
              <span>Formula sheet</span>
            </button>
            <button type="button" onClick={onOpenSavedScenes} className={quietAction}>
              <FolderOpen className={iconClass} />
              <span>Saved scenes</span>
            </button>
            <button type="button" onClick={onOpenGuidedLab} className={quietAction}>
              <ClipboardList className={iconClass} />
              <span>Lab reports</span>
            </button>
            {roleAction}
          </div>
        </header>

        {/* ================================================================= */}
        {/* UNIT DIRECTORY                                                     */}
        {/* ================================================================= */}
        <section id="unit-directory" aria-label="Units" className="mt-20 sm:mt-24">
          <div className="flex items-baseline gap-4 mb-7">
            <h2 className="font-display text-[1.6rem] text-[#f2efe9]">Units</h2>
            <div className="flex-1 h-px bg-white/[0.07]" />
            <span className="font-tech text-[11px] tracking-[0.12em] uppercase text-[#7d8484]">
              {activeUnits.length} units · {simulationCount} simulations
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {activeUnits.map(unit => {
              const coords = cardCoords[unit.id] || {
                x: 180,
                y: 120,
                rx: 0,
                ry: 0,
                normX: globalNormX,
                normY: globalNormY,
              };
              const isHovered = hoveredCardId === unit.id;
              const liveSimCount = unit.subtopics.filter(s => s.simulation?.status === 'live').length;

              return (
                <Link
                  key={unit.id}
                  href={getUnitPath(unit)}
                  aria-label={`${unit.title} — ${liveSimCount} simulations`}
                  onMouseEnter={e => {
                    setHoveredCardId(unit.id);
                    handleCardMouseMove(unit.id, e);
                  }}
                  onMouseLeave={() => setHoveredCardId(null)}
                  onMouseMove={e => handleCardMouseMove(unit.id, e)}
                  style={{
                    transform: isHovered
                      ? `perspective(1000px) rotateX(${coords.rx.toFixed(2)}deg) rotateY(${coords.ry.toFixed(2)}deg) translateY(-2px)`
                      : 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)',
                    backgroundImage: isHovered
                      ? `radial-gradient(340px circle at ${coords.x}px ${coords.y}px, rgba(${spotRgb}, 0.06), transparent 72%)`
                      : undefined,
                  }}
                  className={`catalog-motion group relative flex flex-col gap-4 rounded-2xl border p-5 sm:p-6 backdrop-blur-md transition-[transform,border-color,box-shadow] duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${palette.cardBgClass} ${palette.cardBorderHoverClass} ${palette.cardShadowHoverClass} ${palette.cardFocusRingClass}`}
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <span className={`font-tech text-[11px] tracking-[0.16em] uppercase ${palette.accentTextClass}`}>
                      {unit.code}
                    </span>
                    <span className="font-tech text-[11px] tracking-[0.08em] text-[#6f7676]">
                      {liveSimCount} sims
                    </span>
                  </div>

                  <h3 className="font-display text-[1.5rem] leading-[1.15] tracking-[-0.012em] text-[#f2efe9] -mt-1">
                    {unit.title.replace(/^Unit\s+\d+:\s*/, '')}
                  </h3>

                  <UnitCursorPreview
                    unitNumber={unit.unitNumber}
                    normX={isHovered ? coords.normX : globalNormX}
                    normY={isHovered ? coords.normY : globalNormY}
                    isHovered={isHovered}
                    cursorSpeed={isHovered ? cursorSpeed : 0}
                    tokens={T}
                  />

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="min-w-0 opacity-85" style={{ zoom: 0.86 }}>
                      <UnitHeroLawFormula unitId={unit.id} fallbackEquation={unit.equation} />
                    </span>
                    <ArrowUpRight
                      className={`w-4 h-4 shrink-0 opacity-40 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${palette.accentTextClass}`}
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Quiet scroll transition trigger to the interactive walkthrough */}
          <div className="mt-12 flex justify-center">
            <button
              type="button"
              onClick={() => {
                const container = scrollContainerRef.current;
                const target =
                  document.getElementById('unit-showcase-track') ??
                  document.getElementById('unit-showcase');
                if (container && target) {
                  const cRect = container.getBoundingClientRect();
                  const eRect = target.getBoundingClientRect();
                  const reduced =
                    typeof window.matchMedia === 'function' &&
                    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                  container.scrollTo({
                    top: container.scrollTop + (eRect.top - cRect.top),
                    behavior: reduced ? 'auto' : 'smooth',
                  });
                }
              }}
              className={`group inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/[0.07] bg-white/[0.02] hover:bg-white/[0.045] hover:border-white/15 text-[12.5px] text-[#a9aeb0] hover:text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${palette.cardFocusRingClass}`}
            >
              <span>Scroll to explore each unit in motion</span>
              <ArrowDown className={`w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-y-0.5 ${palette.accentTextClass}`} />
            </button>
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* APPLE-STYLE SCROLL-DRIVEN INTERACTIVE UNIT SHOWCASE                */}
      {/* ================================================================= */}
      <UnitShowcaseSection
        key={activeCourse}
        units={activeUnits}
        palette={palette}
        scrollContainerRef={scrollContainerRef}
      />
    </div>
  );
};
