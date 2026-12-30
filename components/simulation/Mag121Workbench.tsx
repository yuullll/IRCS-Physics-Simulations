'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useMemo, useState } from 'react';
import {
  Atom,
  BookOpen,
  Compass,
  Gauge,
  Globe,
  Magnet,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  X,
} from 'lucide-react';
import {
  DEFAULT_MAG_121_PARAMS,
  MAGNETIC_MATERIALS,
  type GaussianSurfacePreset,
  type Mag121Mode,
  type Mag121Params,
  type Mag121SkillTab,
  type MagneticMaterialId,
  type SecondMagnetOrientation,
  computeMag121,
} from '@/lib/physics/magnetic-fields-12-1';
import { MathFormula } from '@/components/ui/MathFormula';
import { Mag121Viewport } from './mag121/Mag121Viewport';
import { Mag121AnalysisPanel } from './mag121/Mag121AnalysisPanel';

interface Mag121WorkbenchProps {
  viewMode?: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
}

const MODE_BUTTONS: Array<{ id: Mag121Mode; label: string; icon: React.ReactNode }> = [
  { id: 'dipole_gauss', label: 'Dipole & Gauss', icon: <Magnet className="w-3.5 h-3.5" /> },
  { id: 'two_dipoles_earth', label: 'Poles & Earth', icon: <Globe className="w-3.5 h-3.5" /> },
  { id: 'materials_domains', label: 'Materials', icon: <Atom className="w-3.5 h-3.5" /> },
  { id: 'permeability_lab', label: 'Permeability μ', icon: <Gauge className="w-3.5 h-3.5" /> },
];

const MATERIAL_OPTIONS: MagneticMaterialId[] = [
  'ferromagnetic_iron',
  'ferromagnetic_nickel',
  'ferromagnetic_cobalt',
  'paramagnetic_aluminum',
  'paramagnetic_titanium',
  'diamagnetic_bismuth',
  'diamagnetic_copper',
  'diamagnetic_water',
  'vacuum',
];

const PERM_MATERIAL_OPTIONS: MagneticMaterialId[] = [
  'ferromagnetic_iron',
  'ferromagnetic_nickel',
  'ferromagnetic_cobalt',
  'paramagnetic_aluminum',
  'diamagnetic_bismuth',
  'vacuum',
];

export default function Mag121Workbench({
  viewMode = '3d',
}: Mag121WorkbenchProps) {
  const [params, setParams] = useState<Mag121Params>(DEFAULT_MAG_121_PARAMS);
  const [activeSkillTab, setActiveSkillTab] = useState<Mag121SkillTab>('1.A');
  const [showCedModal, setShowCedModal] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);

  useSceneSnapshotBridge(
    'mag121',
    () => ({ params, activeSkillTab, isPlaying }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
      if (typeof saved.activeSkillTab === 'string') setActiveSkillTab(() => saved.activeSkillTab as typeof activeSkillTab);
      if (typeof saved.isPlaying === 'boolean') setIsPlaying(saved.isPlaying);
    }
  );
  const [resetNonce, setResetNonce] = useState(0);

  const result = useMemo(() => computeMag121(params), [params]);

  const updateParam = <K extends keyof Mag121Params>(key: K, value: Mag121Params[K]) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const applyPreset = (patch: Partial<Mag121Params>) => {
    setParams((prev) => ({ ...prev, ...patch }));
  };

  const handleReset = () => {
    setParams((prev) => ({ ...DEFAULT_MAG_121_PARAMS, mode: prev.mode }));
    setIsPlaying(true);
    setResetNonce((n) => n + 1);
  };

  const handleExternalFieldChange = (valMT: number) => {
    setParams((prev) => ({
      ...prev,
      externalFieldMT: valMT,
      fieldRemoved: false,
      remanenceSign: Math.abs(valMT) >= 5 ? (valMT > 0 ? 1 : -1) : prev.remanenceSign,
    }));
  };

  return (
    <div className="relative w-full h-screen bg-[var(--surface-canvas)] text-slate-100 overflow-hidden select-none">
      {/* Full-viewport 3D / 2D WebGL Canvas */}
      <div className="absolute inset-0 z-0">
        <Mag121Viewport
          params={params}
          result={result}
          viewMode={viewMode}
          isPlaying={isPlaying}
          resetNonce={resetNonce}
        />
      </div>

      {/* Top Center Topic Formula & CED Pill */}
      <div className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
        <div className="flex items-center gap-3 px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/30 shadow-xl">
          <div className="flex items-center gap-1.5 text-xs font-bold text-sky-200 whitespace-nowrap">
            <Magnet className="w-3.5 h-3.5 text-sky-400" />
            <span>Topic 12.1 · Magnetic Fields</span>
          </div>
          <span className="h-3.5 w-px bg-sky-500/30" aria-hidden="true" />
          <MathFormula formulaKey="sim-mag121-header" />
          <button
            type="button"
            onClick={() => setShowCedModal(true)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-[11px] font-bold text-sky-100 transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>CED 12.1</span>
          </button>
        </div>
      </div>

      {/* Left Controls Dock */}
      <aside
        aria-label="Magnetic Fields Lab Controls"
        className="fixed left-3 top-[68px] bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/25 shadow-2xl overflow-hidden"
      >
        {/* Dock Header */}
        <div className="px-3.5 py-2.5 border-b border-sky-500/20 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Compass className="w-4 h-4 text-sky-400" />
            <span className="text-xs font-extrabold uppercase tracking-wider text-sky-200">
              Magnetic Fields Lab
            </span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'Pause Field Animation' : 'Play Field Animation'}
              className={`p-1.5 rounded-lg border transition-colors ${
                isPlaying
                  ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                  : 'bg-slate-900 border-slate-700 text-sky-300 hover:border-sky-400/60'
              }`}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset Magnetic Fields Lab"
              className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:border-sky-400/60"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable Controls Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {/* 4 Mode Switcher */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Magnetic Apparatus
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {MODE_BUTTONS.map((m) => {
                const active = params.mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => updateParam('mode', m.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-[11px] font-bold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                        : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-sky-500/40'
                    }`}
                  >
                    <span className={active ? 'text-sky-300' : 'text-slate-400'}>{m.icon}</span>
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live 2x2 Telemetry Cards */}
          <div className="grid grid-cols-2 gap-1.5 font-mono tabular-nums">
            {params.mode === 'dipole_gauss' && (
              <>
                <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                  <div className="text-[9px] font-sans uppercase text-slate-400">Compass |B|</div>
                  <div className="text-sm font-extrabold text-amber-300">
                    {result.probe.bMagMT.toFixed(2)} mT
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                  <div className="text-[9px] font-sans uppercase text-slate-400">∮ B · dA</div>
                  <div className="text-sm font-extrabold text-emerald-300">
                    {Math.abs(result.gauss.fluxNetMicroWb) < 0.08
                      ? '0.00 μWb'
                      : `${result.gauss.fluxNetMicroWb.toFixed(2)} μWb`}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                  <div className="text-[9px] font-sans uppercase text-slate-400">Dipole Pieces</div>
                  <div className="text-xs font-bold text-sky-300">
                    {params.brokenPieces} N–S {params.brokenPieces === 1 ? 'Dipole' : 'Dipoles'}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                  <div className="text-[9px] font-sans uppercase text-slate-400">Needle Angle</div>
                  <div className="text-xs font-bold text-slate-200">
                    {result.probe.fieldDirDeg.toFixed(0)}°
                  </div>
                </div>
              </>
            )}

            {params.mode === 'two_dipoles_earth' &&
              (params.twoDipoleSubMode === 'two_magnets' ? (
                <>
                  <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                    <div className="text-[9px] font-sans uppercase text-slate-400">Interaction</div>
                    <div
                      className={`text-sm font-extrabold ${
                        result.twoMagnets.interaction === 'attract'
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                      }`}
                    >
                      {result.twoMagnets.interaction === 'attract' ? 'ATTRACT' : 'REPEL'}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                    <div className="text-[9px] font-sans uppercase text-slate-400">Force |F|</div>
                    <div className="text-sm font-extrabold text-amber-300">
                      {result.twoMagnets.forceNewtons.toFixed(2)} N
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                    <div className="text-[9px] font-sans uppercase text-slate-400">Midpoint |B|</div>
                    <div className="text-xs font-bold text-sky-300">
                      {result.twoMagnets.midpointBMagMT < 1e-4
                        ? '0.00 mT'
                        : `${result.twoMagnets.midpointBMagMT.toFixed(2)} mT`}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                    <div className="text-[9px] font-sans uppercase text-slate-400">Separation d</div>
                    <div className="text-xs font-bold text-slate-200">
                      {(params.magnetSeparationM * 100).toFixed(0)} cm
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                    <div className="text-[9px] font-sans uppercase text-slate-400">Surface |B|</div>
                    <div className="text-sm font-extrabold text-sky-300">
                      {result.earth.bTotalUT.toFixed(1)} μT
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                    <div className="text-[9px] font-sans uppercase text-slate-400">Dip Angle</div>
                    <div className="text-sm font-extrabold text-amber-300">
                      {result.earth.inclinationDipDeg.toFixed(1)}°
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                    <div className="text-[9px] font-sans uppercase text-slate-400">Northward B_H</div>
                    <div className="text-xs font-bold text-emerald-300">
                      {result.earth.bHorizontalUT.toFixed(1)} μT
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                    <div className="text-[9px] font-sans uppercase text-slate-400">Near Geo N</div>
                    <div className="text-xs font-bold text-blue-300">Mag South</div>
                  </div>
                </>
              ))}

            {params.mode === 'materials_domains' && (
              <>
                <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                  <div className="text-[9px] font-sans uppercase text-slate-400">Alignment</div>
                  <div className="text-sm font-extrabold text-amber-300">
                    {result.material.netAlignmentFraction > 0 ? '+' : ''}
                    {Math.round(result.material.netAlignmentFraction * 100)}%
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                  <div className="text-[9px] font-sans uppercase text-slate-400">B_inside</div>
                  <div className="text-sm font-extrabold text-sky-300">
                    {result.material.bInsideMT.toFixed(1)} mT
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                  <div className="text-[9px] font-sans uppercase text-slate-400">Applied B_ext</div>
                  <div className="text-xs font-bold text-slate-200">
                    {result.material.appliedFieldMT.toFixed(0)} mT
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                  <div className="text-[9px] font-sans uppercase text-slate-400">Remanence</div>
                  <div
                    className={`text-xs font-bold ${
                      result.material.isPermanentlyMagnetized
                        ? 'text-emerald-300'
                        : 'text-slate-400'
                    }`}
                  >
                    {result.material.isPermanentlyMagnetized ? 'Permanent' : 'None'}
                  </div>
                </div>
              </>
            )}

            {params.mode === 'permeability_lab' && (
              <>
                <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                  <div className="text-[9px] font-sans uppercase text-slate-400">Relative μ / μ₀</div>
                  <div className="text-sm font-extrabold text-amber-300">
                    {result.permeability.muR > 2
                      ? result.permeability.muR.toFixed(1)
                      : result.permeability.muR.toFixed(5)}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                  <div className="text-[9px] font-sans uppercase text-slate-400">Core Field B</div>
                  <div className="text-sm font-extrabold text-sky-300">
                    {result.permeability.bInsideMT.toFixed(1)} mT
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                  <div className="text-[9px] font-sans uppercase text-slate-400">μ (T·m/A)</div>
                  <div className="text-xs font-bold text-emerald-300">
                    {result.permeability.muAbsolute.toExponential(2)}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-950/85 border border-slate-800">
                  <div className="text-[9px] font-sans uppercase text-slate-400">State</div>
                  <div
                    className={`text-xs font-bold ${
                      result.permeability.isAboveCurie ? 'text-rose-300' : 'text-slate-200'
                    }`}
                  >
                    {result.permeability.spec.materialClass === 'vacuum'
                      ? 'Constant μ₀'
                      : result.permeability.isAboveCurie
                      ? 'T > T_C'
                      : `${Math.round(result.permeability.saturationFraction * 100)}% Sat`}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* =============================================================== */}
          {/* MODE 1 CONTROLS: DIPOLE, BREAK MAGNET & GAUSS'S LAW             */}
          {/* =============================================================== */}
          {params.mode === 'dipole_gauss' && (
            <div className="space-y-3 pt-1">
              {/* Break Magnet Experiment (12.1.B.1.ii) */}
              <div className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-amber-200">
                  <span className="flex items-center gap-1.5">
                    <Scissors className="w-3.5 h-3.5 text-amber-400" />
                    Break Bar Magnet (12.1.B.1.ii)
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {([1, 2, 4] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => updateParam('brokenPieces', n)}
                      className={`py-1.5 rounded-lg border text-[11px] font-bold transition-colors ${
                        params.brokenPieces === n
                          ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-amber-400/50'
                      }`}
                    >
                      {n === 1 ? 'Whole' : `${n} Pieces`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Gauss's Law Closed Surface Selector (12.1.A.3) */}
              <div className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-emerald-300">
                    Gaussian Surface (∮ B·dA = 0)
                  </span>
                  <button
                    type="button"
                    onClick={() => updateParam('showGaussSurface', !params.showGaussSurface)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      params.showGaussSurface
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                        : 'bg-slate-950 border-slate-700 text-slate-400'
                    }`}
                  >
                    {params.showGaussSurface ? 'Shown' : 'Hidden'}
                  </button>
                </div>
                {params.showGaussSurface && (
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'north_pole_only', label: 'N-Pole Only' },
                        { id: 'whole_magnet', label: 'Whole' },
                        { id: 'external_space', label: 'Empty Air' },
                      ] as Array<{ id: GaussianSurfacePreset; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateParam('gaussPreset', opt.id)}
                        className={`py-1 px-1 rounded border text-[10px] font-bold transition-colors whitespace-nowrap ${
                          params.gaussPreset === opt.id
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Compass Probe Sliders (12.1.B.1.iv & 12.1.B.2) */}
              <div className="space-y-2">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Compass Distance r</span>
                    <span className="font-mono text-sky-300 tabular-nums">
                      {(params.probeRadiusM * 100).toFixed(0)} cm
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={0.36}
                    step={0.01}
                    value={params.probeRadiusM}
                    onChange={(e) => updateParam('probeRadiusM', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Compass Angle θ</span>
                    <span className="font-mono text-sky-300 tabular-nums">
                      {params.probeAngleDeg.toFixed(0)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={5}
                    value={params.probeAngleDeg}
                    onChange={(e) => updateParam('probeAngleDeg', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>

                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={() => updateParam('probeAngleDeg', 0)}
                    className="py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-200"
                  >
                    Axial (0°)
                  </button>
                  <button
                    type="button"
                    onClick={() => updateParam('probeAngleDeg', 90)}
                    className="py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-200"
                  >
                    Equator (90°)
                  </button>
                  <button
                    type="button"
                    onClick={() => updateParam('probeAngleDeg', 180)}
                    className="py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-200"
                  >
                    South (180°)
                  </button>
                </div>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-slate-300 font-semibold">Dipole Moment m</span>
                    <span className="font-mono text-sky-300 tabular-nums">
                      {params.dipoleMomentAm2.toFixed(1)} A·m²
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.6}
                    max={5.0}
                    step={0.2}
                    value={params.dipoleMomentAm2}
                    onChange={(e) => updateParam('dipoleMomentAm2', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>

                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => updateParam('showFieldLines', !params.showFieldLines)}
                    className={`py-1.5 rounded-lg border text-[11px] font-bold ${
                      params.showFieldLines
                        ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    Closed Loops
                  </button>
                  <button
                    type="button"
                    onClick={() => updateParam('showVectorMap', !params.showVectorMap)}
                    className={`py-1.5 rounded-lg border text-[11px] font-bold ${
                      params.showVectorMap
                        ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    Vector Map
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* MODE 2 CONTROLS: TWO MAGNETS & EARTH'S MAGNETIC DIPOLE          */}
          {/* =============================================================== */}
          {params.mode === 'two_dipoles_earth' && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => updateParam('twoDipoleSubMode', 'two_magnets')}
                  className={`py-1.5 rounded-lg border text-[11px] font-bold ${
                    params.twoDipoleSubMode === 'two_magnets'
                      ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Two Bar Magnets
                </button>
                <button
                  type="button"
                  onClick={() => updateParam('twoDipoleSubMode', 'earth_dipole')}
                  className={`py-1.5 rounded-lg border text-[11px] font-bold ${
                    params.twoDipoleSubMode === 'earth_dipole'
                      ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Earth’s Dipole
                </button>
              </div>

              {params.twoDipoleSubMode === 'two_magnets' ? (
                <div className="space-y-2.5">
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Pole Configuration (12.1.B.1.iii)
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'attract_ns', label: 'N ↔ S' },
                          { id: 'repel_nn', label: 'N ↔ N' },
                          { id: 'repel_ss', label: 'S ↔ S' },
                        ] as Array<{ id: SecondMagnetOrientation; label: string }>
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateParam('secondMagnetOrientation', opt.id)}
                          className={`py-1.5 rounded-lg border text-[11px] font-bold ${
                            params.secondMagnetOrientation === opt.id
                              ? opt.id === 'attract_ns'
                                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                                : 'bg-rose-500/25 border-rose-400 text-rose-100'
                              : 'bg-slate-950 border-slate-800 text-slate-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-300 font-semibold">Center Separation d</span>
                      <span className="font-mono text-sky-300 tabular-nums">
                        {(params.magnetSeparationM * 100).toFixed(0)} cm
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.18}
                      max={0.44}
                      step={0.01}
                      value={params.magnetSeparationM}
                      onChange={(e) => updateParam('magnetSeparationM', Number(e.target.value))}
                      className="w-full accent-sky-400"
                    />
                  </label>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <label className="block space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-300 font-semibold">Compass Latitude</span>
                      <span className="font-mono text-sky-300 tabular-nums">
                        {Math.abs(params.earthLatitudeDeg).toFixed(0)}°
                        {params.earthLatitudeDeg >= 0 ? ' N' : ' S'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-90}
                      max={90}
                      step={5}
                      value={params.earthLatitudeDeg}
                      onChange={(e) => updateParam('earthLatitudeDeg', Number(e.target.value))}
                      className="w-full accent-sky-400"
                    />
                  </label>

                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() => updateParam('earthLatitudeDeg', 60)}
                      className="py-1 rounded bg-slate-900 border border-slate-700 text-[10px] font-bold text-slate-200"
                    >
                      60° N
                    </button>
                    <button
                      type="button"
                      onClick={() => updateParam('earthLatitudeDeg', 0)}
                      className="py-1 rounded bg-slate-900 border border-slate-700 text-[10px] font-bold text-slate-200"
                    >
                      Equator 0°
                    </button>
                    <button
                      type="button"
                      onClick={() => updateParam('earthLatitudeDeg', -60)}
                      className="py-1 rounded bg-slate-900 border border-slate-700 text-[10px] font-bold text-slate-200"
                    >
                      60° S
                    </button>
                  </div>

                  <div className="p-2.5 rounded-lg bg-blue-950/40 border border-blue-500/30 text-[11px] text-slate-200 leading-snug">
                    <strong className="text-sky-300">Key Fact (12.1.B.4):</strong> Earth’s Geographic
                    North sits near the internal dipole’s{' '}
                    <span className="text-blue-300 font-bold">Magnetic South</span> pole—so a
                    compass’s red North tip is attracted northward!
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* MODE 3 CONTROLS: MAGNETIC MATERIALS & ATOMIC DIPOLES            */}
          {/* =============================================================== */}
          {params.mode === 'materials_domains' && (
            <div className="space-y-3 pt-1">
              <label className="block space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Specimen Material (12.1.B.3)
                </span>
                <select
                  value={params.materialId}
                  onChange={(e) =>
                    updateParam('materialId', e.target.value as MagneticMaterialId)
                  }
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold text-slate-100 focus:outline-none focus:border-sky-400"
                >
                  {MATERIAL_OPTIONS.map((id) => (
                    <option key={id} value={id}>
                      {MAGNETIC_MATERIALS[id].name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">External Field B_ext</span>
                  <span className="font-mono text-sky-300 tabular-nums">
                    {params.fieldRemoved
                      ? '0 mT (Removed)'
                      : `${params.externalFieldMT > 0 ? '+' : ''}${params.externalFieldMT} mT`}
                  </span>
                </div>
                <input
                  type="range"
                  min={-50}
                  max={50}
                  step={2}
                  value={params.fieldRemoved ? 0 : params.externalFieldMT}
                  onChange={(e) => handleExternalFieldChange(Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </label>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => updateParam('fieldRemoved', !params.fieldRemoved)}
                  className={`py-2 px-2 rounded-lg border text-[11px] font-bold transition-colors ${
                    params.fieldRemoved
                      ? 'bg-amber-500/25 border-amber-400 text-amber-100'
                      : 'bg-sky-500/20 border-sky-400/60 text-sky-100 hover:bg-sky-500/30'
                  }`}
                >
                  {params.fieldRemoved ? 'Restore B_ext' : 'Remove B_ext'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setParams((prev) => ({
                      ...prev,
                      fieldRemoved: true,
                      remanenceSign: 0,
                    }))
                  }
                  className="py-2 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-200"
                >
                  Demagnetize
                </button>
              </div>

              <button
                type="button"
                onClick={() => updateParam('showElectronOrbits', !params.showElectronOrbits)}
                className={`w-full py-1.5 rounded-lg border text-[11px] font-bold ${
                  params.showElectronOrbits
                    ? 'bg-sky-500/15 border-sky-400/50 text-sky-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                Electron Motion Orbits (12.1.B.1): {params.showElectronOrbits ? 'ON' : 'OFF'}
              </button>

              <div className="p-2.5 rounded-lg bg-slate-950/90 border border-slate-800 space-y-1">
                <div className="text-[11px] font-bold text-amber-300">
                  {result.material.behaviorHeadline}
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  {result.material.spec.summary}
                </p>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* MODE 4 CONTROLS: MAGNETIC PERMEABILITY μ(B_0, T, θ) LAB         */}
          {/* =============================================================== */}
          {params.mode === 'permeability_lab' && (
            <div className="space-y-3 pt-1">
              <label className="block space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Core Material (12.1.C.1–3)
                </span>
                <select
                  value={params.permMaterialId}
                  onChange={(e) =>
                    updateParam('permMaterialId', e.target.value as MagneticMaterialId)
                  }
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold text-slate-100 focus:outline-none focus:border-sky-400"
                >
                  {PERM_MATERIAL_OPTIONS.map((id) => (
                    <option key={id} value={id}>
                      {MAGNETIC_MATERIALS[id].name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">External Field Strength B₀</span>
                  <span className="font-mono text-sky-300 tabular-nums">
                    {params.appliedB0MT.toFixed(0)} mT
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={120}
                  step={2}
                  value={params.appliedB0MT}
                  onChange={(e) => updateParam('appliedB0MT', Number(e.target.value))}
                  className="w-full accent-sky-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Temperature T</span>
                  <span
                    className={`font-mono tabular-nums ${
                      result.permeability.isAboveCurie ? 'text-rose-300 font-bold' : 'text-sky-300'
                    }`}
                  >
                    {params.temperatureK} K
                  </span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={1400}
                  step={10}
                  value={params.temperatureK}
                  onChange={(e) => updateParam('temperatureK', Number(e.target.value))}
                  className="w-full accent-amber-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">Crystal Orientation θ</span>
                  <span className="font-mono text-sky-300 tabular-nums">
                    {params.orientationDeg}° ({params.orientationDeg <= 15 ? 'Easy' : params.orientationDeg >= 75 ? 'Hard' : 'Mid'})
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={90}
                  step={5}
                  value={params.orientationDeg}
                  onChange={(e) => updateParam('orientationDeg', Number(e.target.value))}
                  className="w-full accent-violet-400"
                />
              </label>

              <div className="p-2.5 rounded-lg bg-slate-950/90 border border-slate-800 text-[11px] text-slate-300 leading-snug">
                <strong className="text-sky-300">Vacuum Reference (12.1.C.2):</strong> μ₀ = 4π × 10⁻⁷
                T·m/A is strictly constant. In matter, μ varies with{' '}
                <strong className="text-amber-300">temperature, orientation, and external field strength</strong>.
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Right AP CED Skills Analysis Panel */}
      <Mag121AnalysisPanel
        params={params}
        result={result}
        activeTab={activeSkillTab}
        onSelectTab={setActiveSkillTab}
        onApplyPreset={applyPreset}
      />

      {/* Bottom Live Essential Knowledge Insight Bar */}
      <div className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-20 max-w-[740px] w-[calc(100vw-680px)] min-w-[360px]">
        <div className="px-4 py-2 rounded-xl bg-[var(--surface-elevated)]/95 border border-sky-500/30 shadow-xl flex items-center gap-3 text-xs">
          <span className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-[10px] font-mono font-bold text-sky-200 whitespace-nowrap">
            {result.activeEkTag}
          </span>
          <span className="text-slate-200 truncate">{result.activeSummary}</span>
        </div>
      </div>

      {/* AP Physics C CED Topic 12.1 Reference Modal */}
      {showCedModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ced-121-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[var(--surface-elevated)] border border-sky-400/40 shadow-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-sky-500/20 pb-3">
              <div>
                <div className="text-[11px] font-mono font-bold text-sky-400">
                  AP PHYSICS C: ELECTRICITY & MAGNETISM · UNIT 12
                </div>
                <h2 id="ced-121-modal-title" className="text-lg font-extrabold text-white mt-0.5">
                  Topic 12.1: Magnetic Fields — Course Framework Requirements
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                aria-label="Close CED 12.1 Reference"
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-200 leading-relaxed">
              <div className="p-3 rounded-xl bg-slate-950/70 border border-sky-500/25 space-y-1.5">
                <div className="font-bold text-sky-300">
                  LO 12.1.A — Describe the properties of a magnetic field.
                </div>
                <ul className="list-disc pl-4 space-y-1 text-slate-300">
                  <li>
                    <strong>12.1.A.1:</strong> Vector field determining magnetic force on moving
                    charges, electric currents, or magnetic materials; produced by magnetic dipoles
                    (north &amp; south polarity), never by monopoles.
                  </li>
                  <li>
                    <strong>12.1.A.2:</strong> Represented using vector field maps.
                  </li>
                  <li>
                    <strong>12.1.A.3:</strong> Magnetic field lines form closed loops as described
                    by Gauss’s law for magnetism (Maxwell’s 2nd equation):{' '}
                    <span className="font-mono text-sky-200 font-bold">∮ B · dA = 0</span>. In a
                    bar magnet, external lines point away from North and return to South (closing
                    internally S → N).
                  </li>
                </ul>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/70 border border-amber-500/25 space-y-1.5">
                <div className="font-bold text-amber-300">
                  LO 12.1.B — Describe magnetic behavior from configurations of magnetic dipoles.
                </div>
                <ul className="list-disc pl-4 space-y-1 text-slate-300">
                  <li>
                    <strong>12.1.B.1:</strong> Dipoles arise from circular/rotational motion of
                    electric charges (electrons). Breaking a magnet yields two complete N–S dipoles;
                    like poles repel, opposite poles attract; dipole field decreases with distance.
                  </li>
                  <li>
                    <strong>12.1.B.2:</strong> A magnetic dipole (e.g., compass) tends to align
                    with the local magnetic field.
                  </li>
                  <li>
                    <strong>12.1.B.3:</strong> Ferromagnetic (Fe, Ni, Co) can be permanently
                    magnetized; Paramagnetic (Al, Ti, Mg) align weakly and lose alignment when
                    B_ext is removed; Diamagnetism exists in ALL materials (weak dipole alignment
                    opposite B_ext).
                  </li>
                  <li>
                    <strong>12.1.B.4:</strong> Earth’s magnetic field may be approximated as a
                    magnetic dipole.
                  </li>
                </ul>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/70 border border-emerald-500/25 space-y-1.5">
                <div className="font-bold text-emerald-300">
                  LO 12.1.C — Describe the magnetic permeability of a material.
                </div>
                <ul className="list-disc pl-4 space-y-1 text-slate-300">
                  <li>
                    <strong>12.1.C.1:</strong> Permeability μ measures the amount of magnetization
                    in a material in response to an external magnetic field.
                  </li>
                  <li>
                    <strong>12.1.C.2:</strong> Free space has constant vacuum permeability{' '}
                    <span className="font-mono text-emerald-200 font-bold">
                      μ₀ = 4π × 10⁻⁷ T·m/A
                    </span>
                    .
                  </li>
                  <li>
                    <strong>12.1.C.3:</strong> Matter’s permeability differs from μ₀ and is NOT
                    constant—it varies with temperature, orientation, and external field strength.
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-sky-500/20">
              <span className="text-[11px] font-mono text-slate-400">
                Suggested Skills: 1.A · 2.C · 3.B · 3.C
              </span>
              <button
                type="button"
                onClick={() => setShowCedModal(false)}
                className="px-4 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold transition-colors"
              >
                Return to Lab
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
