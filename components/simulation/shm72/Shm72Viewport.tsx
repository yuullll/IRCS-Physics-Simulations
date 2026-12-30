'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  PLANET_PRESETS,
  computeShm72Metrics,
  evaluateShm72AtTime,
  type Shm72Params,
} from '@/lib/physics/shm-7-2';

interface Shm72ViewportProps {
  params: Shm72Params;
  simTimeRef: React.MutableRefObject<number>;
  isPlaying: boolean;
  playbackSpeed: number;
  externalViewMode?: '3d' | '2d';
  onTimeTick?: (t: number) => void;
}

/**
 * Builds a clean high-contrast floating canvas label sprite.
 */
function createBadgeSprite(
  text: string,
  accentColor: string,
  width = 256,
  height = 56
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(4, 15, 13, 0.88)';
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2.5;
    const r = 10;
    ctx.beginPath();
    ctx.moveTo(r, 4);
    ctx.lineTo(width - r, 4);
    ctx.quadraticCurveTo(width - 4, 4, width - 4, r);
    ctx.lineTo(width - 4, height - r);
    ctx.quadraticCurveTo(width - 4, height - 4, width - r, height - 4);
    ctx.lineTo(r, height - 4);
    ctx.quadraticCurveTo(4, height - 4, 4, height - r);
    ctx.lineTo(4, r);
    ctx.quadraticCurveTo(4, 4, r, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ecfdf5';
    ctx.font = '700 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, width / 2, height / 2 + 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(width / 205, height / 205, 1);
  return sprite;
}

/**
 * Builds a unit-length (0 -> 1 along +X) helical coil tube geometry.
 * Scaling mesh.scale.x dynamically stretches/compresses the spring with zero GC!
 */
function createUnitHelixGeometry(
  coils: number,
  coilRadius: number,
  wireRadius: number
): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const lead = 0.06;
  const totalSteps = coils * 10;
  pts.push(new THREE.Vector3(0, 0, 0));
  pts.push(new THREE.Vector3(lead, 0, 0));
  for (let i = 0; i <= totalSteps; i += 1) {
    const u = i / totalSteps;
    const x = lead + u * (1 - 2 * lead);
    const angle = u * coils * Math.PI * 2;
    pts.push(
      new THREE.Vector3(
        x,
        Math.sin(angle) * coilRadius,
        Math.cos(angle) * coilRadius
      )
    );
  }
  pts.push(new THREE.Vector3(1 - lead, 0, 0));
  pts.push(new THREE.Vector3(1, 0, 0));
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, coils * 7, wireRadius, 6, false);
}

/**
 * Builds a composite metallic mass block assembly (beveled core + top collar + calibrated plates).
 */
function createMassBlockGroup(
  massValue: number,
  primaryHex: number,
  accentHex: number
): THREE.Group {
  const group = new THREE.Group();
  const scaleFactor = Math.cbrt(Math.max(0.25, massValue));
  const w = 0.56 * Math.min(1.45, Math.max(0.75, scaleFactor));
  const h = 0.44 * Math.min(1.5, Math.max(0.78, scaleFactor));
  const d = 0.52 * Math.min(1.38, Math.max(0.78, scaleFactor));

  const bodyMat = new THREE.MeshStandardMaterial({
    color: primaryHex,
    metalness: 0.45,
    roughness: 0.28,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.72,
    roughness: 0.35,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.65,
    metalness: 0.2,
    roughness: 0.2,
  });

  // Main calibrated block
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
  body.position.y = h / 2 + 0.04;
  group.add(body);

  // Dark anodized base sled riding on the air track
  const sled = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.08, 0.06, d + 0.06),
    trimMat
  );
  sled.position.y = 0.03;
  group.add(sled);

  // Luminous centerline stripe to read exact x(t) alignment
  const centerStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, h + 0.04, d + 0.04),
    glowMat
  );
  centerStripe.position.y = h / 2 + 0.04;
  group.add(centerStripe);

  // Top mass-plate discs representing added inertia plates
  const plateCount = Math.min(4, Math.max(1, Math.round(massValue)));
  for (let i = 0; i < plateCount; i += 1) {
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.32, w * 0.34, 0.045, 20),
      trimMat
    );
    plate.position.y = h + 0.06 + i * 0.052;
    group.add(plate);
  }

  // Left spring hook eye
  const hook = new THREE.Mesh(
    new THREE.TorusGeometry(0.07, 0.018, 10, 18),
    trimMat
  );
  hook.position.set(-w / 2 - 0.04, h * 0.48 + 0.04, 0);
  group.add(hook);

  group.userData.halfWidth = w / 2;
  group.userData.hookHeight = h * 0.48 + 0.04;
  return group;
}

/**
 * Builds a complete pendulum assembly (pivot collar, rod, bob sphere, equilibrium plumb line, swept arc).
 */
interface PendulumRigHandles {
  root: THREE.Group;
  pivot: THREE.Group;
  lengthVisual: number;
}

function createPendulumRig(
  lengthMeters: number,
  bobMass: number,
  angleDeg: number,
  colorHex: number,
  emissiveHex: number
): PendulumRigHandles {
  const root = new THREE.Group();
  // Map 0.25m..3.5m into clear visual range 1.05..2.85 world units
  const lengthVisual = 0.72 + Math.min(3.6, Math.max(0.25, lengthMeters)) * 0.62;
  const bobRadius = 0.14 + Math.cbrt(Math.max(0.2, bobMass)) * 0.075;

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.75,
    roughness: 0.25,
  });
  const rodMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.65,
    roughness: 0.3,
  });
  const bobMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: emissiveHex,
    emissiveIntensity: 0.22,
    metalness: 0.5,
    roughness: 0.24,
  });

  // Pivot bearing housing
  const bearing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.16, 20),
    metalMat
  );
  bearing.rotation.x = Math.PI / 2;
  root.add(bearing);

  // Dashed vertical equilibrium plumb line
  const plumbPts = [
    new THREE.Vector3(0, 0, -0.02),
    new THREE.Vector3(0, -(lengthVisual + 0.32), -0.02),
  ];
  const plumbGeo = new THREE.BufferGeometry().setFromPoints(plumbPts);
  const plumbMat = new THREE.LineDashedMaterial({
    color: 0x334155,
    dashSize: 0.08,
    gapSize: 0.06,
  });
  const plumbLine = new THREE.Line(plumbGeo, plumbMat);
  plumbLine.computeLineDistances();
  root.add(plumbLine);

  // Swept amplitude arc showing +-theta0
  const thetaRad = (angleDeg * Math.PI) / 180;
  const arcPts: THREE.Vector3[] = [];
  const arcSteps = 28;
  for (let i = 0; i <= arcSteps; i += 1) {
    const th = -thetaRad + (i / arcSteps) * (2 * thetaRad);
    arcPts.push(
      new THREE.Vector3(
        Math.sin(th) * lengthVisual,
        -Math.cos(th) * lengthVisual,
        -0.02
      )
    );
  }
  const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPts);
  const arcMat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.42,
  });
  root.add(new THREE.Line(arcGeo, arcMat));

  // Rotating pivot group
  const pivot = new THREE.Group();
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, lengthVisual, 12),
    rodMat
  );
  rod.position.y = -lengthVisual / 2;
  pivot.add(rod);

  const bob = new THREE.Mesh(
    new THREE.SphereGeometry(bobRadius, 24, 24),
    bobMat
  );
  bob.position.y = -lengthVisual;
  pivot.add(bob);

  // Equatorial measurement ring on bob
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(bobRadius * 1.02, 0.014, 10, 24),
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: emissiveHex,
      emissiveIntensity: 0.45,
      metalness: 0.3,
      roughness: 0.25,
    })
  );
  band.rotation.x = Math.PI / 2;
  band.position.y = -lengthVisual;
  pivot.add(band);

  root.add(pivot);
  return { root, pivot, lengthVisual };
}

/**
 * Recursively disposes Three.js geometries, materials, and textures in a group.
 */
function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).geometry) {
      (child as THREE.Mesh).geometry.dispose();
    }
    const mat = (child as THREE.Mesh).material;
    if (mat) {
      const mats = Array.isArray(mat) ? mat : [mat];
      for (const m of mats) {
        const spriteMat = m as THREE.SpriteMaterial;
        if (spriteMat.map) spriteMat.map.dispose();
        m.dispose();
      }
    }
  });
}

export default function Shm72Viewport({
  params,
  simTimeRef,
  isPlaying,
  playbackSpeed,
  externalViewMode = '3d',
  onTimeTick,
}: Shm72ViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const paramsRef = useRef(params);
  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(playbackSpeed);
  const onTimeTickRef = useRef(onTimeTick);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const sceneRootRef = useRef<THREE.Group | null>(null);
  const [sceneReady, setSceneReady] = useState(false);

  // Handles updated every animation frame without allocations
  const rigHandlesRef = useRef<{
    // Mode 1: Phasor + Projection + Wave
    phasorArm?: THREE.Group;
    phasorTip?: THREE.Mesh;
    projBlock?: THREE.Group;
    projLine?: THREE.Line;
    projLinePositions?: Float32Array;
    waveLine?: THREE.Line;
    wavePositions?: Float32Array;
    wavePointCount?: number;
    // Mode 2: Dual Spring Bench
    springA?: THREE.Mesh[];
    blockA?: THREE.Group;
    anchorAX?: number;
    springB?: THREE.Mesh[];
    blockB?: THREE.Group;
    anchorBX?: number;
    cycleRingA?: THREE.Mesh;
    cycleRingB?: THREE.Mesh;
    // Mode 3: Dual Pendulum
    pendA?: PendulumRigHandles;
    pendB?: PendulumRigHandles;
    // Mode 4: Paired Spring vs Pendulum
    pairedSpring?: THREE.Mesh[];
    pairedBlock?: THREE.Group;
    pairedAnchorX?: number;
    pairedPend?: PendulumRigHandles;
    syncHalo?: THREE.Mesh;
  }>({});

  useEffect(() => {
    paramsRef.current = params;
    isPlayingRef.current = isPlaying;
    speedRef.current = playbackSpeed;
    onTimeTickRef.current = onTimeTick;
  }, [params, isPlaying, playbackSpeed, onTimeTick]);

  // Apply 3D vs 2D camera view smoothly
  useEffect(() => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const mode = paramsRef.current.mode;
    if (externalViewMode === '2d') {
      if (mode === 'omega_period_freq') {
        cam.position.set(0.35, 1.55, 11.4);
        ctrl.target.set(0.35, 1.55, 0);
      } else if (mode === 'spring_oscillator') {
        cam.position.set(0.1, 1.15, 10.6);
        ctrl.target.set(0.1, 0.95, 0);
      } else if (mode === 'simple_pendulum') {
        cam.position.set(0, 1.95, 10.8);
        ctrl.target.set(0, 1.95, 0);
      } else {
        cam.position.set(0, 1.8, 11.8);
        ctrl.target.set(0, 1.8, 0);
      }
      ctrl.enableRotate = false;
    } else {
      if (mode === 'omega_period_freq') {
        cam.position.set(0.45, 2.5, 12.1);
        ctrl.target.set(0.3, 1.65, 0);
      } else if (mode === 'spring_oscillator') {
        cam.position.set(0.55, 3.85, 10.8);
        ctrl.target.set(0.0, 0.75, 0);
      } else if (mode === 'simple_pendulum') {
        cam.position.set(0.7, 2.55, 10.4);
        ctrl.target.set(0, 1.9, 0);
      } else {
        cam.position.set(0.35, 2.85, 11.6);
        ctrl.target.set(0, 1.75, 0);
      }
      ctrl.enableRotate = true;
    }
    ctrl.update();
  }, [externalViewMode, params.mode, sceneReady]);

  // Rebuild 3D apparatus whenever structural rig parameters change
  useEffect(() => {
    const root = sceneRootRef.current;
    if (!root) return;

    while (root.children.length > 0) {
      const child = root.children[0];
      root.remove(child);
      disposeObject3D(child);
    }
    rigHandlesRef.current = {};

    const mode = params.mode;
    const metrics = computeShm72Metrics(params);

    // Subtle dark laboratory deck & precision grid
    const planetInfo = PLANET_PRESETS.find((p) => p.id === params.planetId);
    const gridAccent =
      mode === 'paired_race_lab' || mode === 'simple_pendulum'
        ? new THREE.Color(planetInfo?.accentHex ?? '#10b981')
        : new THREE.Color('#10b981');

    const floorGeo = new THREE.PlaneGeometry(18, 14);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x05110f,
      roughness: 0.88,
      metalness: 0.15,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    root.add(floor);

    const grid = new THREE.GridHelper(
      14,
      28,
      gridAccent.getHex(),
      0x0e2a24
    );
    grid.position.y = -0.01;
    root.add(grid);

    const railMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.72,
      roughness: 0.34,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.82,
      roughness: 0.24,
    });

    // =====================================================================
    // MODE 1: Reference Circle (Phasor) + SHM Block + Live Sinusoidal Wave
    // =====================================================================
    if (mode === 'omega_period_freq') {
      const radius = 0.75 + Math.min(1.2, Math.max(0.2, params.amplitude)) * 0.72;
      const wheelCenter = new THREE.Vector3(-2.15, 1.55, 0);

      // Precision Reference Circle Frame
      const ringGeo = new THREE.TorusGeometry(radius, 0.042, 16, 64);
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.35,
        metalness: 0.55,
        roughness: 0.25,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.copy(wheelCenter);
      root.add(ring);

      // Backing disk & cardinal axes on reference circle
      const disk = new THREE.Mesh(
        new THREE.CircleGeometry(radius - 0.02, 48),
        new THREE.MeshStandardMaterial({
          color: 0x061916,
          roughness: 0.9,
          metalness: 0.1,
          side: THREE.DoubleSide,
        })
      );
      disk.position.set(wheelCenter.x, wheelCenter.y, -0.04);
      root.add(disk);

      // Crosshairs (0, pi/2, pi, 3pi/2)
      const axisMat = new THREE.LineBasicMaterial({
        color: 0x1e4d42,
      });
      const hAxis = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(wheelCenter.x - radius, wheelCenter.y, 0.01),
          new THREE.Vector3(wheelCenter.x + radius, wheelCenter.y, 0.01),
        ]),
        axisMat
      );
      const vAxis = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(wheelCenter.x, wheelCenter.y - radius, 0.01),
          new THREE.Vector3(wheelCenter.x, wheelCenter.y + radius, 0.01),
        ]),
        axisMat
      );
      root.add(hAxis, vAxis);

      // Rotating phasor radial arm
      const phasorArm = new THREE.Group();
      phasorArm.position.copy(wheelCenter);
      const armShaft = new THREE.Mesh(
        new THREE.BoxGeometry(radius, 0.045, 0.045),
        new THREE.MeshStandardMaterial({
          color: 0x34d399,
          emissive: 0x10b981,
          emissiveIntensity: 0.7,
        })
      );
      armShaft.position.x = radius / 2;
      phasorArm.add(armShaft);

      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.12, 20),
        steelMat
      );
      hub.rotation.x = Math.PI / 2;
      phasorArm.add(hub);

      const phasorTip = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 20, 20),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.85,
        })
      );
      phasorTip.position.set(radius, 0, 0.04);
      phasorArm.add(phasorTip);
      root.add(phasorArm);

      // Vertical SHM Track alongside the right edge of the reference circle
      const trackX = 0.22;
      const trackBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, radius * 2.45, 0.14),
        railMat
      );
      trackBar.position.set(trackX, wheelCenter.y, -0.06);
      root.add(trackBar);

      // Equilibrium marker on vertical track
      const eqTick = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.03, 0.2),
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x10b981,
          emissiveIntensity: 0.6,
        })
      );
      eqTick.position.set(trackX, wheelCenter.y, 0);
      root.add(eqTick);

      // Projected SHM oscillator carriage moving along Y = R cos(omega t + phi)
      const projBlock = new THREE.Group();
      const carriage = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.32, 0.28),
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x059669,
          emissiveIntensity: 0.35,
          metalness: 0.45,
          roughness: 0.25,
        })
      );
      projBlock.add(carriage);
      projBlock.position.set(trackX, wheelCenter.y, 0.06);
      root.add(projBlock);

      // Dynamic horizontal laser connecting phasor tip to projected SHM carriage
      const projLinePositions = new Float32Array(6);
      const projLineGeo = new THREE.BufferGeometry();
      projLineGeo.setAttribute(
        'position',
        new THREE.BufferAttribute(projLinePositions, 3)
      );
      const projLine = new THREE.Line(
        projLineGeo,
        new THREE.LineBasicMaterial({ color: 0x38bdf8 })
      );
      root.add(projLine);

      // Live scrolling sinusoidal wave panel extending to the right (+X)
      const wavePointCount = 96;
      const wavePositions = new Float32Array(wavePointCount * 3);
      const waveGeo = new THREE.BufferGeometry();
      waveGeo.setAttribute(
        'position',
        new THREE.BufferAttribute(wavePositions, 3)
      );
      const waveLine = new THREE.Line(
        waveGeo,
        new THREE.LineBasicMaterial({ color: 0x34d399 })
      );
      root.add(waveLine);

      // Wave backing grid panel
      const wavePanel = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, radius * 2.3),
        new THREE.MeshStandardMaterial({
          color: 0x061714,
          roughness: 0.92,
          side: THREE.DoubleSide,
        })
      );
      wavePanel.position.set(trackX + 1.9, wheelCenter.y, -0.05);
      root.add(wavePanel);

      const waveAxis = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(trackX + 0.2, wheelCenter.y, -0.02),
          new THREE.Vector3(trackX + 3.6, wheelCenter.y, -0.02),
        ]),
        new THREE.LineBasicMaterial({ color: 0x1e4d42 })
      );
      root.add(waveAxis);

      // Labels positioned cleanly below the wheel & wave panel so top HUD never obscures them
      const wheelBadge = createBadgeSprite(
        `ω = ${metrics.omegaA.toFixed(2)} rad/s`,
        '#10b981',
        260,
        52
      );
      wheelBadge.position.set(wheelCenter.x, wheelCenter.y - radius - 0.36, 0.08);
      root.add(wheelBadge);

      const waveBadge = createBadgeSprite(
        `T = ${metrics.periodA.toFixed(2)}s • f = ${metrics.frequencyA.toFixed(2)}Hz`,
        '#38bdf8',
        320,
        52
      );
      waveBadge.position.set(trackX + 1.9, wheelCenter.y - radius - 0.36, 0.08);
      root.add(waveBadge);

      rigHandlesRef.current = {
        phasorArm,
        phasorTip,
        projBlock,
        projLine,
        projLinePositions,
        waveLine,
        wavePositions,
        wavePointCount,
      };
    }

    // =====================================================================
    // MODE 2: Ideal Spring-Mass Oscillator Bench (Single or Dual A vs B)
    // =====================================================================
    if (mode === 'spring_oscillator') {
      const buildSpringLane = (
        zPos: number,
        massVal: number,
        kVal: number,
        arrangement: Shm72Params['springArrangement'],
        primaryHex: number,
        accentHex: number,
        labelText: string,
        labelHex: string
      ) => {
        const trackLen = 6.2;
        const anchorX = -2.85;

        // Air track base
        const track = new THREE.Mesh(
          new THREE.BoxGeometry(trackLen, 0.14, 0.78),
          railMat
        );
        track.position.set(0.15, 0.07, zPos);
        root.add(track);

        // Fixed left anchor wall
        const anchorWall = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.92, 0.82),
          steelMat
        );
        anchorWall.position.set(anchorX - 0.12, 0.46, zPos);
        root.add(anchorWall);

        // Equilibrium x = 0 laser strip on the track
        const eqMark = new THREE.Mesh(
          new THREE.BoxGeometry(0.035, 0.16, 0.84),
          new THREE.MeshStandardMaterial({
            color: accentHex,
            emissive: accentHex,
            emissiveIntensity: 0.7,
          })
        );
        eqMark.position.set(0.35, 0.08, zPos);
        root.add(eqMark);

        // Mass block
        const block = createMassBlockGroup(massVal, primaryHex, accentHex);
        block.position.set(0.35, 0.14, zPos);
        root.add(block);

        // Coiled spring(s) whose wire thickness reflects k
        const wireR = 0.016 + Math.min(0.022, (kVal / 100) * 0.018);
        const springMat = new THREE.MeshStandardMaterial({
          color: 0xd1fae5,
          metalness: 0.85,
          roughness: 0.22,
        });
        const hookY = 0.14 + (block.userData.hookHeight as number);

        const springs: THREE.Mesh[] = [];
        if (arrangement === 'parallel') {
          const geo = createUnitHelixGeometry(11, 0.085, wireR);
          const s1 = new THREE.Mesh(geo, springMat);
          const s2 = new THREE.Mesh(geo, springMat);
          s1.position.set(anchorX, hookY, zPos - 0.15);
          s2.position.set(anchorX, hookY, zPos + 0.15);
          root.add(s1, s2);
          springs.push(s1, s2);
        } else {
          const coils =
            arrangement === 'half_cut' ? 7 : arrangement === 'series' ? 16 : 11;
          const geo = createUnitHelixGeometry(coils, 0.11, wireR);
          const s = new THREE.Mesh(geo, springMat);
          s.position.set(anchorX, hookY, zPos);
          root.add(s);
          springs.push(s);
        }

        // Badge on anchor wall
        const badge = createBadgeSprite(labelText, labelHex, 300, 54);
        badge.position.set(-1.35, 1.18, zPos);
        root.add(badge);

        return { block, springs, anchorX };
      };

      const zA = params.compareEnabled ? -0.92 : 0;
      const laneA = buildSpringLane(
        zA,
        params.mass,
        metrics.kEff,
        params.springArrangement,
        0x10b981,
        0x34d399,
        `A: T = ${metrics.periodA.toFixed(2)}s (${params.mass.toFixed(1)}kg)`,
        '#10b981'
      );

      rigHandlesRef.current.blockA = laneA.block;
      rigHandlesRef.current.springA = laneA.springs;
      rigHandlesRef.current.anchorAX = laneA.anchorX;

      if (params.compareEnabled) {
        const massB = params.mass * params.scaleMassB;
        const kB = metrics.kEff * params.scaleKB;
        const laneB = buildSpringLane(
          0.92,
          massB,
          kB,
          'single',
          0xf59e0b,
          0xfbbf24,
          `B: T = ${metrics.periodB.toFixed(2)}s (${metrics.periodRatioBtoA.toFixed(2)}× T_A)`,
          '#f59e0b'
        );
        rigHandlesRef.current.blockB = laneB.block;
        rigHandlesRef.current.springB = laneB.springs;
        rigHandlesRef.current.anchorBX = laneB.anchorX;
      }
    }

    // =====================================================================
    // MODE 3: Simple Pendulum Gantry (Single or Dual A vs B)
    // =====================================================================
    if (mode === 'simple_pendulum') {
      const gantryHeight = 3.35;
      const gantryWidth = params.compareEnabled ? 4.4 : 2.6;

      // Overhead brushed aluminum gantry
      const crossBeam = new THREE.Mesh(
        new THREE.BoxGeometry(gantryWidth, 0.14, 0.24),
        steelMat
      );
      crossBeam.position.set(0, gantryHeight, 0);
      root.add(crossBeam);

      for (const side of [-1, 1]) {
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, gantryHeight, 0.2),
          railMat
        );
        pillar.position.set((side * gantryWidth) / 2, gantryHeight / 2, 0);
        root.add(pillar);

        const foot = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, 0.08, 0.9),
          steelMat
        );
        foot.position.set((side * gantryWidth) / 2, 0.04, 0);
        root.add(foot);
      }

      const xA = params.compareEnabled ? -1.15 : 0;
      const pendA = createPendulumRig(
        params.pendulumLength,
        params.pendulumMass,
        params.pendulumAngleDeg,
        0x10b981,
        0x34d399
      );
      pendA.root.position.set(xA, gantryHeight - 0.08, 0);
      root.add(pendA.root);
      rigHandlesRef.current.pendA = pendA;

      const badgeA = createBadgeSprite(
        `A: l=${params.pendulumLength.toFixed(2)}m • T=${metrics.periodA.toFixed(2)}s`,
        '#10b981',
        310,
        54
      );
      badgeA.position.set(xA, gantryHeight + 0.42, 0);
      root.add(badgeA);

      if (params.compareEnabled) {
        const lenB = params.pendulumLength * params.scaleLengthB;
        const bobMassB = params.pendulumMass * params.scalePendMassB;
        const pendB = createPendulumRig(
          lenB,
          bobMassB,
          params.pendulumAngleDeg,
          0xf59e0b,
          0xfbbf24
        );
        pendB.root.position.set(1.15, gantryHeight - 0.08, 0);
        root.add(pendB.root);
        rigHandlesRef.current.pendB = pendB;

        const badgeB = createBadgeSprite(
          `B: T=${metrics.periodB.toFixed(2)}s (${metrics.periodRatioBtoA.toFixed(2)}× T_A)`,
          '#f59e0b',
          310,
          54
        );
        badgeB.position.set(1.15, gantryHeight + 0.42, 0);
        root.add(badgeB);
      }
    }

    // =====================================================================
    // MODE 4: Paired Spring vs. Pendulum Planetary Gravity Race Lab
    // =====================================================================
    if (mode === 'paired_race_lab') {
      // Planetary deck ring
      const deckRing = new THREE.Mesh(
        new THREE.TorusGeometry(4.0, 0.05, 12, 64),
        new THREE.MeshStandardMaterial({
          color: gridAccent.getHex(),
          emissive: gridAccent.getHex(),
          emissiveIntensity: metrics.isPairedSynchronized ? 0.85 : 0.3,
        })
      );
      deckRing.rotation.x = Math.PI / 2;
      deckRing.position.y = 0.03;
      root.add(deckRing);
      rigHandlesRef.current.syncHalo = deckRing;

      // LEFT STATION: Spring-Mass Oscillator (g-independent!)
      const springTrack = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.14, 0.78),
        railMat
      );
      springTrack.position.set(-1.9, 0.65, 0);
      root.add(springTrack);

      for (const lx of [-3.45, -0.35]) {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.62, 0.55),
          steelMat
        );
        leg.position.set(lx, 0.31, 0);
        root.add(leg);
      }

      const anchorX = -3.48;
      const anchorWall = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.72, 0.78),
        steelMat
      );
      anchorWall.position.set(anchorX - 0.1, 1.0, 0);
      root.add(anchorWall);

      const springBlock = createMassBlockGroup(params.mass, 0x10b981, 0x34d399);
      springBlock.position.set(-1.65, 0.72, 0);
      root.add(springBlock);

      const springGeo = createUnitHelixGeometry(10, 0.1, 0.02);
      const springMesh = new THREE.Mesh(
        springGeo,
        new THREE.MeshStandardMaterial({
          color: 0xd1fae5,
          metalness: 0.85,
          roughness: 0.22,
        })
      );
      springMesh.position.set(
        anchorX,
        0.72 + (springBlock.userData.hookHeight as number),
        0
      );
      root.add(springMesh);

      const springBadge = createBadgeSprite(
        `SPRING: T_s = ${metrics.springPeriod.toFixed(2)}s`,
        '#10b981',
        290,
        54
      );
      springBadge.position.set(-1.85, 1.95, 0);
      root.add(springBadge);

      rigHandlesRef.current.pairedBlock = springBlock;
      rigHandlesRef.current.pairedSpring = [springMesh];
      rigHandlesRef.current.pairedAnchorX = anchorX;

      // RIGHT STATION: Simple Pendulum (g-dependent!)
      const gantryH = 3.2;
      const gantryCenterX = 1.95;
      const crossBeam = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.12, 0.22),
        steelMat
      );
      crossBeam.position.set(gantryCenterX, gantryH, 0);
      root.add(crossBeam);

      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, gantryH, 0.18),
          railMat
        );
        post.position.set(gantryCenterX + side * 1.04, gantryH / 2, 0);
        root.add(post);
      }

      const pairedPend = createPendulumRig(
        params.pendulumLength,
        params.pendulumMass,
        params.pendulumAngleDeg,
        0x38bdf8,
        0x0ea5e9
      );
      pairedPend.root.position.set(gantryCenterX, gantryH - 0.07, 0);
      root.add(pairedPend.root);
      rigHandlesRef.current.pairedPend = pairedPend;

      const pendBadge = createBadgeSprite(
        `PENDULUM: T_p = ${metrics.pendulumSmallAnglePeriod.toFixed(2)}s`,
        '#38bdf8',
        310,
        54
      );
      pendBadge.position.set(gantryCenterX, gantryH + 0.4, 0);
      root.add(pendBadge);

      // Visual gravity field indicator arrow in center
      const gLen = 0.45 + Math.min(25, params.gravity) * 0.055;
      const gArrow = new THREE.ArrowHelper(
        new THREE.Vector3(0, -1, 0),
        new THREE.Vector3(0, 2.35, -0.55),
        gLen,
        gridAccent.getHex(),
        0.24,
        0.16
      );
      root.add(gArrow);

      const gBadge = createBadgeSprite(
        `g = ${params.gravity.toFixed(2)} m/s²`,
        planetInfo?.accentHex ?? '#10b981',
        235,
        50
      );
      gBadge.position.set(0, 2.75, -0.55);
      root.add(gBadge);
    }
  }, [params, sceneReady]);

  // Core Three.js renderer + animation loop lifecycle
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Detect software WebGL (SwiftShader / llvmpipe) to prevent headless stall
    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const gl =
        probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (gl) {
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        if (dbg) {
          const rName = String(
            gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || ''
          );
          isSoftwareGl =
            /SwiftShader|llvmpipe|Software|Mesa|ANGLE.*Google/i.test(rName);
        }
      }
    } catch {
      isSoftwareGl = false;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b0f0e');
    scene.fog = new THREE.Fog('#0b0f0e', 18, 34);

    const width = container.clientWidth || 1000;
    const height = container.clientHeight || 700;
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    camera.position.set(0.45, 2.5, 11.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    // Subtle metallic studio environment reflections (hardware WebGL only to keep software WebGL snappy)
    let pmrem: THREE.PMREMGenerator | null = null;
    let roomEnv: RoomEnvironment | null = null;
    let envTex: THREE.Texture | null = null;
    if (!isSoftwareGl) {
      pmrem = new THREE.PMREMGenerator(renderer);
      roomEnv = new RoomEnvironment();
      envTex = pmrem.fromScene(roomEnv, 0.04).texture;
      scene.environment = envTex;
    }

    // Studio Lighting: warm key + cool fill + soft rim
    const hemi = new THREE.HemisphereLight(
      0xbef2e6,
      0x051412,
      isSoftwareGl ? 1.25 : 0.85
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(
      0xfff4e0,
      isSoftwareGl ? 1.75 : 1.45
    );
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(0.35, 1.65, 0);
    controls.minDistance = 4.5;
    controls.maxDistance = 18;
    controls.update();
    controlsRef.current = controls;

    const sceneRoot = new THREE.Group();
    scene.add(sceneRoot);
    sceneRootRef.current = sceneRoot;
    setSceneReady(true);

    // Trigger initial rig build cleanly on mount via state sync
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 1000;
      const h = container.clientHeight || 700;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Reusable scratch vector (zero GC in animation loop)
    const scratchVec = new THREE.Vector3();
    let lastTs = performance.now();
    let lastHudEmit = 0;
    let disposed = false;
    let rafId = 0;
    let swTimerId: ReturnType<typeof setTimeout> | null = null;

    const updateFramePose = (tNow: number) => {
      const p = paramsRef.current;
      const state = evaluateShm72AtTime(p, tNow);
      const metrics = computeShm72Metrics(p);
      const handles = rigHandlesRef.current;

      if (p.mode === 'omega_period_freq') {
        const radius = 0.75 + Math.min(1.2, Math.max(0.2, p.amplitude)) * 0.72;
        const wheelCenterX = -2.15;
        const wheelCenterY = 1.55;
        // Angle measured from top (+Y = cos(theta)) so projection onto Y is R*cos(omega*t + phi)
        const angle = state.phasorAngleRad;
        if (handles.phasorArm) {
          handles.phasorArm.rotation.z = Math.PI / 2 - angle;
        }
        const tipX = wheelCenterX + Math.sin(angle) * radius;
        const tipY = wheelCenterY + Math.cos(angle) * radius;

        if (handles.projBlock) {
          handles.projBlock.position.y = tipY;
        }
        if (handles.projLine && handles.projLinePositions) {
          const arr = handles.projLinePositions;
          arr[0] = tipX;
          arr[1] = tipY;
          arr[2] = 0.05;
          arr[3] = 0.22;
          arr[4] = tipY;
          arr[5] = 0.05;
          handles.projLine.geometry.attributes.position.needsUpdate = true;
        }
        if (
          handles.waveLine &&
          handles.wavePositions &&
          handles.wavePointCount
        ) {
          const arr = handles.wavePositions;
          const n = handles.wavePointCount;
          const phiRad = (p.phaseOffsetDeg * Math.PI) / 180;
          const timeSpan = Math.max(2.5, Math.min(8, metrics.periodA * 2.2));
          for (let i = 0; i < n; i += 1) {
            const frac = i / (n - 1);
            const pastT = tNow - frac * timeSpan;
            const yVal =
              wheelCenterY +
              radius * Math.cos(metrics.omegaA * pastT + phiRad);
            arr[i * 3] = 0.36 + frac * 3.24;
            arr[i * 3 + 1] = yVal;
            arr[i * 3 + 2] = 0.03;
          }
          handles.waveLine.geometry.attributes.position.needsUpdate = true;
        }
      } else if (p.mode === 'spring_oscillator') {
        const ampScale = 1.25;
        if (handles.blockA && handles.springA && handles.anchorAX !== undefined) {
          const bx = 0.35 + state.dispA * ampScale;
          handles.blockA.position.x = bx;
          const halfW = (handles.blockA.userData.halfWidth as number) || 0.28;
          const span = Math.max(0.28, bx - halfW - 0.04 - handles.anchorAX);
          for (const sp of handles.springA) {
            sp.scale.x = span;
          }
        }
        if (handles.blockB && handles.springB && handles.anchorBX !== undefined) {
          const clampedDispB = Math.max(-1.6, Math.min(1.6, state.dispB));
          const bx = 0.35 + clampedDispB * ampScale;
          handles.blockB.position.x = bx;
          const halfW = (handles.blockB.userData.halfWidth as number) || 0.28;
          const span = Math.max(0.28, bx - halfW - 0.04 - handles.anchorBX);
          for (const sp of handles.springB) {
            sp.scale.x = span;
          }
        }
      } else if (p.mode === 'simple_pendulum') {
        if (handles.pendA) {
          handles.pendA.pivot.rotation.z = state.dispA;
        }
        if (handles.pendB) {
          handles.pendB.pivot.rotation.z = state.dispB;
        }
      } else if (p.mode === 'paired_race_lab') {
        if (
          handles.pairedBlock &&
          handles.pairedSpring &&
          handles.pairedAnchorX !== undefined
        ) {
          const bx = -1.65 + state.springX * 0.92;
          handles.pairedBlock.position.x = bx;
          const halfW =
            (handles.pairedBlock.userData.halfWidth as number) || 0.28;
          const span = Math.max(
            0.25,
            bx - halfW - 0.04 - handles.pairedAnchorX
          );
          for (const sp of handles.pairedSpring) {
            sp.scale.x = span;
          }
        }
        if (handles.pairedPend) {
          handles.pairedPend.pivot.rotation.z = state.pendulumThetaRad;
        }
        if (handles.syncHalo) {
          scratchVec.setScalar(
            metrics.isPairedSynchronized
              ? 1 + 0.012 * Math.sin(tNow * 6)
              : 1
          );
          handles.syncHalo.scale.copy(scratchVec);
        }
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;

      if (isPlayingRef.current) {
        simTimeRef.current += dt * speedRef.current;
      }

      updateFramePose(simTimeRef.current);
      controls.update();
      renderer.render(scene, camera);

      if (now - lastHudEmit > 60 && onTimeTickRef.current) {
        lastHudEmit = now;
        onTimeTickRef.current(simTimeRef.current);
      }

      if (isSoftwareGl) {
        swTimerId = setTimeout(tick, 80);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (swTimerId) clearTimeout(swTimerId);
      window.removeEventListener('resize', handleResize);
      unregisterSceneCamera();
      controls.dispose();
      disposeObject3D(sceneRoot);
      if (envTex) envTex.dispose();
      if (roomEnv) roomEnv.dispose();
      if (pmrem) pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRootRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      setSceneReady(false);
    };
    // Mount once; sceneReady triggers initial rig build
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden bg-[var(--surface-canvas)]"
      aria-label="Interactive 3D Frequency and Period of SHM Laboratory"
    />
  );
}
