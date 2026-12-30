'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useState } from 'react';
import {
  BookOpen,
  CircleDot,
  Flame,
  FlaskConical,
  Mountain,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_ROLLING65_PARAMS,
  MYSTERY_SPECIMENS,
  ROLLING_SHAPES,
  computeRolling65State,
  type MysterySpecimenId,
  type Rolling65Mode,
  type Rolling65Params,
  type RollingShapeId,
} from '@/lib/physics/rolling-6-5';
import { Rolling65Viewport } from './rolling65/Rolling65Viewport';
import { Rolling65AnalysisPanel } from './rolling65/Rolling65AnalysisPanel';

export interface Rolling65WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

const PURE_SHAPES: RollingShapeId[] = ['solid_sphere', 'solid_cylinder', 'hollow_sphere', 'thin_hoop'];
const RACE_SHAPES: RollingShapeId[] = ['sliding_block', 'solid_sphere', 'solid_cylinder', 'hollow_sphere', 'thin_hoop'];
const MYSTERY_IDS: MysterySpecimenId[] = ['specimen_alpha', 'specimen_beta', 'specimen_gamma'];

export function Rolling65Workbench({
  externalViewMode = '3d',
}: Rolling65WorkbenchProps) {
  const [params, setParams] = useState<Rolling65Params>(DEFAULT_ROLLING65_PARAMS);

  useSceneSnapshotBridge(
    'rolling65',
    () => ({ params }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetSimNonce, setResetSimNonce] = useState<number>(0);

  const result = useMemo(() => computeRolling65State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof Rolling65Params>(key: K, value: Rolling65Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<Rolling65Params>) => {
    setResetSimNonce((n) => n + 1);
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const handleReset = useCallback(() => {
    setParams(DEFAULT_ROLLING65_PARAMS);
    setResetSimNonce((n) => n + 1);
  }, []);

  const handleRecordPure = useCallback(() => {
    setParams((prev) => {
      const p = computeRolling65State(prev).pure;
      const next = [
        ...prev.recordedPurePoints.filter((pt) => Math.abs(pt.vCmMs - p.vCmMs) > 0.25),
        { vCmMs: p.vCmMs, omegaRadS: p.omegaRadS, kTotJ: p.kTotJ, shapeId: prev.pureShape },
      ].slice(-12);
      return { ...prev, recordedPurePoints: next };
    });
  }, []);

  const modeButtons: Array<{
    id: Rolling65Mode;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'pure_rolling_kinematics', label: 'Pure Roll', icon: <CircleDot className="w-3.5 h-3.5" /> },
    { id: 'incline_race_energy', label: 'Ramp Race', icon: <Mountain className="w-3.5 h-3.5" /> },
    { id: 'bowling_ball_slip', label: 'Slip → Roll', icon: <Flame className="w-3.5 h-3.5" /> },
    { id: 'unknown_shape_lab', label: 'Mystery c', icon: <FlaskConical className="w-3.5 h-3.5" /> },
  ];

  const liveProofText = useMemo(() => {
    if (params.mode === 'pure_rolling_kinematics') {
      const p = result.pure;
      return `v_cm = rω = ${p.vCmMs.toFixed(1)} m/s,  v_contact = 0  |  K_tot = K_trans (${p.kTransJ.toFixed(1)} J) + K_rot (${p.kRotJ.toFixed(1)} J) = ${p.kTotJ.toFixed(1)} J`;
    }
    if (params.mode === 'incline_race_energy') {
      const rc = result.race;
      return `${rc.winnerLabel}  |  a_A = ${rc.racerA.aCmMs2.toFixed(2)} m/s² vs. a_B = ${rc.racerB.aCmMs2.toFixed(2)} m/s²  (μ_min: ${rc.racerA.muMinNoSlip.toFixed(2)} / ${rc.racerB.muMinNoSlip.toFixed(2)})`;
    }
    if (params.mode === 'bowling_ball_slip') {
      const sl = result.slip;
      return `v_slip,0 = ${sl.vSlipInitMs.toFixed(1)} m/s  →  Pure Rolling at t = ${sl.tRollS.toFixed(2)} s (v_f = ${sl.vFinalMs.toFixed(2)} m/s)  |  Heat Lost = ${sl.energyDissipatedJ.toFixed(1)} J`;
    }
    const ul = result.unknownLab;
    return `Slope (v_f² / h) = ${ul.slopeVSqVsH.toFixed(2)} m/s²  ⇒  c = 2g/slope − 1 = ${ul.inferredFactorC.toFixed(2)}`;
  }, [params.mode, result]);

  const bottomInsight = useMemo(() => {
    if (params.mode === 'pure_rolling_kinematics') {
      const p = result.pure;
      return `EK 6.5.A.1 & 6.5.B.1–2: ${p.shape.label} splits K_tot = ${p.kTotJ.toFixed(1)} J into ${p.transFractionPct.toFixed(0)}% translational and ${p.rotFractionPct.toFixed(0)}% rotational. Because v_contact = 0, ideal static friction dissipates 0 J!`;
    }
    if (params.mode === 'incline_race_energy') {
      const rc = result.race;
      const anySlip = rc.racerA.isSlipping || rc.racerB.isSlipping;
      return anySlip
        ? `EK 6.5.C.1–2 Alert: Static friction μ_s = ${params.rampMuStatic.toFixed(2)} is below μ_min for at least one racer — it SLIPS down the ramp (a_cm > rα) and kinetic friction dissipates mechanical energy!`
        : `EK 6.5.B.2: Both racers roll cleanly without slipping (0 J dissipated). Smaller c = I/(mr²) wins the incline race regardless of mass or radius!`;
    }
    if (params.mode === 'bowling_ball_slip') {
      const sl = result.slip;
      if (sl.reversesDirection) {
        return `Backspin Reversal! Strong negative ω₀ makes v_f = ${sl.vFinalMs.toFixed(2)} m/s < 0 — kinetic friction stops forward motion and rolls the ball BACKWARD while dissipating ${sl.energyDissipatedJ.toFixed(1)} J!`;
      }
      return sl.regime === 'overspin_peelout'
        ? `EK 6.5.C.1–2 (Overspin): rω₀ > v₀ makes contact point slip backward, so kinetic friction pushes FORWARD (+x), speeding CM up to ${sl.vFinalMs.toFixed(2)} m/s while dissipating ${sl.energyDissipatedJ.toFixed(1)} J!`
        : `EK 6.5.C.1–2 (Forward Skid): While slipping, v_cm ≠ rω and f_k points backward dissipating ${sl.energyDissipatedJ.toFixed(1)} J (${sl.percentEnergyLost.toFixed(1)}%) — notice v_f = ${sl.vFinalMs.toFixed(2)} m/s is independent of μ_k!`;
    }
    const ul = result.unknownLab;
    return `Skill 3.A: Plotting photogate v_f² against release height h gives linear slope ${ul.slopeVSqVsH.toFixed(2)} m/s² → inferred geometry factor c = ${ul.inferredFactorC.toFixed(2)} (keep μ_s ≥ ${ul.muMinRequired.toFixed(2)} to avoid slip!).`;
  }, [params, result]);

  return (
    <div
      data-testid="rolling65-workbench"
      className="relative w-full h-screen overflow-hidden bg-[var(--surface-canvas)] text-emerald-50 select-none"
    >
      <Rolling65Viewport
        params={params}
        result={result}
        viewMode={externalViewMode}
        resetSimNonce={resetSimNonce}
      />

      {/* Top-Center Header */}
      <header className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/30 shadow-xl">
        <div className="flex items-center gap-2">
          <CircleDot className="w-4 h-4 text-emerald-400" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-emerald-300 whitespace-nowrap">
            Topic 6.5 • Rolling
          </span>
        </div>
        <div className="h-4 w-px bg-emerald-500/25" />
        <MathFormula formulaKey="sim-rolling65-header" className="text-emerald-100 text-xs" />
        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/25 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-3 h-3" />
          <span>CED 6.5</span>
        </button>
      </header>

      {/* Live Proof Strip */}
      <div className="fixed top-[110px] left-1/2 -translate-x-1/2 z-20 px-3.5 py-1 rounded-lg bg-[var(--surface-elevated)]/95 border border-emerald-400/35 shadow-lg text-[11px] font-mono font-semibold text-emerald-300 whitespace-nowrap">
        {liveProofText}
      </div>

      {/* Left Controls Dock */}
      <aside
        aria-label="Topic 6.5 Rolling Controls"
        className="fixed left-4 top-[68px] bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
      >
        <div className="px-3.5 py-2.5 border-b border-emerald-500/20 bg-[var(--surface-elevated)] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <CircleDot className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Rolling Motion Lab
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => updateParam('isPlaying', !params.isPlaying)}
              title={params.isPlaying ? 'Pause' : 'Play'}
              className="p-1.5 rounded-md bg-[var(--surface-canvas)] hover:bg-emerald-950/60 border border-emerald-500/25 text-emerald-300"
            >
              {params.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Reset lab & camera"
              className="p-1.5 rounded-md bg-[var(--surface-canvas)] hover:bg-emerald-950/60 border border-emerald-500/25 text-emerald-200"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 4 Interactive Mode Tabs */}
        <div className="p-2.5 border-b border-emerald-500/20 bg-[var(--surface-elevated)]">
          <div className="grid grid-cols-2 gap-1.5">
            {modeButtons.map((btn) => {
              const active = params.mode === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => {
                    setResetSimNonce((n) => n + 1);
                    updateParam('mode', btn.id);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors ${
                    active
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-50 shadow-inner'
                      : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75 hover:border-emerald-400/45 hover:text-emerald-50'
                  }`}
                >
                  {btn.icon}
                  <span>{btn.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Mode Controls */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3 custom-scrollbar text-xs">
          {/* MODE 1: Pure Rolling Kinematics */}
          {params.mode === 'pure_rolling_kinematics' && (
            <>
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Rolling Object Geometry</div>
                <div className="grid grid-cols-2 gap-1">
                  {PURE_SHAPES.map((sid) => {
                    const spec = ROLLING_SHAPES[sid];
                    return (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => updateParam('pureShape', sid)}
                        className={`p-1.5 rounded-lg border text-left transition-colors ${
                          params.pureShape === sid
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                            : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                        }`}
                      >
                        <div className="text-[10.5px] font-bold">{spec.shortLabel}</div>
                        <div className="text-[9px] font-mono text-amber-300">{spec.formulaText}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>CM Speed v_cm</span>
                  <span className="font-mono text-sky-300 font-bold">{params.pureVCmMs.toFixed(1)} m/s</span>
                </div>
                <input type="range" min={1} max={12} step={0.5} value={params.pureVCmMs} onChange={(e) => updateParam('pureVCmMs', Number(e.target.value))} className="w-full accent-sky-400" />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10.5px]"><span>Radius r</span><span className="font-mono text-amber-300">{params.pureRadiusM.toFixed(2)} m</span></div>
                  <input type="range" min={0.2} max={1.2} step={0.05} value={params.pureRadiusM} onChange={(e) => updateParam('pureRadiusM', Number(e.target.value))} className="w-full accent-amber-400" />
                </div>
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10.5px]"><span>Mass m</span><span className="font-mono text-emerald-300">{params.pureMassKg.toFixed(1)} kg</span></div>
                  <input type="range" min={0.5} max={8.0} step={0.5} value={params.pureMassKg} onChange={(e) => updateParam('pureMassKg', Number(e.target.value))} className="w-full accent-emerald-400" />
                </div>
              </div>

              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={handleRecordPure}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-[11px] font-bold text-emerald-200"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Plot Point ({params.recordedPurePoints.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateParam('recordedPurePoints', [])}
                  disabled={params.recordedPurePoints.length === 0}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/25 text-slate-300 disabled:opacity-40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          )}

          {/* MODE 2: Incline Rolling Race */}
          {params.mode === 'incline_race_energy' && (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-emerald-300">Lane A Shape</div>
                  <select
                    value={params.raceShapeA}
                    onChange={(e) => updateParam('raceShapeA', e.target.value as RollingShapeId)}
                    className="w-full rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/30 px-2 py-1.5 text-[10.5px] text-emerald-100"
                  >
                    {RACE_SHAPES.map((s) => (
                      <option key={s} value={s}>{ROLLING_SHAPES[s].shortLabel}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <div className="text-[10px] font-bold text-amber-300">Lane B Shape</div>
                  <select
                    value={params.raceShapeB}
                    onChange={(e) => updateParam('raceShapeB', e.target.value as RollingShapeId)}
                    className="w-full rounded-lg bg-[var(--surface-canvas)] border border-amber-500/30 px-2 py-1.5 text-[10.5px] text-amber-100"
                  >
                    {RACE_SHAPES.map((s) => (
                      <option key={s} value={s}>{ROLLING_SHAPES[s].shortLabel}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between"><span>Ramp Angle θ</span><span className="font-mono text-sky-300 font-bold">{params.rampAngleDeg}°</span></div>
                <input type="range" min={8} max={45} step={1} value={params.rampAngleDeg} onChange={(e) => updateParam('rampAngleDeg', Number(e.target.value))} className="w-full accent-sky-400" />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between"><span>Vertical Drop Height h</span><span className="font-mono text-emerald-300 font-bold">{params.rampHeightM.toFixed(1)} m</span></div>
                <input type="range" min={0.5} max={5.0} step={0.25} value={params.rampHeightM} onChange={(e) => updateParam('rampHeightM', Number(e.target.value))} className="w-full accent-emerald-400" />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Static Friction μ_s</span>
                  <span className={`font-mono font-bold ${result.race.racerA.isSlipping || result.race.racerB.isSlipping ? 'text-rose-300' : 'text-amber-300'}`}>
                    {params.rampMuStatic.toFixed(2)}
                  </span>
                </div>
                <input type="range" min={0.05} max={0.8} step={0.05} value={params.rampMuStatic} onChange={(e) => updateParam('rampMuStatic', Number(e.target.value))} className="w-full accent-amber-400" />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10.5px]"><span>Mass m</span><span className="font-mono text-slate-300">{params.rampMassKg} kg</span></div>
                  <input type="range" min={1} max={8} step={0.5} value={params.rampMassKg} onChange={(e) => updateParam('rampMassKg', Number(e.target.value))} className="w-full accent-emerald-400" />
                </div>
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10.5px]"><span>Radius r</span><span className="font-mono text-slate-300">{params.rampRadiusM.toFixed(2)} m</span></div>
                  <input type="range" min={0.2} max={0.8} step={0.05} value={params.rampRadiusM} onChange={(e) => updateParam('rampRadiusM', Number(e.target.value))} className="w-full accent-sky-400" />
                </div>
              </div>
            </>
          )}

          {/* MODE 3: Bowling Ball Slip -> Pure Roll */}
          {params.mode === 'bowling_ball_slip' && (
            <>
              <div className="grid grid-cols-2 gap-1">
                {PURE_SHAPES.map((sid) => (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => updateParam('slipShape', sid)}
                    className={`p-1.5 rounded-lg border text-left ${
                      params.slipShape === sid
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                    }`}
                  >
                    <div className="text-[10.5px] font-bold">{ROLLING_SHAPES[sid].shortLabel}</div>
                    <div className="text-[9px] font-mono text-amber-300">c = {ROLLING_SHAPES[sid].factorC.toFixed(2)}</div>
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <div className="flex justify-between"><span>Launch Speed v₀</span><span className="font-mono text-amber-300 font-bold">{params.slipV0Ms.toFixed(1)} m/s</span></div>
                <input type="range" min={2} max={14} step={0.5} value={params.slipV0Ms} onChange={(e) => updateParam('slipV0Ms', Number(e.target.value))} className="w-full accent-amber-400" />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Initial Spin ω₀</span>
                  <span className="font-mono text-sky-300 font-bold">{params.slipOmega0RadS.toFixed(0)} rad/s (rω₀={result.slip.rOmega0Ms.toFixed(1)})</span>
                </div>
                <input type="range" min={-50} max={50} step={2} value={params.slipOmega0RadS} onChange={(e) => updateParam('slipOmega0RadS', Number(e.target.value))} className="w-full accent-sky-400" />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between"><span>Kinetic Friction μ_k</span><span className="font-mono text-rose-300 font-bold">{params.slipMuKinetic.toFixed(2)}</span></div>
                <input type="range" min={0.05} max={0.6} step={0.05} value={params.slipMuKinetic} onChange={(e) => updateParam('slipMuKinetic', Number(e.target.value))} className="w-full accent-rose-400" />
              </div>

              <div className="grid grid-cols-3 gap-1">
                <button type="button" onClick={() => handleApplyPreset({ slipV0Ms: 7, slipOmega0RadS: 0 })} className="py-1 rounded bg-[var(--surface-canvas)] border border-emerald-500/25 text-[9.5px] font-bold text-amber-300">No Spin</button>
                <button type="button" onClick={() => handleApplyPreset({ slipV0Ms: 4, slipOmega0RadS: -45 })} className="py-1 rounded bg-[var(--surface-canvas)] border border-rose-500/35 text-[9.5px] font-bold text-rose-300">Backspin</button>
                <button type="button" onClick={() => handleApplyPreset({ slipV0Ms: 3, slipOmega0RadS: 36 })} className="py-1 rounded bg-[var(--surface-canvas)] border border-sky-500/35 text-[9.5px] font-bold text-sky-300">Overspin</button>
              </div>
            </>
          )}

          {/* MODE 4: Unknown Shape Procedure Lab */}
          {params.mode === 'unknown_shape_lab' && (
            <>
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Select Sealed Mystery Specimen</div>
                {MYSTERY_IDS.map((mid) => (
                  <button
                    key={mid}
                    type="button"
                    onClick={() => updateParam('mysteryId', mid)}
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-left text-[10.5px] font-bold ${
                      params.mysteryId === mid
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'
                    }`}
                  >
                    {MYSTERY_SPECIMENS[mid].label}
                  </button>
                ))}
              </div>

              <div className="space-y-1">
                <div className="flex justify-between"><span>Release Height h</span><span className="font-mono text-sky-300 font-bold">{params.mysteryHeightM.toFixed(1)} m</span></div>
                <input type="range" min={0.5} max={3.0} step={0.5} value={params.mysteryHeightM} onChange={(e) => updateParam('mysteryHeightM', Number(e.target.value))} className="w-full accent-sky-400" />
              </div>

              <button
                type="button"
                onClick={() => updateParam('revealMysteryIdentity', !params.revealMysteryIdentity)}
                className="w-full py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-[11px] font-bold text-amber-200"
              >
                {params.revealMysteryIdentity
                  ? `Revealed: ${result.unknownLab.specimen.identityReveal}`
                  : 'Reveal Internal Mass Distribution'}
              </button>
            </>
          )}

          {/* Visual Overlay Toggles */}
          <div className="pt-1 border-t border-emerald-500/20">
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-1.5">3D Visual Overlays</div>
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" onClick={() => updateParam('showVelocityVectors', !params.showVelocityVectors)} className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold ${params.showVelocityVectors ? 'bg-sky-500/20 border-sky-400 text-sky-100' : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'}`}>v Vectors</button>
              <button type="button" onClick={() => updateParam('showCycloidTrail', !params.showCycloidTrail)} className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold ${params.showCycloidTrail ? 'bg-amber-500/20 border-amber-400 text-amber-100' : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'}`}>Cycloid Path</button>
              <button type="button" onClick={() => updateParam('showEnergyBars', !params.showEnergyBars)} className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold ${params.showEnergyBars ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100' : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'}`}>Energy Bars</button>
              <button type="button" onClick={() => updateParam('showLabels', !params.showLabels)} className={`py-1.5 px-2 rounded-md border text-[10.5px] font-bold ${params.showLabels ? 'bg-violet-500/20 border-violet-400 text-violet-100' : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-slate-400'}`}>3D Labels</button>
            </div>
          </div>
        </div>
      </aside>

      {/* Right AP Skills Panel (1.B, 2.A, 2.D, 3.A, 3.B) */}
      <Rolling65AnalysisPanel
        params={params}
        result={result}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Key Insight Bar */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[660px] w-[calc(100%-690px)] min-w-[340px] px-4 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-xl text-[11.5px] text-emerald-100 leading-snug text-center">
        {bottomInsight}
      </div>

      {/* AP Physics C: Mechanics CED Topic 6.5 Course Framework Modal */}
      {showCedModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="AP Physics C Mechanics Topic 6.5 Course Requirements"
        >
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-[var(--surface-elevated)] border border-emerald-500/35 shadow-2xl overflow-hidden text-emerald-50">
            <div className="px-5 py-3.5 border-b border-emerald-500/25 bg-[var(--surface-elevated)] flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  AP Physics C: Mechanics · Unit 6 · Page 117
                </div>
                <h2 className="text-base font-extrabold text-white">Topic 6.5: Rolling</h2>
              </div>
              <button type="button" onClick={() => setShowCedModal(false)} className="p-1.5 rounded-lg bg-[var(--surface-canvas)] hover:bg-emerald-950 border border-emerald-500/30 text-emerald-200" aria-label="Close CED 6.5 modal">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs leading-relaxed">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-emerald-950/45 border border-emerald-500/30 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-1">LO 6.5.A</div>
                  <p className="font-semibold">Describe the kinetic energy of a system that has translational and rotational motion.</p>
                </div>
                <div className="rounded-xl bg-sky-950/40 border border-sky-500/30 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-1">LO 6.5.B</div>
                  <p className="font-semibold">Describe the motion of a system that is rolling without slipping.</p>
                </div>
                <div className="rounded-xl bg-amber-950/35 border border-amber-500/30 p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-1">LO 6.5.C</div>
                  <p className="font-semibold">Describe the motion of a system that is rolling while slipping.</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Essential Knowledge</div>
                <ul className="space-y-1.5 text-slate-200 list-disc pl-4">
                  <li><strong>6.5.A.1:</strong> Total kinetic energy is the sum of translational and rotational kinetic energies: <strong>K_tot = K_trans + K_rot</strong>.</li>
                  <li><strong>6.5.B.1:</strong> Rolling without slipping obeys <strong>Δx_cm = r Δθ</strong>, <strong>v_cm = r ω</strong>, and <strong>a_cm = r α</strong>.</li>
                  <li><strong>6.5.B.2:</strong> For ideal cases, rolling without slipping implies the frictional force does <strong>not</strong> dissipate any energy from the rolling system.</li>
                  <li><strong>6.5.C.1:</strong> When slipping, center-of-mass motion and rotational motion cannot be directly related.</li>
                  <li><strong>6.5.C.2:</strong> When slipping relative to a surface, the point of application of kinetic friction moves relative to the surface, so kinetic friction <strong>will dissipate energy</strong> from the system.</li>
                </ul>
              </div>

              <div className="rounded-xl bg-orange-950/35 border border-orange-500/35 p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-orange-300 mb-1">Boundary Statement</div>
                <p className="text-slate-200">Rolling friction is beyond the scope of AP Physics C: Mechanics.</p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                <div className="rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 p-2"><strong className="text-emerald-300">1.B:</strong> Quantitative graphs &amp; data.</div>
                <div className="rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 p-2"><strong className="text-emerald-300">2.A:</strong> Derive symbolic expressions.</div>
                <div className="rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 p-2"><strong className="text-emerald-300">2.D:</strong> Predict functional scaling.</div>
                <div className="rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 p-2"><strong className="text-emerald-300">3.A:</strong> Experimental procedures.</div>
                <div className="rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 p-2"><strong className="text-emerald-300">3.B:</strong> Apply law/model to claim.</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
