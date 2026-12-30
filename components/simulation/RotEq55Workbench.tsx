'use client';
import { useSceneSnapshotBridge } from '@/lib/services/sceneBridge';

import React, { useCallback, useMemo, useState } from 'react';
import {
  Anchor,
  BookOpen,
  Compass,
  Grid2x2,
  Pause,
  Play,
  RotateCcw,
  Scale,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { MathFormula } from '@/components/ui/MathFormula';
import {
  DEFAULT_ROTEQ55_PARAMS,
  computeRotEq55State,
  type MatrixForceInput,
  type RotEq55Mode,
  type RotEq55Params,
} from '@/lib/physics/rotational-equilibrium-5-5';
import { RotEq55Viewport } from './roteq55/RotEq55Viewport';
import { RotEq55AnalysisPanel } from './roteq55/RotEq55AnalysisPanel';

export interface RotEq55WorkbenchProps {
  externalViewMode?: '3d' | '2d';
}

export function RotEq55Workbench({
  externalViewMode = '3d',
}: RotEq55WorkbenchProps) {
  const [params, setParams] = useState<RotEq55Params>(DEFAULT_ROTEQ55_PARAMS);
  const [selectedMatrixForceIdx, setSelectedMatrixForceIdx] = useState<0 | 1>(0);

  useSceneSnapshotBridge(
    'roteq55',
    () => ({ params, selectedMatrixForceIdx }),
    saved => {
      if (saved.params && typeof saved.params === 'object') {
        setParams(prev => ({ ...prev, ...(saved.params as typeof prev) }));
      }
      if (typeof saved.selectedMatrixForceIdx === 'number' && Number.isFinite(saved.selectedMatrixForceIdx)) setSelectedMatrixForceIdx(saved.selectedMatrixForceIdx === 1 ? 1 : 0);
    }
  );
  const [showCedModal, setShowCedModal] = useState<boolean>(false);
  const [resetSimNonce, setResetSimNonce] = useState<number>(0);

  const result = useMemo(() => computeRotEq55State(params), [params]);

  const updateParam = useCallback(
    <K extends keyof RotEq55Params>(key: K, value: RotEq55Params[K]) => {
      setParams((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const handleApplyPreset = useCallback((preset: Partial<RotEq55Params>) => {
    setResetSimNonce((n) => n + 1);
    setParams((prev) => ({ ...prev, ...preset }));
  }, []);

  const updateMatrixForce = useCallback(
    <K extends keyof MatrixForceInput>(
      idx: 0 | 1,
      key: K,
      value: MatrixForceInput[K],
    ) => {
      setParams((prev) => {
        const next: [MatrixForceInput, MatrixForceInput] = [
          { ...prev.matrixForces[0] },
          { ...prev.matrixForces[1] },
        ];
        next[idx] = { ...next[idx], [key]: value };
        return { ...prev, matrixForces: next };
      });
    },
    [],
  );

  const modeButtons: Array<{
    id: RotEq55Mode;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'equilibrium_matrix', label: '2×2 Eq. Matrix', icon: <Grid2x2 className="w-3.5 h-3.5" /> },
    { id: 'dynamic_spin', label: 'Constant ω Lab', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'static_beam', label: 'Beam & Supports', icon: <Scale className="w-3.5 h-3.5" /> },
    { id: 'cantilever_cable', label: 'Wall & Cable', icon: <Anchor className="w-3.5 h-3.5" /> },
  ];

  const activeMatrixForce = params.matrixForces[selectedMatrixForceIdx];

  const bottomInsight = useMemo(() => {
    if (params.mode === 'equilibrium_matrix') {
      const m = result.matrix;
      if (m.quadrant === 'rotational_only') {
        return `EK 5.5.A.1: Rotational equilibrium ONLY — Στ = ${m.netTorqueZNm.toFixed(1)} N·m (ω stays constant) while |ΣF| = ${m.netForceMagN.toFixed(1)} N accelerates the CM.`;
      }
      if (m.quadrant === 'translational_only') {
        return `EK 5.5.A.1 & 5.5.A.2: Pure torque couple — ΣF = 0 N (CM stays put) while Στ = ${m.netTorqueZNm.toFixed(1)} N·m drives α = ${m.alphaRadS2.toFixed(2)} rad/s².`;
      }
      if (m.quadrant === 'both') {
        return `EK 5.5.A.1: Complete mechanical equilibrium — both ΣF = 0 N and Στ = 0 N·m, so v_cm and ω remain strictly constant.`;
      }
      return `EK 5.5.A.2: Neither equilibrium holds — |ΣF| = ${m.netForceMagN.toFixed(1)} N accelerates the CM and Στ = ${m.netTorqueZNm.toFixed(1)} N·m changes ω (α = ${m.alphaRadS2.toFixed(2)} rad/s²).`;
    }
    if (params.mode === 'dynamic_spin') {
      const s = result.spin;
      if (s.isDynamicCruiseEq) {
        return `EK 5.5.A.1.iii: Dynamic rotational equilibrium — Στ = 0 N·m maintains constant nonzero ω = ${s.initialOmegaRadS.toFixed(1)} rad/s without needing a net torque.`;
      }
      if (s.isStaticEq) {
        return `EK 5.5.A.1.ii–iii: Static rotational equilibrium — Στ = 0 N·m with ω₀ = 0 rad/s keeps the flywheel at rest.`;
      }
      return `EK 5.5.A.2: Unbalanced torques (Στ = ${s.netTorqueNm.toFixed(1)} N·m) force angular velocity to change at α = ${s.alphaRadS2.toFixed(2)} rad/s².`;
    }
    if (params.mode === 'static_beam') {
      const b = result.beam;
      if (b.isTipping) {
        return `EK 5.5.A.2: Overhang tipping! Load beyond ${b.maxOverhangLoadPosM.toFixed(2)} m lifts one support to 0 N, leaving unbalanced Στ = ${b.tippingTorqueNm.toFixed(1)} N·m.`;
      }
      return `EK 5.5.A.1.ii: Pivot-independent equilibrium — Στ = 0 N·m about x_p = ${b.chosenPivotM.toFixed(2)} m gives N_A = ${b.normalAN.toFixed(1)} N, N_B = ${b.normalBN.toFixed(1)} N.`;
    }
    const c = result.cantilever;
    if (c.isRotationalEq) {
      return `EK 5.5.A.1.i–ii: Balanced cantilever — T = ${c.activeTensionN.toFixed(1)} N (lever arm r⊥ = ${c.leverArmCableM.toFixed(2)} m) with hinge H = (${c.hingeHxN.toFixed(1)}, ${c.hingeHyN.toFixed(1)}) N.`;
    }
    return `EK 5.5.A.2: Manual T = ${c.activeTensionN.toFixed(1)} N ≠ T_eq (${c.equilibriumTensionN.toFixed(1)} N) ⇒ unbalanced hinge torque Στ = ${c.netTorqueHingeNm.toFixed(1)} N·m (α = ${c.alphaRadS2.toFixed(2)} rad/s²).`;
  }, [params.mode, result]);

  return (
    <div
      data-testid="roteq55-workbench"
      className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)] select-none"
    >
      {/* Full-Bleed 3D / 2D WebGL Viewport */}
      <RotEq55Viewport
        params={params}
        result={result}
        viewMode={externalViewMode}
        resetSimNonce={resetSimNonce}
      />

      {/* Top Center Topic 5.5 Equation & CED Badge */}
      <div
        data-testid="roteq55-header-badge"
        className="fixed top-[68px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-1.5 rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/30 shadow-xl"
      >
        <div className="flex items-center gap-2">
          <Scale className="w-4 h-4 text-emerald-400" />
          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.14em] text-emerald-300">
            Topic 5.5 • Rotational Equilibrium
          </span>
        </div>
        <div className="h-4 w-px bg-emerald-500/25" />
        <MathFormula formulaKey="sim-roteq55-header" className="text-emerald-100 text-xs" />
        <button
          type="button"
          data-testid="roteq55-ced-btn"
          onClick={() => setShowCedModal(true)}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/25 transition-colors cursor-pointer"
        >
          <BookOpen className="w-3 h-3" />
          CED 5.5
        </button>
      </div>

      {/* Left Controls Dock */}
      <aside
        data-testid="roteq55-controls-dock"
        className="fixed left-4 top-[68px] bottom-14 w-[300px] z-20 flex flex-col rounded-xl bg-[var(--surface-elevated)]/95 border border-emerald-500/25 shadow-2xl overflow-hidden text-emerald-50"
      >
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {/* Mode Selector (2x2) */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-emerald-300/85">
              Interactive Apparatus
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {modeButtons.map((mb) => {
                const active = params.mode === mb.id;
                return (
                  <button
                    key={mb.id}
                    type="button"
                    data-testid={`roteq55-mode-${mb.id}`}
                    onClick={() => {
                      setResetSimNonce((n) => n + 1);
                      setParams((prev) => ({ ...prev, mode: mb.id, isPlaying: false }));
                    }}
                    className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-500/22 border-emerald-400 text-emerald-50 shadow-sm'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/45 hover:text-emerald-50'
                    }`}
                  >
                    <span className="text-emerald-300">{mb.icon}</span>
                    <span className="truncate">{mb.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2x2 Live Telemetry Readout */}
          <div
            data-testid="roteq55-telemetry-grid"
            className="grid grid-cols-2 gap-1.5 p-2 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20"
          >
            <div className="px-2 py-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
              <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300/75">
                Net Torque <span className="normal-case">Στ</span>
              </div>
              <div
                data-testid="roteq55-readout-torque"
                className={`text-sm font-mono font-bold tabular-nums ${
                  result.activeIsRotationalEq ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {Math.abs(result.activeNetTorqueNm) < 0.05 ? '0.0' : `${result.activeNetTorqueNm > 0 ? '+' : ''}${result.activeNetTorqueNm.toFixed(1)}`}{' '}
                <span className="text-[10px] font-normal">N·m</span>
              </div>
            </div>

            <div className="px-2 py-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
              <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300/75">
                Net Force <span className="normal-case">|ΣF|</span>
              </div>
              <div
                data-testid="roteq55-readout-force"
                className={`text-sm font-mono font-bold tabular-nums ${
                  result.activeIsTranslationalEq ? 'text-emerald-300' : 'text-sky-300'
                }`}
              >
                {result.activeNetForceN.toFixed(1)} <span className="text-[10px] font-normal">N</span>
              </div>
            </div>

            <div className="px-2 py-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
              <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300/75">
                Angular Accel <span className="normal-case">α</span>
              </div>
              <div
                data-testid="roteq55-readout-alpha"
                className={`text-sm font-mono font-bold tabular-nums ${
                  Math.abs(result.activeAlphaRadS2) < 0.05 ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {Math.abs(result.activeAlphaRadS2) < 0.005 ? '0.00' : `${result.activeAlphaRadS2 > 0 ? '+' : ''}${result.activeAlphaRadS2.toFixed(2)}`}{' '}
                <span className="text-[10px] font-normal">rad/s²</span>
              </div>
            </div>

            <div className="px-2 py-1.5 rounded bg-[var(--surface-elevated)] border border-emerald-500/15">
              <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300/75">
                State (5.5.A)
              </div>
              <div
                data-testid="roteq55-readout-status"
                className={`text-[11px] font-mono font-bold leading-tight truncate ${
                  result.activeIsRotationalEq ? 'text-emerald-300' : 'text-amber-300'
                }`}
                title={result.activeStatusLabel}
              >
                {result.activeStatusLabel}
              </div>
            </div>
          </div>

          {/* Play / Pause / Reset Bar */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="roteq55-play-toggle"
              onClick={() => updateParam('isPlaying', !params.isPlaying)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-mono font-semibold transition-colors cursor-pointer ${
                params.isPlaying
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200 hover:bg-amber-500/30'
                  : 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100 hover:bg-emerald-500/30'
              }`}
            >
              {params.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {params.isPlaying ? 'Pause Motion' : 'Run Motion'}
            </button>
            <button
              type="button"
              data-testid="roteq55-reset-btn"
              onClick={() => {
                setResetSimNonce((n) => n + 1);
                updateParam('isPlaying', false);
              }}
              aria-label="Reset motion state"
              className="px-2.5 py-2 rounded-lg bg-[var(--surface-elevated)] border border-emerald-500/25 text-emerald-200 hover:border-emerald-400/50 transition-colors cursor-pointer"
              title="Reset pose and velocity"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* ================= MODE 1: 2x2 EQUILIBRIUM MATRIX ================= */}
          {params.mode === 'equilibrium_matrix' && (
            <div className="space-y-2.5">
              {/* EK 5.5.A.1 Quadrant Presets */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/85">
                    EK 5.5.A.1 Quadrants
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400/80">
                    {result.matrix.isTranslationalEq ? 'ΣF=0' : 'ΣF≠0'} •{' '}
                    {result.matrix.isRotationalEq ? 'Στ=0' : 'Στ≠0'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    data-testid="roteq55-preset-both"
                    onClick={() =>
                      handleApplyPreset({
                        isPlaying: false,
                        matrixInitialOmega: 0,
                        matrixForces: [
                          { id: 'F1', label: 'F₁', color: '#38bdf8', positionFromCmM: 0, magnitudeN: 20, angleDeg: 90 },
                          { id: 'F2', label: 'F₂', color: '#34d399', positionFromCmM: 0, magnitudeN: 20, angleDeg: -90 },
                        ],
                      })
                    }
                    className={`px-2 py-1.5 rounded-md border text-[10px] font-mono text-left transition-colors cursor-pointer ${
                      result.matrix.quadrant === 'both'
                        ? 'bg-emerald-500/22 border-emerald-400 text-emerald-100'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/45'
                    }`}
                  >
                    Both Eq. (0, 0)
                  </button>
                  <button
                    type="button"
                    data-testid="roteq55-preset-rot-only"
                    onClick={() =>
                      handleApplyPreset({
                        isPlaying: false,
                        matrixInitialOmega: 0,
                        matrixForces: [
                          { id: 'F1', label: 'F₁', color: '#38bdf8', positionFromCmM: -1.2, magnitudeN: 20, angleDeg: 90 },
                          { id: 'F2', label: 'F₂', color: '#34d399', positionFromCmM: 1.2, magnitudeN: 20, angleDeg: 90 },
                        ],
                      })
                    }
                    className={`px-2 py-1.5 rounded-md border text-[10px] font-mono text-left transition-colors cursor-pointer ${
                      result.matrix.quadrant === 'rotational_only'
                        ? 'bg-sky-500/22 border-sky-400 text-sky-100'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/45'
                    }`}
                  >
                    Rot. Only (Στ=0)
                  </button>
                  <button
                    type="button"
                    data-testid="roteq55-preset-trans-only"
                    onClick={() =>
                      handleApplyPreset({
                        isPlaying: false,
                        matrixInitialOmega: 0,
                        matrixForces: [
                          { id: 'F1', label: 'F₁', color: '#38bdf8', positionFromCmM: -1.2, magnitudeN: 20, angleDeg: -90 },
                          { id: 'F2', label: 'F₂', color: '#34d399', positionFromCmM: 1.2, magnitudeN: 20, angleDeg: 90 },
                        ],
                      })
                    }
                    className={`px-2 py-1.5 rounded-md border text-[10px] font-mono text-left transition-colors cursor-pointer ${
                      result.matrix.quadrant === 'translational_only'
                        ? 'bg-amber-500/22 border-amber-400 text-amber-100'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/45'
                    }`}
                  >
                    Trans. Only (ΣF=0)
                  </button>
                  <button
                    type="button"
                    data-testid="roteq55-preset-neither"
                    onClick={() =>
                      handleApplyPreset({
                        isPlaying: false,
                        matrixInitialOmega: 0,
                        matrixForces: [
                          { id: 'F1', label: 'F₁', color: '#38bdf8', positionFromCmM: -0.6, magnitudeN: 10, angleDeg: 90 },
                          { id: 'F2', label: 'F₂', color: '#34d399', positionFromCmM: 1.4, magnitudeN: 28, angleDeg: 90 },
                        ],
                      })
                    }
                    className={`px-2 py-1.5 rounded-md border text-[10px] font-mono text-left transition-colors cursor-pointer ${
                      result.matrix.quadrant === 'neither'
                        ? 'bg-rose-500/22 border-rose-400 text-rose-100'
                        : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/80 hover:border-emerald-400/45'
                    }`}
                  >
                    Neither (ΣF,Στ≠0)
                  </button>
                </div>
              </div>

              {/* Force Editor Tabs */}
              <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-2.5">
                <div className="grid grid-cols-2 gap-1">
                  {params.matrixForces.map((f, i) => {
                    const active = selectedMatrixForceIdx === i;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        data-testid={`roteq55-select-${f.id.toLowerCase()}`}
                        onClick={() => setSelectedMatrixForceIdx(i as 0 | 1)}
                        className={`px-2 py-1.5 rounded border text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                          active
                            ? i === 0
                              ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                              : 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                            : 'bg-[var(--surface-elevated)] border-emerald-500/15 text-emerald-200/70 hover:text-emerald-100'
                        }`}
                      >
                        Edit {f.label} ({f.magnitudeN.toFixed(0)} N)
                      </button>
                    );
                  })}
                </div>

                {/* Position from CM */}
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/85">Position r from CM</span>
                    <span className="text-emerald-300 tabular-nums">
                      {activeMatrixForce.positionFromCmM >= 0 ? '+' : ''}
                      {activeMatrixForce.positionFromCmM.toFixed(2)} m
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-1.8}
                    max={1.8}
                    step={0.1}
                    value={activeMatrixForce.positionFromCmM}
                    onChange={(e) =>
                      updateMatrixForce(selectedMatrixForceIdx, 'positionFromCmM', Number(e.target.value))
                    }
                    className="w-full accent-emerald-400"
                  />
                </label>

                {/* Magnitude */}
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/85">Force Magnitude |{activeMatrixForce.label}|</span>
                    <span className="text-emerald-300 tabular-nums">
                      {activeMatrixForce.magnitudeN.toFixed(0)} N
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    step={1}
                    value={activeMatrixForce.magnitudeN}
                    onChange={(e) =>
                      updateMatrixForce(selectedMatrixForceIdx, 'magnitudeN', Number(e.target.value))
                    }
                    className="w-full accent-emerald-400"
                  />
                </label>

                {/* Angle */}
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/85">Direction Angle θ</span>
                    <span className="text-emerald-300 tabular-nums">
                      {activeMatrixForce.angleDeg.toFixed(0)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={15}
                    value={activeMatrixForce.angleDeg}
                    onChange={(e) =>
                      updateMatrixForce(selectedMatrixForceIdx, 'angleDeg', Number(e.target.value))
                    }
                    className="w-full accent-emerald-400"
                  />
                </label>
              </div>

              {/* Initial Omega & Point-Mass FBD Overlay */}
              <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-2">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/85">Initial Spin ω₀</span>
                    <span className="text-emerald-300 tabular-nums">
                      {params.matrixInitialOmega >= 0 ? '+' : ''}
                      {params.matrixInitialOmega.toFixed(1)} rad/s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-3.0}
                    max={3.0}
                    step={0.2}
                    value={params.matrixInitialOmega}
                    onChange={(e) => {
                      setResetSimNonce((n) => n + 1);
                      updateParam('matrixInitialOmega', Number(e.target.value));
                    }}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="flex items-center justify-between text-[11px] text-emerald-100/90 cursor-pointer">
                  <span>Show Point-Mass FBD Overlay</span>
                  <input
                    type="checkbox"
                    checked={params.showPointMassFbd}
                    onChange={(e) => updateParam('showPointMassFbd', e.target.checked)}
                    className="accent-emerald-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* ================= MODE 2: CONSTANT ω LAB ================= */}
          {params.mode === 'dynamic_spin' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  data-testid="roteq55-spin-static"
                  onClick={() =>
                    handleApplyPreset({
                      isPlaying: true,
                      flywheelInitialOmega: 0.0,
                      ccwForceN: 20,
                      ccwRadiusM: 1.0,
                      cwForceN: 20,
                      cwRadiusM: 1.0,
                      bearingDragNm: 0,
                    })
                  }
                  className="px-2 py-1.5 rounded-md bg-[var(--surface-canvas)] border border-emerald-500/25 text-[10px] font-mono text-emerald-200 hover:border-emerald-400 cursor-pointer"
                >
                  Static Rest (ω=0)
                </button>
                <button
                  type="button"
                  data-testid="roteq55-spin-cruise"
                  onClick={() =>
                    handleApplyPreset({
                      isPlaying: true,
                      flywheelInitialOmega: 2.5,
                      ccwForceN: 24,
                      ccwRadiusM: 1.0,
                      cwForceN: 16,
                      cwRadiusM: 1.5,
                      bearingDragNm: 0,
                    })
                  }
                  className="px-2 py-1.5 rounded-md bg-emerald-500/15 border border-emerald-400/50 text-[10px] font-mono text-emerald-100 hover:bg-emerald-500/25 cursor-pointer"
                >
                  Steady Cruise
                </button>
                <button
                  type="button"
                  data-testid="roteq55-spin-balance"
                  onClick={() => {
                    const targetCw = Math.min(
                      60,
                      Math.max(0, (params.ccwForceN * params.ccwRadiusM) / Math.max(0.4, params.cwRadiusM)),
                    );
                    handleApplyPreset({
                      cwForceN: Number(targetCw.toFixed(1)),
                      bearingDragNm: 0,
                    });
                  }}
                  className="px-2 py-1.5 rounded-md bg-sky-500/15 border border-sky-400/45 text-[10px] font-mono text-sky-100 hover:bg-sky-500/25 cursor-pointer"
                >
                  Snap Στ = 0
                </button>
                <button
                  type="button"
                  data-testid="roteq55-spin-unbalanced"
                  onClick={() =>
                    handleApplyPreset({
                      isPlaying: true,
                      flywheelInitialOmega: 1.0,
                      ccwForceN: 36,
                      ccwRadiusM: 1.2,
                      cwForceN: 12,
                      cwRadiusM: 1.0,
                      bearingDragNm: 0,
                    })
                  }
                  className="px-2 py-1.5 rounded-md bg-amber-500/15 border border-amber-400/45 text-[10px] font-mono text-amber-100 hover:bg-amber-500/25 cursor-pointer"
                >
                  Unbalanced Spin
                </button>
              </div>

              <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-2">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/85">Initial Angular Vel ω₀</span>
                    <span className="text-emerald-300 tabular-nums">
                      {params.flywheelInitialOmega >= 0 ? '+' : ''}
                      {params.flywheelInitialOmega.toFixed(1)} rad/s
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-4.0}
                    max={4.0}
                    step={0.1}
                    value={params.flywheelInitialOmega}
                    onChange={(e) => {
                      setResetSimNonce((n) => n + 1);
                      updateParam('flywheelInitialOmega', Number(e.target.value));
                    }}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-300">CCW Tangential F₁</span>
                    <span className="text-emerald-200 tabular-nums">
                      {params.ccwForceN.toFixed(1)} N @ {params.ccwRadiusM.toFixed(2)} m
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    step={1}
                    value={params.ccwForceN}
                    onChange={(e) => updateParam('ccwForceN', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/80">CCW Rim Radius r₁</span>
                    <span className="text-emerald-300 tabular-nums">
                      {params.ccwRadiusM.toFixed(2)} m (τ = +{(params.ccwForceN * params.ccwRadiusM).toFixed(1)})
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={1.6}
                    step={0.05}
                    value={params.ccwRadiusM}
                    onChange={(e) => updateParam('ccwRadiusM', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-amber-300">CW Tangential F₂</span>
                    <span className="text-amber-200 tabular-nums">
                      {params.cwForceN.toFixed(1)} N @ {params.cwRadiusM.toFixed(2)} m
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    step={1}
                    value={params.cwForceN}
                    onChange={(e) => updateParam('cwForceN', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/80">CW Rim Radius r₂</span>
                    <span className="text-amber-300 tabular-nums">
                      {params.cwRadiusM.toFixed(2)} m (τ = -{(params.cwForceN * params.cwRadiusM).toFixed(1)})
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={1.6}
                    step={0.05}
                    value={params.cwRadiusM}
                    onChange={(e) => updateParam('cwRadiusM', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/80">Rotational Inertia I</span>
                    <span className="text-emerald-300 tabular-nums">
                      {params.flywheelInertiaKgM2.toFixed(1)} kg·m²
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1.0}
                    max={8.0}
                    step={0.5}
                    value={params.flywheelInertiaKgM2}
                    onChange={(e) => updateParam('flywheelInertiaKgM2', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-rose-300/90">Bearing Drag τ_drag</span>
                    <span className="text-rose-200 tabular-nums">
                      {params.bearingDragNm.toFixed(1)} N·m
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={12}
                    step={0.5}
                    value={params.bearingDragNm}
                    onChange={(e) => updateParam('bearingDragNm', Number(e.target.value))}
                    className="w-full accent-rose-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* ================= MODE 3: STATIC BEAM & DUAL SUPPORTS ================= */}
          {params.mode === 'static_beam' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  data-testid="roteq55-pivot-a"
                  onClick={() => updateParam('chosenPivotM', params.supportAM)}
                  className="px-2 py-1.5 rounded-md bg-[var(--surface-canvas)] border border-emerald-500/25 text-[10px] font-mono text-emerald-200 hover:border-emerald-400 cursor-pointer"
                >
                  Pivot at A ({params.supportAM.toFixed(1)}m)
                </button>
                <button
                  type="button"
                  data-testid="roteq55-pivot-cm"
                  onClick={() => updateParam('chosenPivotM', params.beamLengthM / 2)}
                  className="px-2 py-1.5 rounded-md bg-[var(--surface-canvas)] border border-emerald-500/25 text-[10px] font-mono text-emerald-200 hover:border-emerald-400 cursor-pointer"
                >
                  Pivot at CM ({(params.beamLengthM / 2).toFixed(1)}m)
                </button>
                <button
                  type="button"
                  data-testid="roteq55-pivot-b"
                  onClick={() => updateParam('chosenPivotM', params.supportBM)}
                  className="px-2 py-1.5 rounded-md bg-[var(--surface-canvas)] border border-emerald-500/25 text-[10px] font-mono text-emerald-200 hover:border-emerald-400 cursor-pointer"
                >
                  Pivot at B ({params.supportBM.toFixed(1)}m)
                </button>
                <button
                  type="button"
                  data-testid="roteq55-beam-tip"
                  onClick={() =>
                    handleApplyPreset({
                      isPlaying: true,
                      supportAM: 0.5,
                      supportBM: 2.6,
                      loadMassKg: 14,
                      loadPosM: 3.8,
                      chosenPivotM: 2.6,
                    })
                  }
                  className="px-2 py-1.5 rounded-md bg-rose-500/15 border border-rose-400/45 text-[10px] font-mono text-rose-100 hover:bg-rose-500/25 cursor-pointer"
                >
                  Tip Overhang
                </button>
              </div>

              {/* Support Reactions Summary */}
              <div className="grid grid-cols-2 gap-1.5 p-2 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 text-[11px] font-mono">
                <div className="px-2 py-1 rounded bg-[var(--surface-elevated)]">
                  <div className="text-[9px] text-emerald-300/70">SUPPORT N_A</div>
                  <div className="font-bold text-emerald-300 tabular-nums">
                    {result.beam.normalAN.toFixed(1)} N
                  </div>
                </div>
                <div className="px-2 py-1 rounded bg-[var(--surface-elevated)]">
                  <div className="text-[9px] text-sky-300/70">SUPPORT N_B</div>
                  <div className="font-bold text-sky-300 tabular-nums">
                    {result.beam.normalBN.toFixed(1)} N
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-2">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-amber-300">Load Position x_load</span>
                    <span className="text-amber-200 tabular-nums">{params.loadPosM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={3.9}
                    step={0.05}
                    value={params.loadPosM}
                    onChange={(e) => updateParam('loadPosM', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/85">Load Mass m</span>
                    <span className="text-emerald-300 tabular-nums">{params.loadMassKg.toFixed(1)} kg</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={25}
                    step={1}
                    value={params.loadMassKg}
                    onChange={(e) => updateParam('loadMassKg', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/85">Beam Mass M</span>
                    <span className="text-emerald-300 tabular-nums">{params.beamMassKg.toFixed(1)} kg</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={16}
                    step={1}
                    value={params.beamMassKg}
                    onChange={(e) => updateParam('beamMassKg', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-300">Support A Position</span>
                    <span className="text-emerald-200 tabular-nums">{params.supportAM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1.8}
                    step={0.1}
                    value={params.supportAM}
                    onChange={(e) => updateParam('supportAM', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-sky-300">Support B Position</span>
                    <span className="text-sky-200 tabular-nums">{params.supportBM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={2.2}
                    max={3.8}
                    step={0.1}
                    value={params.supportBM}
                    onChange={(e) => updateParam('supportBM', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-amber-200">Reference Pivot x_p</span>
                    <span className="text-amber-300 tabular-nums">{params.chosenPivotM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.0}
                    max={4.0}
                    step={0.1}
                    value={params.chosenPivotM}
                    onChange={(e) => updateParam('chosenPivotM', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* ================= MODE 4: WALL & CABLE CANTILEVER ================= */}
          {params.mode === 'cantilever_cable' && (
            <div className="space-y-2.5">
              {/* Auto vs Manual Tension */}
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  data-testid="roteq55-cable-auto"
                  onClick={() => {
                    setResetSimNonce((n) => n + 1);
                    updateParam('manualTensionMode', false);
                  }}
                  className={`px-2 py-1.5 rounded-md border text-[10px] font-mono transition-colors cursor-pointer ${
                    !params.manualTensionMode
                      ? 'bg-emerald-500/22 border-emerald-400 text-emerald-100'
                      : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75'
                  }`}
                >
                  Auto-Eq. T_eq
                </button>
                <button
                  type="button"
                  data-testid="roteq55-cable-manual"
                  onClick={() => {
                    setResetSimNonce((n) => n + 1);
                    setParams((prev) => ({
                      ...prev,
                      manualTensionMode: true,
                      manualTensionN: Math.round(result.cantilever.equilibriumTensionN * 0.72),
                    }));
                  }}
                  className={`px-2 py-1.5 rounded-md border text-[10px] font-mono transition-colors cursor-pointer ${
                    params.manualTensionMode
                      ? 'bg-amber-500/22 border-amber-400 text-amber-100'
                      : 'bg-[var(--surface-canvas)] border-emerald-500/20 text-emerald-200/75'
                  }`}
                >
                  Manual T Test
                </button>
              </div>

              {/* Cable & Hinge Summary */}
              <div className="grid grid-cols-2 gap-1.5 p-2 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 text-[11px] font-mono">
                <div className="px-2 py-1 rounded bg-[var(--surface-elevated)]">
                  <div className="text-[9px] text-sky-300/75">CABLE T / T_eq</div>
                  <div className="font-bold text-sky-300 tabular-nums">
                    {result.cantilever.activeTensionN.toFixed(0)} /{' '}
                    {result.cantilever.equilibriumTensionN.toFixed(0)} N
                  </div>
                </div>
                <div className="px-2 py-1 rounded bg-[var(--surface-elevated)]">
                  <div className="text-[9px] text-emerald-300/75">HINGE |H|</div>
                  <div className="font-bold text-emerald-300 tabular-nums">
                    {result.cantilever.hingeMagN.toFixed(1)} N ({result.cantilever.hingeAngleDeg.toFixed(0)}°)
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-2">
                {params.manualTensionMode && (
                  <div className="space-y-1 pb-1.5 border-b border-emerald-500/15">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-amber-300">Manual Tension T</span>
                      <span className="text-amber-200 tabular-nums">{params.manualTensionN.toFixed(0)} N</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={700}
                      step={5}
                      value={params.manualTensionN}
                      onChange={(e) => updateParam('manualTensionN', Number(e.target.value))}
                      className="w-full accent-amber-400"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleApplyPreset({
                          manualTensionN: Math.round(result.cantilever.equilibriumTensionN),
                        })
                      }
                      className="w-full py-1 rounded bg-emerald-500/15 border border-emerald-400/40 text-[10px] font-mono text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                    >
                      Snap T = T_eq ({result.cantilever.equilibriumTensionN.toFixed(1)} N)
                    </button>
                  </div>
                )}

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-sky-300">Cable Angle θ</span>
                    <span className="text-sky-200 tabular-nums">
                      {params.cableAngleDeg.toFixed(0)}° (r⊥ = {result.cantilever.leverArmCableM.toFixed(2)} m)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={75}
                    step={1}
                    value={params.cableAngleDeg}
                    onChange={(e) => updateParam('cableAngleDeg', Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/85">Cable Attach x_c</span>
                    <span className="text-emerald-300 tabular-nums">{params.cableAttachM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={1.2}
                    max={4.0}
                    step={0.1}
                    value={params.cableAttachM}
                    onChange={(e) => updateParam('cableAttachM', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-amber-300">Sign Position x_s</span>
                    <span className="text-amber-200 tabular-nums">{params.signPosM.toFixed(2)} m</span>
                  </div>
                  <input
                    type="range"
                    min={0.8}
                    max={3.9}
                    step={0.1}
                    value={params.signPosM}
                    onChange={(e) => updateParam('signPosM', Number(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/85">Hanging Sign Mass m</span>
                    <span className="text-emerald-300 tabular-nums">{params.signMassKg.toFixed(1)} kg</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={25}
                    step={1}
                    value={params.signMassKg}
                    onChange={(e) => updateParam('signMassKg', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>

                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-emerald-200/85">Strut Mass M</span>
                    <span className="text-emerald-300 tabular-nums">{params.strutMassKg.toFixed(1)} kg</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={18}
                    step={1}
                    value={params.strutMassKg}
                    onChange={(e) => updateParam('strutMassKg', Number(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Visual Guides Toggle Strip */}
          <div className="p-2 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.12em] text-emerald-300/80">
              <SlidersHorizontal className="w-3 h-3" />
              Visual Guides
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => updateParam('showForceVectors', !params.showForceVectors)}
                className={`py-1 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                  params.showForceVectors
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/15 text-emerald-200/60'
                }`}
              >
                Vectors
              </button>
              <button
                type="button"
                onClick={() => updateParam('showLeverArms', !params.showLeverArms)}
                className={`py-1 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                  params.showLeverArms
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/15 text-emerald-200/60'
                }`}
              >
                Lever r⊥
              </button>
              <button
                type="button"
                onClick={() => updateParam('showTorqueArcs', !params.showTorqueArcs)}
                className={`py-1 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                  params.showTorqueArcs
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-100'
                    : 'bg-[var(--surface-canvas)] border-emerald-500/15 text-emerald-200/60'
                }`}
              >
                Στ Arcs
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Right AP CED Suggested Skills Panel (1.A, 2.A, 2.C, 3.B) */}
      <RotEq55AnalysisPanel
        params={params}
        result={result}
        onApplyPreset={handleApplyPreset}
      />

      {/* Bottom Key Insight Bar */}
      <div
        data-testid="roteq55-insight-bar"
        className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[660px] px-4 py-1.5 rounded-lg bg-[var(--surface-elevated)]/95 border border-emerald-500/30 shadow-xl text-[11px] font-mono text-emerald-100/95 text-center truncate"
      >
        {bottomInsight}
      </div>

      {/* AP Physics C: Mechanics CED Topic 5.5 Reference Modal */}
      {showCedModal && (
        <div
          data-testid="roteq55-ced-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[var(--surface-elevated)] border border-emerald-400/35 shadow-2xl p-6 space-y-4 text-emerald-50">
            <div className="flex items-start justify-between gap-4 border-b border-emerald-500/20 pb-3">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-emerald-400">
                  AP Physics C: Mechanics • Unit 5: Torque and Rotational Dynamics
                </div>
                <h2 className="text-lg font-bold text-white mt-0.5">
                  Topic 5.5 — Rotational Equilibrium and Newton’s First Law in Rotational Form
                </h2>
              </div>
              <button
                type="button"
                data-testid="roteq55-ced-close"
                onClick={() => setShowCedModal(false)}
                aria-label="Close CED 5.5 reference"
                className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[var(--surface-elevated)] border border-emerald-500/20 space-y-1.5">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-300">
                  Learning Objective 5.5.A
                </div>
                <p className="text-emerald-100/90 leading-relaxed">
                  Describe the conditions under which a system’s angular velocity remains constant.
                </p>
                <div className="pt-2 border-t border-emerald-500/15">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-sky-300 mb-1">
                    Relevant Equation
                  </div>
                  <div className="px-3 py-2 rounded-lg bg-[var(--surface-canvas)] border border-emerald-500/20 inline-block">
                    <MathFormula formulaKey="sim-roteq55" className="text-emerald-100 text-sm" />
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[var(--surface-elevated)] border border-emerald-500/20 space-y-1.5">
                <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
                  Suggested Skills
                </div>
                <ul className="space-y-1 text-[11px] text-emerald-100/85">
                  <li>
                    <strong className="text-emerald-300 font-mono">1.A</strong> — Create diagrams,
                    tables, charts, or schematics to represent physical situations.
                  </li>
                  <li>
                    <strong className="text-emerald-300 font-mono">2.A</strong> — Derive a symbolic
                    expression from known quantities by selecting and following a logical mathematical pathway.
                  </li>
                  <li>
                    <strong className="text-emerald-300 font-mono">2.C</strong> — Compare physical
                    quantities between two or more scenarios or at different times and/or locations.
                  </li>
                  <li>
                    <strong className="text-emerald-300 font-mono">3.B</strong> — Apply an
                    appropriate law, definition, theoretical relationship, or model to make a claim.
                  </li>
                </ul>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--surface-elevated)] border border-emerald-500/20 space-y-2 text-xs">
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-300">
                Essential Knowledge
              </div>
              <p className="text-emerald-100/90 leading-relaxed">
                <strong className="font-mono text-emerald-300">5.5.A.1:</strong> A system may
                exhibit rotational equilibrium (constant angular velocity) without being in
                translational equilibrium, and vice versa.
              </p>
              <ul className="pl-3 space-y-1.5 text-[11px] text-emerald-100/85 border-l-2 border-emerald-500/30">
                <li>
                  <strong className="font-mono text-emerald-300">5.5.A.1.i:</strong> Free-body and
                  force diagrams describe the nature of the forces and torques exerted on an object
                  or rigid system.
                </li>
                <li>
                  <strong className="font-mono text-emerald-300">5.5.A.1.ii:</strong> Rotational
                  equilibrium is a configuration of torques such that the net torque exerted on the
                  system is zero (<span className="font-mono">Στᵢ = 0</span>).
                </li>
                <li>
                  <strong className="font-mono text-emerald-300">5.5.A.1.iii:</strong> The
                  rotational analog of Newton’s first law is that a system will have a constant
                  angular velocity only if the net torque exerted on the system is zero.
                </li>
              </ul>
              <p className="text-emerald-100/90 leading-relaxed pt-1">
                <strong className="font-mono text-amber-300">5.5.A.2:</strong> A rotational
                corollary to Newton’s second law states that if the torques exerted on a rigid
                system are not balanced, the system’s angular velocity must be changing.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-400/30 text-[11px] text-amber-100/90">
              <strong className="font-mono uppercase tracking-wider text-amber-300 mr-1.5">
                Boundary Statement:
              </strong>
              AP Physics C: Mechanics does not expect students to simultaneously analyze rotation in
              multiple planes. All apparatuses in this workbench operate in a single xy-plane about
              a fixed ±z axis.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
