'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  BookOpen,
  X,
  Plus,
  Eye,
  Compass,
  AreaChart,
  Route,
  Orbit,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_WORK_32_PARAMS,
  INITIAL_WORK_TRIALS_32,
  PathChoice32,
  VariableForceProfile,
  Work32Mode,
  Work32Params,
  WorkTrialPoint32,
  evaluateWork32,
} from '@/lib/physics/work-3-2';
import { Work32Viewport } from './work32/Work32Viewport';
import { Work32AnalysisPanel, Work32Tab } from './work32/Work32AnalysisPanel';

interface Work32WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onToast?: (msg: string) => void;
}

export const Work32Workbench: React.FC<Work32WorkbenchProps> = ({
  externalViewMode = '3d',
  onToast,
}) => {
  const [params, setParams] = useState<Work32Params>(DEFAULT_WORK_32_PARAMS);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<Work32Tab>('1C');
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [trials, setTrials] = useState<WorkTrialPoint32[]>(INITIAL_WORK_TRIALS_32);

  useSceneSnapshotBridge(
    'work32',
    () => ({ params, isPlaying, activeTab, trials }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
      if (typeof saved.isPlaying === 'boolean') setIsPlaying(saved.isPlaying);
      if (typeof saved.activeTab === 'string') setActiveTab(() => saved.activeTab as typeof activeTab);
      if (Array.isArray(saved.trials)) setTrials(() => saved.trials as typeof trials);
    }
  );

  const evaluation = useMemo(() => evaluateWork32(params), [params]);

  // Smooth real-time animation loop across all 4 Topic 3.2 apparatuses
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      setParams(prev => {
        if (prev.mode === 'dot_product') {
          let next = prev.trackProgress + dt * 0.24;
          if (next > 1) next = 0;
          return { ...prev, trackProgress: next };
        }
        if (prev.mode === 'variable_force') {
          let next = prev.varProgress + dt * 0.22;
          if (next > 1) next = 0;
          return { ...prev, varProgress: next };
        }
        if (prev.mode === 'conservative_paths') {
          const speedFactor = prev.closedLoop ? 0.14 : 0.2;
          let next = prev.pathProgress + dt * speedFactor;
          if (next > 1) next = 0;
          return { ...prev, pathProgress: next };
        }
        // perpendicular_work: cycle 0..4s smoothly
        let nextT = prev.circTimeS + dt * 0.85;
        if (nextT > 4.0) nextT = 0;
        return { ...prev, circTimeS: nextT };
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const handleModeChange = (mode: Work32Mode) => {
    setParams(prev => {
      if (mode === 'dot_product') {
        return {
          ...prev,
          mode,
          massKg: 2.0,
          appliedForceN: 24.0,
          forceAngleDeg: 35,
          displacementM: 6.0,
          initialSpeedMs: 2.0,
          muK: 0.15,
          trackProgress: 0.55,
        };
      }
      if (mode === 'variable_force') {
        return {
          ...prev,
          mode,
          forceProfile: 'spring',
          profileScale: 12.0,
          profileSlope: 4.0,
          startXM: 0.0,
          endXM: 4.0,
          riemannSlices: 16,
          varProgress: 0.65,
          deformableSystem: false,
        };
      }
      if (mode === 'conservative_paths') {
        return {
          ...prev,
          mode,
          pathMassKg: 2.0,
          pathHorizontalM: 6.0,
          pathHeightM: 3.0,
          pathMuK: 0.25,
          activePath: 'direct',
          closedLoop: false,
          pathProgress: 0.5,
        };
      }
      return {
        ...prev,
        mode: 'perpendicular_work',
        circMassKg: 2.0,
        circRadiusM: 2.5,
        circInitSpeedMs: 4.0,
        tangentialForceN: 0.0,
        circTimeS: 1.2,
      };
    });
  };

  const handleReset = () => {
    handleModeChange(params.mode);
  };

  const handleApplyPreset = (preset: Partial<Work32Params>) => {
    setParams(prev => ({
      ...prev,
      ...preset,
      trackProgress: 0.65,
      varProgress: 0.7,
      pathProgress: preset.closedLoop ? 0.82 : 0.6,
      circTimeS: 1.5,
    }));
    onToast?.('Applied 3.B verification scenario to 3D Lab');
  };

  const handlePlotCurrentTrial = () => {
    let tr: WorkTrialPoint32;
    if (params.mode === 'dot_product') {
      const d = evaluation.dot;
      tr = {
        id: `w32-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        mode: 'dot_product',
        label: `θ=${d.angleDeg.toFixed(0)}°, W=${d.workAppliedTotalJ.toFixed(0)}J`,
        xPrimary: d.currentDistM,
        yPrimary: d.fParallelN,
        xSecondary: d.angleDeg,
        ySecondary: d.workAppliedTotalJ,
        xTertiary: d.currentDistM,
        yTertiary: d.kCurrentJ,
      };
    } else if (params.mode === 'variable_force') {
      const v = evaluation.variable;
      tr = {
        id: `w32-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        mode: 'variable_force',
        label: `x=${v.currentXM.toFixed(1)}m, W=${v.exactWorkNowJ.toFixed(0)}J`,
        xPrimary: v.currentXM,
        yPrimary: v.currentForceN,
        xSecondary: v.currentXM,
        ySecondary: v.exactWorkNowJ,
        xTertiary: params.riemannSlices,
        yTertiary: v.riemannErrorJ,
      };
    } else if (params.mode === 'conservative_paths') {
      const c = evaluation.paths;
      const currS = params.pathProgress * c.active.effectiveLengthM;
      tr = {
        id: `w32-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        mode: 'conservative_paths',
        label: `${c.activePath}, Wg=${c.currentWorkGravityJ.toFixed(0)}J`,
        xPrimary: currS,
        yPrimary: c.currentWorkGravityJ,
        xSecondary: c.muK,
        ySecondary: c.active.thermalLossJ,
        xTertiary: params.pathProgress * 100,
        yTertiary: c.currentPoint.y,
      };
    } else {
      const r = evaluation.perp;
      tr = {
        id: `w32-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        mode: 'perpendicular_work',
        label: `t=${r.elapsedTimeS.toFixed(1)}s, K=${r.kCurrentJ.toFixed(0)}J`,
        xPrimary: r.elapsedTimeS,
        yPrimary: r.kCurrentJ,
        xSecondary: r.arcLengthM,
        ySecondary: r.workParallelJ,
        xTertiary: r.currentSpeedMs,
        yTertiary: r.centripetalForceN,
      };
    }

    setTrials(prev => [...prev, tr]);
    setActiveTab('1C');
    onToast?.(`Plotted ${tr.label} onto 1.C graph`);
  };

  const handleClearTrials = () => {
    setTrials(prev => prev.filter(tr => tr.mode !== params.mode));
  };

  const modeButtons: Array<{ id: Work32Mode; label: string; icon: React.ReactNode }> = [
    { id: 'dot_product', label: 'Dot Product', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'variable_force', label: 'Variable ∫F·dr', icon: <AreaChart className="w-3.5 h-3.5" /> },
    { id: 'conservative_paths', label: 'Path Lab', icon: <Route className="w-3.5 h-3.5" /> },
    { id: 'perpendicular_work', label: 'F⊥ Circular', icon: <Orbit className="w-3.5 h-3.5" /> },
  ];

  const d = evaluation.dot;
  const v = evaluation.variable;
  const c = evaluation.paths;
  const r = evaluation.perp;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)] select-none">
      {/* Full-Bleed Three.js 3D/2D Viewport */}
      <Work32Viewport
        params={params}
        evaluation={evaluation}
        viewMode={externalViewMode}
      />

      {/* Top-Center AP Curriculum Badge */}
      <div className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-2xl bg-[var(--surface-elevated)]/92 border border-emerald-500/30 shadow-xl">
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400">
          3.2 Work
        </span>
        <span className="text-slate-600">·</span>
        <MathFormula formulaKey="sim-work32-int" className="text-emerald-200 text-xs" />
        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="ml-1 px-2.5 py-0.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-300 text-[10px] font-mono font-bold flex items-center gap-1 transition cursor-pointer"
        >
          <BookOpen className="w-3 h-3" />
          <span>CED 3.2</span>
        </button>
      </div>

      {/* Left Floating Controls Dock */}
      <aside className="fixed left-3 top-[68px] z-20 w-[304px] max-h-[calc(100vh-146px)] bg-[var(--surface-elevated)]/92 border border-emerald-500/25 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-200">
        <div className="px-3.5 py-2.5 border-b border-emerald-500/20 bg-emerald-950/30 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
              Work &amp; Energy Transfer
            </div>
            <div className="text-[11px] text-slate-300 font-semibold">
              Dot Product, ∫F·dr &amp; Conservative Paths
            </div>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
            {externalViewMode.toUpperCase()}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
          {/* 2x2 Mode Selector */}
          <div className="grid grid-cols-2 gap-1.5">
            {modeButtons.map(mb => (
              <button
                key={mb.id}
                type="button"
                onClick={() => handleModeChange(mb.id)}
                className={`px-2.5 py-2 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  params.mode === mb.id
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md font-bold'
                    : 'bg-slate-950/80 border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                {mb.icon}
                <span className="truncate">{mb.label}</span>
              </button>
            ))}
          </div>

          {/* Playback & Plot Action Row */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsPlaying(p => !p)}
              className={`flex-1 py-1.5 px-2.5 rounded-xl font-bold text-[11px] flex items-center justify-center gap-1.5 transition cursor-pointer ${
                isPlaying
                  ? 'bg-amber-500/20 border border-amber-400/40 text-amber-200 hover:bg-amber-500/30'
                  : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
              }`}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="py-1.5 px-2.5 rounded-xl bg-slate-950/80 border border-white/10 hover:bg-white/10 text-slate-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={handlePlotCurrentTrial}
              className="py-1.5 px-2.5 rounded-xl bg-sky-500/20 border border-sky-400/40 hover:bg-sky-500/30 text-sky-300 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Plot</span>
            </button>
          </div>

          {/* ============================================================== */}
          {/* MODE 1 CONTROLS: DOT PRODUCT & WORK-ENERGY THEOREM             */}
          {/* ============================================================== */}
          {params.mode === 'dot_product' && (
            <div className="space-y-2.5 p-2.5 rounded-xl bg-slate-950/75 border border-white/10">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">Applied Force (F)</span>
                  <span className="font-mono font-bold text-amber-300">
                    {params.appliedForceN.toFixed(0)} N
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={45}
                  step={1}
                  value={params.appliedForceN}
                  onChange={e =>
                    setParams(p => ({ ...p, appliedForceN: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">Force Angle (θ)</span>
                  <span className="font-mono font-bold text-emerald-300">
                    {params.forceAngleDeg.toFixed(0)}° ({d.workSignLabel})
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={180}
                  step={5}
                  value={params.forceAngleDeg}
                  onChange={e =>
                    setParams(p => ({ ...p, forceAngleDeg: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-emerald-400 cursor-pointer"
                />
                <div className="grid grid-cols-4 gap-1 pt-0.5">
                  {[0, 60, 90, 150].map(deg => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => setParams(p => ({ ...p, forceAngleDeg: deg }))}
                      className="py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-slate-300 cursor-pointer"
                    >
                      {deg}°
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">Displacement (d)</span>
                  <span className="font-mono font-bold text-sky-300">
                    {params.displacementM.toFixed(1)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={10}
                  step={0.5}
                  value={params.displacementM}
                  onChange={e =>
                    setParams(p => ({ ...p, displacementM: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-sky-400 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-slate-400">Mass m</span>
                    <span className="font-mono text-white">{params.massKg.toFixed(1)}kg</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={8}
                    step={0.5}
                    value={params.massKg}
                    onChange={e =>
                      setParams(p => ({ ...p, massKg: parseFloat(e.target.value) }))
                    }
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-slate-400">Friction μ_k</span>
                    <span className="font-mono text-rose-300">{params.muK.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.5}
                    step={0.05}
                    value={params.muK}
                    onChange={e =>
                      setParams(p => ({ ...p, muK: parseFloat(e.target.value) }))
                    }
                    className="w-full accent-rose-400 cursor-pointer"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[10.5px]">
                  <span className="text-slate-400">Initial Speed (v₀)</span>
                  <span className="font-mono text-sky-300">{params.initialSpeedMs.toFixed(1)} m/s</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={0.5}
                  value={params.initialSpeedMs}
                  onChange={e =>
                    setParams(p => ({ ...p, initialSpeedMs: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-sky-400 cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* MODE 2 CONTROLS: VARIABLE FORCE INTEGRAL                       */}
          {/* ============================================================== */}
          {params.mode === 'variable_force' && (
            <div className="space-y-2.5 p-2.5 rounded-xl bg-slate-950/75 border border-white/10">
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase text-slate-400">
                  Variable Force Law F∥(x) (3.2.A.3)
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {(
                    [
                      { id: 'spring', label: 'Spring −kx' },
                      { id: 'linear_ramp', label: 'Ramp F₀+αx' },
                      { id: 'quadratic', label: 'Curve cx²' },
                      { id: 'sign_flip', label: 'Sign-Flip cos' },
                    ] as Array<{ id: VariableForceProfile; label: string }>
                  ).map(fp => (
                    <button
                      key={fp.id}
                      type="button"
                      onClick={() => setParams(p => ({ ...p, forceProfile: fp.id }))}
                      className={`py-1.5 px-1.5 rounded-lg border text-[10px] font-mono cursor-pointer ${
                        params.forceProfile === fp.id
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 font-bold'
                          : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {fp.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">
                    {params.forceProfile === 'spring' ? 'Spring Constant k' : 'Force Scale'}
                  </span>
                  <span className="font-mono font-bold text-emerald-300">
                    {params.profileScale.toFixed(0)} {params.forceProfile === 'spring' ? 'N/m' : 'N'}
                  </span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={24}
                  step={2}
                  value={params.profileScale}
                  onChange={e =>
                    setParams(p => ({ ...p, profileScale: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-emerald-400 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-slate-400">Lower a</span>
                    <span className="font-mono text-sky-300">{params.startXM.toFixed(1)}m</span>
                  </div>
                  <input
                    type="range"
                    min={-2}
                    max={2}
                    step={0.5}
                    value={params.startXM}
                    onChange={e =>
                      setParams(p => ({ ...p, startXM: parseFloat(e.target.value) }))
                    }
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-slate-400">Upper b</span>
                    <span className="font-mono text-amber-300">{params.endXM.toFixed(1)}m</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={4.5}
                    step={0.5}
                    value={params.endXM}
                    onChange={e =>
                      setParams(p => ({ ...p, endXM: parseFloat(e.target.value) }))
                    }
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">Riemann Slices (N)</span>
                  <span className="font-mono font-bold text-sky-300">
                    N = {params.riemannSlices} (Err {v.riemannErrorJ.toFixed(2)} J)
                  </span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={40}
                  step={2}
                  value={params.riemannSlices}
                  onChange={e =>
                    setParams(p => ({ ...p, riemannSlices: parseInt(e.target.value, 10) }))
                  }
                  className="w-full accent-sky-400 cursor-pointer"
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  setParams(p => ({ ...p, deformableSystem: !p.deformableSystem }))
                }
                className={`w-full py-1.5 px-2.5 rounded-xl border text-[10.5px] font-semibold transition cursor-pointer ${
                  params.deformableSystem
                    ? 'bg-amber-500/25 border-amber-400/50 text-amber-200'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                {params.deformableSystem
                  ? 'System Model: Deformable (d_app ≠ d_cm)'
                  : 'Object Model: Rigid (d_app = d_cm → ΔK)'}
              </button>
            </div>
          )}

          {/* ============================================================== */}
          {/* MODE 3 CONTROLS: CONSERVATIVE VS NONCONSERVATIVE PATHS         */}
          {/* ============================================================== */}
          {params.mode === 'conservative_paths' && (
            <div className="space-y-2.5 p-2.5 rounded-xl bg-slate-950/75 border border-white/10">
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase text-slate-400">
                  Select 3D Route A → B (3.2.A.1.i–iv)
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'direct', label: 'P1 Direct' },
                      { id: 'stepped', label: 'P2 Terrace' },
                      { id: 'detour', label: 'P3 Arc' },
                    ] as Array<{ id: PathChoice32; label: string }>
                  ).map(pathBtn => (
                    <button
                      key={pathBtn.id}
                      type="button"
                      onClick={() =>
                        setParams(p => ({ ...p, activePath: pathBtn.id, pathProgress: 0.45 }))
                      }
                      className={`py-1.5 rounded-lg border text-[10px] font-mono cursor-pointer ${
                        params.activePath === pathBtn.id
                          ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200 font-bold'
                          : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {pathBtn.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setParams(p => ({ ...p, closedLoop: !p.closedLoop, pathProgress: 0.05 }))
                }
                className={`w-full py-1.5 px-2.5 rounded-xl border text-[10.5px] font-bold transition cursor-pointer ${
                  params.closedLoop
                    ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                {params.closedLoop
                  ? 'Closed Loop A→B→A: ON (W_g = 0 J)'
                  : 'Enable Closed Loop A→B→A (3.2.A.1.ii)'}
              </button>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">Elevation Δy (H)</span>
                  <span className="font-mono font-bold text-emerald-300">
                    {params.pathHeightM.toFixed(1)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={1.5}
                  max={4.5}
                  step={0.5}
                  value={params.pathHeightM}
                  onChange={e =>
                    setParams(p => ({ ...p, pathHeightM: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-emerald-400 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-slate-400">Mass m</span>
                    <span className="font-mono text-white">{params.pathMassKg.toFixed(1)}kg</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={6}
                    step={0.5}
                    value={params.pathMassKg}
                    onChange={e =>
                      setParams(p => ({ ...p, pathMassKg: parseFloat(e.target.value) }))
                    }
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[10.5px]">
                    <span className="text-slate-400">Friction μ_k</span>
                    <span className="font-mono text-rose-300">{params.pathMuK.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.6}
                    step={0.05}
                    value={params.pathMuK}
                    onChange={e =>
                      setParams(p => ({ ...p, pathMuK: parseFloat(e.target.value) }))
                    }
                    className="w-full accent-rose-400 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* MODE 4 CONTROLS: PERPENDICULAR FORCE & CIRCULAR ARENA          */}
          {/* ============================================================== */}
          {params.mode === 'perpendicular_work' && (
            <div className="space-y-2.5 p-2.5 rounded-xl bg-slate-950/75 border border-white/10">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">Initial Speed (v₀)</span>
                  <span className="font-mono font-bold text-sky-300">
                    {params.circInitSpeedMs.toFixed(1)} m/s
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={8}
                  step={0.5}
                  value={params.circInitSpeedMs}
                  onChange={e =>
                    setParams(p => ({ ...p, circInitSpeedMs: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-sky-400 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">Orbit Radius (R)</span>
                  <span className="font-mono font-bold text-emerald-300">
                    {params.circRadiusM.toFixed(1)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={1.5}
                  max={3.5}
                  step={0.25}
                  value={params.circRadiusM}
                  onChange={e =>
                    setParams(p => ({ ...p, circRadiusM: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-emerald-400 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">Tangential Thruster F∥</span>
                  <span
                    className={`font-mono font-bold ${
                      params.tangentialForceN > 0.05
                        ? 'text-emerald-300'
                        : params.tangentialForceN < -0.05
                        ? 'text-rose-300'
                        : 'text-amber-300'
                    }`}
                  >
                    {params.tangentialForceN >= 0 ? '+' : ''}
                    {params.tangentialForceN.toFixed(1)} N
                  </span>
                </div>
                <input
                  type="range"
                  min={-6}
                  max={6}
                  step={0.5}
                  value={params.tangentialForceN}
                  onChange={e =>
                    setParams(p => ({
                      ...p,
                      tangentialForceN: parseFloat(e.target.value),
                      circTimeS: 0.4,
                    }))
                  }
                  className="w-full accent-amber-400 cursor-pointer"
                />
                <div className="grid grid-cols-3 gap-1 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setParams(p => ({ ...p, tangentialForceN: 0 }))}
                    className="py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-amber-300 cursor-pointer"
                  >
                    F∥ = 0 (UCM)
                  </button>
                  <button
                    type="button"
                    onClick={() => setParams(p => ({ ...p, tangentialForceN: 3, circTimeS: 0.3 }))}
                    className="py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-emerald-300 cursor-pointer"
                  >
                    Boost +3N
                  </button>
                  <button
                    type="button"
                    onClick={() => setParams(p => ({ ...p, tangentialForceN: -3, circTimeS: 0.3 }))}
                    className="py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono text-rose-300 cursor-pointer"
                  >
                    Brake −3N
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* LIVE 4-CARD TELEMETRY GRID                                     */}
          {/* ============================================================== */}
          {params.mode === 'dot_product' && (
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
              <div className="p-2 rounded-xl bg-slate-950/80 border border-white/10">
                <div className="text-[9px] text-slate-400">W_app = F·d</div>
                <div className={`font-bold text-xs ${d.workAppliedTotalJ >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {d.workAppliedTotalJ >= 0 ? '+' : ''}
                  {d.workAppliedTotalJ.toFixed(1)} J
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/80 border border-white/10">
                <div className="text-[9px] text-slate-400">FRICTION W_f</div>
                <div className="text-rose-300 font-bold text-xs">
                  {d.workFrictionTotalJ.toFixed(1)} J
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/80 border border-white/10">
                <div className="text-[9px] text-slate-400">NET WORK = ΔK</div>
                <div className="text-sky-300 font-bold text-xs">
                  {d.workNetTotalJ >= 0 ? '+' : ''}
                  {d.workNetTotalJ.toFixed(1)} J
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/80 border border-white/10">
                <div className="text-[9px] text-slate-400">SPEED v₀ → v_f</div>
                <div className="text-amber-300 font-bold text-xs">
                  {params.initialSpeedMs.toFixed(1)} → {d.vFinalMs.toFixed(1)} m/s
                </div>
              </div>
            </div>
          )}

          {params.mode === 'variable_force' && (
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
              <div className="p-2 rounded-xl bg-slate-950/80 border border-white/10">
                <div className="text-[9px] text-slate-400">EXACT ∫F∥ dx</div>
                <div className={`font-bold text-xs ${v.exactWorkTotalJ >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {v.exactWorkTotalJ >= 0 ? '+' : ''}
                  {v.exactWorkTotalJ.toFixed(1)} J
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/80 border border-white/10">
                <div className="text-[9px] text-slate-400">RIEMANN SUM</div>
                <div className="text-sky-300 font-bold text-xs">
                  {v.riemannWorkTotalJ >= 0 ? '+' : ''}
                  {v.riemannWorkTotalJ.toFixed(1)} J
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/80 border border-white/10">
                <div className="text-[9px] text-slate-400">CURRENT F(x)</div>
                <div className="text-amber-300 font-bold text-xs">
                  {v.currentForceN.toFixed(1)} N
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/80 border border-white/10">
                <div className="text-[9px] text-slate-400">SIGNED +/- AREA</div>
                <div className="text-white font-bold text-xs">
                  +{v.positiveAreaJ.toFixed(0)} / {v.negativeAreaJ.toFixed(0)}
                </div>
              </div>
            </div>
          )}

          {params.mode === 'conservative_paths' && (
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
              <div className="p-2 rounded-xl bg-slate-950/80 border border-white/10">
                <div className="text-[9px] text-slate-400">GRAVITY W_g (ALL)</div>
                <div className="text-sky-300 font-bold text-xs">
                  {c.active.workGravityJ.toFixed(1)} J
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/80 border border-white/10">
                <div className="text-[9px] text-slate-400">ACTIVE FRICTION W_f</div>
                <div className="text-rose-300 font-bold text-xs">
                  {c.active.workFrictionJ.toFixed(1)} J
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/80 border border-white/10">
                <div className="text-[9px] text-slate-400">PATH LENGTH s</div>
                <div className="text-emerald-300 font-bold text-xs">
                  {c.active.effectiveLengthM.toFixed(1)} m
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/80 border border-white/10">
                <div className="text-[9px] text-slate-400">ΔU_g = −W_g</div>
                <div className="text-amber-300 font-bold text-xs">
                  +{c.active.deltaUgJ.toFixed(1)} J
                </div>
              </div>
            </div>
          )}

          {params.mode === 'perpendicular_work' && (
            <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
              <div className="p-2 rounded-xl bg-slate-950/80 border border-white/10">
                <div className="text-[9px] text-slate-400">WORK BY F⊥</div>
                <div className="text-amber-300 font-bold text-xs">0.0 J (Always)</div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/80 border border-white/10">
                <div className="text-[9px] text-slate-400">CENTRIPETAL F⊥</div>
                <div className="text-sky-300 font-bold text-xs">
                  {r.centripetalForceN.toFixed(1)} N
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/80 border border-white/10">
                <div className="text-[9px] text-slate-400">WORK BY F∥ = ΔK</div>
                <div className="text-emerald-300 font-bold text-xs">
                  {r.workParallelJ >= 0 ? '+' : ''}
                  {r.workParallelJ.toFixed(1)} J
                </div>
              </div>
              <div className="p-2 rounded-xl bg-slate-950/80 border border-white/10">
                <div className="text-[9px] text-slate-400">K(t) / SPEED v</div>
                <div className="text-white font-bold text-xs">
                  {r.kCurrentJ.toFixed(1)}J · {r.currentSpeedMs.toFixed(1)}m/s
                </div>
              </div>
            </div>
          )}

          {/* Visual Overlays */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setParams(p => ({ ...p, showVectors: !p.showVectors }))}
              className={`flex-1 py-1.5 px-1.5 rounded-xl border text-[10px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${
                params.showVectors
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-slate-950/70 border-white/10 text-slate-400'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>Vectors</span>
            </button>
            <button
              type="button"
              onClick={() => setParams(p => ({ ...p, showComponents: !p.showComponents }))}
              className={`flex-1 py-1.5 px-1.5 rounded-xl border text-[10px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${
                params.showComponents
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-slate-950/70 border-white/10 text-slate-400'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>F∥, F⊥</span>
            </button>
            <button
              type="button"
              onClick={() => setParams(p => ({ ...p, showEnergyTowers: !p.showEnergyTowers }))}
              className={`flex-1 py-1.5 px-1.5 rounded-xl border text-[10px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${
                params.showEnergyTowers
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-slate-950/70 border-white/10 text-slate-400'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>3D Bars</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Right Floating Analysis Panel (Suggested Skills 1.A, 1.C, 2.A, 2.D, 3.B) */}
      <Work32AnalysisPanel
        params={params}
        evaluation={evaluation}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        trials={trials}
        onPlotCurrentTrial={handlePlotCurrentTrial}
        onClearTrials={handleClearTrials}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Insight & Key Equations Bar */}
      <div className="fixed bottom-3 left-3 right-3 z-20 px-4 py-2 rounded-2xl bg-[var(--surface-elevated)]/92 border border-emerald-500/25 shadow-2xl flex items-center justify-between gap-4 text-[11px]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="shrink-0 px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 font-mono font-bold text-[10px]">
            KEY INSIGHT
          </span>
          <span className="text-slate-200 truncate">{evaluation.keyInsight}</span>
        </div>
        <div className="hidden lg:flex items-center gap-3 shrink-0 text-[10px] font-mono text-slate-400">
          <span className="text-emerald-300">W = ∫F·dr = Fd cosθ</span>
          <span>·</span>
          <span className="text-sky-300">ΔK = ΣW_i</span>
          <span>·</span>
          <span className="text-rose-300">ΔE_mech = F_f d cosθ</span>
        </div>
      </div>

      {/* AP Physics C: Mechanics CED 3.2 Requirements Modal */}
      {showCedModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[85vh] bg-[var(--surface-elevated)] border border-emerald-500/35 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-200">
            <div className="px-5 py-3.5 border-b border-emerald-500/20 bg-emerald-950/35 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
                  AP Physics C: Mechanics · Unit 3 · Topic 3.2
                </div>
                <h2 className="text-base font-bold text-white">
                  3.2 Work — Official Course Requirements (CED)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 cursor-pointer"
                aria-label="Close CED modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs leading-relaxed">
              <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/25">
                <div className="text-[10px] font-mono font-bold uppercase text-emerald-300 mb-1">
                  Learning Objective 3.2.A
                </div>
                <p className="text-slate-100 font-medium">
                  Describe the work done on an object or system by a given force or collection of forces.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="text-[10px] font-mono font-bold uppercase text-amber-300">
                  Essential Knowledge (3.2.A.1 – 3.2.A.5)
                </div>

                <div className="p-3 rounded-xl bg-slate-950/80 border border-white/10 space-y-1">
                  <div className="font-mono font-bold text-emerald-300">3.2.A.1 — Conservative vs. Nonconservative Work</div>
                  <p>Work is the amount of energy transferred into or out of a system by a force exerted over a distance.</p>
                  <ul className="list-disc pl-5 space-y-0.5 text-slate-300">
                    <li><strong>3.2.A.1.i:</strong> Work done by a conservative force is path-independent and depends only on initial and final configurations.</li>
                    <li><strong>3.2.A.1.ii:</strong> Work done by a conservative force (and ΔU) is zero for a closed path returning to its initial configuration.</li>
                    <li><strong>3.2.A.1.iii:</strong> Potential energies are associated only with conservative forces.</li>
                    <li><strong>3.2.A.1.iv–v:</strong> Work done by a nonconservative force (most commonly friction and air resistance) is path-dependent.</li>
                  </ul>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/80 border border-white/10 space-y-1">
                  <div className="font-mono font-bold text-emerald-300">3.2.A.2 &amp; 3.2.A.3 — Scalar Dot Product &amp; Path Integral</div>
                  <p>Work is a scalar quantity that may be positive, negative, or zero: <span className="font-mono text-emerald-200">W = ∫_a^b F(r)·dr</span>, where <span className="font-mono text-emerald-200">A·B = AB cosθ</span>.</p>
                  <ul className="list-disc pl-5 space-y-0.5 text-slate-300">
                    <li><strong>3.2.A.3.ii–iii:</strong> Only the force component parallel to displacement of the point of application transfers energy (<span className="font-mono">W = F∥ d = Fd cosθ</span> when constant).</li>
                    <li><strong>3.2.A.3.iv:</strong> A force perpendicular to the COM displacement changes direction of motion without changing kinetic energy.</li>
                  </ul>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/80 border border-white/10 space-y-1">
                  <div className="font-mono font-bold text-emerald-300">3.2.A.4 &amp; 3.2.A.5 — Work–Energy Theorem &amp; Area Under Curve</div>
                  <ul className="list-disc pl-5 space-y-0.5 text-slate-300">
                    <li><strong>3.2.A.4:</strong> Net work equals change in kinetic energy: <span className="font-mono text-emerald-200">ΔK = ΣW_i = ΣF∥,i d_i</span>.</li>
                    <li><strong>3.2.A.4.i–ii:</strong> If the COM and point of application displace identically, the system may be modeled as an object and only kinetic energy can change.</li>
                    <li><strong>3.2.A.4.iii:</strong> Energy dissipated by friction: <span className="font-mono text-rose-200">ΔE_mech = F_f d cosθ</span>.</li>
                    <li><strong>3.2.A.5:</strong> Work equals the signed area under the curve of F∥ versus displacement.</li>
                  </ul>
                </div>

                <div className="p-3 rounded-xl bg-amber-950/25 border border-amber-500/30">
                  <div className="text-[10px] font-mono font-bold uppercase text-amber-300 mb-1">
                    Boundary Statement &amp; Suggested Skills
                  </div>
                  <p className="text-slate-300">
                    AP Physics C: Mechanics only expects analysis of mechanical energy transfer, though students should be aware mechanical energy may dissipate as thermal energy or sound. Suggested AP Skills: <strong className="text-white">1.A</strong> (Tables/Diagrams), <strong className="text-white">1.C</strong> (Graphs/Sketches), <strong className="text-white">2.A</strong> (Symbolic/Integral Derivations), <strong className="text-white">2.D</strong> (Functional Dependence), <strong className="text-white">3.B</strong> (Applying Laws to Claims).
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
