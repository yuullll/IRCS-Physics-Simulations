'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  formatOhm,
  type Compound115Params,
  type Compound115Result,
} from '@/lib/physics/compound-dc-11-5';

export interface Compound115ViewportProps {
  params: Compound115Params;
  result: Compound115Result;
  viewMode: '3d' | '2d';
  resetNonce: number;
}

interface CarrierStream {
  points: THREE.Vector3[];
  segmentLengths: number[];
  totalLength: number;
  beads: THREE.Mesh[];
  speed: number;
  phaseOffsets: number[];
}

interface AnimatedObjects {
  streams: CarrierStream[];
  pulseHalos: Array<{ mesh: THREE.Mesh; baseScale: number; pulseAmp: number }>;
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
  scaleH = 0.28,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const fontSize = 26;
  const padX = 18;
  let width = 220;
  const height = 52;
  if (ctx) {
    ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
    width = Math.max(104, Math.ceil(ctx.measureText(text).width + padX * 2));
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
  radius = 0.04,
  emissiveHex = 0x000000,
  emissiveIntensity = 0,
): void {
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: emissiveHex,
    emissiveIntensity,
    roughness: 0.35,
    metalness: 0.72,
  });
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    if (len < 1e-4) continue;
    const geom = new THREE.CylinderGeometry(radius, radius, len, 10);
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.castShadow = true;
    parent.add(mesh);

    const joint = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.18, 10, 10), mat);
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
  if (pts.length < 2 || currentA <= 0.008) return;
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
  const beadGeom = new THREE.SphereGeometry(0.064, 12, 12);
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

  const speed = Math.min(4.8, 0.35 + Math.pow(currentA, 0.72) * 0.92);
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

function buildSupplyBox(
  parent: THREE.Group,
  position: THREE.Vector3,
  title: string,
  accentStr: string,
  showLabels: boolean,
): void {
  const g = new THREE.Group();
  g.position.copy(position);

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.9, 0.84),
    new THREE.MeshStandardMaterial({ color: 0x0f1f3a, roughness: 0.4, metalness: 0.5 }),
  );
  chassis.position.y = 0.45;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  g.add(chassis);

  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.08, 0.88),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.48,
      roughness: 0.25,
    }),
  );
  trim.position.y = 0.89;
  g.add(trim);

  const posPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.078, 0.078, 0.2, 16),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.4, metalness: 0.6 }),
  );
  posPost.position.set(0.32, 0.98, -0.22);
  g.add(posPost);

  const negPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.078, 0.078, 0.2, 16),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.4, metalness: 0.6 }),
  );
  negPost.position.set(0.32, 0.98, 0.22);
  g.add(negPost);

  if (showLabels) {
    const lbl = createLabelSprite(title, accentStr, 'rgba(7, 17, 34, 0.94)', 0.25);
    lbl.position.set(0, 1.38, 0);
    g.add(lbl);
  }

  parent.add(g);
}

function buildResistorUnit(
  parent: THREE.Group,
  position: THREE.Vector3,
  axis: 'x' | 'z',
  resistanceOhm: number,
  currentA: number,
  deltaVV: number,
  options: {
    labelPrefix: string;
    accentColor?: string;
    bodyHex?: number;
    glowPower?: boolean;
    translucent?: boolean;
    showLabels?: boolean;
  },
): void {
  const g = new THREE.Group();
  g.position.copy(position);
  if (axis === 'z') {
    g.rotation.y = Math.PI / 2;
  }

  const thickness = 0.16 + Math.min(0.11, resistanceOhm * 0.004);
  const length = 0.92;
  const opacity = options.translucent ? 0.62 : 1.0;

  // Insulated stand plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.12, 0.56),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.55,
      metalness: 0.25,
      transparent: options.translucent,
      opacity,
    }),
  );
  plinth.position.y = 0.06;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  // End metal terminal brackets
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.85,
    roughness: 0.22,
    transparent: options.translucent,
    opacity,
  });
  for (const sx of [-0.46, 0.46]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(thickness * 1.12, thickness * 1.12, 0.14, 18), capMat);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(sx, 0.34, 0);
    g.add(cap);
  }

  // Ceramic resistor core
  const bodyHex = options.bodyHex ?? 0xca8a04;
  const powerGlow = options.glowPower ? Math.min(1.6, (currentA * deltaVV) / 28) : 0.1;
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(thickness, thickness, length - 0.12, 22),
    new THREE.MeshStandardMaterial({
      color: bodyHex,
      emissive: options.bodyHex ?? 0xf59e0b,
      emissiveIntensity: powerGlow,
      roughness: 0.38,
      metalness: 0.22,
      transparent: options.translucent,
      opacity,
    }),
  );
  core.rotation.z = Math.PI / 2;
  core.position.y = 0.34;
  core.castShadow = true;
  g.add(core);

  // Decorative color-code bands
  const bandColors = [0xef4444, 0x38bdf8, 0xd97706];
  bandColors.forEach((hex, idx) => {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(thickness * 1.03, thickness * 1.03, 0.055, 22),
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.35,
        transparent: options.translucent,
        opacity,
      }),
    );
    band.rotation.z = Math.PI / 2;
    band.position.set(-0.22 + idx * 0.22, 0.34, 0);
    g.add(band);
  });

  if (options.showLabels !== false) {
    const topSprite = createLabelSprite(
      `${options.labelPrefix} = ${formatOhm(resistanceOhm)}`,
      options.accentColor ?? '#fbbf24',
      'rgba(7, 17, 34, 0.94)',
      0.24,
    );
    topSprite.position.set(0, 0.88, 0);
    g.add(topSprite);

    const subSprite = createLabelSprite(
      `I=${currentA.toFixed(2)}A · ΔV=${deltaVV.toFixed(1)}V`,
      '#7dd3fc',
      'rgba(7, 17, 34, 0.9)',
      0.2,
    );
    subSprite.position.set(0, 0.08, 0.44);
    g.add(subSprite);
  }

  parent.add(g);
}

function buildMeterDevice(
  parent: THREE.Group,
  anim: AnimatedObjects,
  position: THREE.Vector3,
  kind: 'ammeter' | 'voltmeter',
  readingText: string,
  subText: string,
  faulted: boolean,
  showLabels: boolean,
): void {
  const g = new THREE.Group();
  g.position.copy(position);
  const accentHex = faulted ? 0xef4444 : kind === 'ammeter' ? 0x10b981 : 0x38bdf8;
  const accentStr = faulted ? '#f87171' : kind === 'ammeter' ? '#34d399' : '#38bdf8';

  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.56, 0.64),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.4,
      metalness: 0.48,
    }),
  );
  housing.position.y = 0.28;
  housing.castShadow = true;
  g.add(housing);

  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.1, 0.68),
    new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: faulted ? 1.15 : 0.42,
      roughness: 0.25,
    }),
  );
  bezel.position.y = 0.54;
  g.add(bezel);

  // Dial glyph cylinder on top
  const dial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.04, 24),
    new THREE.MeshStandardMaterial({
      color: 0x050c1a,
      emissive: accentHex,
      emissiveIntensity: 0.25,
    }),
  );
  dial.position.set(0, 0.58, 0);
  g.add(dial);

  if (faulted) {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.036, 12, 32),
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 1.9,
      }),
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.05;
    g.add(halo);
    anim.pulseHalos.push({ mesh: halo, baseScale: 1.0, pulseAmp: 0.09 });
  }

  if (showLabels) {
    const lbl = createLabelSprite(
      `${kind === 'ammeter' ? 'A' : 'V'}: ${readingText}`,
      accentStr,
      'rgba(7, 17, 34, 0.95)',
      0.24,
    );
    lbl.position.set(0, 0.96, 0);
    g.add(lbl);

    const sub = createLabelSprite(subText, '#cbd5e1', 'rgba(7, 17, 34, 0.9)', 0.19);
    sub.position.set(0, 0.1, 0.5);
    g.add(sub);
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

export function Compound115Viewport({
  params,
  result,
  viewMode,
  resetNonce,
}: Compound115ViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const dynamicRootRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const animRef = useRef<AnimatedObjects>({ streams: [], pulseHalos: [] });
  const isPlayingRef = useRef<boolean>(params.isPlaying);

  useEffect(() => {
    isPlayingRef.current = params.isPlaying;
  }, [params.isPlaying]);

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
    camera.position.set(0, 5.1, 8.6);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 4.5;
    controls.maxDistance = 18.0;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.target.set(0, 0.55, 0);
    controls.update();
    controlsRef.current = controls;

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.75);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.35);
    keyLight.position.set(5, 9, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.camera.left = -7.5;
    keyLight.shadow.camera.right = 7.5;
    keyLight.shadow.camera.top = 7.5;
    keyLight.shadow.camera.bottom = -7.5;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    rimLight.position.set(-6, 5, -5);
    scene.add(rimLight);

    const gridTex = createBenchGridTexture();
    const benchGeom = new THREE.BoxGeometry(12.2, 0.24, 7.2);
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
      new THREE.BoxGeometry(12.32, 0.05, 7.32),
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
    const tempVec = new THREE.Vector3();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (isPlayingRef.current) {
        elapsed += dt;
      }

      const anim = animRef.current;
      for (const stream of anim.streams) {
        const advance = isPlayingRef.current ? (elapsed * stream.speed) / stream.totalLength : 0;
        for (let i = 0; i < stream.beads.length; i++) {
          const u = stream.phaseOffsets[i] + advance;
          samplePolyline(stream.points, stream.segmentLengths, stream.totalLength, u, tempVec);
          stream.beads[i].position.copy(tempVec);
        }
      }

      for (const h of anim.pulseHalos) {
        const s = h.baseScale * (1 + Math.sin(elapsed * 5.2) * h.pulseAmp);
        h.mesh.scale.setScalar(s);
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

  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    if (viewMode === '2d') {
      camera.position.set(0, 11.2, 0.01);
      controls.target.set(0, 0.25, 0);
    } else {
      camera.position.set(0, 5.1, 8.6);
      controls.target.set(0, 0.55, 0);
    }
    controls.update();
  }, [viewMode, resetNonce]);

  useEffect(() => {
    const root = dynamicRootRef.current;
    if (!root) return;

    disposeObjectTree(root);
    root.clear();

    const anim: AnimatedObjects = { streams: [], pulseHalos: [] };

    // -----------------------------------------------------------------------
    // MODE 1: Series vs. Parallel Equivalent Resistance Explorer
    // -----------------------------------------------------------------------
    if (params.mode === 'series_parallel') {
      const sp = result.seriesParallel;
      buildSupplyBox(
        root,
        new THREE.Vector3(-4.05, 0, 0),
        `Ideal Battery · ℰ = ${sp.emfV.toFixed(1)} V`,
        '#38bdf8',
        params.showLabels,
      );

      if (sp.kind === 'series') {
        const xs = sp.count === 3 ? [-1.65, 0.25, 2.15] : [-0.95, 1.35];
        const railZ = -1.15;

        const wireTop = [
          new THREE.Vector3(-3.73, 0.9, -0.22),
          new THREE.Vector3(-3.73, 0.34, railZ),
          new THREE.Vector3(2.9, 0.34, railZ),
          new THREE.Vector3(2.9, 0.34, 1.45),
          new THREE.Vector3(-3.73, 0.34, 1.45),
          new THREE.Vector3(-3.73, 0.9, 0.22),
        ];
        addWireSegment(root, wireTop, 0x38bdf8);

        if (params.showCurrentFlow) {
          addCarrierStream(root, anim, wireTop, sp.totalCurrentA, 0xfbbf24, 18);
        }

        sp.resistors.forEach((r, idx) => {
          buildResistorUnit(root, new THREE.Vector3(xs[idx], 0, railZ), 'x', r.resistanceOhm, r.currentA, r.deltaVV, {
            labelPrefix: r.label,
            accentColor: idx === 0 ? '#fbbf24' : idx === 1 ? '#38bdf8' : '#34d399',
            bodyHex: idx === 0 ? 0xd97706 : idx === 1 ? 0x0284c7 : 0x059669,
            glowPower: true,
            showLabels: params.showLabels,
          });
        });

        if (params.showEquivalentGhost) {
          buildResistorUnit(root, new THREE.Vector3(0.25, 0, 1.45), 'x', sp.rEqOhm, sp.totalCurrentA, sp.emfV, {
            labelPrefix: 'R_eq,s',
            accentColor: '#fde047',
            bodyHex: 0x10b981,
            translucent: true,
            showLabels: params.showLabels,
          });
        }
      } else {
        // Parallel branches across z = -1.75, 0, +1.75 (2 or 3 branches)
        const zs = sp.count === 3 ? [-1.75, 0.0, 1.75] : [-1.25, 1.25];
        const busLeftX = -2.2;
        const busRightX = 1.9;

        addWireSegment(
          root,
          [
            new THREE.Vector3(-3.73, 0.9, -0.22),
            new THREE.Vector3(busLeftX, 0.34, -0.22),
            new THREE.Vector3(busLeftX, 0.34, zs[0]),
            new THREE.Vector3(busLeftX, 0.34, zs[zs.length - 1]),
          ],
          0x38bdf8,
        );
        addWireSegment(
          root,
          [
            new THREE.Vector3(busRightX, 0.34, zs[0]),
            new THREE.Vector3(busRightX, 0.34, zs[zs.length - 1]),
            new THREE.Vector3(busRightX, 0.34, 0.22),
            new THREE.Vector3(2.45, 0.34, 0.22),
            new THREE.Vector3(2.45, 0.34, 2.35),
            new THREE.Vector3(-3.73, 0.34, 2.35),
            new THREE.Vector3(-3.73, 0.9, 0.22),
          ],
          0x38bdf8,
        );

        sp.resistors.forEach((r, idx) => {
          const bz = zs[idx];
          const branchPts = [
            new THREE.Vector3(busLeftX, 0.34, bz),
            new THREE.Vector3(busRightX, 0.34, bz),
          ];
          addWireSegment(root, branchPts, 0x38bdf8);
          if (params.showCurrentFlow) {
            addCarrierStream(
              root,
              anim,
              branchPts,
              r.currentA,
              idx === 0 ? 0xfbbf24 : idx === 1 ? 0x38bdf8 : 0x4ade80,
              8,
            );
          }
          buildResistorUnit(root, new THREE.Vector3(-0.15, 0, bz), 'x', r.resistanceOhm, r.currentA, r.deltaVV, {
            labelPrefix: r.label,
            accentColor: idx === 0 ? '#fbbf24' : idx === 1 ? '#38bdf8' : '#34d399',
            bodyHex: idx === 0 ? 0xd97706 : idx === 1 ? 0x0284c7 : 0x059669,
            glowPower: true,
            showLabels: params.showLabels,
          });
        });

        if (params.showEquivalentGhost) {
          buildResistorUnit(root, new THREE.Vector3(3.75, 0, 0), 'z', sp.rEqOhm, sp.totalCurrentA, sp.emfV, {
            labelPrefix: 'R_eq,p',
            accentColor: '#fde047',
            bodyHex: 0x10b981,
            translucent: true,
            showLabels: params.showLabels,
          });
        }
      }
    }

    // -----------------------------------------------------------------------
    // MODE 2: Stepwise Compound Network Reduction
    // -----------------------------------------------------------------------
    if (params.mode === 'compound_reduction') {
      const c = result.compound;
      buildSupplyBox(
        root,
        new THREE.Vector3(-4.1, 0, 0),
        `ℰ = ${c.emfV.toFixed(1)} V · R_eq = ${c.rEqOhm.toFixed(2)} Ω`,
        '#38bdf8',
        params.showLabels,
      );

      if (c.step === 2) {
        // Collapsed single equivalent resistor circuit
        const loopPts = [
          new THREE.Vector3(-3.78, 0.9, -0.22),
          new THREE.Vector3(-3.78, 0.34, -1.45),
          new THREE.Vector3(1.6, 0.34, -1.45),
          new THREE.Vector3(1.6, 0.34, 1.45),
          new THREE.Vector3(-3.78, 0.34, 1.45),
          new THREE.Vector3(-3.78, 0.9, 0.22),
        ];
        addWireSegment(root, loopPts, 0x10b981);
        if (params.showCurrentFlow) {
          addCarrierStream(root, anim, loopPts, c.totalCurrentA, 0xfbbf24, 16);
        }
        buildResistorUnit(root, new THREE.Vector3(-1.0, 0, -1.45), 'x', c.rEqOhm, c.totalCurrentA, c.emfV, {
          labelPrefix: 'R_eq',
          accentColor: '#4ade80',
          bodyHex: 0x10b981,
          glowPower: true,
          showLabels: params.showLabels,
        });
      } else if (c.topology === 'series_then_parallel') {
        const r1 = c.resistors[0];
        const r2 = c.resistors[1];
        const r3 = c.resistors[2];
        const r4 = c.resistors[3];

        // R1 on top trunk (-1.85, z=-1.55)
        addWireSegment(
          root,
          [
            new THREE.Vector3(-3.78, 0.9, -0.22),
            new THREE.Vector3(-3.78, 0.34, -1.55),
            new THREE.Vector3(-0.3, 0.34, -1.55),
          ],
          0x38bdf8,
        );
        buildResistorUnit(root, new THREE.Vector3(-1.95, 0, -1.55), 'x', r1.resistanceOhm, r1.currentA, r1.deltaVV, {
          labelPrefix: 'R₁',
          accentColor: '#fbbf24',
          bodyHex: 0xd97706,
          showLabels: params.showLabels,
        });

        if (c.step === 0) {
          // Expanded R2 || R3 branches on right
          const parPts2 = [
            new THREE.Vector3(-0.3, 0.34, -1.55),
            new THREE.Vector3(-0.3, 0.34, 1.45),
          ];
          const parPts3 = [
            new THREE.Vector3(-0.3, 0.34, -1.55),
            new THREE.Vector3(2.45, 0.34, -1.55),
            new THREE.Vector3(2.45, 0.34, 1.45),
            new THREE.Vector3(-0.3, 0.34, 1.45),
          ];
          addWireSegment(root, parPts2, 0x38bdf8);
          addWireSegment(root, parPts3, 0x38bdf8);

          buildResistorUnit(root, new THREE.Vector3(-0.3, 0, 0), 'z', r2.resistanceOhm, r2.currentA, r2.deltaVV, {
            labelPrefix: 'R₂',
            accentColor: '#38bdf8',
            bodyHex: 0x0284c7,
            showLabels: params.showLabels,
          });
          buildResistorUnit(root, new THREE.Vector3(2.45, 0, 0), 'z', r3.resistanceOhm, r3.currentA, r3.deltaVV, {
            labelPrefix: 'R₃',
            accentColor: '#34d399',
            bodyHex: 0x059669,
            showLabels: params.showLabels,
          });
          if (params.showCurrentFlow) {
            addCarrierStream(root, anim, parPts2, r2.currentA, 0x38bdf8, 6);
            addCarrierStream(root, anim, parPts3, r3.currentA, 0x4ade80, 10);
          }
        } else {
          // Step 1: R2 || R3 collapsed to single block R_p
          const mergedLeg = [
            new THREE.Vector3(-0.3, 0.34, -1.55),
            new THREE.Vector3(1.1, 0.34, -1.55),
            new THREE.Vector3(1.1, 0.34, 1.45),
            new THREE.Vector3(-0.3, 0.34, 1.45),
          ];
          addWireSegment(root, mergedLeg, 0x10b981);
          buildResistorUnit(
            root,
            new THREE.Vector3(1.1, 0, 0),
            'z',
            c.stage1ValueOhm,
            c.totalCurrentA,
            r2.deltaVV,
            {
              labelPrefix: 'R_p(2∥3)',
              accentColor: '#4ade80',
              bodyHex: 0x10b981,
              glowPower: true,
              showLabels: params.showLabels,
            },
          );
          if (params.showCurrentFlow) {
            addCarrierStream(root, anim, mergedLeg, c.totalCurrentA, 0x4ade80, 10);
          }
        }

        // Return trunk through R4 (-1.95, z=1.45)
        const retPts = [
          new THREE.Vector3(-0.3, 0.34, 1.45),
          new THREE.Vector3(-3.78, 0.34, 1.45),
          new THREE.Vector3(-3.78, 0.9, 0.22),
        ];
        addWireSegment(root, retPts, 0x38bdf8);
        buildResistorUnit(root, new THREE.Vector3(-1.95, 0, 1.45), 'x', r4.resistanceOhm, r4.currentA, r4.deltaVV, {
          labelPrefix: 'R₄',
          accentColor: '#fbbf24',
          bodyHex: 0xd97706,
          showLabels: params.showLabels,
        });
        if (params.showCurrentFlow) {
          addCarrierStream(
            root,
            anim,
            [
              new THREE.Vector3(-3.78, 0.9, -0.22),
              new THREE.Vector3(-3.78, 0.34, -1.55),
              new THREE.Vector3(-0.3, 0.34, -1.55),
            ],
            r1.currentA,
            0xfbbf24,
            8,
          );
          addCarrierStream(root, anim, retPts, r4.currentA, 0xfbbf24, 8);
        }
      } else if (c.topology === 'parallel_of_series') {
        const [r1, r2, r3, r4] = c.resistors;
        const leftBusX = -2.25;
        const rightBusX = 2.65;

        addWireSegment(
          root,
          [
            new THREE.Vector3(-3.78, 0.9, -0.22),
            new THREE.Vector3(leftBusX, 0.34, -1.25),
            new THREE.Vector3(leftBusX, 0.34, 1.25),
          ],
          0x38bdf8,
        );
        addWireSegment(
          root,
          [
            new THREE.Vector3(rightBusX, 0.34, -1.25),
            new THREE.Vector3(rightBusX, 0.34, 1.25),
            new THREE.Vector3(rightBusX, 0.34, 2.25),
            new THREE.Vector3(-3.78, 0.34, 2.25),
            new THREE.Vector3(-3.78, 0.9, 0.22),
          ],
          0x38bdf8,
        );

        const branchA = [new THREE.Vector3(leftBusX, 0.34, -1.25), new THREE.Vector3(rightBusX, 0.34, -1.25)];
        const branchB = [new THREE.Vector3(leftBusX, 0.34, 1.25), new THREE.Vector3(rightBusX, 0.34, 1.25)];
        addWireSegment(root, branchA, c.step === 1 ? 0x10b981 : 0x38bdf8);
        addWireSegment(root, branchB, c.step === 1 ? 0x10b981 : 0x38bdf8);

        if (c.step === 0) {
          buildResistorUnit(root, new THREE.Vector3(-0.7, 0, -1.25), 'x', r1.resistanceOhm, r1.currentA, r1.deltaVV, { labelPrefix: 'R₁', accentColor: '#fbbf24', bodyHex: 0xd97706, showLabels: params.showLabels });
          buildResistorUnit(root, new THREE.Vector3(1.15, 0, -1.25), 'x', r2.resistanceOhm, r2.currentA, r2.deltaVV, { labelPrefix: 'R₂', accentColor: '#fbbf24', bodyHex: 0xd97706, showLabels: params.showLabels });
          buildResistorUnit(root, new THREE.Vector3(-0.7, 0, 1.25), 'x', r3.resistanceOhm, r3.currentA, r3.deltaVV, { labelPrefix: 'R₃', accentColor: '#38bdf8', bodyHex: 0x0284c7, showLabels: params.showLabels });
          buildResistorUnit(root, new THREE.Vector3(1.15, 0, 1.25), 'x', r4.resistanceOhm, r4.currentA, r4.deltaVV, { labelPrefix: 'R₄', accentColor: '#38bdf8', bodyHex: 0x0284c7, showLabels: params.showLabels });
        } else {
          buildResistorUnit(root, new THREE.Vector3(0.2, 0, -1.25), 'x', c.stage1ValueOhm, r1.currentA, c.emfV, { labelPrefix: 'R_A(1+2)', accentColor: '#4ade80', bodyHex: 0x10b981, showLabels: params.showLabels });
          buildResistorUnit(root, new THREE.Vector3(0.2, 0, 1.25), 'x', c.stage1bValueOhm, r3.currentA, c.emfV, { labelPrefix: 'R_B(3+4)', accentColor: '#4ade80', bodyHex: 0x10b981, showLabels: params.showLabels });
        }

        if (params.showCurrentFlow) {
          addCarrierStream(root, anim, branchA, r1.currentA, 0xfbbf24, 9);
          addCarrierStream(root, anim, branchB, r3.currentA, 0x38bdf8, 9);
        }
      } else {
        // nested_ladder: R1 + [R2 || (R3 + R4)]
        const [r1, r2, r3, r4] = c.resistors;
        const jX = -0.35;
        addWireSegment(
          root,
          [
            new THREE.Vector3(-3.78, 0.9, -0.22),
            new THREE.Vector3(-3.78, 0.34, -1.45),
            new THREE.Vector3(jX, 0.34, -1.45),
          ],
          0x38bdf8,
        );
        buildResistorUnit(root, new THREE.Vector3(-2.0, 0, -1.45), 'x', r1.resistanceOhm, r1.currentA, r1.deltaVV, {
          labelPrefix: 'R₁',
          accentColor: '#fbbf24',
          bodyHex: 0xd97706,
          showLabels: params.showLabels,
        });

        const retPts = [
          new THREE.Vector3(jX, 0.34, 1.55),
          new THREE.Vector3(-3.78, 0.34, 1.55),
          new THREE.Vector3(-3.78, 0.9, 0.22),
        ];
        addWireSegment(root, retPts, 0x38bdf8);

        if (c.step === 0) {
          const shuntPts = [new THREE.Vector3(jX, 0.34, -1.45), new THREE.Vector3(jX, 0.34, 1.55)];
          const outerPts = [
            new THREE.Vector3(jX, 0.34, -1.45),
            new THREE.Vector3(2.85, 0.34, -1.45),
            new THREE.Vector3(2.85, 0.34, 1.55),
            new THREE.Vector3(jX, 0.34, 1.55),
          ];
          addWireSegment(root, shuntPts, 0x38bdf8);
          addWireSegment(root, outerPts, 0x38bdf8);
          buildResistorUnit(root, new THREE.Vector3(jX, 0, 0.05), 'z', r2.resistanceOhm, r2.currentA, r2.deltaVV, { labelPrefix: 'R₂', accentColor: '#38bdf8', bodyHex: 0x0284c7, showLabels: params.showLabels });
          buildResistorUnit(root, new THREE.Vector3(1.25, 0, -1.45), 'x', r3.resistanceOhm, r3.currentA, r3.deltaVV, { labelPrefix: 'R₃', accentColor: '#34d399', bodyHex: 0x059669, showLabels: params.showLabels });
          buildResistorUnit(root, new THREE.Vector3(1.25, 0, 1.55), 'x', r4.resistanceOhm, r4.currentA, r4.deltaVV, { labelPrefix: 'R₄', accentColor: '#34d399', bodyHex: 0x059669, showLabels: params.showLabels });
          if (params.showCurrentFlow) {
            addCarrierStream(root, anim, shuntPts, r2.currentA, 0x38bdf8, 6);
            addCarrierStream(root, anim, outerPts, r3.currentA, 0x4ade80, 11);
          }
        } else {
          const mergedOuter = [
            new THREE.Vector3(jX, 0.34, -1.45),
            new THREE.Vector3(1.2, 0.34, -1.45),
            new THREE.Vector3(1.2, 0.34, 1.55),
            new THREE.Vector3(jX, 0.34, 1.55),
          ];
          addWireSegment(root, mergedOuter, 0x10b981);
          buildResistorUnit(root, new THREE.Vector3(1.2, 0, 0.05), 'z', c.stage1ValueOhm, c.totalCurrentA, r2.deltaVV, {
            labelPrefix: 'R_p(2∥34)',
            accentColor: '#4ade80',
            bodyHex: 0x10b981,
            showLabels: params.showLabels,
          });
          if (params.showCurrentFlow) {
            addCarrierStream(root, anim, mergedOuter, c.totalCurrentA, 0x4ade80, 10);
          }
        }
      }

      if (params.showNodePotentials && params.showLabels) {
        const vLbl = createLabelSprite(
          `V_mid = ${c.branchNodeVoltages.vMidUpper.toFixed(1)} V · I_tot = ${c.totalCurrentA.toFixed(2)} A`,
          '#a7f3d0',
          'rgba(7, 17, 34, 0.94)',
          0.22,
        );
        vLbl.position.set(0.35, 1.75, -1.55);
        root.add(vLbl);
      }
    }

    // -----------------------------------------------------------------------
    // MODE 3: Nonideal Battery (ℰ, r) & Resistive Wires (R_wire)
    // -----------------------------------------------------------------------
    if (params.mode === 'nonideal_battery_wires') {
      const bw = result.batteryWire;
      const batX = -2.65;

      // Cutaway translucent real battery enclosure [ideal EMF + internal resistor r]
      const shell = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 1.24, 1.48),
        new THREE.MeshPhysicalMaterial({
          color: 0x0ea5e9,
          transparent: true,
          opacity: 0.16,
          roughness: 0.15,
        }),
      );
      shell.position.set(batX, 0.62, 0);
      root.add(shell);

      const tray = new THREE.Mesh(
        new THREE.BoxGeometry(2.55, 0.12, 1.42),
        new THREE.MeshStandardMaterial({ color: 0x0f1f3a, roughness: 0.45, metalness: 0.45 }),
      );
      tray.position.set(batX, 0.06, 0);
      root.add(tray);

      const posPlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.78, 0.72),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.45 }),
      );
      posPlate.position.set(batX - 0.65, 0.56, 0);
      root.add(posPlate);

      const negPlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.52, 0.52),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.45 }),
      );
      negPlate.position.set(batX - 0.95, 0.48, 0);
      root.add(negPlate);

      // Internal resistance coil r
      const intGlow = Math.min(2.8, bw.internalPowerLossW / 14);
      const coilPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 32; i++) {
        const t = i / 32;
        const ang = t * Math.PI * 10;
        coilPts.push(new THREE.Vector3(batX - 0.25 + t * 1.1, 0.56 + Math.sin(ang) * 0.16, Math.cos(ang) * 0.16));
      }
      const rCoil = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 42, 0.04, 10, false),
        new THREE.MeshStandardMaterial({
          color: bw.internalROhm > 0 ? 0xf97316 : 0x38bdf8,
          emissive: 0xef4444,
          emissiveIntensity: bw.internalROhm > 0 ? 0.35 + intGlow : 0,
          roughness: 0.28,
        }),
      );
      root.add(rCoil);

      if (params.showLabels) {
        const batLbl = createLabelSprite(
          `ΔV_term = ${bw.terminalVoltageV.toFixed(2)} V  (ℰ=${bw.emfV}V − Ir=${bw.internalDropV.toFixed(2)}V)`,
          bw.switchClosed ? '#fb923c' : '#4ade80',
          'rgba(7,17,34,0.95)',
          0.24,
        );
        batLbl.position.set(batX, 1.72, 0);
        root.add(batLbl);
      }

      // Resistive wires: color shifts from cool cyan to glowing amber-red when wire drop is significant
      const wireColor = bw.wireROhm > 0.05 ? (bw.wireNegligible ? 0x0ea5e9 : 0xf97316) : 0x38bdf8;
      const wireEmissive = bw.wireROhm > 0.05 && !bw.wireNegligible ? 0xea580c : 0x000000;
      const wireGlow = bw.switchClosed && !bw.wireNegligible ? Math.min(1.4, bw.wireDropV / 4) : 0;

      // Top wire to switch hinge (x = -0.35, z = -1.45) and onward to load (x = 2.45, z = 0)
      addWireSegment(
        root,
        [
          new THREE.Vector3(batX + 1.25, 0.56, -0.35),
          new THREE.Vector3(batX + 1.25, 0.34, -1.45),
          new THREE.Vector3(-0.35, 0.34, -1.45),
        ],
        wireColor,
        0.045,
        wireEmissive,
        wireGlow,
      );

      // Animated Knife Switch
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.07, 0.09),
        new THREE.MeshStandardMaterial({
          color: bw.switchClosed ? 0x22c55e : 0xf43f5e,
          emissive: bw.switchClosed ? 0x15803d : 0xbe123c,
          emissiveIntensity: 0.65,
        }),
      );
      if (bw.switchClosed) {
        blade.position.set(0.05, 0.36, -1.45);
      } else {
        blade.position.set(-0.04, 0.64, -1.45);
        blade.rotation.z = 0.78;
      }
      root.add(blade);
      if (params.showLabels) {
        const swLbl = createLabelSprite(
          bw.switchClosed ? 'Switch CLOSED' : 'Switch OPEN (I = 0 → ΔV_term = ℰ)',
          bw.switchClosed ? '#4ade80' : '#fb7185',
          'rgba(7,17,34,0.94)',
          0.22,
        );
        swLbl.position.set(0.05, 1.08, -1.45);
        root.add(swLbl);
      }

      addWireSegment(
        root,
        [
          new THREE.Vector3(0.45, 0.34, -1.45),
          new THREE.Vector3(2.45, 0.34, -1.45),
          new THREE.Vector3(2.45, 0.34, 1.45),
          new THREE.Vector3(batX - 1.25, 0.34, 1.45),
          new THREE.Vector3(batX - 1.25, 0.56, 0.35),
        ],
        wireColor,
        0.045,
        wireEmissive,
        wireGlow,
      );

      if (bw.loadROhm > 0.05) {
        buildResistorUnit(root, new THREE.Vector3(2.45, 0, 0), 'z', bw.loadROhm, bw.currentA, bw.loadVoltageV, {
          labelPrefix: 'R_load',
          accentColor: '#fbbf24',
          bodyHex: 0xd97706,
          glowPower: true,
          showLabels: params.showLabels,
        });
      } else if (params.showLabels) {
        const shortLbl = createLabelSprite(
          `DEAD SHORT (R_load = 0 Ω · I = ${bw.currentA.toFixed(1)} A!)`,
          '#f87171',
          'rgba(7,17,34,0.95)',
          0.24,
        );
        shortLbl.position.set(2.45, 0.9, 0);
        root.add(shortLbl);
      }

      if (params.showLabels && bw.wireROhm > 0) {
        const wireLbl = createLabelSprite(
          `R_wire = ${bw.wireROhm.toFixed(2)} Ω · ΔV_wire = ${bw.wireDropV.toFixed(2)} V`,
          bw.wireNegligible ? '#7dd3fc' : '#fb923c',
          'rgba(7,17,34,0.92)',
          0.21,
        );
        wireLbl.position.set(0.05, 0.72, 1.45);
        root.add(wireLbl);
      }

      if (params.showCurrentFlow && bw.switchClosed) {
        addCarrierStream(
          root,
          anim,
          [
            new THREE.Vector3(batX + 1.25, 0.56, -0.35),
            new THREE.Vector3(batX + 1.25, 0.34, -1.45),
            new THREE.Vector3(2.45, 0.34, -1.45),
            new THREE.Vector3(2.45, 0.34, 1.45),
            new THREE.Vector3(batX - 1.25, 0.34, 1.45),
            new THREE.Vector3(batX - 1.25, 0.56, 0.35),
          ],
          bw.currentA,
          0xfbbf24,
          18,
        );
      }
    }

    // -----------------------------------------------------------------------
    // MODE 4: Ammeter & Voltmeter Measurement Lab (LO 11.5.C)
    // -----------------------------------------------------------------------
    if (params.mode === 'meters_lab') {
      const ml = result.meters;
      buildSupplyBox(
        root,
        new THREE.Vector3(-4.0, 0, 0),
        `Ideal Battery · ℰ = ${ml.emfV.toFixed(1)} V`,
        '#38bdf8',
        params.showLabels,
      );

      // Base divider loop: R1 at top (-0.85, z=-1.35) and R2 on right (1.95, z=0)
      const topWire = [
        new THREE.Vector3(-3.68, 0.9, -0.22),
        new THREE.Vector3(-3.68, 0.34, -1.35),
        new THREE.Vector3(1.95, 0.34, -1.35),
        new THREE.Vector3(1.95, 0.34, 1.45),
        new THREE.Vector3(-3.68, 0.34, 1.45),
        new THREE.Vector3(-3.68, 0.9, 0.22),
      ];
      addWireSegment(root, topWire, 0x38bdf8);

      buildResistorUnit(root, new THREE.Vector3(-1.3, 0, -1.35), 'x', ml.r1Ohm, ml.resistor1CurrentA, ml.resistor1CurrentA * ml.r1Ohm, {
        labelPrefix: 'R₁',
        accentColor: '#fbbf24',
        bodyHex: 0xd97706,
        showLabels: params.showLabels,
      });

      buildResistorUnit(root, new THREE.Vector3(1.95, 0, 0), 'z', ml.r2Ohm, ml.resistor2CurrentA, ml.resistor2CurrentA * ml.r2Ohm, {
        labelPrefix: 'R₂ (Target)',
        accentColor: '#38bdf8',
        bodyHex: 0x0284c7,
        showLabels: params.showLabels,
      });

      const aIsFault = ml.wiring === 'ammeter_parallel_fault';
      const vIsFault = ml.wiring === 'voltmeter_series_fault';

      // Ammeter physical position changes with wiring mode!
      if (aIsFault) {
        // Ammeter dangerously wired in parallel across R2 at x = 0.55, z = 0
        const faultBranch = [
          new THREE.Vector3(0.55, 0.34, -1.35),
          new THREE.Vector3(0.55, 0.34, 1.45),
        ];
        addWireSegment(root, faultBranch, 0xef4444);
        buildMeterDevice(
          root,
          anim,
          new THREE.Vector3(0.55, 0, 0),
          'ammeter',
          `${ml.measuredCurrentA.toFixed(2)} A (SHORT!)`,
          `R_A=${ml.effectiveAmmeterROhm.toFixed(2)}Ω in ∥`,
          true,
          params.showLabels,
        );
        if (params.showCurrentFlow) {
          addCarrierStream(root, anim, faultBranch, ml.measuredCurrentA, 0xef4444, 10);
        }
      } else {
        // Ammeter properly in series on top rail at x = 0.5, z = -1.35
        buildMeterDevice(
          root,
          anim,
          new THREE.Vector3(0.5, 0, -1.35),
          'ammeter',
          `${ml.measuredCurrentA.toFixed(2)} A`,
          ml.metersIdeal ? 'Ideal R_A=0Ω' : `R_A=${ml.effectiveAmmeterROhm.toFixed(1)}Ω`,
          false,
          params.showLabels,
        );
      }

      // Voltmeter physical position changes with wiring mode!
      if (vIsFault) {
        // Voltmeter wrongly placed IN SERIES on bottom return rail (x = -0.8, z = 1.45)
        buildMeterDevice(
          root,
          anim,
          new THREE.Vector3(-0.8, 0, 1.45),
          'voltmeter',
          `${ml.measuredV2V.toFixed(2)} V (BLOCKS I!)`,
          ml.metersIdeal ? 'R_V=∞ in Series' : `R_V=${ml.effectiveVoltmeterROhm}Ω in Series`,
          true,
          params.showLabels,
        );
      } else {
        // Voltmeter properly in parallel across R2 at x = 3.55, z = 0
        const vLeads = [
          new THREE.Vector3(1.95, 0.34, -1.35),
          new THREE.Vector3(3.55, 0.34, -1.35),
          new THREE.Vector3(3.55, 0.34, 1.45),
          new THREE.Vector3(1.95, 0.34, 1.45),
        ];
        addWireSegment(root, vLeads, 0x7dd3fc, 0.032);
        buildMeterDevice(
          root,
          anim,
          new THREE.Vector3(3.55, 0, 0),
          'voltmeter',
          `${ml.measuredV2V.toFixed(2)} V`,
          ml.metersIdeal ? 'Ideal R_V=∞' : `R_V=${ml.effectiveVoltmeterROhm}Ω (I_V=${ml.voltmeterBypassCurrentA.toFixed(2)}A)`,
          false,
          params.showLabels,
        );
        if (params.showCurrentFlow && ml.voltmeterBypassCurrentA > 0.01) {
          addCarrierStream(root, anim, vLeads, ml.voltmeterBypassCurrentA, 0x7dd3fc, 9);
        }
      }

      if (params.showCurrentFlow && ml.resistor1CurrentA > 0.01) {
        addCarrierStream(root, anim, topWire, ml.resistor1CurrentA, 0xfbbf24, 16);
      }
    }

    animRef.current = anim;
  }, [params, result]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D Compound Direct Current Circuits Viewport"
    />
  );
}
