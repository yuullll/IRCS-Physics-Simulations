'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Calculator,
  CheckCircle2,
  HelpCircle,
  Sliders,
  XCircle,
} from 'lucide-react';
import {
  GRAVITY_G,
  SKILL_3B_QUESTIONS_133,
  type Force133Params,
  type Force133State,
} from '@/lib/physics/force-13-3';
import { MathText, SvgMathText } from '@/components/simulation/unit13/MathText';

export interface Force133AnalysisPanelProps {
  params: Force133Params;
  result: Force133State;
}

type SkillTab = '1A' | '2B' | '2D' | '3B';
type ScalingChoice = 'double_B' | 'double_R' | 'double_w' | 'double_m' | 'double_v0';

export function Force133AnalysisPanel({ params, result }: Force133AnalysisPanelProps) {
  const [activeTab, setActiveTab] = useState<SkillTab>('1A');
  const [calcChoice, setCalcChoice] = useState<number | null>(null);
  const [scalingChoice, setScalingChoice] = useState<ScalingChoice>('double_B');
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const quizScore = useMemo(() => {
    let correct = 0;
    for (const q of SKILL_3B_QUESTIONS_133) {
      if (answers[q.id] === q.correctIndex) correct++;
    }
    return { correct, total: SKILL_3B_QUESTIONS_133.length };
  }, [answers]);

  // Dynamic Skill 2.B Computational Pathway synced to active mode
  const calcDrill = useMemo(() => {
    const B = params.fieldB_T;
    const wM = params.loopWidthCm * 0.01;
    const R = params.resistanceOhm;
    const mKg = params.massGrams * 1e-3;

    if (params.mode === 'loop_transit') {
      const fMag = (B * B * wM * wM * params.transitSpeedMs) / R;
      return {
        prompt: `With B = ${B.toFixed(2)} T, active edge w = ${params.loopWidthCm} cm, v = ${params.transitSpeedMs.toFixed(1)} m/s, and R = ${R.toFixed(1)} Ω, calculate the braking force |F_B| = B²w²v / R during entry or exit:`,
        options: [
          `${fMag.toFixed(3)} N`,
          `${(fMag * 2).toFixed(3)} N`,
          `${(fMag * 0.5).toFixed(3)} N`,
          `${(B * wM * params.transitSpeedMs).toFixed(3)} N`,
        ],
        correctIdx: 0,
        steps: [
          `1. Induced emf: ℰ = B w v = (${B.toFixed(2)})(${wM.toFixed(2)})(${params.transitSpeedMs.toFixed(1)}) = ${(B * wM * params.transitSpeedMs).toFixed(3)} V`,
          `2. Induced current: I = ℰ / R = ${((B * wM * params.transitSpeedMs) / R).toFixed(3)} A`,
          `3. Magnetic force: |F_B| = I w B = B²w²v / R = ${fMag.toFixed(3)} N (leftward, opposing \\vec{v})`,
        ],
      };
    }

    if (params.mode === 'coasting_ode') {
      const xMax = result.coasting.xMaxM;
      return {
        prompt: `A rod of mass m = ${params.massGrams} g coasts at v₀ = ${params.coastV0Ms.toFixed(1)} m/s in B = ${B.toFixed(2)} T (w = ${params.loopWidthCm} cm, R = ${R.toFixed(1)} Ω). Calculate the stopping distance x_max = m v₀ R / (B²w²):`,
        options: [
          `${xMax.toFixed(2)} m`,
          `${(xMax * 0.5).toFixed(2)} m`,
          `${(xMax * 2).toFixed(2)} m`,
          `${result.coasting.tauSec.toFixed(2)} m`,
        ],
        correctIdx: 0,
        steps: [
          `1. Time constant τ = m R / (B² w²) = (${mKg.toFixed(3)})(${R.toFixed(1)}) / (${B.toFixed(2)}² × ${wM.toFixed(2)}²) = ${result.coasting.tauSec.toFixed(3)} s`,
          `2. Integrate v(t) = v₀ e^(−t/τ) from 0 to ∞: x_max = v₀ τ = ${xMax.toFixed(2)} m`,
          `3. Total resistor heat = ½ m v₀² = ${result.coasting.k0J.toFixed(3)} J`,
        ],
      };
    }

    if (params.mode === 'falling_terminal') {
      const vT = result.falling.vTerminalMs;
      return {
        prompt: `For a vertical loop of mass m = ${params.massGrams} g, w = ${params.loopWidthCm} cm, R = ${R.toFixed(1)} Ω falling into B = ${B.toFixed(2)} T, calculate terminal velocity v_T = m g R / (B²w²):`,
        options: [
          `${vT.toFixed(2)} m/s`,
          `${(vT * 0.5).toFixed(2)} m/s`,
          `${(vT * 2).toFixed(2)} m/s`,
          `${(vT * 0.25).toFixed(2)} m/s`,
        ],
        correctIdx: 0,
        steps: [
          `1. At terminal velocity, a = 0 ⇒ F_B = mg = (${mKg.toFixed(3)} kg)(${GRAVITY_G} m/s²) = ${result.falling.mgN.toFixed(3)} N`,
          `2. Set (B² w² / R) v_T = m g ⇒ v_T = m g R / (B² w²)`,
          `3. v_T = ${vT.toFixed(2)} m/s (with τ = ${result.falling.tauSec.toFixed(2)} s)`,
        ],
      };
    }

    const k0 = result.rotational.kRot0J;
    return {
      prompt: `A spinning coil (I_rot = ${(params.rotInertiaGm2 * 1e-3).toFixed(4)} kg·m², ω₀ = ${params.rotOmega0RadS.toFixed(1)} rad/s) damps magnetically to rest. What total thermal energy is dissipated in R?`,
      options: [
        `${k0.toFixed(4)} J (= ½ I_rot ω₀²)`,
        `${(k0 * 2).toFixed(4)} J`,
        `${(k0 * 0.5).toFixed(4)} J`,
        `0.0000 J`,
      ],
      correctIdx: 0,
      steps: [
        `1. Initial rotational kinetic energy K₀ = ½ I_rot ω₀² = 0.5 × ${(params.rotInertiaGm2 * 1e-3).toFixed(4)} × ${params.rotOmega0RadS.toFixed(1)}²`,
        `2. Retarding torque τ_B = −[(NBA)²/R] ω sin²θ converts 100% of K₀ into Joule heating.`,
        `3. Total E_thermal = ${k0.toFixed(4)} J (independent of R and B!)`,
      ],
    };
  }, [params, result]);

  // Skill 2.D Scaling Prediction Table
  const scalingRows = useMemo(() => {
    const map: Record<
      ScalingChoice,
      {
        title: string;
        emf: string;
        current: string;
        force: string;
        tau: string;
        xMax: string;
        vTerm: string;
        reason: string;
      }
    > = {
      double_B: {
        title: 'Double Magnetic Field (B → 2B)',
        emf: '2×',
        current: '2×',
        force: '4×',
        tau: '¼×',
        xMax: '¼×',
        vTerm: '¼×',
        reason: 'Both ℰ = Bwv and F_B = IwB scale linearly with B, so braking drag B²w²/R quadruples!',
      },
      double_R: {
        title: 'Double Loop Resistance (R → 2R)',
        emf: '1×',
        current: '½×',
        force: '½×',
        tau: '2×',
        xMax: '2×',
        vTerm: '2×',
        reason: 'ℰ = Bwv is independent of R, so doubling R halves induced current I and braking force, doubling τ, x_max, and v_T.',
      },
      double_w: {
        title: 'Double Active Width (w → 2w)',
        emf: '2×',
        current: '2×',
        force: '4×',
        tau: '¼×',
        xMax: '¼×',
        vTerm: '¼×',
        reason: 'Both flux rate dΦ/dt = Bwv and force F_B = IwB scale with w, so drag grows as w².',
      },
      double_m: {
        title: 'Double Loop Mass (m → 2m)',
        emf: '1×',
        current: '1×',
        force: '1× (at same v)',
        tau: '2×',
        xMax: '2×',
        vTerm: '2×',
        reason: 'Greater inertia m doubles stopping time τ and distance x_max; greater weight 2mg doubles terminal speed v_T.',
      },
      double_v0: {
        title: 'Double Launch Speed (v₀ → 2v₀)',
        emf: '2× (initial)',
        current: '2× (initial)',
        force: '2× (initial)',
        tau: '1×',
        xMax: '2×',
        vTerm: '1×',
        reason: 'Time constant τ and terminal velocity v_T are system properties independent of launch speed v₀, while x_max = v₀τ doubles.',
      },
    };
    return map[scalingChoice];
  }, [scalingChoice]);

  // Skill 1.A Live Diagram / Kinematics Chart SVG
  const renderDiagramSvg = () => {
    const W = 304;
    const H = 132;
    const padL = 36;
    const padR = 12;
    const padT = 14;
    const padB = 22;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    if (params.mode === 'loop_transit') {
      const tr = result.transit;
      const totalSpan = params.zoneLengthCm + params.loopLengthCm + 24;
      const xOf = (cm: number) => padL + ((cm + 12) / totalSpan) * plotW;
      const z0 = xOf(0);
      const z1 = xOf(params.zoneLengthCm);
      const l0 = xOf(tr.trailEdgeCm);
      const l1 = xOf(tr.leadEdgeCm);

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[132px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          {/* Magnetic field zone */}
          <rect x={z0} y={24} width={Math.max(4, z1 - z0)} height={74} fill="rgba(14, 165, 233, 0.16)" stroke="#38bdf8" strokeDasharray="3 2" />
          <SvgMathText x={(z0 + z1) * 0.5} y={36} textAnchor="middle" fill="#7dd3fc" fontSize="8" text="\vec{B} Zone (⊗)" />
          {/* Loop rectangle */}
          <rect x={l0} y={40} width={Math.max(6, l1 - l0)} height={42} fill="none" stroke="#fbbf24" strokeWidth="2.2" />
          {/* Braking force arrow if nonzero */}
          {Math.abs(tr.netForceXN) > 1e-4 && (
            <line
              x1={tr.phase === 'entering' ? l1 : l0}
              y1={61}
              x2={(tr.phase === 'entering' ? l1 : l0) - 26}
              y2={61}
              stroke="#fb7185"
              strokeWidth="2.4"
            />
          )}
          <SvgMathText
            x={W * 0.5}
            y={H - 6}
            textAnchor="middle"
            fill="#cbd5e1"
            fontSize="8"
            text={`${tr.phase.replace('_', ' ').toUpperCase()} · I = ${tr.currentA.toFixed(2)} A · F_x = ${tr.netForceXN.toFixed(3)} N`}
          />
        </svg>
      );
    }

    if (params.mode === 'coasting_ode' || params.mode === 'falling_terminal') {
      const isFall = params.mode === 'falling_terminal';
      const curve = isFall ? result.falling.curve : result.coasting.curve;
      const tMax = curve.length > 0 ? curve[curve.length - 1].tSec : 4;
      const tNow = isFall ? result.falling.tSec : result.coasting.tSec;
      const vNow = isFall ? result.falling.vNowMs : result.coasting.vNowMs;
      const maxV = Math.max(1.0, ...curve.map((c) => c.vMs), isFall ? result.falling.vTerminalMs * 1.15 : 0);

      const xOf = (t: number) => padL + (t / Math.max(0.1, tMax)) * plotW;
      const yOf = (v: number) => padT + plotH - (v / maxV) * plotH;
      const dPath = curve
        .map((c, i) => `${i === 0 ? 'M' : 'L'} ${xOf(c.tSec).toFixed(1)} ${yOf(c.vMs).toFixed(1)}`)
        .join(' ');

      return (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[132px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
          <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#475569" strokeWidth="1" />
          <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#475569" strokeWidth="1" />
          {isFall && (
            <>
              <line
                x1={padL}
                y1={yOf(result.falling.vTerminalMs)}
                x2={W - padR}
                y2={yOf(result.falling.vTerminalMs)}
                stroke="#34d399"
                strokeWidth="1.2"
                strokeDasharray="3.5 2.5"
              />
              <SvgMathText
                x={W - padR - 2}
                y={yOf(result.falling.vTerminalMs) - 3}
                textAnchor="end"
                fill="#6ee7b7"
                fontSize="8"
                text={`v_T = ${result.falling.vTerminalMs.toFixed(2)} m/s`}
              />
            </>
          )}
          <path d={dPath} fill="none" stroke="#38bdf8" strokeWidth="2.1" />
          <circle cx={xOf(tNow)} cy={yOf(vNow)} r="4" fill="#fbbf24" stroke="#060d1b" strokeWidth="1.4" />
          <text x={padL - 4} y={padT + 6} textAnchor="end" fill="#94a3b8" fontSize="7.8" fontFamily="monospace">
            {maxV.toFixed(1)}
          </text>
          <text x={W * 0.54} y={H - 5} textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
            v(t) [m/s] vs. t [s] · τ = {(isFall ? result.falling.tauSec : result.coasting.tauSec).toFixed(2)} s
          </text>
        </svg>
      );
    }

    // Mode 4: Rotational angular speed ω(t) staircase decay
    const rt = result.rotational;
    const tMax = rt.curve.length > 0 ? rt.curve[rt.curve.length - 1].tSec : 4;
    const maxOm = Math.max(1.0, params.rotOmega0RadS);
    const xOf = (t: number) => padL + (t / Math.max(0.1, tMax)) * plotW;
    const yOf = (om: number) => padT + plotH - (om / maxOm) * plotH;
    const dPath = rt.curve
      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${xOf(c.tSec).toFixed(1)} ${yOf(c.omegaRadS).toFixed(1)}`)
      .join(' ');

    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[132px] rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20">
        <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#475569" strokeWidth="1" />
        <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#475569" strokeWidth="1" />
        <path d={dPath} fill="none" stroke="#fbbf24" strokeWidth="2.1" />
        <circle cx={xOf(rt.tSec)} cy={yOf(rt.omegaNowRadS)} r="4" fill="#22d3ee" stroke="#060d1b" strokeWidth="1.4" />
        <text x={padL - 4} y={padT + 6} textAnchor="end" fill="#94a3b8" fontSize="7.8" fontFamily="monospace">
          {maxOm.toFixed(0)}
        </text>
        <text x={W * 0.54} y={H - 5} textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="monospace">
          Spin ω(t) [rad/s] · Pulsating sin²θ Magnetic Braking
        </text>
      </svg>
    );
  };

  return (
    <aside className="w-[356px] shrink-0 h-full flex flex-col bg-[var(--surface-elevated)]/95 border-l border-sky-500/25 text-slate-100 overflow-hidden">
      {/* 4 Suggested AP Skill Tabs: 1.A · 2.B · 2.D · 3.B */}
      <div className="grid grid-cols-4 gap-1 p-2 border-b border-sky-500/20 bg-[var(--surface-canvas)]">
        {(
          [
            { id: '1A', label: '1.A', sub: 'Diagrams', icon: BarChart3 },
            { id: '2B', label: '2.B', sub: 'Calculate', icon: Calculator },
            { id: '2D', label: '2.D', sub: 'Scaling', icon: Sliders },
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

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {/* ================= SKILL 1.A: DIAGRAMS & TABLES ================= */}
        {activeTab === '1A' && (
          <>
            <div className="rounded-xl bg-sky-950/35 border border-sky-500/25 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
                  Skill 1.A · Force &amp; Motion Diagram
                </span>
                <span className="text-[10px] font-mono text-amber-300">{result.activeEkBadge}</span>
              </div>
              {renderDiagramSvg()}
            </div>

            {params.mode === 'loop_transit' && (
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                  4-Segment Magnetic Force Table (EK 13.3.A.2)
                </div>
                <div className="space-y-1.5">
                  {result.transit.segments.map((seg) => (
                    <div
                      key={seg.id}
                      className="flex items-center justify-between rounded-lg bg-[var(--surface-elevated)] border border-white/5 px-2 py-1.5 text-[10.5px]"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="font-semibold text-slate-200 truncate"><MathText text={seg.label} /></div>
                        <div className="text-[9.5px] text-slate-400"><MathText text={seg.note} /></div>
                      </div>
                      <span
                        className={`font-mono font-bold shrink-0 ${
                          Math.abs(seg.fxN) > 1e-4
                            ? 'text-rose-300'
                            : Math.abs(seg.fyN) > 1e-4
                            ? 'text-amber-300'
                            : 'text-slate-500'
                        }`}
                      >
                        {Math.abs(seg.fxN) > 1e-4
                          ? `${seg.fxN.toFixed(3)} N x̂`
                          : Math.abs(seg.fyN) > 1e-4
                          ? `${seg.fyN > 0 ? '+' : ''}${seg.fyN.toFixed(3)} N ŷ`
                          : '0.000 N'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {params.mode === 'coasting_ode' && (
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                  Newton’s 2nd Law &amp; Energy Audit
                </div>
                <table className="w-full text-[11px] font-mono">
                  <tbody className="divide-y divide-white/10">
                    <tr>
                      <td className="py-1 text-slate-400">Time Constant τ = mR/(B²w²)</td>
                      <td className="py-1 text-right text-cyan-300">{result.coasting.tauSec.toFixed(3)} s</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400">Instantaneous Speed v(t)</td>
                      <td className="py-1 text-right text-emerald-300">{result.coasting.vNowMs.toFixed(2)} m/s</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400">Kinetic Energy K(t)</td>
                      <td className="py-1 text-right text-sky-300">{result.coasting.kNowJ.toFixed(3)} J</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400 font-sans"><MathText text="Joule Heat E_thermal(t)" /></td>
                      <td className="py-1 text-right text-amber-300">{result.coasting.eThermalJ.toFixed(3)} J</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400 font-sans"><MathText text="Stopping Distance x_max" /></td>
                      <td className="py-1 text-right text-white font-bold">{result.coasting.xMaxM.toFixed(2)} m</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {params.mode === 'falling_terminal' && (
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                  <MathText text="Vertical FBD Balance (ΣF_y = mg − F_B = ma)" />
                </div>
                <table className="w-full text-[11px] font-mono">
                  <tbody className="divide-y divide-white/10">
                    <tr>
                      <td className="py-1 text-slate-400 font-sans">Gravity mg (Down)</td>
                      <td className="py-1 text-right text-amber-300">{result.falling.mgN.toFixed(3)} N</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400 font-sans"><MathText text="Magnetic F_B (Up)" /></td>
                      <td className="py-1 text-right text-rose-300">{result.falling.fBrakeUpN.toFixed(3)} N</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400 font-sans">Net Force ΣF (Down)</td>
                      <td className="py-1 text-right text-sky-300">{result.falling.fNetDownN.toFixed(3)} N</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400 font-sans">Acceleration a(t)</td>
                      <td className="py-1 text-right text-cyan-300">{result.falling.aNowMs2.toFixed(2)} m/s²</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400 font-sans"><MathText text="Terminal Speed v_T" /></td>
                      <td className="py-1 text-right text-emerald-300 font-bold">{result.falling.vTerminalMs.toFixed(2)} m/s</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {params.mode === 'rotational_torque' && (
              <div className="rounded-xl bg-slate-900/70 border border-white/10 p-2.5 space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                  Rotational Magnetic Couple Table (EK 13.3.A.2)
                </div>
                <table className="w-full text-[11px] font-mono">
                  <tbody className="divide-y divide-white/10">
                    <tr>
                      <td className="py-1 text-slate-400 font-sans"><MathText text="Net Force Σ\vec{F}" /></td>
                      <td className="py-1 text-right text-slate-300">0.000 N (pure couple)</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400 font-sans"><MathText text="Side-Arm Force |F_arm|" /></td>
                      <td className="py-1 text-right text-rose-300">{result.rotational.armForceMagN.toFixed(3)} N</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400 font-sans"><MathText text="Braking Torque τ_B" /></td>
                      <td className="py-1 text-right text-amber-300">{result.rotational.torqueBrakeNm.toFixed(4)} N·m</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400 font-sans">Angular Accel. α(t)</td>
                      <td className="py-1 text-right text-cyan-300">{result.rotational.alphaNowRadS2.toFixed(2)} rad/s²</td>
                    </tr>
                    <tr>
                      <td className="py-1 text-slate-400 font-sans"><MathText text="K_rot + E_th ≡ K_rot,0" /></td>
                      <td className="py-1 text-right text-emerald-300">{result.rotational.kRot0J.toFixed(4)} J</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* ================= SKILL 2.B: CALCULATE WITH UNITS ================= */}
        {activeTab === '2B' && (
          <div className="space-y-3">
            <div className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
              Skill 2.B · Quantitative Computational Pathway
            </div>

            <div className="rounded-xl bg-slate-900/75 border border-sky-500/25 p-2.5 space-y-2.5">
              <p className="text-[11px] text-slate-200 leading-relaxed"><MathText text={calcDrill.prompt} /></p>
              <div className="space-y-1.5">
                {calcDrill.options.map((opt, idx) => {
                  const chosen = calcChoice === idx;
                  const isRight = idx === calcDrill.correctIdx;
                  const showState = calcChoice !== null;
                  return (
                    <button
                      key={opt}
                      onClick={() => setCalcChoice(idx)}
                      className={`w-full text-left rounded-lg px-2.5 py-1.5 text-[11px] border transition flex items-center justify-between ${
                        showState && isRight
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                          : showState && chosen && !isRight
                          ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                          : 'bg-[var(--surface-elevated)] border-white/10 text-slate-200 hover:border-sky-400/40'
                      }`}
                    >
                      <span><MathText text={opt} /></span>
                      {showState && isRight && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />}
                      {showState && chosen && !isRight && <XCircle className="w-3.5 h-3.5 text-rose-300 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {calcChoice !== null && (
                <div className="rounded-lg bg-[var(--surface-canvas)] border border-sky-500/20 p-2 space-y-1">
                  <div className="text-[10px] font-mono uppercase text-cyan-300">Step-by-Step Pathway</div>
                  {calcDrill.steps.map((line) => (
                    <div key={line} className="text-[10.5px] text-slate-300 leading-relaxed">
                      <MathText text={line} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= SKILL 2.D: FUNCTIONAL DEPENDENCE & SCALING ================= */}
        {activeTab === '2D' && (
          <div className="space-y-3">
            <div className="text-[10px] font-mono uppercase tracking-wider text-sky-300">
              Skill 2.D · Functional Dependence &amp; Scaling Factors
            </div>

            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'double_B', label: '2× B' },
                  { id: 'double_R', label: '2× R' },
                  { id: 'double_w', label: '2× w' },
                  { id: 'double_m', label: '2× m' },
                  { id: 'double_v0', label: '2× v₀' },
                ] as { id: ScalingChoice; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  onClick={() => setScalingChoice(item.id)}
                  className={`rounded-lg py-1.5 text-[10.5px] font-mono font-semibold border transition ${
                    scalingChoice === item.id
                      ? 'bg-sky-500/20 border-sky-400/50 text-sky-100'
                      : 'bg-[var(--surface-canvas)] border-white/10 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-slate-900/75 border border-sky-500/25 p-2.5 space-y-2">
              <div className="text-[11px] font-semibold text-amber-200">{scalingRows.title}</div>
              <table className="w-full text-[10.5px] font-mono">
                <tbody className="divide-y divide-white/10">
                  <tr>
                    <td className="py-1 text-slate-400">Induced EMF |ℰ| = Bwv</td>
                    <td className="py-1 text-right text-sky-300 font-bold">{scalingRows.emf}</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-400">Current I = Bwv / R</td>
                    <td className="py-1 text-right text-cyan-300 font-bold">{scalingRows.current}</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-400 font-sans"><MathText text="Force F_B = B²w²v / R" /></td>
                    <td className="py-1 text-right text-rose-300 font-bold">{scalingRows.force}</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-400 font-sans"><MathText text="Time Constant τ = mR/(B²w²)" /></td>
                    <td className="py-1 text-right text-amber-300 font-bold">{scalingRows.tau}</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-400 font-sans"><MathText text="Stopping Dist. x_max = mv₀R/(B²w²)" /></td>
                    <td className="py-1 text-right text-emerald-300 font-bold">{scalingRows.xMax}</td>
                  </tr>
                  <tr>
                    <td className="py-1 text-slate-400 font-sans"><MathText text="Terminal Speed v_T = mgR/(B²w²)" /></td>
                    <td className="py-1 text-right text-emerald-300 font-bold">{scalingRows.vTerm}</td>
                  </tr>
                </tbody>
              </table>
              <p className="text-[10.5px] text-sky-200/90 leading-relaxed bg-sky-950/50 border border-sky-500/20 rounded-lg p-2">
                <MathText text={scalingRows.reason} />
              </p>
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

            {SKILL_3B_QUESTIONS_133.map((q, qIdx) => {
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
                  <p className="text-[11px] text-slate-100 leading-relaxed"><MathText text={q.prompt} /></p>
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
                          <MathText text={ch} />
                        </button>
                      );
                    })}
                  </div>
                  {hasAnswered && (
                    <p className="text-[10.5px] text-sky-200/90 leading-relaxed bg-sky-950/50 border border-sky-500/20 rounded-lg p-2">
                      <MathText text={q.explanation} />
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
