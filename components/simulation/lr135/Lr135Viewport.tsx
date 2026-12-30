'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import type { Lr135Params, Lr135State } from '@/lib/physics/lr-13-5';
import { MathText } from '@/components/simulation/unit13/MathText';
import { createOrbit2DSync, type Orbit2DSyncController } from '@/components/simulation/unit13/useOrbit2DSync';

export interface Lr135ViewportProps {
  params: Lr135Params;
  result: Lr135State;
  viewMode: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
  resetSimNonce: number;
}

interface SegmentBead {
  mesh: THREE.Mesh;
  p0: THREE.Vector3;
  p1: THREE.Vector3;
  phase: number;
  speed: number;
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
  while (group.children.length > 0) {
    group.remove(group.children[0]);
  }
}

function buildHelixCoil(
  length: number,
  radius: number,
  turns: number,
  wireRadius = 0.048
): THREE.Mesh {
  const samples = Math.max(50, turns * 16);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const x = (t - 0.5) * length;
    const a = t * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(x, radius * Math.cos(a), radius * Math.sin(a)));
  }
  return new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), samples, wireRadius, 8, false),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x92400e,
      emissiveIntensity: 0.4,
      metalness: 0.72,
      roughness: 0.25,
    })
  );
}

function createBatteryCylinder(x: number, y: number, scale = 1.0): THREE.Group {
  const grp = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28 * scale, 0.28 * scale, 1.05 * scale, 20),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.35 })
  );
  grp.add(body);

  const posBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.29 * scale, 0.29 * scale, 0.24 * scale, 20),
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.55 })
  );
  posBand.position.y = 0.36 * scale;
  grp.add(posBand);

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12 * scale, 0.12 * scale, 0.16 * scale, 16),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8 })
  );
  cap.position.y = 0.58 * scale;
  grp.add(cap);

  grp.position.set(x, y, 0);
  return grp;
}

function createResistorBlock(
  x: number,
  y: number,
  vertical: boolean,
  glowFrac: number,
  scale = 1.0
): THREE.Mesh {
  const g = Math.max(0, Math.min(1.5, glowFrac));
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.15 * scale, 0.36 * scale, 0.36 * scale),
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.18 + g * 1.15,
      roughness: 0.35,
    })
  );
  if (vertical) mesh.rotation.z = Math.PI / 2;
  mesh.position.set(x, y, 0);
  return mesh;
}

function createBarPillar(
  x: number,
  yBase: number,
  frac: number,
  maxH: number,
  color: number
): THREE.Group {
  const grp = new THREE.Group();
  const h = Math.max(0.05, Math.min(1, frac) * maxH);
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, h, 0.5),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.85,
    })
  );
  bar.position.set(x, yBase + h * 0.5, 0);
  grp.add(bar);

  const frame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(0.56, maxH, 0.56)),
    new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.5 })
  );
  frame.position.set(x, yBase + maxH * 0.5, 0);
  grp.add(frame);
  return grp;
}

function addWireSegment(group: THREE.Group, p0: THREE.Vector3, p1: THREE.Vector3, color = 0x94a3b8) {
  group.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.LineCurve3(p0, p1), 4, 0.045, 8, false),
      new THREE.MeshStandardMaterial({ color, metalness: 0.7, roughness: 0.25 })
    )
  );
}

export function Lr135Viewport({
  params,
  result,
  viewMode,
  onViewModeChange,
  resetSimNonce,
}: Lr135ViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const orbitSyncRef = useRef<Orbit2DSyncController | null>(null);
  const viewModeRef = useRef<'3d' | '2d'>(viewMode);
  const onViewModeChangeRef = useRef(onViewModeChange);
  const contentGroupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  useEffect(() => {
    onViewModeChangeRef.current = onViewModeChange;
  }, [onViewModeChange]);

  const segBeadsRef = useRef<SegmentBead[]>([]);
  const isPlayingRef = useRef<boolean>(params.isPlaying);

  useEffect(() => {
    isPlayingRef.current = params.isPlaying;
  }, [params.isPlaying]);

  // Initialize Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0d14);
    sceneRef.current = scene;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 150);
    camera.position.set(2.4, 3.2, 11.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.0;
    controls.maxDistance = 30;
    controlsRef.current = controls;
    orbitSyncRef.current = createOrbit2DSync(
      camera,
      controls,
      () => viewModeRef.current,
      () => onViewModeChangeRef.current?.('3d')
    );

    scene.add(new THREE.AmbientLight(0xcbe4ff, 0.78));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
    keyLight.position.set(8, 12, 10);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rimLight.position.set(-10, -5, -8);
    scene.add(rimLight);

    const grid = new THREE.GridHelper(18, 18, 0x1d4ed8, 0x0f2547);
    grid.position.y = -3.6;
    const gridMat = grid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.3;
    scene.add(grid);

    const contentGroup = new THREE.Group();
    scene.add(contentGroup);
    contentGroupRef.current = contentGroup;

    let rafId = 0;
    let simTime = 0;
    let lastTs = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (isPlayingRef.current) {
        simTime += dt;
        for (const sb of segBeadsRef.current) {
          if (Math.abs(sb.speed) < 0.02) continue;
          const u = (((sb.phase + simTime * sb.speed) % 1) + 1) % 1;
          sb.mesh.position.lerpVectors(sb.p0, sb.p1, u);
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    const resizeObserver = new ResizeObserver(() => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      if (contentGroupRef.current) disposeGroup(contentGroupRef.current);
      orbitSyncRef.current?.dispose();
      orbitSyncRef.current = null;
      unregisterSceneCamera();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Camera framing
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const sync = orbitSyncRef.current;
    if (!camera || !controls) return;
    if (sync?.consumeSkipReset(viewMode)) return;

    const applyPose = () => {
      controls.target.set(0, 0, 0);
      if (viewMode === '2d') {
        camera.position.set(0, 0, 12.6);
        camera.up.set(0, 1, 0);
      } else {
        camera.position.set(2.0, 3.2, 11.4);
        camera.up.set(0, 1, 0);
      }
      controls.update();
      if (viewMode === '2d') {
        sync?.mark2DPose();
      }
    };

    if (sync) {
      sync.runProgrammatic(applyPose);
    } else {
      applyPose();
    }
  }, [viewMode, params.mode, resetSimNonce]);

  // Rebuild 3D circuit geometry
  useEffect(() => {
    const group = contentGroupRef.current;
    if (!group) return;
    disposeGroup(group);
    segBeadsRef.current = [];

    const beadGeom = new THREE.SphereGeometry(0.08, 10, 10);

    const addBranchBeads = (
      p0: THREE.Vector3,
      p1: THREE.Vector3,
      currentA: number,
      count = 3,
      colorPos = 0x34d399,
      colorNeg = 0xfb7185
    ) => {
      if (Math.abs(currentA) < 0.03) return;
      const spd = Math.max(-1.6, Math.min(1.6, currentA * 0.25));
      const col = currentA >= 0 ? colorPos : colorNeg;
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(beadGeom.clone(), new THREE.MeshBasicMaterial({ color: col }));
        mesh.position.lerpVectors(p0, p1, i / count);
        group.add(mesh);
        segBeadsRef.current.push({ mesh, p0, p1, phase: i / count, speed: spd });
      }
    };

    // =========================================================================
    // MODE 1 & MODE 2: SERIES LR ENERGIZE / DECAY LOOP
    // =========================================================================
    if (params.mode === 'series_energize' || params.mode === 'series_decay') {
      const isEnergize = params.mode === 'series_energize';
      const iNow = isEnergize ? result.energize.iNowA : result.decay.iNowA;
      const iRef = isEnergize ? result.energize.iMaxA : result.decay.i0A;
      const iFrac = Math.min(1, iNow / Math.max(0.1, iRef));

      const xL = -3.0;
      const xR = 1.4;
      const yB = -1.35;
      const yT = 1.35;

      const pBL = new THREE.Vector3(xL, yB, 0);
      const pTL = new THREE.Vector3(xL, yT, 0);
      const pTR = new THREE.Vector3(xR, yT, 0);
      const pBR = new THREE.Vector3(xR, yB, 0);

      addWireSegment(group, pBL, pTL);
      addWireSegment(group, pTL, pTR);
      addWireSegment(group, pTR, pBR);
      addWireSegment(group, pBR, pBL);

      // Left branch: Battery in Energize mode, or Bypass Short Bar in Decay mode
      if (isEnergize) {
        group.add(createBatteryCylinder(xL, 0, 1.05));
      } else {
        const bypass = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 1.4, 12),
          new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.45 })
        );
        bypass.position.set(xL, 0, 0);
        group.add(bypass);
      }

      // Top branch: Glowing Resistor R
      group.add(createResistorBlock((xL + xR) * 0.5, yT, false, iFrac));

      // Bottom branch: Coiled Inductor L + sky-blue magnetic field halo
      const coil = buildHelixCoil(2.5, 0.52, 12);
      coil.position.set((xL + xR) * 0.5, yB, 0);
      group.add(coil);

      const halo = new THREE.Mesh(
        new THREE.CylinderGeometry(0.48, 0.48, 2.5, 24),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.06 + iFrac * iFrac * 0.48,
          depthWrite: false,
        })
      );
      halo.rotation.z = Math.PI / 2;
      halo.position.set((xL + xR) * 0.5, yB, 0);
      group.add(halo);

      // Clockwise current beads (from battery + upward, rightward across R, downward, leftward through L)
      addBranchBeads(pBL, pTL, iNow, 3);
      addBranchBeads(pTL, pTR, iNow, 4);
      addBranchBeads(pTR, pBR, iNow, 3);
      addBranchBeads(pBR, pBL, iNow, 4);

      // Side 3D Bar Pillars: Voltage (V_R & V_L) for Energize, or Energy (U_L & E_th) for Decay
      if (params.showEnergyBars) {
        if (isEnergize) {
          const vRFrac = result.energize.vRNowV / Math.max(1, params.emfV);
          const vLFrac = result.energize.vLNowV / Math.max(1, params.emfV);
          group.add(createBarPillar(2.8, -1.6, vRFrac, 3.2, 0xf97316));
          group.add(createBarPillar(3.7, -1.6, vLFrac, 3.2, 0xfbbf24));
        } else {
          const uLFrac = result.decay.uLNowMJ / Math.max(0.1, result.decay.u0MJ);
          const eThFrac = result.decay.eThermalNowMJ / Math.max(0.1, result.decay.u0MJ);
          group.add(createBarPillar(2.8, -1.6, uLFrac, 3.2, 0x38bdf8));
          group.add(createBarPillar(3.7, -1.6, eThFrac, 3.2, 0xf97316));
        }
      }
    }

    // =========================================================================
    // MODE 3: COMPOUND MULTI-RESISTOR LR CIRCUIT (R₁ Trunk, R₂ Mid, R₃ + L Right)
    // =========================================================================
    else if (params.mode === 'compound_lr') {
      const cmp = result.compound;
      const isClosed = cmp.switchState === 'closed_energize';

      const x0 = -3.4; // Battery + switch trunk
      const x1 = 0.0; // Middle parallel R2 branch
      const x2 = 3.2; // Right R3 + Inductor L branch
      const yB = -1.7;
      const yT = 1.7;

      const p0B = new THREE.Vector3(x0, yB, 0);
      const p0T = new THREE.Vector3(x0, yT, 0);
      const p1B = new THREE.Vector3(x1, yB, 0);
      const p1T = new THREE.Vector3(x1, yT, 0);
      const p2B = new THREE.Vector3(x2, yB, 0);
      const p2T = new THREE.Vector3(x2, yT, 0);

      // Wires (leave switch gap on left vertical branch if open!)
      addWireSegment(group, p0B, new THREE.Vector3(x0, 0.72, 0));
      addWireSegment(group, new THREE.Vector3(x0, 1.35, 0), p0T);
      addWireSegment(group, p0T, p1T);
      addWireSegment(group, p1T, p2T);
      addWireSegment(group, p0B, p1B);
      addWireSegment(group, p1B, p2B);
      addWireSegment(group, p1T, p1B);
      addWireSegment(group, p2T, p2B);

      // Animated Switch Blade S at (x0, 0.72..1.35)
      const bladeLen = 0.65;
      const blade = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, bladeLen, 10),
        new THREE.MeshStandardMaterial({
          color: isClosed ? 0x34d399 : 0xf43f5e,
          emissive: isClosed ? 0x059669 : 0xbe123c,
          emissiveIntensity: 0.55,
        })
      );
      if (isClosed) {
        blade.position.set(x0, 1.03, 0);
      } else {
        blade.rotation.z = 0.68;
        blade.position.set(x0 - 0.2, 0.96, 0);
      }
      group.add(blade);

      // Battery on left trunk + Trunk Resistor R1 on top-left
      group.add(createBatteryCylinder(x0, -0.45, 0.92));
      group.add(createResistorBlock((x0 + x1) * 0.5, yT, false, Math.abs(cmp.i1NowA) * 0.35, 0.85));

      // Middle Branch Resistor R2 (vertical)
      group.add(createResistorBlock(x1, 0, true, Math.abs(cmp.i2NowA) * 0.35, 0.88));

      // Right Branch: R3 (upper vertical) + Inductor L (lower vertical)
      group.add(createResistorBlock(x2, 0.85, true, Math.abs(cmp.iLNowA) * 0.35, 0.78));
      const coil = buildHelixCoil(1.45, 0.42, 9, 0.044);
      coil.rotation.z = Math.PI / 2;
      coil.position.set(x2, -0.65, 0);
      group.add(coil);

      const iLMaxRef = Math.max(0.5, cmp.iLInitialA, cmp.iLFinalA);
      const bHalo = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.38, 1.45, 20),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.06 + (cmp.iLNowA / iLMaxRef) ** 2 * 0.48,
          depthWrite: false,
        })
      );
      bHalo.position.set(x2, -0.65, 0);
      group.add(bHalo);

      // Branch current beads:
      // Trunk I1: clockwise on left loop when switch closed
      if (isClosed) {
        addBranchBeads(p0T, p1T, cmp.i1NowA, 4, 0x34d399);
        addBranchBeads(p1B, p0B, cmp.i1NowA, 4, 0x34d399);
      }
      // Middle branch R2 (p1T -> p1B is downward +; when negative, beads flow UPWARD in rose!)
      addBranchBeads(p1T, p1B, cmp.i2NowA, 4, 0x38bdf8, 0xfb7185);
      // Right inductor branch L+R3 (always downward p2T -> p2B!)
      addBranchBeads(p1T, p2T, cmp.iLNowA, 3, 0xfbbf24);
      addBranchBeads(p2T, p2B, cmp.iLNowA, 4, 0xfbbf24);
      addBranchBeads(p2B, p1B, cmp.iLNowA, 3, 0xfbbf24);
    }

    // =========================================================================
    // MODE 4: SIDE-BY-SIDE DUAL LR CIRCUIT COMPARATOR (SKILL 2.C)
    // =========================================================================
    else {
      const du = result.dual;
      const maxI = Math.max(0.5, du.iMaxA, du.iMaxB);

      const circuits = [
        { xCenter: -2.4, iNow: du.iNowA, iMax: du.iMaxA, accent: 0x38bdf8 },
        { xCenter: 2.4, iNow: du.iNowB, iMax: du.iMaxB, accent: 0xf59e0b },
      ];

      // Divider
      addWireSegment(group, new THREE.Vector3(0, -2.5, 0), new THREE.Vector3(0, 2.5, 0), 0x334155);

      for (const c of circuits) {
        const xL = c.xCenter - 1.5;
        const xR = c.xCenter + 1.5;
        const yB = -1.2;
        const yT = 1.2;
        const pBL = new THREE.Vector3(xL, yB, 0);
        const pTL = new THREE.Vector3(xL, yT, 0);
        const pTR = new THREE.Vector3(xR, yT, 0);
        const pBR = new THREE.Vector3(xR, yB, 0);

        addWireSegment(group, pBL, pTL, c.accent);
        addWireSegment(group, pTL, pTR, c.accent);
        addWireSegment(group, pTR, pBR, c.accent);
        addWireSegment(group, pBR, pBL, c.accent);

        group.add(createBatteryCylinder(xL, 0, 0.85));
        group.add(createResistorBlock(c.xCenter, yT, false, c.iNow / maxI, 0.82));

        const coil = buildHelixCoil(1.8, 0.42, 10, 0.044);
        coil.position.set(c.xCenter, yB, 0);
        group.add(coil);

        const halo = new THREE.Mesh(
          new THREE.CylinderGeometry(0.38, 0.38, 1.8, 20),
          new THREE.MeshBasicMaterial({
            color: c.accent,
            transparent: true,
            opacity: 0.08 + (c.iNow / maxI) * 0.45,
            depthWrite: false,
          })
        );
        halo.rotation.z = Math.PI / 2;
        halo.position.set(c.xCenter, yB, 0);
        group.add(halo);

        addBranchBeads(pTL, pTR, c.iNow, 3, c.accent);
        addBranchBeads(pBR, pBL, c.iNow, 3, c.accent);

        // Live current pillar right inside/above each loop
        if (params.showEnergyBars) {
          group.add(createBarPillar(c.xCenter, -0.5, c.iNow / maxI, 1.35, c.accent));
        }
      }
    }
  }, [params, result]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)]">
      <div ref={mountRef} className="w-full h-full" />

      {/* Top-Left Legend Overlay */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-3 rounded-xl bg-[var(--surface-elevated)]/85 border border-sky-500/25 px-3.5 py-2 text-[11px] text-slate-200 backdrop-blur-md shadow-lg">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-orange-400 shrink-0" />
          <MathText text="Resistor R / V_R" />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
          <MathText text="Inductor L / V_L" />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400 shrink-0" />
          <MathText text="\vec{B} Field / U_L" />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
          Current I (+Fwd)
        </span>
        {params.mode === 'compound_lr' && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400 shrink-0" />
            <MathText text="Reversed I_2" />
          </span>
        )}
      </div>

      {/* Bottom-Left Camera Hint */}
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-[var(--surface-elevated)]/80 border border-white/10 px-2.5 py-1 text-[10px] text-slate-400 backdrop-blur-sm">
        {viewMode === '3d'
          ? '3D Orbit · Drag to rotate · Scroll to zoom · Right-drag to pan'
          : '2D View · Drag to orbit into 3D · Scroll to zoom'}
      </div>
    </div>
  );
}
