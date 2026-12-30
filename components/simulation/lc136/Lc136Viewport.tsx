'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import {
  Lc136Params,
  MYSTERY_COILS_136,
  evaluateComboCaps,
  evaluateDualLcCompare,
  evaluateLcState,
} from '@/lib/physics/lc-13-6';
import { MathText } from '@/components/simulation/unit13/MathText';
import { createOrbit2DSync, type Orbit2DSyncController } from '@/components/simulation/unit13/useOrbit2DSync';

interface Lc136ViewportProps {
  params: Lc136Params;
  viewMode: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
  resetSimNonce?: number;
  revealMystery: boolean;
}

interface FieldArrowPair {
  shaft: THREE.Mesh;
  head: THREE.Mesh;
  basePos: THREE.Vector3;
}

interface LoopBead {
  mesh: THREE.Mesh;
  baseFrac: number;
}

function pointOnRectLoop(
  frac: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  y: number
): THREE.Vector3 {
  const f = ((frac % 1) + 1) % 1;
  const w = maxX - minX;
  const h = maxZ - minZ;
  const perim = 2 * (w + h);
  let d = f * perim;
  if (d <= w) {
    // Top rail: left -> right (minX -> maxX at z = minZ)
    return new THREE.Vector3(minX + d, y, minZ);
  }
  d -= w;
  if (d <= h) {
    // Right rail: top -> bottom (minZ -> maxZ at x = maxX)
    return new THREE.Vector3(maxX, y, minZ + d);
  }
  d -= h;
  if (d <= w) {
    // Bottom rail: right -> left (maxX -> minX at z = maxZ)
    return new THREE.Vector3(maxX - d, y, maxZ);
  }
  d -= w;
  // Left rail: bottom -> top (maxZ -> minZ at x = minX)
  return new THREE.Vector3(minX, y, maxZ - d);
}

function createCopperSolenoid(
  turns: number,
  length: number,
  radius: number,
  color = 0xf59e0b
): THREE.Group {
  const g = new THREE.Group();
  // Translucent insulating bobbin core
  const bobbinGeo = new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, length * 1.05, 24);
  const bobbinMat = new THREE.MeshStandardMaterial({
    color: 0x0f2544,
    transparent: true,
    opacity: 0.42,
    roughness: 0.35,
    metalness: 0.1,
  });
  const bobbin = new THREE.Mesh(bobbinGeo, bobbinMat);
  g.add(bobbin);

  // Helical copper turns along Y axis (we rotate solenoid to lie along Z or X as needed)
  const torusGeo = new THREE.TorusGeometry(radius, 0.068, 12, 28);
  const copperMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.25,
    metalness: 0.85,
    emissive: 0x78350f,
    emissiveIntensity: 0.22,
  });
  for (let i = 0; i < turns; i++) {
    const t = turns > 1 ? i / (turns - 1) - 0.5 : 0;
    const ring = new THREE.Mesh(torusGeo, copperMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = t * length;
    g.add(ring);
  }
  return g;
}

function createCapacitorPlates(
  plateRadius: number,
  gap: number
): {
  group: THREE.Group;
  topPlate: THREE.Mesh;
  botPlate: THREE.Mesh;
  topMat: THREE.MeshStandardMaterial;
  botMat: THREE.MeshStandardMaterial;
  eArrows: FieldArrowPair[];
} {
  const group = new THREE.Group();
  const plateGeo = new THREE.BoxGeometry(plateRadius * 2, 0.14, plateRadius * 1.5);
  const topMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.4,
    metalness: 0.6,
    roughness: 0.25,
  });
  const botMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.3,
    metalness: 0.6,
    roughness: 0.25,
  });
  const topPlate = new THREE.Mesh(plateGeo, topMat);
  topPlate.position.y = gap / 2;
  const botPlate = new THREE.Mesh(plateGeo, botMat);
  botPlate.position.y = -gap / 2;
  group.add(topPlate, botPlate);

  // Dynamic E-field arrows between plates
  const eArrows: FieldArrowPair[] = [];
  const shaftGeo = new THREE.CylinderGeometry(0.032, 0.032, 1, 10);
  const headGeo = new THREE.ConeGeometry(0.085, 0.22, 12);
  const offsets: [number, number][] = [
    [0, 0],
    [-plateRadius * 0.55, 0],
    [plateRadius * 0.55, 0],
    [0, -plateRadius * 0.4],
    [0, plateRadius * 0.4],
  ];
  for (const [ox, oz] of offsets) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.9,
    });
    const shaft = new THREE.Mesh(shaftGeo, mat);
    const head = new THREE.Mesh(headGeo, mat);
    const basePos = new THREE.Vector3(ox, 0, oz);
    shaft.position.copy(basePos);
    head.position.copy(basePos);
    group.add(shaft, head);
    eArrows.push({ shaft, head, basePos });
  }

  return { group, topPlate, botPlate, topMat, botMat, eArrows };
}

function createWireRect(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  y: number,
  color = 0x64748b
): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color,
    metalness: 0.72,
    roughness: 0.28,
  });
  const w = maxX - minX;
  const h = maxZ - minZ;
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;

  const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, w, 12), mat);
  topRail.rotation.z = Math.PI / 2;
  topRail.position.set(cx, y, minZ);

  const botRail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, w, 12), mat);
  botRail.rotation.z = Math.PI / 2;
  botRail.position.set(cx, y, maxZ);

  const leftRail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, h, 12), mat);
  leftRail.rotation.x = Math.PI / 2;
  leftRail.position.set(minX, y, cz);

  const rightRail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, h, 12), mat);
  rightRail.rotation.x = Math.PI / 2;
  rightRail.position.set(maxX, y, cz);

  // Corner spheres
  const cornerGeo = new THREE.SphereGeometry(0.08, 12, 12);
  for (const [x, z] of [
    [minX, minZ],
    [maxX, minZ],
    [maxX, maxZ],
    [minX, maxZ],
  ]) {
    const sp = new THREE.Mesh(cornerGeo, mat);
    sp.position.set(x, y, z);
    g.add(sp);
  }

  g.add(topRail, botRail, leftRail, rightRail);
  return g;
}

function updateEArrows(
  eArrows: FieldArrowPair[],
  normQ: number,
  gap: number,
  topMat: THREE.MeshStandardMaterial,
  botMat: THREE.MeshStandardMaterial
) {
  const mag = Math.min(1, Math.abs(normQ));
  const dir = normQ >= 0 ? -1 : 1; // + top plate -> E points downward (-Y)
  const visible = mag > 0.03;

  // Color plates according to polarity
  if (normQ >= 0) {
    topMat.color.setHex(0x34d399);
    topMat.emissive.setHex(0x10b981);
    topMat.emissiveIntensity = 0.12 + 0.65 * mag;
    botMat.color.setHex(0x38bdf8);
    botMat.emissive.setHex(0x0284c7);
    botMat.emissiveIntensity = 0.12 + 0.45 * mag;
  } else {
    topMat.color.setHex(0x38bdf8);
    topMat.emissive.setHex(0x0284c7);
    topMat.emissiveIntensity = 0.12 + 0.45 * mag;
    botMat.color.setHex(0x34d399);
    botMat.emissive.setHex(0x10b981);
    botMat.emissiveIntensity = 0.12 + 0.65 * mag;
  }

  const maxLen = Math.max(0.2, gap - 0.34);
  const len = maxLen * (0.25 + 0.75 * mag);
  for (const pair of eArrows) {
    pair.shaft.visible = visible;
    pair.head.visible = visible;
    if (!visible) continue;
    pair.shaft.scale.set(1, len, 1);
    pair.shaft.position.set(pair.basePos.x, -dir * 0.08, pair.basePos.z);
    pair.head.position.set(pair.basePos.x, dir * (len * 0.5 + 0.02), pair.basePos.z);
    pair.head.rotation.z = dir < 0 ? Math.PI : 0;
    const mat = pair.shaft.material as THREE.MeshStandardMaterial;
    mat.opacity = 0.25 + 0.75 * mag;
    mat.color.setHex(normQ >= 0 ? 0x34d399 : 0xfbbf24);
    mat.emissive.setHex(normQ >= 0 ? 0x10b981 : 0xd97706);
  }
}

function updateBArrows(bArrows: FieldArrowPair[], normI: number, maxLen: number) {
  const mag = Math.min(1, Math.abs(normI));
  const dir = normI >= 0 ? 1 : -1;
  const visible = mag > 0.03;
  const len = maxLen * (0.25 + 0.75 * mag);

  for (const pair of bArrows) {
    pair.shaft.visible = visible;
    pair.head.visible = visible;
    if (!visible) continue;
    pair.shaft.scale.set(1, len, 1);
    pair.shaft.rotation.x = Math.PI / 2;
    pair.shaft.position.set(pair.basePos.x, pair.basePos.y, 0);
    pair.head.rotation.x = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    pair.head.position.set(pair.basePos.x, pair.basePos.y, dir * (len * 0.5 + 0.12));
    const mat = pair.shaft.material as THREE.MeshStandardMaterial;
    mat.opacity = 0.28 + 0.72 * mag;
    mat.color.setHex(normI >= 0 ? 0x38bdf8 : 0xf472b6);
    mat.emissive.setHex(normI >= 0 ? 0x0284c7 : 0xdb2777);
  }
}

export const Lc136Viewport: React.FC<Lc136ViewportProps> = ({
  params,
  viewMode,
  onViewModeChange,
  resetSimNonce = 0,
  revealMystery,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const orbitSyncRef = useRef<Orbit2DSyncController | null>(null);
  const paramsRef = useRef(params);
  const viewModeRef = useRef(viewMode);
  const onViewModeChangeRef = useRef(onViewModeChange);
  const revealRef = useRef(revealMystery);

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  useEffect(() => {
    onViewModeChangeRef.current = onViewModeChange;
  }, [onViewModeChange]);

  useEffect(() => {
    revealRef.current = revealMystery;
  }, [revealMystery]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0d14);

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 520;
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.set(0.3, 7.6, 11.4);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.2, 0.3);
    controls.maxDistance = 28;
    controls.minDistance = 4;
    controlsRef.current = controls;
    orbitSyncRef.current = createOrbit2DSync(
      camera,
      controls,
      () => viewModeRef.current,
      () => onViewModeChangeRef.current?.('3d')
    );

    // Lighting
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.72);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(6, 12, 8);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    rimLight.position.set(-8, 6, -6);
    scene.add(rimLight);

    // Subtle navy bench grid
    const grid = new THREE.GridHelper(22, 22, 0x1e3a5f, 0x0f203b);
    grid.position.y = -1.15;
    scene.add(grid);

    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(15.5, 0.18, 9.6),
      new THREE.MeshStandardMaterial({
        color: 0x0a162c,
        roughness: 0.72,
        metalness: 0.18,
      })
    );
    bench.position.set(0, -1.06, 0.2);
    scene.add(bench);

    // =========================================================================
    // GROUP 1: IDEAL LC + MECHANICAL SHM TWIN
    // =========================================================================
    const idealGroup = new THREE.Group();
    scene.add(idealGroup);

    const idealLoop = createWireRect(-3.2, 2.2, -1.8, 1.6, 0.15, 0x64748b);
    idealGroup.add(idealLoop);

    const idealCap = createCapacitorPlates(0.88, 1.05);
    idealCap.group.position.set(-3.2, 0.15, -0.1);
    idealGroup.add(idealCap.group);

    const idealSolenoid = createCopperSolenoid(12, 2.4, 0.62, 0xf59e0b);
    idealSolenoid.rotation.x = Math.PI / 2;
    idealSolenoid.position.set(2.2, 0.15, -0.1);
    idealGroup.add(idealSolenoid);

    // B-field arrows through ideal solenoid (along Z)
    const idealBArrows: FieldArrowPair[] = [];
    const bShaftGeo = new THREE.CylinderGeometry(0.036, 0.036, 1, 10);
    const bHeadGeo = new THREE.ConeGeometry(0.1, 0.25, 12);
    for (const [ox, oy] of [
      [0, 0],
      [-0.24, 0.18],
      [0.24, 0.18],
      [-0.24, -0.18],
      [0.24, -0.18],
    ]) {
      const bMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.72,
        transparent: true,
        opacity: 0.9,
      });
      const shaft = new THREE.Mesh(bShaftGeo, bMat);
      const head = new THREE.Mesh(bHeadGeo, bMat);
      const basePos = new THREE.Vector3(2.2 + ox, 0.15 + oy, -0.1);
      idealGroup.add(shaft, head);
      idealBArrows.push({ shaft, head, basePos });
    }

    // Sloshing charge beads on ideal LC loop
    const idealBeads: LoopBead[] = [];
    const beadGeo = new THREE.SphereGeometry(0.11, 14, 14);
    const beadMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.8,
    });
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(beadGeo, beadMat);
      idealGroup.add(m);
      idealBeads.push({ mesh: m, baseFrac: i / 18 });
    }

    // Current direction chevron on top rail
    const idealCurrArrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.5, 14),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.85,
      })
    );
    idealCurrArrow.position.set(-0.5, 0.45, -1.8);
    idealGroup.add(idealCurrArrow);

    // 3D Energy Pillars on right (U_C emerald, U_L sky, Total ceiling amber)
    const energyTowerBase = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.1, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
    );
    energyTowerBase.position.set(4.85, -0.92, -0.1);
    idealGroup.add(energyTowerBase);

    const ucPillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 1, 0.62),
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x059669,
        emissiveIntensity: 0.42,
        transparent: true,
        opacity: 0.9,
      })
    );
    ucPillar.position.set(4.42, -0.87, -0.1);
    idealGroup.add(ucPillar);

    const ulPillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 1, 0.62),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.48,
        transparent: true,
        opacity: 0.9,
      })
    );
    ulPillar.position.set(5.28, -0.87, -0.1);
    idealGroup.add(ulPillar);

    const uCeilingBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.06, 0.72),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.65,
      })
    );
    uCeilingBar.position.set(4.85, 1.93, -0.1);
    idealGroup.add(uCeilingBar);

    // Mechanical SHM Twin (front track z = 3.25)
    const shmGroup = new THREE.Group();
    shmGroup.position.set(-0.5, -0.55, 3.25);
    idealGroup.add(shmGroup);

    const shmTrack = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 0.1, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x11223d, roughness: 0.6 })
    );
    shmTrack.position.set(0, -0.35, 0);
    shmGroup.add(shmTrack);

    const shmWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 1.1, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 })
    );
    shmWall.position.set(-3.1, 0.15, 0);
    shmGroup.add(shmWall);

    // Equilibrium tick
    const eqTick = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.14, 0.95),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.5 })
    );
    eqTick.position.set(0, -0.28, 0);
    shmGroup.add(eqTick);

    // Dynamic coiled spring (zigzag cylinder segments or scaling tube)
    const springPoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48;
      const angle = t * Math.PI * 14;
      const rad = i === 0 || i === 48 ? 0 : 0.19;
      springPoints.push(new THREE.Vector3(t, Math.cos(angle) * rad, Math.sin(angle) * rad));
    }
    const springCurve = new THREE.CatmullRomCurve3(springPoints);
    const shmSpring = new THREE.Mesh(
      new THREE.TubeGeometry(springCurve, 84, 0.036, 8, false),
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        metalness: 0.7,
        roughness: 0.25,
        emissive: 0x059669,
        emissiveIntensity: 0.22,
      })
    );
    shmSpring.position.set(-2.98, 0.12, 0);
    shmGroup.add(shmSpring);

    const shmBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.68, 0.68),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xb45309,
        emissiveIntensity: 0.35,
        metalness: 0.45,
        roughness: 0.3,
      })
    );
    shmBlock.position.set(0, 0.12, 0);
    shmGroup.add(shmBlock);

    const shmVelCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.35, 12),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.85 })
    );
    shmVelCone.position.set(0, 0.68, 0);
    shmGroup.add(shmVelCone);

    // =========================================================================
    // GROUP 2: CAPACITOR COMBINATIONS + SINGLE INDUCTOR (LO 13.6.A)
    // =========================================================================
    const comboGroup = new THREE.Group();
    scene.add(comboGroup);

    const comboLoop = createWireRect(-3.2, 2.5, -2.0, 2.0, 0.15, 0x64748b);
    comboGroup.add(comboLoop);

    const comboSolenoid = createCopperSolenoid(12, 2.5, 0.64, 0xf59e0b);
    comboSolenoid.rotation.x = Math.PI / 2;
    comboSolenoid.position.set(2.5, 0.15, 0);
    comboGroup.add(comboSolenoid);

    const comboBArrows: FieldArrowPair[] = [];
    for (const [ox, oy] of [
      [0, 0],
      [-0.22, 0.16],
      [0.22, 0.16],
      [0, -0.2],
    ]) {
      const bMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.72,
        transparent: true,
        opacity: 0.9,
      });
      const shaft = new THREE.Mesh(bShaftGeo, bMat);
      const head = new THREE.Mesh(bHeadGeo, bMat);
      comboGroup.add(shaft, head);
      comboBArrows.push({ shaft, head, basePos: new THREE.Vector3(2.5 + ox, 0.15 + oy, 0) });
    }

    // Three dynamic capacitor units C1, C2, C3 repositioned per topology
    const comboC1 = createCapacitorPlates(0.68, 0.78);
    const comboC2 = createCapacitorPlates(0.68, 0.78);
    const comboC3 = createCapacitorPlates(0.56, 0.72);
    comboGroup.add(comboC1.group, comboC2.group, comboC3.group);

    // Parallel jumper rails (shown for parallel & mixed)
    const jumperMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 });
    const parJumpTop = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.8, 10), jumperMat);
    parJumpTop.rotation.z = Math.PI / 2;
    parJumpTop.position.set(-2.3, 0.15, -2.0);
    const parJumpBot = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.8, 10), jumperMat);
    parJumpBot.rotation.z = Math.PI / 2;
    parJumpBot.position.set(-2.3, 0.15, 2.0);
    const parSubRail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.0, 10), jumperMat);
    parSubRail.rotation.x = Math.PI / 2;
    parSubRail.position.set(-1.4, 0.15, 0);
    const parallelWires = new THREE.Group();
    parallelWires.add(parJumpTop, parJumpBot, parSubRail);
    comboGroup.add(parallelWires);

    // Mixed lower sub-branch wires
    const mixBranchWires = new THREE.Group();
    const mixHoriz = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.7, 10), jumperMat);
    mixHoriz.rotation.z = Math.PI / 2;
    mixHoriz.position.set(-2.35, 0.15, 0.15);
    const mixDrop = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.85, 10), jumperMat);
    mixDrop.rotation.x = Math.PI / 2;
    mixDrop.position.set(-1.5, 0.15, 1.075);
    mixBranchWires.add(mixHoriz, mixDrop);
    comboGroup.add(mixBranchWires);

    const comboBeads: LoopBead[] = [];
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(beadGeo, beadMat);
      comboGroup.add(m);
      comboBeads.push({ mesh: m, baseFrac: i / 16 });
    }

    // Combo Energy Towers (U_C1, U_C2, U_C3, U_L)
    const comboBarC1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 1, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x059669, emissiveIntensity: 0.4 })
    );
    const comboBarC2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 1, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x2dd4bf, emissive: 0x0d9488, emissiveIntensity: 0.4 })
    );
    const comboBarC3 = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 1, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xa78bfa, emissive: 0x7c3aed, emissiveIntensity: 0.4 })
    );
    const comboBarL = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 1, 0.5),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.48 })
    );
    comboBarC1.position.set(4.15, -0.87, -0.45);
    comboBarC2.position.set(4.68, -0.87, -0.45);
    comboBarC3.position.set(5.21, -0.87, -0.45);
    comboBarL.position.set(4.68, -0.87, 0.65);
    comboGroup.add(comboBarC1, comboBarC2, comboBarC3, comboBarL);

    // =========================================================================
    // GROUP 3: DUAL LC COMPARATOR (Skill 2.C)
    // =========================================================================
    const dualGroup = new THREE.Group();
    scene.add(dualGroup);

    // Circuit A (Left, sky/cyan)
    const dualLoopA = createWireRect(-5.6, -1.1, -1.9, 1.9, 0.15, 0x38bdf8);
    dualGroup.add(dualLoopA);
    const dualCapA = createCapacitorPlates(0.7, 0.9);
    dualCapA.group.position.set(-5.6, 0.15, 0);
    dualGroup.add(dualCapA.group);
    const dualSolA = createCopperSolenoid(10, 2.0, 0.52, 0x38bdf8);
    dualSolA.rotation.x = Math.PI / 2;
    dualSolA.position.set(-1.1, 0.15, 0);
    dualGroup.add(dualSolA);
    const dualBeadsA: LoopBead[] = [];
    const beadMatA = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.85 });
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(beadGeo, beadMatA);
      dualGroup.add(m);
      dualBeadsA.push({ mesh: m, baseFrac: i / 12 });
    }
    const dualBarCA = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x059669, emissiveIntensity: 0.4 })
    );
    const dualBarLA = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45 })
    );
    dualBarCA.position.set(-3.7, -0.87, 3.0);
    dualBarLA.position.set(-3.0, -0.87, 3.0);
    dualGroup.add(dualBarCA, dualBarLA);

    // Circuit B (Right, amber/gold)
    const dualLoopB = createWireRect(1.1, 5.6, -1.9, 1.9, 0.15, 0xf59e0b);
    dualGroup.add(dualLoopB);
    const dualCapB = createCapacitorPlates(0.7, 0.9);
    dualCapB.group.position.set(1.1, 0.15, 0);
    dualGroup.add(dualCapB.group);
    const dualSolB = createCopperSolenoid(10, 2.0, 0.52, 0xf59e0b);
    dualSolB.rotation.x = Math.PI / 2;
    dualSolB.position.set(5.6, 0.15, 0);
    dualGroup.add(dualSolB);
    const dualBeadsB: LoopBead[] = [];
    const beadMatB = new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.85 });
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(beadGeo, beadMatB);
      dualGroup.add(m);
      dualBeadsB.push({ mesh: m, baseFrac: i / 12 });
    }
    const dualBarCB = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x059669, emissiveIntensity: 0.4 })
    );
    const dualBarLB = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1, 0.45),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.48 })
    );
    dualBarCB.position.set(3.0, -0.87, 3.0);
    dualBarLB.position.set(3.7, -0.87, 3.0);
    dualGroup.add(dualBarCB, dualBarLB);

    // =========================================================================
    // GROUP 4: EXPERIMENTAL DESIGN LAB — MYSTERY COIL + DECADE BOX + SCOPE
    // =========================================================================
    const expGroup = new THREE.Group();
    scene.add(expGroup);

    const expLoop = createWireRect(-3.6, 2.6, -1.6, 2.0, 0.15, 0x64748b);
    expGroup.add(expLoop);

    // Left: Calibrated Variable Capacitor Decade Box
    const decadeChassis = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 1.15, 2.1),
      new THREE.MeshStandardMaterial({ color: 0x102542, metalness: 0.35, roughness: 0.5 })
    );
    decadeChassis.position.set(-3.6, -0.35, 0.2);
    expGroup.add(decadeChassis);

    const expCap = createCapacitorPlates(0.68, 0.78);
    expCap.group.position.set(-3.6, 0.75, 0.2);
    expGroup.add(expCap.group);

    // Right: Mystery Inductor Housing (translucent lid lifts when revealed)
    const mysteryInnerCoil = createCopperSolenoid(14, 2.1, 0.54, 0xf59e0b);
    mysteryInnerCoil.rotation.x = Math.PI / 2;
    mysteryInnerCoil.position.set(2.6, 0.18, 0.2);
    expGroup.add(mysteryInnerCoil);

    const mysteryHousingMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.65,
      roughness: 0.3,
      transparent: true,
      opacity: 0.94,
    });
    const mysteryHousing = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.45, 2.65), mysteryHousingMat);
    mysteryHousing.position.set(2.6, 0.22, 0.2);
    expGroup.add(mysteryHousing);

    const mysteryRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.44, 0.055, 12, 24),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.9 })
    );
    mysteryRing.rotation.x = Math.PI / 2;
    mysteryRing.position.set(2.6, 0.98, 0.2);
    expGroup.add(mysteryRing);

    // Rear: 3D Oscilloscope with live sinusoidal trace
    const scopeBody = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 1.85, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x0f1d33, metalness: 0.4, roughness: 0.45 })
    );
    scopeBody.position.set(-0.5, 0.45, -3.1);
    expGroup.add(scopeBody);

    const scopeScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(2.85, 1.35),
      new THREE.MeshBasicMaterial({ color: 0x051822 })
    );
    scopeScreen.position.set(-0.5, 0.48, -2.53);
    expGroup.add(scopeScreen);

    // Live scope trace line
    const scopeLinePoints = Array.from({ length: 64 }, () => new THREE.Vector3());
    const scopeLineGeo = new THREE.BufferGeometry().setFromPoints(scopeLinePoints);
    const scopeLine = new THREE.Line(
      scopeLineGeo,
      new THREE.LineBasicMaterial({ color: 0x34d399 })
    );
    scopeLine.position.set(-0.5, 0.48, -2.5);
    expGroup.add(scopeLine);

    const expBeads: LoopBead[] = [];
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(beadGeo, beadMat);
      expGroup.add(m);
      expBeads.push({ mesh: m, baseFrac: i / 16 });
    }

    // ResizeObserver
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(100, entry.contentRect.width);
        const h = Math.max(100, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const p = paramsRef.current;

      idealGroup.visible = p.mode === 'ideal_lc';
      comboGroup.visible = p.mode === 'combo_caps';
      dualGroup.visible = p.mode === 'dual_lc_compare';
      expGroup.visible = p.mode === 'exp_design_lab';

      if (p.mode === 'ideal_lc') {
        const st = evaluateLcState(
          p.inductanceMH,
          p.capacitanceUF,
          p.initialVoltageV,
          p.timeMs,
          p.initialCurrentA
        );
        const normQ = st.shmPositionNorm;
        const normI = st.shmVelocityNorm;

        // Scale capacitor plate footprint slightly with C
        const capScale = 0.72 + 0.52 * ((p.capacitanceUF - 10) / 190);
        idealCap.topPlate.scale.set(capScale, 1, capScale);
        idealCap.botPlate.scale.set(capScale, 1, capScale);
        updateEArrows(idealCap.eArrows, normQ, 1.05, idealCap.topMat, idealCap.botMat);

        // Scale solenoid radius slightly with L
        const indScale = 0.78 + 0.45 * ((p.inductanceMH - 10) / 190);
        idealSolenoid.scale.set(indScale, 1, indScale);
        updateBArrows(idealBArrows, normI, 2.25);

        // Sloshing charge beads directly tied to -q(t)/Q_max (so velocity = +I(t))
        const sloshOffset = -0.22 * normQ;
        for (const b of idealBeads) {
          const pos = pointOnRectLoop(b.baseFrac + sloshOffset, -3.2, 2.2, -1.8, 1.6, 0.15);
          b.mesh.position.copy(pos);
        }

        // Current indicator cone on top rail
        const absI = Math.abs(normI);
        idealCurrArrow.visible = absI > 0.04;
        idealCurrArrow.rotation.z = normI >= 0 ? -Math.PI / 2 : Math.PI / 2;
        const arrowSc = 0.45 + 0.85 * absI;
        idealCurrArrow.scale.set(arrowSc, arrowSc, arrowSc);

        // 3D Energy pillars (height 0.05..2.8)
        const maxH = 2.8;
        const hC = Math.max(0.05, maxH * st.energyFracC);
        const hL = Math.max(0.05, maxH * st.energyFracL);
        ucPillar.scale.set(1, hC, 1);
        ucPillar.position.y = -0.87 + hC / 2;
        ulPillar.scale.set(1, hL, 1);
        ulPillar.position.y = -0.87 + hL / 2;
        uCeilingBar.position.y = -0.87 + maxH;

        // Mechanical SHM Twin
        shmGroup.visible = p.showShmTwin;
        if (p.showShmTwin) {
          const blockX = 1.75 * normQ;
          shmBlock.position.x = blockX;
          const springLen = Math.max(0.45, blockX - 0.38 - -2.98);
          shmSpring.scale.set(springLen, 1, 1);
          shmVelCone.visible = Math.abs(normI) > 0.04;
          shmVelCone.position.x = blockX;
          // Velocity v = dx/dt = dq/dt = -I (when q decreases, block moves left)
          const velDir = -normI;
          shmVelCone.rotation.z = velDir >= 0 ? -Math.PI / 2 : Math.PI / 2;
          const vSc = 0.4 + 0.8 * Math.abs(normI);
          shmVelCone.scale.set(vSc, vSc, vSc);
        }
      } else if (p.mode === 'combo_caps') {
        const snap = evaluateComboCaps(p);
        const st = snap.state;
        const normQ = st.shmPositionNorm;
        const normI = st.shmVelocityNorm;
        const maxV = Math.max(1e-6, st.vMaxV);

        parallelWires.visible = p.comboTopology === 'parallel';
        mixBranchWires.visible = p.comboTopology === 'mixed';
        comboC3.group.visible = p.comboTopology === 'mixed';
        comboBarC3.visible = p.comboTopology === 'mixed';

        const c1Sc = 0.68 + 0.48 * Math.min(1, p.c1UF / 200);
        const c2Sc = 0.68 + 0.48 * Math.min(1, p.c2UF / 200);
        const c3Sc = 0.65 + 0.45 * Math.min(1, p.c3UF / 200);
        comboC1.topPlate.scale.set(c1Sc, 1, c1Sc);
        comboC1.botPlate.scale.set(c1Sc, 1, c1Sc);
        comboC2.topPlate.scale.set(c2Sc, 1, c2Sc);
        comboC2.botPlate.scale.set(c2Sc, 1, c2Sc);
        comboC3.topPlate.scale.set(c3Sc, 1, c3Sc);
        comboC3.botPlate.scale.set(c3Sc, 1, c3Sc);

        if (p.comboTopology === 'parallel') {
          comboC1.group.position.set(-3.2, 0.15, 0);
          comboC2.group.position.set(-1.4, 0.15, 0);
        } else if (p.comboTopology === 'series') {
          comboC1.group.position.set(-3.2, 0.15, -0.95);
          comboC2.group.position.set(-3.2, 0.15, 0.95);
        } else {
          // mixed: C1 upper series, C2 || C3 lower parallel
          comboC1.group.position.set(-3.2, 0.15, -1.0);
          comboC2.group.position.set(-3.2, 0.15, 1.05);
          comboC3.group.position.set(-1.5, 0.15, 1.05);
        }

        const v1Norm = (snap.branches[0]?.voltageV ?? 0) / maxV;
        const v2Norm = (snap.branches[1]?.voltageV ?? 0) / maxV;
        const v3Norm = (snap.branches[2]?.voltageV ?? 0) / maxV;
        updateEArrows(comboC1.eArrows, v1Norm, 0.78, comboC1.topMat, comboC1.botMat);
        updateEArrows(comboC2.eArrows, v2Norm, 0.78, comboC2.topMat, comboC2.botMat);
        if (p.comboTopology === 'mixed') {
          updateEArrows(comboC3.eArrows, v3Norm, 0.72, comboC3.topMat, comboC3.botMat);
        }

        updateBArrows(comboBArrows, normI, 2.35);

        const sloshOffset = -0.22 * normQ;
        for (const b of comboBeads) {
          b.mesh.position.copy(pointOnRectLoop(b.baseFrac + sloshOffset, -3.2, 2.5, -2.0, 2.0, 0.15));
        }

        // Branch energy bars normalized to total energy
        const uTot = Math.max(1e-9, st.energyTotalMJ);
        const maxH = 2.6;
        const h1 = Math.max(0.05, maxH * ((snap.branches[0]?.energyMJ ?? 0) / uTot));
        const h2 = Math.max(0.05, maxH * ((snap.branches[1]?.energyMJ ?? 0) / uTot));
        const h3 = Math.max(0.05, maxH * ((snap.branches[2]?.energyMJ ?? 0) / uTot));
        const hL = Math.max(0.05, maxH * (st.energyLMJ / uTot));
        comboBarC1.scale.set(1, h1, 1);
        comboBarC1.position.y = -0.87 + h1 / 2;
        comboBarC2.scale.set(1, h2, 1);
        comboBarC2.position.y = -0.87 + h2 / 2;
        comboBarC3.scale.set(1, h3, 1);
        comboBarC3.position.y = -0.87 + h3 / 2;
        comboBarL.scale.set(1, hL, 1);
        comboBarL.position.y = -0.87 + hL / 2;
      } else if (p.mode === 'dual_lc_compare') {
        const cmp = evaluateDualLcCompare(p);
        const stA = cmp.circuitA;
        const stB = cmp.circuitB;

        const cASc = 0.65 + 0.5 * Math.min(1, p.capacitanceUF / 200);
        const cBSc = 0.65 + 0.5 * Math.min(1, p.capacitanceBUF / 200);
        dualCapA.topPlate.scale.set(cASc, 1, cASc);
        dualCapA.botPlate.scale.set(cASc, 1, cASc);
        dualCapB.topPlate.scale.set(cBSc, 1, cBSc);
        dualCapB.botPlate.scale.set(cBSc, 1, cBSc);

        updateEArrows(dualCapA.eArrows, stA.shmPositionNorm, 0.9, dualCapA.topMat, dualCapA.botMat);
        updateEArrows(dualCapB.eArrows, stB.shmPositionNorm, 0.9, dualCapB.topMat, dualCapB.botMat);

        const sloshA = -0.22 * stA.shmPositionNorm;
        for (const b of dualBeadsA) {
          b.mesh.position.copy(pointOnRectLoop(b.baseFrac + sloshA, -5.6, -1.1, -1.9, 1.9, 0.15));
        }
        const sloshB = -0.22 * stB.shmPositionNorm;
        for (const b of dualBeadsB) {
          b.mesh.position.copy(pointOnRectLoop(b.baseFrac + sloshB, 1.1, 5.6, -1.9, 1.9, 0.15));
        }

        // Normalize dual energy pillars against max(U_A, U_B) so students see BOTH magnitude ratio and exchange!
        const uScale = Math.max(1e-9, stA.energyTotalMJ, stB.energyTotalMJ);
        const maxH = 2.4;
        const hCA = Math.max(0.05, maxH * (stA.energyCMJ / uScale));
        const hLA = Math.max(0.05, maxH * (stA.energyLMJ / uScale));
        const hCB = Math.max(0.05, maxH * (stB.energyCMJ / uScale));
        const hLB = Math.max(0.05, maxH * (stB.energyLMJ / uScale));

        dualBarCA.scale.set(1, hCA, 1);
        dualBarCA.position.y = -0.87 + hCA / 2;
        dualBarLA.scale.set(1, hLA, 1);
        dualBarLA.position.y = -0.87 + hLA / 2;
        dualBarCB.scale.set(1, hCB, 1);
        dualBarCB.position.y = -0.87 + hCB / 2;
        dualBarLB.scale.set(1, hLB, 1);
        dualBarLB.position.y = -0.87 + hLB / 2;
      } else {
        // exp_design_lab
        const spec = MYSTERY_COILS_136[p.mysteryCoilId];
        const st = evaluateLcState(spec.trueInductanceMH, p.expCapUF, p.initialVoltageV, p.timeMs, 0);

        const capSc = 0.65 + 0.55 * Math.min(1, p.expCapUF / 200);
        expCap.topPlate.scale.set(capSc, 1, capSc);
        expCap.botPlate.scale.set(capSc, 1, capSc);
        updateEArrows(expCap.eArrows, st.shmPositionNorm, 0.78, expCap.topMat, expCap.botMat);

        // Reveal mystery housing by lifting and turning translucent
        const revealed = revealRef.current;
        mysteryHousing.position.y = revealed ? 1.45 : 0.22;
        mysteryHousingMat.opacity = revealed ? 0.26 : 0.94;
        mysteryRing.position.y = revealed ? 2.2 : 0.98;
        const coilColor = p.mysteryCoilId === 'coil_alpha' ? 0x38bdf8 : p.mysteryCoilId === 'coil_beta' ? 0xf59e0b : 0xa78bfa;
        (mysteryRing.material as THREE.MeshStandardMaterial).color.setHex(coilColor);

        const sloshE = -0.22 * st.shmPositionNorm;
        for (const b of expBeads) {
          b.mesh.position.copy(pointOnRectLoop(b.baseFrac + sloshE, -3.6, 2.6, -1.6, 2.0, 0.15));
        }

        // Update 3D oscilloscope live sinusoidal trace
        const posAttr = scopeLineGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < 64; i++) {
          const u = i / 63; // 0..1 across screen
          const x = -1.32 + u * 2.64;
          const phase = u * Math.PI * 4 - st.phaseRad;
          const y = 0.45 * Math.sin(phase);
          posAttr.setXYZ(i, x, y, 0);
        }
        posAttr.needsUpdate = true;
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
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

  // Camera framing with 2D -> 3D drag sync
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const sync = orbitSyncRef.current;
    if (!camera || !controls) return;
    if (sync?.consumeSkipReset(viewMode)) return;

    const applyPose = () => {
      if (viewMode === '2d') {
        camera.position.set(0, 15.2, 0.01);
        controls.target.set(0, 0, 0.25);
      } else {
        camera.position.set(0.3, 7.6, 11.4);
        controls.target.set(0, 0.2, 0.3);
      }
      camera.up.set(0, 1, 0);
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

  // Compute concise HUD overlay data
  const hud = (() => {
    if (params.mode === 'combo_caps') {
      const snap = evaluateComboCaps(params);
      return {
        badge: `${params.comboTopology.toUpperCase()} BANK · C_eq = ${snap.cEqUF.toFixed(1)} µF`,
        line1: `ω = ${snap.state.omegaRadS.toFixed(0)} rad/s · T = ${snap.state.periodMs.toFixed(2)} ms`,
        line2: `U_C = ${snap.state.energyCMJ.toFixed(2)} mJ · U_L = ${snap.state.energyLMJ.toFixed(2)} mJ`,
      };
    }
    if (params.mode === 'dual_lc_compare') {
      const cmp = evaluateDualLcCompare(params);
      return {
        badge: 'CIRCUIT A (SKY) vs. CIRCUIT B (AMBER)',
        line1: `ω_B/ω_A = ${cmp.omegaRatioBtoA.toFixed(2)}× · I_max,B/I_max,A = ${cmp.iMaxRatioBtoA.toFixed(2)}×`,
        line2: `U_B/U_A = ${cmp.energyRatioBtoA.toFixed(2)}× · t = ${params.timeMs.toFixed(2)} ms`,
      };
    }
    if (params.mode === 'exp_design_lab') {
      const spec = MYSTERY_COILS_136[params.mysteryCoilId];
      const st = evaluateLcState(spec.trueInductanceMH, params.expCapUF, params.initialVoltageV, params.timeMs, 0);
      return {
        badge: `${spec.label.toUpperCase()} · ${revealMystery ? `L_true = ${spec.trueInductanceMH.toFixed(1)} mH` : 'L_x = SEALED'}`,
        line1: `Decade Box C = ${params.expCapUF.toFixed(0)} µF · Scope Period T ≈ ${st.periodMs.toFixed(2)} ms`,
        line2: `Peak Current I_max ≈ ${st.iMaxA.toFixed(3)} A · Linearize T² = (4π² L_x) C`,
      };
    }
    const st = evaluateLcState(
      params.inductanceMH,
      params.capacitanceUF,
      params.initialVoltageV,
      params.timeMs,
      params.initialCurrentA
    );
    const cycMod = ((st.cycleFraction % 1) + 1) % 1;
    let phaseLabel = 'ENERGY EXCHANGE';
    if (cycMod < 0.04 || cycMod > 0.96) phaseLabel = 't ≈ 0 · PEAK +Q₀ (100% U_C)';
    else if (Math.abs(cycMod - 0.125) < 0.03) phaseLabel = 't ≈ T/8 · EQUAL SPLIT (50% / 50%)';
    else if (Math.abs(cycMod - 0.25) < 0.03) phaseLabel = 't ≈ T/4 · PEAK +I_max (100% U_L)';
    else if (Math.abs(cycMod - 0.5) < 0.03) phaseLabel = 't ≈ T/2 · PEAK −Q₀ (100% U_C)';
    else if (Math.abs(cycMod - 0.75) < 0.03) phaseLabel = 't ≈ 3T/4 · PEAK −I_max (100% U_L)';
    return {
      badge: phaseLabel,
      line1: `q = ${st.chargeMC.toFixed(3)} mC · I = ${st.currentA.toFixed(3)} A · V_C = V_L = ${st.voltageCV.toFixed(2)} V`,
      line2: `U_C = ${st.energyCMJ.toFixed(2)} mJ (${(st.energyFracC * 100).toFixed(0)}%) · U_L = ${st.energyLMJ.toFixed(2)} mJ (${(st.energyFracL * 100).toFixed(0)}%)`,
    };
  })();

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)]">
      <div ref={containerRef} className="w-full h-full" />

      {/* Top-Left Live HUD Overlay */}
      <div className="pointer-events-none absolute top-3 left-3 max-w-[440px] rounded-xl bg-[var(--surface-elevated)]/85 backdrop-blur-md border border-sky-500/25 px-3.5 py-2.5 shadow-lg">
        <div className="flex items-center gap-2 mb-1">
          <span className="h-2 w-2 rounded-full bg-sky-400 animate-pulse shrink-0" />
          <span className="text-[10px] font-bold tracking-wider uppercase text-sky-300">
            <MathText text={hud.badge} />
          </span>
        </div>
        <div className="text-[11px] text-slate-100 leading-snug"><MathText text={hud.line1} /></div>
        <div className="text-[11px] text-emerald-300/90 leading-snug mt-0.5"><MathText text={hud.line2} /></div>
      </div>

      {/* Bottom-Left Legend & Camera Status */}
      <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 rounded-lg bg-[var(--surface-elevated)]/80 backdrop-blur-sm border border-white/10 px-3 py-1.5 text-[10px] text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
          <MathText text="\vec{E}-Field / U_C" />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-sky-400 shrink-0" />
          <MathText text="\vec{B}-Field / U_L" />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
          Inductor / Total U
        </span>
        <span className="text-slate-400 border-l border-white/10 pl-2">
          {viewMode === '3d'
            ? '3D Orbit · Drag to rotate · Scroll to zoom'
            : '2D View · Drag to orbit into 3D · Scroll to zoom'}
        </span>
      </div>
    </div>
  );
};
