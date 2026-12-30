'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import {
  CORE_MATERIALS,
  type Induct134Params,
  type Induct134State,
} from '@/lib/physics/induct-13-4';
import { MathText } from '@/components/simulation/unit13/MathText';
import { createOrbit2DSync, type Orbit2DSyncController } from '@/components/simulation/unit13/useOrbit2DSync';

export interface Induct134ViewportProps {
  params: Induct134Params;
  result: Induct134State;
  viewMode: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
  resetSimNonce: number;
}

interface HelixBead {
  mesh: THREE.Mesh;
  phase: number;
  radius: number;
  length: number;
  turns: number;
  xCenter: number;
  yCenter: number;
}

interface CircuitBead {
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

function buildHelixCoil(
  length: number,
  radius: number,
  turns: number,
  xCenter = 0,
  yCenter = 0,
  wireRadius = 0.055
): THREE.Mesh {
  const samples = Math.max(60, turns * 18);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const x = xCenter + (t - 0.5) * length;
    const a = t * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(x, yCenter + radius * Math.cos(a), radius * Math.sin(a)));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.Mesh(
    new THREE.TubeGeometry(curve, samples, wireRadius, 8, false),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0x92400e,
      emissiveIntensity: 0.38,
      metalness: 0.72,
      roughness: 0.26,
    })
  );
}

function createEnergyTower(
  xPos: number,
  yBase: number,
  zPos: number,
  frac: number,
  maxH: number,
  color: number
): THREE.Group {
  const grp = new THREE.Group();
  const h = Math.max(0.06, Math.min(1, frac) * maxH);
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, h, 0.55),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.85,
      roughness: 0.25,
    })
  );
  bar.position.set(xPos, yBase + h * 0.5, zPos);
  grp.add(bar);

  // Ghost ceiling frame showing total conserved energy U_0
  const frame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(0.62, maxH, 0.62)),
    new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.55 })
  );
  frame.position.set(xPos, yBase + maxH * 0.5, zPos);
  grp.add(frame);
  return grp;
}

export function Induct134Viewport({
  params,
  result,
  viewMode,
  onViewModeChange,
  resetSimNonce,
}: Induct134ViewportProps) {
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

  const helixBeadsRef = useRef<HelixBead[]>([]);
  const circuitBeadsRef = useRef<{ beads: CircuitBead[]; corners: THREE.Vector3[] } | null>(null);
  const isPlayingRef = useRef<boolean>(params.isPlaying);
  const flowSpeedRef = useRef<number>(1.0);

  useEffect(() => {
    isPlayingRef.current = params.isPlaying;
    if (params.mode === 'solenoid_builder') {
      flowSpeedRef.current = params.builderCurrentA * 0.14;
    } else if (params.mode === 'back_emf_lab') {
      flowSpeedRef.current = result.backEmf.iNowA * 0.14;
    } else if (params.mode === 'energy_resistor') {
      flowSpeedRef.current = result.resistorTransfer.iNowA * 0.22;
    } else {
      flowSpeedRef.current = result.capacitorTransfer.iNowA * 0.22;
    }
  }, [
    params.isPlaying,
    params.mode,
    params.builderCurrentA,
    result.backEmf.iNowA,
    result.resistorTransfer.iNowA,
    result.capacitorTransfer.iNowA,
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
    camera.position.set(3.2, 3.0, 10.6);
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
    grid.position.y = -3.7;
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
        const spd = flowSpeedRef.current;

        if (helixBeadsRef.current.length > 0 && Math.abs(spd) > 0.01) {
          for (const hb of helixBeadsRef.current) {
            const t = (((hb.phase + simTime * spd * 0.25) % 1) + 1) % 1;
            const a = t * hb.turns * Math.PI * 2;
            hb.mesh.position.set(
              hb.xCenter + (t - 0.5) * hb.length,
              hb.yCenter + hb.radius * Math.cos(a),
              hb.radius * Math.sin(a)
            );
          }
        }

        if (circuitBeadsRef.current && Math.abs(spd) > 0.01) {
          const { beads, corners } = circuitBeadsRef.current;
          for (const cb of beads) {
            const u = (((cb.frac + simTime * spd * 0.28) % 1) + 1) % 1;
            const sf = u * 4;
            const idx = Math.floor(sf) % 4;
            const t = sf - Math.floor(sf);
            cb.mesh.position.lerpVectors(corners[idx], corners[idx + 1], t);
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
        if (params.mode === 'solenoid_builder') {
          camera.position.set(3.2, 2.8, 10.2);
        } else if (params.mode === 'back_emf_lab') {
          camera.position.set(2.4, 3.0, 10.2);
        } else {
          camera.position.set(2.2, 3.4, 11.4);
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

  // Rebuild 3D geometry
  useEffect(() => {
    const group = contentGroupRef.current;
    if (!group) return;
    disposeGroup(group);
    helixBeadsRef.current = [];
    circuitBeadsRef.current = null;

    const beadGeom = new THREE.SphereGeometry(0.08, 10, 10);

    // =========================================================================
    // MODE 1: SOLENOID INDUCTANCE BUILDER (L_sol = μ_core N² A / ℓ)
    // =========================================================================
    if (params.mode === 'solenoid_builder') {
      const sol = result.solenoid;
      const coreInfo = CORE_MATERIALS[params.coreMaterial];
      const lenW = 1.6 + (params.lengthCm / 30) * 5.2;
      const radW = 0.45 + (params.radiusCm / 6) * 1.15;
      const visualTurns = Math.max(6, Math.min(28, Math.round(params.turnsN / 20)));

      // Helical solenoid coil centered at (0, 0.55, 0)
      group.add(buildHelixCoil(lenW, radW, visualTurns, 0, 0.55, 0.052));

      // Core material cylinder inside solenoid
      if (params.coreMaterial !== 'air') {
        const coreMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(radW * 0.84, radW * 0.84, lenW * 1.04, 32),
          new THREE.MeshStandardMaterial({
            color: coreInfo.threeColor,
            emissive: coreInfo.threeColor,
            emissiveIntensity: params.coreMaterial === 'iron' ? 0.25 : 0.2,
            transparent: true,
            opacity: params.coreMaterial === 'aluminum' ? 0.42 : 0.62,
            metalness: 0.65,
            roughness: 0.3,
          })
        );
        coreMesh.rotation.z = Math.PI / 2;
        coreMesh.position.set(0, 0.55, 0);
        group.add(coreMesh);
      }

      // Volumetric magnetic energy halo proportional to U_L = ½ L I²
      if (params.builderCurrentA > 0.1) {
        const energyGlow = Math.min(0.45, 0.08 + Math.log10(1 + sol.energyStoredMJ) * 0.12);
        const halo = new THREE.Mesh(
          new THREE.CylinderGeometry(radW * 0.92, radW * 0.92, lenW, 28),
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: energyGlow,
            depthWrite: false,
          })
        );
        halo.rotation.z = Math.PI / 2;
        halo.position.set(0, 0.55, 0);
        group.add(halo);
      }

      // Uniform interior magnetic field arrows (+x)
      if (params.showFieldLines && params.builderCurrentA > 0.1) {
        const aLen = Math.min(1.6, 0.55 + Math.log10(1 + sol.bInsideMT) * 0.35);
        for (const xFrac of [-0.32, 0, 0.32]) {
          for (const [oy, oz] of [
            [0, 0],
            [radW * 0.42, 0],
            [-radW * 0.42, 0],
          ]) {
            group.add(
              createArrowMesh(
                new THREE.Vector3(xFrac * lenW - aLen * 0.4, 0.55 + oy, oz),
                new THREE.Vector3(1, 0, 0),
                aLen,
                0x38bdf8,
                0.03
              )
            );
          }
        }
      }

      // Animated current beads along helix
      if (params.builderCurrentA > 0.1) {
        for (let i = 0; i < 12; i++) {
          const mesh = new THREE.Mesh(
            beadGeom.clone(),
            new THREE.MeshBasicMaterial({ color: 0x34d399 })
          );
          group.add(mesh);
          helixBeadsRef.current.push({
            mesh,
            phase: i / 12,
            radius: radW,
            length: lenW,
            turns: visualTurns,
            xCenter: 0,
            yCenter: 0.55,
          });
        }
      }

      // Straight Wire reference (L ≈ 0, EK 13.4.A.1.i) below solenoid
      if (params.compareStraightWire) {
        const wire = new THREE.Mesh(
          new THREE.CylinderGeometry(0.065, 0.065, 5.4, 16),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 })
        );
        wire.rotation.z = Math.PI / 2;
        wire.position.set(0, -1.95, 0);
        group.add(wire);
      }
    }

    // =========================================================================
    // MODE 2: SELF-INDUCED EMF ℰ_i = -L dI/dt & POLARITY INSPECTOR
    // =========================================================================
    else if (params.mode === 'back_emf_lab') {
      const be = result.backEmf;
      const lenW = 4.2;
      const radW = 0.95;
      const turns = Math.max(8, Math.min(20, Math.round(params.inductanceMH / 25)));

      group.add(buildHelixCoil(lenW, radW, turns, 0, 0, 0.06));

      // Terminal leads & polarity globes (Left Terminal A at -3.2, Right Terminal B at +3.2)
      for (const xEnd of [-2.65, 2.65]) {
        const lead = new THREE.Mesh(
          new THREE.CylinderGeometry(0.055, 0.055, 1.1, 12),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.7 })
        );
        lead.rotation.z = Math.PI / 2;
        lead.position.set(xEnd, 0, 0);
        group.add(lead);
      }

      // Terminal polarity colors:
      // Rising current (+x): opposes entry -> Left (+) emerald, Right (-) rose
      // Falling current (+x): pushes forward -> Left (-) rose, Right (+) emerald
      const leftCol =
        be.trend === 'rising' ? 0x10b981 : be.trend === 'falling' ? 0xf43f5e : 0x64748b;
      const rightCol =
        be.trend === 'rising' ? 0xf43f5e : be.trend === 'falling' ? 0x10b981 : 0x64748b;

      const leftNode = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 18, 18),
        new THREE.MeshStandardMaterial({ color: leftCol, emissive: leftCol, emissiveIntensity: 0.55 })
      );
      leftNode.position.set(-3.25, 0, 0);
      group.add(leftNode);

      const rightNode = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 18, 18),
        new THREE.MeshStandardMaterial({ color: rightCol, emissive: rightCol, emissiveIntensity: 0.55 })
      );
      rightNode.position.set(3.25, 0, 0);
      group.add(rightNode);

      // Self-induced EMF arrow above solenoid showing opposing (−x) vs supporting (+x) kick!
      if (Math.abs(be.emfNowV) > 0.02) {
        const emfDir = be.emfNowV >= 0 ? 1 : -1;
        const emfLen = 0.65 + Math.min(2.2, Math.abs(be.emfNowV) * 0.55);
        group.add(
          createArrowMesh(
            new THREE.Vector3(-emfDir * emfLen * 0.5, 1.85, 0),
            new THREE.Vector3(emfDir, 0, 0),
            emfLen,
            0xfbbf24,
            0.055
          )
        );
      }

      // Current flow arrow below solenoid
      if (Math.abs(be.iNowA) > 0.05) {
        const iDir = be.iNowA >= 0 ? 1 : -1;
        const iLen = 0.55 + Math.min(2.0, Math.abs(be.iNowA) * 0.2);
        group.add(
          createArrowMesh(
            new THREE.Vector3(-iDir * iLen * 0.5, -1.75, 0),
            new THREE.Vector3(iDir, 0, 0),
            iLen,
            0x34d399,
            0.045
          )
        );

        // Helix current beads
        for (let i = 0; i < 12; i++) {
          const mesh = new THREE.Mesh(beadGeom.clone(), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
          group.add(mesh);
          helixBeadsRef.current.push({
            mesh,
            phase: i / 12,
            radius: radW,
            length: lenW,
            turns,
            xCenter: 0,
            yCenter: 0,
          });
        }
      }
    }

    // =========================================================================
    // MODE 3: MAGNETIC ENERGY DISSIPATED IN RESISTOR (RL CONSERVATION)
    // =========================================================================
    else if (params.mode === 'energy_resistor') {
      const rt = result.resistorTransfer;
      const uFracL = rt.u0MJ > 1e-6 ? rt.uLNowMJ / rt.u0MJ : 0;
      const uFracTh = rt.u0MJ > 1e-6 ? rt.eThermalNowMJ / rt.u0MJ : 0;

      // Rectangular closed circuit loop wires
      const corners = [
        new THREE.Vector3(-2.8, -1.2, 0),
        new THREE.Vector3(1.6, -1.2, 0),
        new THREE.Vector3(1.6, 1.2, 0),
        new THREE.Vector3(-2.8, 1.2, 0),
        new THREE.Vector3(-2.8, -1.2, 0),
      ];
      for (let i = 0; i < 4; i++) {
        group.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.LineCurve3(corners[i], corners[i + 1]), 6, 0.048, 8, false),
            new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7 })
          )
        );
      }

      // Solenoid inductor along top wire
      group.add(buildHelixCoil(2.6, 0.58, 12, -0.6, 1.2, 0.052));
      const bHalo = new THREE.Mesh(
        new THREE.CylinderGeometry(0.54, 0.54, 2.6, 24),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.08 + uFracL * 0.45,
          depthWrite: false,
        })
      );
      bHalo.rotation.z = Math.PI / 2;
      bHalo.position.set(-0.6, 1.2, 0);
      group.add(bHalo);

      // Load resistor along bottom wire glowing hotter as thermal energy accumulates
      const resBox = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.46, 0.46),
        new THREE.MeshStandardMaterial({
          color: 0xf97316,
          emissive: 0xea580c,
          emissiveIntensity: 0.2 + uFracTh * 1.4,
          roughness: 0.35,
        })
      );
      resBox.position.set(-0.6, -1.2, 0);
      group.add(resBox);

      // Animated decaying current beads around circuit loop
      if (rt.iNowA > 0.05) {
        const beads: CircuitBead[] = [];
        for (let i = 0; i < 12; i++) {
          const mesh = new THREE.Mesh(beadGeom.clone(), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
          group.add(mesh);
          beads.push({ mesh, frac: i / 12 });
        }
        circuitBeadsRef.current = { beads, corners };
      }

      // 3D Energy Conservation Towers on right side: U_L (sky) & E_thermal (orange)
      if (params.showEnergyTowers) {
        group.add(createEnergyTower(2.9, -1.6, 0, uFracL, 3.2, 0x38bdf8));
        group.add(createEnergyTower(3.9, -1.6, 0, uFracTh, 3.2, 0xf97316));
      }
    }

    // =========================================================================
    // MODE 4: MAGNETIC ENERGY CHARGING CAPACITOR (LC HARMONIC EXCHANGE)
    // =========================================================================
    else {
      const lc = result.capacitorTransfer;
      const uFracL = lc.uTotalMJ > 1e-6 ? lc.uLNowMJ / lc.uTotalMJ : 0;
      const uFracC = lc.uTotalMJ > 1e-6 ? lc.uCNowMJ / lc.uTotalMJ : 0;

      // Closed LC circuit frame
      const corners = [
        new THREE.Vector3(-2.8, -1.2, 0),
        new THREE.Vector3(1.4, -1.2, 0),
        new THREE.Vector3(1.4, 1.2, 0),
        new THREE.Vector3(-2.8, 1.2, 0),
        new THREE.Vector3(-2.8, -1.2, 0),
      ];
      for (let i = 0; i < 4; i++) {
        group.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.LineCurve3(corners[i], corners[i + 1]), 6, 0.048, 8, false),
            new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7 })
          )
        );
      }

      // Inductor along left side (rotated vertical along y)
      const indGroup = new THREE.Group();
      indGroup.add(buildHelixCoil(2.0, 0.52, 10, 0, 0, 0.05));
      indGroup.add(
        new THREE.Mesh(
          new THREE.CylinderGeometry(0.48, 0.48, 2.0, 24),
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.06 + uFracL * 0.48,
            depthWrite: false,
          })
        )
      );
      indGroup.rotation.z = Math.PI / 2;
      indGroup.position.set(-2.8, 0, 0);
      group.add(indGroup);

      // Parallel-plate capacitor on right branch (x = +1.4)
      const qSign = lc.qNowMilliC >= 0 ? 1 : -1;
      const qIntensity = Math.min(1, Math.abs(lc.qNowMilliC) / Math.max(1e-4, lc.qMaxMilliC));
      const topPlateCol = qIntensity < 0.05 ? 0x64748b : qSign > 0 ? 0xf43f5e : 0x38bdf8;
      const botPlateCol = qIntensity < 0.05 ? 0x64748b : qSign > 0 ? 0x38bdf8 : 0xf43f5e;

      const topPlate = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.12, 0.9),
        new THREE.MeshStandardMaterial({ color: topPlateCol, emissive: topPlateCol, emissiveIntensity: 0.25 + qIntensity * 0.65 })
      );
      topPlate.position.set(1.4, 0.28, 0);
      group.add(topPlate);

      const botPlate = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.12, 0.9),
        new THREE.MeshStandardMaterial({ color: botPlateCol, emissive: botPlateCol, emissiveIntensity: 0.25 + qIntensity * 0.65 })
      );
      botPlate.position.set(1.4, -0.28, 0);
      group.add(botPlate);

      // Electric field arrows between plates when charged
      if (params.showFieldLines && qIntensity > 0.08) {
        const eDir = -qSign; // +top -> -bottom points -y
        for (const ox of [-0.32, 0, 0.32]) {
          group.add(
            createArrowMesh(
              new THREE.Vector3(1.4 + ox, -eDir * 0.2, 0),
              new THREE.Vector3(0, eDir, 0),
              0.42,
              0xfbbf24,
              0.025
            )
          );
        }
      }

      // Oscillating current beads around LC loop
      if (Math.abs(lc.iNowA) > 0.05) {
        const beads: CircuitBead[] = [];
        for (let i = 0; i < 12; i++) {
          const mesh = new THREE.Mesh(
            beadGeom.clone(),
            new THREE.MeshBasicMaterial({ color: lc.iNowA >= 0 ? 0x34d399 : 0xfb7185 })
          );
          group.add(mesh);
          beads.push({ mesh, frac: i / 12 });
        }
        circuitBeadsRef.current = { beads, corners };
      }

      // 3D Energy Conservation Towers on right side: U_L (sky) vs U_C (amber)
      if (params.showEnergyTowers) {
        group.add(createEnergyTower(2.9, -1.6, 0, uFracL, 3.2, 0x38bdf8));
        group.add(createEnergyTower(3.9, -1.6, 0, uFracC, 3.2, 0xfbbf24));
      }
    }
  }, [params, result]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)]">
      <div ref={mountRef} className="w-full h-full" />

      {/* Top-Left Legend Overlay */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-3 rounded-xl bg-[var(--surface-elevated)]/85 border border-sky-500/25 px-3.5 py-2 text-[11px] text-slate-200 backdrop-blur-md shadow-lg">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
          <MathText text="Inductor / ℰ_i / U_C" />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400 shrink-0" />
          <MathText text="\vec{B} Field / U_L" />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
          Current I / (+)
        </span>
        {params.mode === 'energy_resistor' && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-400 shrink-0" />
            <MathText text="Resistor Heat E_th" />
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
