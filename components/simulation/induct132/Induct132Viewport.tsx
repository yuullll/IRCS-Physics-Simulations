'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import type { Induct132Params, Induct132State } from '@/lib/physics/induct-13-2';
import { MathText } from '@/components/simulation/unit13/MathText';
import { createOrbit2DSync, type Orbit2DSyncController } from '@/components/simulation/unit13/useOrbit2DSync';

export interface Induct132ViewportProps {
  params: Induct132Params;
  result: Induct132State;
  viewMode: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
  resetSimNonce: number;
}

const CM_TO_WORLD = 0.24;

interface OrbitBead {
  mesh: THREE.Mesh;
  radius: number;
  phase: number;
  zOff: number;
}

interface RailBead {
  mesh: THREE.Mesh;
  frac: number;
}

interface EmWaveRefs {
  eLine: THREE.Line;
  bLine: THREE.Line;
  eArrows: { group: THREE.Group; x: number }[];
  bArrows: { group: THREE.Group; x: number }[];
  xMin: number;
  xMax: number;
  numSamples: number;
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

function createArrowMesh(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  color: number,
  shaftRadius = 0.036
): THREE.Group {
  const group = new THREE.Group();
  const safeLen = Math.max(0.08, length);
  const unit = dir.clone().normalize();
  const headLen = Math.min(safeLen * 0.34, shaftRadius * 7.0);
  const shaftLen = Math.max(0.02, safeLen - headLen);

  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.35,
    roughness: 0.35,
    metalness: 0.2,
  });

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(shaftRadius, shaftRadius, shaftLen, 10),
    mat
  );
  shaft.position.y = shaftLen * 0.5;
  group.add(shaft);

  const head = new THREE.Mesh(
    new THREE.ConeGeometry(shaftRadius * 2.4, headLen, 12),
    mat
  );
  head.position.y = shaftLen + headLen * 0.5;
  group.add(head);

  group.position.copy(origin);
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
  return group;
}

export function Induct132Viewport({
  params,
  result,
  viewMode,
  onViewModeChange,
  resetSimNonce,
}: Induct132ViewportProps) {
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

  const orbitBeadsRef = useRef<OrbitBead[]>([]);
  const railBeadsRef = useRef<{ beads: RailBead[]; corners: THREE.Vector3[] } | null>(null);
  const emWaveRef = useRef<EmWaveRefs | null>(null);

  const isPlayingRef = useRef<boolean>(params.isPlaying);
  const currentSpeedRef = useRef<number>(0);
  const waveParamsRef = useRef<{ freq: number; nIndex: number }>({
    freq: params.waveFreqScale,
    nIndex: params.mediumIndexN,
  });

  useEffect(() => {
    isPlayingRef.current = params.isPlaying;
    waveParamsRef.current = {
      freq: params.waveFreqScale,
      nIndex: params.mediumIndexN,
    };
    if (params.mode === 'changing_b_coil') {
      currentSpeedRef.current = Math.max(-4.0, Math.min(4.0, result.changingB.currentMilliA * 0.045));
    } else if (params.mode === 'motional_rails') {
      currentSpeedRef.current = Math.max(-3.5, Math.min(3.5, result.motional.currentMilliA * 0.015));
    } else {
      currentSpeedRef.current = 0;
    }
  }, [
    params.isPlaying,
    params.mode,
    params.waveFreqScale,
    params.mediumIndexN,
    result.changingB.currentMilliA,
    result.motional.currentMilliA,
  ]);

  // Initialize Three.js WebGL stage once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0d14);
    sceneRef.current = scene;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 150);
    camera.position.set(4.5, 3.6, 10.2);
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
    grid.position.y = -3.8;
    const gridMat = grid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.32;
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

        // Orbiting current beads around coil (Mode 1)
        const omegaBead = currentSpeedRef.current;
        if (orbitBeadsRef.current.length > 0 && Math.abs(omegaBead) > 0.02) {
          for (const ob of orbitBeadsRef.current) {
            const ang = ob.phase + simTime * omegaBead;
            ob.mesh.position.set(ob.radius * Math.cos(ang), ob.radius * Math.sin(ang), ob.zOff);
          }
        }

        // Rectangular rail loop current beads (Mode 2 sliding bar)
        if (railBeadsRef.current && Math.abs(omegaBead) > 0.02) {
          const { beads, corners } = railBeadsRef.current;
          for (const rb of beads) {
            const u = (((rb.frac + simTime * omegaBead * 0.25) % 1) + 1) % 1;
            const segFloat = u * 4;
            const segIdx = Math.floor(segFloat) % 4;
            const localT = segFloat - Math.floor(segFloat);
            rb.mesh.position.lerpVectors(corners[segIdx], corners[segIdx + 1], localT);
          }
        }

        // Propagating 3D EM wave (Mode 4)
        if (emWaveRef.current) {
          const ew = emWaveRef.current;
          const { freq, nIndex } = waveParamsRef.current;
          const k = 1.25 * freq * nIndex;
          const omega = 3.2 * freq;
          const amp = 1.55;

          const ePos = ew.eLine.geometry.attributes.position as THREE.BufferAttribute;
          const bPos = ew.bLine.geometry.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i <= ew.numSamples; i++) {
            const x = ew.xMin + (i / ew.numSamples) * (ew.xMax - ew.xMin);
            const val = amp * Math.sin(k * x - omega * simTime);
            ePos.setXYZ(i, x, val, 0);
            bPos.setXYZ(i, x, 0, val);
          }
          ePos.needsUpdate = true;
          bPos.needsUpdate = true;

          for (const ea of ew.eArrows) {
            const val = amp * Math.sin(k * ea.x - omega * simTime);
            const absV = Math.abs(val);
            ea.group.visible = absV > 0.08;
            if (ea.group.visible) {
              ea.group.scale.set(1, absV, 1);
              ea.group.rotation.z = val >= 0 ? 0 : Math.PI;
            }
          }
          for (const ba of ew.bArrows) {
            const val = amp * Math.sin(k * ba.x - omega * simTime);
            const absV = Math.abs(val);
            ba.group.visible = absV > 0.08;
            if (ba.group.visible) {
              ba.group.scale.set(1, absV, 1);
              ba.group.rotation.x = val >= 0 ? Math.PI / 2 : -Math.PI / 2;
            }
          }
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
        camera.position.set(0, 0, 12.8);
        camera.up.set(0, 1, 0);
      } else {
        if (params.mode === 'changing_b_coil') {
          camera.position.set(4.2, 3.2, 9.6);
        } else if (params.mode === 'motional_rails') {
          camera.position.set(2.4, 3.8, 10.6);
        } else if (params.mode === 'induced_efield') {
          camera.position.set(3.8, 3.6, 10.2);
        } else {
          camera.position.set(4.2, 3.4, 9.4);
        }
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

  // Rebuild physics geometry when parameters or state change
  useEffect(() => {
    const group = contentGroupRef.current;
    if (!group) return;
    disposeGroup(group);
    orbitBeadsRef.current = [];
    railBeadsRef.current = null;
    emWaveRef.current = null;

    // =========================================================================
    // MODE 1: CHANGING B(t), N-TURN COIL & LENZ'S LAW
    // =========================================================================
    if (params.mode === 'changing_b_coil') {
      const cb = result.changingB;
      const rW = params.coilRadiusCm * CM_TO_WORLD;
      const ringCount = Math.max(1, Math.min(8, Math.round(params.coilTurnsN / 6)));

      // Multi-turn copper coil stack centered in xy-plane
      for (let i = 0; i < ringCount; i++) {
        const zOff = ringCount === 1 ? 0 : (i / (ringCount - 1) - 0.5) * 0.72;
        const torus = new THREE.Mesh(
          new THREE.TorusGeometry(rW, 0.075, 14, 56),
          new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0x92400e,
            emissiveIntensity: 0.38,
            metalness: 0.72,
            roughness: 0.26,
          })
        );
        torus.position.z = zOff;
        group.add(torus);
      }

      // Translucent flux-capture membrane inside coil
      const membraneCol =
        cb.fluxTrend === 'increasing'
          ? 0xf43f5e
          : cb.fluxTrend === 'decreasing'
          ? 0x10b981
          : 0x38bdf8;
      const membrane = new THREE.Mesh(
        new THREE.CircleGeometry(rW * 0.96, 48),
        new THREE.MeshBasicMaterial({
          color: membraneCol,
          transparent: true,
          opacity: 0.14,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      group.add(membrane);

      // Load resistor / indicator bulb attached at bottom of coil
      const glowStrength = Math.min(1.0, Math.abs(cb.emfMilliV) / 40);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 18, 18),
        new THREE.MeshStandardMaterial({
          color: glowStrength > 0.05 ? 0xfef08a : 0x475569,
          emissive: 0xf59e0b,
          emissiveIntensity: glowStrength * 1.4,
          roughness: 0.25,
        })
      );
      bulb.position.set(0, -rW - 0.52, 0);
      group.add(bulb);

      // Leads connecting coil to indicator bulb
      for (const lx of [-0.14, 0.14]) {
        const lead = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.032, 0.45, 8),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6 })
        );
        lead.position.set(lx, -rW - 0.22, 0);
        group.add(lead);
      }

      // External B_ext(t) arrows piercing through coil along ±z
      const bNorm = cb.bNowMT / Math.max(20, params.peakFieldMT);
      if (Math.abs(bNorm) > 0.04) {
        const bSign = bNorm >= 0 ? 1 : -1;
        const bLen = 0.65 + Math.abs(bNorm) * 2.1;
        const offsets = [
          [0, 0],
          [rW * 0.52, 0],
          [-rW * 0.52, 0],
          [0, rW * 0.52],
          [0, -rW * 0.52],
        ];
        for (const [ox, oy] of offsets) {
          group.add(
            createArrowMesh(
              new THREE.Vector3(ox, oy, -bSign * bLen * 0.5),
              new THREE.Vector3(0, 0, bSign),
              bLen,
              0x38bdf8,
              0.032
            )
          );
        }
      }

      // Lenz's law induced magnetic field arrow B_ind right down center axis (amber/gold)
      if (params.showInducedB && Math.abs(cb.emfMilliV) > 0.05) {
        const indSign = cb.emfMilliV > 0 ? 1 : -1; // +ℰ = CCW -> +z B_ind; -ℰ = CW -> -z B_ind
        const indLen = 0.8 + Math.min(1.6, Math.abs(cb.emfMilliV) * 0.03);
        group.add(
          createArrowMesh(
            new THREE.Vector3(0, 0, -indSign * 0.25),
            new THREE.Vector3(0, 0, indSign),
            indLen,
            0xfbbf24,
            0.055
          )
        );
      }

      // Orbiting induced current beads around front coil ring
      if (Math.abs(cb.currentMilliA) > 0.05) {
        const beadColor = cb.currentMilliA > 0 ? 0x34d399 : 0xfb7185;
        const zFront = ringCount === 1 ? 0.08 : 0.42;
        const bGeom = new THREE.SphereGeometry(0.095, 12, 12);
        for (let k = 0; k < 10; k++) {
          const ph = (k / 10) * Math.PI * 2;
          const mesh = new THREE.Mesh(bGeom.clone(), new THREE.MeshBasicMaterial({ color: beadColor }));
          mesh.position.set(rW * Math.cos(ph), rW * Math.sin(ph), zFront);
          group.add(mesh);
          orbitBeadsRef.current.push({ mesh, radius: rW, phase: ph, zOff: zFront });
        }
      }
    }

    // =========================================================================
    // MODE 2: MOTIONAL RAILS & ROTATING AC GENERATOR
    // =========================================================================
    else if (params.mode === 'motional_rails') {
      const mt = result.motional;

      if (mt.subMode === 'sliding_bar') {
        const lW = params.railLengthCm * 0.12; // 10..40 cm -> 1.2..4.8 world units
        const halfH = lW * 0.5;
        const xLeft = -3.4;
        const xRight = 3.6;
        const rodX = xLeft + (mt.barPosCm / 44) * (xRight - xLeft);

        // Background uniform magnetic field arrows along ±z
        const bSign = params.railFieldMT >= 0 ? 1 : -1;
        if (Math.abs(params.railFieldMT) > 2) {
          for (let ix = 0; ix < 6; ix++) {
            for (let iy = 0; iy < 3; iy++) {
              const bx = xLeft + 0.5 + (ix / 5) * (xRight - xLeft - 0.8);
              const by = -halfH * 0.8 + (iy / 2) * (halfH * 1.6);
              group.add(
                createArrowMesh(
                  new THREE.Vector3(bx, by, -bSign * 0.55),
                  new THREE.Vector3(0, 0, bSign),
                  1.1,
                  0x38bdf8,
                  0.024
                )
              );
            }
          }
        }

        // Top & bottom fixed conducting rails + left connecting rail
        const railMat = new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          metalness: 0.78,
          roughness: 0.25,
        });
        const railLen = xRight - xLeft;
        for (const ry of [-halfH, halfH]) {
          const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, railLen, 14), railMat);
          rail.rotation.z = Math.PI / 2;
          rail.position.set((xLeft + xRight) * 0.5, ry, 0);
          group.add(rail);
        }
        const leftRail = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, lW, 14), railMat);
        leftRail.position.set(xLeft, 0, 0);
        group.add(leftRail);

        // Glowing load resistor box on left end of rail circuit
        const heatGlow = Math.min(1.5, mt.elecPowerMilliW * 0.06);
        const resBox = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.85, 0.32),
          new THREE.MeshStandardMaterial({
            color: 0xf97316,
            emissive: 0xea580c,
            emissiveIntensity: 0.25 + heatGlow,
            roughness: 0.35,
          })
        );
        resBox.position.set(xLeft, 0, 0);
        group.add(resBox);

        // Swept flux area membrane
        const sweptW = Math.max(0.1, rodX - xLeft);
        const areaMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(sweptW, lW),
          new THREE.MeshBasicMaterial({
            color: 0x0ea5e9,
            transparent: true,
            opacity: 0.16,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        areaMesh.position.set(xLeft + sweptW * 0.5, 0, -0.02);
        group.add(areaMesh);

        // Sliding conducting brass rod
        const rod = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, lW + 0.55, 18),
          new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            emissive: 0xb45309,
            emissiveIntensity: 0.38,
            metalness: 0.72,
            roughness: 0.22,
          })
        );
        rod.position.set(rodX, 0, 0.04);
        group.add(rod);

        // Velocity vector v (emerald) & opposing magnetic braking force F_B (rose)
        if (Math.abs(params.barVelocityMs) > 0.1) {
          const vDir = params.barVelocityMs >= 0 ? 1 : -1;
          group.add(
            createArrowMesh(
              new THREE.Vector3(rodX, halfH * 0.42, 0.2),
              new THREE.Vector3(vDir, 0, 0),
              0.7 + Math.abs(params.barVelocityMs) * 0.22,
              0x34d399,
              0.045
            )
          );
          if (params.showLenzArrows && mt.brakingForceMilliN > 0.05) {
            group.add(
              createArrowMesh(
                new THREE.Vector3(rodX, -halfH * 0.42, 0.2),
                new THREE.Vector3(-vDir, 0, 0),
                0.6 + Math.min(1.5, mt.brakingForceMilliN * 0.12),
                0xf43f5e,
                0.045
              )
            );
          }
        }

        // Animated current beads along closed rectangular loop (CCW order)
        if (Math.abs(mt.currentMilliA) > 0.2) {
          const corners = [
            new THREE.Vector3(xLeft, -halfH, 0.1),
            new THREE.Vector3(rodX, -halfH, 0.1),
            new THREE.Vector3(rodX, halfH, 0.1),
            new THREE.Vector3(xLeft, halfH, 0.1),
            new THREE.Vector3(xLeft, -halfH, 0.1),
          ];
          const bCol = mt.currentMilliA > 0 ? 0x34d399 : 0xfb7185;
          const bGeom = new THREE.SphereGeometry(0.085, 10, 10);
          const beads: RailBead[] = [];
          for (let i = 0; i < 12; i++) {
            const mesh = new THREE.Mesh(bGeom.clone(), new THREE.MeshBasicMaterial({ color: bCol }));
            group.add(mesh);
            beads.push({ mesh, frac: i / 12 });
          }
          railBeadsRef.current = { beads, corners };
        }
      } else {
        // Rotating AC Generator coil spinning around y-axis in uniform +x B field
        const sideW = params.railLengthCm * 0.11;
        const half = sideW * 0.5;

        // Uniform horizontal B field arrows (+x)
        for (const yy of [-1.4, 0, 1.4]) {
          for (const zz of [-1.2, 1.2]) {
            group.add(
              createArrowMesh(
                new THREE.Vector3(-3.3, yy, zz),
                new THREE.Vector3(1, 0, 0),
                6.4,
                0x38bdf8,
                0.022
              )
            );
          }
        }

        const rotor = new THREE.Group();
        const coilPts = [
          new THREE.Vector3(0, -half, -half),
          new THREE.Vector3(0, -half, half),
          new THREE.Vector3(0, half, half),
          new THREE.Vector3(0, half, -half),
          new THREE.Vector3(0, -half, -half),
        ];
        for (let e = 0; e < 4; e++) {
          rotor.add(
            new THREE.Mesh(
              new THREE.TubeGeometry(new THREE.LineCurve3(coilPts[e], coilPts[e + 1]), 6, 0.068, 10, false),
              new THREE.MeshStandardMaterial({
                color: 0xf59e0b,
                emissive: 0x92400e,
                emissiveIntensity: 0.4,
                metalness: 0.7,
              })
            )
          );
        }
        // Translucent coil face + normal arrow A
        const face = new THREE.Mesh(
          new THREE.PlaneGeometry(sideW, sideW),
          new THREE.MeshBasicMaterial({
            color: mt.emfMilliV >= 0 ? 0x10b981 : 0xf43f5e,
            transparent: true,
            opacity: 0.24,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        face.rotation.y = Math.PI / 2;
        rotor.add(face);
        rotor.add(createArrowMesh(new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0), 1.6, 0xfbbf24, 0.04));

        // Drive axle along y
        const axle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.05, sideW + 1.5, 12),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 })
        );
        rotor.add(axle);

        rotor.rotation.y = (mt.genAngleDeg * Math.PI) / 180;
        group.add(rotor);
      }
    }

    // =========================================================================
    // MODE 3: MAXWELL'S 3RD EQUATION — INDUCED CIRCULAR E FIELD
    // =========================================================================
    else if (params.mode === 'induced_efield') {
      const ie = result.inducedE;
      const rRegW = params.solRegionRadiusCm * CM_TO_WORLD;
      const rProbeW = params.probeRadiusCm * CM_TO_WORLD;
      const zLen = 4.6;

      // Cylindrical magnetic field region (solenoid core along z-axis)
      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(rRegW, rRegW, zLen, 36),
        new THREE.MeshPhysicalMaterial({
          color: 0x0ea5e9,
          emissive: 0x0369a1,
          emissiveIntensity: 0.28,
          transparent: true,
          opacity: 0.28,
          roughness: 0.25,
          depthWrite: false,
        })
      );
      core.rotation.x = Math.PI / 2;
      group.add(core);

      // Axial dB/dt vectors inside core
      if (Math.abs(params.dBdtTPerS) > 0.2) {
        const bDir = params.dBdtTPerS >= 0 ? 1 : -1;
        for (const [ox, oy] of [
          [0, 0],
          [rRegW * 0.5, 0],
          [-rRegW * 0.5, 0],
          [0, rRegW * 0.5],
          [0, -rRegW * 0.5],
        ]) {
          group.add(
            createArrowMesh(
              new THREE.Vector3(ox, oy, -bDir * 1.1),
              new THREE.Vector3(0, 0, bDir),
              2.2,
              0x38bdf8,
              0.032
            )
          );
        }

        // Concentric closed circular non-conservative electric field loops inside & outside!
        const eSign = ie.eFieldVPerM >= 0 ? 1 : -1; // +1 = CCW, -1 = CW
        const sampleRadiiCm = [
          params.solRegionRadiusCm * 0.5,
          params.solRegionRadiusCm,
          params.solRegionRadiusCm * 1.5,
          params.solRegionRadiusCm * 2.1,
        ];
        for (const rc of sampleRadiiCm) {
          const rw = rc * CM_TO_WORLD;
          const pts: THREE.Vector3[] = [];
          for (let i = 0; i <= 64; i++) {
            const a = (i / 64) * Math.PI * 2;
            pts.push(new THREE.Vector3(rw * Math.cos(a), rw * Math.sin(a), 0.04));
          }
          group.add(
            new THREE.Line(
              new THREE.BufferGeometry().setFromPoints(pts),
              new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.45 })
            )
          );

          // Tangential E arrows scaled proportionally to E(r)/E_peak
          const eRatio =
            rc <= params.solRegionRadiusCm
              ? rc / params.solRegionRadiusCm
              : params.solRegionRadiusCm / rc;
          const aLen = 0.28 + eRatio * 0.72;
          for (let k = 0; k < 4; k++) {
            const ang = (k / 4) * Math.PI * 2 + Math.PI / 4;
            const orig = new THREE.Vector3(rw * Math.cos(ang), rw * Math.sin(ang), 0.06);
            const tang = new THREE.Vector3(-Math.sin(ang) * eSign, Math.cos(ang) * eSign, 0);
            group.add(createArrowMesh(orig, tang, aLen, 0xfbbf24, 0.026));
          }
        }
      }

      // Highlighted probe evaluation circle at probeRadiusCm + test charge +q
      const pPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        pPts.push(new THREE.Vector3(rProbeW * Math.cos(a), rProbeW * Math.sin(a), 0.1));
      }
      group.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pPts, true), 72, 0.042, 8, true),
          new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.75 })
        )
      );

      const probePos = new THREE.Vector3(rProbeW, 0, 0.14);
      const qSphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 0.6 })
      );
      qSphere.position.copy(probePos);
      group.add(qSphere);

      if (Math.abs(ie.eFieldVPerM) > 1e-4) {
        const dirY = ie.eFieldVPerM >= 0 ? 1 : -1;
        const len = 0.55 + Math.min(1.3, (Math.abs(ie.eFieldVPerM) / Math.max(0.05, ie.ePeakAtEdgeVPerM)) * 1.0);
        group.add(createArrowMesh(probePos, new THREE.Vector3(0, dirY, 0), len, 0xfde047, 0.048));
      }
    }

    // =========================================================================
    // MODE 4: MAXWELL'S EQUATIONS & ELECTROMAGNETIC WAVE (c = 1/√(ε₀μ₀))
    // =========================================================================
    else {
      const xMin = -4.6;
      const xMax = 4.6;
      const numSamples = 120;

      // Propagation axis (+x) + c arrow
      group.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(xMin, 0, 0),
            new THREE.Vector3(xMax + 0.5, 0, 0),
          ]),
          new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.55 })
        )
      );
      group.add(
        createArrowMesh(new THREE.Vector3(xMax, 0, 0), new THREE.Vector3(1, 0, 0), 0.85, 0x34d399, 0.045)
      );

      // Dynamic E(x,t) curve (amber, xy-plane) & B(x,t) curve (sky-blue, xz-plane)
      const ePts = Array.from({ length: numSamples + 1 }, (_, i) => {
        const x = xMin + (i / numSamples) * (xMax - xMin);
        return new THREE.Vector3(x, Math.sin(x), 0);
      });
      const bPts = Array.from({ length: numSamples + 1 }, (_, i) => {
        const x = xMin + (i / numSamples) * (xMax - xMin);
        return new THREE.Vector3(x, 0, Math.sin(x));
      });

      const eLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(ePts),
        new THREE.LineBasicMaterial({ color: 0xfbbf24 })
      );
      const bLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(bPts),
        new THREE.LineBasicMaterial({ color: 0x38bdf8 })
      );
      group.add(eLine);
      group.add(bLine);

      // Sampled orthogonal field vector arrows along the wave
      const eArrows: { group: THREE.Group; x: number }[] = [];
      const bArrows: { group: THREE.Group; x: number }[] = [];
      const numArrows = 24;
      for (let i = 0; i <= numArrows; i++) {
        const x = xMin + (i / numArrows) * (xMax - xMin);
        const ea = createArrowMesh(new THREE.Vector3(x, 0, 0), new THREE.Vector3(0, 1, 0), 1.0, 0xfbbf24, 0.022);
        const ba = createArrowMesh(new THREE.Vector3(x, 0, 0), new THREE.Vector3(0, 1, 0), 1.0, 0x38bdf8, 0.022);
        ba.rotation.x = Math.PI / 2;
        group.add(ea);
        group.add(ba);
        eArrows.push({ group: ea, x });
        bArrows.push({ group: ba, x });
      }

      emWaveRef.current = { eLine, bLine, eArrows, bArrows, xMin, xMax, numSamples };
    }
  }, [params, result]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)]">
      <div ref={mountRef} className="w-full h-full" />

      {/* Top-Left Legend Overlay */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-3 rounded-xl bg-[var(--surface-elevated)]/85 border border-sky-500/25 px-3.5 py-2 text-[11px] text-slate-200 backdrop-blur-md shadow-lg">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400 shrink-0" />
          <MathText text="\vec{B}_ext Field" />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
          <MathText
            text={
              params.mode === 'induced_efield' || params.mode === 'em_wave_maxwell'
                ? 'Induced \\vec{E}'
                : 'Lenz \\vec{B}_ind / Coil'
            }
          />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
          <MathText text="CCW (+I) / \vec{v}" />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-400 shrink-0" />
          <MathText text="CW (−I) / \vec{F}_brake" />
        </span>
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
