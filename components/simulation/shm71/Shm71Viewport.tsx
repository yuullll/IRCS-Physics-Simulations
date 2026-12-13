'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  evaluateShm71AtTime,
  type Shm71ComputedState,
  type Shm71Params,
} from '@/lib/physics/shm-7-1';

export interface Shm71ViewportProps {
  params: Shm71Params;
  result: Shm71ComputedState;
  viewMode: '3d' | '2d';
  resetSimNonce: number;
  simTimeRef: React.MutableRefObject<number>;
}

const VISUAL_X_SCALE = 2.0; // 1 meter -> 2.0 world units

function createLabelSprite(
  text: string,
  accentColor = '#34d399',
  bgHex = 'rgba(4, 16, 13, 0.94)',
  scaleH = 0.28,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const fontSize = 26;
  const padX = 18;
  let width = 200;
  const height = 52;
  if (ctx) {
    ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
    width = Math.max(96, Math.ceil(ctx.measureText(text).width + padX * 2));
  }
  canvas.width = width;
  canvas.height = height;
  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    const r = 11;
    ctx.beginPath();
    ctx.moveTo(r, 2);
    ctx.lineTo(width - r, 2);
    ctx.quadraticCurveTo(width - 2, 2, width - 2, r);
    ctx.lineTo(width - 2, height - r);
    ctx.quadraticCurveTo(width - 2, height - 2, width - r, height - 2);
    ctx.lineTo(r, height - 2);
    ctx.quadraticCurveTo(2, height - 2, 2, height - r);
    ctx.lineTo(2, r);
    ctx.quadraticCurveTo(2, 2, r, 2);
    ctx.closePath();
    ctx.fillStyle = bgHex;
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = '#ecfdf5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, width / 2, height / 2 + 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set((width / height) * scaleH, scaleH, 1);
  sprite.renderOrder = 25;
  return sprite;
}

/**
 * Builds a unit-length helical spring along the +X axis from x = 0 to x = 1,
 * so scaling .scale.x dynamically stretches/compresses the spring cleanly every frame.
 */
function createUnitHelixGeometry(turns = 11, radius = 0.16, segments = 180): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const lead = 0.06;
  pts.push(new THREE.Vector3(0, 0, 0));
  pts.push(new THREE.Vector3(lead, 0, 0));
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const x = lead + u * (1 - 2 * lead);
    const angle = u * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(x, Math.cos(angle) * radius, Math.sin(angle) * radius));
  }
  pts.push(new THREE.Vector3(1 - lead, 0, 0));
  pts.push(new THREE.Vector3(1, 0, 0));
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, segments + 16, 0.028, 8, false);
}

function disposeGroup(group: THREE.Group): void {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      obj.geometry.dispose();
      const mat = obj.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => m.dispose());
      } else if (mat) {
        mat.dispose();
      }
    } else if (obj instanceof THREE.Sprite) {
      if (obj.material.map) obj.material.map.dispose();
      obj.material.dispose();
    }
  });
  group.clear();
}

function setArrowHelper(
  arrow: THREE.ArrowHelper | null,
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  visible: boolean,
): void {
  if (!arrow) return;
  if (!visible || length < 0.04 || dir.lengthSq() < 1e-8) {
    arrow.visible = false;
    return;
  }
  arrow.visible = true;
  arrow.position.copy(origin);
  arrow.setDirection(dir.clone().normalize());
  const clamped = Math.min(2.6, Math.max(0.14, length));
  arrow.setLength(clamped, Math.min(0.26, clamped * 0.32), Math.min(0.15, clamped * 0.2));
}

interface DynamicRig {
  // Primary oscillating mass group
  blockGroup: THREE.Group | null;
  // Optional SHM ghost reference mass
  ghostGroup: THREE.Group | null;
  // Springs (left/primary and optional right/secondary)
  springLeft: THREE.Mesh | null;
  springRight: THREE.Mesh | null;
  springLeftAnchorX: number;
  springRightAnchorX: number;
  // Inclined frame root for Mode 2
  inclineRoot: THREE.Group | null;
  inclineEqVisX: number;
  // Pendulum pivots for Mode 4
  pendulumPivot: THREE.Group | null;
  pendulumGhostPivot: THREE.Group | null;
  pendulumLengthVis: number;
  // Buoyant cylinder for Mode 4
  buoyMesh: THREE.Group | null;
  buoyBaseY: number;
  // Hilltop / Valley marble for Mode 4
  hillMarble: THREE.Mesh | null;
  hillCurvature: number;
  // Live 3D arrows
  dxArrow: THREE.ArrowHelper | null;
  fNetArrow: THREE.ArrowHelper | null;
  vArrow: THREE.ArrowHelper | null;
  aArrow: THREE.ArrowHelper | null;
  fSpringArrow: THREE.ArrowHelper | null;
  fConstArrow: THREE.ArrowHelper | null;
  // Live 3D waveform ribbon (Mode 1 & Mode 3)
  traceLine: THREE.Line | null;
  tracePositions: Float32Array | null;
  traceHistory: number[];
}

export function Shm71Viewport({
  params,
  result,
  viewMode,
  resetSimNonce,
  simTimeRef,
}: Shm71ViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const paramsRef = useRef<Shm71Params>(params);
  const resultRef = useRef<Shm71ComputedState>(result);
  const viewModeRef = useRef<'3d' | '2d'>(viewMode);
  const dynamicGroupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const rigRef = useRef<DynamicRig>({
    blockGroup: null,
    ghostGroup: null,
    springLeft: null,
    springRight: null,
    springLeftAnchorX: -3.6,
    springRightAnchorX: 3.6,
    inclineRoot: null,
    inclineEqVisX: 0,
    pendulumPivot: null,
    pendulumGhostPivot: null,
    pendulumLengthVis: 2.5,
    buoyMesh: null,
    buoyBaseY: 0,
    hillMarble: null,
    hillCurvature: 0.26,
    dxArrow: null,
    fNetArrow: null,
    vArrow: null,
    aArrow: null,
    fSpringArrow: null,
    fConstArrow: null,
    traceLine: null,
    tracePositions: null,
    traceHistory: [],
  });

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  // Camera framing helper
  const applyCameraForMode = (mode: Shm71Params['mode'], vm: '3d' | '2d', physSys: Shm71Params['physicalSystem']) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;

    const isVerticalLike =
      mode === 'equilibrium_shift' ||
      (mode === 'physical_systems_test' &&
        (physSys === 'pendulum_angle' || physSys === 'buoyant_cylinder'));

    if (vm === '2d') {
      if (isVerticalLike) {
        cam.position.set(0, 1.3, 9.6);
        ctrl.target.set(0, 1.0, 0);
      } else {
        cam.position.set(0, 1.4, 9.4);
        ctrl.target.set(0, 0.85, 0);
      }
    } else {
      if (mode === 'equilibrium_shift') {
        cam.position.set(3.2, 2.8, 8.6);
        ctrl.target.set(0, 1.15, 0);
      } else if (mode === 'physical_systems_test' && physSys === 'pendulum_angle') {
        cam.position.set(2.4, 2.4, 8.4);
        ctrl.target.set(0, 1.45, 0);
      } else if (mode === 'physical_systems_test' && physSys === 'buoyant_cylinder') {
        cam.position.set(3.4, 2.5, 7.6);
        ctrl.target.set(0, 0.75, 0);
      } else {
        cam.position.set(2.1, 3.1, 8.2);
        ctrl.target.set(0, 0.75, 0);
      }
    }
    ctrl.update();
  };

  // Initialize Three.js Scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030a09);
    scene.fog = new THREE.FogExp2(0x030a09, 0.022);

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      120,
    );
    camera.position.set(2.1, 3.1, 8.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.45;

    const controls = new OrbitControls(camera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 0.75, 0);
    controls.maxDistance = 24;
    controls.minDistance = 3.2;
    controlsRef.current = controls;

    // Lighting
    const ambient = new THREE.AmbientLight(0xd1fae5, 0.48);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xecfdf5, 1.35);
    keyLight.position.set(6, 10, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x34d399, 0.65);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);

    const warmFill = new THREE.PointLight(0xf59e0b, 0.4, 24);
    warmFill.position.set(4, 3, 5);
    scene.add(warmFill);

    // Optical bench grid floor
    const grid = new THREE.GridHelper(24, 24, 0x10b981, 0x0b2921);
    grid.position.y = -1.25;
    scene.add(grid);

    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);
    dynamicGroupRef.current = dynamicGroup;

    // Resize listener
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // 60 FPS Animation Loop
    let rafId = 0;
    let lastTs = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      const p = paramsRef.current;
      const res = resultRef.current;
      const rig = rigRef.current;

      if (p.isPlaying) {
        simTimeRef.current += dt * p.simSpeed;
      } else if (p.mode === 'restoring_anatomy') {
        const T = res.criteria.periodSec ?? 1.5;
        simTimeRef.current = (p.phaseDeg / 360) * T;
      }

      const inst = evaluateShm71AtTime(p, simTimeRef.current, res.waveform);
      const xVis = inst.dx * VISUAL_X_SCALE;
      const ghostVis = inst.dxShmGhost * VISUAL_X_SCALE;

      const fScale = 0.036; // world units per Newton
      const vScale = 0.36;  // world units per m/s
      const aScale = 0.085; // world units per m/s^2

      // Mode 1: Periodic vs SHM & Mode 3: Restoring Anatomy
      if (p.mode === 'periodic_vs_shm' || p.mode === 'restoring_anatomy') {
        if (rig.blockGroup) {
          if (p.mode === 'periodic_vs_shm' && p.forceLaw === 'constant_v') {
            // Slide along symmetric V-ramp y = 0.34 * |xVis|
            const rampSlope = 0.34;
            const yRamp = Math.abs(xVis) * rampSlope;
            rig.blockGroup.position.set(xVis, 0.24 + yRamp, 0);
            const tilt = Math.abs(xVis) < 0.05 ? 0 : xVis > 0 ? Math.atan(rampSlope) : -Math.atan(rampSlope);
            rig.blockGroup.rotation.z = tilt;
          } else {
            rig.blockGroup.position.set(xVis, 0.28, 0);
            rig.blockGroup.rotation.z = 0;
          }
        }

        if (rig.ghostGroup) {
          rig.ghostGroup.visible = p.mode === 'periodic_vs_shm' && p.showGhostShm;
          rig.ghostGroup.position.set(ghostVis, 0.28, -1.35);
        }

        if (rig.springLeft && rig.blockGroup) {
          const leftEnd = rig.blockGroup.position.x - 0.34;
          const span = Math.max(0.25, leftEnd - rig.springLeftAnchorX);
          rig.springLeft.position.set(rig.springLeftAnchorX, 0.28, 0);
          rig.springLeft.scale.set(span, 1, 1);
          // Dynamic subtle color shift on cubic hardening spring
          if (p.mode === 'periodic_vs_shm' && p.forceLaw === 'cubic_hardening') {
            const stress = Math.min(1, Math.abs(inst.dx) / Math.max(0.2, p.amplitudeM));
            const mat = rig.springLeft.material as THREE.MeshStandardMaterial;
            mat.emissive.setRGB(0.65 * stress * stress, 0.28 * (1 - stress * 0.5), 0.05);
          }
        }

        // Update 3D Vector Arrows cleanly above block
        const bx = rig.blockGroup ? rig.blockGroup.position.x : xVis;
        const by = rig.blockGroup ? rig.blockGroup.position.y : 0.28;

        // Displacement Δx arrow from equilibrium (x=0) to block
        setArrowHelper(
          rig.dxArrow,
          new THREE.Vector3(0, by + 0.58, 0),
          new THREE.Vector3(xVis >= 0 ? 1 : -1, 0, 0),
          Math.abs(xVis),
          p.showDisplacementVector && Math.abs(xVis) > 0.04,
        );

        // Net Restoring Force F_x arrow (rose)
        setArrowHelper(
          rig.fNetArrow,
          new THREE.Vector3(bx, by + 0.92, 0),
          new THREE.Vector3(inst.fNet >= 0 ? 1 : -1, 0, 0),
          Math.abs(inst.fNet) * fScale,
          p.showForceVector && Math.abs(inst.fNet) > 0.2,
        );

        // Velocity v_x arrow (sky)
        setArrowHelper(
          rig.vArrow,
          new THREE.Vector3(bx, by + 1.24, 0),
          new THREE.Vector3(inst.v >= 0 ? 1 : -1, 0, 0),
          Math.abs(inst.v) * vScale,
          p.showVelocityVector && Math.abs(inst.v) > 0.05,
        );

        // Acceleration a_x arrow (amber)
        setArrowHelper(
          rig.aArrow,
          new THREE.Vector3(bx, by + 1.54, 0),
          new THREE.Vector3(inst.a >= 0 ? 1 : -1, 0, 0),
          Math.abs(inst.a) * aScale,
          p.showAccelVector && Math.abs(inst.a) > 0.1,
        );

        // Scrolling 3D waveform trace behind track
        if (rig.traceLine && rig.tracePositions && p.isPlaying) {
          rig.traceHistory.unshift(xVis);
          const maxPts = 120;
          if (rig.traceHistory.length > maxPts) rig.traceHistory.pop();
          const pos = rig.tracePositions;
          for (let i = 0; i < maxPts; i++) {
            const val = rig.traceHistory[Math.min(i, rig.traceHistory.length - 1)] ?? xVis;
            const tFrac = i / (maxPts - 1);
            pos[i * 3] = val;
            pos[i * 3 + 1] = 0.28 + tFrac * 2.55;
            pos[i * 3 + 2] = -2.15;
          }
          rig.traceLine.geometry.attributes.position.needsUpdate = true;
        }
      }

      // Mode 2: Equilibrium Shift (Tilted / Vertical Spring-Mass)
      if (p.mode === 'equilibrium_shift' && rig.inclineRoot && rig.blockGroup && rig.springLeft) {
        const sVis = rig.inclineEqVisX + inst.dx * 1.45;
        const clampedS = Math.max(-2.1, Math.min(2.6, sVis));
        rig.blockGroup.position.set(clampedS, 0.28, 0);

        const span = Math.max(0.28, clampedS - 0.32 - rig.springLeftAnchorX);
        rig.springLeft.position.set(rig.springLeftAnchorX, 0.28, 0);
        rig.springLeft.scale.set(span, 1, 1);

        // Local arrows inside tilted frame (along +X = down-ramp/downward)
        setArrowHelper(
          rig.dxArrow,
          new THREE.Vector3(rig.inclineEqVisX, 0.62, 0),
          new THREE.Vector3(inst.dx >= 0 ? 1 : -1, 0, 0),
          Math.abs(inst.dx * 1.45),
          p.showDisplacementVector && Math.abs(inst.dx) > 0.03,
        );
        setArrowHelper(
          rig.fSpringArrow,
          new THREE.Vector3(clampedS, 0.92, 0.14),
          new THREE.Vector3(inst.fSpring >= 0 ? 1 : -1, 0, 0),
          Math.abs(inst.fSpring) * 0.03,
          p.showForceVector && Math.abs(inst.fSpring) > 0.2,
        );
        setArrowHelper(
          rig.fConstArrow,
          new THREE.Vector3(clampedS, 0.92, -0.14),
          new THREE.Vector3(inst.fConst >= 0 ? 1 : -1, 0, 0),
          Math.abs(inst.fConst) * 0.03,
          p.showForceVector && Math.abs(inst.fConst) > 0.2,
        );
        setArrowHelper(
          rig.fNetArrow,
          new THREE.Vector3(clampedS, 1.24, 0),
          new THREE.Vector3(inst.fNet >= 0 ? 1 : -1, 0, 0),
          Math.abs(inst.fNet) * 0.034,
          p.showForceVector && Math.abs(inst.fNet) > 0.2,
        );
        setArrowHelper(
          rig.vArrow,
          new THREE.Vector3(clampedS, 1.54, 0),
          new THREE.Vector3(inst.v >= 0 ? 1 : -1, 0, 0),
          Math.abs(inst.v) * 0.32,
          p.showVelocityVector && Math.abs(inst.v) > 0.05,
        );
      }

      // Mode 4: Physical Systems SHM Diagnostic
      if (p.mode === 'physical_systems_test') {
        if (p.physicalSystem === 'dual_spring' && rig.blockGroup && rig.springLeft && rig.springRight) {
          const clampedX = Math.max(-2.4, Math.min(2.4, xVis));
          rig.blockGroup.position.set(clampedX, 0.28, 0);

          const spanL = Math.max(0.25, clampedX - 0.34 - rig.springLeftAnchorX);
          rig.springLeft.position.set(rig.springLeftAnchorX, 0.28, 0);
          rig.springLeft.scale.set(spanL, 1, 1);

          const spanR = Math.max(0.25, rig.springRightAnchorX - (clampedX + 0.34));
          rig.springRight.position.set(clampedX + 0.34, 0.28, 0);
          rig.springRight.scale.set(spanR, 1, 1);

          setArrowHelper(
            rig.dxArrow,
            new THREE.Vector3(0, 0.88, 0),
            new THREE.Vector3(clampedX >= 0 ? 1 : -1, 0, 0),
            Math.abs(clampedX),
            p.showDisplacementVector && Math.abs(clampedX) > 0.04,
          );
          setArrowHelper(
            rig.fNetArrow,
            new THREE.Vector3(clampedX, 1.22, 0),
            new THREE.Vector3(inst.fNet >= 0 ? 1 : -1, 0, 0),
            Math.abs(inst.fNet) * 0.026,
            p.showForceVector && Math.abs(inst.fNet) > 0.2,
          );
          setArrowHelper(
            rig.vArrow,
            new THREE.Vector3(clampedX, 1.54, 0),
            new THREE.Vector3(inst.v >= 0 ? 1 : -1, 0, 0),
            Math.abs(inst.v) * 0.3,
            p.showVelocityVector && Math.abs(inst.v) > 0.05,
          );
        }

        if (p.physicalSystem === 'pendulum_angle' && rig.pendulumPivot) {
          const theta = inst.dx / Math.max(0.2, p.pendulumLengthM);
          const thetaGhost = inst.dxShmGhost / Math.max(0.2, p.pendulumLengthM);
          rig.pendulumPivot.rotation.z = theta;
          if (rig.pendulumGhostPivot) {
            rig.pendulumGhostPivot.visible = p.showGhostShm;
            rig.pendulumGhostPivot.rotation.z = thetaGhost;
          }

          // Compute world bob position for tangential restoring force arrow F_t = -mg sin(theta)
          const pivotY = 3.2;
          const Lvis = rig.pendulumLengthVis;
          const bobPos = new THREE.Vector3(Math.sin(theta) * Lvis, pivotY - Math.cos(theta) * Lvis, 0);
          const tangDir = new THREE.Vector3(Math.cos(theta), Math.sin(theta), 0);
          const fTangSign = inst.fNet >= 0 ? 1 : -1;
          setArrowHelper(
            rig.fNetArrow,
            bobPos,
            tangDir.clone().multiplyScalar(fTangSign),
            Math.abs(inst.fNet) * 0.055,
            p.showForceVector && Math.abs(inst.fNet) > 0.15,
          );
          const vSign = inst.v >= 0 ? 1 : -1;
          setArrowHelper(
            rig.vArrow,
            bobPos.clone().add(new THREE.Vector3(0, 0, 0.25)),
            tangDir.clone().multiplyScalar(vSign),
            Math.abs(inst.v) * 0.36,
            p.showVelocityVector && Math.abs(inst.v) > 0.06,
          );
        }

        if (p.physicalSystem === 'buoyant_cylinder' && rig.buoyMesh) {
          const yOffset = inst.dx * 2.7;
          rig.buoyMesh.position.y = rig.buoyBaseY + yOffset;
          const cy = rig.buoyMesh.position.y;

          setArrowHelper(
            rig.dxArrow,
            new THREE.Vector3(1.1, rig.buoyBaseY, 0),
            new THREE.Vector3(0, yOffset >= 0 ? 1 : -1, 0),
            Math.abs(yOffset),
            p.showDisplacementVector && Math.abs(yOffset) > 0.04,
          );
          setArrowHelper(
            rig.fNetArrow,
            new THREE.Vector3(0, cy + 0.95, 0),
            new THREE.Vector3(0, inst.fNet >= 0 ? 1 : -1, 0),
            Math.abs(inst.fNet) * 0.036,
            p.showForceVector && Math.abs(inst.fNet) > 0.2,
          );
          setArrowHelper(
            rig.vArrow,
            new THREE.Vector3(-1.1, cy, 0),
            new THREE.Vector3(0, inst.v >= 0 ? 1 : -1, 0),
            Math.abs(inst.v) * 0.45,
            p.showVelocityVector && Math.abs(inst.v) > 0.05,
          );
        }

        if (p.physicalSystem === 'unstable_hill' && rig.hillMarble) {
          const mx = Math.max(-2.9, Math.min(2.9, xVis));
          const curv = rig.hillCurvature;
          const my = p.hillIsStable
            ? -0.25 + curv * mx * mx + 0.24
            : 2.15 - curv * mx * mx + 0.24;
          rig.hillMarble.position.set(mx, my, 0);

          setArrowHelper(
            rig.dxArrow,
            new THREE.Vector3(0, my + 0.52, 0),
            new THREE.Vector3(mx >= 0 ? 1 : -1, 0, 0),
            Math.abs(mx),
            p.showDisplacementVector && Math.abs(mx) > 0.05,
          );
          setArrowHelper(
            rig.fNetArrow,
            new THREE.Vector3(mx, my + 0.88, 0),
            new THREE.Vector3(inst.fNet >= 0 ? 1 : -1, 0, 0),
            Math.abs(inst.fNet) * 0.038,
            p.showForceVector && Math.abs(inst.fNet) > 0.2,
          );
          setArrowHelper(
            rig.vArrow,
            new THREE.Vector3(mx, my + 1.22, 0),
            new THREE.Vector3(inst.v >= 0 ? 1 : -1, 0, 0),
            Math.abs(inst.v) * 0.34,
            p.showVelocityVector && Math.abs(inst.v) > 0.05,
          );
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      disposeGroup(dynamicGroup);
      unregisterSceneCamera();
      controls.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [simTimeRef]);

  // Update camera whenever viewMode, mode, physicalSystem, or resetSimNonce changes
  useEffect(() => {
    applyCameraForMode(params.mode, viewMode, params.physicalSystem);
  }, [viewMode, params.mode, params.physicalSystem, resetSimNonce]);

  // Rebuild 3D Apparatus whenever structural mode / physical system / geometry changes
  useEffect(() => {
    const group = dynamicGroupRef.current;
    if (!group) return;
    disposeGroup(group);

    // Reset rig handles
    const rig: DynamicRig = {
      blockGroup: null,
      ghostGroup: null,
      springLeft: null,
      springRight: null,
      springLeftAnchorX: -3.6,
      springRightAnchorX: 3.6,
      inclineRoot: null,
      inclineEqVisX: 0,
      pendulumPivot: null,
      pendulumGhostPivot: null,
      pendulumLengthVis: 2.5,
      buoyMesh: null,
      buoyBaseY: 0,
      hillMarble: null,
      hillCurvature: 0.22,
      dxArrow: null,
      fNetArrow: null,
      vArrow: null,
      aArrow: null,
      fSpringArrow: null,
      fConstArrow: null,
      traceLine: null,
      tracePositions: null,
      traceHistory: [],
    };
    rigRef.current = rig;

    const ampVis = params.amplitudeM * VISUAL_X_SCALE;

    // Shared materials
    const benchMat = new THREE.MeshStandardMaterial({
      color: 0x091c17,
      metalness: 0.65,
      roughness: 0.35,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x13382e,
      metalness: 0.55,
      roughness: 0.4,
    });
    const blockMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.32,
      metalness: 0.35,
      roughness: 0.25,
    });
    const ghostMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.34,
      roughness: 0.2,
    });
    const springMat = new THREE.MeshStandardMaterial({
      color: 0xd1fae5,
      emissive: 0x10b981,
      emissiveIntensity: 0.2,
      metalness: 0.82,
      roughness: 0.22,
    });

    // Helper: create standard labeled oscillator block
    const createMassBlock = (mat: THREE.Material, size = 0.68): THREE.Group => {
      const g = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.78, size * 0.85), mat);
      g.add(box);
      const collar = new THREE.Mesh(
        new THREE.BoxGeometry(size * 1.03, size * 0.14, size * 0.88),
        new THREE.MeshStandardMaterial({ color: 0xecfdf5, metalness: 0.8, roughness: 0.2 }),
      );
      collar.position.y = size * 0.34;
      g.add(collar);
      return g;
    };

    // Helper: add vertical glowing equilibrium marker plane
    const addEquilibriumPlane = (
      parent: THREE.Group,
      xPos: number,
      labelText: string,
      colorHex: number,
      accentStr: string,
      labelY = -0.78,
    ) => {
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.05, 2.2),
        new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
        }),
      );
      plane.position.set(xPos, 0.5, 0);
      parent.add(plane);

      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.04, 1.5),
        new THREE.MeshBasicMaterial({ color: colorHex }),
      );
      post.position.set(xPos, -0.02, 0);
      parent.add(post);

      const lbl = createLabelSprite(labelText, accentStr, 'rgba(4, 16, 13, 0.94)', 0.26);
      lbl.position.set(xPos, labelY, 0.65);
      parent.add(lbl);
    };

    // -----------------------------------------------------------------------
    // MODE 1 (Periodic vs. SHM) & MODE 3 (Restoring Force Anatomy)
    // -----------------------------------------------------------------------
    if (params.mode === 'periodic_vs_shm' || params.mode === 'restoring_anatomy') {
      // Main optical bench track
      if (params.mode === 'periodic_vs_shm' && params.forceLaw === 'constant_v') {
        // Symmetric V-shaped twin ramp meeting at x = 0!
        const rampSlope = 0.34;
        const rampLen = 3.8;
        const rampAngle = Math.atan(rampSlope);
        for (const side of [-1, 1]) {
          const ramp = new THREE.Mesh(new THREE.BoxGeometry(rampLen, 0.14, 1.15), benchMat);
          ramp.position.set(side * (rampLen / 2) * Math.cos(rampAngle), (rampLen / 2) * Math.sin(rampAngle) - 0.09, 0);
          ramp.rotation.z = side * rampAngle;
          group.add(ramp);
        }
        const apexBadge = createLabelSprite('Symmetric V-Ramp (|F| = F₀ const)', '#fbbf24', 'rgba(4,16,13,0.94)', 0.25);
        apexBadge.position.set(0, -0.62, 0.72);
        group.add(apexBadge);
      } else {
        const track = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.16, 1.25), benchMat);
        track.position.set(0, -0.08, 0);
        group.add(track);

        // Calibrated rail guides
        for (const zRail of [-0.46, 0.46]) {
          const rail = new THREE.Mesh(
            new THREE.CylinderGeometry(0.032, 0.032, 8.0, 12),
            new THREE.MeshStandardMaterial({ color: 0x34d399, metalness: 0.7, roughness: 0.25 }),
          );
          rail.rotation.z = Math.PI / 2;
          rail.position.set(0, 0.02, zRail);
          group.add(rail);
        }
      }

      // Equilibrium plane at x = 0
      addEquilibriumPlane(group, 0, 'x_eq = 0 (ΣF = 0)', 0x34d399, '#34d399', -0.92);

      // Turning point markers at -A and +A
      for (const sgn of [-1, 1]) {
        const markerX = sgn * ampVis;
        const gate = new THREE.Mesh(
          new THREE.BoxGeometry(0.035, 0.9, 0.035),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 }),
        );
        gate.position.set(markerX, 0.45, -0.58);
        group.add(gate);

        const lbl = createLabelSprite(sgn > 0 ? '+A' : '−A', '#38bdf8', 'rgba(4,16,13,0.92)', 0.23);
        lbl.position.set(markerX, -0.56, 0.58);
        group.add(lbl);
      }

      // Left anchor wall & helical spring (unless wall_bounce or constant_v)
      if (
        params.mode === 'restoring_anatomy' ||
        params.forceLaw === 'linear_shm' ||
        params.forceLaw === 'cubic_hardening'
      ) {
        const anchorX = -3.85;
        rig.springLeftAnchorX = anchorX;
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.35, 1.25), wallMat);
        wall.position.set(anchorX - 0.14, 0.52, 0);
        group.add(wall);

        const isCubic = params.mode === 'periodic_vs_shm' && params.forceLaw === 'cubic_hardening';
        const helixGeo = createUnitHelixGeometry(isCubic ? 14 : 11, isCubic ? 0.2 : 0.16, 180);
        const sMat = isCubic
          ? new THREE.MeshStandardMaterial({
              color: 0xfde68a,
              emissive: 0xd97706,
              emissiveIntensity: 0.3,
              metalness: 0.78,
              roughness: 0.22,
            })
          : springMat;
        const springMesh = new THREE.Mesh(helixGeo, sMat);
        springMesh.position.set(anchorX, 0.28, 0);
        group.add(springMesh);
        rig.springLeft = springMesh;
      }

      // Elastic bumper walls for wall_bounce mode
      if (params.mode === 'periodic_vs_shm' && params.forceLaw === 'wall_bounce') {
        const bumperMat = new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0xe11d48,
          emissiveIntensity: 0.45,
          metalness: 0.5,
          roughness: 0.25,
        });
        for (const sgn of [-1, 1]) {
          const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 1.1), bumperMat);
          bumper.position.set(sgn * (ampVis + 0.43), 0.44, 0);
          group.add(bumper);
        }
      }

      // Main oscillating mass block
      const block = createMassBlock(blockMat, 0.68);
      block.position.set(ampVis, 0.28, 0);
      group.add(block);
      rig.blockGroup = block;

      // Parallel Ghost SHM rail & translucent reference block (Mode 1)
      if (params.mode === 'periodic_vs_shm') {
        const ghostRail = new THREE.Mesh(
          new THREE.BoxGeometry(7.2, 0.06, 0.48),
          new THREE.MeshBasicMaterial({ color: 0x0c4a6e, transparent: true, opacity: 0.45 }),
        );
        ghostRail.position.set(0, -0.02, -1.35);
        group.add(ghostRail);

        const ghost = createMassBlock(ghostMat, 0.56);
        ghost.position.set(ampVis, 0.28, -1.35);
        group.add(ghost);
        rig.ghostGroup = ghost;

        const gLbl = createLabelSprite('SHM Reference Ghost', '#38bdf8', 'rgba(4,16,13,0.88)', 0.22);
        gLbl.position.set(0, 0.88, -1.35);
        group.add(gLbl);
      }

      // 3D Live Scrolling Waveform Ribbon behind the bench
      const maxPts = 120;
      const positions = new Float32Array(maxPts * 3);
      for (let i = 0; i < maxPts; i++) {
        positions[i * 3] = ampVis;
        positions[i * 3 + 1] = 0.28 + (i / (maxPts - 1)) * 2.55;
        positions[i * 3 + 2] = -2.15;
      }
      const traceGeo = new THREE.BufferGeometry();
      traceGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const traceMat = new THREE.LineBasicMaterial({
        color: result.criteria.isExactShm ? 0x34d399 : 0xfbbf24,
      });
      const traceLine = new THREE.Line(traceGeo, traceMat);
      group.add(traceLine);
      rig.traceLine = traceLine;
      rig.tracePositions = positions;

      // Mode 3: Highlight compared landmarks A & B with pedestals
      if (params.mode === 'restoring_anatomy') {
        const locA = result.landmarks[params.compareLocA];
        const locB = result.landmarks[params.compareLocB];
        const badgeA = createLabelSprite(`Pt A: ${locA.shortLabel}`, '#fbbf24', 'rgba(4,16,13,0.95)', 0.22);
        badgeA.position.set(locA.dx * VISUAL_X_SCALE, -0.18, 0.85);
        group.add(badgeA);

        if (params.compareLocB !== params.compareLocA) {
          const badgeB = createLabelSprite(`Pt B: ${locB.shortLabel}`, '#38bdf8', 'rgba(4,16,13,0.95)', 0.22);
          badgeB.position.set(locB.dx * VISUAL_X_SCALE, -0.5, 0.85);
          group.add(badgeB);
        }
      }

      // Live vector arrows
      rig.dxArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0x34d399);
      rig.fNetArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 1, 0xfb7185);
      rig.vArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0x38bdf8);
      rig.aArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 1, 0xfbbf24);
      group.add(rig.dxArrow, rig.fNetArrow, rig.vArrow, rig.aArrow);
    }

    // -----------------------------------------------------------------------
    // MODE 2: Equilibrium Shift Lab (Horizontal -> Inclined -> Vertical)
    // -----------------------------------------------------------------------
    if (params.mode === 'equilibrium_shift') {
      const inclineRoot = new THREE.Group();
      inclineRoot.position.set(0, 1.35, 0);
      // Rotate negative Z so +X points down-ramp (theta=0 horizontal right, theta=90 vertical down!)
      inclineRoot.rotation.z = -(params.inclineDeg * Math.PI) / 180;
      group.add(inclineRoot);
      rig.inclineRoot = inclineRoot;

      const eqShiftVis = Math.max(-1.4, Math.min(1.65, result.equilibrium.xEquilibriumM * 1.45));
      rig.inclineEqVisX = eqShiftVis;

      // Tilted optical track
      const track = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.16, 1.15), benchMat);
      track.position.set(0.25, -0.08, 0);
      inclineRoot.add(track);

      // Anchor mount at top/left of tilted frame
      const anchorX = -3.1;
      rig.springLeftAnchorX = anchorX;
      const anchor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.3, 1.2), wallMat);
      anchor.position.set(anchorX - 0.14, 0.5, 0);
      inclineRoot.add(anchor);

      // Natural unstretched position marker s_0 = 0
      const natPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.05, 1.85),
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.6,
          side: THREE.DoubleSide,
        }),
      );
      natPlane.position.set(0, 0.42, 0);
      inclineRoot.add(natPlane);

      const natLbl = createLabelSprite('Unstretched s₀ (F_s = 0)', '#fbbf24', 'rgba(4,16,13,0.95)', 0.24);
      natLbl.position.set(0, -0.68, 0.72);
      inclineRoot.add(natLbl);

      // Shifted true equilibrium marker s_eq where ΣF = 0
      const eqPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.06, 2.05),
        new THREE.MeshBasicMaterial({
          color: 0x34d399,
          transparent: true,
          opacity: 0.8,
          side: THREE.DoubleSide,
        }),
      );
      eqPlane.position.set(eqShiftVis, 0.5, 0);
      inclineRoot.add(eqPlane);

      const eqLbl = createLabelSprite(
        `Equilibrium s_eq = ${result.equilibrium.xEquilibriumM.toFixed(2)} m (ΣF = 0)`,
        '#34d399',
        'rgba(4,16,13,0.95)',
        0.25,
      );
      eqLbl.position.set(eqShiftVis, -1.05, 0.72);
      inclineRoot.add(eqLbl);

      // Helical spring
      const springMesh = new THREE.Mesh(createUnitHelixGeometry(12, 0.16, 180), springMat);
      springMesh.position.set(anchorX, 0.28, 0);
      inclineRoot.add(springMesh);
      rig.springLeft = springMesh;

      // Oscillating block
      const block = createMassBlock(blockMat, 0.64);
      block.position.set(eqShiftVis, 0.28, 0);
      inclineRoot.add(block);
      rig.blockGroup = block;

      // Local vector arrows in tilted coordinate frame
      rig.dxArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0x34d399);
      rig.fSpringArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 1, 0x22d3ee);
      rig.fConstArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0xfbbf24);
      rig.fNetArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 1, 0xfb7185);
      rig.vArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0x38bdf8);
      inclineRoot.add(rig.dxArrow, rig.fSpringArrow, rig.fConstArrow, rig.fNetArrow, rig.vArrow);

      // Support tripod stand on floor so tilted/vertical rig looks physically grounded
      const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.0, 0.14, 24), wallMat);
      standBase.position.set(0, -1.18, -1.15);
      group.add(standBase);
      const standPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.9, 16), wallMat);
      standPost.position.set(0, 1.25, -1.15);
      group.add(standPost);
    }

    // -----------------------------------------------------------------------
    // MODE 4: Physical Systems SHM Diagnostic
    // -----------------------------------------------------------------------
    if (params.mode === 'physical_systems_test') {
      if (params.physicalSystem === 'dual_spring') {
        const track = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.16, 1.25), benchMat);
        track.position.set(0, -0.08, 0);
        group.add(track);

        rig.springLeftAnchorX = -3.75;
        rig.springRightAnchorX = 3.75;

        for (const xWall of [-3.9, 3.9]) {
          const wall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.35, 1.25), wallMat);
          wall.position.set(xWall, 0.52, 0);
          group.add(wall);
        }

        addEquilibriumPlane(group, 0, 'x_eq = 0 (F₁ + F₂ = 0)', 0x34d399, '#34d399', -0.82);

        const sLeft = new THREE.Mesh(createUnitHelixGeometry(10, 0.16, 150), springMat);
        sLeft.position.set(rig.springLeftAnchorX, 0.28, 0);
        group.add(sLeft);
        rig.springLeft = sLeft;

        const sRightMat = new THREE.MeshStandardMaterial({
          color: 0xbae6fd,
          emissive: 0x0284c7,
          emissiveIntensity: 0.28,
          metalness: 0.8,
          roughness: 0.22,
        });
        const sRight = new THREE.Mesh(createUnitHelixGeometry(10, 0.16, 150), sRightMat);
        sRight.position.set(0.34, 0.28, 0);
        group.add(sRight);
        rig.springRight = sRight;

        const k1Lbl = createLabelSprite(`k₁ = ${params.stiffnessK} N/m`, '#34d399', 'rgba(4,16,13,0.92)', 0.22);
        k1Lbl.position.set(-2.35, 1.05, 0);
        group.add(k1Lbl);
        const k2Lbl = createLabelSprite(`k₂ = ${params.secondStiffnessK2} N/m`, '#38bdf8', 'rgba(4,16,13,0.92)', 0.22);
        k2Lbl.position.set(2.35, 1.05, 0);
        group.add(k2Lbl);

        const block = createMassBlock(blockMat, 0.68);
        block.position.set(0, 0.28, 0);
        group.add(block);
        rig.blockGroup = block;

        rig.dxArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0x34d399);
        rig.fNetArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 1, 0xfb7185);
        rig.vArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0x38bdf8);
        group.add(rig.dxArrow, rig.fNetArrow, rig.vArrow);
      }

      if (params.physicalSystem === 'pendulum_angle') {
        const pivotY = 3.2;
        const Lvis = 1.65 + (params.pendulumLengthM / 2.8) * 1.45;
        rig.pendulumLengthVis = Lvis;

        // Overhead crossbar gantry
        const bar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 0.4), wallMat);
        bar.position.set(0, pivotY + 0.1, 0);
        group.add(bar);

        const pivotPin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.1, 0.65, 18),
          new THREE.MeshStandardMaterial({ color: 0xecfdf5, metalness: 0.85, roughness: 0.2 }),
        );
        pivotPin.rotation.x = Math.PI / 2;
        pivotPin.position.set(0, pivotY, 0);
        group.add(pivotPin);

        // Equilibrium vertical dashed plumb line θ = 0°
        const plumbGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, pivotY, -0.08),
          new THREE.Vector3(0, pivotY - Lvis - 0.45, -0.08),
        ]);
        const plumb = new THREE.Line(
          plumbGeo,
          new THREE.LineDashedMaterial({ color: 0x34d399, dashSize: 0.14, gapSize: 0.1 }),
        );
        plumb.computeLineDistances();
        group.add(plumb);

        const eqLbl = createLabelSprite('θ = 0° (F_t = 0)', '#34d399', 'rgba(4,16,13,0.92)', 0.23);
        eqLbl.position.set(0, pivotY - Lvis - 0.72, 0);
        group.add(eqLbl);

        // Swept arc guide
        const theta0 = (params.pendulumAngleDeg * Math.PI) / 180;
        const arcPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 40; i++) {
          const a = -theta0 + (2 * theta0 * i) / 40;
          arcPts.push(new THREE.Vector3(Math.sin(a) * Lvis, pivotY - Math.cos(a) * Lvis, -0.05));
        }
        const arcLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(arcPts),
          new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5 }),
        );
        group.add(arcLine);

        // Exact nonlinear pendulum pivot
        const pendPivot = new THREE.Group();
        pendPivot.position.set(0, pivotY, 0);
        const rod = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.032, Lvis, 12),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }),
        );
        rod.position.set(0, -Lvis / 2, 0);
        pendPivot.add(rod);

        const bob = new THREE.Mesh(
          new THREE.SphereGeometry(0.28, 28, 24),
          new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0xb45309,
            emissiveIntensity: 0.4,
            metalness: 0.72,
            roughness: 0.2,
          }),
        );
        bob.position.set(0, -Lvis, 0);
        pendPivot.add(bob);
        group.add(pendPivot);
        rig.pendulumPivot = pendPivot;

        // Translucent SHM Ghost Pendulum right behind (-0.35 Z)
        const ghostPivot = new THREE.Group();
        ghostPivot.position.set(0, pivotY, -0.35);
        const gRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, Lvis, 10), ghostMat);
        gRod.position.set(0, -Lvis / 2, 0);
        ghostPivot.add(gRod);
        const gBob = new THREE.Mesh(new THREE.SphereGeometry(0.25, 22, 18), ghostMat);
        gBob.position.set(0, -Lvis, 0);
        ghostPivot.add(gBob);
        group.add(ghostPivot);
        rig.pendulumGhostPivot = ghostPivot;

        const ghostLbl = createLabelSprite('Blue Ghost = Small-Angle SHM', '#38bdf8', 'rgba(4,16,13,0.9)', 0.22);
        ghostLbl.position.set(0, pivotY + 0.52, 0);
        group.add(ghostLbl);

        rig.fNetArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 1, 0xfb7185);
        rig.vArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0x38bdf8);
        group.add(rig.fNetArrow, rig.vArrow);
      }

      if (params.physicalSystem === 'buoyant_cylinder') {
        // Glass water tank
        const tankWall = new THREE.Mesh(
          new THREE.BoxGeometry(3.4, 2.7, 2.4),
          new THREE.MeshPhysicalMaterial({
            color: 0x0ea5e9,
            transparent: true,
            opacity: 0.18,
            roughness: 0.1,
            metalness: 0.05,
            side: THREE.DoubleSide,
          }),
        );
        tankWall.position.set(0, 0.15, 0);
        group.add(tankWall);

        // Glowing water volume
        const waterBody = new THREE.Mesh(
          new THREE.BoxGeometry(3.32, 1.9, 2.32),
          new THREE.MeshStandardMaterial({
            color: 0x0284c7,
            emissive: 0x0369a1,
            emissiveIntensity: 0.35,
            transparent: true,
            opacity: 0.35,
            roughness: 0.15,
          }),
        );
        waterBody.position.set(0, -0.22, 0);
        group.add(waterBody);

        // Waterline equilibrium ring
        const waterSurfaceY = 0.72;
        const waterline = new THREE.Mesh(
          new THREE.RingGeometry(0.46, 0.56, 32),
          new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide }),
        );
        waterline.rotation.x = Math.PI / 2;
        waterline.position.set(0, waterSurfaceY, 0);
        group.add(waterline);

        const eqLbl = createLabelSprite('Waterline Eq (F_B = mg)', '#34d399', 'rgba(4,16,13,0.95)', 0.24);
        eqLbl.position.set(2.35, waterSurfaceY, 0);
        group.add(eqLbl);

        // Floating buoy cylinder
        const buoyGroup = new THREE.Group();
        const cylRadius = 0.26 + (params.buoyAreaM2 / 0.03) * 0.22;
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(cylRadius, cylRadius, 1.6, 28),
          new THREE.MeshStandardMaterial({
            color: 0x10b981,
            emissive: 0x047857,
            emissiveIntensity: 0.3,
            roughness: 0.3,
            metalness: 0.25,
          }),
        );
        buoyGroup.add(cyl);
        // Equilibrium waterline band painted on cylinder
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(cylRadius * 1.02, cylRadius * 1.02, 0.06, 28),
          new THREE.MeshBasicMaterial({ color: 0xfef08a }),
        );
        buoyGroup.add(band);

        rig.buoyBaseY = waterSurfaceY;
        buoyGroup.position.set(0, waterSurfaceY, 0);
        group.add(buoyGroup);
        rig.buoyMesh = buoyGroup;

        rig.dxArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, 0x34d399);
        rig.fNetArrow = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), 1, 0xfb7185);
        rig.vArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, 0x38bdf8);
        group.add(rig.dxArrow, rig.fNetArrow, rig.vArrow);
      }

      if (params.physicalSystem === 'unstable_hill') {
        const curv = 0.22;
        rig.hillCurvature = curv;
        const isStable = params.hillIsStable;

        // Build sculpted parabolic surface rail (valley vs inverted hilltop)
        const trackPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 60; i++) {
          const x = -3.1 + (6.2 * i) / 60;
          const y = isStable ? -0.25 + curv * x * x : 2.15 - curv * x * x;
          trackPts.push(new THREE.Vector3(x, y, 0));
        }
        const trackCurve = new THREE.CatmullRomCurve3(trackPts);
        const railGeo = new THREE.TubeGeometry(trackCurve, 72, 0.085, 12, false);
        const railMat = new THREE.MeshStandardMaterial({
          color: isStable ? 0x10b981 : 0xf43f5e,
          emissive: isStable ? 0x059669 : 0xbe123c,
          emissiveIntensity: 0.4,
          metalness: 0.45,
          roughness: 0.25,
        });
        group.add(new THREE.Mesh(railGeo, railMat));

        // Equilibrium x = 0 pillar
        const eqY = isStable ? -0.25 : 2.15;
        addEquilibriumPlane(
          group,
          0,
          isStable ? 'Stable Eq (ΣF=0, F=−kΔx)' : 'Unstable Eq (ΣF=0, F=+kΔx!)',
          isStable ? 0x34d399 : 0xfb7185,
          isStable ? '#34d399' : '#fb7185',
          isStable ? -0.9 : 2.95,
        );

        const marble = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 28, 24),
          new THREE.MeshStandardMaterial({
            color: isStable ? 0xfbbf24 : 0xfb7185,
            emissive: isStable ? 0xd97706 : 0xe11d48,
            emissiveIntensity: 0.45,
            metalness: 0.65,
            roughness: 0.2,
          }),
        );
        marble.position.set(0, eqY + 0.24, 0);
        group.add(marble);
        rig.hillMarble = marble;

        rig.dxArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0x34d399);
        rig.fNetArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0xfb7185);
        rig.vArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0x38bdf8);
        group.add(rig.dxArrow, rig.fNetArrow, rig.vArrow);
      }
    }
  }, [
    params.mode,
    params.forceLaw,
    params.amplitudeM,
    params.inclineDeg,
    params.externalBiasN,
    params.massKg,
    params.stiffnessK,
    params.compareLocA,
    params.compareLocB,
    params.physicalSystem,
    params.secondStiffnessK2,
    params.pendulumAngleDeg,
    params.pendulumLengthM,
    params.buoyAreaM2,
    params.hillIsStable,
    result.criteria.isExactShm,
    result.equilibrium.xEquilibriumM,
    result.landmarks,
    resetSimNonce,
  ]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      aria-label="Topic 7.1 Simple Harmonic Motion 3D Viewport"
    />
  );
}
