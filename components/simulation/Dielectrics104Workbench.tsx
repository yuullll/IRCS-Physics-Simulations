'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Atom,
  BatteryCharging,
  BookOpen,
  FlaskConical,
  Layers,
  Pause,
  Play,
  RotateCcw,
  StepForward,
  X,
} from 'lucide-react';
import {
  computeDielectrics104Metrics,
  DEFAULT_DIELECTRICS_104_CONFIG,
  DIELECTRIC_MATERIALS,
  Dielectrics104Config,
  Dielectrics104Mode,
  getMysterySample,
  LabTrialPoint,
  MYSTERY_SAMPLES,
  takeLabMeasurement,
} from '@/lib/physics/dielectrics-10-4';
import MathFormula from '@/components/ui/MathFormula';
import Dielectrics104Viewport from './dielectrics104/Dielectrics104Viewport';
import Dielectrics104AnalysisPanel, {
  AnalysisTab104,
} from './dielectrics104/Dielectrics104AnalysisPanel';

interface Dielectrics104WorkbenchProps {
  externalViewMode?: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
  onToast?: (msg: string) => void;
}

const MODE_META: {
  id: Dielectrics104Mode;
  label: string;
  ek: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'dipole_polarization',
    label: 'Dipole Polarization',
    ek: '10.4.A.1–3',
    icon: <Atom className="w-3.5 h-3.5" />,
  },
  {
    id: 'isolated_vs_battery',
    label: 'Isolated vs. Battery',
    ek: '10.4.A.4–5',
    icon: <BatteryCharging className="w-3.5 h-3.5" />,
  },
  {
    id: 'partial_slab',
    label: 'Partial Slab & Force',
    ek: '10.4.A.5',
    icon: <Layers className="w-3.5 h-3.5" />,
  },
  {
    id: 'unknown_kappa_lab',
    label: 'Measure Unknown κ',
    ek: '3.A & 1.B',
    icon: <FlaskConical className="w-3.5 h-3.5" />,
  },
];

export const Dielectrics104Workbench: React.FC<Dielectrics104WorkbenchProps> = ({
  externalViewMode = '3d',
  onToast,
}) => {
  const [config, setConfig] = useState<Dielectrics104Config>(
    DEFAULT_DIELECTRICS_104_CONFIG
  );
  const [activeTab, setActiveTab] = useState<AnalysisTab104>('graphs');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [animPhase, setAnimPhase] = useState<number>(0);
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [labTrials, setLabTrials] = useState<LabTrialPoint[]>([]);

  useSceneSnapshotBridge(
    'dielectrics104',
    () => ({ config, activeTab, isPlaying, labTrials }),
    saved => {
      if (saved.config && typeof saved.config === 'object') {
        setConfig(prev => ({ ...prev, ...(saved.config as typeof prev) }));
      }
      if (typeof saved.activeTab === 'string') setActiveTab(() => saved.activeTab as AnalysisTab104);
      if (typeof saved.isPlaying === 'boolean') setIsPlaying(saved.isPlaying);
      if (Array.isArray(saved.labTrials)) setLabTrials(() => saved.labTrials as LabTrialPoint[]);
    }
  );

  const viewMode: '3d' | '2d' = externalViewMode;
  const metrics = useMemo(() => computeDielectrics104Metrics(config), [config]);

  // Smooth rAF playback loop (throttled state updates, clean unmount)
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastNow = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - lastNow) / 1000);
      lastNow = now;

      setAnimPhase((prev) => (prev + dt * 0.75) % 1);

      if (
        config.mode === 'isolated_vs_battery' ||
        config.mode === 'partial_slab' ||
        config.mode === 'unknown_kappa_lab'
      ) {
        setConfig((prev) => {
          const nextPct = prev.insertionPct + dt * 36;
          if (nextPct >= 100) {
            setIsPlaying(false);
            return { ...prev, insertionPct: 100 };
          }
          return { ...prev, insertionPct: Number(nextPct.toFixed(1)) };
        });
      } else {
        // Dipole polarization mode sweeps κ smoothly from 1 to 10 to show alignment + opposing E_ind
        setConfig((prev) => {
          if (prev.slabKind === 'conductor') return prev;
          const nextK = prev.kappa + dt * 2.2;
          if (nextK >= 10.0) {
            setIsPlaying(false);
            return { ...prev, kappa: 10.0 };
          }
          return { ...prev, kappa: Number(nextK.toFixed(2)) };
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, config.mode]);

  const handleModeSwitch = (mode: Dielectrics104Mode) => {
    setIsPlaying(false);
    if (mode === 'dipole_polarization') {
      setConfig((prev) => ({
        ...prev,
        mode,
        connectionMode: 'isolated',
        insertionPct: 100,
      }));
      setActiveTab('graphs');
    } else if (mode === 'isolated_vs_battery') {
      setConfig((prev) => ({
        ...prev,
        mode,
        slabKind: 'dielectric',
        insertionPct: 100,
      }));
      setActiveTab('calc_scale');
    } else if (mode === 'partial_slab') {
      setConfig((prev) => ({
        ...prev,
        mode,
        slabKind: 'dielectric',
        insertionPct: 50,
      }));
      setActiveTab('graphs');
    } else {
      setConfig((prev) => ({
        ...prev,
        mode,
        slabKind: 'dielectric',
        insertionPct: 0,
      }));
      setActiveTab('lab');
    }
  };

  const handlePlayToggle = () => {
    if (!isPlaying) {
      // Restart from beginning if already at endpoint
      if (config.mode === 'dipole_polarization' && config.slabKind === 'dielectric' && config.kappa >= 9.8) {
        setConfig((prev) => ({ ...prev, kappa: 1.0 }));
      } else if (
        config.mode !== 'dipole_polarization' &&
        config.insertionPct >= 99
      ) {
        setConfig((prev) => ({ ...prev, insertionPct: 0 }));
      }
    }
    setIsPlaying((p) => !p);
  };

  const handleStepForward = () => {
    setIsPlaying(false);
    setAnimPhase((p) => (p + 0.12) % 1);
    if (config.mode === 'dipole_polarization' && config.slabKind === 'dielectric') {
      setConfig((prev) => ({
        ...prev,
        kappa: prev.kappa >= 10 ? 1.0 : Number(Math.min(10, prev.kappa + 1.0).toFixed(1)),
      }));
    } else {
      setConfig((prev) => ({
        ...prev,
        insertionPct: prev.insertionPct >= 100 ? 0 : Math.min(100, prev.insertionPct + 25),
      }));
    }
  };

  const handleReset = () => {
    setIsPlaying(false);
    setAnimPhase(0);
    setLabTrials([]);
    setConfig({
      ...DEFAULT_DIELECTRICS_104_CONFIG,
      mode: config.mode,
      insertionPct:
        config.mode === 'partial_slab'
          ? 50
          : config.mode === 'unknown_kappa_lab'
            ? 0
            : 100,
    });
    onToast?.('Topic 10.4 parameters reset to baseline');
  };

  const handleRecordLabPoint = () => {
    const f = Number((config.insertionPct / 100).toFixed(2));
    const trial = takeLabMeasurement(config, f);
    setLabTrials((prev) => {
      const filtered = prev.filter(
        (t) => Math.abs(t.insertionFraction - f) > 0.015
      );
      return [...filtered, trial].sort(
        (a, b) => a.insertionFraction - b.insertionFraction
      );
    });
    onToast?.(`Recorded trial at f = ${Math.round(f * 100)}%`);
  };

  const handleLoadClaimPreset = (preset: Partial<Dielectrics104Config>) => {
    setIsPlaying(false);
    setConfig((prev) => ({ ...prev, ...preset }));
    onToast?.('Loaded AP Claim scenario onto 3D stage');
  };

  const liveInsight = useMemo(() => {
    if (config.mode === 'dipole_polarization' && config.slabKind === 'conductor') {
      return `Conductor contrast (10.4.A.1): Free electrons migrate to cancel E₀ completely inside the metal (E_inside = 0), whereas a dielectric leaves E_net = E₀/κ > 0.`;
    }
    if (config.mode === 'dipole_polarization') {
      return `Polarized bound dipoles (κ = ${metrics.effectiveKappa.toFixed(1)}) generate opposing E_ind = ${(metrics.E_induced_VPerM * 1e-3).toFixed(2)} kV/m, cutting isolated net field to E = E₀/κ = ${metrics.E_net_kVPerM.toFixed(2)} kV/m.`;
    }
    if (config.mode === 'isolated_vs_battery') {
      return config.connectionMode === 'isolated'
        ? `Isolated (Q = ${metrics.Q_nC.toFixed(2)} nC const): C rises ${metrics.ratioC.toFixed(2)}× while ΔV, E, and U_C drop by 1/${metrics.ratioC.toFixed(2)}.`
        : `Battery connected (ΔV = ${metrics.V_V.toFixed(1)} V const): E stays ${metrics.E_net_kVPerM.toFixed(2)} kV/m while battery supplies +${metrics.deltaQ_nC.toFixed(2)} nC (Q & U_C scale ${metrics.ratioC.toFixed(2)}×).`;
    }
    if (config.mode === 'partial_slab') {
      return `Partial slab (f = ${Math.round(metrics.insertionFraction * 100)}%): Parallel sections give C = C₀[1+(κ−1)f] = ${metrics.C_pF.toFixed(1)} pF; fringing field pulls slab in with F = ${metrics.pullForce_uN.toFixed(2)} μN.`;
    }
    return `Unknown ${getMysterySample(config.labSampleId).label.split(' ')[0]} ${getMysterySample(config.labSampleId).label.split(' ')[1]}: Record ≥ 3 insertion depths f in the 3.A Lab panel to extract κ from the linear slope.`;
  }, [config, metrics]);

  return (
    <div
      data-testid="dielectrics104-workbench"
      className="relative w-screen h-screen overflow-hidden bg-[var(--surface-elevated)] text-slate-100 select-none"
    >
      {/* Full-Bleed Interactive 3D / 2D WebGL Stage */}
      <Dielectrics104Viewport
        config={config}
        metrics={metrics}
        viewMode={viewMode}
        isPlaying={isPlaying}
        animPhase={animPhase}
      />

      {/* Centered Topic Header Pill */}
      <div className="fixed top-[72px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 rounded-2xl border border-slate-700/80 bg-[var(--surface-elevated)]/95 px-4 py-2 shadow-xl max-w-[92vw]">
        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/40 font-mono text-[11px] font-bold text-sky-300">
            10.4
          </span>
          <span className="text-xs font-bold tracking-tight text-white whitespace-nowrap">
            Dielectrics
          </span>
        </div>

        <div className="h-4 w-px bg-slate-700/80 hidden sm:block" />

        <div className="hidden md:flex items-center text-sky-200 text-xs">
          <MathFormula formulaKey="sim-dielectrics104-header" />
        </div>

        <button
          type="button"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 hover:bg-amber-500/25 px-2.5 py-1 text-[11px] font-semibold text-amber-200 transition-colors shrink-0"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>CED 10.4</span>
        </button>
      </div>

      {/* Left Control Dock (w-[304px]) */}
      <aside
        aria-label="Topic 10.4 Simulation Controls"
        className="fixed left-4 top-[132px] bottom-[84px] w-[304px] z-20 flex flex-col rounded-2xl border border-slate-700/80 bg-[var(--surface-elevated)]/95 shadow-2xl overflow-hidden"
      >
        {/* 4 Interactive Modes */}
        <div className="p-2.5 border-b border-slate-800 bg-[var(--surface-elevated)] shrink-0">
          <div className="text-[10.5px] font-semibold text-slate-400 mb-1.5 px-0.5">
            Investigation Mode
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {MODE_META.map((m) => {
              const active = config.mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleModeSwitch(m.id)}
                  className={`flex flex-col items-start rounded-xl border px-2.5 py-2 text-left transition-colors ${
                    active
                      ? 'bg-sky-500/20 border-sky-400/60 text-white'
                      : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                    <span className={active ? 'text-sky-300' : 'text-slate-400'}>
                      {m.icon}
                    </span>
                    <span className="leading-tight">{m.label}</span>
                  </div>
                  <span className="mt-0.5 font-mono text-[9.5px] text-slate-400">
                    {m.ek}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Parameter Controls */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {/* Mode 1: Dielectric vs Conductor Contrast */}
          {config.mode === 'dipole_polarization' && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-300">
                Inserted Slab Material Class (10.4.A.1)
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setConfig((p) => ({ ...p, slabKind: 'dielectric' }))
                  }
                  className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold transition-colors ${
                    config.slabKind === 'dielectric'
                      ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Dielectric (Bound)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfig((p) => ({ ...p, slabKind: 'conductor' }))
                  }
                  className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold transition-colors ${
                    config.slabKind === 'conductor'
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Conductor (Free e⁻)
                </button>
              </div>
            </div>
          )}

          {/* Mode 2 & 3: Circuit Constraint Switch */}
          {(config.mode === 'isolated_vs_battery' ||
            config.mode === 'partial_slab') && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-300">
                Circuit Boundary Condition
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setConfig((p) => ({ ...p, connectionMode: 'isolated' }))
                  }
                  className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold transition-colors ${
                    config.connectionMode === 'isolated'
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Isolated (Q const)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfig((p) => ({ ...p, connectionMode: 'battery' }))
                  }
                  className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold transition-colors ${
                    config.connectionMode === 'battery'
                      ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Battery (ΔV const)
                </button>
              </div>
            </div>
          )}

          {/* Mode 4: Mystery Sample & Method Selector */}
          {config.mode === 'unknown_kappa_lab' ? (
            <div className="space-y-2.5">
              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-slate-300">
                  Mystery Dielectric Sample
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {MYSTERY_SAMPLES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setConfig((p) => ({ ...p, labSampleId: s.id }));
                        setLabTrials([]);
                      }}
                      className={`py-1.5 px-2 rounded-lg border text-[11px] font-semibold transition-colors ${
                        config.labSampleId === s.id
                          ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {s.label.split(' ')[0]} {s.label.split(' ')[1]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[11px] font-semibold text-slate-300">
                  Measurement Method (3.A)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setConfig((p) => ({
                        ...p,
                        labMethod: 'capacitance_slope',
                      }))
                    }
                    className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                      config.labMethod === 'capacitance_slope'
                        ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    LCR Meter C(f)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfig((p) => ({
                        ...p,
                        labMethod: 'isolated_voltmeter',
                      }))
                    }
                    className={`py-1.5 px-2 rounded-lg border text-[10.5px] font-semibold transition-colors ${
                      config.labMethod === 'isolated_voltmeter'
                        ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400'
                    }`}
                  >
                    Isolated ΔV(f)
                  </button>
                </div>
              </div>
            </div>
          ) : (
            config.slabKind === 'dielectric' && (
              <>
                {/* Dielectric Material Presets */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-300">
                    Dielectric Material Preset
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {DIELECTRIC_MATERIALS.map((mat) => {
                      const active = Math.abs(config.kappa - mat.kappa) < 0.08;
                      return (
                        <button
                          key={mat.id}
                          type="button"
                          onClick={() =>
                            setConfig((p) => ({ ...p, kappa: mat.kappa }))
                          }
                          className={`rounded-lg border px-1.5 py-1.5 text-center transition-colors ${
                            active
                              ? 'bg-sky-500/20 border-sky-400/60 text-white'
                              : 'bg-slate-900/75 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <div className="text-[10px] font-semibold truncate">
                            {mat.name.split(' ')[0]}
                          </div>
                          <div className="font-mono text-[9.5px] text-sky-300">
                            κ={mat.kappa.toFixed(1)}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dielectric Constant κ Slider */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <label htmlFor="kappa-slider" className="font-semibold text-slate-300">
                      Dielectric Constant κ
                    </label>
                    <span className="font-mono font-semibold text-sky-300">
                      {config.kappa.toFixed(1)} (ε = {config.kappa.toFixed(1)}ε₀)
                    </span>
                  </div>
                  <input
                    id="kappa-slider"
                    type="range"
                    min={1.0}
                    max={10.0}
                    step={0.1}
                    value={config.kappa}
                    onChange={(e) =>
                      setConfig((p) => ({ ...p, kappa: Number(e.target.value) }))
                    }
                    className="w-full accent-sky-400"
                  />
                </div>
              </>
            )
          )}

          {/* Insertion Depth Slider */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <label htmlFor="insertion-slider" className="font-semibold text-slate-300">
                Slab Insertion Depth f = x / L
              </label>
              <span className="font-mono font-semibold text-emerald-300">
                {Math.round(config.insertionPct)}%
              </span>
            </div>
            <input
              id="insertion-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={config.insertionPct}
              onChange={(e) =>
                setConfig((p) => ({
                  ...p,
                  insertionPct: Number(e.target.value),
                }))
              }
              className="w-full accent-emerald-400"
            />
          </div>

          {/* Geometry & Source Sliders */}
          <div className="grid grid-cols-1 gap-2.5 pt-1 border-t border-slate-800/80">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <label htmlFor="voltage-slider" className="text-slate-300">
                  Initial Voltage ΔV₀
                </label>
                <span className="font-mono text-amber-300">
                  {config.sourceVoltageV.toFixed(1)} V
                </span>
              </div>
              <input
                id="voltage-slider"
                type="range"
                min={2}
                max={30}
                step={0.5}
                value={config.sourceVoltageV}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    sourceVoltageV: Number(e.target.value),
                  }))
                }
                className="w-full accent-amber-400"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <label htmlFor="sep-slider" className="text-slate-300">
                  Plate Separation d
                </label>
                <span className="font-mono text-slate-200">
                  {config.separationMm.toFixed(1)} mm
                </span>
              </div>
              <input
                id="sep-slider"
                type="range"
                min={2.0}
                max={10.0}
                step={0.5}
                value={config.separationMm}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    separationMm: Number(e.target.value),
                  }))
                }
                className="w-full accent-sky-400"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <label htmlFor="area-slider" className="text-slate-300">
                  Plate Area A
                </label>
                <span className="font-mono text-slate-200">
                  {config.areaCm2} cm²
                </span>
              </div>
              <input
                id="area-slider"
                type="range"
                min={50}
                max={400}
                step={10}
                value={config.areaCm2}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    areaCm2: Number(e.target.value),
                  }))
                }
                className="w-full accent-sky-400"
              />
            </div>
          </div>

          {/* Visual Layer Toggles */}
          <div className="pt-1.5 border-t border-slate-800/80 grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() =>
                setConfig((p) => ({ ...p, showDipoles: !p.showDipoles }))
              }
              className={`py-1 px-1.5 rounded-md border text-[10px] font-semibold ${
                config.showDipoles
                  ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                  : 'bg-slate-900 border-slate-800 text-slate-500'
              }`}
            >
              Dipoles
            </button>
            <button
              type="button"
              onClick={() =>
                setConfig((p) => ({
                  ...p,
                  showBoundCharges: !p.showBoundCharges,
                }))
              }
              className={`py-1 px-1.5 rounded-md border text-[10px] font-semibold ${
                config.showBoundCharges
                  ? 'bg-violet-500/20 border-violet-400/50 text-violet-200'
                  : 'bg-slate-900 border-slate-800 text-slate-500'
              }`}
            >
              Bound σ_b
            </button>
            <button
              type="button"
              onClick={() =>
                setConfig((p) => ({
                  ...p,
                  showFieldVectors: !p.showFieldVectors,
                }))
              }
              className={`py-1 px-1.5 rounded-md border text-[10px] font-semibold ${
                config.showFieldVectors
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                  : 'bg-slate-900 border-slate-800 text-slate-500'
              }`}
            >
              E Vectors
            </button>
          </div>
        </div>

        {/* Live SI Metric Footer + Playback Bar */}
        <div className="p-2.5 border-t border-slate-800 bg-[var(--surface-elevated)] space-y-2 shrink-0">
          <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px]">
            <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2 py-1">
              <div className="text-slate-400 text-[9.5px]">Capacitance C</div>
              <div className="text-sky-300 font-bold">
                {metrics.C_pF.toFixed(1)} pF
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2 py-1">
              <div className="text-slate-400 text-[9.5px]">Net Field E</div>
              <div className="text-emerald-300 font-bold">
                {config.mode === 'dipole_polarization' &&
                config.slabKind === 'conductor'
                  ? '0.00 kV/m'
                  : `${metrics.E_net_kVPerM.toFixed(2)} kV/m`}
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2 py-1">
              <div className="text-slate-400 text-[9.5px]">Potential ΔV</div>
              <div className="text-amber-300 font-bold">
                {metrics.V_V.toFixed(2)} V
              </div>
            </div>
            <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2 py-1">
              <div className="text-slate-400 text-[9.5px]">Stored U_C</div>
              <div className="text-rose-300 font-bold">
                {metrics.U_nJ.toFixed(2)} nJ
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePlayToggle}
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition-colors"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Play</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleStepForward}
              aria-label="Step Forward"
              title="Step Forward"
              className="p-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200"
            >
              <StepForward className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset Simulation"
              title="Reset Simulation"
              className="p-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Right AP Analysis Panel */}
      <Dielectrics104AnalysisPanel
        config={config}
        metrics={metrics}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        labTrials={labTrials}
        onRecordLabPoint={handleRecordLabPoint}
        onClearLabTrials={() => setLabTrials([])}
        onLoadClaimPreset={handleLoadClaimPreset}
      />

      {/* Bottom Live Insight Bar */}
      <div className="fixed bottom-4 left-4 right-4 z-20 flex items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-[var(--surface-elevated)]/95 px-4 py-2.5 text-xs shadow-xl">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="shrink-0 w-2 h-2 rounded-full bg-sky-400" />
          <p className="text-slate-200 truncate">{liveInsight}</p>
        </div>
        <span className="hidden xl:inline font-mono text-[11px] text-slate-400 shrink-0">
          Drag to orbit · Scroll to zoom
        </span>
      </div>

      {/* CED 10.4 Curriculum Modal */}
      {showCedModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Topic 10.4 Dielectrics Course Requirements"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
        >
          <div className="w-full max-w-xl rounded-2xl border border-slate-700 bg-[var(--surface-elevated)] p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono font-semibold text-sky-400">
                  AP Physics C: Electricity & Magnetism · Unit 10
                </div>
                <h2 className="text-lg font-bold text-white mt-0.5">
                  Topic 10.4: Dielectrics
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close CED 10.4 modal"
                onClick={() => setShowCedModal(false)}
                className="p-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl border border-sky-500/30 bg-sky-950/30 p-3 text-xs text-sky-100">
              <span className="font-bold text-sky-300">Learning Objective 10.4.A:</span>{' '}
              Describe how a dielectric inserted between the plates of a capacitor changes the properties of the capacitor.
            </div>

            <div className="space-y-2 text-xs text-slate-200">
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                <span className="font-mono font-bold text-amber-300">10.4.A.1:</span>{' '}
                In a dielectric, charges are not free to move as in a conductor; instead, the material becomes polarized in an external electric field.
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                <span className="font-mono font-bold text-amber-300">10.4.A.2:</span>{' '}
                The dielectric constant κ relates electric permittivity ε to vacuum permittivity ε₀: <span className="font-mono text-sky-300">κ = ε / ε₀</span>.
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                <span className="font-mono font-bold text-amber-300">10.4.A.3:</span>{' '}
                The electric field created by a polarized dielectric is opposite in direction to the external electric field.
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                <span className="font-mono font-bold text-amber-300">10.4.A.4:</span>{' '}
                The electric field between the plates of an isolated parallel-plate capacitor decreases when a dielectric is inserted: <span className="font-mono text-sky-300">κ = E₀ / E</span>.
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
                <span className="font-mono font-bold text-amber-300">10.4.A.5:</span>{' '}
                Inserting a dielectric changes the capacitance of the capacitor: <span className="font-mono text-sky-300">C = κ C₀</span>.
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800 text-[11px] text-slate-400">
              <span>Suggested AP Skills: 1.B · 2.B · 2.D · 3.A · 3.B</span>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold"
              >
                Return to Lab
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dielectrics104Workbench;
