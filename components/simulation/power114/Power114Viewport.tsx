'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  formatPowerW,
  type Power114Params,
  type Power114Result,
} from '@/lib/physics/electric-power-11-4';

export interface Power114ViewportProps {
  params: Power114Params;
  result: Power114Result;
  viewMode: '3d' | '2d';
  resetNonce: number;
}

interface CarrierStream {
  points: THREE.Vector3[];
  segmentLengths: number[];
  totalLength: number;
  beads: THREE.Mesh[];
  speed: number; // world units / s along path
  phaseOffsets: number[];
}

interface AnimatedObjects {
  streams: CarrierStream[];
  thermalRings: Array<{ mesh: THREE.Mesh; baseY: number; phase: number; intensity: number }>;
  haloMeshes: Array<{ mesh: THREE.Mesh; baseScale: number; pulseAmp: number }>;
  rotorGroup: THREE.Group | null;
  pulleyWheel: THREE.Mesh | null;
  massBlock: THREE.Group | null;
  cableMesh: THREE.Mesh | null;
  massDirection: number; // +1 upward (motor), -1 downward (generator), 0 stalled
  massSpeedVisual: number;
  rotorAngularVel: number;
  cableTopY: number;
}

function createBenchGridTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#081427';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 512; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function createLabelSprite(
  text: string,
  accentColor = '#38bdf8',
  bgHex = 'rgba(7, 17, 34, 0.93)',
  scaleH = 0.29,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const fontSize = 27;
  const padX = 18;
  let width = 220;
  const height = 52;
  if (ctx) {
    ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
    width = Math.max(106, Math.ceil(ctx.measureText(text).width + padX * 2));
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
    ctx.fillStyle = '#f8fafc';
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

function addWireSegment(
  parent: THREE.Group,
  pts: THREE.Vector3[],
  colorHex = 0x38bdf8,
  radius = 0.042,
): void {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    if (len < 1e-4) continue;
    const geom = new THREE.CylinderGeometry(radius, radius, len, 10);
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.35,
      metalness: 0.72,
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true;
    parent.add(mesh);

    // Corner solder node sphere
    const joint = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.18, 10, 10),
      mat,
    );
    joint.position.copy(b);
    parent.add(joint);
  }
}

function addCarrierStream(
  parent: THREE.Group,
  anim: AnimatedObjects,
  pts: THREE.Vector3[],
  currentA: number,
  colorHex = 0xfbbf24,
  count = 10,
): void {
  if (pts.length < 2 || currentA <= 0.01) return;
  const segmentLengths: number[] = [];
  let totalLength = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const segLen = pts[i].distanceTo(pts[i + 1]);
    segmentLengths.push(segLen);
    totalLength += segLen;
  }
  if (totalLength < 1e-4) return;

  const beads: THREE.Mesh[] = [];
  const phaseOffsets: number[] = [];
  const beadGeom = new THREE.SphereGeometry(0.068, 12, 12);
  const beadMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.1,
  });

  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(beadGeom, beadMat);
    parent.add(mesh);
    beads.push(mesh);
    phaseOffsets.push(i / count);
  }

  // Smooth non-saturating drift speed mapping current I -> visual flow speed
  const speed = Math.min(4.8, 0.35 + Math.pow(currentA, 0.72) * 0.95);
  anim.streams.push({
    points: pts,
    segmentLengths,
    totalLength,
    beads,
    speed,
    phaseOffsets,
  });
}

function samplePolyline(
  pts: THREE.Vector3[],
  segLens: number[],
  totalLen: number,
  uNorm: number,
  out: THREE.Vector3,
): void {
  let target = (((uNorm % 1) + 1) % 1) * totalLen;
  for (let i = 0; i < segLens.length; i++) {
    const seg = segLens[i];
    if (target <= seg || i === segLens.length - 1) {
      const t = seg > 1e-6 ? Math.min(1, Math.max(0, target / seg)) : 0;
      out.lerpVectors(pts[i], pts[i + 1], t);
      return;
    }
    target -= seg;
  }
}

function getFilamentColor(brightnessNorm: number): THREE.Color {
  // Interpolate cold dark grey -> deep ember red -> warm orange -> glowing gold -> incandescent warm white
  if (brightnessNorm <= 0.01) return new THREE.Color('#334155');
  if (brightnessNorm < 0.35) {
    return new THREE.Color('#7c2d12').lerp(new THREE.Color('#f97316'), brightnessNorm / 0.35);
  }
  if (brightnessNorm < 0.72) {
    return new THREE.Color('#f97316').lerp(
      new THREE.Color('#fde047'),
      (brightnessNorm - 0.35) / 0.37,
    );
  }
  return new THREE.Color('#fde047').lerp(
    new THREE.Color('#fffbeb'),
    Math.min(1, (brightnessNorm - 0.72) / 0.28),
  );
}

function buildIncandescentBulb(
  parent: THREE.Group,
  anim: AnimatedObjects,
  position: THREE.Vector3,
  brightnessNorm: number,
  options: {
    scale?: number;
    showThermal?: boolean;
    thermalIntensity?: number;
    topLabel?: string;
    subLabel?: string;
    showLabels?: boolean;
    highlightPeak?: boolean;
  } = {},
): void {
  const scale = options.scale ?? 1.0;
  const g = new THREE.Group();
  g.position.copy(position);
  g.scale.setScalar(scale);

  // Porcelain socket plinth
  const socketBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.48, 0.18, 24),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.25 }),
  );
  socketBase.position.y = 0.09;
  socketBase.castShadow = true;
  socketBase.receiveShadow = true;
  g.add(socketBase);

  // Brass screw sleeve
  const brass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.27, 0.24, 24),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.85 }),
  );
  brass.position.y = 0.28;
  brass.castShadow = true;
  g.add(brass);

  // Binding terminal nuts left/right
  const nutMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.25,
    metalness: 0.88,
  });
  for (const sx of [-0.46, 0.46]) {
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.14, 12), nutMat);
    nut.position.set(sx, 0.14, 0);
    g.add(nut);
  }

  // Filament support stems
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.3 });
  for (const sx of [-0.11, 0.11]) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.42, 8), stemMat);
    stem.position.set(sx, 0.56, 0);
    g.add(stem);
  }

  // Glowing tungsten filament arch
  const filColor = getFilamentColor(brightnessNorm);
  const filamentPoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const x = -0.11 + 0.22 * t;
    const arch = Math.sin(t * Math.PI) * 0.22;
    const coil = Math.sin(t * Math.PI * 10) * 0.025;
    filamentPoints.push(new THREE.Vector3(x, 0.72 + arch + coil, coil * 0.6));
  }
  const filCurve = new THREE.CatmullRomCurve3(filamentPoints);
  const filGeom = new THREE.TubeGeometry(filCurve, 32, 0.022, 8, false);
  const filMat = new THREE.MeshStandardMaterial({
    color: filColor,
    emissive: filColor,
    emissiveIntensity: brightnessNorm > 0.01 ? 1.0 + brightnessNorm * 6.5 : 0.0,
    roughness: 0.2,
    metalness: 0.2,
  });
  const filament = new THREE.Mesh(filGeom, filMat);
  g.add(filament);

  // Clear glass bulb envelope
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: brightnessNorm > 0.05 ? filColor : 0xcbd5e1,
    emissive: filColor,
    emissiveIntensity: brightnessNorm * 0.55,
    transparent: true,
    opacity: 0.28 + brightnessNorm * 0.22,
    roughness: 0.08,
    metalness: 0.05,
    transmission: 0.45,
  });
  const glassBulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 22), glassMat);
  glassBulb.position.y = 0.78;
  g.add(glassBulb);

  const glassNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.23, 0.2, 20), glassMat);
  glassNeck.position.y = 0.44;
  g.add(glassNeck);

  // Additive volumetric glow halos scaling directly with power/brightness (EK 11.4.A.2)
  if (brightnessNorm > 0.02) {
    const innerHaloRadius = 0.46 + brightnessNorm * 0.34;
    const innerHalo = new THREE.Mesh(
      new THREE.SphereGeometry(innerHaloRadius, 22, 18),
      new THREE.MeshBasicMaterial({
        color: filColor,
        transparent: true,
        opacity: 0.12 + brightnessNorm * 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    innerHalo.position.y = 0.78;
    g.add(innerHalo);
    anim.haloMeshes.push({ mesh: innerHalo, baseScale: 1.0, pulseAmp: 0.04 + brightnessNorm * 0.05 });

    const outerHaloRadius = 0.65 + brightnessNorm * 0.72;
    const outerHalo = new THREE.Mesh(
      new THREE.SphereGeometry(outerHaloRadius, 22, 18),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.05 + brightnessNorm * 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    outerHalo.position.y = 0.78;
    g.add(outerHalo);
    anim.haloMeshes.push({ mesh: outerHalo, baseScale: 1.0, pulseAmp: 0.06 + brightnessNorm * 0.06 });

    // Local point light casting actual golden illumination onto the bench!
    const bulbLight = new THREE.PointLight(
      filColor.getHex(),
      brightnessNorm * 6.5,
      6.5,
      1.6,
    );
    bulbLight.position.set(0, 0.85, 0);
    g.add(bulbLight);
  }

  // Optional golden ring when at maximum power peak (Mode 4)
  if (options.highlightPeak) {
    const peakRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.032, 12, 36),
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xfacc15,
        emissiveIntensity: 1.8,
        roughness: 0.2,
      }),
    );
    peakRing.rotation.x = Math.PI / 2;
    peakRing.position.y = 0.04;
    g.add(peakRing);
  }

  // Thermal awareness shimmer rings rising gently from warm bulb (Boundary Statement awareness)
  const thermalLevel = options.thermalIntensity ?? brightnessNorm;
  if (options.showThermal && thermalLevel > 0.04) {
    for (let k = 0; k < 3; k++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.24 + k * 0.05, 0.015, 8, 24),
        new THREE.MeshBasicMaterial({
          color: 0xf97316,
          transparent: true,
          opacity: 0.35 * thermalLevel,
          depthWrite: false,
        }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.25 + k * 0.22;
      g.add(ring);
      anim.thermalRings.push({
        mesh: ring,
        baseY: 1.22,
        phase: k / 3,
        intensity: thermalLevel,
      });
    }
  }

  if (options.showLabels !== false && options.topLabel) {
    const sprite = createLabelSprite(
      options.topLabel,
      brightnessNorm > 0.5 ? '#fde047' : '#38bdf8',
      'rgba(7, 17, 34, 0.92)',
      0.27,
    );
    sprite.position.set(0, 1.56, 0);
    g.add(sprite);
  }

  if (options.showLabels !== false && options.subLabel) {
    const sub = createLabelSprite(
      options.subLabel,
      '#94a3b8',
      'rgba(7, 17, 34, 0.88)',
      0.22,
    );
    sub.position.set(0, -0.22, 0.55);
    g.add(sub);
  }

  parent.add(g);
}

function buildPowerColumn(
  parent: THREE.Group,
  position: THREE.Vector3,
  powerW: number,
  maxRefW: number,
  colorHex: number,
  accentStr: string,
  label: string,
  showLabels: boolean,
): void {
  const maxHeight = 2.4;
  const h = Math.max(0.08, Math.min(maxHeight, (powerW / Math.max(1e-3, maxRefW)) * maxHeight));

  const pedestal = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.08, 0.46),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6, metalness: 0.3 }),
  );
  pedestal.position.set(position.x, 0.04, position.z);
  parent.add(pedestal);

  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, h, 0.32),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: powerW > 0.05 ? 0.55 : 0.05,
      roughness: 0.25,
      metalness: 0.2,
      transparent: true,
      opacity: 0.9,
    }),
  );
  bar.position.set(position.x, 0.08 + h / 2, position.z);
  bar.castShadow = true;
  parent.add(bar);

  if (showLabels) {
    const lbl = createLabelSprite(
      `${label}: ${formatPowerW(powerW)}`,
      accentStr,
      'rgba(7, 17, 34, 0.94)',
      0.23,
    );
    lbl.position.set(position.x, 0.28 + h, position.z);
    parent.add(lbl);
  }
}

function buildPowerSupplyBox(
  parent: THREE.Group,
  position: THREE.Vector3,
  title: string,
  accentStr: string,
  showLabels: boolean,
): void {
  const g = new THREE.Group();
  g.position.copy(position);

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.92, 0.85),
    new THREE.MeshStandardMaterial({ color: 0x0f1f3a, roughness: 0.4, metalness: 0.5 }),
  );
  chassis.position.y = 0.46;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  g.add(chassis);

  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.08, 0.88),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.5,
      roughness: 0.25,
    }),
  );
  trim.position.y = 0.9;
  g.add(trim);

  // Positive (red) and negative (blue) terminal posts on top/front
  const posPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.4, metalness: 0.6 }),
  );
  posPost.position.set(0.32, 1.0, -0.22);
  g.add(posPost);

  const negPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.4, metalness: 0.6 }),
  );
  negPost.position.set(0.32, 1.0, 0.22);
  g.add(negPost);

  if (showLabels) {
    const lbl = createLabelSprite(title, accentStr, 'rgba(7, 17, 34, 0.94)', 0.26);
    lbl.position.set(0, 1.38, 0);
    g.add(lbl);
  }

  parent.add(g);
}

function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
      obj.geometry?.dispose();
      const mat = obj.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => m.dispose());
      } else if (mat) {
        mat.dispose();
      }
    } else if (obj instanceof THREE.Sprite) {
      obj.material.map?.dispose();
      obj.material.dispose();
    }
  });
}

export function Power114Viewport({
  params,
  result,
  viewMode,
  resetNonce,
}: Power114ViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const dynamicRootRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const animRef = useRef<AnimatedObjects>({
    streams: [],
    thermalRings: [],
    haloMeshes: [],
    rotorGroup: null,
    pulleyWheel: null,
    massBlock: null,
    cableMesh: null,
    massDirection: 0,
    massSpeedVisual: 0,
    rotorAngularVel: 0,
    cableTopY: 2.8,
  });
  const isPlayingRef = useRef<boolean>(params.isPlaying);
  useEffect(() => {
    isPlayingRef.current = params.isPlaying;
  }, [params.isPlaying]);

  // Initialize Three.js renderer, scene, lights, bench, and animation loop once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#060d1b');
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100,
    );
    camera.position.set(0, 4.9, 8.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 4.2;
    controls.maxDistance = 17.5;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.target.set(0, 0.75, 0);
    controls.update();
    controlsRef.current = controls;

    // Studio Lighting
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.7);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.35);
    keyLight.position.set(5, 9, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    rimLight.position.set(-6, 5, -5);
    scene.add(rimLight);

    // Laboratory Bench Floor
    const gridTex = createBenchGridTexture();
    const benchGeom = new THREE.BoxGeometry(11.6, 0.24, 6.8);
    const benchMat = new THREE.MeshStandardMaterial({
      map: gridTex,
      roughness: 0.65,
      metalness: 0.18,
    });
    const bench = new THREE.Mesh(benchGeom, benchMat);
    bench.position.set(0, -0.12, 0);
    bench.receiveShadow = true;
    scene.add(bench);

    const borderGlow = new THREE.Mesh(
      new THREE.BoxGeometry(11.72, 0.05, 6.92),
      new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        emissive: 0x0369a1,
        emissiveIntensity: 0.35,
        roughness: 0.35,
      }),
    );
    borderGlow.position.set(0, -0.22, 0);
    scene.add(borderGlow);

    const dynamicRoot = new THREE.Group();
    scene.add(dynamicRoot);
    dynamicRootRef.current = dynamicRoot;

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let massPhase = 0.35;
    const tempVec = new THREE.Vector3();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (isPlayingRef.current) {
        elapsed += dt;
      }

      const anim = animRef.current;

      // Advance charge carrier beads along all active circuit streams
      for (const stream of anim.streams) {
        const advance = isPlayingRef.current ? (elapsed * stream.speed) / stream.totalLength : 0;
        for (let i = 0; i < stream.beads.length; i++) {
          const u = stream.phaseOffsets[i] + advance;
          samplePolyline(stream.points, stream.segmentLengths, stream.totalLength, u, tempVec);
          stream.beads[i].position.copy(tempVec);
        }
      }

      // Gently pulse bulb volumetric glow halos
      for (const h of anim.haloMeshes) {
        const s = h.baseScale * (1 + Math.sin(elapsed * 4.2) * h.pulseAmp);
        h.mesh.scale.setScalar(s);
      }

      // Float thermal dissipation rings upward
      for (const ring of anim.thermalRings) {
        const cycle = (elapsed * 0.55 + ring.phase) % 1;
        ring.mesh.position.y = ring.baseY + cycle * 0.85;
        ring.mesh.scale.setScalar(0.85 + cycle * 0.65);
        const mat = ring.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.sin(cycle * Math.PI) * 0.42 * ring.intensity;
      }

      // Spin motor / generator shaft & hoist or lower mass smoothly
      if (isPlayingRef.current && anim.rotorGroup && Math.abs(anim.rotorAngularVel) > 1e-3) {
        anim.rotorGroup.rotation.z += anim.rotorAngularVel * dt;
      }
      if (isPlayingRef.current && anim.pulleyWheel && Math.abs(anim.rotorAngularVel) > 1e-3) {
        anim.pulleyWheel.rotation.z += anim.rotorAngularVel * 0.85 * dt;
      }
      if (anim.massBlock && anim.cableMesh) {
        if (isPlayingRef.current && anim.massDirection !== 0 && anim.massSpeedVisual > 1e-4) {
          massPhase += anim.massDirection * anim.massSpeedVisual * dt;
          if (massPhase > 1) massPhase -= 1;
          if (massPhase < 0) massPhase += 1;
        }
        const massY = 0.55 + massPhase * 1.45;
        anim.massBlock.position.y = massY;
        const cableLen = Math.max(0.25, anim.cableTopY - (massY + 0.25));
        anim.cableMesh.scale.set(1, cableLen, 1);
        anim.cableMesh.position.y = massY + 0.25 + cableLen / 2;
      }

      controls.update();
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      unregisterSceneCamera();
      controls.dispose();
      if (dynamicRootRef.current) {
        disposeObjectTree(dynamicRootRef.current);
      }
      gridTex.dispose();
      benchGeom.dispose();
      benchMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Switch 3D vs 2D top-down view or reset camera
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    if (viewMode === '2d') {
      camera.position.set(0, 10.6, 0.01);
      controls.target.set(0, 0.3, 0);
    } else {
      if (params.mode === 'mech_elec_transfer') {
        camera.position.set(0.5, 4.4, 8.8);
        controls.target.set(0.1, 1.15, 0);
      } else {
        camera.position.set(0, 4.9, 8.2);
        controls.target.set(0, 0.75, 0);
      }
    }
    controls.update();
  }, [viewMode, resetNonce, params.mode]);

  // Rebuild dynamic circuit apparatus whenever simulation parameters or computed results change
  useEffect(() => {
    const root = dynamicRootRef.current;
    if (!root) return;

    disposeObjectTree(root);
    root.clear();

    const anim: AnimatedObjects = {
      streams: [],
      thermalRings: [],
      haloMeshes: [],
      rotorGroup: null,
      pulleyWheel: null,
      massBlock: null,
      cableMesh: null,
      massDirection: 0,
      massSpeedVisual: 0,
      rotorAngularVel: 0,
      cableTopY: 2.8,
    };

    // -----------------------------------------------------------------------
    // MODE 1: Single-Element Power & Bulb Lab (P = I ΔV = I²R = ΔV²/R)
    // -----------------------------------------------------------------------
    if (params.mode === 'single_element') {
      const s = result.single;
      const supplyTitle =
        s.constraint === 'constant_v'
          ? `Voltage Source · ΔV = ${s.deltaVV.toFixed(1)} V`
          : `Current Source · I = ${s.currentA.toFixed(2)} A`;

      buildPowerSupplyBox(
        root,
        new THREE.Vector3(-3.1, 0, 0),
        supplyTitle,
        s.constraint === 'constant_v' ? '#38bdf8' : '#a78bfa',
        params.showLabels,
      );

      // Closed rectangular wire path connecting supply (+ -> bulb -> -)
      const loopPts = [
        new THREE.Vector3(-2.78, 0.92, -0.22),
        new THREE.Vector3(-2.78, 0.92, -1.65),
        new THREE.Vector3(0.0, 0.16, -1.65),
        new THREE.Vector3(0.0, 0.16, -0.46),
      ];
      const returnPts = [
        new THREE.Vector3(0.0, 0.16, 0.46),
        new THREE.Vector3(0.0, 0.16, 1.65),
        new THREE.Vector3(-2.78, 0.92, 1.65),
        new THREE.Vector3(-2.78, 0.92, 0.22),
      ];
      addWireSegment(root, loopPts, 0x38bdf8);
      addWireSegment(root, returnPts, 0x38bdf8);

      // Full continuous carrier path around the loop
      const fullLoop = [
        new THREE.Vector3(-2.78, 0.92, -0.22),
        new THREE.Vector3(-2.78, 0.92, -1.65),
        new THREE.Vector3(0.0, 0.16, -1.65),
        new THREE.Vector3(0.0, 0.16, 1.65),
        new THREE.Vector3(-2.78, 0.92, 1.65),
        new THREE.Vector3(-2.78, 0.92, 0.22),
      ];
      if (params.showCurrentFlow) {
        addCarrierStream(root, anim, fullLoop, s.currentA, 0xfbbf24, 14);
      }

      // Hero glowing lightbulb at center (x = 0, z = 0)
      buildIncandescentBulb(root, anim, new THREE.Vector3(0, 0, 0), s.brightnessNorm, {
        scale: 1.32,
        showThermal: params.showThermalGlow,
        thermalIntensity: s.brightnessNorm,
        topLabel: `P = ${formatPowerW(s.powerW)} · ${s.brightnessLabel}`,
        subLabel: `R = ${s.resistanceOhm.toFixed(1)} Ω · I = ${s.currentA.toFixed(2)} A`,
        showLabels: params.showLabels,
      });

      // Ammeter collar on upper wire
      const ammeter = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.045, 12, 24),
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x059669,
          emissiveIntensity: 0.45,
          metalness: 0.6,
          roughness: 0.3,
        }),
      );
      ammeter.position.set(-1.35, 0.56, -1.65);
      ammeter.rotation.y = Math.PI / 2;
      root.add(ammeter);
      if (params.showLabels) {
        const aLbl = createLabelSprite(`I = ${s.currentA.toFixed(2)} A`, '#34d399', 'rgba(7,17,34,0.9)', 0.22);
        aLbl.position.set(-1.35, 1.05, -1.65);
        root.add(aLbl);
      }

      // 3D Live Power & Energy Columns on the right
      if (params.showPowerTowers) {
        buildPowerColumn(
          root,
          new THREE.Vector3(2.4, 0, -0.65),
          s.powerW,
          80,
          0xf59e0b,
          '#fbbf24',
          'P = IΔV',
          params.showLabels,
        );
        buildPowerColumn(
          root,
          new THREE.Vector3(3.45, 0, 0.65),
          s.energyTransferredJ / 10,
          80,
          0x38bdf8,
          '#38bdf8',
          `ΔE(${s.intervalS.toFixed(0)}s)/10`,
          params.showLabels,
        );
      }
    }

    // -----------------------------------------------------------------------
    // MODE 2: Series vs. Parallel & 3-Bulb Combo Brightness Comparator
    // -----------------------------------------------------------------------
    if (params.mode === 'bulb_brightness') {
      const snap = result.bulbs.active;
      buildPowerSupplyBox(
        root,
        new THREE.Vector3(-3.6, 0, 0),
        `Ideal EMF · ε = ${params.bulbEmfV.toFixed(1)} V`,
        '#38bdf8',
        params.showLabels,
      );

      const maxBarP = Math.max(24, snap.totalPowerW * 0.9);

      if (params.bulbTopology === 'series') {
        const b1 = snap.bulbs[0];
        const b2 = snap.bulbs[1];
        const b1Pos = new THREE.Vector3(-0.75, 0, -0.9);
        const b2Pos = new THREE.Vector3(1.95, 0, -0.9);

        // Single series wire path: supply(+) -> B1 -> B2 -> return -> supply(-)
        addWireSegment(
          root,
          [
            new THREE.Vector3(-3.28, 0.92, -0.22),
            new THREE.Vector3(-3.28, 0.16, -0.9),
            new THREE.Vector3(b1Pos.x - 0.5, 0.16, b1Pos.z),
          ],
          0x38bdf8,
        );
        addWireSegment(
          root,
          [
            new THREE.Vector3(b1Pos.x + 0.5, 0.16, b1Pos.z),
            new THREE.Vector3(b2Pos.x - 0.5, 0.16, b2Pos.z),
          ],
          0x38bdf8,
        );
        addWireSegment(
          root,
          [
            new THREE.Vector3(b2Pos.x + 0.5, 0.16, b2Pos.z),
            new THREE.Vector3(3.2, 0.16, -0.9),
            new THREE.Vector3(3.2, 0.16, 1.45),
            new THREE.Vector3(-3.28, 0.16, 1.45),
            new THREE.Vector3(-3.28, 0.92, 0.22),
          ],
          0x38bdf8,
        );

        if (params.showCurrentFlow) {
          addCarrierStream(
            root,
            anim,
            [
              new THREE.Vector3(-3.28, 0.92, -0.22),
              new THREE.Vector3(-3.28, 0.16, -0.9),
              new THREE.Vector3(3.2, 0.16, -0.9),
              new THREE.Vector3(3.2, 0.16, 1.45),
              new THREE.Vector3(-3.28, 0.16, 1.45),
              new THREE.Vector3(-3.28, 0.92, 0.22),
            ],
            snap.totalCurrentA,
            0xfbbf24,
            18,
          );
        }

        buildIncandescentBulb(root, anim, b1Pos, b1.brightnessNorm, {
          scale: 1.18,
          showThermal: params.showThermalGlow,
          topLabel: `B1: ${formatPowerW(b1.powerW)} (${b1.rankLabel})`,
          subLabel: `R₁=${b1.resistanceOhm}Ω · ΔV₁=${b1.deltaVV.toFixed(1)}V`,
          showLabels: params.showLabels,
        });
        buildIncandescentBulb(root, anim, b2Pos, b2.brightnessNorm, {
          scale: 1.18,
          showThermal: params.showThermalGlow,
          topLabel: `B2: ${formatPowerW(b2.powerW)} (${b2.rankLabel})`,
          subLabel: `R₂=${b2.resistanceOhm}Ω · ΔV₂=${b2.deltaVV.toFixed(1)}V`,
          showLabels: params.showLabels,
        });

        if (params.showPowerTowers) {
          buildPowerColumn(root, new THREE.Vector3(b1Pos.x, 0, 0.65), b1.powerW, maxBarP, 0xf59e0b, '#fbbf24', 'P₁', params.showLabels);
          buildPowerColumn(root, new THREE.Vector3(b2Pos.x, 0, 0.65), b2.powerW, maxBarP, 0x38bdf8, '#38bdf8', 'P₂', params.showLabels);
        }
      } else if (params.bulbTopology === 'parallel') {
        const b1 = snap.bulbs[0];
        const b2 = snap.bulbs[1];
        const b1Pos = new THREE.Vector3(0.4, 0, -1.45);
        const b2Pos = new THREE.Vector3(0.4, 0, 1.15);

        // Bus rails left (x = -1.7) and right (x = 2.5)
        addWireSegment(
          root,
          [
            new THREE.Vector3(-3.28, 0.92, -0.22),
            new THREE.Vector3(-1.7, 0.16, -0.22),
            new THREE.Vector3(-1.7, 0.16, -1.45),
            new THREE.Vector3(b1Pos.x - 0.5, 0.16, -1.45),
          ],
          0x38bdf8,
        );
        addWireSegment(
          root,
          [
            new THREE.Vector3(-1.7, 0.16, -0.22),
            new THREE.Vector3(-1.7, 0.16, 1.15),
            new THREE.Vector3(b2Pos.x - 0.5, 0.16, 1.15),
          ],
          0x38bdf8,
        );
        addWireSegment(
          root,
          [
            new THREE.Vector3(b1Pos.x + 0.5, 0.16, -1.45),
            new THREE.Vector3(2.5, 0.16, -1.45),
            new THREE.Vector3(2.5, 0.16, 1.15),
            new THREE.Vector3(b2Pos.x + 0.5, 0.16, 1.15),
          ],
          0x38bdf8,
        );
        addWireSegment(
          root,
          [
            new THREE.Vector3(2.5, 0.16, 0.22),
            new THREE.Vector3(3.15, 0.16, 0.22),
            new THREE.Vector3(3.15, 0.16, 2.2),
            new THREE.Vector3(-3.28, 0.16, 2.2),
            new THREE.Vector3(-3.28, 0.92, 0.22),
          ],
          0x38bdf8,
        );

        if (params.showCurrentFlow) {
          // Branch 1 stream (speed scales with I1)
          addCarrierStream(
            root,
            anim,
            [
              new THREE.Vector3(-1.7, 0.16, -0.22),
              new THREE.Vector3(-1.7, 0.16, -1.45),
              new THREE.Vector3(2.5, 0.16, -1.45),
              new THREE.Vector3(2.5, 0.16, 0.22),
            ],
            b1.currentA,
            0xfbbf24,
            10,
          );
          // Branch 2 stream (speed scales with I2)
          addCarrierStream(
            root,
            anim,
            [
              new THREE.Vector3(-1.7, 0.16, -0.22),
              new THREE.Vector3(-1.7, 0.16, 1.15),
              new THREE.Vector3(2.5, 0.16, 1.15),
              new THREE.Vector3(2.5, 0.16, 0.22),
            ],
            b2.currentA,
            0x38bdf8,
            10,
          );
        }

        buildIncandescentBulb(root, anim, b1Pos, b1.brightnessNorm, {
          scale: 1.15,
          showThermal: params.showThermalGlow,
          topLabel: `B1: ${formatPowerW(b1.powerW)} (${b1.rankLabel})`,
          subLabel: `R₁=${b1.resistanceOhm}Ω · I₁=${b1.currentA.toFixed(2)}A`,
          showLabels: params.showLabels,
        });
        buildIncandescentBulb(root, anim, b2Pos, b2.brightnessNorm, {
          scale: 1.15,
          showThermal: params.showThermalGlow,
          topLabel: `B2: ${formatPowerW(b2.powerW)} (${b2.rankLabel})`,
          subLabel: `R₂=${b2.resistanceOhm}Ω · I₂=${b2.currentA.toFixed(2)}A`,
          showLabels: params.showLabels,
        });

        if (params.showPowerTowers) {
          buildPowerColumn(root, new THREE.Vector3(3.65, 0, -1.1), b1.powerW, maxBarP, 0xf59e0b, '#fbbf24', 'P₁', params.showLabels);
          buildPowerColumn(root, new THREE.Vector3(3.65, 0, 1.1), b2.powerW, maxBarP, 0x38bdf8, '#38bdf8', 'P₂', params.showLabels);
        }
      } else {
        // three_bulb_combo: B1 in series with (B2 || Switch+B3)
        const b1 = snap.bulbs[0];
        const b2 = snap.bulbs[1];
        const b3 = snap.bulbs[2];
        const b1Pos = new THREE.Vector3(-1.35, 0, -0.1);
        const b2Pos = new THREE.Vector3(1.7, 0, -1.45);
        const b3Pos = new THREE.Vector3(1.7, 0, 1.35);

        // Main trunk into B1
        addWireSegment(
          root,
          [
            new THREE.Vector3(-3.28, 0.92, -0.22),
            new THREE.Vector3(-2.5, 0.16, -0.1),
            new THREE.Vector3(b1Pos.x - 0.5, 0.16, -0.1),
          ],
          0x38bdf8,
        );
        // Junction after B1 splitting to B2 (top) and Switch+B3 (bottom)
        addWireSegment(
          root,
          [
            new THREE.Vector3(b1Pos.x + 0.5, 0.16, -0.1),
            new THREE.Vector3(0.0, 0.16, -0.1),
            new THREE.Vector3(0.0, 0.16, -1.45),
            new THREE.Vector3(b2Pos.x - 0.5, 0.16, -1.45),
          ],
          0x38bdf8,
        );
        // Branch 3 lead up to knife switch hinge (x = 0.35, z = 1.35)
        addWireSegment(
          root,
          [
            new THREE.Vector3(0.0, 0.16, -0.1),
            new THREE.Vector3(0.0, 0.16, 1.35),
            new THREE.Vector3(0.4, 0.16, 1.35),
          ],
          params.branch3Closed ? 0x38bdf8 : 0x475569,
        );
        // Knife switch blade pivoting open/closed
        const bladeMat = new THREE.MeshStandardMaterial({
          color: params.branch3Closed ? 0x22c55e : 0xf43f5e,
          emissive: params.branch3Closed ? 0x15803d : 0xbe123c,
          emissiveIntensity: 0.6,
          metalness: 0.7,
          roughness: 0.25,
        });
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.08), bladeMat);
        if (params.branch3Closed) {
          blade.position.set(0.74, 0.19, 1.35);
        } else {
          blade.position.set(0.66, 0.44, 1.35);
          blade.rotation.z = 0.75;
        }
        root.add(blade);
        if (params.showLabels) {
          const swLbl = createLabelSprite(
            params.branch3Closed ? 'Switch S: CLOSED' : 'Switch S: OPEN',
            params.branch3Closed ? '#4ade80' : '#fb7185',
            'rgba(7,17,34,0.92)',
            0.21,
          );
          swLbl.position.set(0.68, 0.92, 1.35);
          root.add(swLbl);
        }

        // Right collector bus returning to supply (-)
        addWireSegment(
          root,
          [
            new THREE.Vector3(b2Pos.x + 0.5, 0.16, -1.45),
            new THREE.Vector3(3.1, 0.16, -1.45),
            new THREE.Vector3(3.1, 0.16, 1.35),
            new THREE.Vector3(b3Pos.x + 0.5, 0.16, 1.35),
          ],
          0x38bdf8,
        );
        addWireSegment(
          root,
          [
            new THREE.Vector3(3.1, 0.16, 1.35),
            new THREE.Vector3(3.1, 0.16, 2.35),
            new THREE.Vector3(-3.28, 0.16, 2.35),
            new THREE.Vector3(-3.28, 0.92, 0.22),
          ],
          0x38bdf8,
        );

        if (params.showCurrentFlow) {
          addCarrierStream(
            root,
            anim,
            [
              new THREE.Vector3(-3.28, 0.92, -0.22),
              new THREE.Vector3(-2.5, 0.16, -0.1),
              new THREE.Vector3(0.0, 0.16, -0.1),
            ],
            b1.currentA,
            0xfbbf24,
            7,
          );
          addCarrierStream(
            root,
            anim,
            [
              new THREE.Vector3(0.0, 0.16, -0.1),
              new THREE.Vector3(0.0, 0.16, -1.45),
              new THREE.Vector3(3.1, 0.16, -1.45),
              new THREE.Vector3(3.1, 0.16, 2.35),
              new THREE.Vector3(-3.28, 0.16, 2.35),
              new THREE.Vector3(-3.28, 0.92, 0.22),
            ],
            b2.currentA,
            0x38bdf8,
            13,
          );
          if (params.branch3Closed) {
            addCarrierStream(
              root,
              anim,
              [
                new THREE.Vector3(0.0, 0.16, -0.1),
                new THREE.Vector3(0.0, 0.16, 1.35),
                new THREE.Vector3(3.1, 0.16, 1.35),
              ],
              b3.currentA,
              0x4ade80,
              7,
            );
          }
        }

        buildIncandescentBulb(root, anim, b1Pos, b1.brightnessNorm, {
          scale: 1.08,
          showThermal: params.showThermalGlow,
          topLabel: `B1: ${formatPowerW(b1.powerW)}`,
          subLabel: `Main · I₁=${b1.currentA.toFixed(2)}A`,
          showLabels: params.showLabels,
        });
        buildIncandescentBulb(root, anim, b2Pos, b2.brightnessNorm, {
          scale: 1.04,
          showThermal: params.showThermalGlow,
          topLabel: `B2: ${formatPowerW(b2.powerW)}`,
          subLabel: `ΔV₂=${b2.deltaVV.toFixed(1)}V`,
          showLabels: params.showLabels,
        });
        buildIncandescentBulb(root, anim, b3Pos, b3.brightnessNorm, {
          scale: 1.04,
          showThermal: params.showThermalGlow,
          topLabel: params.branch3Closed ? `B3: ${formatPowerW(b3.powerW)}` : 'B3: OFF (0 W)',
          subLabel: params.branch3Closed ? `ΔV₃=${b3.deltaVV.toFixed(1)}V` : 'Open Branch',
          showLabels: params.showLabels,
        });

        if (params.showPowerTowers) {
          buildPowerColumn(root, new THREE.Vector3(4.1, 0, -1.4), b1.powerW, maxBarP, 0xf59e0b, '#fbbf24', 'P₁', params.showLabels);
          buildPowerColumn(root, new THREE.Vector3(4.1, 0, 0.0), b2.powerW, maxBarP, 0x38bdf8, '#38bdf8', 'P₂', params.showLabels);
          buildPowerColumn(root, new THREE.Vector3(4.1, 0, 1.4), b3.powerW, maxBarP, 0x4ade80, '#4ade80', 'P₃', params.showLabels);
        }
      }
    }

    // -----------------------------------------------------------------------
    // MODE 3: Electrical <-> Mechanical Energy Transfer (Boundary Statement)
    // -----------------------------------------------------------------------
    if (params.mode === 'mech_elec_transfer') {
      const m = result.mechElec;
      const isMotor = m.direction === 'motor_hoist';

      // Left electrical endpoint: DC Battery (motor mode) OR Load Bulb (generator mode)
      if (isMotor) {
        buildPowerSupplyBox(
          root,
          new THREE.Vector3(-3.3, 0, 0),
          `DC Source · ε = ${params.motorEmfV.toFixed(1)} V`,
          '#38bdf8',
          params.showLabels,
        );
      } else {
        buildIncandescentBulb(
          root,
          anim,
          new THREE.Vector3(-3.1, 0, 0),
          m.bulbBrightnessNorm,
          {
            scale: 1.24,
            showThermal: params.showThermalGlow,
            topLabel: `Load Bulb: ${formatPowerW(m.powerElectricalUsefulW)}`,
            subLabel: `R_L=${params.generatorLoadROhm}Ω · ΔV=${m.terminalVoltageV.toFixed(1)}V`,
            showLabels: params.showLabels,
          },
        );
      }

      // Center DC Motor / Generator Stator & Spinning Rotor Assembly (x = -0.35)
      const motorX = -0.35;
      const motorBase = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.2, 1.3),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.45 }),
      );
      motorBase.position.set(motorX, 0.1, 0);
      motorBase.castShadow = true;
      root.add(motorBase);

      const thermalRatio = Math.min(1, m.powerThermalW / Math.max(12, m.powerInputW * 0.9));
      const statorMat = new THREE.MeshStandardMaterial({
        color: m.isStalled ? 0x7f1d1d : 0x1d4ed8,
        emissive: m.isStalled ? 0xdc2626 : 0x0ea5e9,
        emissiveIntensity: m.isStalled ? 0.65 : 0.18,
        roughness: 0.38,
        metalness: 0.62,
      });
      const stator = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.15, 28), statorMat);
      stator.rotation.z = Math.PI / 2;
      stator.position.set(motorX, 0.85, 0);
      stator.castShadow = true;
      root.add(stator);

      // Glowing internal copper armature coil band (shows I²R_arm thermal dissipation awareness)
      const coilBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.64, 0.64, 0.34, 28, 1, true),
        new THREE.MeshStandardMaterial({
          color: 0xd97706,
          emissive: 0xf97316,
          emissiveIntensity: params.showThermalGlow ? 0.25 + thermalRatio * 2.4 : 0.15,
          roughness: 0.3,
          metalness: 0.78,
          side: THREE.DoubleSide,
        }),
      );
      coilBand.rotation.z = Math.PI / 2;
      coilBand.position.set(motorX, 0.85, 0);
      root.add(coilBand);

      if (params.showThermalGlow && m.powerThermalW > 0.3) {
        for (let k = 0; k < 3; k++) {
          const tRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.32 + k * 0.06, 0.018, 8, 24),
            new THREE.MeshBasicMaterial({
              color: m.isStalled ? 0xef4444 : 0xf97316,
              transparent: true,
              opacity: 0.4,
              depthWrite: false,
            }),
          );
          tRing.rotation.x = Math.PI / 2;
          tRing.position.set(motorX, 1.5 + k * 0.22, 0);
          root.add(tRing);
          anim.thermalRings.push({
            mesh: tRing,
            baseY: 1.5,
            phase: k / 3,
            intensity: Math.min(1, 0.25 + thermalRatio * 0.9),
          });
        }
      }

      // Spinning shaft + brass winch drum extending toward gantry
      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(motorX + 0.85, 0.85, 0);
      const axle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.72, 16),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.2 }),
      );
      axle.rotation.z = Math.PI / 2;
      rotorGroup.add(axle);

      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.36, 20),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.75, roughness: 0.3 }),
      );
      drum.rotation.z = Math.PI / 2;
      drum.position.x = 0.24;
      rotorGroup.add(drum);

      // Spoke markers on drum so rotation speed & direction are unmistakable
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.62, 0.07),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45 }),
      );
      spoke.position.x = 0.24;
      rotorGroup.add(spoke);
      root.add(rotorGroup);
      anim.rotorGroup = rotorGroup;

      if (params.showLabels) {
        const machineLbl = createLabelSprite(
          isMotor
            ? m.isStalled
              ? 'MOTOR STALLED (v = 0 · 100% Thermal!)'
              : `DC Motor · ε_back = ${m.backOrGenEmfV.toFixed(1)} V`
            : `DC Generator · ε_gen = ${m.backOrGenEmfV.toFixed(1)} V`,
          m.isStalled ? '#f87171' : '#38bdf8',
          'rgba(7,17,34,0.94)',
          0.25,
        );
        machineLbl.position.set(motorX, 2.0, 0);
        root.add(machineLbl);
      }

      // Wires connecting left power source/bulb and motor/generator
      const topWirePts = isMotor
        ? [
            new THREE.Vector3(-2.98, 0.92, -0.22),
            new THREE.Vector3(-2.0, 0.22, -0.95),
            new THREE.Vector3(motorX - 0.55, 0.55, -0.45),
          ]
        : [
            new THREE.Vector3(motorX - 0.55, 0.55, -0.45),
            new THREE.Vector3(-1.95, 0.22, -0.95),
            new THREE.Vector3(-3.1, 0.16, -0.55),
          ];
      const botWirePts = isMotor
        ? [
            new THREE.Vector3(motorX - 0.55, 0.55, 0.45),
            new THREE.Vector3(-2.0, 0.22, 0.95),
            new THREE.Vector3(-2.98, 0.92, 0.22),
          ]
        : [
            new THREE.Vector3(-3.1, 0.16, 0.55),
            new THREE.Vector3(-1.95, 0.22, 0.95),
            new THREE.Vector3(motorX - 0.55, 0.55, 0.45),
          ];
      addWireSegment(root, topWirePts, 0x38bdf8);
      addWireSegment(root, botWirePts, 0x38bdf8);

      if (params.showCurrentFlow) {
        addCarrierStream(root, anim, topWirePts, m.currentA, 0xfbbf24, 7);
        addCarrierStream(root, anim, botWirePts, m.currentA, 0xfbbf24, 7);
      }

      // Overhead Steel Gantry Tower & Pulley Hoist on Right (x = 2.05)
      const gantryX = 2.05;
      const gantryH = 2.95;
      const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.72, roughness: 0.35 });
      for (const gz of [-0.55, 0.55]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, gantryH, 0.14), steelMat);
        post.position.set(gantryX + 0.55, gantryH / 2, gz);
        post.castShadow = true;
        root.add(post);
      }
      const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.15, 1.3), steelMat);
      crossBeam.position.set(gantryX + 0.05, gantryH, 0);
      crossBeam.castShadow = true;
      root.add(crossBeam);

      // Overhead pulley wheel
      const pulleyWheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.26, 0.14, 24),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.22 }),
      );
      pulleyWheel.rotation.x = Math.PI / 2;
      pulleyWheel.position.set(gantryX - 0.22, gantryH - 0.18, 0);
      root.add(pulleyWheel);
      anim.pulleyWheel = pulleyWheel;

      // Diagonal cable from drum to pulley
      addWireSegment(
        root,
        [
          new THREE.Vector3(motorX + 1.09, 1.05, 0),
          new THREE.Vector3(gantryX - 0.22, gantryH - 0.02, 0),
        ],
        0xcbd5e1,
        0.022,
      );

      // Vertical hoist cable (length dynamically animated)
      const cableMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, 1.0, 8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.35 }),
      );
      cableMesh.position.set(gantryX - 0.22, 1.9, 0);
      root.add(cableMesh);
      anim.cableMesh = cableMesh;
      anim.cableTopY = gantryH - 0.2;

      // Hanging Mechanical Mass Block (scales subtly with loadMassKg)
      const massBlock = new THREE.Group();
      massBlock.position.set(gantryX - 0.22, 1.1, 0);
      const boxScale = 0.42 + Math.min(0.32, params.loadMassKg * 0.055);
      const blockMesh = new THREE.Mesh(
        new THREE.BoxGeometry(boxScale, boxScale, boxScale),
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x047857,
          emissiveIntensity: 0.28,
          roughness: 0.3,
          metalness: 0.55,
        }),
      );
      blockMesh.castShadow = true;
      massBlock.add(blockMesh);

      if (params.showLabels) {
        const mLbl = createLabelSprite(
          `m = ${params.loadMassKg.toFixed(1)} kg · v = ${m.speedMs.toFixed(2)} m/s`,
          '#34d399',
          'rgba(7,17,34,0.94)',
          0.23,
        );
        mLbl.position.set(0, 0.58, 0.45);
        massBlock.add(mLbl);
      }
      root.add(massBlock);
      anim.massBlock = massBlock;

      // Set animated velocity & direction
      if (m.isStalled || m.speedMs <= 1e-4) {
        anim.massDirection = 0;
        anim.massSpeedVisual = 0;
        anim.rotorAngularVel = 0;
      } else {
        anim.massDirection = isMotor ? 1 : -1;
        anim.massSpeedVisual = Math.min(0.85, 0.1 + m.speedMs * 0.16);
        anim.rotorAngularVel = (isMotor ? 1 : -1) * Math.min(10, 1.2 + m.speedMs * 2.2);
      }

      // Power Audit Columns on far right
      if (params.showPowerTowers) {
        const refMax = Math.max(30, m.powerInputW * 1.15);
        buildPowerColumn(
          root,
          new THREE.Vector3(3.75, 0, -1.25),
          m.powerInputW,
          refMax,
          0x38bdf8,
          '#38bdf8',
          isMotor ? 'P_elec' : 'P_mech',
          params.showLabels,
        );
        buildPowerColumn(
          root,
          new THREE.Vector3(3.75, 0, 0.0),
          m.powerElectricalUsefulW,
          refMax,
          0x10b981,
          '#34d399',
          isMotor ? 'P_mech' : 'P_bulb',
          params.showLabels,
        );
        buildPowerColumn(
          root,
          new THREE.Vector3(3.75, 0, 1.25),
          m.powerThermalW,
          refMax,
          0xf97316,
          '#fb923c',
          'P_therm',
          params.showLabels,
        );
      }
    }

    // -----------------------------------------------------------------------
    // MODE 4: Real Battery & Maximum Power Transfer (ε, r, R_L)
    // -----------------------------------------------------------------------
    if (params.mode === 'real_battery') {
      const rb = result.realBattery;
      const batX = -2.35;

      // Cutaway translucent real-battery enclosure showing ideal EMF + internal resistor r
      const shell = new THREE.Mesh(
        new THREE.BoxGeometry(2.55, 1.28, 1.45),
        new THREE.MeshPhysicalMaterial({
          color: 0x0ea5e9,
          transparent: true,
          opacity: 0.16,
          roughness: 0.15,
          metalness: 0.1,
        }),
      );
      shell.position.set(batX, 0.64, 0);
      root.add(shell);

      // Base tray inside battery
      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(2.5, 0.12, 1.4),
        new THREE.MeshStandardMaterial({ color: 0x0f1f3a, roughness: 0.45, metalness: 0.45 }),
      );
      tray.position.set(batX, 0.06, 0);
      root.add(tray);

      // Ideal EMF plates on left half of battery enclosure
      const platePos = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.78, 0.72),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.45 }),
      );
      platePos.position.set(batX - 0.62, 0.56, 0);
      root.add(platePos);

      const plateNeg = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.5, 0.52),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.45 }),
      );
      plateNeg.position.set(batX - 0.92, 0.48, 0);
      root.add(plateNeg);

      // Glowing internal resistance coil r on right half of battery enclosure
      const intHeat = Math.min(1, rb.powerInternalW / Math.max(10, rb.maxPossibleLoadPowerW * 1.8));
      const coilPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 36; i++) {
        const t = i / 36;
        const x = batX - 0.2 + t * 1.05;
        const ang = t * Math.PI * 10;
        coilPts.push(new THREE.Vector3(x, 0.56 + Math.sin(ang) * 0.18, Math.cos(ang) * 0.18));
      }
      const rCoil = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 48, 0.042, 10, false),
        new THREE.MeshStandardMaterial({
          color: 0xf97316,
          emissive: 0xef4444,
          emissiveIntensity: params.showThermalGlow ? 0.35 + intHeat * 3.8 : 0.25,
          roughness: 0.25,
          metalness: 0.5,
        }),
      );
      root.add(rCoil);

      if (params.showThermalGlow && rb.powerInternalW > 0.2) {
        for (let k = 0; k < 3; k++) {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.24 + k * 0.05, 0.016, 8, 22),
            new THREE.MeshBasicMaterial({
              color: 0xf97316,
              transparent: true,
              opacity: 0.42,
              depthWrite: false,
            }),
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.set(batX + 0.35, 1.32 + k * 0.2, 0);
          root.add(ring);
          anim.thermalRings.push({
            mesh: ring,
            baseY: 1.32,
            phase: k / 3,
            intensity: Math.min(1, 0.25 + intHeat * 0.9),
          });
        }
      }

      if (params.showLabels) {
        const batLbl = createLabelSprite(
          `Real Battery · ε=${rb.emfV}V, r=${rb.internalROhm}Ω · ΔV_term=${rb.terminalVoltageV.toFixed(1)}V`,
          '#fb923c',
          'rgba(7,17,34,0.94)',
          0.24,
        );
        batLbl.position.set(batX, 1.72, 0);
        root.add(batLbl);
      }

      // External wires looping to load bulb on right (x = 1.75)
      const bulbPos = new THREE.Vector3(1.75, 0, 0);
      const topPath = [
        new THREE.Vector3(batX + 1.25, 0.56, -0.35),
        new THREE.Vector3(batX + 1.25, 0.16, -1.55),
        new THREE.Vector3(bulbPos.x, 0.16, -1.55),
        new THREE.Vector3(bulbPos.x, 0.16, -0.46),
      ];
      const botPath = [
        new THREE.Vector3(bulbPos.x, 0.16, 0.46),
        new THREE.Vector3(bulbPos.x, 0.16, 1.55),
        new THREE.Vector3(batX - 1.25, 0.16, 1.55),
        new THREE.Vector3(batX - 1.25, 0.56, 0.35),
      ];
      addWireSegment(root, topPath, 0x38bdf8);
      addWireSegment(root, botPath, 0x38bdf8);

      if (params.showCurrentFlow) {
        addCarrierStream(
          root,
          anim,
          [
            new THREE.Vector3(batX + 1.25, 0.56, -0.35),
            new THREE.Vector3(batX + 1.25, 0.16, -1.55),
            new THREE.Vector3(bulbPos.x, 0.16, -1.55),
            new THREE.Vector3(bulbPos.x, 0.16, 1.55),
            new THREE.Vector3(batX - 1.25, 0.16, 1.55),
            new THREE.Vector3(batX - 1.25, 0.56, 0.35),
          ],
          rb.currentA,
          0xfbbf24,
          16,
        );
      }

      buildIncandescentBulb(root, anim, bulbPos, rb.bulbBrightnessNorm, {
        scale: 1.28,
        showThermal: params.showThermalGlow,
        topLabel: rb.isMatchedLoad
          ? `PEAK LOAD: ${formatPowerW(rb.powerLoadW)} (R_L = r!)`
          : `Load Bulb: ${formatPowerW(rb.powerLoadW)}`,
        subLabel: `R_L=${rb.loadROhm.toFixed(1)}Ω · η=${rb.efficiencyPct.toFixed(0)}%`,
        showLabels: params.showLabels,
        highlightPeak: rb.isMatchedLoad,
      });

      if (params.showPowerTowers) {
        const refMax = Math.max(15, rb.powerSourceW * 1.05);
        buildPowerColumn(
          root,
          new THREE.Vector3(3.65, 0, -0.95),
          rb.powerLoadW,
          refMax,
          0xf59e0b,
          '#fbbf24',
          'P_load',
          params.showLabels,
        );
        buildPowerColumn(
          root,
          new THREE.Vector3(3.65, 0, 0.95),
          rb.powerInternalW,
          refMax,
          0xef4444,
          '#f87171',
          'P_int (r)',
          params.showLabels,
        );
      }
    }

    animRef.current = anim;
  }, [params, result]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D Electric Power Laboratory Viewport"
    />
  );
}
