'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  evaluateScaledOscBAtTime,
  evaluateShm74AtTime,
  type Shm74ComputedState,
  type Shm74Params,
} from '@/lib/physics/shm-7-4';

export interface Shm74ViewportProps {
  params: Shm74Params;
  result: Shm74ComputedState;
  viewMode: '3d' | '2d';
  resetSimNonce: number;
  simTimeRef: React.MutableRefObject<number>;
}

const VIS_X_SCALE = 2.05; // 1 m -> 2.05 world units

function createLabelSprite(
  text: string,
  accentColor = '#34d399',
  bgHex = 'rgba(4, 16, 13, 0.94)',
  scaleH = 0.27,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const fontSize = 26;
  const padX = 18;
  let width = 200;
  const height = 52;
  if (ctx) {
    ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
    width = Math.max(92, Math.ceil(ctx.measureText(text).width + padX * 2));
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

function createUnitHelixGeometry(turns = 11, radius = 0.16, segments = 176): THREE.TubeGeometry {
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
  return new THREE.TubeGeometry(curve, segments + 16, 0.027, 8, false);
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

function setArrow(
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
  const clamped = Math.min(2.4, Math.max(0.14, length));
  arrow.setLength(clamped, Math.min(0.24, clamped * 0.32), Math.min(0.14, clamped * 0.2));
}

function setBarHeight(bar: THREE.Mesh | null, baseY: number, height: number): void {
  if (!bar) return;
  const h = Math.max(0.02, Math.min(3.2, height));
  bar.scale.y = h;
  bar.position.y = baseY + h * 0.5;
}

interface EnergyRig {
  // Primary oscillator
  blockA: THREE.Group | null;
  springA: THREE.Mesh | null;
  springAAnchorX: number;
  // Secondary oscillator (Mode 2 scaling pair)
  blockB: THREE.Group | null;
  springB: THREE.Mesh | null;
  springBAnchorX: number;
  // Vertical spring rig (Mode 3 vertical_spring)
  vertBlock: THREE.Group | null;
  vertSpring: THREE.Mesh | null;
  vertAnchorY: number;
  vertEqY: number;
  // Pendulum rig (Mode 3 simple_pendulum)
  pendPivot: THREE.Group | null;
  pendLengthVis: number;
  // Live 3D Energy Well Beads (Mode 1 & Mode 4)
  beadU: THREE.Mesh | null;
  beadK: THREE.Mesh | null;
  beadLine: THREE.Line | null;
  wellBaseY: number;
  wellHeightMax: number;
  wellZ: number;
  // Live 3D Energy Pillars
  barU: THREE.Mesh | null;
  barK: THREE.Mesh | null;
  barStackU: THREE.Mesh | null;
  barStackK: THREE.Mesh | null;
  barTherm: THREE.Mesh | null;
  // Secondary Energy Pillars (Mode 2 Osc B)
  barUB: THREE.Mesh | null;
  barKB: THREE.Mesh | null;
  barBaseY: number;
  barMaxHeight: number;
  energyRefMaxJ: number;
  // Vector arrows
  vArrow: THREE.ArrowHelper | null;
  fArrow: THREE.ArrowHelper | null;
}

export function Shm74Viewport({
  params,
  result,
  viewMode,
  resetSimNonce,
  simTimeRef,
}: Shm74ViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const paramsRef = useRef<Shm74Params>(params);
  const resultRef = useRef<Shm74ComputedState>(result);
  const dynamicGroupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const rigRef = useRef<EnergyRig>({
    blockA: null,
    springA: null,
    springAAnchorX: -3.55,
    blockB: null,
    springB: null,
    springBAnchorX: -3.55,
    vertBlock: null,
    vertSpring: null,
    vertAnchorY: 3.1,
    vertEqY: 0.7,
    pendPivot: null,
    pendLengthVis: 2.35,
    beadU: null,
    beadK: null,
    beadLine: null,
    wellBaseY: 0.65,
    wellHeightMax: 2.25,
    wellZ: -1.45,
    barU: null,
    barK: null,
    barStackU: null,
    barStackK: null,
    barTherm: null,
    barUB: null,
    barKB: null,
    barBaseY: -1.0,
    barMaxHeight: 2.4,
    energyRefMaxJ: 12.8,
    vArrow: null,
    fArrow: null,
  });

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  const applyCamera = (mode: Shm74Params['mode'], vm: '3d' | '2d', sys: Shm74Params['systemKind']) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;

    if (vm === '2d') {
      if (mode === 'system_comparison' && (sys === 'vertical_spring' || sys === 'simple_pendulum')) {
        cam.position.set(0.4, 1.0, 9.8);
        ctrl.target.set(0.4, 1.0, 0);
      } else {
        cam.position.set(0.5, 1.15, 10.2);
        ctrl.target.set(0.5, 0.9, 0);
      }
    } else {
      if (mode === 'amplitude_scaling') {
        cam.position.set(2.4, 3.8, 9.0);
        ctrl.target.set(0.5, 0.65, 0);
      } else if (mode === 'system_comparison' && sys === 'vertical_spring') {
        cam.position.set(2.8, 2.0, 8.8);
        ctrl.target.set(0.6, 0.95, 0);
      } else if (mode === 'system_comparison' && sys === 'simple_pendulum') {
        cam.position.set(2.4, 2.2, 8.8);
        ctrl.target.set(0.5, 1.2, 0);
      } else {
        cam.position.set(1.9, 3.0, 8.9);
        ctrl.target.set(0.5, 0.95, 0);
      }
    }
    ctrl.update();
  };

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030a09);
    scene.fog = new THREE.FogExp2(0x030a09, 0.02);

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      120,
    );
    camera.position.set(1.9, 3.0, 8.9);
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
    controls.target.set(0.5, 0.95, 0);
    controls.maxDistance = 24;
    controls.minDistance = 3.5;
    controlsRef.current = controls;

    // Lighting
    scene.add(new THREE.AmbientLight(0xd1fae5, 0.5));
    const keyLight = new THREE.DirectionalLight(0xecfdf5, 1.35);
    keyLight.position.set(6, 10, 8);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x34d399, 0.65);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);
    const warmLight = new THREE.PointLight(0xf59e0b, 0.45, 22);
    warmLight.position.set(4, 3, 4);
    scene.add(warmLight);

    // Floor optical grid
    const grid = new THREE.GridHelper(24, 24, 0x10b981, 0x0b2921);
    grid.position.y = -1.1;
    scene.add(grid);

    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);
    dynamicGroupRef.current = dynamicGroup;

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(container.clientHeight, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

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
      } else {
        simTimeRef.current = (p.phaseDeg / 360) * res.periodSec;
      }

      const inst = evaluateShm74AtTime(p, simTimeRef.current);
      const eNormScale = rig.barMaxHeight / Math.max(0.01, rig.energyRefMaxJ);

      // Update Mode 1, Mode 3 (horizontal), & Mode 4 horizontal bench
      if (
        p.mode === 'spring_energy_well' ||
        p.mode === 'energy_perturbation' ||
        (p.mode === 'system_comparison' && p.systemKind === 'horizontal_spring')
      ) {
        const xVis = inst.x * VIS_X_SCALE;
        if (rig.blockA) {
          rig.blockA.position.set(xVis, 0.28, 0);
        }
        if (rig.springA) {
          const span = Math.max(0.24, xVis - 0.34 - rig.springAAnchorX);
          rig.springA.position.set(rig.springAAnchorX, 0.28, 0);
          rig.springA.scale.set(span, 1, 1);
        }

        // Update 3D floating energy well beads directly above xVis
        const uFrac = Math.max(0, Math.min(1.05, (inst.uJ - inst.uMinJ) / Math.max(0.01, rig.energyRefMaxJ)));
        const kFrac = Math.max(0, Math.min(1.05, inst.kJ / Math.max(0.01, rig.energyRefMaxJ)));
        const yU = rig.wellBaseY + uFrac * rig.wellHeightMax;
        const yK = rig.wellBaseY + kFrac * rig.wellHeightMax;
        if (rig.beadU) {
          rig.beadU.visible = p.showEnergyWell3D;
          rig.beadU.position.set(xVis, yU, rig.wellZ);
        }
        if (rig.beadK) {
          rig.beadK.visible = p.showEnergyWell3D;
          rig.beadK.position.set(xVis, yK, rig.wellZ);
        }
        if (rig.beadLine) {
          rig.beadLine.visible = p.showEnergyWell3D;
          const posAttr = rig.beadLine.geometry.attributes.position as THREE.BufferAttribute;
          posAttr.setXYZ(0, xVis, rig.wellBaseY, rig.wellZ);
          posAttr.setXYZ(1, xVis, rig.wellBaseY + rig.wellHeightMax, rig.wellZ);
          posAttr.needsUpdate = true;
        }

        // Update 3D Energy Pillars (U, K, Stacked U+K, Thermal)
        const hU = Math.max(0, inst.uJ - inst.uMinJ) * eNormScale;
        const hK = Math.max(0, inst.kJ) * eNormScale;
        const hTh = Math.max(0, inst.eThermalJ) * eNormScale;
        setBarHeight(rig.barU, rig.barBaseY, hU);
        setBarHeight(rig.barK, rig.barBaseY, hK);
        setBarHeight(rig.barStackU, rig.barBaseY, hU);
        if (rig.barStackK) {
          const hkSafe = Math.max(0.01, hK);
          rig.barStackK.scale.y = hkSafe;
          rig.barStackK.position.y = rig.barBaseY + hU + hkSafe * 0.5;
        }
        if (rig.barTherm) {
          rig.barTherm.visible = p.showEnergyBars3D && hTh > 0.02;
          setBarHeight(rig.barTherm, rig.barBaseY, hTh);
        }

        // Vectors
        setArrow(
          rig.vArrow,
          new THREE.Vector3(xVis, 0.88, 0),
          new THREE.Vector3(inst.v >= 0 ? 1 : -1, 0, 0),
          Math.abs(inst.v) * 0.34,
          p.showVelocityVector && Math.abs(inst.v) > 0.05,
        );
        setArrow(
          rig.fArrow,
          new THREE.Vector3(xVis, 1.18, 0),
          new THREE.Vector3(inst.fNet >= 0 ? 1 : -1, 0, 0),
          Math.abs(inst.fNet) * 0.032,
          p.showForceVector && Math.abs(inst.fNet) > 0.2,
        );
      }

      // Mode 2: Dual Parallel Oscillators (Baseline A vs Scaled B)
      if (p.mode === 'amplitude_scaling') {
        const instB = evaluateScaledOscBAtTime(p, simTimeRef.current);
        const xA = Math.max(-2.6, Math.min(2.6, inst.x * 1.45));
        const xB = Math.max(-2.6, Math.min(2.6, instB.x * 1.45));

        if (rig.blockA && rig.springA) {
          rig.blockA.position.set(xA, 0.28, 1.05);
          const spanA = Math.max(0.24, xA - 0.3 - rig.springAAnchorX);
          rig.springA.position.set(rig.springAAnchorX, 0.28, 1.05);
          rig.springA.scale.set(spanA, 1, 1);
        }
        if (rig.blockB && rig.springB) {
          rig.blockB.position.set(xB, 0.28, -1.05);
          const spanB = Math.max(0.24, xB - 0.3 - rig.springBAnchorX);
          rig.springB.position.set(rig.springBAnchorX, 0.28, -1.05);
          rig.springB.scale.set(spanB, 1, 1);
        }

        setBarHeight(rig.barU, rig.barBaseY, inst.uJ * eNormScale);
        setBarHeight(rig.barK, rig.barBaseY, inst.kJ * eNormScale);
        setBarHeight(rig.barUB, rig.barBaseY, instB.uJ * eNormScale);
        setBarHeight(rig.barKB, rig.barBaseY, instB.kJ * eNormScale);
      }

      // Mode 3: Vertical Hanging Spring
      if (p.mode === 'system_comparison' && p.systemKind === 'vertical_spring') {
        const yVis = rig.vertEqY + inst.x * 1.35; // inst.x is upward displacement Δy from y_eq
        const clampedY = Math.max(-0.5, Math.min(2.35, yVis));
        if (rig.vertBlock && rig.vertSpring) {
          rig.vertBlock.position.set(-0.9, clampedY, 0);
          const span = Math.max(0.3, rig.vertAnchorY - (clampedY + 0.32));
          rig.vertSpring.position.set(-0.9, rig.vertAnchorY, 0);
          rig.vertSpring.scale.set(span, 1, 1);
        }

        const deltaU = Math.max(0, inst.uJ - inst.uMinJ);
        setBarHeight(rig.barU, rig.barBaseY, deltaU * eNormScale);
        setBarHeight(rig.barK, rig.barBaseY, inst.kJ * eNormScale);
        setBarHeight(rig.barStackU, rig.barBaseY, deltaU * eNormScale);
        if (rig.barStackK) {
          const hk = Math.max(0.01, inst.kJ * eNormScale);
          rig.barStackK.scale.y = hk;
          rig.barStackK.position.y = rig.barBaseY + deltaU * eNormScale + hk * 0.5;
        }

        setArrow(
          rig.vArrow,
          new THREE.Vector3(-0.2, clampedY, 0),
          new THREE.Vector3(0, inst.v >= 0 ? 1 : -1, 0),
          Math.abs(inst.v) * 0.34,
          p.showVelocityVector && Math.abs(inst.v) > 0.05,
        );
        setArrow(
          rig.fArrow,
          new THREE.Vector3(-1.6, clampedY, 0),
          new THREE.Vector3(0, inst.fNet >= 0 ? 1 : -1, 0),
          Math.abs(inst.fNet) * 0.032,
          p.showForceVector && Math.abs(inst.fNet) > 0.2,
        );
      }

      // Mode 3: Simple Pendulum SHM
      if (p.mode === 'system_comparison' && p.systemKind === 'simple_pendulum' && rig.pendPivot) {
        const theta = inst.x / Math.max(0.2, p.pendulumLengthM);
        rig.pendPivot.rotation.z = theta;

        setBarHeight(rig.barU, rig.barBaseY, inst.uJ * eNormScale);
        setBarHeight(rig.barK, rig.barBaseY, inst.kJ * eNormScale);
        setBarHeight(rig.barStackU, rig.barBaseY, inst.uJ * eNormScale);
        if (rig.barStackK) {
          const hk = Math.max(0.01, inst.kJ * eNormScale);
          rig.barStackK.scale.y = hk;
          rig.barStackK.position.y = rig.barBaseY + inst.uJ * eNormScale + hk * 0.5;
        }

        const pivotX = -0.8;
        const pivotY = 2.95;
        const bobPos = new THREE.Vector3(
          pivotX + Math.sin(theta) * rig.pendLengthVis,
          pivotY - Math.cos(theta) * rig.pendLengthVis,
          0,
        );
        const tang = new THREE.Vector3(Math.cos(theta), Math.sin(theta), 0);
        setArrow(
          rig.vArrow,
          bobPos,
          tang.clone().multiplyScalar(inst.v >= 0 ? 1 : -1),
          Math.abs(inst.v) * 0.55,
          p.showVelocityVector && Math.abs(inst.v) > 0.04,
        );
        setArrow(
          rig.fArrow,
          bobPos.clone().add(new THREE.Vector3(0, 0, 0.22)),
          tang.clone().multiplyScalar(inst.fNet >= 0 ? 1 : -1),
          Math.abs(inst.fNet) * 0.16,
          p.showForceVector && Math.abs(inst.fNet) > 0.08,
        );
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

  useEffect(() => {
    applyCamera(params.mode, viewMode, params.systemKind);
  }, [viewMode, params.mode, params.systemKind, resetSimNonce]);

  // Rebuild 3D Apparatus when structural parameters change
  useEffect(() => {
    const group = dynamicGroupRef.current;
    if (!group) return;
    disposeGroup(group);

    const rig: EnergyRig = {
      blockA: null,
      springA: null,
      springAAnchorX: -3.55,
      blockB: null,
      springB: null,
      springBAnchorX: -3.55,
      vertBlock: null,
      vertSpring: null,
      vertAnchorY: 3.1,
      vertEqY: 0.7,
      pendPivot: null,
      pendLengthVis: 2.35,
      beadU: null,
      beadK: null,
      beadLine: null,
      wellBaseY: 0.65,
      wellHeightMax: 2.25,
      wellZ: -1.45,
      barU: null,
      barK: null,
      barStackU: null,
      barStackK: null,
      barTherm: null,
      barUB: null,
      barKB: null,
      barBaseY: -1.0,
      barMaxHeight: 2.45,
      energyRefMaxJ: Math.max(0.5, result.kMaxJ),
      vArrow: null,
      fArrow: null,
    };
    rigRef.current = rig;

    const benchMat = new THREE.MeshStandardMaterial({ color: 0x091c17, metalness: 0.62, roughness: 0.35 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x13382e, metalness: 0.55, roughness: 0.38 });
    const blockMatA = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.34,
      metalness: 0.35,
      roughness: 0.24,
    });
    const blockMatB = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.36,
      metalness: 0.35,
      roughness: 0.24,
    });
    const springMat = new THREE.MeshStandardMaterial({
      color: 0xd1fae5,
      emissive: 0x10b981,
      emissiveIntensity: 0.2,
      metalness: 0.82,
      roughness: 0.22,
    });
    const uBarMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    });
    const kBarMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    });
    const thermBarMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xbe123c,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    });

    const createBlock = (mat: THREE.Material, size = 0.64, withPayload = false): THREE.Group => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.78, size * 0.84), mat));
      if (withPayload) {
        const clay = new THREE.Mesh(
          new THREE.BoxGeometry(size * 0.72, size * 0.42, size * 0.68),
          new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0xb45309,
            emissiveIntensity: 0.4,
            roughness: 0.45,
          }),
        );
        clay.position.y = size * 0.6;
        g.add(clay);
      }
      return g;
    };

    const addBarStation = (
      baseX: number,
      baseZ: number,
      includeThermal: boolean,
      ceilingRatio = 1.0,
    ) => {
      if (!params.showEnergyBars3D) return;
      const baseY = rig.barBaseY;
      const maxH = rig.barMaxHeight;

      const pedestal = new THREE.Mesh(
        new THREE.BoxGeometry(includeThermal ? 2.25 : 1.75, 0.1, 0.78),
        wallMat,
      );
      pedestal.position.set(baseX + (includeThermal ? 0.82 : 0.56), baseY - 0.05, baseZ);
      group.add(pedestal);

      // Constant E_total ceiling beam across the bars
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(includeThermal ? 2.15 : 1.65, 0.04, 0.06),
        new THREE.MeshBasicMaterial({ color: 0x34d399 }),
      );
      beam.position.set(baseX + (includeThermal ? 0.82 : 0.56), baseY + maxH * ceilingRatio, baseZ);
      group.add(beam);

      const barGeo = new THREE.BoxGeometry(0.36, 1.0, 0.36);

      const barU = new THREE.Mesh(barGeo, uBarMat);
      barU.position.set(baseX, baseY + 0.5, baseZ);
      group.add(barU);
      rig.barU = barU;

      const barK = new THREE.Mesh(barGeo, kBarMat);
      barK.position.set(baseX + 0.56, baseY + 0.5, baseZ);
      group.add(barK);
      rig.barK = barK;

      // Stacked U + K column proving E_total = U + K = const
      const barStackU = new THREE.Mesh(barGeo, uBarMat);
      barStackU.position.set(baseX + 1.12, baseY + 0.5, baseZ);
      group.add(barStackU);
      rig.barStackU = barStackU;

      const barStackK = new THREE.Mesh(barGeo, kBarMat);
      barStackK.position.set(baseX + 1.12, baseY + 1.0, baseZ);
      group.add(barStackK);
      rig.barStackK = barStackK;

      const lU = createLabelSprite('U', '#fbbf24', 'rgba(4,16,13,0.95)', 0.22);
      lU.position.set(baseX, baseY - 0.34, baseZ + 0.22);
      group.add(lU);

      const lK = createLabelSprite('K', '#38bdf8', 'rgba(4,16,13,0.95)', 0.22);
      lK.position.set(baseX + 0.56, baseY - 0.34, baseZ + 0.22);
      group.add(lK);

      const lE = createLabelSprite('U+K', '#34d399', 'rgba(4,16,13,0.95)', 0.22);
      lE.position.set(baseX + 1.12, baseY - 0.34, baseZ + 0.22);
      group.add(lE);

      if (includeThermal) {
        const barTh = new THREE.Mesh(barGeo, thermBarMat);
        barTh.position.set(baseX + 1.68, baseY + 0.5, baseZ);
        group.add(barTh);
        rig.barTherm = barTh;

        const lTh = createLabelSprite('E_th', '#fb7185', 'rgba(4,16,13,0.95)', 0.22);
        lTh.position.set(baseX + 1.68, baseY - 0.34, baseZ + 0.22);
        group.add(lTh);
      }
    };

    // -----------------------------------------------------------------------
    // MODE 1 (Energy Well), MODE 3 Horizontal, MODE 4 Perturbation
    // -----------------------------------------------------------------------
    if (
      params.mode === 'spring_energy_well' ||
      params.mode === 'energy_perturbation' ||
      (params.mode === 'system_comparison' && params.systemKind === 'horizontal_spring')
    ) {
      const eRef =
        params.mode === 'energy_perturbation'
          ? Math.max(0.5, result.perturbation.eBeforeJ)
          : Math.max(0.5, result.kMaxJ);
      rig.energyRefMaxJ = eRef;

      const activeAmpVis = result.activeAmplitudeM * VIS_X_SCALE;
      const origAmpVis = params.amplitudeM * VIS_X_SCALE;

      // Optical bench track
      const track = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.16, 1.2), benchMat);
      track.position.set(-0.2, -0.08, 0);
      group.add(track);

      // Left anchor wall + dynamic spring
      rig.springAAnchorX = -3.75;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.3, 1.2), wallMat);
      wall.position.set(rig.springAAnchorX - 0.14, 0.5, 0);
      group.add(wall);

      const spring = new THREE.Mesh(createUnitHelixGeometry(11, 0.16, 176), springMat);
      spring.position.set(rig.springAAnchorX, 0.28, 0);
      group.add(spring);
      rig.springA = spring;

      // Equilibrium plane x = 0
      const eqPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.05, 1.6),
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
      );
      eqPlane.position.set(0, 0.35, 0);
      group.add(eqPlane);

      const eqLbl = createLabelSprite('x = 0 (U_min, K_max)', '#34d399', 'rgba(4,16,13,0.95)', 0.22);
      eqLbl.position.set(0, -0.68, 0.58);
      group.add(eqLbl);

      // Turning point gates ±A (and ±A/√2 equal split markers in Mode 1)
      for (const sgn of [-1, 1]) {
        const gx = sgn * activeAmpVis;
        const gate = new THREE.Mesh(
          new THREE.BoxGeometry(0.04, 0.85, 0.04),
          new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.75 }),
        );
        gate.position.set(gx, 0.4, -0.55);
        group.add(gate);

        const lbl = createLabelSprite(sgn > 0 ? '+A (K=0)' : '−A (K=0)', '#fbbf24', 'rgba(4,16,13,0.92)', 0.2);
        lbl.position.set(gx, -0.42, 0.58);
        group.add(lbl);

        if (params.mode === 'spring_energy_well') {
          const eqSplitX = sgn * (activeAmpVis / Math.SQRT2);
          const pin = new THREE.Mesh(
            new THREE.CylinderGeometry(0.025, 0.025, 0.5, 10),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 }),
          );
          pin.position.set(eqSplitX, 0.22, -0.55);
          group.add(pin);
        }

        // In Mode 4, show original amplitude reference if amplitude shrank
        if (params.mode === 'energy_perturbation' && Math.abs(origAmpVis - activeAmpVis) > 0.08) {
          const oldGate = new THREE.Mesh(
            new THREE.BoxGeometry(0.03, 0.72, 0.03),
            new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.4 }),
          );
          oldGate.position.set(sgn * origAmpVis, 0.35, -0.55);
          group.add(oldGate);
        }
      }

      // Main oscillating block (with dropped mass payload in Mode 4 when applied)
      const showPayload =
        params.mode === 'energy_perturbation' &&
        params.perturbationApplied &&
        (params.perturbationKind === 'drop_turning_point' || params.perturbationKind === 'drop_equilibrium');
      const block = createBlock(blockMatA, 0.64, showPayload);
      block.position.set(activeAmpVis, 0.28, 0);
      group.add(block);
      rig.blockA = block;

      // 3D Energy Well Backdrop (Parabolic U(x), Inverted K(x), Flat E_total ceiling)
      if (params.showEnergyWell3D) {
        const zW = rig.wellZ;
        const y0 = rig.wellBaseY;
        const hMax = rig.wellHeightMax;
        const eRatioActive = Math.min(1, result.kMaxJ / Math.max(0.01, eRef));

        const uPts: THREE.Vector3[] = [];
        const kPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 48; i++) {
          const frac = -1 + (2 * i) / 48;
          const xW = frac * activeAmpVis;
          const uFrac = frac * frac * eRatioActive;
          const kFrac = (1 - frac * frac) * eRatioActive;
          uPts.push(new THREE.Vector3(xW, y0 + uFrac * hMax, zW));
          kPts.push(new THREE.Vector3(xW, y0 + kFrac * hMax, zW));
        }

        group.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(uPts),
            new THREE.LineBasicMaterial({ color: 0xf59e0b }),
          ),
        );
        group.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(kPts),
            new THREE.LineBasicMaterial({ color: 0x38bdf8 }),
          ),
        );

        // Constant E_total horizontal ceiling line
        const eCeilingY = y0 + eRatioActive * hMax;
        group.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(-activeAmpVis, eCeilingY, zW),
              new THREE.Vector3(activeAmpVis, eCeilingY, zW),
            ]),
            new THREE.LineBasicMaterial({ color: 0x34d399 }),
          ),
        );

        // Base zero-energy axis line
        group.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(-origAmpVis - 0.3, y0, zW),
              new THREE.Vector3(origAmpVis + 0.3, y0, zW),
            ]),
            new THREE.LineBasicMaterial({ color: 0x1e3a34 }),
          ),
        );

        const wellLbl = createLabelSprite(
          `E_total = ½kA² = ${result.kMaxJ.toFixed(1)} J`,
          '#34d399',
          'rgba(4,16,13,0.92)',
          0.23,
        );
        wellLbl.position.set(0, eCeilingY + 0.34, zW);
        group.add(wellLbl);

        // Live gliding energy beads on U(x) and K(x)
        const beadU = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 20, 16),
          new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
        );
        const beadK = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 20, 16),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
        );
        group.add(beadU, beadK);
        rig.beadU = beadU;
        rig.beadK = beadK;

        const vLineGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, y0, zW),
          new THREE.Vector3(0, y0 + hMax, zW),
        ]);
        const vLine = new THREE.Line(
          vLineGeo,
          new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.45 }),
        );
        group.add(vLine);
        rig.beadLine = vLine;
      }

      // Live 3D Energy Bar Station on right side
      addBarStation(3.65, -0.2, params.mode === 'energy_perturbation', 1.0);

      // Live velocity & force arrows
      rig.vArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0x38bdf8);
      rig.fArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 1, 0xfb7185);
      group.add(rig.vArrow, rig.fArrow);
    }

    // -----------------------------------------------------------------------
    // MODE 2: Amplitude & Parameter Scaling (Dual Parallel Oscillators A & B)
    // -----------------------------------------------------------------------
    if (params.mode === 'amplitude_scaling') {
      const maxE = Math.max(result.scaling.oscA.eTotalJ, result.scaling.oscB.eTotalJ, 0.5);
      rig.energyRefMaxJ = maxE;
      rig.springAAnchorX = -3.65;
      rig.springBAnchorX = -3.65;

      // Two parallel tracks
      for (const [zPos, title, accent] of [
        [1.05, `Osc A: E₁ = ${result.scaling.oscA.eTotalJ.toFixed(1)} J`, '#34d399'] as const,
        [-1.05, `Osc B (${result.scaling.ratioE.toFixed(2)}× E₁): E₂ = ${result.scaling.oscB.eTotalJ.toFixed(1)} J`, '#38bdf8'] as const,
      ]) {
        const track = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.14, 0.92), benchMat);
        track.position.set(-0.2, -0.07, zPos);
        group.add(track);

        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.1, 0.92), wallMat);
        wall.position.set(-3.77, 0.44, zPos);
        group.add(wall);

        const lbl = createLabelSprite(title, accent, 'rgba(4,16,13,0.94)', 0.23);
        lbl.position.set(-0.6, 1.05, zPos);
        group.add(lbl);
      }

      const sA = new THREE.Mesh(createUnitHelixGeometry(10, 0.15, 150), springMat);
      sA.position.set(rig.springAAnchorX, 0.28, 1.05);
      group.add(sA);
      rig.springA = sA;

      const sBMat = new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        emissive: 0x0284c7,
        emissiveIntensity: 0.25,
        metalness: 0.8,
        roughness: 0.22,
      });
      const sB = new THREE.Mesh(createUnitHelixGeometry(10, 0.15, 150), sBMat);
      sB.position.set(rig.springBAnchorX, 0.28, -1.05);
      group.add(sB);
      rig.springB = sB;

      const bA = createBlock(blockMatA, 0.58);
      bA.position.set(0, 0.28, 1.05);
      group.add(bA);
      rig.blockA = bA;

      const bB = createBlock(blockMatB, 0.58 * Math.cbrt(params.scaleM));
      bB.position.set(0, 0.28, -1.05);
      group.add(bB);
      rig.blockB = bB;

      // Side-by-side 3D energy pillars for Osc A vs Osc B
      if (params.showEnergyBars3D) {
        const barGeo = new THREE.BoxGeometry(0.36, 1.0, 0.36);
        const baseY = rig.barBaseY;
        const maxH = rig.barMaxHeight;

        const ped = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 2.7), wallMat);
        ped.position.set(4.1, baseY - 0.05, 0);
        group.add(ped);

        // Ceiling markers for E_A and E_B
        const hEA = (result.scaling.oscA.eTotalJ / maxE) * maxH;
        const hEB = (result.scaling.oscB.eTotalJ / maxE) * maxH;
        const ceilA = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.08), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
        ceilA.position.set(4.1, baseY + hEA, 0.85);
        group.add(ceilA);

        const ceilB = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.08), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        ceilB.position.set(4.1, baseY + hEB, -0.85);
        group.add(ceilB);

        const barU = new THREE.Mesh(barGeo, uBarMat);
        barU.position.set(3.8, baseY + 0.5, 0.85);
        const barK = new THREE.Mesh(barGeo, kBarMat);
        barK.position.set(4.4, baseY + 0.5, 0.85);
        const barUB = new THREE.Mesh(barGeo, uBarMat);
        barUB.position.set(3.8, baseY + 0.5, -0.85);
        const barKB = new THREE.Mesh(barGeo, kBarMat);
        barKB.position.set(4.4, baseY + 0.5, -0.85);
        group.add(barU, barK, barUB, barKB);
        rig.barU = barU;
        rig.barK = barK;
        rig.barUB = barUB;
        rig.barKB = barKB;

        const lblA = createLabelSprite('A: U | K', '#34d399', 'rgba(4,16,13,0.94)', 0.21);
        lblA.position.set(4.1, baseY - 0.34, 1.05);
        group.add(lblA);
        const lblB = createLabelSprite('B: U | K', '#38bdf8', 'rgba(4,16,13,0.94)', 0.21);
        lblB.position.set(4.1, baseY - 0.34, -1.05);
        group.add(lblB);
      }
    }

    // -----------------------------------------------------------------------
    // MODE 3: Vertical Hanging Spring & Simple Pendulum
    // -----------------------------------------------------------------------
    if (params.mode === 'system_comparison' && params.systemKind === 'vertical_spring') {
      rig.energyRefMaxJ = Math.max(0.5, result.kMaxJ);
      rig.vertAnchorY = 3.1;
      rig.vertEqY = 0.85;

      // Overhead gantry
      const beam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.8), wallMat);
      beam.position.set(-0.9, rig.vertAnchorY + 0.08, 0);
      group.add(beam);

      // Vertical spring (rotate unit +X helix by -PI/2 around Z so it hangs downward along -Y)
      const vSpring = new THREE.Mesh(createUnitHelixGeometry(12, 0.16, 176), springMat);
      vSpring.rotation.z = -Math.PI / 2;
      vSpring.position.set(-0.9, rig.vertAnchorY, 0);
      group.add(vSpring);
      rig.vertSpring = vSpring;

      // Equilibrium plane y_eq
      const eqRing = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.03, 0.03),
        new THREE.MeshBasicMaterial({ color: 0x34d399 }),
      );
      eqRing.position.set(-0.9, rig.vertEqY, -0.4);
      group.add(eqRing);

      const eqLbl = createLabelSprite(
        `y_eq (U_min = ${result.uMinJ.toFixed(1)} J, K_max)`,
        '#34d399',
        'rgba(4,16,13,0.95)',
        0.22,
      );
      eqLbl.position.set(-2.65, rig.vertEqY, 0.2);
      group.add(eqLbl);

      // Reference zero height plane y_ref
      const refYVis = Math.max(-0.85, Math.min(2.6, rig.vertEqY + params.verticalRefOffsetM * 1.35));
      const refPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(2.0, 0.04),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.7, side: THREE.DoubleSide }),
      );
      refPlane.position.set(-0.9, refYVis, -0.45);
      group.add(refPlane);

      const refLbl = createLabelSprite('U_g = 0 Ref', '#fbbf24', 'rgba(4,16,13,0.92)', 0.19);
      refLbl.position.set(-2.45, refYVis - 0.34, 0.2);
      group.add(refLbl);

      const block = createBlock(blockMatA, 0.62);
      block.position.set(-0.9, rig.vertEqY, 0);
      group.add(block);
      rig.vertBlock = block;

      addBarStation(1.85, 0, false, 1.0);

      rig.vArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, 0x38bdf8);
      rig.fArrow = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), 1, 0xfb7185);
      group.add(rig.vArrow, rig.fArrow);
    }

    if (params.mode === 'system_comparison' && params.systemKind === 'simple_pendulum') {
      rig.energyRefMaxJ = Math.max(0.05, result.kMaxJ);
      const pivotX = -0.8;
      const pivotY = 2.95;
      const Lvis = 1.65 + (params.pendulumLengthM / 2.8) * 1.15;
      rig.pendLengthVis = Lvis;

      const beam = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.5), wallMat);
      beam.position.set(pivotX, pivotY + 0.08, 0);
      group.add(beam);

      const pivot = new THREE.Group();
      pivot.position.set(pivotX, pivotY, 0);
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, Lvis, 12),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }),
      );
      rod.position.set(0, -Lvis * 0.5, 0);
      pivot.add(rod);

      const bob = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 28, 24),
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xb45309,
          emissiveIntensity: 0.42,
          metalness: 0.72,
          roughness: 0.2,
        }),
      );
      bob.position.set(0, -Lvis, 0);
      pivot.add(bob);
      group.add(pivot);
      rig.pendPivot = pivot;

      // Swept arc & equilibrium plumb line
      const theta0 = (params.pendulumAngleDeg * Math.PI) / 180;
      const arcPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 32; i++) {
        const a = -theta0 + (2 * theta0 * i) / 32;
        arcPts.push(new THREE.Vector3(pivotX + Math.sin(a) * Lvis, pivotY - Math.cos(a) * Lvis, -0.06));
      }
      group.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(arcPts),
          new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 }),
        ),
      );

      const plumb = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(pivotX, pivotY, -0.08),
          new THREE.Vector3(pivotX, pivotY - Lvis - 0.35, -0.08),
        ]),
        new THREE.LineDashedMaterial({ color: 0x34d399, dashSize: 0.12, gapSize: 0.1 }),
      );
      plumb.computeLineDistances();
      group.add(plumb);

      const eqLbl = createLabelSprite('θ = 0° (U_min = 0, K_max)', '#34d399', 'rgba(4,16,13,0.95)', 0.22);
      eqLbl.position.set(pivotX, pivotY - Lvis - 0.65, 0);
      group.add(eqLbl);

      addBarStation(2.0, 0, false, 1.0);

      rig.vArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0x38bdf8);
      rig.fArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 1, 0xfb7185);
      group.add(rig.vArrow, rig.fArrow);
    }
  }, [
    params.mode,
    params.amplitudeM,
    params.stiffnessK,
    params.massKg,
    params.scaleA,
    params.scaleK,
    params.scaleM,
    params.systemKind,
    params.verticalRefOffsetM,
    params.pendulumLengthM,
    params.pendulumAngleDeg,
    params.perturbationKind,
    params.addedMassKg,
    params.perturbationApplied,
    params.showEnergyWell3D,
    params.showEnergyBars3D,
    result.activeAmplitudeM,
    result.kMaxJ,
    result.uMinJ,
    result.scaling.oscA.eTotalJ,
    result.scaling.oscB.eTotalJ,
    result.scaling.ratioE,
    result.perturbation.eBeforeJ,
    resetSimNonce,
  ]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      aria-label="Topic 7.4 Energy of Simple Harmonic Oscillators 3D Viewport"
    />
  );
}
