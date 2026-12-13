'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Momentum41Evaluation,
  Momentum41Mode,
  Momentum41Params,
  clamp41,
} from '@/lib/physics/linear-momentum-4-1';

interface Momentum41ViewportProps {
  params: Momentum41Params;
  evaluation: Momentum41Evaluation;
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
  capMat: THREE.MeshStandardMaterial;
  badge: BadgeRig;
}

const UP_VEC = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _origin = new THREE.Vector3();
const _vec = new THREE.Vector3();
const _offset = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const param = dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa OffScreen/i.test(rendererStr);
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
  bgColor = 'rgba(4, 15, 13, 0.94)',
  baseFontPx = 28,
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
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  let fontSize = baseFontPx;
  ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  while (ctx.measureText(text).width > w - 30 && fontSize > 14) {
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
  scaleX = 1.48,
  scaleY = 0.31,
  canvasW = 420,
  canvasH = 84,
  baseFontPx = 28,
): BadgeRig {
  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  drawBadgeCanvas(ctx, canvas, initialText, borderColor, textColor, 'rgba(4, 15, 13, 0.94)', baseFontPx);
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
  return { sprite, canvas, ctx, tex, lastKey: `${initialText}|${borderColor}|${textColor}` };
}

function updateBadgeRig(
  rig: BadgeRig,
  text: string,
  borderColor: string,
  textColor = '#f8fafc',
  baseFontPx = 28,
) {
  const key = `${text}|${borderColor}|${textColor}`;
  if (rig.lastKey === key) return;
  drawBadgeCanvas(rig.ctx, rig.canvas, text, borderColor, textColor, 'rgba(4, 15, 13, 0.94)', baseFontPx);
  rig.tex.needsUpdate = true;
  rig.lastKey = key;
}

function createArrowRig(
  colorHex: number,
  borderCss: string,
  textCss: string,
  initialLabel: string,
  radiusScale = 1,
  badgeScaleX = 1.24,
): ArrowRig {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.35,
    metalness: 0.25,
    roughness: 0.32,
  });
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032 * radiusScale, 0.032 * radiusScale, 1, 14),
    mat,
  );
  const head = new THREE.Mesh(
    new THREE.ConeGeometry(0.088 * radiusScale, 0.24 * radiusScale, 16),
    mat,
  );
  group.add(shaft, head);
  const badge = createBadgeRig(initialLabel, borderCss, textCss, badgeScaleX, 0.26, 380, 82, 28);
  group.add(badge.sprite);
  return { group, shaft, head, mat, badge };
}

function setArrowVector(
  rig: ArrowRig,
  origin: THREE.Vector3,
  vec: THREE.Vector3,
  label: string,
  borderCss: string,
  textCss: string,
  badgeOffset: THREE.Vector3,
  overrideColorHex?: number,
) {
  const len = vec.length();
  if (len < 0.05) {
    rig.group.visible = false;
    return;
  }
  rig.group.visible = true;
  if (overrideColorHex !== undefined) {
    rig.mat.color.setHex(overrideColorHex);
    rig.mat.emissive.setHex(overrideColorHex);
  }
  _dir.copy(vec).normalize();
  const headLen = Math.min(0.24, len * 0.38);
  const shaftLen = Math.max(0.02, len - headLen);
  _quat.setFromUnitVectors(UP_VEC, _dir);

  rig.shaft.scale.set(1, shaftLen, 1);
  rig.shaft.position.copy(origin).addScaledVector(_dir, shaftLen * 0.5);
  rig.shaft.quaternion.copy(_quat);

  rig.head.position.copy(origin).addScaledVector(_dir, shaftLen + headLen * 0.5);
  rig.head.quaternion.copy(_quat);

  updateBadgeRig(rig.badge, label, borderCss, textCss);
  rig.badge.sprite.position.copy(origin).addScaledVector(_dir, len * 0.6).add(badgeOffset);
}

function createPillarRig(
  colorHex: number,
  borderCss: string,
  textCss: string,
  initialLabel: string,
): PillarRig {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.28,
    metalness: 0.22,
    roughness: 0.34,
    transparent: true,
    opacity: 0.92,
  });
  const column = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1, 0.26), mat);
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: colorHex,
    emissiveIntensity: 0.5,
    roughness: 0.2,
  });
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.3), capMat);
  group.add(column, cap);
  const badge = createBadgeRig(initialLabel, borderCss, textCss, 0.96, 0.24, 360, 84, 28);
  group.add(badge.sprite);
  return { group, column, cap, mat, capMat, badge };
}

function updateSignedPillar(
  rig: PillarRig,
  x: number,
  baseY: number,
  z: number,
  signedVal: number,
  maxAbsVal: number,
  maxHeight: number,
  label: string,
  borderCss: string,
  textCss: string,
) {
  const h = Math.max(0.06, (Math.abs(signedVal) / Math.max(0.5, maxAbsVal)) * maxHeight);
  const sign = signedVal >= 0 ? 1 : -1;
  rig.group.visible = true;
  rig.column.scale.set(1, h, 1);
  rig.column.position.set(x, baseY + sign * h * 0.5, z);
  rig.cap.position.set(x, baseY + sign * (h + 0.02), z);
  updateBadgeRig(rig.badge, label, borderCss, textCss, 27);
  rig.badge.sprite.position.set(x, baseY + sign * (h + 0.24), z);
}

/** Procedural brushed lab-grid texture for air table & floor */
function createAirTableTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#081a17';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle air-hole micro-grid
  ctx.fillStyle = 'rgba(45, 212, 191, 0.14)';
  for (let x = 16; x < 512; x += 32) {
    for (let y = 16; y < 512; y += 32) {
      ctx.beginPath();
      ctx.arc(x, y, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Coordinate lines
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.18)';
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

  // Center axes
  ctx.strokeStyle = 'rgba(94, 234, 212, 0.42)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Procedural engraved meter-scale rail texture */
function createRailScaleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#112227';
  ctx.fillRect(0, 0, 1024, 128);

  // Brushed stripes
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < 128; y += 4) {
    ctx.fillRect(0, y, 1024, 1.5);
  }

  // Ruler ticks
  for (let i = 0; i <= 80; i++) {
    const x = (i / 80) * 1024;
    const major = i % 8 === 0;
    ctx.strokeStyle = major ? 'rgba(94, 234, 212, 0.72)' : 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = major ? 2.5 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, major ? 42 : 22);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/** Composite 6-part hover puck glider for Mode 1 (bottom-center grounded) */
function createHoverPuck(accentHex: number): {
  group: THREE.Group;
  ballastStack: THREE.Mesh;
} {
  const group = new THREE.Group();

  // Contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 28),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  group.add(shadow);

  // Air-cushion skirt ring (matte rubber)
  const skirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.41, 0.44, 0.08, 28),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82, metalness: 0.1 }),
  );
  skirt.position.y = 0.06;
  group.add(skirt);

  // Machined anodized body disc (metallic)
  const hull = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.4, 0.15, 28),
    new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.32, metalness: 0.65 }),
  );
  hull.position.y = 0.175;
  hull.castShadow = true;
  group.add(hull);

  // Glow collar accent ring
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.37, 0.022, 10, 28),
    new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    }),
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.24;
  group.add(collar);

  // Variable brass mass ballast stack (scales with mass m)
  const ballastStack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.24, 0.2, 24),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.85 }),
  );
  ballastStack.position.y = 0.34;
  ballastStack.castShadow = true;
  group.add(ballastStack);

  // Center tracking spire cap
  const spire = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 16, 12),
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: accentHex,
      emissiveIntensity: 0.45,
      roughness: 0.15,
    }),
  );
  spire.position.y = 0.48;
  group.add(spire);

  return { group, ballastStack };
}

/** Composite 8-part laboratory dynamics cart for Modes 2, 3, 4 */
function createDynamicsCart(
  bodyHex: number,
  bumperSide: 'right' | 'left',
): {
  group: THREE.Group;
  ballast: THREE.Mesh;
  bumperCoil: THREE.Group;
} {
  const group = new THREE.Group();
  const s = bumperSide === 'right' ? 1 : -1;

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.06, 0.66),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  group.add(shadow);

  // Dark anodized lower chassis
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.16, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.25 }),
  );
  chassis.position.y = 0.15;
  chassis.castShadow = true;
  group.add(chassis);

  // Colored beveled upper shell
  const upperHull = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.18, 0.44),
    new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.3, metalness: 0.62 }),
  );
  upperHull.position.y = 0.3;
  upperHull.castShadow = true;
  group.add(upperHull);

  // 4 precision flanged wheels
  const wheelGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.05, 16);
  const wheelMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.24,
    metalness: 0.85,
  });
  for (const wx of [-0.28, 0.28]) {
    for (const wz of [-0.26, 0.26]) {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.075, wz);
      group.add(wheel);
    }
  }

  // Mass ballast plate on top (scales with m)
  const ballast = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.18, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.32, metalness: 0.78 }),
  );
  ballast.position.y = 0.47;
  ballast.castShadow = true;
  group.add(ballast);

  // Top telemetry light strip
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.025, 0.06),
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: bodyHex,
      emissiveIntensity: 0.6,
      roughness: 0.2,
    }),
  );
  strip.position.set(0, 0.395, 0.18);
  group.add(strip);

  // Spring bumper assembly on contact face
  const bumperCoil = new THREE.Group();
  bumperCoil.position.set(s * 0.42, 0.21, 0);
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.2 }),
  );
  rod.rotation.z = Math.PI / 2;
  rod.position.x = s * 0.07;
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.036, 18),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.78, metalness: 0.05 }),
  );
  pad.rotation.z = Math.PI / 2;
  pad.position.x = s * 0.13;
  bumperCoil.add(rod, pad);
  group.add(bumperCoil);

  return { group, ballast, bumperCoil };
}

/** Precision dual-rail optical air track (grounded composite group) */
function createAirTrack(length: number, scaleTex: THREE.CanvasTexture): THREE.Group {
  const group = new THREE.Group();
  const railMat = new THREE.MeshStandardMaterial({
    map: scaleTex,
    color: 0xffffff,
    roughness: 0.45,
    metalness: 0.38,
  });
  const bed = new THREE.Mesh(new THREE.BoxGeometry(length, 0.16, 0.92), railMat);
  bed.position.y = -0.08;
  bed.receiveShadow = true;
  group.add(bed);

  // Chrome guide rails
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.2,
    metalness: 0.9,
  });
  for (const rz of [-0.27, 0.27]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, length - 0.1, 12), chromeMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 0.015, rz);
    group.add(rail);
  }

  // End bumper stops + support legs
  const legMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65, metalness: 0.4 });
  for (const ex of [-length * 0.5 + 0.12, length * 0.5 - 0.12]) {
    const stop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.96), legMat);
    stop.position.set(ex, 0.08, 0);
    group.add(stop);
  }
  for (const lx of [-length * 0.38, 0, length * 0.38]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.65, 0.72), legMat);
    leg.position.set(lx, -0.48, 0);
    group.add(leg);
  }

  return group;
}

export const Momentum41Viewport: React.FC<Momentum41ViewportProps> = ({
  params,
  evaluation,
  viewMode,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<{
    params: Momentum41Params;
    evaluation: Momentum41Evaluation;
    viewMode: '3d' | '2d';
  }>({ params, evaluation, viewMode });
  const triggerRenderRef = useRef<(() => void) | null>(null);
  const syncCameraModeRef = useRef<((mode: Momentum41Mode, vm: '3d' | '2d') => void) | null>(null);
  const prevCameraKeyRef = useRef<string>('');

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040d0b);
    scene.fog = new THREE.FogExp2(0x040d0b, 0.022);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const aspect = width / Math.max(1, height);

    const perspCam = new THREE.PerspectiveCamera(40, aspect, 0.1, 140);
    perspCam.position.set(0, 5.4, 9.6);

    const orthoHalfH = 4.6;
    const orthoCam = new THREE.OrthographicCamera(
      -orthoHalfH * aspect,
      orthoHalfH * aspect,
      orthoHalfH,
      -orthoHalfH,
      0.1,
      120,
    );
    orthoCam.position.set(0, 2.2, 16);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Warm/cool studio 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight(0xb8f3e8, 0x0a1718, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.45);
    keyLight.position.set(6, 11, 8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -8;
      keyLight.shadow.camera.right = 8;
      keyLight.shadow.camera.top = 7;
      keyLight.shadow.camera.bottom = -7;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.52);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);

    // Lab studio floor below apparatuses
    const labFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 46),
      new THREE.MeshStandardMaterial({ color: 0x05100e, roughness: 0.88, metalness: 0.08 }),
    );
    labFloor.rotation.x = -Math.PI / 2;
    labFloor.position.y = -0.82;
    labFloor.receiveShadow = true;
    scene.add(labFloor);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const airTableTex = createAirTableTexture(maxAniso);
    const railScaleTex = createRailScaleTexture(maxAniso);

    const controls = new OrbitControls(perspCam, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 4.2;
    controls.maxDistance = 24;
    controls.target.set(0, 0.4, 0);

    // =========================================================================
    // MODE 1 GROUP: 2D VECTOR LAB (Air Table + Dual Hover Pucks + Vector Sum)
    // =========================================================================
    const mode1Group = new THREE.Group();
    scene.add(mode1Group);

    const tableDeck = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 0.22, 5.6),
      new THREE.MeshStandardMaterial({
        map: airTableTex,
        color: 0xffffff,
        roughness: 0.36,
        metalness: 0.25,
      }),
    );
    tableDeck.position.y = -0.11;
    tableDeck.receiveShadow = true;
    mode1Group.add(tableDeck);

    // Machined aluminum perimeter bumper rails
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.72 });
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(8.86, 0.32, 0.16), frameMat);
    railTop.position.set(0, 0.02, -2.86);
    const railBot = railTop.clone();
    railBot.position.set(0, 0.02, 2.86);
    const railLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 5.88), frameMat);
    railLeft.position.set(-4.36, 0.02, 0);
    const railRight = railLeft.clone();
    railRight.position.set(4.36, 0.02, 0);
    mode1Group.add(railTop, railBot, railLeft, railRight);

    const puck1 = createHoverPuck(0x10b981);
    const puck2 = createHoverPuck(0x38bdf8);
    mode1Group.add(puck1.group, puck2.group);

    const m1Vel1 = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'v₁', 0.9, 1.15);
    const m1Mom1 = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'p₁', 1.15, 1.32);
    const m1Vel2 = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'v₂', 0.9, 1.15);
    const m1Mom2 = createArrowRig(0xf59e0b, '#f59e0b', '#fde68a', 'p₂', 1.15, 1.32);
    // Floating tip-to-tail system momentum diagram anchored cleanly at table rear
    const m1SumP1 = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'p₁', 0.82, 0.85);
    const m1SumP2 = createArrowRig(0xf59e0b, '#f59e0b', '#fde68a', 'p₂', 0.82, 0.85);
    const m1SumSys = createArrowRig(0xf43f5e, '#f43f5e', '#fecdd3', 'p_sys', 1.2, 1.56);
    mode1Group.add(
      m1Vel1.group,
      m1Mom1.group,
      m1Vel2.group,
      m1Mom2.group,
      m1SumP1.group,
      m1SumP2.group,
      m1SumSys.group,
    );

    const m1ZeroBadge = createBadgeRig('p_sys = 0 (Vector Cancellation!)', '#f43f5e', '#fecdd3', 2.45, 0.34, 540, 82, 26);
    m1ZeroBadge.sprite.position.set(2.3, 1.4, -1.7);
    mode1Group.add(m1ZeroBadge.sprite);

    const m1ComDiamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.6,
        roughness: 0.2,
      }),
    );
    mode1Group.add(m1ComDiamond);

    // =========================================================================
    // MODE 2 GROUP: COLLISION MODEL (F_int >> F_ext)
    // =========================================================================
    const mode2Group = new THREE.Group();
    scene.add(mode2Group);

    const track2 = createAirTrack(10.8, railScaleTex);
    mode2Group.add(track2);

    const m2Cart1 = createDynamicsCart(0x10b981, 'right');
    const m2Cart2 = createDynamicsCart(0x38bdf8, 'left');
    mode2Group.add(m2Cart1.group, m2Cart2.group);

    // Impact burst ring between bumpers during contact
    const m2ImpactRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.038, 12, 28),
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xf43f5e,
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.85,
      }),
    );
    m2ImpactRing.rotation.y = Math.PI / 2;
    mode2Group.add(m2ImpactRing);

    const m2Mom1 = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'p₁', 1.1, 1.32);
    const m2Mom2 = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'p₂', 1.1, 1.32);
    const m2FInt1 = createArrowRig(0xf43f5e, '#f43f5e', '#fecdd3', 'F_int', 1.25, 1.36);
    const m2FInt2 = createArrowRig(0xf43f5e, '#f43f5e', '#fecdd3', 'F_int', 1.25, 1.36);
    const m2FExt = createArrowRig(0xa855f7, '#a855f7', '#e9d5ff', 'F_ext', 1.0, 1.4);
    mode2Group.add(m2Mom1.group, m2Mom2.group, m2FInt1.group, m2FInt2.group, m2FExt.group);

    const m2Pillar1 = createPillarRig(0x10b981, '#10b981', '#a7f3d0', 'p₁');
    const m2Pillar2 = createPillarRig(0x38bdf8, '#38bdf8', '#bae6fd', 'p₂');
    const m2PillarSys = createPillarRig(0xfbbf24, '#fbbf24', '#fef3c7', 'p_sys');
    mode2Group.add(m2Pillar1.group, m2Pillar2.group, m2PillarSys.group);

    // Zero-baseline reference bar behind pillars
    const pillarZeroBar = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.03, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4 }),
    );
    pillarZeroBar.position.set(0, 1.85, -1.65);
    mode2Group.add(pillarZeroBar);

    const m2ComMarker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.65,
        roughness: 0.2,
      }),
    );
    mode2Group.add(m2ComMarker);

    const m2StatusBadge = createBadgeRig('VALID COLLISION MODEL', '#10b981', '#a7f3d0', 2.45, 0.34, 540, 82, 26);
    m2StatusBadge.sprite.position.set(0, 3.05, -1.65);
    mode2Group.add(m2StatusBadge.sprite);

    // =========================================================================
    // MODE 3 GROUP: OBJECT MODEL (Extended Carts vs. Point-Mass Abstraction)
    // =========================================================================
    const mode3Group = new THREE.Group();
    scene.add(mode3Group);

    const m3ExtGroup = new THREE.Group();
    const m3ObjGroup = new THREE.Group();
    mode3Group.add(m3ExtGroup, m3ObjGroup);

    const track3Top = createAirTrack(10.6, railScaleTex);
    m3ExtGroup.add(track3Top);
    const m3Cart1 = createDynamicsCart(0x10b981, 'right');
    const m3Cart2 = createDynamicsCart(0x38bdf8, 'left');
    m3ExtGroup.add(m3Cart1.group, m3Cart2.group);

    // Deformable glow wave inside bumper during impact
    const m3DeformGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 18, 14),
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xf97316,
        emissiveIntensity: 0.8,
        transparent: true,
        opacity: 0.65,
      }),
    );
    m3ExtGroup.add(m3DeformGlow);

    const m3ExtBadge = createBadgeRig('EXTENDED BODIES (Internal Deformation)', '#94a3b8', '#e2e8f0', 2.4, 0.28, 540, 72, 23);
    m3ExtBadge.sprite.position.set(0, 1.32, 0);
    m3ExtGroup.add(m3ExtBadge.sprite);

    const m3ExtMom1 = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'p₁', 0.95, 1.18);
    const m3ExtMom2 = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'p₂', 0.95, 1.18);
    m3ExtGroup.add(m3ExtMom1.group, m3ExtMom2.group);

    // Bottom tier: Point-Mass Object Model
    const objGuideLine = new THREE.Mesh(
      new THREE.BoxGeometry(10.4, 0.04, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 }),
    );
    objGuideLine.position.y = 0.22;
    m3ObjGroup.add(objGuideLine);

    const m3Point1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 24, 18),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 0.5,
        roughness: 0.18,
        metalness: 0.4,
      }),
    );
    const m3Point2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 24, 18),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.5,
        roughness: 0.18,
        metalness: 0.4,
      }),
    );
    m3ObjGroup.add(m3Point1, m3Point2);

    // Translucent "Contact Envelope" box showing we only analyze initial & final states
    const m3ContactBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.85, 0.85),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      }),
    );
    m3ContactBox.position.set(0, 0.25, 0);
    m3ObjGroup.add(m3ContactBox);

    const m3ObjBadge = createBadgeRig('OBJECT MODEL (Initial → Final States Only)', '#34d399', '#a7f3d0', 2.55, 0.28, 560, 72, 23);
    m3ObjBadge.sprite.position.set(0, 1.05, 0);
    m3ObjGroup.add(m3ObjBadge.sprite);

    const m3ObjMom1 = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'p₁', 0.95, 1.18);
    const m3ObjMom2 = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'p₂', 0.95, 1.18);
    m3ObjGroup.add(m3ObjMom1.group, m3ObjMom2.group);

    // =========================================================================
    // MODE 4 GROUP: EXPLOSION LAB (Internal Separation + Smooth COM Glide)
    // =========================================================================
    const mode4Group = new THREE.Group();
    scene.add(mode4Group);

    const track4 = createAirTrack(10.8, railScaleTex);
    mode4Group.add(track4);

    const m4Cart1 = createDynamicsCart(0x10b981, 'right');
    const m4Cart2 = createDynamicsCart(0x38bdf8, 'left');
    mode4Group.add(m4Cart1.group, m4Cart2.group);

    // Central spring-latch burst canister between carts
    const m4BurstGroup = new THREE.Group();
    const m4BurstCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 20, 16),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf97316,
        emissiveIntensity: 1.0,
        transparent: true,
        opacity: 0.9,
      }),
    );
    const m4BurstRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.04, 12, 28),
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xf43f5e,
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.85,
      }),
    );
    m4BurstRing.rotation.y = Math.PI / 2;
    m4BurstGroup.add(m4BurstCore, m4BurstRing);
    mode4Group.add(m4BurstGroup);

    const m4Mom1 = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'p₁', 1.1, 1.32);
    const m4Mom2 = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'p₂', 1.1, 1.32);
    const m4Vel1 = createArrowRig(0x22d3ee, '#22d3ee', '#cffafe', 'v₁', 0.85, 1.12);
    const m4Vel2 = createArrowRig(0x22d3ee, '#22d3ee', '#cffafe', 'v₂', 0.85, 1.12);
    const m4FInt1 = createArrowRig(0xf43f5e, '#f43f5e', '#fecdd3', '−F_int', 1.2, 1.28);
    const m4FInt2 = createArrowRig(0xf43f5e, '#f43f5e', '#fecdd3', '+F_int', 1.2, 1.28);
    mode4Group.add(m4Mom1.group, m4Mom2.group, m4Vel1.group, m4Vel2.group, m4FInt1.group, m4FInt2.group);

    // Center of Mass glowing diamond beacon + vertical guide stem
    const m4ComGroup = new THREE.Group();
    const m4ComBeacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.75,
        roughness: 0.18,
      }),
    );
    m4ComBeacon.position.y = 1.22;
    const m4ComStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 1.05, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.4,
        transparent: true,
        opacity: 0.65,
      }),
    );
    m4ComStem.position.y = 0.62;
    const m4ComBadge = createBadgeRig('COM (v_cm = const)', '#fbbf24', '#fef3c7', 1.85, 0.27, 440, 74, 24);
    m4ComBadge.sprite.position.set(0, 1.58, 0);
    m4ComGroup.add(m4ComBeacon, m4ComStem, m4ComBadge.sprite);
    mode4Group.add(m4ComGroup);

    const m4Pillar1 = createPillarRig(0x10b981, '#10b981', '#a7f3d0', 'p₁');
    const m4Pillar2 = createPillarRig(0x38bdf8, '#38bdf8', '#bae6fd', 'p₂');
    const m4PillarSys = createPillarRig(0xfbbf24, '#fbbf24', '#fef3c7', 'p_sys');
    mode4Group.add(m4Pillar1.group, m4Pillar2.group, m4PillarSys.group);

    const m4ZeroBar = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.03, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4 }),
    );
    m4ZeroBar.position.set(0, 2.0, -1.75);
    mode4Group.add(m4ZeroBar);

    // =========================================================================
    // CAMERA PRESETS PER MODE & 3D/2D VIEW
    // =========================================================================
    const applyCameraForMode = (mode: Momentum41Mode, vm: '3d' | '2d') => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const asp = w / Math.max(1, h);

      if (vm === '2d') {
        if (mode === 'vector_lab') {
          const halfH = 4.2;
          orthoCam.left = -halfH * asp;
          orthoCam.right = halfH * asp;
          orthoCam.top = halfH;
          orthoCam.bottom = -halfH;
          orthoCam.position.set(0, 14, 0.001);
          orthoCam.up.set(0, 0, -1);
          orthoCam.lookAt(0, 0, 0);
        } else {
          const halfH = 3.8;
          orthoCam.left = -halfH * asp;
          orthoCam.right = halfH * asp;
          orthoCam.top = halfH;
          orthoCam.bottom = -halfH;
          orthoCam.position.set(0, 1.2, 16);
          orthoCam.up.set(0, 1, 0);
          orthoCam.lookAt(0, 1.0, 0);
        }
        orthoCam.updateProjectionMatrix();
        controls.enabled = false;
      } else {
        controls.enabled = true;
        perspCam.up.set(0, 1, 0);
        if (mode === 'vector_lab') {
          perspCam.position.set(0.1, 7.6, 8.9);
          controls.target.set(0.1, 0.0, 0.0);
        } else if (mode === 'collision_model') {
          perspCam.position.set(0, 3.4, 11.4);
          controls.target.set(0, 0.95, 0);
        } else if (mode === 'object_model') {
          perspCam.position.set(0, 3.6, 11.2);
          controls.target.set(0, 0.55, 0);
        } else {
          perspCam.position.set(0, 3.4, 11.4);
          controls.target.set(0, 0.95, 0);
        }
        controls.update();
      }
    };
    syncCameraModeRef.current = applyCameraForMode;

    // =========================================================================
    // SCENE SYNCHRONIZATION FROM PURE PHYSICS STATE
    // =========================================================================
    const syncScene = () => {
      const { params: p, evaluation: ev } = stateRef.current;

      mode1Group.visible = p.mode === 'vector_lab';
      mode2Group.visible = p.mode === 'collision_model';
      mode3Group.visible = p.mode === 'object_model';
      mode4Group.visible = p.mode === 'explosion_lab';

      // ─── MODE 1: VECTOR LAB ──────────────────────────────────────────────
      if (p.mode === 'vector_lab') {
        const vl = ev.vectorLab;
        const twoBody = p.vectorSystemMode === 'two_body';

        // Map 2D (x, y) to air-table (x, -z) so +y is visually "north / up" on table
        const p1X = vl.pos1.x;
        const p1Z = -vl.pos1.y;
        puck1.group.position.set(p1X, 0, p1Z);
        const s1 = clamp41(0.45 + p.m1Kg * 0.22, 0.55, 2.2);
        puck1.ballastStack.scale.set(1, s1, 1);
        puck1.ballastStack.position.y = 0.25 + 0.1 * s1;

        puck2.group.visible = twoBody;
        const p2X = vl.pos2.x;
        const p2Z = -vl.pos2.y;
        puck2.group.position.set(p2X, 0, p2Z);
        const s2 = clamp41(0.45 + p.m2Kg * 0.22, 0.55, 2.2);
        puck2.ballastStack.scale.set(1, s2, 1);
        puck2.ballastStack.position.y = 0.25 + 0.1 * s2;

        const vScale = 0.26;
        const pScale = 0.085;

        // Body 1 velocity & momentum vectors (co-aligned!)
        if (p.showVelocityVectors && vl.body1.vMag > 0.05) {
          _origin.set(p1X, 0.54, p1Z);
          _vec.set(vl.body1.v.x * vScale, 0, -vl.body1.v.y * vScale);
          _offset.set(0, 0.26, 0);
          setArrowVector(
            m1Vel1,
            _origin,
            _vec,
            `v₁=${vl.body1.vMag.toFixed(1)} m/s`,
            '#38bdf8',
            '#bae6fd',
            _offset,
          );
        } else {
          m1Vel1.group.visible = false;
        }

        if (p.showMomentumVectors && vl.body1.pMag > 0.05) {
          _origin.set(p1X, 0.26, p1Z);
          const clampedLen = clamp41(vl.body1.pMag * pScale, 0.4, 2.8);
          const norm = clampedLen / vl.body1.pMag;
          _vec.set(vl.body1.p.x * norm, 0, -vl.body1.p.y * norm);
          _offset.set(0, -0.22, 0.34);
          setArrowVector(
            m1Mom1,
            _origin,
            _vec,
            `p₁=${vl.body1.pMag.toFixed(1)} kg·m/s`,
            '#10b981',
            '#a7f3d0',
            _offset,
          );
        } else {
          m1Mom1.group.visible = false;
        }

        // Body 2 vectors
        if (twoBody && p.showVelocityVectors && vl.body2.vMag > 0.05) {
          _origin.set(p2X, 0.54, p2Z);
          _vec.set(vl.body2.v.x * vScale, 0, -vl.body2.v.y * vScale);
          _offset.set(0, 0.26, 0);
          setArrowVector(
            m1Vel2,
            _origin,
            _vec,
            `v₂=${vl.body2.vMag.toFixed(1)} m/s`,
            '#38bdf8',
            '#bae6fd',
            _offset,
          );
        } else {
          m1Vel2.group.visible = false;
        }

        if (twoBody && p.showMomentumVectors && vl.body2.pMag > 0.05) {
          _origin.set(p2X, 0.26, p2Z);
          const clampedLen = clamp41(vl.body2.pMag * pScale, 0.4, 2.8);
          const norm = clampedLen / vl.body2.pMag;
          _vec.set(vl.body2.p.x * norm, 0, -vl.body2.p.y * norm);
          _offset.set(0, -0.22, 0.34);
          setArrowVector(
            m1Mom2,
            _origin,
            _vec,
            `p₂=${vl.body2.pMag.toFixed(1)} kg·m/s`,
            '#f59e0b',
            '#fde68a',
            _offset,
          );
        } else {
          m1Mom2.group.visible = false;
        }

        // Tip-to-tail system momentum diagram well-framed in right half of air table
        const diagOx = 1.05;
        const diagOy = 0.55;
        const diagOz = 0.25;
        const diagScale = 0.068;
        if (twoBody && p.showMomentumVectors) {
          const vP1 = new THREE.Vector3(vl.body1.p.x * diagScale, 0, -vl.body1.p.y * diagScale);
          const vP2 = new THREE.Vector3(vl.body2.p.x * diagScale, 0, -vl.body2.p.y * diagScale);
          const vSys = new THREE.Vector3(vl.pSys.x * diagScale, 0, -vl.pSys.y * diagScale);
          // Normalize entire triangle if huge
          const maxLen = Math.max(vP1.length(), vP2.length(), vSys.length(), 0.001);
          const k = maxLen > 1.75 ? 1.75 / maxLen : 1;
          vP1.multiplyScalar(k);
          vP2.multiplyScalar(k);
          vSys.multiplyScalar(k);

          const start = new THREE.Vector3(diagOx, diagOy, diagOz);
          const mid = start.clone().add(vP1);
          setArrowVector(m1SumP1, start, vP1, 'p₁', '#10b981', '#a7f3d0', new THREE.Vector3(0, 0.26, -0.32));
          setArrowVector(m1SumP2, mid, vP2, 'p₂', '#f59e0b', '#fde68a', new THREE.Vector3(0.32, 0.26, 0.22));

          if (vl.pSysMag > 0.25) {
            setArrowVector(
              m1SumSys,
              start,
              vSys,
              `p_sys=${vl.pSysMag.toFixed(1)}`,
              '#f43f5e',
              '#fecdd3',
              new THREE.Vector3(0, -0.18, 0.45),
            );
            m1ZeroBadge.sprite.visible = false;
          } else {
            m1SumSys.group.visible = false;
            m1ZeroBadge.sprite.visible = true;
          }
        } else {
          m1SumP1.group.visible = false;
          m1SumP2.group.visible = false;
          m1SumSys.group.visible = false;
          m1ZeroBadge.sprite.visible = false;
        }

        // System COM marker on table
        m1ComDiamond.visible = p.showComMarker;
        if (twoBody) {
          const comX = (p.m1Kg * p1X + p.m2Kg * p2X) / (p.m1Kg + p.m2Kg);
          const comZ = (p.m1Kg * p1Z + p.m2Kg * p2Z) / (p.m1Kg + p.m2Kg);
          m1ComDiamond.position.set(comX, 0.32, comZ);
        } else {
          m1ComDiamond.position.set(p1X, 0.32, p1Z);
        }
      }

      // ─── MODE 2: COLLISION MODEL (4.1.A.3.i) ─────────────────────────────
      if (p.mode === 'collision_model') {
        const c = ev.collision;
        m2Cart1.group.position.set(c.x1Now, 0, 0);
        m2Cart2.group.position.set(c.x2Now, 0, 0);
        m2Cart1.ballast.scale.set(1, clamp41(0.45 + p.collM1Kg * 0.24, 0.5, 2.2), 1);
        m2Cart2.ballast.scale.set(1, clamp41(0.45 + p.collM2Kg * 0.24, 0.5, 2.2), 1);

        const squish = c.phase === 'during' ? Math.sin(Math.PI * c.contactProgress) : 0;
        m2Cart1.bumperCoil.scale.set(1 - 0.42 * squish, 1, 1);
        m2Cart2.bumperCoil.scale.set(1 - 0.42 * squish, 1, 1);

        m2ImpactRing.visible = c.phase === 'during';
        if (c.phase === 'during') {
          m2ImpactRing.position.set(0.5 * (c.x1Now + c.x2Now), 0.24, 0);
          const sc = 0.7 + 0.9 * squish;
          m2ImpactRing.scale.set(sc, sc, sc);
        }

        const pScale = 0.1;
        if (p.showMomentumVectors && Math.abs(c.p1Now) > 0.15) {
          const len = clamp41(Math.abs(c.p1Now) * pScale, 0.4, 2.3) * Math.sign(c.p1Now);
          setArrowVector(
            m2Mom1,
            _origin.set(c.x1Now, 0.78, 0),
            _vec.set(len, 0, 0),
            `p₁=${c.p1Now >= 0 ? '+' : ''}${c.p1Now.toFixed(1)}`,
            '#10b981',
            '#a7f3d0',
            _offset.set(c.x2Now - c.x1Now < 1.8 ? -0.58 : 0, 0.24, 0),
          );
        } else {
          m2Mom1.group.visible = false;
        }

        if (p.showMomentumVectors && Math.abs(c.p2Now) > 0.15) {
          const len = clamp41(Math.abs(c.p2Now) * pScale, 0.4, 2.3) * Math.sign(c.p2Now);
          setArrowVector(
            m2Mom2,
            _origin.set(c.x2Now, 0.78, 0),
            _vec.set(len, 0, 0),
            `p₂=${c.p2Now >= 0 ? '+' : ''}${c.p2Now.toFixed(1)}`,
            '#38bdf8',
            '#bae6fd',
            _offset.set(c.x2Now - c.x1Now < 1.8 ? 0.58 : 0, 0.24, 0),
          );
        } else {
          m2Mom2.group.visible = false;
        }

        // Internal impact arrows during contact (huge!) vs External force arrow
        if (p.showForceVectors && c.phase === 'during' && Math.abs(c.fIntNowN) > 0.5) {
          const fLen = clamp41(Math.log10(1 + Math.abs(c.fIntNowN)) * 0.95, 0.75, 2.4);
          setArrowVector(
            m2FInt1,
            _origin.set(c.x1Now - 0.12, 0.34, 0.38),
            _vec.set(-fLen, 0, 0),
            `F₁₂=${Math.abs(c.fIntNowN).toFixed(0)}N`,
            '#f43f5e',
            '#fecdd3',
            _offset.set(0, 0.26, 0),
          );
          setArrowVector(
            m2FInt2,
            _origin.set(c.x2Now + 0.12, 0.34, 0.38),
            _vec.set(fLen, 0, 0),
            `F₂₁=${Math.abs(c.fIntNowN).toFixed(0)}N`,
            '#f43f5e',
            '#fecdd3',
            _offset.set(0, 0.26, 0),
          );
        } else {
          m2FInt1.group.visible = false;
          m2FInt2.group.visible = false;
        }

        if (p.showForceVectors && Math.abs(c.fExtN) > 0.2) {
          const eLen = clamp41(Math.abs(c.fExtN) * 0.075, 0.38, 1.9) * Math.sign(c.fExtN);
          setArrowVector(
            m2FExt,
            _origin.set(c.xComNow, 0.24, 0.62),
            _vec.set(eLen, 0, 0),
            `F_ext=${c.fExtN >= 0 ? '+' : ''}${c.fExtN.toFixed(1)}N`,
            '#a855f7',
            '#e9d5ff',
            _offset.set(0, -0.26, 0),
          );
        } else {
          m2FExt.group.visible = false;
        }

        // Momentum pillars behind track
        const maxP = Math.max(12, Math.abs(c.p1i), Math.abs(c.p2i), Math.abs(c.pSysI), Math.abs(c.pSysFActual));
        updateSignedPillar(m2Pillar1, -0.78, 1.85, -1.65, c.p1Now, maxP, 1.0, `p₁:${c.p1Now.toFixed(1)}`, '#10b981', '#a7f3d0');
        updateSignedPillar(m2Pillar2, 0.0, 1.85, -1.65, c.p2Now, maxP, 1.0, `p₂:${c.p2Now.toFixed(1)}`, '#38bdf8', '#bae6fd');
        updateSignedPillar(m2PillarSys, 0.78, 1.85, -1.65, c.pSysNow, maxP, 1.0, `p_sys:${c.pSysNow.toFixed(1)}`, '#fbbf24', '#fef3c7');

        m2ComMarker.visible = p.showComMarker;
        m2ComMarker.position.set(c.xComNow, 1.15, 0);

        const validityText =
          c.modelValidity === 'valid'
            ? `COLLISION MODEL VALID (|F_int|/|F_ext| = ${c.forceRatioIntOverExt >= 500 ? '≫1' : `${c.forceRatioIntOverExt.toFixed(0)}×`})`
            : c.modelValidity === 'marginal'
              ? `MARGINAL APPROX (Drift ${c.relativeMomentumDriftPct.toFixed(1)}%)`
              : `MODEL BREAKS DOWN (F_ext Drift ${c.relativeMomentumDriftPct.toFixed(0)}%)`;
        const validityColor =
          c.modelValidity === 'valid'
            ? '#10b981'
            : c.modelValidity === 'marginal'
              ? '#f59e0b'
              : '#f43f5e';
        updateBadgeRig(m2StatusBadge, validityText, validityColor, '#f8fafc', 24);
      }

      // ─── MODE 3: OBJECT MODEL (4.1.A.3.ii) ───────────────────────────────
      if (p.mode === 'object_model') {
        const o = ev.objectModel;
        const showExt = p.objView === 'compare' || p.objView === 'extended';
        const showObj = p.objView === 'compare' || p.objView === 'point_mass';

        m3ExtGroup.visible = showExt;
        m3ObjGroup.visible = showObj;

        // Position tiers cleanly (split vertically in compare mode, centered in single mode)
        m3ExtGroup.position.set(0, p.objView === 'compare' ? 1.12 : 0.2, p.objView === 'compare' ? -0.55 : 0);
        m3ObjGroup.position.set(0, p.objView === 'compare' ? -0.45 : 0.35, p.objView === 'compare' ? 0.55 : 0);

        m3Cart1.group.position.set(o.x1Now, 0, 0);
        m3Cart2.group.position.set(o.x2Now, 0, 0);
        m3Cart1.ballast.scale.set(1, clamp41(0.45 + p.objM1Kg * 0.25, 0.5, 2.1), 1);
        m3Cart2.ballast.scale.set(1, clamp41(0.45 + p.objM2Kg * 0.25, 0.5, 2.1), 1);
        m3Cart1.bumperCoil.scale.set(1 - 0.5 * o.bumperCompressionFrac, 1, 1);
        m3Cart2.bumperCoil.scale.set(1 - 0.5 * o.bumperCompressionFrac, 1, 1);

        m3DeformGlow.visible = o.phase === 'during';
        if (o.phase === 'during') {
          m3DeformGlow.position.set(0.5 * (o.x1Now + o.x2Now), 0.22, 0);
          const sc = 0.6 + 0.8 * o.bumperCompressionFrac;
          m3DeformGlow.scale.set(sc, sc, sc);
        }

        const r1 = clamp41(0.16 + p.objM1Kg * 0.032, 0.18, 0.34);
        const r2 = clamp41(0.16 + p.objM2Kg * 0.032, 0.18, 0.34);
        m3Point1.position.set(o.x1Now, 0.22, 0);
        m3Point1.scale.setScalar(r1 / 0.24);
        m3Point2.position.set(o.x2Now, 0.22, 0);
        m3Point2.scale.setScalar(r2 / 0.24);
        m3ContactBox.visible = o.phase === 'during';

        const pScale = 0.095;
        const m3Spread = o.x2Now - o.x1Now < 1.9 ? 0.56 : 0;
        if (p.showMomentumVectors && Math.abs(o.p1Now) > 0.12) {
          const len = clamp41(Math.abs(o.p1Now) * pScale, 0.38, 2.1) * Math.sign(o.p1Now);
          setArrowVector(
            m3ExtMom1,
            _origin.set(o.x1Now, 0.72, 0),
            _vec.set(len, 0, 0),
            `p₁=${o.p1Now.toFixed(1)}`,
            '#10b981',
            '#a7f3d0',
            _offset.set(-m3Spread, 0.22, 0),
          );
          setArrowVector(
            m3ObjMom1,
            _origin.set(o.x1Now, 0.56, 0),
            _vec.set(len, 0, 0),
            `p₁=${o.p1Now.toFixed(1)}`,
            '#10b981',
            '#a7f3d0',
            _offset.set(-m3Spread, 0.22, 0),
          );
        } else {
          m3ExtMom1.group.visible = false;
          m3ObjMom1.group.visible = false;
        }

        if (p.showMomentumVectors && Math.abs(o.p2Now) > 0.12) {
          const len = clamp41(Math.abs(o.p2Now) * pScale, 0.38, 2.1) * Math.sign(o.p2Now);
          setArrowVector(
            m3ExtMom2,
            _origin.set(o.x2Now, 0.72, 0),
            _vec.set(len, 0, 0),
            `p₂=${o.p2Now.toFixed(1)}`,
            '#38bdf8',
            '#bae6fd',
            _offset.set(m3Spread, 0.22, 0),
          );
          setArrowVector(
            m3ObjMom2,
            _origin.set(o.x2Now, 0.56, 0),
            _vec.set(len, 0, 0),
            `p₂=${o.p2Now.toFixed(1)}`,
            '#38bdf8',
            '#bae6fd',
            _offset.set(m3Spread, 0.22, 0),
          );
        } else {
          m3ExtMom2.group.visible = false;
          m3ObjMom2.group.visible = false;
        }
      }

      // ─── MODE 4: EXPLOSION LAB (4.1.A.3.iii) ─────────────────────────────
      if (p.mode === 'explosion_lab') {
        const ex = ev.explosion;
        m4Cart1.group.position.set(ex.x1Now, 0, 0);
        m4Cart2.group.position.set(ex.x2Now, 0, 0);
        m4Cart1.ballast.scale.set(1, clamp41(0.45 + p.expM1Kg * 0.24, 0.5, 2.2), 1);
        m4Cart2.ballast.scale.set(1, clamp41(0.45 + p.expM2Kg * 0.24, 0.5, 2.2), 1);

        // Internal latch burst glow during detonation
        m4BurstGroup.visible = ex.phase === 'during' || ex.phase === 'before';
        m4BurstGroup.position.set(0.5 * (ex.x1Now + ex.x2Now), 0.26, 0);
        if (ex.phase === 'before') {
          m4BurstCore.scale.setScalar(0.55);
          m4BurstRing.visible = false;
        } else if (ex.phase === 'during') {
          const pulse = Math.sin(Math.PI * ex.pushProgress);
          m4BurstCore.scale.setScalar(0.8 + 1.1 * pulse);
          m4BurstRing.visible = true;
          m4BurstRing.scale.setScalar(0.7 + 1.6 * ex.pushProgress);
        }

        const pScale = 0.085;
        if (p.showMomentumVectors && Math.abs(ex.p1Now) > 0.15) {
          const len = clamp41(Math.abs(ex.p1Now) * pScale, 0.42, 2.3) * Math.sign(ex.p1Now);
          setArrowVector(
            m4Mom1,
            _origin.set(ex.x1Now, 0.78, 0),
            _vec.set(len, 0, 0),
            `p₁=${ex.p1Now >= 0 ? '+' : ''}${ex.p1Now.toFixed(1)}`,
            '#10b981',
            '#a7f3d0',
            _offset.set(0, 0.25, 0),
          );
        } else {
          m4Mom1.group.visible = false;
        }

        if (p.showMomentumVectors && Math.abs(ex.p2Now) > 0.15) {
          const len = clamp41(Math.abs(ex.p2Now) * pScale, 0.42, 2.3) * Math.sign(ex.p2Now);
          setArrowVector(
            m4Mom2,
            _origin.set(ex.x2Now, 0.78, 0),
            _vec.set(len, 0, 0),
            `p₂=${ex.p2Now >= 0 ? '+' : ''}${ex.p2Now.toFixed(1)}`,
            '#38bdf8',
            '#bae6fd',
            _offset.set(0, 0.25, 0),
          );
        } else {
          m4Mom2.group.visible = false;
        }

        const vScale = 0.22;
        if (p.showVelocityVectors && Math.abs(ex.v1Now) > 0.12) {
          const len = clamp41(Math.abs(ex.v1Now) * vScale, 0.35, 2.0) * Math.sign(ex.v1Now);
          setArrowVector(
            m4Vel1,
            _origin.set(ex.x1Now, 0.32, 0.42),
            _vec.set(len, 0, 0),
            `v₁=${ex.v1Now.toFixed(1)} m/s`,
            '#22d3ee',
            '#cffafe',
            _offset.set(0, -0.26, 0),
          );
        } else {
          m4Vel1.group.visible = false;
        }

        if (p.showVelocityVectors && Math.abs(ex.v2Now) > 0.12) {
          const len = clamp41(Math.abs(ex.v2Now) * vScale, 0.35, 2.0) * Math.sign(ex.v2Now);
          setArrowVector(
            m4Vel2,
            _origin.set(ex.x2Now, 0.32, 0.42),
            _vec.set(len, 0, 0),
            `v₂=${ex.v2Now >= 0 ? '+' : ''}${ex.v2Now.toFixed(1)} m/s`,
            '#22d3ee',
            '#cffafe',
            _offset.set(0, -0.26, 0),
          );
        } else {
          m4Vel2.group.visible = false;
        }

        if (p.showForceVectors && ex.phase === 'during' && ex.fIntNowN > 0.5) {
          const fLen = clamp41(Math.log10(1 + ex.fIntNowN) * 0.9, 0.65, 2.0);
          setArrowVector(
            m4FInt1,
            _origin.set(ex.x1Now - 0.1, 0.44, -0.38),
            _vec.set(-fLen, 0, 0),
            `−F_int=${ex.fIntNowN.toFixed(0)}N`,
            '#f43f5e',
            '#fecdd3',
            _offset.set(0, 0.24, 0),
          );
          setArrowVector(
            m4FInt2,
            _origin.set(ex.x2Now + 0.1, 0.44, -0.38),
            _vec.set(fLen, 0, 0),
            `+F_int=${ex.fIntNowN.toFixed(0)}N`,
            '#f43f5e',
            '#fecdd3',
            _offset.set(0, 0.24, 0),
          );
        } else {
          m4FInt1.group.visible = false;
          m4FInt2.group.visible = false;
        }

        // Smooth constant-velocity COM marker
        m4ComGroup.visible = p.showComMarker;
        m4ComGroup.position.set(ex.xComNow, 0, 0);
        updateBadgeRig(
          m4ComBadge,
          `COM v_cm = ${p.expInitialVelMs >= 0 ? '+' : ''}${p.expInitialVelMs.toFixed(1)} m/s`,
          '#fbbf24',
          '#fef3c7',
          24,
        );

        const maxP = Math.max(12, Math.abs(ex.p1f), Math.abs(ex.p2f), Math.abs(ex.pSysI));
        updateSignedPillar(m4Pillar1, -0.78, 2.0, -1.75, ex.p1Now, maxP, 0.95, `p₁:${ex.p1Now.toFixed(1)}`, '#10b981', '#a7f3d0');
        updateSignedPillar(m4Pillar2, 0.0, 2.0, -1.75, ex.p2Now, maxP, 0.95, `p₂:${ex.p2Now.toFixed(1)}`, '#38bdf8', '#bae6fd');
        updateSignedPillar(m4PillarSys, 0.78, 2.0, -1.75, ex.pSysNow, maxP, 0.95, `p_sys:${ex.pSysNow.toFixed(1)}`, '#fbbf24', '#fef3c7');
      }
    };

    // =========================================================================
    // ON-DEMAND COALESCED RENDERING WITH SOFTWARE-WEBGL FENCE PACING
    // =========================================================================
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 70);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 70);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        syncScene();
        if (stateRef.current.viewMode === '3d') {
          controls.update();
          renderer.render(scene, perspCam);
        } else {
          renderer.render(scene, orthoCam);
        }
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    triggerRenderRef.current = requestRender;
    controls.addEventListener('change', requestRender);

    applyCameraForMode(stateRef.current.params.mode, stateRef.current.viewMode);
    prevCameraKeyRef.current = `${stateRef.current.params.mode}|${stateRef.current.viewMode}`;
    if (!isSoftwareGl) {
      renderer.compile(scene, perspCam);
    }
    requestRender();

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      perspCam.aspect = w / Math.max(1, h);
      perspCam.updateProjectionMatrix();
      applyCameraForMode(stateRef.current.params.mode, stateRef.current.viewMode);
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('change', requestRender);
      unregisterSceneCamera();
      controls.dispose();
      airTableTex.dispose();
      railScaleTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    stateRef.current = { params, evaluation, viewMode };
    const camKey = `${params.mode}|${viewMode}`;
    if (camKey !== prevCameraKeyRef.current) {
      prevCameraKeyRef.current = camKey;
      syncCameraModeRef.current?.(params.mode, viewMode);
    }
    triggerRenderRef.current?.();
  }, [params, evaluation, viewMode]);

  return (
    <div
      ref={mountRef}
      data-testid="momentum41-viewport"
      className="h-full w-full cursor-grab active:cursor-grabbing"
    />
  );
};
