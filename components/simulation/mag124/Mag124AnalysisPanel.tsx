'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronRight,
  HelpCircle,
  XCircle,
} from 'lucide-react';
import {
  DERIVATIONS_124,
  MU_0,
  SKILL_3B_QUESTIONS_124,
  type Mag124Params,
  type Mag124State,
} from '@/lib/physics/mag-12-4';

export interface Mag124AnalysisPanelProps {
  params: Mag124Params;
  result: Mag124State;
}

type SkillTab = '1A' | '2A' | '2B' | '3B';

export function Mag124AnalysisPanel({ params, result }: Mag124AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<SkillTab>('1A');

  // Skill 2.A state
  const [selectedDerivId, setSelectedDerivId] = useState<string>(DERIVATIONS_124[0].id);
  const [revealedSteps, setRevealedSteps] = useState<number>(2);

  // Skill 2.B interactive calculation drill state
  const [calcChoice, setCalcChoice] = useState<number | null>(null);

  // Skill 3.B quiz state
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const activeDerivation = useMemo(
    () => DERIVATIONS_124.find((d) => d.id === selectedDerivId) ?? DERIVATIONS_124[0],
    [selectedDerivId]
  );

  // Dynamic Skill 2.B calculation challenge synced to current mode
  const calcDrill = useMemo(() => {
    if (params.mode === 'wire_cylinder') {
      const targetB = Math.abs(result.wireCylinder.bAtLoopMicroT);
      const safeTarget = targetB > 0.01 ? targetB : 20.0;
      const opts = [
        `${safeTarget.toFixed(2)} μT`,
        `${(safeTarget * 2).toFixed(2)} μT`,
        `${(safeTarget * 0.5).toFixed(2)} μT`,
        `${(safeTarget * Math.PI).toFixed(2)} μT`,
      ];
      return {
        prompt: `With I_enc = ${result.wireCylinder.iEnclosedExactA.toFixed(2)} A and r = ${params.loopRadiusCm.toFixed(1)} cm (${(params.loopRadiusCm * 0.01).toFixed(3)} m), calculate |B| = μ₀|I_enc|/(2πr):`,
        options: opts,
        correctIdx: 0,
        steps: [
          `μ₀ = 4π × 10⁻⁷ T·m/A → μ₀/(2π) = 2.00 × 10⁻⁷ T·m/A`,
          `r = ${params.loopRadiusCm.toFixed(1)} cm = ${(params.loopRadiusCm * 0.01).toFixed(3)} m`,
          `|B| = (2×10⁻⁷) × |${result.wireCylinder.iEnclosedExactA.toFixed(2)}| / ${(params.loopRadiusCm * 0.01).toFixed(3)} = ${safeTarget.toFixed(2)} μT`,
        ],
      };
    }

    if (params.mode === 'solenoid_slab') {
      if (params.solenoidSlabGeometry === 'solenoid') {
        const bMicro = Math.abs(result.solenoidSlab.bInsideMicroT);
        const bMilli = bMicro / 1000;
        return {
          prompt: `For a long solenoid with n = ${params.solenoidTurnDensity} turns/m and I = ${Math.abs(params.solenoidCurrentA).toFixed(1)} A, calculate B_sol = μ₀ n I:`,
          options: [
            `${bMilli.toFixed(3)} mT (${bMicro.toFixed(0)} μT)`,
            `${(bMilli / (2 * Math.PI)).toFixed(3)} mT`,
            `${(bMilli * 2).toFixed(3)} mT`,
            `${(bMilli * 0.5).toFixed(3)} mT`,
          ],
          correctIdx: 0,
          steps: [
            `B_sol = μ₀ n I = (4π × 10⁻⁷ T·m/A)(${params.solenoidTurnDensity} m⁻¹)(${Math.abs(params.solenoidCurrentA).toFixed(1)} A)`,
            `B_sol = ${(bMicro * 1e-6).toExponential(3)} T = ${bMilli.toFixed(3)} mT`,
            `Notice radius R = ${params.solenoidRadiusCm.toFixed(1)} cm does NOT enter B_sol!`,
          ],
        };
      }
      const bMicro = Math.abs(result.solenoidSlab.bInsideMicroT);
      const effCm = Math.min(params.rectLoopTopCm, params.slabHalfThicknessCm);
      return {
        prompt: `For a conductive slab with J = ${Math.abs(params.slabCurrentDensityKA).toFixed(1)} kA/m², d = ${params.slabHalfThicknessCm.toFixed(1)} cm, evaluate |B| at |y| = ${params.rectLoopTopCm.toFixed(1)} cm:`,
        options: [
          `${bMicro.toFixed(2)} μT`,
          `${(bMicro * 2).toFixed(2)} μT`,
          `${(bMicro * 0.5).toFixed(2)} μT`,
          `0.00 μT`,
        ],
        correctIdx: 0,
        steps: [
          `Effective depth = min(|y|, d) = ${effCm.toFixed(1)} cm = ${(effCm * 0.01).toFixed(3)} m`,
          `|B| = μ₀ |J| min(|y|, d) = (4π×10⁻⁷)(${(Math.abs(params.slabCurrentDensityKA) * 1000).toFixed(0)})(${(effCm * 0.01).toFixed(3)})`,
          `|B| = ${bMicro.toFixed(2)} μT`,
        ],
      };
    }

    if (params.mode === 'superposition') {
      const bNet = result.superposition.bNetMagMicroT;
      return {
        prompt: `Evaluate the exact closed-loop circulation ∮ B⃗·dℓ⃗ = μ₀ I_enc for the active Amperian loop enclosing I_enc = ${result.superposition.iEnclosedA.toFixed(1)} A:`,
        options: [
          `${result.superposition.mu0IEncMicroTm.toFixed(3)} μT·m`,
          `${(result.superposition.mu0IEncMicroTm * 0.5).toFixed(3)} μT·m`,
          `${(MU_0 * (Math.abs(params.wire1CurrentA) + Math.abs(params.wire2CurrentA)) * 1e6).toFixed(3)} μT·m`,
          `${(bNet * 0.1).toFixed(3)} μT·m`,
        ],
        correctIdx: 0,
        steps: [
          `Sum signed currents strictly INSIDE the loop: I_enc = ${result.superposition.iEnclosedA.toFixed(1)} A`,
          `∮ B⃗·dℓ⃗ = μ₀ I_enc = (4π × 10⁻⁷)(${result.superposition.iEnclosedA.toFixed(1)}) = ${result.superposition.mu0IEncMicroTm.toFixed(3)} μT·m`,
          `At the probe point, vector superposition gives |B_net| = ${bNet.toFixed(2)} μT`,
        ],
      };
    }

    // Mode 4: Conceptual quantitative check aligned with Boundary #2
    return {
      prompt: `On Surface S₁ (wire) vs Surface S₂ (capacitor gap) with r_loop > R_plate during ${params.maxwellState}, how do the two terms compare?`,
      options: [
        'S₁ has conduction I only; S₂ has changing-E flux dΦ_E/dt only — both produce the same B⃗.',
        'S₂ has zero magnetic field because no electrons cross the air gap.',
        'Both S₁ and S₂ have identical nonzero conduction current I_enc.',
        'A static electric field in steady state creates the strongest magnetic field.',
      ],
      correctIdx: 0,
      steps: [
        'CED Boundary #2 (p. 94): Quantitative dΦ_E/dt calculations are NOT tested on the AP Exam.',
        'Qualitative principle (12.4.A.4): A changing electric field creates a magnetic field just like conduction current.',
        `Current state (${params.maxwellState}): E⃗ is ${result.maxwell.eFieldTrend} → induced B⃗ is ${result.maxwell.bInducedQualitativeDir}.`,
      ],
    };
  }, [params, result]);

  const quizScore = useMemo(() => {
    let correct = 0;
    let answered = 0;
    for (const q of SKILL_3B_QUESTIONS_124) {
      if (answers[q.id] !== undefined) {
        answered++;
        if (answers[q.id] === q.correctIndex) correct++;
      }
    }
    return { correct, answered, total: SKILL_3B_QUESTIONS_124.length };
  }, [answers]);

  // SVG Profile Chart Builder for Skill 1.A
  const renderProfileSvg = () => {
    if (params.mode === 'wire_cylinder') {
      const pts = result.wireCylinder.profileCurve;
      const maxB = Math.max(10, ...pts.map((p) => p.bMicroT));
      const W = 304;
      const H = 132;
      const padL = 34;
      const padR = 12;
      const padT = 14;
      const padB = 22;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;

      const xOf = (rCm: number) => padL + (Math.min(16, Math.max(0, rCm)) / 16) * plotW;
      const yOf = (b: number) => padT + plotH - (Math.min(maxB, Math.max(0, b)) / maxB) * plotH;

      const dPath = pts
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xOf(p.coordCm).toFixed(1)} ${yOf(p.bMicroT).toFixed(1)}`)
        .join(' ');

      const loopX = xOf(params.loopRadiusCm);
      const loopY = yOf(Math.abs(result.wireCylinder.bAtLoopMicroT));

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[132px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          {/* Axes */}
          <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#475569" strokeWidth="1" />
          <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#475569" strokeWidth="1" />

          {/* Geometry boundary guides (R or R1/R2/R3) */}
          {params.cylinderGeometry !== 'thin_wire' && (
            <>
              <line
                x1={xOf(params.cylinderRadiusCm)}
                y1={padT}
                x2={xOf(params.cylinderRadiusCm)}
                y2={H - padB}
                stroke="#f59e0b"
                strokeWidth="1"
                strokeDasharray="3 2.5"
              />
              <text
                x={xOf(params.cylinderRadiusCm)}
                y={padT + 9}
                textAnchor="middle"
                fill="#fbbf24"
                fontSize="8.5"
                fontFamily="monospace"
              >
                {params.cylinderGeometry === 'coaxial_cable' ? 'R₃' : 'R'}
              </text>
            </>
          )}
          {params.cylinderGeometry === 'coaxial_cable' && (
            <>
              <line
                x1={xOf(result.wireCylinder.coaxR1Cm)}
                y1={padT}
                x2={xOf(result.wireCylinder.coaxR1Cm)}
                y2={H - padB}
                stroke="#fb923c"
                strokeWidth="0.9"
                strokeDasharray="2 2"
              />
              <line
                x1={xOf(result.wireCylinder.coaxR2Cm)}
                y1={padT}
                x2={xOf(result.wireCylinder.coaxR2Cm)}
                y2={H - padB}
                stroke="#38bdf8"
                strokeWidth="0.9"
                strokeDasharray="2 2"
              />
            </>
          )}

          {/* Curve */}
          <path d={dPath} fill="none" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />

          {/* Current loop marker */}
          <circle cx={loopX} cy={loopY} r="4" fill="#22d3ee" stroke="#060d1b" strokeWidth="1.5" />
          <line x1={loopX} y1={loopY} x2={loopX} y2={H - padB} stroke="#22d3ee" strokeWidth="1" strokeDasharray="2 2" opacity="0.7" />

          {/* Labels */}
          <text x={padL - 4} y={padT + 6} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">
            {maxB.toFixed(0)}
          </text>
          <text x={padL - 4} y={H - padB} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">
            0
          </text>
          <text x={W * 0.54} y={H - 5} textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
            Radial distance r (cm) · |B(r)| in μT
          </text>
        </svg>
      );
    }

    if (params.mode === 'solenoid_slab') {
      const pts = result.solenoidSlab.profileCurve;
      const isSol = params.solenoidSlabGeometry === 'solenoid';
      const maxAbs = Math.max(10, ...pts.map((p) => Math.abs(p.bMicroT)));
      const W = 304;
      const H = 132;
      const padL = 36;
      const padR = 12;
      const padT = 14;
      const padB = 22;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;

      const xOf = (c: number) =>
        isSol
          ? padL + (Math.min(12, Math.max(0, c)) / 12) * plotW
          : padL + ((c + 12) / 24) * plotW;
      const yOf = (b: number) =>
        isSol
          ? padT + plotH - (Math.min(maxAbs, Math.max(0, b)) / maxAbs) * plotH
          : padT + plotH * 0.5 - (b / maxAbs) * (plotH * 0.44);

      const dPath = pts
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xOf(p.coordCm).toFixed(1)} ${yOf(p.bMicroT).toFixed(1)}`)
        .join(' ');

      const zeroY = isSol ? H - padB : padT + plotH * 0.5;

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[132px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#475569" strokeWidth="1" />
          <line x1={padL} y1={zeroY} x2={W - padR} y2={zeroY} stroke="#475569" strokeWidth="1" />

          {isSol ? (
            <line
              x1={xOf(params.solenoidRadiusCm)}
              y1={padT}
              x2={xOf(params.solenoidRadiusCm)}
              y2={H - padB}
              stroke="#f59e0b"
              strokeWidth="1"
              strokeDasharray="3 2.5"
            />
          ) : (
            <>
              <line
                x1={xOf(-params.slabHalfThicknessCm)}
                y1={padT}
                x2={xOf(-params.slabHalfThicknessCm)}
                y2={H - padB}
                stroke="#f59e0b"
                strokeWidth="1"
                strokeDasharray="3 2.5"
              />
              <line
                x1={xOf(params.slabHalfThicknessCm)}
                y1={padT}
                x2={xOf(params.slabHalfThicknessCm)}
                y2={H - padB}
                stroke="#f59e0b"
                strokeWidth="1"
                strokeDasharray="3 2.5"
              />
            </>
          )}

          <path d={dPath} fill="none" stroke="#38bdf8" strokeWidth="2" />
          <circle
            cx={xOf(params.rectLoopTopCm)}
            cy={yOf(
              isSol
                ? Math.abs(result.solenoidSlab.bAtTopLegMicroT)
                : -result.solenoidSlab.bAtTopLegMicroT
            )}
            r="4"
            fill="#22d3ee"
            stroke="#060d1b"
            strokeWidth="1.4"
          />

          <text x={padL - 4} y={padT + 6} textAnchor="end" fill="#94a3b8" fontSize="8" fontFamily="monospace">
            {maxAbs >= 1000 ? `${(maxAbs / 1000).toFixed(1)}mT` : `${maxAbs.toFixed(0)}μT`}
          </text>
          <text x={W * 0.54} y={H - 5} textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
            {isSol ? 'Radial y (cm) · Step drops to 0 outside R_sol' : 'Position y (cm) · B_x(y) linear inside ±d, flat outside'}
          </text>
        </svg>
      );
    }

    if (params.mode === 'superposition') {
      const sup = result.superposition;
      const W = 304;
      const H = 132;
      const cx = W * 0.5;
      const cy = H * 0.5;
      const maxVec = Math.max(
        10,
        sup.bNetMagMicroT,
        ...sup.conductors.map((c) => Math.hypot(c.bContribMicroT.x, c.bContribMicroT.y))
      );
      const scale = 46 / maxVec;
      const cols = ['#34d399', '#fb7185', '#fbbf24'];

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[132px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <line x1={cx - 56} y1={cy} x2={cx + 56} y2={cy} stroke="#334155" strokeWidth="1" />
          <line x1={cx} y1={cy - 52} x2={cx} y2={cy + 52} stroke="#334155" strokeWidth="1" />
          <circle cx={cx} cy={cy} r="44" fill="none" stroke="#1e293b" strokeWidth="1" strokeDasharray="2 2" />

          {sup.preset === 'wire_solenoid' ? (
            <>
              <line
                x1={cx}
                y1={cy}
                x2={cx + sup.wireSolenoidAxialMicroT * scale}
                y2={cy}
                stroke="#38bdf8"
                strokeWidth="2.2"
              />
              <line
                x1={cx}
                y1={cy}
                x2={cx}
                y2={cy - sup.wireSolenoidAzimuthalMicroT * scale}
                stroke="#c084fc"
                strokeWidth="2.2"
              />
              <line
                x1={cx}
                y1={cy}
                x2={cx + sup.wireSolenoidAxialMicroT * scale}
                y2={cy - sup.wireSolenoidAzimuthalMicroT * scale}
                stroke="#34d399"
                strokeWidth="2.8"
              />
            </>
          ) : (
            <>
              {sup.conductors.map((c, idx) => (
                <line
                  key={c.id}
                  x1={cx}
                  y1={cy}
                  x2={cx + c.bContribMicroT.x * scale}
                  y2={cy - c.bContribMicroT.y * scale}
                  stroke={cols[idx % cols.length]}
                  strokeWidth="1.9"
                  strokeDasharray="3 2"
                />
              ))}
              <line
                x1={cx}
                y1={cy}
                x2={cx + sup.bNetMicroT.x * scale}
                y2={cy - sup.bNetMicroT.y * scale}
                stroke="#38bdf8"
                strokeWidth="2.8"
              />
            </>
          )}
          <circle cx={cx} cy={cy} r="3" fill="#ffffff" />
          <text x="10" y="16" fill="#7dd3fc" fontSize="8.5" fontFamily="monospace">
            Probe B⃗_net Vector Diagram
          </text>
          <text x="10" y="124" fill="#94a3b8" fontSize="8" fontFamily="monospace">
            |B_net| = {sup.bNetMagMicroT.toFixed(2)} μT · θ = {sup.bAngleDeg.toFixed(0)}°
          </text>
        </svg>
      );
    }

    // Mode 4: Maxwell Surface S1 vs S2 Schematic
    const mx = result.maxwell;
    return (
      <svg viewBox="0 0 304 128" className="w-full h-[128px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
        {/* Wire & Plates */}
        <line x1="20" y1="64" x2="128" y2="64" stroke="#f59e0b" strokeWidth="3" />
        <line x1="176" y1="64" x2="284" y2="64" stroke="#f59e0b" strokeWidth="3" />
        <rect x="128" y="26" width="6" height="76" rx="2" fill="#f43f5e" />
        <rect x="170" y="26" width="6" height="76" rx="2" fill="#38bdf8" />
        {/* E-field lines */}
        {[40, 56, 72, 88].map((y) => (
          <line key={y} x1="138" y1={y} x2="165" y2={y} stroke="#fbbf24" strokeWidth="1.5" />
        ))}
        {/* Shared Amperian Loop Rim at x = 86 */}
        <ellipse cx="86" cy="64" rx="8" ry="38" fill="none" stroke="#22d3ee" strokeWidth="2.2" />
        {/* Surface S1 or S2 */}
        {mx.surface === 'flat_wire' ? (
          <ellipse cx="86" cy="64" rx="7" ry="37" fill="#10b981" fillOpacity="0.32" />
        ) : (
          <path
            d="M 86 26 C 148 26, 154 26, 154 64 C 154 102, 148 102, 86 102"
            fill="#a855f7"
            fillOpacity="0.24"
            stroke="#c084fc"
            strokeWidth="1.6"
            strokeDasharray="3 2"
          />
        )}
        <text x="12" y="16" fill="#7dd3fc" fontSize="8.5" fontFamily="monospace">
          {mx.surface === 'flat_wire' ? 'Surface S₁: I_enc ≠ 0, dΦ_E/dt = 0' : 'Surface S₂: I_enc = 0, dΦ_E/dt ≠ 0'}
        </text>
        <text x="152" y="118" textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontFamily="monospace">
          E⃗ trend: {mx.eFieldTrend} → B⃗: {mx.bInducedQualitativeDir}
        </text>
      </svg>
    );
  };

  return (
    <aside className="w-[356px] shrink-0 h-full flex flex-col bg-[var(--surface-elevated)]/95 border-l border-sky-500/25 text-slate-100 overflow-hidden">
      {/* 4 Suggested AP Skill Tabs: 1.A · 2.A · 2.B · 3.B */}
      <div className="grid grid-cols-4 gap-1 p-2 border-b border-sky-500/20 bg-[var(--surface-canvas)]">
        {(
          [
            { id: '1A', label: '1.A', sub: 'Diagrams', icon: BarChart3 },
            { id: '2A', label: '2.A', sub: 'Derive', icon: BookOpen },
            { id: '2B', label: '2.B', sub: 'Calculate', icon: Calculator },
            { id: '3B', label: '3.B', sub: 'Claims', icon: HelpCircle },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setCalcChoice(null);
              }}
              className={`flex flex-col items-center justify-center rounded-lg py-1.5 px-1 text-[10px] font-semibold transition border ${
                active
                  ? 'bg-sky-500/20 text-sky-200 border-sky-400/50 shadow-inner'
                  : 'bg-white/[0.02] text-slate-400 border-white/5 hover:text-slate-200 hover:bg-white/[0.05]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 mb-0.5" />
              <span>{tab.label}</span>
              <span className="text-[9px] font-normal opacity-80">{tab.sub}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Skill Tab Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {/* ================= SKILL 1.A: DIAGRAMS & TABLES ================= */}
        {activeTab === '1A' && (
          <>
            <div className="rounded-xl bg-sky-950/35 border border-sky-500/25 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
                  Skill 1.A · Spatial Field Diagram
                </span>
                <span className="text-[10px] font-mono text-amber-300">
                  {result.activeEkBadge}
                </span>
              </div>
              {renderProfileSvg()}
            </div>

            {/* Mode-Specific Live Audit Table */}
            {params.mode === 'wire_cylinder' && (
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                  Amperian Path Circulation Table
                </div>
                <table className="w-full text-[11px] font-mono">
                  <tbody className="divide-y divide-white/10">
                    <tr>
                      <td className="py-1 text-slate-400">Path Symmetry</td>
                      <td className="py-1 text-right text-slate-100">
                        {result.wireCylinder.isSymmetricPath ? 'Symmetric (B = const)' : 'Asymmetric (B varies)'}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400">Enclosed Current I_enc</td>
                      <td className="py-1 text-right text-emerald-300">
                        {result.wireCylinder.iEnclosedExactA.toFixed(2)} A
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400">RHS: μ₀ I_enc</td>
                      <td className="py-1 text-right text-sky-300">
                        {result.wireCylinder.mu0IEncMicroTm.toFixed(3)} μT·m
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400">LHS: ∮ B⃗·dℓ⃗ (400-seg)</td>
                      <td className="py-1 text-right text-cyan-300">
                        {result.wireCylinder.circulationNumericMicroTm.toFixed(3)} μT·m
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400">|B| Range on Loop</td>
                      <td className="py-1 text-right text-amber-300">
                        {result.wireCylinder.bMinAlongLoopMicroT.toFixed(1)}–{result.wireCylinder.bMaxAlongLoopMicroT.toFixed(1)} μT
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {params.mode === 'solenoid_slab' && (
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                  4-Leg Rectangular Loop Budget (∫ B⃗·dℓ⃗)
                </div>
                <div className="space-y-1.5">
                  {result.solenoidSlab.segments.map((seg) => (
                    <div
                      key={seg.id}
                      className="flex items-center justify-between rounded-lg bg-[var(--surface-elevated)] border border-white/5 px-2 py-1.5 text-[10.5px]"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="font-semibold text-slate-200 truncate">{seg.label}</div>
                        <div className="text-[9.5px] text-slate-400">{seg.bDotDlFormula}</div>
                      </div>
                      <span
                        className={`font-mono shrink-0 ${
                          Math.abs(seg.contributionMicroTm) > 1e-4
                            ? 'text-cyan-300 font-semibold'
                            : 'text-slate-500'
                        }`}
                      >
                        {seg.contributionMicroTm.toFixed(2)} μT·m
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-1 border-t border-white/10 font-mono text-[11px]">
                    <span className="text-slate-300">Total ∮ B⃗·dℓ⃗ = μ₀ I_enc</span>
                    <span className="text-emerald-300 font-bold">
                      {result.solenoidSlab.circulationTotalMicroTm.toFixed(2)} μT·m
                    </span>
                  </div>
                </div>
              </div>
            )}

            {params.mode === 'superposition' && (
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                  Superposition & Loop Enclosure Table
                </div>
                <div className="space-y-1.5">
                  {result.superposition.conductors.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded-lg bg-[var(--surface-elevated)] border border-white/5 px-2 py-1.5 text-[10.5px]"
                    >
                      <div>
                        <span className="font-semibold text-slate-200">{c.label}</span>
                        <span className="ml-1.5 font-mono text-slate-400">({c.currentA > 0 ? '+' : ''}{c.currentA} A)</span>
                      </div>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono ${
                          c.isEnclosed
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                            : 'bg-slate-800 text-slate-400 border border-white/10'
                        }`}
                      >
                        {c.isEnclosed ? 'Enclosed (in I_enc)' : 'External (0 to ∮)'}
                      </span>
                    </div>
                  ))}
                  <div className="pt-1 border-t border-white/10 flex justify-between font-mono text-[10.5px]">
                    <span className="text-slate-400">∮ B⃗_net·dℓ⃗ vs μ₀I_enc</span>
                    <span className="text-sky-300">
                      {result.superposition.circulationNumericMicroTm.toFixed(2)} / {result.superposition.mu0IEncMicroTm.toFixed(2)} μT·m
                    </span>
                  </div>
                </div>
              </div>
            )}

            {params.mode === 'maxwell_addition' && (
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-purple-300">
                  Maxwell’s 4th Equation Surface Comparison
                </div>
                <table className="w-full text-[10.5px] font-mono">
                  <thead>
                    <tr className="text-slate-400 border-b border-white/10">
                      <th className="py-1 text-left">Term</th>
                      <th className="py-1 text-right">Flat S₁ (Wire)</th>
                      <th className="py-1 text-right">Bulging S₂ (Gap)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    <tr>
                      <td className="py-1 text-slate-300">μ₀ I_enc</td>
                      <td className="py-1 text-right text-emerald-300">
                        {params.maxwellState === 'steady' ? '0' : 'Nonzero'}
                      </td>
                      <td className="py-1 text-right text-slate-500">0 (air gap)</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-300">μ₀ε₀ dΦ_E/dt</td>
                      <td className="py-1 text-right text-slate-500">0</td>
                      <td className="py-1 text-right text-purple-300">
                        {params.maxwellState === 'steady' ? '0 (static E⃗)' : 'Nonzero'}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-300">Induced B⃗</td>
                      <td colSpan={2} className="py-1 text-right text-sky-300">
                        {result.maxwell.bInducedQualitativeDir}
                      </td>
                    </tr>
                  </tbody>
                </table>
                <p className="text-[10px] text-amber-200/90 leading-relaxed bg-amber-500/10 border border-amber-400/25 rounded-lg p-2">
                  <strong>AP Boundary #2 (p. 94):</strong> Quantitative calculation with μ₀ε₀ dΦ_E/dt is NOT required on the AP Exam — understand conceptually that a <em>changing</em> electric field generates a magnetic field.
                </p>
              </div>
            )}
          </>
        )}

        {/* ================= SKILL 2.A: SYMBOLIC DERIVATIONS ================= */}
        {activeTab === '2A' && (
          <div className="space-y-3">
            <div className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
              Skill 2.A · Symbolic Ampère Derivations
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {DERIVATIONS_124.map((d) => (
                <button
                  key={d.id}
                  onClick={() => {
                    setSelectedDerivId(d.id);
                    setRevealedSteps(1);
                  }}
                  className={`rounded-lg px-2 py-1.5 text-left text-[10.5px] border transition ${
                    d.id === activeDerivation.id
                      ? 'bg-sky-500/20 border-sky-400/50 text-sky-100 font-semibold'
                      : 'bg-white/[0.02] border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="truncate">{d.title}</div>
                  <div className="text-[9px] font-mono text-sky-400/80">{d.ekRef}</div>
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-slate-900/75 border border-sky-500/25 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sky-200 text-[11px]">{activeDerivation.title}</span>
                <span className="text-[10px] font-mono text-amber-300">{activeDerivation.ekRef}</span>
              </div>
              <div className="rounded-lg bg-[var(--surface-canvas)] border border-white/10 px-2.5 py-1.5 font-serif text-[12px] text-cyan-200">
                Target: {activeDerivation.targetFormula}
              </div>

              <div className="space-y-2">
                {activeDerivation.steps.slice(0, revealedSteps).map((st) => (
                  <div
                    key={st.step}
                    className="rounded-lg bg-[var(--surface-elevated)] border border-sky-500/20 p-2 space-y-1"
                  >
                    <div className="text-[10px] font-mono text-sky-300">{st.step}</div>
                    <div className="font-serif text-[12px] text-white">{st.formula}</div>
                    <p className="text-[10.5px] text-slate-300 leading-relaxed">{st.note}</p>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1">
                {revealedSteps < activeDerivation.steps.length && (
                  <button
                    onClick={() => setRevealedSteps((s) => Math.min(activeDerivation.steps.length, s + 1))}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-sky-500/25 hover:bg-sky-500/35 border border-sky-400/40 py-1.5 text-[11px] font-semibold text-sky-100 transition"
                  >
                    Reveal Next Step
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={() =>
                    setRevealedSteps(
                      revealedSteps < activeDerivation.steps.length ? activeDerivation.steps.length : 1
                    )
                  }
                  className="rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1.5 text-[10.5px] text-slate-300 transition"
                >
                  {revealedSteps < activeDerivation.steps.length ? 'Show All' : 'Restart'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= SKILL 2.B: CALCULATE WITH UNITS ================= */}
        {activeTab === '2B' && (
          <div className="space-y-3">
            <div className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
              Skill 2.B · Quantitative Calculation Pathway
            </div>

            <div className="rounded-xl bg-slate-900/75 border border-sky-500/25 p-2.5 space-y-2.5">
              <p className="text-[11px] text-slate-200 leading-relaxed">{calcDrill.prompt}</p>
              <div className="space-y-1.5">
                {calcDrill.options.map((opt, idx) => {
                  const chosen = calcChoice === idx;
                  const isCorrect = idx === calcDrill.correctIdx;
                  const showState = calcChoice !== null;
                  return (
                    <button
                      key={opt}
                      onClick={() => setCalcChoice(idx)}
                      className={`w-full text-left rounded-lg px-2.5 py-1.5 text-[11px] font-mono border transition flex items-center justify-between ${
                        showState && isCorrect
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                          : showState && chosen && !isCorrect
                          ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                          : 'bg-[var(--surface-elevated)] border-white/10 text-slate-200 hover:border-sky-400/40'
                      }`}
                    >
                      <span>{opt}</span>
                      {showState && isCorrect && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />}
                      {showState && chosen && !isCorrect && <XCircle className="w-3.5 h-3.5 text-rose-300 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {calcChoice !== null && (
                <div className="rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20 p-2 space-y-1">
                  <div className="text-[10px] font-mono uppercase text-cyan-300">Step-by-Step Units Check</div>
                  {calcDrill.steps.map((line) => (
                    <div key={line} className="text-[10.5px] text-slate-300 font-mono leading-relaxed">
                      • {line}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Reference Constants & Quick Conversions */}
            <div className="rounded-xl bg-[var(--surface-elevated)] border border-white/10 p-2.5 space-y-1 text-[10.5px] font-mono text-slate-300">
              <div className="text-sky-300 uppercase text-[10px] mb-1">AP Exam Constants</div>
              <div>μ₀ = 4π × 10⁻⁷ T·m/A ≈ 1.257 × 10⁻⁶ T·m/A</div>
              <div>μ₀ / (2π) = 2.00 × 10⁻⁷ T·m/A</div>
              <div>1 mT = 10³ μT = 10⁻³ T · 1 cm = 10⁻² m</div>
            </div>
          </div>
        )}

        {/* ================= SKILL 3.B: APPLY LAW TO MAKE CLAIMS ================= */}
        {activeTab === '3B' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
                Skill 3.B · Claim-Making Audit
              </span>
              <span className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-[10px] font-mono text-sky-200">
                {quizScore.correct} / {quizScore.total} Correct
              </span>
            </div>

            {SKILL_3B_QUESTIONS_124.map((q, qIdx) => {
              const selected = answers[q.id];
              const hasAnswered = selected !== undefined;
              return (
                <div
                  key={q.id}
                  className="rounded-xl bg-slate-900/75 border border-white/10 p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-sky-300">Q{qIdx + 1} · {q.ekRef}</span>
                    {hasAnswered && (
                      <span
                        className={`text-[10px] font-semibold ${
                          selected === q.correctIndex ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {selected === q.correctIndex ? 'Correct' : 'Review'}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-100 leading-relaxed">{q.prompt}</p>
                  <div className="space-y-1">
                    {q.choices.map((ch, idx) => {
                      const isPicked = selected === idx;
                      const isRight = idx === q.correctIndex;
                      return (
                        <button
                          key={ch}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                          className={`w-full text-left rounded-lg px-2 py-1.5 text-[10.5px] leading-snug border transition ${
                            hasAnswered && isRight
                              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
                              : hasAnswered && isPicked && !isRight
                              ? 'bg-rose-500/20 border-rose-400/50 text-rose-100'
                              : 'bg-[var(--surface-elevated)] border-white/10 text-slate-300 hover:border-sky-400/40'
                          }`}
                        >
                          {ch}
                        </button>
                      );
                    })}
                  </div>
                  {hasAnswered && (
                    <p className="text-[10.5px] text-sky-200/90 leading-relaxed bg-sky-950/50 border border-sky-500/20 rounded-lg p-2">
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
