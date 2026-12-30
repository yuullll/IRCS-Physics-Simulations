'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import type { Force133Params, Force133State } from '@/lib/physics/force-13-3';
import { MathText } from '@/components/simulation/unit13/MathText';
import { createOrbit2DSync, type Orbit2DSyncController } from '@/components/simulation/unit13/useOrbit2DSync';

export interface Force133ViewportProps {
  params: Force133Params;
  result: Force133State;
  viewMode: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
  resetSimNonce: number;
}

interface LoopBead {
  mesh: THREE.Mesh;
  frac: number;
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
    emissiveIntensity: 0.38,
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

function createRectLoopMesh(
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  zVal: number,
  color = 0xf59e0b,
  tubeRadius = 0.068
): THREE.Group {
  const grp = new THREE.Group();
  const pts = [
    new THREE.Vector3(xMin, yMin, zVal),
    new THREE.Vector3(xMax, yMin, zVal),
    new THREE.Vector3(xMax, yMax, zVal),
    new THREE.Vector3(xMin, yMax, zVal),
    new THREE.Vector3(xMin, yMin, zVal),
  ];
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: 0x92400e,
    emissiveIntensity: 0.38,
    metalness: 0.72,
    roughness: 0.25,
  });
  for (let i = 0; i < 4; i++) {
    grp.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.LineCurve3(pts[i], pts[i + 1]), 6, tubeRadius, 10, false),
        mat
      )
    );
  }
  return grp;
}

export function Force133Viewport({
  params,
  result,
  viewMode,
  onViewModeChange,
  resetSimNonce,
}: Force133ViewportProps) {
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

  const loopBeadsRef = useRef<{ beads: LoopBead[]; corners: THREE.Vector3[] } | null>(null);
  const isPlayingRef = useRef<boolean>(params.isPlaying);
  const beadSpeedRef = useRef<number>(0);

  useEffect(() => {
    isPlayingRef.current = params.isPlaying;
    if (params.mode === 'loop_transit') {
      beadSpeedRef.current = Math.max(-2.2, Math.min(2.2, result.transit.currentA * 0.45));
    } else if (params.mode === 'coasting_ode') {
      beadSpeedRef.current = Math.max(-2.2, Math.min(2.2, result.coasting.currentNowA * 0.35));
    } else if (params.mode === 'falling_terminal') {
      beadSpeedRef.current = Math.max(-2.2, Math.min(2.2, result.falling.currentNowA * 0.35));
    } else {
      beadSpeedRef.current = 0;
    }
  }, [
    params.isPlaying,
    params.mode,
    result.transit.currentA,
    result.coasting.currentNowA,
    result.falling.currentNowA,
  ]);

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
    camera.position.set(2.8, 3.2, 11.4);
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
    grid.position.y = -3.9;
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
        const spd = beadSpeedRef.current;
        if (loopBeadsRef.current && Math.abs(spd) > 0.02) {
          const { beads, corners } = loopBeadsRef.current;
          for (const lb of beads) {
            const u = (((lb.frac + simTime * spd * 0.35) % 1) + 1) % 1;
            const sf = u * 4;
            const idx = Math.floor(sf) % 4;
            const t = sf - Math.floor(sf);
            lb.mesh.position.lerpVectors(corners[idx], corners[idx + 1], t);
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
        camera.position.set(0, 0, 12.6);
        camera.up.set(0, 1, 0);
      } else {
        if (params.mode === 'loop_transit') {
          camera.position.set(1.6, 2.8, 11.4);
        } else if (params.mode === 'coasting_ode') {
          camera.position.set(1.8, 3.6, 10.8);
        } else if (params.mode === 'falling_terminal') {
          camera.position.set(2.6, 1.8, 11.2);
        } else {
          camera.position.set(3.8, 3.2, 9.8);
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

  // Rebuild 3D physics geometry when params/result change
  useEffect(() => {
    const group = contentGroupRef.current;
    if (!group) return;
    disposeGroup(group);
    loopBeadsRef.current = null;

    // =========================================================================
    // MODE 1: RECTANGULAR LOOP ENTERING / CROSSING / EXITING B-FIELD ZONE
    // =========================================================================
    if (params.mode === 'loop_transit') {
      const tr = result.transit;
      const scale = 0.095; // cm -> world units
      const zoneW = params.zoneLengthCm * scale;
      const zoneH = 4.2;
      const xZoneStart = -zoneW * 0.5;
      const xZoneEnd = zoneW * 0.5;

      // Finite uniform B-field zone box [xZoneStart, xZoneEnd]
      const zoneMesh = new THREE.Mesh(
        new THREE.BoxGeometry(zoneW, zoneH, 1.6),
        new THREE.MeshPhysicalMaterial({
          color: 0x0ea5e9,
          emissive: 0x0369a1,
          emissiveIntensity: 0.2,
          transparent: true,
          opacity: 0.14,
          depthWrite: false,
        })
      );
      group.add(zoneMesh);
      group.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(new THREE.BoxGeometry(zoneW, zoneH, 1.6)),
          new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })
        )
      );

      // Into-page (-z) magnetic field arrows strictly inside the zone
      for (let ix = 0; ix < 5; ix++) {
        for (let iy = 0; iy < 3; iy++) {
          const bx = xZoneStart + 0.45 + (ix / 4) * (zoneW - 0.9);
          const by = -1.35 + iy * 1.35;
          group.add(
            createArrowMesh(
              new THREE.Vector3(bx, by, 0.52),
              new THREE.Vector3(0, 0, -1),
              1.04,
              0x38bdf8,
              0.022
            )
          );
        }
      }

      // Rectangular conducting loop at [trailEdgeCm, leadEdgeCm]
      const xLeadW = xZoneStart + tr.leadEdgeCm * scale;
      const xTrailW = xZoneStart + tr.trailEdgeCm * scale;
      const halfH = params.loopWidthCm * scale * 0.5;
      group.add(createRectLoopMesh(xTrailW, xLeadW, -halfH, halfH, 0.08));

      // Animated induced current beads around loop
      if (Math.abs(tr.currentA) > 1e-4) {
        const corners = [
          new THREE.Vector3(xTrailW, -halfH, 0.14),
          new THREE.Vector3(xLeadW, -halfH, 0.14),
          new THREE.Vector3(xLeadW, halfH, 0.14),
          new THREE.Vector3(xTrailW, halfH, 0.14),
          new THREE.Vector3(xTrailW, -halfH, 0.14),
        ];
        const col = tr.currentA > 0 ? 0x34d399 : 0xfb7185;
        const bGeom = new THREE.SphereGeometry(0.08, 10, 10);
        const beads: LoopBead[] = [];
        for (let i = 0; i < 12; i++) {
          const mesh = new THREE.Mesh(bGeom.clone(), new THREE.MeshBasicMaterial({ color: col }));
          group.add(mesh);
          beads.push({ mesh, frac: i / 12 });
        }
        loopBeadsRef.current = { beads, corners };
      }

      // Velocity arrow v on loop center (emerald)
      if (params.showVelocityAndFbd) {
        const cx = (xTrailW + xLeadW) * 0.5;
        group.add(
          createArrowMesh(
            new THREE.Vector3(cx, 0, 0.2),
            new THREE.Vector3(1, 0, 0),
            0.7 + params.transitSpeedMs * 0.16,
            0x34d399,
            0.04
          )
        );
      }

      // Segment-specific magnetic force arrows ONLY on segments inside B (EK 13.3.A.2)
      if (params.showSegmentForces) {
        const fScale = 1.6 / Math.max(0.12, Math.abs(tr.netForceXN));
        for (const seg of tr.segments) {
          if (!seg.inField) continue;
          if (seg.id === 'leading' && Math.abs(seg.fxN) > 1e-4) {
            group.add(
              createArrowMesh(
                new THREE.Vector3(xLeadW, 0, 0.24),
                new THREE.Vector3(Math.sign(seg.fxN), 0, 0),
                Math.min(2.0, Math.max(0.45, Math.abs(seg.fxN) * fScale)),
                0xf43f5e,
                0.048
              )
            );
          } else if (seg.id === 'trailing' && Math.abs(seg.fxN) > 1e-4) {
            group.add(
              createArrowMesh(
                new THREE.Vector3(xTrailW, 0, 0.24),
                new THREE.Vector3(Math.sign(seg.fxN), 0, 0),
                Math.min(2.0, Math.max(0.45, Math.abs(seg.fxN) * fScale)),
                0xf43f5e,
                0.048
              )
            );
          } else if ((seg.id === 'top' || seg.id === 'bottom') && Math.abs(seg.fyN) > 1e-4) {
            const xMidInZone =
              (Math.max(xZoneStart, xTrailW) + Math.min(xZoneEnd, xLeadW)) * 0.5;
            const yPos = seg.id === 'top' ? halfH : -halfH;
            group.add(
              createArrowMesh(
                new THREE.Vector3(xMidInZone, yPos, 0.22),
                new THREE.Vector3(0, Math.sign(seg.fyN), 0),
                Math.min(1.1, Math.max(0.32, Math.abs(seg.fyN) * fScale * 0.7)),
                0xfbbf24,
                0.032
              )
            );
          }
        }
      }
    }

    // =========================================================================
    // MODE 2: COASTING ROD MAGNETIC BRAKING ODE
    // =========================================================================
    else if (params.mode === 'coasting_ode') {
      const co = result.coasting;
      const xLeft = -3.6;
      const xMaxW = 3.2;
      const halfH = params.loopWidthCm * 0.055;
      const fracX = Math.min(1.0, co.xNowM / Math.max(0.05, co.xMaxM));
      const rodX = xLeft + 0.7 + fracX * (xMaxW - (xLeft + 0.7));

      // Background uniform -z magnetic field arrows
      for (let ix = 0; ix < 6; ix++) {
        for (let iy = 0; iy < 3; iy++) {
          const bx = xLeft + 0.6 + (ix / 5) * 6.4;
          const by = -halfH * 0.75 + iy * halfH * 0.75;
          group.add(createArrowMesh(new THREE.Vector3(bx, by, 0.5), new THREE.Vector3(0, 0, -1), 1.0, 0x38bdf8, 0.022));
        }
      }

      // Rails + left glowing resistor
      const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.78, roughness: 0.25 });
      for (const ry of [-halfH, halfH]) {
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7.6, 12), railMat);
        rail.rotation.z = Math.PI / 2;
        rail.position.set(0.2, ry, 0);
        group.add(rail);
      }
      const leftBar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, halfH * 2, 12), railMat);
      leftBar.position.set(xLeft, 0, 0);
      group.add(leftBar);

      const thermalFrac = co.k0J > 1e-6 ? co.eThermalJ / co.k0J : 0;
      const resMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.9, 0.32),
        new THREE.MeshStandardMaterial({
          color: 0xf97316,
          emissive: 0xea580c,
          emissiveIntensity: 0.25 + thermalFrac * 1.4,
        })
      );
      resMesh.position.set(xLeft, 0, 0);
      group.add(resMesh);

      // Cyan stopping asymptote line at x = xMaxW
      const stopLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(xMaxW, -halfH - 0.55, 0.05),
          new THREE.Vector3(xMaxW, halfH + 0.55, 0.05),
        ]),
        new THREE.LineBasicMaterial({ color: 0x22d3ee })
      );
      group.add(stopLine);

      // Coasting brass rod
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, halfH * 2 + 0.5, 18),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xb45309, emissiveIntensity: 0.35, metalness: 0.72 })
      );
      rod.position.set(rodX, 0, 0.05);
      group.add(rod);

      // Shrinking velocity v(t) (emerald) and magnetic braking F_B(t) (rose)
      if (params.showVelocityAndFbd && co.vNowMs > 0.05) {
        const vNorm = co.vNowMs / Math.max(0.5, params.coastV0Ms);
        group.add(
          createArrowMesh(
            new THREE.Vector3(rodX, halfH * 0.45, 0.2),
            new THREE.Vector3(1, 0, 0),
            0.3 + vNorm * 1.55,
            0x34d399,
            0.044
          )
        );
        if (params.showSegmentForces) {
          group.add(
            createArrowMesh(
              new THREE.Vector3(rodX, -halfH * 0.45, 0.2),
              new THREE.Vector3(-1, 0, 0),
              0.3 + vNorm * 1.45,
              0xf43f5e,
              0.044
            )
          );
        }
      }

      // Current beads around active rectangle
      if (co.currentNowA > 0.02) {
        const corners = [
          new THREE.Vector3(xLeft, -halfH, 0.1),
          new THREE.Vector3(rodX, -halfH, 0.1),
          new THREE.Vector3(rodX, halfH, 0.1),
          new THREE.Vector3(xLeft, halfH, 0.1),
          new THREE.Vector3(xLeft, -halfH, 0.1),
        ];
        const bGeom = new THREE.SphereGeometry(0.08, 10, 10);
        const beads: LoopBead[] = [];
        for (let i = 0; i < 12; i++) {
          const mesh = new THREE.Mesh(bGeom.clone(), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
          group.add(mesh);
          beads.push({ mesh, frac: i / 12 });
        }
        loopBeadsRef.current = { beads, corners };
      }
    }

    // =========================================================================
    // MODE 3: FALLING LOOP & TERMINAL VELOCITY ODE
    // =========================================================================
    else if (params.mode === 'falling_terminal') {
      const fl = result.falling;
      const halfW = params.loopWidthCm * 0.055;
      const loopH = 2.6;

      // Lower horizontal magnetic field zone (y < 0.2)
      const zone = new THREE.Mesh(
        new THREE.BoxGeometry(6.4, 3.6, 1.5),
        new THREE.MeshPhysicalMaterial({
          color: 0x0ea5e9,
          emissive: 0x0369a1,
          emissiveIntensity: 0.2,
          transparent: true,
          opacity: 0.15,
          depthWrite: false,
        })
      );
      zone.position.set(0, -1.6, 0);
      group.add(zone);

      // Top boundary line y = 0.2
      group.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-3.2, 0.2, 0.06),
            new THREE.Vector3(3.2, 0.2, 0.06),
          ]),
          new THREE.LineBasicMaterial({ color: 0x38bdf8 })
        )
      );

      for (let ix = -2; ix <= 2; ix++) {
        for (const by of [-0.5, -1.6, -2.7]) {
          group.add(createArrowMesh(new THREE.Vector3(ix * 1.15, by, 0.45), new THREE.Vector3(0, 0, -1), 0.9, 0x38bdf8, 0.022));
        }
      }

      // Falling rectangular loop straddling y = 0.2 boundary (bottom active edge inside B!)
      const dropOsc = ((fl.yFallM * 0.45) % 1.45);
      const yBottom = -0.55 - dropOsc;
      const yTop = yBottom + loopH;
      group.add(createRectLoopMesh(-halfW, halfW, yBottom, yTop, 0.08));

      // Live FBD arrows: downward gravity mg (amber) vs. upward magnetic braking F_B (rose)
      if (params.showVelocityAndFbd) {
        const fRef = Math.max(0.1, fl.mgN, fl.fBrakeUpN);
        const fScale = 1.75 / fRef;
        // Gravity mg downward from loop center
        const yMid = (yBottom + yTop) * 0.5;
        group.add(
          createArrowMesh(
            new THREE.Vector3(0, yMid, 0.22),
            new THREE.Vector3(0, -1, 0),
            Math.max(0.45, fl.mgN * fScale),
            0xfbbf24,
            0.048
          )
        );
        // Upward magnetic braking force F_B on bottom active segment inside field!
        if (params.showSegmentForces && fl.fBrakeUpN > 0.01) {
          group.add(
            createArrowMesh(
              new THREE.Vector3(0, yBottom, 0.24),
              new THREE.Vector3(0, 1, 0),
              Math.max(0.35, fl.fBrakeUpN * fScale),
              0xf43f5e,
              0.048
            )
          );
        }
      }

      // Current beads around falling loop
      if (fl.currentNowA > 0.02) {
        const corners = [
          new THREE.Vector3(-halfW, yBottom, 0.14),
          new THREE.Vector3(halfW, yBottom, 0.14),
          new THREE.Vector3(halfW, yTop, 0.14),
          new THREE.Vector3(-halfW, yTop, 0.14),
          new THREE.Vector3(-halfW, yBottom, 0.14),
        ];
        const bGeom = new THREE.SphereGeometry(0.08, 10, 10);
        const beads: LoopBead[] = [];
        for (let i = 0; i < 12; i++) {
          const mesh = new THREE.Mesh(bGeom.clone(), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
          group.add(mesh);
          beads.push({ mesh, frac: i / 12 });
        }
        loopBeadsRef.current = { beads, corners };
      }
    }

    // =========================================================================
    // MODE 4: ROTATIONAL MAGNETIC BRAKING TORQUE COUPLE
    // =========================================================================
    else {
      const rt = result.rotational;
      const halfW = params.loopWidthCm * 0.055;
      const halfL = params.loopLengthCm * 0.065;

      // Uniform horizontal B field arrows (+x)
      for (const yy of [-1.4, 0, 1.4]) {
        for (const zz of [-1.1, 1.1]) {
          group.add(createArrowMesh(new THREE.Vector3(-3.3, yy, zz), new THREE.Vector3(1, 0, 0), 6.4, 0x38bdf8, 0.022));
        }
      }

      const rotor = new THREE.Group();
      rotor.add(createRectLoopMesh(-halfW, halfW, -halfL, halfL, 0, 0xf59e0b, 0.072));
      rotor.add(
        new THREE.Mesh(
          new THREE.PlaneGeometry(halfW * 2, halfL * 2),
          new THREE.MeshBasicMaterial({
            color: 0x0ea5e9,
            transparent: true,
            opacity: 0.16,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        )
      );

      // Rotation axle along y
      const axle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, halfL * 2 + 1.5, 12),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 })
      );
      rotor.add(axle);

      // Equal-and-opposite retarding magnetic force couple on left & right vertical arms!
      if (params.showSegmentForces && rt.armForceMagN > 0.002) {
        const fLen = 0.4 + Math.min(1.5, rt.armForceMagN * 1.8);
        // Opposing CCW (+y) spin: right arm (+halfW) experiences force in +z, left arm (-halfW) in -z (when spinning in +y)
        const dirSign = Math.sin((rt.thetaDeg * Math.PI) / 180) >= 0 ? 1 : -1;
        rotor.add(
          createArrowMesh(
            new THREE.Vector3(halfW, 0, 0),
            new THREE.Vector3(0, 0, dirSign),
            fLen,
            0xf43f5e,
            0.048
          )
        );
        rotor.add(
          createArrowMesh(
            new THREE.Vector3(-halfW, 0, 0),
            new THREE.Vector3(0, 0, -dirSign),
            fLen,
            0xf43f5e,
            0.048
          )
        );
      }

      rotor.rotation.y = (rt.thetaDeg * Math.PI) / 180;
      group.add(rotor);
    }
  }, [params, result]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)]">
      <div ref={mountRef} className="w-full h-full" />

      {/* Top-Left Legend Overlay */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-3 rounded-xl bg-[var(--surface-elevated)]/85 border border-sky-500/25 px-3.5 py-2 text-[11px] text-slate-200 backdrop-blur-md shadow-lg">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400 shrink-0" />
          <MathText text="\vec{B} Field Zone" />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
          <MathText text="\vec{v} / CCW (+I)" />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-400 shrink-0" />
          <MathText text="Magnetic Force \vec{F}_B" />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
          <MathText
            text={params.mode === 'falling_terminal' ? 'Gravity mg' : 'Canceling F_y / Loop'}
          />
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
