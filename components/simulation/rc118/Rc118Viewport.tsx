'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Rc118Params, Rc118Result } from '@/lib/physics/rc-circuits-11-8';

interface Rc118ViewportProps {
  params: Rc118Params;
  result: Rc118Result;
  viewMode: '3d' | '2d';
  resetNonce: number;
}

interface PacketPath {
  start: THREE.Vector3;
  end: THREE.Vector3;
  currentMA: number;
  color: THREE.Color;
}

const _vPos = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function createBenchGridTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0a162c';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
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

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.25);
  return tex;
}

function createLabelSprite(
  text: string,
  borderColor = '#38bdf8',
  bgColor = 'rgba(7, 17, 34, 0.94)',
  scaleY = 0.21,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const font = '700 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.font = font;
  const tw = Math.ceil(ctx.measureText(text).width);
  canvas.width = Math.max(128, tw + 28);
  canvas.height = 44;

  ctx.fillStyle = bgColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(3, 3, canvas.width - 6, canvas.height - 6, 9);
  ctx.fill();
  ctx.stroke();

  ctx.font = font;
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set((canvas.width / canvas.height) * scaleY, scaleY, 1);
  sprite.renderOrder = 25;
  return sprite;
}

function disposeGroup(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
      const mat = (obj as THREE.Mesh).material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => {
          const anyM = m as THREE.MeshBasicMaterial;
          if (anyM.map) anyM.map.dispose();
          m.dispose();
        });
      } else if (mat) {
        const anyM = mat as THREE.MeshBasicMaterial;
        if (anyM.map) anyM.map.dispose();
        mat.dispose();
      }
    });
  }
}

function addWireSegment(
  parent: THREE.Group,
  start: THREE.Vector3,
  end: THREE.Vector3,
  currentMA: number,
  accentHex: string,
  arrowAtFrac = 0.5,
  showArrow = true,
) {
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = dir.length();
  if (len < 1e-4) return;
  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  const quat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.clone().normalize(),
  );

  const mag = Math.abs(currentMA);
  const coreRadius = mag > 0.02 ? 0.032 : 0.022;
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(coreRadius, coreRadius, len, 12),
    new THREE.MeshStandardMaterial({
      color: mag > 0.02 ? new THREE.Color(accentHex) : 0x475569,
      roughness: 0.32,
      metalness: 0.72,
      emissive: mag > 0.02 ? new THREE.Color(accentHex) : new THREE.Color(0x000000),
      emissiveIntensity: mag > 0.02 ? 0.25 : 0,
    }),
  );
  core.position.copy(mid);
  core.quaternion.copy(quat);
  parent.add(core);

  if (mag > 0.04) {
    const sheathR = Math.min(0.11, 0.048 + Math.sqrt(mag) * 0.02);
    const sheath = new THREE.Mesh(
      new THREE.CylinderGeometry(sheathR, sheathR, len, 14),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(accentHex),
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
      }),
    );
    sheath.position.copy(mid);
    sheath.quaternion.copy(quat);
    parent.add(sheath);
  }

  if (showArrow && mag > 0.04) {
    const flowDir = currentMA >= 0 ? dir.clone().normalize() : dir.clone().normalize().negate();
    const arrowPos = new THREE.Vector3().lerpVectors(start, end, arrowAtFrac);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.25, 16),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(accentHex),
        emissive: new THREE.Color(accentHex),
        emissiveIntensity: 0.55,
        roughness: 0.25,
      }),
    );
    cone.position.copy(arrowPos);
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), flowDir);
    parent.add(cone);
  }
}

function buildBatteryCell(
  pos: THREE.Vector3,
  emfV: number,
  label: string,
  accentHex = '#fbbf24',
  active = true,
): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(pos);

  const holder = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.68, 22),
    new THREE.MeshStandardMaterial({
      color: active ? 0x1e293b : 0x0f172a,
      roughness: 0.35,
      metalness: 0.62,
    }),
  );
  holder.add(body);

  const posBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.246, 0.246, 0.16, 22),
    new THREE.MeshStandardMaterial({
      color: active ? new THREE.Color(accentHex) : 0x475569,
      emissive: active ? new THREE.Color(accentHex) : new THREE.Color(0x000000),
      emissiveIntensity: active ? 0.38 : 0,
      roughness: 0.25,
      metalness: 0.5,
    }),
  );
  posBand.position.y = 0.22;
  holder.add(posBand);

  const nub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.1, 16),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.9 }),
  );
  nub.position.y = 0.39;
  holder.add(nub);

  holder.rotation.x = -Math.PI / 2;
  holder.position.y = 0.27;
  g.add(holder);

  const cradle = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.1, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.35 }),
  );
  cradle.position.y = 0.05;
  g.add(cradle);

  const lbl = createLabelSprite(
    active ? `${label} = ${emfV.toFixed(1)}V` : `${label} (Bypassed)`,
    active ? accentHex : '#64748b',
    'rgba(7, 17, 34, 0.94)',
    0.2,
  );
  lbl.position.set(0, 0.74, 0);
  g.add(lbl);

  return g;
}

function buildResistor3D(
  pos: THREE.Vector3,
  rKOhm: number,
  label: string,
  bandHex: string,
  powerMW: number,
  orientation: 'x' | 'z' = 'x',
  labelOffset = new THREE.Vector3(0, 0.6, 0),
): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(pos);

  const heatGlow = Math.min(0.65, powerMW / 45);
  const holder = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.76, 18),
    new THREE.MeshStandardMaterial({
      color: 0xd8c39e,
      emissive: 0xf97316,
      emissiveIntensity: heatGlow,
      roughness: 0.42,
      metalness: 0.12,
    }),
  );
  holder.add(body);

  const capMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.88 });
  const capL = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.156, 0.1, 18), capMat);
  capL.position.y = -0.35;
  const capR = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.156, 0.1, 18), capMat);
  capR.position.y = 0.35;
  holder.add(capL, capR);

  [new THREE.Color(bandHex), new THREE.Color(0x0ea5e9), new THREE.Color(0xf59e0b)].forEach((col, i) => {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.151, 0.151, 0.068, 18),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }),
    );
    band.position.y = -0.16 + i * 0.16;
    holder.add(band);
  });

  if (orientation === 'x') holder.rotation.z = Math.PI / 2;
  else holder.rotation.x = Math.PI / 2;
  holder.position.y = 0.26;
  g.add(holder);

  const lbl = createLabelSprite(label, bandHex, 'rgba(7, 17, 34, 0.94)', 0.195);
  lbl.position.copy(labelOffset);
  g.add(lbl);

  return g;
}

/**
 * Hero 3D Parallel-Plate Capacitor with glass dielectric chamber, dynamic + / - plate charge bars,
 * and inter-plate electric field vectors scaling with live potential difference ΔV_C(t).
 */
function buildCapacitor3D(
  pos: THREE.Vector3,
  labelText: string,
  accentHex: string,
  chargeFill01: number,
  showEField: boolean,
  orientation: 'x' | 'z' = 'z',
  scale = 1.0,
  labelOffset = new THREE.Vector3(0, 1.05, 0),
): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(pos);

  const inner = new THREE.Group();
  inner.scale.setScalar(scale);
  if (orientation === 'x') inner.rotation.y = Math.PI / 2;

  const clampedFill = Math.max(0, Math.min(1, chargeFill01));

  // Insulated laboratory pedestal base
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.1, 0.92),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.4 }),
  );
  base.position.y = 0.05;
  inner.add(base);

  // Brass terminal posts entering top (-Z) and bottom (+Z) plates
  const postMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.85 });
  const postPos = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.22, 14), postMat);
  postPos.position.set(0, 0.18, -0.42);
  const postNeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.22, 14), postMat);
  postNeg.position.set(0, 0.18, 0.42);
  inner.add(postPos, postNeg);

  // Positive Plate (-Z side) & Negative Plate (+Z side), separated clearly for 3/4 and 2D cameras
  const plateGeo = new THREE.BoxGeometry(0.76, 0.52, 0.055);
  const platePos = new THREE.Mesh(
    plateGeo,
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.16 + clampedFill * 0.65,
      roughness: 0.22,
      metalness: 0.78,
    }),
  );
  platePos.position.set(0, 0.38, -0.29);

  const plateNeg = new THREE.Mesh(
    plateGeo,
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.16 + clampedFill * 0.65,
      roughness: 0.22,
      metalness: 0.78,
    }),
  );
  plateNeg.position.set(0, 0.38, 0.29);
  inner.add(platePos, plateNeg);

  // High-contrast top-edge polarity trims (+ rose-red, - cyan-blue) visible from 3/4 & 2D top-down
  const topTrimGeo = new THREE.BoxGeometry(0.76, 0.06, 0.075);
  const posTrim = new THREE.Mesh(
    topTrimGeo,
    new THREE.MeshBasicMaterial({ color: clampedFill > 0.02 ? 0xfb7185 : 0x64748b }),
  );
  posTrim.position.set(0, 0.66, -0.29);
  const negTrim = new THREE.Mesh(
    topTrimGeo,
    new THREE.MeshBasicMaterial({ color: clampedFill > 0.02 ? 0x38bdf8 : 0x64748b }),
  );
  negTrim.position.set(0, 0.66, 0.29);
  inner.add(posTrim, negTrim);

  // Dynamic plate charge glow bars rising proportionally with Q(t) on outer & inner edges
  const barH = Math.max(0.03, clampedFill * 0.46);
  const posBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, barH, 0.035),
    new THREE.MeshBasicMaterial({ color: 0xfb7185 }),
  );
  posBar.position.set(0, 0.14 + barH / 2, -0.335);
  const negBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, barH, 0.035),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  negBar.position.set(0, 0.14 + barH / 2, 0.335);
  if (clampedFill > 0.015) inner.add(posBar, negBar);

  // Translucent dielectric glass chamber between plates (depthWrite: false so E-field arrows shine through)
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.48, 0.48),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentHex),
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: clampedFill * 0.32,
      roughness: 0.15,
      metalness: 0.08,
      transparent: true,
      opacity: 0.16 + clampedFill * 0.16,
      depthWrite: false,
    }),
  );
  glass.position.set(0, 0.38, 0);
  inner.add(glass);

  // Crisp unobstructed electric field arrows pointing from + plate (-Z) to - plate (+Z) along upper gap
  if (showEField && clampedFill > 0.05) {
    const fieldMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.45 + clampedFill * 0.55,
    });
    for (const xOff of [-0.23, 0, 0.23]) {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.32, 8), fieldMat);
      shaft.rotation.x = Math.PI / 2;
      shaft.position.set(xOff, 0.54, -0.04);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.12, 10), fieldMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(xOff, 0.54, 0.16);
      inner.add(shaft, tip);
    }
  }

  g.add(inner);

  const lbl = createLabelSprite(labelText, accentHex, 'rgba(7, 17, 34, 0.95)', 0.2);
  lbl.position.copy(labelOffset);
  g.add(lbl);

  return g;
}

function buildSwitch3D(
  pos: THREE.Vector3,
  closed: boolean,
  labelClosed: string,
  labelOpen: string,
  labelOffset = new THREE.Vector3(0, 0.66, -0.18),
): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(pos);

  const postMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.85 });
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.28, 14), postMat);
  postL.position.set(-0.26, 0.14, 0);
  const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.28, 14), postMat);
  postR.position.set(0.26, 0.14, 0);
  g.add(postL, postR);

  const bladeHolder = new THREE.Group();
  bladeHolder.position.set(-0.26, 0.26, 0);
  bladeHolder.rotation.z = closed ? 0 : 0.75;
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.04, 0.07),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.9 }),
  );
  blade.position.x = 0.27;
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.16, 12),
    new THREE.MeshStandardMaterial({ color: closed ? 0x10b981 : 0xf43f5e, roughness: 0.4 }),
  );
  handle.position.set(0.52, 0.08, 0);
  bladeHolder.add(blade, handle);
  g.add(bladeHolder);

  const lbl = createLabelSprite(
    closed ? labelClosed : labelOpen,
    closed ? '#34d399' : '#fb7185',
    'rgba(7, 17, 34, 0.94)',
    0.19,
  );
  lbl.position.copy(labelOffset);
  g.add(lbl);

  return g;
}

function buildJunctionPost(pos: THREE.Vector3, accentHex: string): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(pos);
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.19, 0.18, 20),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.3, metalness: 0.85 }),
  );
  ring.position.y = 0.09;
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 18, 18),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentHex),
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: 0.75,
    }),
  );
  orb.position.y = 0.26;
  g.add(ring, orb);
  return g;
}

export function Rc118Viewport({
  params,
  result,
  viewMode,
  resetNonce,
}: Rc118ViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ params, result, viewMode });
  const rebuildRef = useRef<(() => void) | null>(null);
  const resetCamRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    stateRef.current = { params, result, viewMode };
    if (rebuildRef.current) rebuildRef.current();
  }, [params, result, viewMode]);

  useEffect(() => {
    if (resetCamRef.current) resetCamRef.current();
  }, [resetNonce, viewMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 1200, container.clientHeight || 800);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#060d1b');
    scene.fog = new THREE.Fog('#060d1b', 22, 42);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const width = container.clientWidth || 1200;
    const height = container.clientHeight || 800;
    const aspect = width / height;

    const perspCam = new THREE.PerspectiveCamera(38, aspect, 0.1, 80);
    const orthoHalfH = 4.65;
    const orthoCam = new THREE.OrthographicCamera(
      -orthoHalfH * aspect,
      orthoHalfH * aspect,
      orthoHalfH,
      -orthoHalfH,
      0.1,
      80,
    );

    const defaultTarget = new THREE.Vector3(0.22, 0.45, 0.05);
    const resetCamera = () => {
      perspCam.position.set(0.22, 6.4, 11.9);
      perspCam.lookAt(defaultTarget);
      orthoCam.position.set(0.22, 15.0, 0.01);
      orthoCam.up.set(0, 0, -1);
      orthoCam.lookAt(new THREE.Vector3(0.22, 0, 0));
      controls.target.copy(defaultTarget);
      controls.update();
    };

    const controls = new OrbitControls(perspCam, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minDistance = 5.2;
    controls.maxDistance = 19.5;
    resetCamera();
    resetCamRef.current = resetCamera;

    // 3-Point Studio Lighting
    scene.add(new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.95));
    const keyLight = new THREE.DirectionalLight(0xfff1db, 1.55);
    keyLight.position.set(5.5, 10.0, 6.5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.72);
    rimLight.position.set(-7, 5.5, -5.5);
    scene.add(rimLight);

    // Benchtop Circuit Platform
    const benchTex = createBenchGridTexture();
    benchTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 0.24, 5.0),
      new THREE.MeshStandardMaterial({ map: benchTex, roughness: 0.62, metalness: 0.22 }),
    );
    bench.position.set(0, -0.12, 0);
    scene.add(bench);

    const benchEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(8.84, 0.26, 5.04)),
      new THREE.LineBasicMaterial({ color: 0x1e3a5f }),
    );
    benchEdges.position.set(0, -0.12, 0);
    scene.add(benchEdges);

    const apparatusGroup = new THREE.Group();
    scene.add(apparatusGroup);

    // Animated charge packets InstancedMesh
    const MAX_PACKETS = 120;
    const packetGeo = new THREE.SphereGeometry(0.068, 12, 12);
    const packetMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.85,
      roughness: 0.18,
    });
    const packetMesh = new THREE.InstancedMesh(packetGeo, packetMat, MAX_PACKETS);
    packetMesh.count = 0;
    packetMesh.frustumCulled = false;
    scene.add(packetMesh);

    let packetPaths: PacketPath[] = [];
    let frameNeeded = true;
    let simTime = 0;

    const updatePacketsAndRender = () => {
      const { params: p, viewMode: vm } = stateRef.current;
      if (!p.showChargeFlow || packetPaths.length === 0) {
        packetMesh.count = 0;
      } else {
        let idx = 0;
        for (const path of packetPaths) {
          const mag = Math.abs(path.currentMA);
          if (mag < 0.03) continue;
          const len = path.start.distanceTo(path.end);
          const countForPath = Math.max(2, Math.min(12, Math.round(len * 1.35)));
          const speed = Math.min(2.6, Math.max(0.18, 0.2 + mag * 0.45));
          const from = path.currentMA >= 0 ? path.start : path.end;
          const to = path.currentMA >= 0 ? path.end : path.start;
          for (let j = 0; j < countForPath && idx < MAX_PACKETS; j++) {
            const phase = (j / countForPath + (simTime * speed) / Math.max(0.6, len)) % 1;
            _vPos.lerpVectors(from, to, phase);
            _dummy.position.copy(_vPos);
            const s = 0.82 + Math.min(0.42, Math.sqrt(mag) * 0.18);
            _dummy.scale.setScalar(s);
            _dummy.updateMatrix();
            packetMesh.setMatrixAt(idx, _dummy.matrix);
            packetMesh.setColorAt(idx, path.color);
            idx++;
          }
        }
        packetMesh.count = idx;
        packetMesh.instanceMatrix.needsUpdate = true;
        if (packetMesh.instanceColor) packetMesh.instanceColor.needsUpdate = true;
      }

      controls.update();
      renderer.render(scene, vm === '2d' ? orthoCam : perspCam);
    };

    const rebuildScene = () => {
      disposeGroup(apparatusGroup);
      packetPaths = [];
      const { params: p, result: r } = stateRef.current;
      const yW = 0.26;

      // ======================================================================
      // MODE 1 & MODE 2: SINGLE-LOOP RC CHARGING / DISCHARGING BENCH
      // ======================================================================
      if (p.mode === 'rc_charging' || p.mode === 'rc_discharging') {
        const isCharging = p.mode === 'rc_charging';
        const st = isCharging ? r.charging : r.discharging;

        const xL = -2.45;
        const xSw = -1.05;
        const xR = 2.25;
        const zT = -1.25;
        const zB = 1.25;

        const pBL = new THREE.Vector3(xL, yW, zB);
        const pTL = new THREE.Vector3(xL, yW, zT);
        const pSwT = new THREE.Vector3(xSw, yW, zT);
        const pSwB = new THREE.Vector3(xSw, yW, zB);
        const pTR = new THREE.Vector3(xR, yW, zT);
        const pBR = new THREE.Vector3(xR, yW, zB);

        const signedI = isCharging ? st.iMA : -st.iMA;
        const colFlow = isCharging ? '#38bdf8' : '#34d399';

        // Left battery loop (active in charging, disconnected in discharging)
        addWireSegment(apparatusGroup, pBL, pTL, isCharging ? st.iMA : 0, '#fbbf24', 0.25, false);
        addWireSegment(apparatusGroup, pTL, pSwT, isCharging ? st.iMA : 0, '#fbbf24', 0.45, isCharging);
        addWireSegment(apparatusGroup, pSwB, pBL, isCharging ? st.iMA : 0, '#fbbf24', 0.5, isCharging);

        // Discharge bypass vertical rail at xSw (active in discharging)
        addWireSegment(apparatusGroup, pSwT, pSwB, isCharging ? 0 : st.iMA, '#34d399', 0.5, !isCharging);

        // Main RC loop (top resistor R, right hero capacitor C, bottom return)
        addWireSegment(apparatusGroup, pSwT, pTR, signedI, colFlow, 0.25, true);
        addWireSegment(apparatusGroup, pTR, pBR, signedI, colFlow, 0.14, false);
        addWireSegment(apparatusGroup, pBR, pSwB, signedI, colFlow, 0.5, true);

        // Components
        apparatusGroup.add(buildBatteryCell(new THREE.Vector3(xL, 0, 0), st.emfV, 'ε', '#fbbf24', isCharging));
        apparatusGroup.add(
          buildSwitch3D(
            new THREE.Vector3(xSw, 0, zT),
            isCharging,
            'S: CHARGE',
            'S: DISCHARGE',
            new THREE.Vector3(-0.15, 0.72, -0.34),
          ),
        );
        apparatusGroup.add(
          buildResistor3D(
            new THREE.Vector3(0.65, 0, zT),
            st.rKOhm,
            `R = ${st.rKOhm.toFixed(1)}kΩ · ΔV_R = ${st.vrV.toFixed(2)}V`,
            '#fb7185',
            st.pResMW,
            'x',
            new THREE.Vector3(0.05, 0.68, -0.34),
          ),
        );

        const fill01 = st.vcV / Math.max(0.1, st.emfV);
        apparatusGroup.add(
          buildCapacitor3D(
            new THREE.Vector3(xR, 0, 0),
            `C = ${st.cUF}μF · ΔV_C = ${st.vcV.toFixed(2)}V`,
            '#38bdf8',
            fill01,
            p.showEField,
            'z',
            1.15,
            new THREE.Vector3(-0.1, 1.24, -0.15),
          ),
        );

        // Loop time-regime banner near bottom center
        const statusBanner = createLabelSprite(
          `t = ${st.tS.toFixed(2)}s (${st.tOverTau.toFixed(2)}τ) · I = ${st.iMA.toFixed(2)}mA · Q = ${st.qMC.toFixed(2)}mC`,
          isCharging ? '#38bdf8' : '#34d399',
          'rgba(7, 17, 34, 0.95)',
          0.205,
        );
        statusBanner.position.set(0.35, 0.52, 1.88);
        apparatusGroup.add(statusBanner);

        const pCol = new THREE.Color(colFlow);
        if (isCharging) {
          packetPaths.push(
            { start: pBL, end: pTL, currentMA: st.iMA, color: new THREE.Color('#fde047') },
            { start: pTL, end: pSwT, currentMA: st.iMA, color: new THREE.Color('#fde047') },
            { start: pSwT, end: pTR, currentMA: st.iMA, color: pCol },
            { start: pBR, end: pSwB, currentMA: st.iMA, color: pCol },
            { start: pSwB, end: pBL, currentMA: st.iMA, color: new THREE.Color('#fde047') },
          );
        } else {
          // Discharging loop: C top plate -> left through R -> down discharge rail -> bottom return to C
          packetPaths.push(
            { start: pTR, end: pSwT, currentMA: st.iMA, color: pCol },
            { start: pSwT, end: pSwB, currentMA: st.iMA, color: pCol },
            { start: pSwB, end: pBR, currentMA: st.iMA, color: pCol },
          );
        }
      }

      // ======================================================================
      // MODE 3: EQUIVALENT CAPACITANCE NETWORKS (SERIES, PARALLEL, MIXED)
      // ======================================================================
      else if (p.mode === 'cap_networks') {
        const net = r.network;
        const xBat = -2.85;
        const zTop = -1.3;
        const zBot = 1.45;
        const pBatBot = new THREE.Vector3(xBat, yW, zBot);
        const pBatTop = new THREE.Vector3(xBat, yW, zTop);

        apparatusGroup.add(buildBatteryCell(new THREE.Vector3(xBat, 0, 0.08), net.emfV, 'ε', '#fbbf24', true));
        addWireSegment(apparatusGroup, pBatBot, pBatTop, net.iTrunkMA, '#fbbf24', 0.25, false);

        if (net.topology === 'series') {
          const pRightT = new THREE.Vector3(2.65, yW, zTop);
          const pRightB = new THREE.Vector3(2.65, yW, zBot);
          addWireSegment(apparatusGroup, pBatTop, pRightT, net.iTrunkMA, '#38bdf8', 0.14, true);
          addWireSegment(apparatusGroup, pRightT, pRightB, net.iTrunkMA, '#38bdf8', 0.5, true);
          addWireSegment(apparatusGroup, pRightB, pBatBot, net.iTrunkMA, '#38bdf8', 0.5, true);

          // Series R on left top, then C1, C2, C3 inline across the bottom/front bench
          apparatusGroup.add(
            buildResistor3D(
              new THREE.Vector3(-1.35, 0, zTop),
              net.rKOhm,
              `R = ${net.rKOhm.toFixed(1)}kΩ`,
              '#fbbf24',
              net.iTrunkMA * net.iTrunkMA * net.rKOhm,
              'x',
              new THREE.Vector3(0, 0.68, -0.28),
            ),
          );

          const xPositions = [-1.25, 0.45, 2.05];
          const maxQ = Math.max(0.1, (net.cEqUF * net.emfV) / 1000);
          net.elements.forEach((el, idx) => {
            // Identical charge bar height across all 3 series capacitors!
            const fill01 = el.qMC / maxQ;
            apparatusGroup.add(
              buildCapacitor3D(
                new THREE.Vector3(xPositions[idx], 0, zBot),
                `${el.label} (${el.cUF}μF) · ${el.vcV.toFixed(1)}V`,
                el.accentHex,
                fill01,
                p.showEField,
                'x',
                0.86,
                new THREE.Vector3(0, idx === 1 ? 1.15 : 0.94, idx === 1 ? -0.45 : -0.18),
              ),
            );
          });

          const banner = createLabelSprite(
            `Series: C_eq = ${net.cEqUF.toFixed(1)}μF < min(${net.minIndividualCUF}μF) · Q₁=Q₂=Q₃ = ${net.qTotalMC.toFixed(2)}mC`,
            '#38bdf8',
            'rgba(7, 17, 34, 0.95)',
            0.195,
          );
          banner.position.set(0.35, 0.44, 2.26);
          apparatusGroup.add(banner);

          packetPaths.push(
            { start: pBatTop, end: pRightT, currentMA: net.iTrunkMA, color: new THREE.Color('#38bdf8') },
            { start: pRightT, end: pRightB, currentMA: net.iTrunkMA, color: new THREE.Color('#38bdf8') },
          );
        } else if (net.topology === 'parallel') {
          const xBusL = -0.85;
          const xBusR = 2.35;
          const pTopL = new THREE.Vector3(xBusL, yW, zTop);
          const pTopR = new THREE.Vector3(xBusR, yW, zTop);
          const pBotL = new THREE.Vector3(xBusL, yW, zBot);
          const pBotR = new THREE.Vector3(xBusR, yW, zBot);

          addWireSegment(apparatusGroup, pBatTop, pTopL, net.iTrunkMA, '#fbbf24', 0.25, true);
          addWireSegment(apparatusGroup, pTopL, pTopR, net.iTrunkMA, '#38bdf8', 0.5, false);
          addWireSegment(apparatusGroup, pBotR, pBotL, net.iTrunkMA, '#38bdf8', 0.5, false);
          addWireSegment(apparatusGroup, pBotL, pBatBot, net.iTrunkMA, '#fbbf24', 0.5, true);

          apparatusGroup.add(
            buildResistor3D(
              new THREE.Vector3(-1.82, 0, zTop),
              net.rKOhm,
              `R = ${net.rKOhm.toFixed(1)}kΩ`,
              '#fbbf24',
              net.iTrunkMA * net.iTrunkMA * net.rKOhm,
              'x',
              new THREE.Vector3(0, 0.66, -0.25),
            ),
          );

          const xBranches = [-0.55, 0.9, 2.35];
          net.elements.forEach((el, idx) => {
            const xb = xBranches[idx];
            addWireSegment(
              apparatusGroup,
              new THREE.Vector3(xb, yW, zTop),
              new THREE.Vector3(xb, yW, zBot),
              net.iTrunkMA * (el.cUF / net.cEqUF),
              el.accentHex,
              0.15,
              true,
            );
            const fill01 = el.vcV / Math.max(0.1, net.emfV);
            apparatusGroup.add(
              buildCapacitor3D(
                new THREE.Vector3(xb, 0, 0.08),
                `${el.label} (${el.cUF}μF) · ${el.qMC.toFixed(1)}mC`,
                el.accentHex,
                fill01,
                p.showEField,
                'z',
                0.86,
                new THREE.Vector3(0, idx === 1 ? 1.24 : 0.96, idx === 1 ? -0.35 : 0.48),
              ),
            );
          });

          const banner = createLabelSprite(
            `Parallel: C_eq = ΣC_i = ${net.cEqUF.toFixed(0)}μF · Shared ΔV = ${net.elements[0].vcV.toFixed(2)}V`,
            '#34d399',
            'rgba(7, 17, 34, 0.95)',
            0.2,
          );
          banner.position.set(0.85, 0.52, 1.98);
          apparatusGroup.add(banner);

          packetPaths.push(
            { start: pBatTop, end: pTopL, currentMA: net.iTrunkMA, color: new THREE.Color('#fde047') },
            { start: pBotL, end: pBatBot, currentMA: net.iTrunkMA, color: new THREE.Color('#fde047') },
          );
        } else {
          // Mixed: C1 in series on top rail, feeding parallel pair C2 || C3 on right
          const xSplit = 0.75;
          const xRight = 2.35;
          const pSplitT = new THREE.Vector3(xSplit, yW, zTop);
          const pRightT = new THREE.Vector3(xRight, yW, zTop);
          const pSplitB = new THREE.Vector3(xSplit, yW, zBot);
          const pRightB = new THREE.Vector3(xRight, yW, zBot);

          addWireSegment(apparatusGroup, pBatTop, pSplitT, net.iTrunkMA, '#fb7185', 0.16, true);
          addWireSegment(apparatusGroup, pSplitT, pRightT, net.iTrunkMA * 0.6, '#34d399', 0.5, false);
          addWireSegment(apparatusGroup, pSplitT, pSplitB, net.iTrunkMA * 0.4, '#a78bfa', 0.15, true);
          addWireSegment(apparatusGroup, pRightT, pRightB, net.iTrunkMA * 0.6, '#34d399', 0.15, true);
          addWireSegment(apparatusGroup, pRightB, pSplitB, net.iTrunkMA * 0.6, '#34d399', 0.5, false);
          addWireSegment(apparatusGroup, pSplitB, pBatBot, net.iTrunkMA, '#fbbf24', 0.5, true);

          apparatusGroup.add(
            buildResistor3D(
              new THREE.Vector3(-1.82, 0, zTop),
              net.rKOhm,
              `R = ${net.rKOhm.toFixed(1)}kΩ`,
              '#fbbf24',
              net.iTrunkMA * net.iTrunkMA * net.rKOhm,
              'x',
              new THREE.Vector3(0, 0.66, -0.25),
            ),
          );

          const [e1, e2, e3] = net.elements;
          apparatusGroup.add(
            buildCapacitor3D(
              new THREE.Vector3(-0.45, 0, zTop),
              `C₁ (${e1.cUF}μF) · ${e1.vcV.toFixed(1)}V`,
              e1.accentHex,
              e1.vcV / Math.max(0.1, net.emfV),
              p.showEField,
              'x',
              0.84,
              new THREE.Vector3(0, 1.06, -0.35),
            ),
          );
          apparatusGroup.add(
            buildCapacitor3D(
              new THREE.Vector3(xSplit, 0, 0.1),
              `C₂ (${e2.cUF}μF) · ${e2.vcV.toFixed(1)}V`,
              e2.accentHex,
              e2.vcV / Math.max(0.1, net.emfV),
              p.showEField,
              'z',
              0.84,
              new THREE.Vector3(-0.18, 1.08, 0.35),
            ),
          );
          apparatusGroup.add(
            buildCapacitor3D(
              new THREE.Vector3(xRight, 0, 0.1),
              `C₃ (${e3.cUF}μF) · ${e3.vcV.toFixed(1)}V`,
              e3.accentHex,
              e3.vcV / Math.max(0.1, net.emfV),
              p.showEField,
              'z',
              0.84,
              new THREE.Vector3(0.15, 1.08, 0.35),
            ),
          );

          const banner = createLabelSprite(
            `Mixed: C_eq = ${net.cEqUF.toFixed(1)}μF · Q₁ (${e1.qMC.toFixed(2)}) = Q₂ + Q₃`,
            '#a78bfa',
            'rgba(7, 17, 34, 0.95)',
            0.2,
          );
          banner.position.set(0.35, 0.52, 1.98);
          apparatusGroup.add(banner);

          packetPaths.push(
            { start: pBatTop, end: pSplitT, currentMA: net.iTrunkMA, color: new THREE.Color('#fb7185') },
            { start: pSplitB, end: pBatBot, currentMA: net.iTrunkMA, color: new THREE.Color('#fde047') },
          );
        }
      }

      // ======================================================================
      // MODE 4: MULTI-BRANCH COMPOUND RC CIRCUIT (R1 IN SERIES WITH R2 || C)
      // ======================================================================
      else {
        const cp = r.compound;
        const xL = -2.65;
        const xM = 0.05;
        const xR = 2.45;
        const zT = -1.25;
        const zB = 1.25;

        const pBL = new THREE.Vector3(xL, yW, zB);
        const pTL = new THREE.Vector3(xL, yW, zT);
        const pTM = new THREE.Vector3(xM, yW, zT);
        const pBM = new THREE.Vector3(xM, yW, zB);
        const pTR = new THREE.Vector3(xR, yW, zT);
        const pBR = new THREE.Vector3(xR, yW, zB);

        // Left battery + R1 trunk (active when S1 closed)
        addWireSegment(apparatusGroup, pBL, pTL, cp.i1MA, '#fbbf24', 0.25, false);
        addWireSegment(apparatusGroup, pTL, pTM, cp.i1MA, '#fb7185', 0.22, cp.batteryConnected);
        addWireSegment(apparatusGroup, pBM, pBL, cp.i1MA, '#fbbf24', 0.5, cp.batteryConnected);

        // Middle parallel branch R2
        addWireSegment(apparatusGroup, pTM, pBM, cp.i2MA, '#a78bfa', 0.84, true);

        // Right capacitor branch C
        addWireSegment(apparatusGroup, pTM, pTR, cp.icMA, '#38bdf8', 0.5, true);
        addWireSegment(apparatusGroup, pTR, pBR, cp.icMA, '#38bdf8', 0.14, false);
        addWireSegment(apparatusGroup, pBR, pBM, cp.icMA, '#38bdf8', 0.5, true);

        // Junction nodes A & B
        apparatusGroup.add(buildJunctionPost(new THREE.Vector3(xM, 0, zT), '#38bdf8'));
        apparatusGroup.add(buildJunctionPost(new THREE.Vector3(xM, 0, zB), '#fbbf24'));

        // Components
        apparatusGroup.add(buildBatteryCell(new THREE.Vector3(xL, 0, 0), cp.emfV, 'ε', '#fbbf24', cp.batteryConnected));
        apparatusGroup.add(
          buildSwitch3D(
            new THREE.Vector3(-2.02, 0, zT),
            cp.batteryConnected,
            'S₁ Closed',
            'S₁ Open',
            new THREE.Vector3(-0.1, 0.72, -0.34),
          ),
        );
        apparatusGroup.add(
          buildResistor3D(
            new THREE.Vector3(-0.92, 0, zT),
            cp.r1KOhm,
            `R₁ = ${cp.r1KOhm.toFixed(1)}kΩ · I₁ = ${cp.i1MA.toFixed(2)}mA`,
            '#fb7185',
            cp.i1MA * cp.i1MA * cp.r1KOhm,
            'x',
            new THREE.Vector3(0.05, 0.98, -0.45),
          ),
        );
        apparatusGroup.add(
          buildResistor3D(
            new THREE.Vector3(xM, 0, -0.05),
            cp.r2KOhm,
            `R₂ = ${cp.r2KOhm.toFixed(1)}kΩ · I₂ = ${cp.i2MA.toFixed(2)}mA`,
            '#a78bfa',
            cp.i2MA * cp.i2MA * cp.r2KOhm,
            'z',
            new THREE.Vector3(-0.08, 0.66, 0.34),
          ),
        );

        const fill01 = cp.vcV / Math.max(0.1, cp.emfV);
        apparatusGroup.add(
          buildCapacitor3D(
            new THREE.Vector3(xR, 0, 0),
            `C = ${cp.cUF}μF · ΔV_C = ${cp.vcV.toFixed(2)}V`,
            '#38bdf8',
            fill01,
            p.showEField,
            'z',
            1.1,
            new THREE.Vector3(-0.08, 1.24, -0.18),
          ),
        );

        const statusBanner = createLabelSprite(
          `${cp.regimeLabel} · I_C = ${cp.icMA >= 0 ? '+' : '−'}${Math.abs(cp.icMA).toFixed(2)}mA · V_∞ = ${cp.vcSteadyV.toFixed(2)}V`,
          cp.batteryConnected ? '#38bdf8' : '#34d399',
          'rgba(7, 17, 34, 0.95)',
          0.2,
        );
        statusBanner.position.set(0.15, 0.52, 1.88);
        apparatusGroup.add(statusBanner);

        packetPaths.push(
          { start: pBL, end: pTL, currentMA: cp.i1MA, color: new THREE.Color('#fde047') },
          { start: pTL, end: pTM, currentMA: cp.i1MA, color: new THREE.Color('#fb7185') },
          { start: pBM, end: pBL, currentMA: cp.i1MA, color: new THREE.Color('#fde047') },
          { start: pTM, end: pBM, currentMA: cp.i2MA, color: new THREE.Color('#c4b5fd') },
          { start: pTM, end: pTR, currentMA: cp.icMA, color: new THREE.Color('#38bdf8') },
          { start: pBR, end: pBM, currentMA: cp.icMA, color: new THREE.Color('#38bdf8') },
        );
      }

      frameNeeded = true;
      updatePacketsAndRender();
    };

    rebuildRef.current = rebuildScene;
    rebuildScene();

    controls.addEventListener('change', () => {
      frameNeeded = true;
    });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 1200;
      const h = container.clientHeight || 800;
      const a = w / h;
      perspCam.aspect = a;
      perspCam.updateProjectionMatrix();
      orthoCam.left = -orthoHalfH * a;
      orthoCam.right = orthoHalfH * a;
      orthoCam.top = orthoHalfH;
      orthoCam.bottom = -orthoHalfH;
      orthoCam.updateProjectionMatrix();
      renderer.setSize(w, h);
      frameNeeded = true;
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let lastTs = performance.now();
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl2 = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl2.fenceSync ? gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl2.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl2.getSyncParameter ? gl2.getSyncParameter(sync, gl2.SYNC_STATUS) : gl2.SIGNALED;
        if (st === gl2.UNSIGNALED) {
          rafId = window.setTimeout(poll, 5);
        } else {
          if (sync && gl2.deleteSync) gl2.deleteSync(sync);
          rafId = window.setTimeout(cb, 85);
        }
      };
      rafId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const { params: p } = stateRef.current;
      if (p.showChargeFlow && packetPaths.some((path) => Math.abs(path.currentMA) > 0.03)) {
        simTime += dt;
        frameNeeded = true;
      }

      if (frameNeeded) {
        frameNeeded = false;
        updatePacketsAndRender();
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(rafId);
      window.removeEventListener('resize', onResize);
      unregisterSceneCamera();
      controls.dispose();
      disposeGroup(apparatusGroup);
      packetGeo.dispose();
      packetMat.dispose();
      benchTex.dispose();
      renderer.dispose();
    };
  }, []);

  return <div ref={containerRef} className="w-full h-full" data-testid="rc118-viewport" />;
}
