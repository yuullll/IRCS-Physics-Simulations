'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Potential33Evaluation,
  Potential33Mode,
  Potential33Params,
  clamp33,
  evaluatePotentialCurve33,
} from '@/lib/physics/potential-energy-3-3';

interface Potential33ViewportProps {
  params: Potential33Params;
  evaluation: Potential33Evaluation;
  viewMode: '3d' | '2d';
}

interface BadgeRig {
  sprite: THREE.Sprite;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  lastKey: string;
}

interface ArrowRig {
  group: THREE.Group;
  shaft: THREE.Mesh;
  head: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  badge: BadgeRig;
}

interface PillarRig {
  group: THREE.Group;
  column: THREE.Mesh;
  cap: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  badge: BadgeRig;
}

const UP_VEC = new THREE.Vector3(0, 1, 0);

function detectSoftwareGl(): boolean {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    let isSw = false;
    if (dbg) {
      const rendererStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
      isSw = /SwiftShader|llvmpipe|Software|Mesa OffScreen/i.test(rendererStr);
    }
    const lose = gl.getExtension('WEBGL_lose_context');
    lose?.loseContext();
    return isSw;
  } catch {
    return false;
  }
}

function drawBadgeCanvas(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  text: string,
  borderColor: string,
  textColor = '#f8fafc',
  bgColor = 'rgba(4, 16, 13, 0.94)',
) {
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const r = 16;
  ctx.beginPath();
  ctx.moveTo(r + 4, 6);
  ctx.lineTo(w - r - 4, 6);
  ctx.quadraticCurveTo(w - 4, 6, w - 4, r + 6);
  ctx.lineTo(w - 4, h - r - 6);
  ctx.quadraticCurveTo(w - 4, h - 6, w - r - 4, h - 6);
  ctx.lineTo(r + 4, h - 6);
  ctx.quadraticCurveTo(4, h - 6, 4, h - r - 6);
  ctx.lineTo(4, r + 6);
  ctx.quadraticCurveTo(4, 6, r + 4, 6);
  ctx.closePath();

  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  // Auto-fit font size so long labels never clip rounded border edges
  let fontSize = 23;
  ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  while (ctx.measureText(text).width > w - 34 && fontSize > 13) {
    fontSize -= 1;
    ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  }
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 1);
}

function createBadgeRig(
  initialText: string,
  borderColor: string,
  textColor = '#f8fafc',
  scaleX = 1.56,
  scaleY = 0.32,
): BadgeRig {
  const canvas = document.createElement('canvas');
  canvas.width = 440;
  canvas.height = 82;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  drawBadgeCanvas(ctx, canvas, initialText, borderColor, textColor);
  tex.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleX, scaleY, 1);
  sprite.renderOrder = 32;
  return { sprite, canvas, ctx, tex, lastKey: `${initialText}|${borderColor}` };
}

function updateBadgeRig(
  rig: BadgeRig,
  text: string,
  borderColor: string,
  textColor = '#f8fafc',
) {
  const key = `${text}|${borderColor}|${textColor}`;
  if (rig.lastKey === key) return;
  drawBadgeCanvas(rig.ctx, rig.canvas, text, borderColor, textColor);
  rig.tex.needsUpdate = true;
  rig.lastKey = key;
}

function createArrowRig(
  colorHex: number,
  borderCss: string,
  textCss: string,
  initialLabel: string,
  radiusScale = 1,
): ArrowRig {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.2,
  });

  const shaftGeo = new THREE.CylinderGeometry(
    0.038 * radiusScale,
    0.038 * radiusScale,
    1,
    12,
  );
  shaftGeo.translate(0, 0.5, 0);
  const shaft = new THREE.Mesh(shaftGeo, mat);

  const headGeo = new THREE.ConeGeometry(0.11 * radiusScale, 0.24 * radiusScale, 14);
  headGeo.translate(0, 0.12 * radiusScale, 0);
  const head = new THREE.Mesh(headGeo, mat);

  const badge = createBadgeRig(initialLabel, borderCss, textCss, 1.48, 0.3);
  group.add(shaft, head, badge.sprite);
  return { group, shaft, head, mat, badge };
}

function updateArrowRig(
  rig: ArrowRig,
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  visible: boolean,
  labelText: string,
  borderCss: string,
  textCss: string,
  labelOffset: THREE.Vector3,
  colorHex?: number,
) {
  rig.group.visible = visible && length > 0.08 && dir.lengthSq() > 1e-8;
  if (!rig.group.visible) return;

  if (colorHex !== undefined) {
    rig.mat.color.setHex(colorHex);
    rig.mat.emissive.setHex(colorHex);
  }

  const clampedLen = clamp33(length, 0.28, 2.35);
  const shaftLen = Math.max(0.06, clampedLen - 0.22);

  rig.group.position.copy(origin);
  const unitDir = dir.clone().normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(UP_VEC, unitDir);

  rig.shaft.quaternion.copy(quat);
  rig.shaft.scale.set(1, shaftLen, 1);

  rig.head.quaternion.copy(quat);
  rig.head.position.copy(unitDir).multiplyScalar(shaftLen);

  rig.badge.sprite.position
    .copy(unitDir)
    .multiplyScalar(clampedLen + 0.28)
    .add(labelOffset);
  updateBadgeRig(rig.badge, labelText, borderCss, textCss);
}

function createPillarRig(
  colorHex: number,
  borderCss: string,
  textCss: string,
  initialLabel: string,
  width = 0.34,
): PillarRig {
  const group = new THREE.Group();

  const plinthGeo = new THREE.BoxGeometry(width + 0.14, 0.08, width + 0.14);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x0f2720,
    roughness: 0.72,
    metalness: 0.2,
  });
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.position.y = 0.04;

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.25,
    roughness: 0.3,
    metalness: 0.22,
  });

  const colGeo = new THREE.BoxGeometry(width, 1, width);
  colGeo.translate(0, 0.5, 0);
  const column = new THREE.Mesh(colGeo, mat);
  column.position.y = 0.08;

  const capGeo = new THREE.BoxGeometry(width + 0.06, 0.05, width + 0.06);
  const cap = new THREE.Mesh(capGeo, mat);

  const badge = createBadgeRig(initialLabel, borderCss, textCss, 1.38, 0.28);
  group.add(plinth, column, cap, badge.sprite);

  return { group, column, cap, mat, badge };
}

function updatePillarRig(
  rig: PillarRig,
  height: number,
  label: string,
  borderCss: string,
  textCss: string,
  visible: boolean,
  colorHex?: number,
) {
  rig.group.visible = visible;
  if (!visible) return;

  if (colorHex !== undefined) {
    rig.mat.color.setHex(colorHex);
    rig.mat.emissive.setHex(colorHex);
  }

  const clampedH = clamp33(Math.abs(height), 0.06, 2.35);
  rig.column.scale.set(1, clampedH, 1);
  rig.cap.position.y = 0.08 + clampedH + 0.025;
  rig.badge.sprite.position.set(0, 0.08 + clampedH + 0.34, 0);
  updateBadgeRig(rig.badge, label, borderCss, textCss);
}

function createLabFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#05120f';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle brushed laboratory grid tile
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 510, 510);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  return tex;
}

function createPlanetTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#0f4c5c');
  grad.addColorStop(0.25, '#0b5d7a');
  grad.addColorStop(0.5, '#0c4a6e');
  grad.addColorStop(0.75, '#0b5d7a');
  grad.addColorStop(1, '#164e63');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Stylized landmass patches
  ctx.fillStyle = '#15803d';
  const blobs = [
    [95, 92, 52, 28],
    [140, 122, 34, 22],
    [250, 80, 68, 30],
    [290, 138, 46, 34],
    [410, 108, 56, 26],
    [430, 166, 36, 18],
  ];
  for (const [cx, cy, rx, ry] of blobs) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // Polar ice caps
  ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
  ctx.fillRect(0, 0, 512, 16);
  ctx.fillRect(0, 240, 512, 16);

  // Latitude bands
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.22)';
  ctx.lineWidth = 1.5;
  for (let y = 32; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildHelixSpringGeometry(
  topY: number,
  bottomY: number,
  coils = 10,
  radius = 0.22,
): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const totalLen = Math.max(0.35, topY - bottomY);
  const segs = coils * 14;
  pts.push(new THREE.Vector3(0, topY, 0));
  pts.push(new THREE.Vector3(0, topY - 0.08, 0));

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const angle = t * coils * Math.PI * 2;
    const y = topY - 0.1 - t * Math.max(0.15, totalLen - 0.2);
    pts.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
  }

  pts.push(new THREE.Vector3(0, bottomY + 0.08, 0));
  pts.push(new THREE.Vector3(0, bottomY, 0));
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 110, 0.032, 8, false);
}

function buildCompositeMarble(): THREE.Group {
  const group = new THREE.Group();
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 24, 20),
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.72,
      roughness: 0.18,
    }),
  );
  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.255, 0.024, 10, 28),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.4,
    }),
  );
  ring1.rotation.x = Math.PI / 2;

  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.255, 0.018, 10, 28),
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.35,
    }),
  );
  ring2.rotation.y = Math.PI / 2;

  const coreCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.52, 12),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.55,
      metalness: 0.5,
    }),
  );
  coreCap.rotation.x = Math.PI / 2;

  group.add(sphere, ring1, ring2, coreCap);
  return group;
}

function buildCompositeProbe(): THREE.Group {
  const group = new THREE.Group();
  // Octagonal spacecraft bus
  const bus = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.2, 0.26, 8),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.65,
      roughness: 0.28,
    }),
  );
  // Twin solar wings
  const wingGeo = new THREE.BoxGeometry(0.46, 0.025, 0.22);
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.4,
    roughness: 0.22,
    metalness: 0.5,
  });
  const wingL = new THREE.Mesh(wingGeo, wingMat);
  wingL.position.x = -0.4;
  const wingR = new THREE.Mesh(wingGeo, wingMat);
  wingR.position.x = 0.4;

  // High-gain antenna dish
  const dish = new THREE.Mesh(
    new THREE.ConeGeometry(0.13, 0.09, 16, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.35,
      metalness: 0.6,
      side: THREE.DoubleSide,
    }),
  );
  dish.position.y = 0.19;
  dish.rotation.x = Math.PI;

  // Thruster nozzle
  const nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.09, 0.11, 12),
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.6,
      metalness: 0.7,
    }),
  );
  nozzle.position.y = -0.17;

  group.add(bus, wingL, wingR, dish, nozzle);
  return group;
}

function buildCompositeCelestialMass(coreHex: number, ringHex: number): THREE.Group {
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 24, 20),
    new THREE.MeshStandardMaterial({
      color: coreHex,
      emissive: coreHex,
      emissiveIntensity: 0.18,
      roughness: 0.38,
      metalness: 0.32,
    }),
  );
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.025, 10, 32),
    new THREE.MeshStandardMaterial({
      color: ringHex,
      emissive: ringHex,
      emissiveIntensity: 0.45,
      roughness: 0.24,
      metalness: 0.5,
    }),
  );
  collar.rotation.x = Math.PI * 0.38;

  const polePin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.78, 10),
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.5,
      metalness: 0.65,
    }),
  );

  group.add(core, collar, polePin);
  return group;
}

export const Potential33Viewport: React.FC<Potential33ViewportProps> = ({
  params,
  evaluation,
  viewMode,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const latestParamsRef = useRef(params);
  const latestEvalRef = useRef(evaluation);
  const latestViewRef = useRef(viewMode);
  const updateSceneRef = useRef<(() => void) | null>(null);
  const prevModeRef = useRef<Potential33Mode>(params.mode);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSw = detectSoftwareGl();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040c0a');
    scene.fog = new THREE.FogExp2('#040c0a', 0.0155);

    const width = container.clientWidth || 1280;
    const height = container.clientHeight || 720;
    const aspect = width / height;

    const perspCam = new THREE.PerspectiveCamera(40, aspect, 0.1, 140);
    perspCam.position.set(0, 3.6, 10.8);

    const orthoFrustum = 6.6;
    const orthoCam = new THREE.OrthographicCamera(
      (-orthoFrustum * aspect) / 2,
      (orthoFrustum * aspect) / 2,
      orthoFrustum / 2,
      -orthoFrustum / 2,
      0.1,
      120,
    );
    orthoCam.position.set(0, 2.05, 16);
    orthoCam.lookAt(0, 2.05, 0);

    let activeCamera: THREE.Camera = latestViewRef.current === '2d' ? orthoCam : perspCam;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSw,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSw;
    if (!isSw) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // PBR Environment reflections (kept on both GPU and software GL for rich metallics)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    // Warm key + cool hemisphere + subtle emerald rim lighting
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x062018, 0.92);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.55);
    keyLight.position.set(6.5, 10.5, 7.5);
    if (!isSw) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 28;
      keyLight.shadow.camera.left = -7;
      keyLight.shadow.camera.right = 7;
      keyLight.shadow.camera.top = 7;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x34d399, 0.72);
    rimLight.position.set(-7, 4.5, -5.5);
    scene.add(rimLight);

    // OrbitControls for 3D camera
    const controls = new OrbitControls(perspCam, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = !isSw;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 1.9, 0);
    controls.minDistance = 5.5;
    controls.maxDistance = 21;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();

    // Ground plane with procedural laboratory grid texture
    const floorTex = createLabFloorTexture();
    floorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      color: 0xffffff,
      roughness: 0.84,
      metalness: 0.14,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = !isSw;
    scene.add(floor);

    // Subtle glowing center laboratory calibration mat (offset Y >= 0.02 to prevent Z-fighting)
    const matRing = new THREE.Mesh(
      new THREE.RingGeometry(3.4, 3.48, 64),
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
      }),
    );
    matRing.rotation.x = -Math.PI / 2;
    matRing.position.y = 0.022;
    scene.add(matRing);

    // =========================================================================
    // MODE 1 GROUP: 1D Potential Energy Landscape U(x), F_x = -dU/dx & Equilibrium
    // =========================================================================
    const wellGroup = new THREE.Group();
    scene.add(wellGroup);

    // Dynamic track curve rails + translucent energy curtain
    const wellTrackMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.55,
    });
    const wellRailMesh = new THREE.Mesh(new THREE.BufferGeometry(), wellTrackMat);
    const wellCurtainMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x047857,
      emissiveIntensity: 0.2,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      roughness: 0.5,
      depthWrite: false,
    });
    const wellCurtainMesh = new THREE.Mesh(new THREE.BufferGeometry(), wellCurtainMat);

    // Base X-axis calibration rail
    const xAxisBar = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.09, 0.38),
      new THREE.MeshStandardMaterial({ color: 0x0f241f, roughness: 0.72, metalness: 0.25 }),
    );
    xAxisBar.position.set(0, 0.06, 0);
    wellGroup.add(xAxisBar, wellCurtainMesh, wellRailMesh);

    // Endstop bumpers at x = ±2.65 world units
    const bumperGeo = new THREE.BoxGeometry(0.14, 0.42, 0.44);
    const bumperMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.5 });
    const leftBumper = new THREE.Mesh(bumperGeo, bumperMat);
    leftBumper.position.set(-2.72, 0.22, 0);
    const rightBumper = new THREE.Mesh(bumperGeo, bumperMat);
    rightBumper.position.set(2.72, 0.22, 0);
    wellGroup.add(leftBumper, rightBumper);

    // Total Mechanical Energy E horizontal laser beam + badge
    const mechEnergyBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 5.4, 10),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.75,
        roughness: 0.2,
      }),
    );
    mechEnergyBar.rotation.z = Math.PI / 2;
    const mechEnergyBadge = createBadgeRig('E = 5.8 J', '#38bdf8', '#e0f2fe', 1.32, 0.26);
    wellGroup.add(mechEnergyBar, mechEnergyBadge.sprite);

    // Composite sliding marble + contact shadow
    const marble = buildCompositeMarble();
    const marbleShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.28, 24),
      new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    );
    marbleShadow.rotation.x = -Math.PI / 2;
    marbleShadow.position.y = 0.025;
    wellGroup.add(marble, marbleShadow);

    // Slope tangent bar showing dU/dx
    const tangentBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 1.35, 10),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.55,
        roughness: 0.25,
      }),
    );
    tangentBar.rotation.z = Math.PI / 2;
    const tangentBadge = createBadgeRig('dU/dx = 0.0', '#f59e0b', '#fef3c7', 1.44, 0.27);
    wellGroup.add(tangentBar, tangentBadge.sprite);

    // Force arrow F_x = -dU/dx
    const wellForceArrow = createArrowRig(0xf43f5e, '#f43f5e', '#ffe4e6', 'F_x = 0.0 N', 1.0);
    wellGroup.add(wellForceArrow.group);

    // Up to 3 reusable equilibrium pin markers
    const eqPins: Array<{
      group: THREE.Group;
      stem: THREE.Mesh;
      beacon: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
      badge: BadgeRig;
    }> = [];
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 0.55,
        roughness: 0.25,
      });
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 8), mat);
      stem.geometry.translate(0, 0.5, 0);
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), mat);
      const badge = createBadgeRig('STABLE', '#10b981', '#d1fae5', 1.24, 0.25);
      g.add(stem, beacon, badge.sprite);
      wellGroup.add(g);
      eqPins.push({ group: g, stem, beacon, mat, badge });
    }

    // 3 Energy pillars behind the track (cleanly spaced so nothing overlaps peak/slope)
    const wellPillarU = createPillarRig(0x10b981, '#10b981', '#d1fae5', 'U = 0 J', 0.32);
    wellPillarU.group.position.set(-1.68, 0, -2.85);
    wellPillarU.badge.sprite.scale.set(1.16, 0.24, 1);
    const wellPillarK = createPillarRig(0x38bdf8, '#38bdf8', '#e0f2fe', 'K = 0 J', 0.32);
    wellPillarK.group.position.set(0.0, 0, -2.85);
    wellPillarK.badge.sprite.scale.set(1.16, 0.24, 1);
    const wellPillarE = createPillarRig(0xf59e0b, '#f59e0b', '#fef3c7', 'E = 0 J', 0.32);
    wellPillarE.group.position.set(1.68, 0, -2.85);
    wellPillarE.badge.sprite.scale.set(1.16, 0.24, 1);
    wellGroup.add(wellPillarU.group, wellPillarK.group, wellPillarE.group);

    let lastWellCurveKey = '';

    // =========================================================================
    // MODE 2 GROUP: Reference Zero (U=0), Ideal Spring U_s & Near-Surface Delta U_g
    // =========================================================================
    const springRefGroup = new THREE.Group();
    scene.add(springRefGroup);

    // Composite calibration gantry frame (centered at x = -0.75)
    const gantryGroup = new THREE.Group();
    gantryGroup.position.set(-0.75, 0, 0);
    const gantryMetal = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.42,
      metalness: 0.65,
    });
    const gantryBase = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 1.3), gantryMetal);
    gantryBase.position.y = 0.08;
    const gantryColL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 4.45, 14), gantryMetal);
    gantryColL.position.set(-0.92, 2.3, 0);
    const gantryColR = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 4.45, 14), gantryMetal);
    gantryColR.position.set(0.92, 2.3, 0);
    const gantryTop = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.16, 0.38), gantryMetal);
    gantryTop.position.set(0, 4.54, 0);
    const springMount = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.14, 16),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.25 }),
    );
    springMount.position.set(0, 4.4, 0);
    gantryGroup.add(gantryBase, gantryColL, gantryColR, gantryTop, springMount);
    springRefGroup.add(gantryGroup);

    // Dynamic helical spring
    const springMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.32,
      roughness: 0.26,
      metalness: 0.68,
    });
    const springMesh = new THREE.Mesh(buildHelixSpringGeometry(4.32, 2.6), springMat);
    springMesh.position.x = -0.75;
    springRefGroup.add(springMesh);

    // Composite suspended mass block (5-part THREE.Group)
    const refBlock = new THREE.Group();
    const blockBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.54, 0.56),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x065f46,
        emissiveIntensity: 0.22,
        roughness: 0.32,
        metalness: 0.4,
      }),
    );
    const blockRim = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.1, 0.6),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.72 }),
    );
    blockRim.position.y = 0.23;
    const blockEye = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.025, 10, 20),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.7 }),
    );
    blockEye.position.y = 0.34;
    const blockBadge = createBadgeRig('m = 2.5 kg', '#10b981', '#d1fae5', 1.32, 0.26);
    blockBadge.sprite.position.set(0, 0, 0.42);
    refBlock.add(blockBody, blockRim, blockEye, blockBadge.sprite);
    springRefGroup.add(refBlock);

    // Glowing observer U_g = 0 Reference Datum Plane
    const datumGroup = new THREE.Group();
    const datumPlane = new THREE.Mesh(
      new THREE.BoxGeometry(2.75, 0.04, 1.55),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.65,
        transparent: true,
        opacity: 0.36,
        roughness: 0.18,
      }),
    );
    const datumEdge = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.055, 0.055),
      new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.9,
      }),
    );
    datumEdge.position.z = 0.77;
    const datumBadge = createBadgeRig('U_g = 0 Datum (y₀)', '#38bdf8', '#e0f2fe', 1.8, 0.28);
    datumBadge.sprite.position.set(0, 0.22, 0.85);
    datumGroup.position.x = -0.75;
    datumGroup.add(datumPlane, datumEdge, datumBadge.sprite);
    springRefGroup.add(datumGroup);

    // Start height y_1 reference marker ring
    const startHeightMarker = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.024, 10, 28),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.85,
      }),
    );
    startHeightMarker.rotation.x = Math.PI / 2;
    startHeightMarker.position.x = -0.75;
    const startHeightBadge = createBadgeRig('y₁ = 1.2 m', '#f59e0b', '#fef3c7', 1.22, 0.24);
    springRefGroup.add(startHeightMarker, startHeightBadge.sprite);

    // Force arrows (Gravity F_g and Spring F_s)
    const refGravArrow = createArrowRig(0xf43f5e, '#f43f5e', '#ffe4e6', 'F_g', 0.92);
    const refSpringArrow = createArrowRig(0x38bdf8, '#38bdf8', '#e0f2fe', 'F_s', 0.92);
    springRefGroup.add(refGravArrow.group, refSpringArrow.group);

    // System boundary status badge (3.3.A.1)
    const sysBoundaryBadge = createBadgeRig('SYSTEM: Block+Spring+Earth', '#10b981', '#d1fae5', 2.32, 0.29);
    sysBoundaryBadge.sprite.position.set(-0.75, 4.92, 0);
    springRefGroup.add(sysBoundaryBadge.sprite);

    // 3 Energy pillars to the right of the gantry (x = 1.05, 1.85, 2.65, z = -0.4)
    const refPillarUg = createPillarRig(0x10b981, '#10b981', '#d1fae5', 'U_g', 0.34);
    refPillarUg.group.position.set(1.05, 0, -0.35);
    const refPillarDeltaUg = createPillarRig(0xf59e0b, '#f59e0b', '#fef3c7', 'ΔU_g', 0.34);
    refPillarDeltaUg.group.position.set(1.85, 0, -0.35);
    const refPillarUs = createPillarRig(0x38bdf8, '#38bdf8', '#e0f2fe', 'U_s', 0.34);
    refPillarUs.group.position.set(2.65, 0, -0.35);
    springRefGroup.add(refPillarUg.group, refPillarDeltaUg.group, refPillarUs.group);

    let lastSpringLenKey = '';

    // =========================================================================
    // MODE 3 GROUP: Universal Gravitation U_g = -GMm/r vs Near-Surface mgh
    // =========================================================================
    const univGroup = new THREE.Group();
    scene.add(univGroup);

    // Sculpted 3D hyperbolic gravity well funnel (-1/r) grounded at y = 0.05
    const funnelPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      const rad = 0.58 + t * 2.55;
      const y = 2.05 - 1.15 / rad; // approaches y = 2.05 (U=0 asymptote) outward, dips deep near center
      funnelPts.push(new THREE.Vector2(rad, Math.max(0.08, y)));
    }
    const funnelGeo = new THREE.LatheGeometry(funnelPts, 40);
    const funnelMesh = new THREE.Mesh(
      funnelGeo,
      new THREE.MeshStandardMaterial({
        color: 0x0d9488,
        emissive: 0x0f766e,
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.32,
        wireframe: false,
        side: THREE.DoubleSide,
        roughness: 0.4,
      }),
    );
    const funnelWire = new THREE.Mesh(
      funnelGeo,
      new THREE.MeshBasicMaterial({
        color: 0x2dd4bf,
        wireframe: true,
        transparent: true,
        opacity: 0.22,
      }),
    );
    funnelMesh.position.set(-0.95, 0, -0.2);
    funnelWire.position.set(-0.95, 0, -0.2);
    univGroup.add(funnelMesh, funnelWire);

    // U(∞) = 0 asymptote ring at top of funnel
    const asympRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.05, 0.022, 10, 48),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.65,
      }),
    );
    asympRing.rotation.x = Math.PI / 2;
    asympRing.position.set(-0.95, 2.05, -0.2);
    const asympBadge = createBadgeRig('U_g(∞) = 0', '#38bdf8', '#e0f2fe', 1.28, 0.25);
    asympBadge.sprite.position.set(-2.45, 2.36, -0.2);
    univGroup.add(asympRing, asympBadge.sprite);

    // Composite Planet Group
    const planetGroup = new THREE.Group();
    planetGroup.position.set(-0.95, 2.45, -0.2);
    const planetTex = createPlanetTexture();
    const planetCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.72, 32, 24),
      new THREE.MeshStandardMaterial({
        map: planetTex,
        color: 0xffffff,
        roughness: 0.62,
        metalness: 0.1,
      }),
    );
    const planetAtmo = new THREE.Mesh(
      new THREE.SphereGeometry(0.8, 28, 20),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.22,
        roughness: 0.2,
      }),
    );
    const planetEqRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.018, 10, 40),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.5,
      }),
    );
    planetEqRing.rotation.x = Math.PI / 2;
    const planetBadge = createBadgeRig('Planet M, R', '#38bdf8', '#e0f2fe', 1.45, 0.26);
    planetBadge.sprite.position.set(0, 1.15, 0);
    planetGroup.add(planetCore, planetAtmo, planetEqRing, planetBadge.sprite);
    univGroup.add(planetGroup);

    // Composite Spacecraft Probe + radial tether line + depth drop line into funnel
    const probe = buildCompositeProbe();
    const probeBadge = createBadgeRig('r = 1.65 R', '#f59e0b', '#fef3c7', 1.36, 0.26);
    univGroup.add(probe, probeBadge.sprite);

    const radialLineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(1, 0, 0),
    ]);
    const radialLine = new THREE.Line(
      radialLineGeo,
      new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.78 }),
    );
    univGroup.add(radialLine);

    const univForceArrow = createArrowRig(0xf43f5e, '#f43f5e', '#ffe4e6', 'F_g', 0.95);
    univGroup.add(univForceArrow.group);

    // Comparison pillars on right: Exact ΔU vs Near-Surface mgh
    const univPillarExact = createPillarRig(0x10b981, '#10b981', '#d1fae5', 'ΔU Exact', 0.38);
    univPillarExact.group.position.set(1.65, 0, -0.6);
    const univPillarApprox = createPillarRig(0xf43f5e, '#f43f5e', '#ffe4e6', 'mgh Approx', 0.38);
    univPillarApprox.group.position.set(2.5, 0, -0.6);
    univGroup.add(univPillarExact.group, univPillarApprox.group);

    // =========================================================================
    // MODE 4 GROUP: 3-Body Pairwise Potential Energy System (3.3.A.8)
    // =========================================================================
    const pairsGroup = new THREE.Group();
    scene.add(pairsGroup);

    const mass1Mesh = buildCompositeCelestialMass(0x10b981, 0x6ee7b7);
    const mass2Mesh = buildCompositeCelestialMass(0x38bdf8, 0x7dd3fc);
    const mass3Mesh = buildCompositeCelestialMass(0xf59e0b, 0xfde68a);
    const mass1Badge = createBadgeRig('m₁', '#10b981', '#d1fae5', 1.12, 0.25);
    const mass2Badge = createBadgeRig('m₂', '#38bdf8', '#e0f2fe', 1.12, 0.25);
    const mass3Badge = createBadgeRig('m₃', '#f59e0b', '#fef3c7', 1.12, 0.25);
    pairsGroup.add(
      mass1Mesh,
      mass2Mesh,
      mass3Mesh,
      mass1Badge.sprite,
      mass2Badge.sprite,
      mass3Badge.sprite,
    );

    // 3 Pairwise glowing interaction conduits (cylinders scaled between pairs)
    const createPairBond = (colorHex: number, borderCss: string, textCss: string, label: string) => {
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.65,
        roughness: 0.2,
      });
      const cylGeo = new THREE.CylinderGeometry(0.032, 0.032, 1, 10);
      const mesh = new THREE.Mesh(cylGeo, mat);
      const badge = createBadgeRig(label, borderCss, textCss, 1.46, 0.26);
      pairsGroup.add(mesh, badge.sprite);
      return { mesh, badge };
    };

    const bond12 = createPairBond(0x34d399, '#34d399', '#d1fae5', 'U₁₂');
    const bond13 = createPairBond(0xfbbf24, '#fbbf24', '#fef3c7', 'U₁₃');
    const bond23 = createPairBond(0x38bdf8, '#38bdf8', '#e0f2fe', 'U₂₃');

    // Net gravitational force arrows on m1, m2, m3
    const pairF1Arrow = createArrowRig(0xf43f5e, '#f43f5e', '#ffe4e6', 'F₁', 0.8);
    const pairF2Arrow = createArrowRig(0xf43f5e, '#f43f5e', '#ffe4e6', 'F₂', 0.8);
    const pairF3Arrow = createArrowRig(0xf43f5e, '#f43f5e', '#ffe4e6', 'F₃', 0.8);
    pairsGroup.add(pairF1Arrow.group, pairF2Arrow.group, pairF3Arrow.group);

    // 4 Pairwise energy depth pillars arranged cleanly to the right of the 3-body triangle
    const pairPillar12 = createPillarRig(0x34d399, '#34d399', '#d1fae5', '|U₁₂|', 0.28);
    pairPillar12.group.position.set(1.1, 0, -0.35);
    pairPillar12.badge.sprite.scale.set(1.06, 0.22, 1);
    const pairPillar13 = createPillarRig(0xfbbf24, '#fbbf24', '#fef3c7', '|U₁₃|', 0.28);
    pairPillar13.group.position.set(1.66, 0, -0.35);
    pairPillar13.badge.sprite.scale.set(1.06, 0.22, 1);
    const pairPillar23 = createPillarRig(0x38bdf8, '#38bdf8', '#e0f2fe', '|U₂₃|', 0.28);
    pairPillar23.group.position.set(2.22, 0, -0.35);
    pairPillar23.badge.sprite.scale.set(1.06, 0.22, 1);
    const pairPillarTot = createPillarRig(0xf43f5e, '#f43f5e', '#ffe4e6', '|ΣU|', 0.32);
    pairPillarTot.group.position.set(2.8, 0, -0.35);
    pairPillarTot.badge.sprite.scale.set(1.12, 0.23, 1);
    pairsGroup.add(
      pairPillar12.group,
      pairPillar13.group,
      pairPillar23.group,
      pairPillarTot.group,
    );

    // Reusable scratch vectors to keep render updates allocation-minimal
    const tmpA = new THREE.Vector3();
    const tmpB = new THREE.Vector3();
    const tmpDir = new THREE.Vector3();
    const tmpOff = new THREE.Vector3();
    const tmpMid = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();

    function orientBond(
      bond: { mesh: THREE.Mesh; badge: BadgeRig },
      pA: THREE.Vector3,
      pB: THREE.Vector3,
      label: string,
      borderCss: string,
      textCss: string,
      badgeOffset: THREE.Vector3,
    ) {
      tmpDir.subVectors(pB, pA);
      const dist = tmpDir.length();
      tmpMid.addVectors(pA, pB).multiplyScalar(0.5);
      bond.mesh.position.copy(tmpMid);
      bond.mesh.scale.set(1, Math.max(0.1, dist), 1);
      tmpQuat.setFromUnitVectors(UP_VEC, tmpDir.clone().normalize());
      bond.mesh.quaternion.copy(tmpQuat);
      bond.badge.sprite.position.copy(tmpMid).add(badgeOffset);
      updateBadgeRig(bond.badge, label, borderCss, textCss);
    }

    // =========================================================================
    // SYNC FUNCTION (updates active scene meshes from latest params & eval)
    // =========================================================================
    const syncScene = () => {
      const p = latestParamsRef.current;
      const ev = latestEvalRef.current;
      const vMode = latestViewRef.current;

      activeCamera = vMode === '2d' ? orthoCam : perspCam;
      controls.enabled = vMode === '3d';

      // Reset camera cleanly on mode switch
      if (prevModeRef.current !== p.mode) {
        prevModeRef.current = p.mode;
        if (p.mode === 'energy_well') {
          perspCam.position.set(0.2, 3.65, 10.6);
          controls.target.set(0, 1.85, -0.3);
        } else if (p.mode === 'spring_gravity_ref') {
          perspCam.position.set(0.45, 3.4, 10.4);
          controls.target.set(0.2, 2.25, -0.1);
        } else if (p.mode === 'universal_gravity') {
          perspCam.position.set(0.2, 4.1, 10.6);
          controls.target.set(0.1, 2.0, -0.2);
        } else {
          perspCam.position.set(0.0, 3.8, 10.8);
          controls.target.set(0.0, 1.95, -0.3);
        }
        controls.update();
      }

      wellGroup.visible = p.mode === 'energy_well';
      springRefGroup.visible = p.mode === 'spring_gravity_ref';
      univGroup.visible = p.mode === 'universal_gravity';
      pairsGroup.visible = p.mode === 'multi_body_pairs';

      // -----------------------------------------------------------------------
      // MODE 1 UPDATE
      // -----------------------------------------------------------------------
      if (p.mode === 'energy_well') {
        // Compute curve min/max so track always sits cleanly at y in [0.55, 3.35]
        const samples = 64;
        let minU = Infinity;
        let maxU = -Infinity;
        for (let i = 0; i <= samples; i++) {
          const x = -3.0 + (i / samples) * 6.0;
          const u = evaluatePotentialCurve33(p.curveId, x, p.wellScale, p.wellOffsetJ).uJ;
          minU = Math.min(minU, u);
          maxU = Math.max(maxU, u);
        }
        const spanU = Math.max(4.0, maxU - minU);
        const mapX = (xPhys: number) => (xPhys / 3.0) * 2.55;
        const mapY = (uPhys: number) => 0.55 + ((uPhys - minU) / spanU) * 2.55;

        const curveKey = `${p.curveId}|${p.wellScale.toFixed(2)}|${p.wellOffsetJ.toFixed(2)}`;
        if (curveKey !== lastWellCurveKey) {
          lastWellCurveKey = curveKey;
          const railPts: THREE.Vector3[] = [];
          const curtainPositions: number[] = [];

          for (let i = 0; i <= samples; i++) {
            const xPhys = -3.0 + (i / samples) * 6.0;
            const uPhys = evaluatePotentialCurve33(p.curveId, xPhys, p.wellScale, p.wellOffsetJ).uJ;
            const wx = mapX(xPhys);
            const wy = mapY(uPhys);
            railPts.push(new THREE.Vector3(wx, wy, 0));

            if (i < samples) {
              const xPhys2 = -3.0 + ((i + 1) / samples) * 6.0;
              const uPhys2 = evaluatePotentialCurve33(p.curveId, xPhys2, p.wellScale, p.wellOffsetJ).uJ;
              const wx2 = mapX(xPhys2);
              const wy2 = mapY(uPhys2);
              // Two triangles forming vertical quad from floor y=0.12 up to curve
              curtainPositions.push(
                wx, 0.12, 0,
                wx2, 0.12, 0,
                wx2, wy2, 0,
                wx, 0.12, 0,
                wx2, wy2, 0,
                wx, wy, 0,
              );
            }
          }

          wellRailMesh.geometry.dispose();
          wellRailMesh.geometry = new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3(railPts),
            84,
            0.055,
            10,
            false,
          );

          wellCurtainMesh.geometry.dispose();
          const cGeo = new THREE.BufferGeometry();
          cGeo.setAttribute('position', new THREE.Float32BufferAttribute(curtainPositions, 3));
          cGeo.computeVertexNormals();
          wellCurtainMesh.geometry = cGeo;
        }

        // Marble position on U(x) curve
        const mx = mapX(ev.well.xM);
        const my = mapY(ev.well.uJ) + 0.25;
        marble.position.set(mx, my, 0);
        marble.rotation.z = -ev.well.xM * 1.8;
        marbleShadow.position.set(mx, 0.025, 0);

        // Total Mechanical Energy E laser line
        const eY = clamp33(mapY(ev.well.mechEnergyJ), 0.45, 3.95);
        mechEnergyBar.position.set(0, eY, -0.08);
        mechEnergyBadge.sprite.position.set(2.15, eY + 0.24, 0.08);
        updateBadgeRig(
          mechEnergyBadge,
          `E = ${ev.well.mechEnergyJ.toFixed(1)} J`,
          '#38bdf8',
          '#e0f2fe',
        );

        // Tangent slope bar at particle x
        tangentBar.visible = p.showSlopeTangent;
        tangentBadge.sprite.visible = p.showSlopeTangent;
        if (p.showSlopeTangent) {
          const dYdXWorld = (ev.well.dUdx * (2.55 / spanU)) / (2.55 / 3.0);
          const slopeAngle = Math.atan(clamp33(dYdXWorld, -3.5, 3.5));
          tangentBar.position.set(mx, mapY(ev.well.uJ), 0.14);
          tangentBar.rotation.set(0, 0, Math.PI / 2 + slopeAngle);
          tangentBadge.sprite.position.set(mx, mapY(ev.well.uJ) - 0.34, 0.3);
          updateBadgeRig(
            tangentBadge,
            `dU/dx = ${ev.well.dUdx >= 0 ? '+' : ''}${ev.well.dUdx.toFixed(1)} N`,
            '#f59e0b',
            '#fef3c7',
          );
        }

        // Conservative force vector F_x = -dU/dx
        const fSign = ev.well.forceXN >= 0 ? 1 : -1;
        const fMag = Math.abs(ev.well.forceXN);
        tmpA.set(mx, my + 0.34, 0.08);
        tmpDir.set(fSign, 0, 0);
        tmpOff.set(0, 0.26, 0.12);
        updateArrowRig(
          wellForceArrow,
          tmpA,
          tmpDir,
          clamp33(fMag * 0.22, 0.35, 1.85),
          p.showForceVectors && fMag > 0.08,
          `F_x = ${ev.well.forceXN >= 0 ? '+' : ''}${ev.well.forceXN.toFixed(1)} N`,
          '#f43f5e',
          '#ffe4e6',
          tmpOff,
          0xf43f5e,
        );

        // Equilibrium pins (stable local minima vs unstable local maxima)
        for (let i = 0; i < eqPins.length; i++) {
          const pin = eqPins[i];
          const eq = ev.well.equilibria[i];
          const vis = Boolean(eq && p.showEquilibriumPins);
          pin.group.visible = vis;
          if (!vis || !eq) continue;

          const ex = mapX(eq.xM);
          const ey = mapY(eq.uJ);
          const isStable = eq.kind === 'stable';
          const hex = isStable ? 0x10b981 : 0xf43f5e;
          const border = isStable ? '#10b981' : '#f43f5e';
          const textCss = isStable ? '#d1fae5' : '#ffe4e6';

          pin.mat.color.setHex(hex);
          pin.mat.emissive.setHex(hex);
          pin.group.position.set(ex, 0.1, -0.18);
          pin.stem.scale.set(1, Math.max(0.2, ey - 0.12), 1);
          pin.beacon.position.set(0, Math.max(0.22, ey - 0.08), 0);
          pin.badge.sprite.position.set(0, ey + (isStable ? 0.36 : 0.42), 0.12);
          updateBadgeRig(
            pin.badge,
            isStable ? `STABLE (${eq.xM.toFixed(1)}m)` : `UNSTABLE (${eq.xM.toFixed(1)}m)`,
            border,
            textCss,
          );
        }

        // Energy pillars behind track
        const eNorm = Math.max(8, Math.abs(ev.well.mechEnergyJ) + 4, Math.abs(ev.well.uJ) + 4);
        updatePillarRig(
          wellPillarU,
          (Math.abs(ev.well.uJ) / eNorm) * 2.1,
          `U = ${ev.well.uJ.toFixed(1)} J`,
          '#10b981',
          '#d1fae5',
          p.showEnergyBars,
          0x10b981,
        );
        updatePillarRig(
          wellPillarK,
          (ev.well.kineticEnergyJ / eNorm) * 2.1,
          `K = ${ev.well.kineticEnergyJ.toFixed(1)} J`,
          '#38bdf8',
          '#e0f2fe',
          p.showEnergyBars,
          0x38bdf8,
        );
        updatePillarRig(
          wellPillarE,
          (Math.abs(ev.well.mechEnergyJ) / eNorm) * 2.1,
          `E = ${ev.well.mechEnergyJ.toFixed(1)} J`,
          '#f59e0b',
          '#fef3c7',
          p.showEnergyBars,
          0xf59e0b,
        );
      }

      // -----------------------------------------------------------------------
      // MODE 2 UPDATE: Reference Zero, Ideal Spring U_s & Near-Surface Delta U_g
      // -----------------------------------------------------------------------
      if (p.mode === 'spring_gravity_ref') {
        // Map physical height y in [0, 5.0] m to world y in [0.42, 3.65]
        const mapHeight = (ym: number) => 0.42 + (clamp33(ym, 0, 5.0) / 5.0) * 3.15;
        const blockY = mapHeight(p.heightCurrentM);
        const startY = mapHeight(p.heightStartM);
        const datumY = mapHeight(p.refZeroYM);

        refBlock.position.set(-0.75, blockY, 0);
        updateBadgeRig(
          blockBadge,
          `m=${p.refMassKg.toFixed(1)}kg  y=${p.heightCurrentM.toFixed(1)}m`,
          p.systemIncludesFields ? '#10b981' : '#94a3b8',
          p.systemIncludesFields ? '#d1fae5' : '#e2e8f0',
        );

        // Rebuild helix spring when length changes meaningfully
        const springBottomY = blockY + 0.34;
        const springLenKey = `${springBottomY.toFixed(2)}|${p.springDeltaXM.toFixed(2)}`;
        if (springLenKey !== lastSpringLenKey) {
          lastSpringLenKey = springLenKey;
          springMesh.geometry.dispose();
          springMesh.geometry = buildHelixSpringGeometry(4.32, Math.min(3.95, springBottomY), 10, 0.21);
        }
        springMat.color.setHex(
          !p.systemIncludesFields
            ? 0x64748b
            : p.springDeltaXM >= 0
              ? 0x38bdf8
              : 0xf59e0b,
        );
        springMat.emissive.setHex(
          !p.systemIncludesFields
            ? 0x1e293b
            : p.springDeltaXM >= 0
              ? 0x0284c7
              : 0xd97706,
        );

        // Datum plane U_g = 0
        datumGroup.position.y = datumY;
        datumGroup.visible = p.systemIncludesFields;
        updateBadgeRig(
          datumBadge,
          `U_g = 0 Datum (y₀ = ${p.refZeroYM.toFixed(1)} m)`,
          '#38bdf8',
          '#e0f2fe',
        );

        // Start height y_1 marker
        startHeightMarker.position.y = startY;
        startHeightBadge.sprite.position.set(-2.02, startY, 0.15);
        updateBadgeRig(
          startHeightBadge,
          `y₁ = ${p.heightStartM.toFixed(1)} m`,
          '#f59e0b',
          '#fef3c7',
        );

        // System boundary badge (3.3.A.1)
        updateBadgeRig(
          sysBoundaryBadge,
          p.systemIncludesFields
            ? 'SYSTEM: Block + Spring + Earth'
            : 'BLOCK ONLY → U_sys = 0 J',
          p.systemIncludesFields ? '#10b981' : '#f43f5e',
          p.systemIncludesFields ? '#d1fae5' : '#ffe4e6',
        );

        // Force arrows on block
        const fgMag = Math.abs(ev.springRef.gravityForceN);
        tmpA.set(-0.75, blockY - 0.3, 0.16);
        tmpDir.set(0, -1, 0);
        tmpOff.set(-0.75, 0.05, 0.12);
        updateArrowRig(
          refGravArrow,
          tmpA,
          tmpDir,
          clamp33(fgMag * 0.025, 0.45, 1.35),
          p.showForceVectors,
          `F_g = −${fgMag.toFixed(1)} N`,
          '#f43f5e',
          '#ffe4e6',
          tmpOff,
          0xf43f5e,
        );

        const fsMag = Math.abs(ev.springRef.springForceN);
        const fsDir = ev.springRef.springForceN >= 0 ? 1 : -1;
        tmpA.set(-0.22, blockY, 0.16);
        tmpDir.set(0, fsDir, 0);
        tmpOff.set(0.62, 0.0, 0.12);
        updateArrowRig(
          refSpringArrow,
          tmpA,
          tmpDir,
          clamp33(fsMag * 0.02, 0.38, 1.45),
          p.showForceVectors && fsMag > 0.5,
          `F_s = ${ev.springRef.springForceN >= 0 ? '+' : ''}${ev.springRef.springForceN.toFixed(1)} N`,
          '#38bdf8',
          '#e0f2fe',
          tmpOff,
          0x38bdf8,
        );

        // 3 Energy Pillars (U_g, Delta U_g, U_s)
        const maxRefE = Math.max(
          80,
          Math.abs(ev.springRef.ugCurrentJ),
          Math.abs(ev.springRef.deltaUgJ),
          ev.springRef.usJ,
        );
        const activeFactor = p.systemIncludesFields ? 1 : 0;
        const ugColor = ev.springRef.ugCurrentJ >= 0 ? 0x10b981 : 0xf43f5e;
        const ugBorder = ev.springRef.ugCurrentJ >= 0 ? '#10b981' : '#f43f5e';
        updatePillarRig(
          refPillarUg,
          (Math.abs(ev.springRef.ugCurrentJ * activeFactor) / maxRefE) * 2.15,
          `U_g=${(ev.springRef.ugCurrentJ * activeFactor).toFixed(0)}J`,
          ugBorder,
          ev.springRef.ugCurrentJ >= 0 ? '#d1fae5' : '#ffe4e6',
          p.showEnergyBars,
          ugColor,
        );
        updatePillarRig(
          refPillarDeltaUg,
          (Math.abs(ev.springRef.deltaUgJ * activeFactor) / maxRefE) * 2.15,
          `ΔU_g=${(ev.springRef.deltaUgJ * activeFactor).toFixed(0)}J`,
          '#f59e0b',
          '#fef3c7',
          p.showEnergyBars,
          0xf59e0b,
        );
        updatePillarRig(
          refPillarUs,
          ((ev.springRef.usJ * activeFactor) / maxRefE) * 2.15,
          `U_s=${(ev.springRef.usJ * activeFactor).toFixed(0)}J`,
          '#38bdf8',
          '#e0f2fe',
          p.showEnergyBars,
          0x38bdf8,
        );
      }

      // -----------------------------------------------------------------------
      // MODE 3 UPDATE: Universal Gravity Well U_g = -GMm/r vs mgh
      // -----------------------------------------------------------------------
      if (p.mode === 'universal_gravity') {
        const pScale = clamp33(0.75 + p.planetRadiusEarths * 0.25, 0.85, 1.2);
        planetCore.scale.setScalar(pScale);
        planetAtmo.scale.setScalar(pScale);
        planetEqRing.scale.setScalar(pScale);
        planetCore.rotation.y += 0.004;

        updateBadgeRig(
          planetBadge,
          `M=${p.planetMassEarths.toFixed(1)}M⊕  g₀=${ev.universal.surfaceGMs2.toFixed(1)}m/s²`,
          '#38bdf8',
          '#e0f2fe',
        );

        // Place probe radially outward along +X from planet center (-0.95, 2.45, -0.2)
        const worldR = 0.72 * pScale + 0.35 + (p.altitudeRatio / 3.0) * 1.95;
        const px = -0.95 + worldR;
        const py = 2.45;
        const pz = -0.2;
        probe.position.set(px, py, pz);
        probe.rotation.y = 0.35;
        probeBadge.sprite.position.set(px, py + 0.62, pz + 0.15);
        updateBadgeRig(
          probeBadge,
          `r = ${(1 + p.altitudeRatio).toFixed(2)} R  (h/R=${p.altitudeRatio.toFixed(2)})`,
          '#f59e0b',
          '#fef3c7',
        );

        const posArr = radialLine.geometry.attributes.position as THREE.BufferAttribute;
        posArr.setXYZ(0, -0.95, 2.45, -0.2);
        posArr.setXYZ(1, px, py, pz);
        posArr.needsUpdate = true;

        // Inward gravitational force vector F_g = -GMm/r^2
        const fScaleLen = clamp33(1.5 / Math.pow(1 + p.altitudeRatio, 1.15), 0.36, 1.45);
        tmpA.set(px - 0.28, py, pz + 0.08);
        tmpDir.set(-1, 0, 0);
        tmpOff.set(0, -0.34, 0.14);
        updateArrowRig(
          univForceArrow,
          tmpA,
          tmpDir,
          fScaleLen,
          p.showForceVectors,
          `F_g = ${(ev.universal.gravForceN / 1000).toFixed(1)} kN`,
          '#f43f5e',
          '#ffe4e6',
          tmpOff,
          0xf43f5e,
        );

        // Comparison pillars: Exact ΔU vs Near-Surface mgh
        const maxU = Math.max(1000, ev.universal.deltaUNearSurfaceMJ, ev.universal.deltaUExactMJ);
        updatePillarRig(
          univPillarExact,
          (ev.universal.deltaUExactMJ / maxU) * 2.2,
          `Exact ${(ev.universal.deltaUExactMJ / 1000).toFixed(1)}GJ`,
          '#10b981',
          '#d1fae5',
          p.showEnergyBars,
          0x10b981,
        );
        updatePillarRig(
          univPillarApprox,
          (ev.universal.deltaUNearSurfaceMJ / maxU) * 2.2,
          `mgh ${(ev.universal.deltaUNearSurfaceMJ / 1000).toFixed(1)}GJ`,
          ev.universal.nearSurfaceAccurate ? '#38bdf8' : '#f43f5e',
          ev.universal.nearSurfaceAccurate ? '#e0f2fe' : '#ffe4e6',
          p.showEnergyBars,
          ev.universal.nearSurfaceAccurate ? 0x38bdf8 : 0xf43f5e,
        );
      }

      // -----------------------------------------------------------------------
      // MODE 4 UPDATE: 3-Body Pairwise Potential Energy System
      // -----------------------------------------------------------------------
      if (p.mode === 'multi_body_pairs') {
        // Place 3-body triangle cleanly on left-center (x ~ -1.0) and pillars on right (x ~ 1.1..2.8)
        const scaleXY = 0.35;
        const centerX = -1.0;
        const baseY = 1.05;
        const v1 = new THREE.Vector3(centerX + ev.pairs.p1.x * scaleXY, baseY + ev.pairs.p1.y * scaleXY, 0.15);
        const v2 = new THREE.Vector3(centerX + ev.pairs.p2.x * scaleXY, baseY + ev.pairs.p2.y * scaleXY, 0.15);
        const v3 = new THREE.Vector3(centerX + ev.pairs.p3.x * scaleXY, baseY + ev.pairs.p3.y * scaleXY, 0.15);

        mass1Mesh.position.copy(v1);
        mass2Mesh.position.copy(v2);
        mass3Mesh.position.copy(v3);

        mass1Mesh.scale.setScalar(0.64 + Math.cbrt(p.pairM1) * 0.18);
        mass2Mesh.scale.setScalar(0.64 + Math.cbrt(p.pairM2) * 0.18);
        mass3Mesh.scale.setScalar(0.64 + Math.cbrt(p.pairM3) * 0.18);

        mass1Badge.sprite.scale.set(1.12, 0.23, 1);
        mass2Badge.sprite.scale.set(1.12, 0.23, 1);
        mass3Badge.sprite.scale.set(1.12, 0.23, 1);
        mass1Badge.sprite.position.set(v1.x - 0.52, v1.y - 0.48, v1.z + 0.18);
        mass2Badge.sprite.position.set(v2.x + 0.52, v2.y - 0.48, v2.z + 0.18);
        mass3Badge.sprite.position.set(v3.x, v3.y + 0.58, v3.z + 0.18);

        updateBadgeRig(mass1Badge, `m₁=${p.pairM1.toFixed(1)}×10⁶`, '#10b981', '#d1fae5');
        updateBadgeRig(mass2Badge, `m₂=${p.pairM2.toFixed(1)}×10⁶`, '#38bdf8', '#e0f2fe');
        updateBadgeRig(mass3Badge, `m₃=${p.pairM3.toFixed(1)}×10⁶`, '#f59e0b', '#fef3c7');

        bond12.badge.sprite.scale.set(1.22, 0.23, 1);
        bond13.badge.sprite.scale.set(1.22, 0.23, 1);
        bond23.badge.sprite.scale.set(1.22, 0.23, 1);
        orientBond(
          bond12,
          v1,
          v2,
          `U₁₂=${ev.pairs.u12J.toFixed(0)}J`,
          '#34d399',
          '#d1fae5',
          new THREE.Vector3(0, -0.34, 0.2),
        );
        orientBond(
          bond13,
          v1,
          v3,
          `U₁₃=${ev.pairs.u13J.toFixed(0)}J`,
          '#fbbf24',
          '#fef3c7',
          new THREE.Vector3(-0.72, 0.16, 0.2),
        );
        orientBond(
          bond23,
          v2,
          v3,
          `U₂₃=${ev.pairs.u23J.toFixed(0)}J`,
          '#38bdf8',
          '#e0f2fe',
          new THREE.Vector3(0.72, 0.16, 0.2),
        );

        // Net gravitational attraction arrows with clean non-overlapping outer labels
        const fMax = Math.max(
          20,
          Math.hypot(ev.pairs.netForce1.x, ev.pairs.netForce1.y),
          Math.hypot(ev.pairs.netForce2.x, ev.pairs.netForce2.y),
          Math.hypot(ev.pairs.netForce3.x, ev.pairs.netForce3.y),
        );
        const f1Mag = Math.hypot(ev.pairs.netForce1.x, ev.pairs.netForce1.y);
        const f2Mag = Math.hypot(ev.pairs.netForce2.x, ev.pairs.netForce2.y);
        const f3Mag = Math.hypot(ev.pairs.netForce3.x, ev.pairs.netForce3.y);

        pairF1Arrow.badge.sprite.scale.set(0.95, 0.21, 1);
        pairF2Arrow.badge.sprite.scale.set(0.95, 0.21, 1);
        pairF3Arrow.badge.sprite.scale.set(0.95, 0.21, 1);

        tmpDir.set(ev.pairs.netForce1.x, ev.pairs.netForce1.y, 0);
        updateArrowRig(
          pairF1Arrow,
          v1,
          tmpDir,
          clamp33((f1Mag / fMax) * 0.85, 0.34, 0.85),
          p.showForceVectors,
          `F₁=${f1Mag.toFixed(0)}N`,
          '#f43f5e',
          '#ffe4e6',
          new THREE.Vector3(-0.92, -0.05, 0.15),
        );

        tmpDir.set(ev.pairs.netForce2.x, ev.pairs.netForce2.y, 0);
        updateArrowRig(
          pairF2Arrow,
          v2,
          tmpDir,
          clamp33((f2Mag / fMax) * 0.85, 0.34, 0.85),
          p.showForceVectors,
          `F₂=${f2Mag.toFixed(0)}N`,
          '#f43f5e',
          '#ffe4e6',
          new THREE.Vector3(0.92, -0.05, 0.15),
        );

        tmpDir.set(ev.pairs.netForce3.x, ev.pairs.netForce3.y, 0);
        updateArrowRig(
          pairF3Arrow,
          v3,
          tmpDir,
          clamp33((f3Mag / fMax) * 0.85, 0.34, 0.85),
          p.showForceVectors,
          `F₃=${f3Mag.toFixed(0)}N`,
          '#f43f5e',
          '#ffe4e6',
          new THREE.Vector3(0.0, 0.12, 0.15),
        );

        // 4 Pairwise energy bars neatly aligned to the right of the triangle
        const maxPairU = Math.max(200, Math.abs(ev.pairs.uTotalJ));
        updatePillarRig(
          pairPillar12,
          (Math.abs(ev.pairs.u12J) / maxPairU) * 2.0,
          `U₁₂ ${ev.pairs.u12J.toFixed(0)}J`,
          '#34d399',
          '#d1fae5',
          p.showEnergyBars,
          0x34d399,
        );
        updatePillarRig(
          pairPillar13,
          (Math.abs(ev.pairs.u13J) / maxPairU) * 2.0,
          `U₁₃ ${ev.pairs.u13J.toFixed(0)}J`,
          '#fbbf24',
          '#fef3c7',
          p.showEnergyBars,
          0xfbbf24,
        );
        updatePillarRig(
          pairPillar23,
          (Math.abs(ev.pairs.u23J) / maxPairU) * 2.0,
          `U₂₃ ${ev.pairs.u23J.toFixed(0)}J`,
          '#38bdf8',
          '#e0f2fe',
          p.showEnergyBars,
          0x38bdf8,
        );
        updatePillarRig(
          pairPillarTot,
          (Math.abs(ev.pairs.uTotalJ) / maxPairU) * 2.0,
          `ΣU ${ev.pairs.uTotalJ.toFixed(0)}J`,
          '#f43f5e',
          '#ffe4e6',
          p.showEnergyBars,
          0xf43f5e,
        );
      }
    };

    // Coalesced demand-driven rendering + software-WebGL fence pacing
    let renderPending = false;
    let disposed = false;
    let rafId = 0;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    const gl = renderer.getContext() as WebGL2RenderingContext;

    const afterDraw = (next: () => void) => {
      if (!isSw || typeof gl.fenceSync !== 'function') {
        rafId = requestAnimationFrame(next);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        if (!sync || gl.clientWaitSync(sync, 0, 0) !== gl.TIMEOUT_EXPIRED) {
          if (sync) gl.deleteSync(sync);
          next();
        } else {
          timerId = setTimeout(poll, 4);
        }
      };
      timerId = setTimeout(poll, 4);
    };

    let dirtyWhilePending = false;

    const drawFrame = () => {
      renderPending = false;
      if (disposed) return;
      dirtyWhilePending = false;
      syncScene();
      if (latestViewRef.current === '3d') {
        controls.update();
      }
      renderer.render(scene, activeCamera);
      if (dirtyWhilePending) {
        requestRender();
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderPending) {
        dirtyWhilePending = true;
        return;
      }
      renderPending = true;
      afterDraw(drawFrame);
    };

    updateSceneRef.current = requestRender;
    controls.addEventListener('change', requestRender);

    // Pre-warm shaders once on hardware GPUs
    syncScene();
    if (!isSw) {
      renderer.compile(scene, activeCamera);
    }
    renderer.render(scene, activeCamera);

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 1280;
      const h = container.clientHeight || 720;
      const a = w / h;
      perspCam.aspect = a;
      perspCam.updateProjectionMatrix();
      orthoCam.left = (-orthoFrustum * a) / 2;
      orthoCam.right = (orthoFrustum * a) / 2;
      orthoCam.top = orthoFrustum / 2;
      orthoCam.bottom = -orthoFrustum / 2;
      orthoCam.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      updateSceneRef.current = null;
      cancelAnimationFrame(rafId);
      if (timerId !== null) clearTimeout(timerId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('change', requestRender);
      unregisterSceneCamera();
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      floorTex.dispose();
      planetTex.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    latestParamsRef.current = params;
    latestEvalRef.current = evaluation;
    latestViewRef.current = viewMode;
    updateSceneRef.current?.();
  }, [params, evaluation, viewMode]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 h-full w-full select-none"
      aria-label="Topic 3.3 Potential Energy interactive 3D simulation viewport"
    />
  );
};
