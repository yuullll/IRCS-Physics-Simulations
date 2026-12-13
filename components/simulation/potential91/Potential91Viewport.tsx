'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  PotentialEnergy91Evaluation,
  PotentialEnergy91Mode,
  PotentialEnergy91Params,
  clamp91,
  pairEnergyMj,
} from '@/lib/physics/electric-potential-energy-9-1';

interface Potential91ViewportProps {
  params: PotentialEnergy91Params;
  evaluation: PotentialEnergy91Evaluation;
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

interface SignedPillarRig {
  group: THREE.Group;
  column: THREE.Mesh;
  cap: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  capMat: THREE.MeshStandardMaterial;
  badge: BadgeRig;
}

interface ChargeAssemblyRig {
  group: THREE.Group;
  core: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  ring: THREE.Mesh;
  ringMat: THREE.MeshStandardMaterial;
  halo: THREE.Mesh;
  haloMat: THREE.MeshBasicMaterial;
  pedestal: THREE.Mesh;
  shadowDisc: THREE.Mesh;
  badge: BadgeRig;
}

interface PairLinkRig {
  group: THREE.Group;
  tube: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  badge: BadgeRig;
}

const UP_VEC = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _mid = new THREE.Vector3();
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();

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

function chargeColors(q: number): {
  coreHex: number;
  emissiveHex: number;
  borderCss: string;
  textCss: string;
} {
  if (q > 0.01) {
    return {
      coreHex: 0xf43f5e,
      emissiveHex: 0xe11d48,
      borderCss: '#fb7185',
      textCss: '#ffe4e6',
    };
  }
  if (q < -0.01) {
    return {
      coreHex: 0x0ea5e9,
      emissiveHex: 0x0284c7,
      borderCss: '#38bdf8',
      textCss: '#e0f2fe',
    };
  }
  return {
    coreHex: 0x64748b,
    emissiveHex: 0x334155,
    borderCss: '#94a3b8',
    textCss: '#e2e8f0',
  };
}

function drawBadgeCanvas(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  text: string,
  borderColor: string,
  textColor = '#f8fafc',
  bgColor = 'rgba(5, 12, 26, 0.95)',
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
  scaleX = 1.32,
  scaleY = 0.27,
  canvasW = 400,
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
  drawBadgeCanvas(ctx, canvas, initialText, borderColor, textColor, 'rgba(5, 12, 26, 0.95)', baseFontPx);
  tex.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleX, scaleY, 1);
  sprite.renderOrder = 34;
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
  drawBadgeCanvas(rig.ctx, rig.canvas, text, borderColor, textColor, 'rgba(5, 12, 26, 0.95)', baseFontPx);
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
    metalness: 0.25,
    roughness: 0.32,
  });
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03 * radiusScale, 0.03 * radiusScale, 1, 14),
    mat,
  );
  const head = new THREE.Mesh(
    new THREE.ConeGeometry(0.085 * radiusScale, 0.23 * radiusScale, 16),
    mat,
  );
  group.add(shaft, head);
  const badge = createBadgeRig(initialLabel, borderCss, textCss, 1.2, 0.25, 360, 82, 28);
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
  badgeOffset = new THREE.Vector3(0, 0.28, 0),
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
  const headLen = Math.min(0.23, len * 0.38);
  const shaftLen = Math.max(0.02, len - headLen);
  _quat.setFromUnitVectors(UP_VEC, _dir);

  rig.shaft.scale.set(1, shaftLen, 1);
  rig.shaft.position.copy(origin).addScaledVector(_dir, shaftLen * 0.5);
  rig.shaft.quaternion.copy(_quat);

  rig.head.position.copy(origin).addScaledVector(_dir, shaftLen + headLen * 0.5);
  rig.head.quaternion.copy(_quat);

  updateBadgeRig(rig.badge, label, borderCss, textCss);
  rig.badge.sprite.position.copy(origin).addScaledVector(_dir, len * 0.58).add(badgeOffset);
}

/** Composite 5-part point-charge assembly (plasma sphere, chrome equator ring, halo, pedestal, shadow disc). */
function createChargeAssembly(
  initialLabel: string,
  radius = 0.22,
  withPedestal = true,
): ChargeAssemblyRig {
  const group = new THREE.Group();

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 0.45,
    metalness: 0.22,
    roughness: 0.24,
  });
  const core = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 18), coreMat);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.65,
    roughness: 0.22,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.24, radius * 0.1, 10, 28), ringMat);
  ring.rotation.x = Math.PI * 0.42;

  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });
  const halo = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.52, 20, 14), haloMat);

  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.28, radius * 0.42, 0.55, 14),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.35 }),
  );
  pedestal.visible = withPedestal;
  pedestal.position.y = -radius - 0.24;

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 1.6, 22),
    new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = -0.66;
  shadowDisc.visible = withPedestal;

  const badge = createBadgeRig(initialLabel, '#fb7185', '#ffe4e6', 1.12, 0.24, 340, 80, 28);
  badge.sprite.position.set(0, radius + 0.32, 0.08);

  group.add(core, ring, halo, pedestal, shadowDisc, badge.sprite);
  return { group, core, coreMat, ring, ringMat, halo, haloMat, pedestal, shadowDisc, badge };
}

function updateChargeAssembly(
  rig: ChargeAssemblyRig,
  qMicroC: number,
  label: string,
  ghosted = false,
) {
  const c = chargeColors(qMicroC);
  rig.coreMat.color.setHex(c.coreHex);
  rig.coreMat.emissive.setHex(c.emissiveHex);
  rig.coreMat.opacity = ghosted ? 0.22 : 1.0;
  rig.coreMat.transparent = ghosted;
  rig.coreMat.emissiveIntensity = ghosted ? 0.12 : 0.48;
  rig.haloMat.color.setHex(c.coreHex);
  rig.haloMat.opacity = ghosted ? 0.05 : 0.19;
  rig.ringMat.opacity = ghosted ? 0.22 : 1.0;
  rig.ringMat.transparent = ghosted;

  const magScale = clamp91(0.84 + Math.abs(qMicroC) * 0.042, 0.78, 1.22);
  rig.core.scale.setScalar(magScale);
  rig.ring.scale.setScalar(magScale);
  rig.halo.scale.setScalar(magScale);

  const signStr = qMicroC > 0 ? `+${qMicroC.toFixed(0)}` : qMicroC.toFixed(0);
  updateBadgeRig(
    rig.badge,
    `${label} ${signStr}μC`,
    ghosted ? '#475569' : c.borderCss,
    ghosted ? '#94a3b8' : c.textCss,
    27,
  );
}

function createSignedPillarRig(
  colorHex: number,
  borderCss: string,
  textCss: string,
  initialLabel: string,
): SignedPillarRig {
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
  const column = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1, 0.22), mat);
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: colorHex,
    emissiveIntensity: 0.5,
    roughness: 0.22,
  });
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.036, 0.26), capMat);
  group.add(column, cap);
  const badge = createBadgeRig(initialLabel, borderCss, textCss, 0.8, 0.22, 340, 84, 29);
  group.add(badge.sprite);
  return { group, column, cap, mat, capMat, badge };
}

/** Updates a signed energy pillar growing UPWARD (+signedHeight) or DOWNWARD (-signedHeight) from zeroY! */
function updateSignedPillarRig(
  rig: SignedPillarRig,
  x: number,
  zeroY: number,
  z: number,
  signedHeight: number,
  label: string,
  borderCss: string,
  textCss: string,
  colorHex: number,
  dimmed = false,
) {
  const clamped = clamp91(signedHeight, -1.05, 1.32);
  const absH = Math.max(0.04, Math.abs(clamped));
  const dir = clamped >= 0 ? 1 : -1;

  rig.group.visible = true;
  rig.mat.color.setHex(colorHex);
  rig.mat.emissive.setHex(colorHex);
  rig.capMat.emissive.setHex(colorHex);
  rig.mat.opacity = dimmed ? 0.24 : 0.92;
  rig.mat.emissiveIntensity = dimmed ? 0.06 : 0.32;

  rig.column.scale.set(1, absH, 1);
  rig.column.position.set(x, zeroY + dir * absH * 0.5, z);
  rig.cap.position.set(x, zeroY + dir * (absH + 0.02), z);

  updateBadgeRig(rig.badge, label, dimmed ? '#475569' : borderCss, dimmed ? '#94a3b8' : textCss, 29);
  const badgeY = dir >= 0 ? zeroY + absH + 0.21 : zeroY - absH - 0.21;
  rig.badge.sprite.position.set(x, badgeY, z);
}

function resolvePillarBadgeOverlaps(pillars: SignedPillarRig[], zeroY = 1.26) {
  const minVertGap = 0.27;
  const minHorizGap = 0.82;
  for (let pass = 0; pass < 5; pass++) {
    for (let i = 0; i < pillars.length; i++) {
      for (let j = i + 1; j < pillars.length; j++) {
        const a = pillars[i].badge.sprite.position;
        const b = pillars[j].badge.sprite.position;
        if (Math.abs(a.x - b.x) < minHorizGap && Math.abs(a.y - b.y) < minVertGap) {
          const bothNegative = a.y < zeroY && b.y < zeroY;
          if (bothNegative) {
            if (b.y <= a.y) {
              b.y = a.y - minVertGap;
            } else {
              a.y = b.y - minVertGap;
            }
          } else if (b.y >= a.y) {
            b.y = a.y + minVertGap;
          } else {
            a.y = b.y + minVertGap;
          }
        }
      }
    }
  }
}

function createPairLinkRig(initialLabel: string): PairLinkRig {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    metalness: 0.2,
    roughness: 0.3,
    transparent: true,
    opacity: 0.85,
  });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1, 10), mat);
  const badge = createBadgeRig(initialLabel, '#38bdf8', '#e0f2fe', 1.02, 0.22, 320, 76, 26);
  group.add(tube, badge.sprite);
  return { group, tube, mat, badge };
}

function updatePairLinkRig(
  rig: PairLinkRig,
  x1: number,
  y1: number,
  z1: number,
  x2: number,
  y2: number,
  z2: number,
  uMj: number,
  label: string,
  active: boolean,
  badgeOffsetY = 0,
  badgeOffsetX = 0,
) {
  if (!active) {
    rig.group.visible = false;
    return;
  }
  rig.group.visible = true;
  _pA.set(x1, y1, z1);
  _pB.set(x2, y2, z2);
  _dir.subVectors(_pB, _pA);
  const len = _dir.length();
  if (len < 0.05) {
    rig.group.visible = false;
    return;
  }
  _mid.addVectors(_pA, _pB).multiplyScalar(0.5);
  _dir.normalize();
  _quat.setFromUnitVectors(UP_VEC, _dir);

  const isPos = uMj > 0.05;
  const isNeg = uMj < -0.05;
  const colHex = isPos ? 0xf97316 : isNeg ? 0x38bdf8 : 0x64748b;
  const borderCss = isPos ? '#fb923c' : isNeg ? '#38bdf8' : '#94a3b8';
  const textCss = isPos ? '#ffedd5' : isNeg ? '#e0f2fe' : '#e2e8f0';

  rig.mat.color.setHex(colHex);
  rig.mat.emissive.setHex(colHex);
  rig.tube.scale.set(1, Math.max(0.05, len - 0.36), 1);
  rig.tube.position.copy(_mid);
  rig.tube.quaternion.copy(_quat);

  const sign = uMj > 0 ? '+' : '';
  updateBadgeRig(rig.badge, `${label} ${sign}${uMj.toFixed(0)}mJ`, borderCss, textCss, 25);
  rig.badge.sprite.position.set(_mid.x + badgeOffsetX, _mid.y + badgeOffsetY, _mid.z + 0.14);
}

function createFloorGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#050b18';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.09)';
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
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 510, 510);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.anisotropy = maxAnisotropy;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const Potential91Viewport: React.FC<Potential91ViewportProps> = ({
  params,
  evaluation,
  viewMode,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const latestParamsRef = useRef<PotentialEnergy91Params>(params);
  const latestEvalRef = useRef<PotentialEnergy91Evaluation>(evaluation);
  const latestViewRef = useRef<'3d' | '2d'>(viewMode);
  const updateSceneRef = useRef<(() => void) | null>(null);
  const prevModeRef = useRef<PotentialEnergy91Mode>(params.mode);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040914');
    scene.fog = new THREE.FogExp2('#040914', 0.015);

    const perspCam = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
    perspCam.position.set(0.05, 2.7, 11.4);

    const aspect = width / height;
    const orthoSize = 3.92;
    const orthoCam = new THREE.OrthographicCamera(
      -orthoSize * aspect,
      orthoSize * aspect,
      orthoSize,
      -orthoSize,
      0.1,
      100,
    );
    orthoCam.position.set(-0.05, 1.5, 16);
    orthoCam.lookAt(-0.05, 1.5, 0);

    let activeCamera: THREE.Camera = latestViewRef.current === '2d' ? orthoCam : perspCam;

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
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    let pmrem: THREE.PMREMGenerator | null = null;
    let envTex: THREE.Texture | null = null;
    if (!isSoftwareGl) {
      pmrem = new THREE.PMREMGenerator(renderer);
      envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
    }

    const controls = new OrbitControls(perspCam, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.target.set(-0.05, 1.45, 0);
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 5.5;
    controls.maxDistance = 18;
    controls.update();

    // E&M Studio 3-point lighting: cool sky/navy Hemisphere + warm key + cyan rim
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0b162e, isSoftwareGl ? 1.4 : 0.9);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff5e8, isSoftwareGl ? 2.1 : 1.75);
    keyLight.position.set(5.5, 9.5, 6.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -5.5;
      keyLight.shadow.camera.right = 5.5;
      keyLight.shadow.camera.top = 5.5;
      keyLight.shadow.camera.bottom = -5.5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, isSoftwareGl ? 1.0 : 0.75);
    rimLight.position.set(-6, 4.5, -5);
    scene.add(rimLight);

    // Floor grid plane
    const floorTex = createFloorGridTexture(renderer.capabilities.getMaxAnisotropy());
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 46),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        color: 0xffffff,
        roughness: 0.85,
        metalness: 0.1,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const railMat = new THREE.MeshStandardMaterial({
      color: 0x0f1f3a,
      metalness: 0.45,
      roughness: 0.48,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.65,
      roughness: 0.24,
    });

    // =====================================================================
    // RIGHT-SIDE ZERO-PLANE SIGNED ENERGY PLINTH (x in [1.18, 2.90], zeroY = 1.26)
    // Positive bars grow UPWARD; Negative bars grow DOWNWARD from U = 0 shelf!
    // =====================================================================
    const plinthGroup = new THREE.Group();
    scene.add(plinthGroup);

    const zeroShelfY = 1.26;
    const zeroShelf = new THREE.Mesh(
      new THREE.BoxGeometry(1.74, 0.05, 0.72),
      new THREE.MeshStandardMaterial({
        color: 0x1e3a5f,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.22,
        metalness: 0.5,
        roughness: 0.25,
      }),
    );
    zeroShelf.position.set(2.04, zeroShelfY, 0);

    const plinthFootBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.78, 0.08, 0.76),
      new THREE.MeshStandardMaterial({ color: 0x0c192f, metalness: 0.5, roughness: 0.45 }),
    );
    plinthFootBase.position.set(2.04, 0.04, 0);

    const plinthLegL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, zeroShelfY, 12), chromeMat);
    plinthLegL.position.set(1.24, zeroShelfY * 0.5, -0.26);
    const plinthLegR = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, zeroShelfY, 12), chromeMat);
    plinthLegR.position.set(2.84, zeroShelfY * 0.5, -0.26);

    const zeroRefBadge = createBadgeRig('U = 0', '#38bdf8', '#bae6fd', 0.64, 0.19, 220, 68, 25);
    zeroRefBadge.sprite.position.set(0.92, zeroShelfY, 0.22);

    plinthGroup.add(zeroShelf, plinthFootBase, plinthLegL, plinthLegR, zeroRefBadge.sprite);

    const pillar1 = createSignedPillarRig(0xfbbf24, '#fbbf24', '#fef3c7', 'W_ext');
    const pillar2 = createSignedPillarRig(0xf43f5e, '#fb7185', '#ffe4e6', 'U_E');
    const pillar3 = createSignedPillarRig(0x38bdf8, '#38bdf8', '#e0f2fe', 'W_E');
    const pillar4 = createSignedPillarRig(0x10b981, '#34d399', '#d1fae5', 'K');
    plinthGroup.add(pillar1.group, pillar2.group, pillar3.group, pillar4.group);

    // =====================================================================
    // MODE 1: WORK FROM INFINITY OPTICAL RAIL (EK 9.1.A.1 & 9.1.A.2)
    // =====================================================================
    const infGroup = new THREE.Group();
    scene.add(infGroup);

    const infDeck = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.14, 0.92), railMat);
    infDeck.position.set(-0.92, 0.07, 0);
    const infRailFront = new THREE.Mesh(new THREE.BoxGeometry(3.58, 0.04, 0.05), chromeMat);
    infRailFront.position.set(-0.92, 0.16, 0.28);
    const infRailBack = new THREE.Mesh(new THREE.BoxGeometry(3.58, 0.04, 0.05), chromeMat);
    infRailBack.position.set(-0.92, 0.16, -0.28);
    infGroup.add(infDeck, infRailFront, infRailBack);

    const infQ1Rig = createChargeAssembly('q₁', 0.24, true);
    infQ1Rig.group.position.set(-2.32, 0.82, 0);
    const infQ2Rig = createChargeAssembly('q₂', 0.22, true);
    infGroup.add(infQ1Rig.group, infQ2Rig.group);

    // Glowing approach path from infinity (right end of rail) to q2
    const infApproachLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-0.8, 0.82, 0),
        new THREE.Vector3(0.82, 0.82, 0),
      ]),
      new THREE.LineDashedMaterial({ color: 0xfbbf24, dashSize: 0.14, gapSize: 0.08 }),
    );
    infApproachLine.computeLineDistances();
    const infOriginBadge = createBadgeRig('From r → ∞', '#fbbf24', '#fef3c7', 1.15, 0.22, 330, 74, 24);
    infOriginBadge.sprite.position.set(0.32, 1.32, 0);
    const infDistBadge = createBadgeRig('r = 1.40 m', '#38bdf8', '#e0f2fe', 1.12, 0.22, 320, 74, 25);
    infGroup.add(infApproachLine, infOriginBadge.sprite, infDistBadge.sprite);

    // Floating 3D U_E(r) curve ribbon above rail
    const infZeroCurveLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-2.05, 2.08, -0.28),
        new THREE.Vector3(0.65, 2.08, -0.28),
      ]),
      new THREE.LineDashedMaterial({ color: 0x64748b, dashSize: 0.12, gapSize: 0.08 }),
    );
    infZeroCurveLine.computeLineDistances();
    const infCurveLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x38bdf8 }),
    );
    const infCurveDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 16, 14),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.75,
        roughness: 0.2,
      }),
    );
    const infCurveBadge = createBadgeRig('U_E = +77 mJ', '#fbbf24', '#fef3c7', 1.32, 0.24, 380, 80, 26);
    infGroup.add(infZeroCurveLine, infCurveLine, infCurveDot, infCurveBadge.sprite);

    const infFExtArrow = createArrowRig(0xfbbf24, '#fbbf24', '#fef3c7', 'F_ext', 0.92);
    const infFElecArrow = createArrowRig(0xf43f5e, '#fb7185', '#ffe4e6', 'F_E', 0.92);
    infGroup.add(infFExtArrow.group, infFElecArrow.group);
    let lastInfCurveKey = '';

    // =====================================================================
    // MODE 2: TWO-CHARGE POTENTIAL WELL & RELEASE (EK 9.1.A.2 & 1.C)
    // =====================================================================
    const wellGroup = new THREE.Group();
    scene.add(wellGroup);

    const wellDeck = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.14, 1.15), railMat);
    wellDeck.position.set(-0.92, 0.07, 0);
    wellGroup.add(wellDeck);

    // Concentric radial energy rings centered around q1
    const wellRingMats: THREE.MeshBasicMaterial[] = [];
    for (let i = 0; i < 4; i++) {
      const rRing = 0.45 + i * 0.42;
      const mat = new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.34 - i * 0.06,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      wellRingMats.push(mat);
      const ringMesh = new THREE.Mesh(new THREE.RingGeometry(rRing - 0.025, rRing + 0.025, 36), mat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.set(-2.22, 0.16, 0);
      wellGroup.add(ringMesh);
    }

    const wellQ1Rig = createChargeAssembly('q₁', 0.24, true);
    wellQ1Rig.group.position.set(-2.22, 0.82, 0);
    const wellQ2Rig = createChargeAssembly('q₂', 0.22, true);
    wellGroup.add(wellQ1Rig.group, wellQ2Rig.group);

    // Floating 3D U_E(r) curve + constant E_tot line
    const wellZeroLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-1.95, 2.02, -0.25),
        new THREE.Vector3(0.75, 2.02, -0.25),
      ]),
      new THREE.LineDashedMaterial({ color: 0x64748b, dashSize: 0.1, gapSize: 0.08 }),
    );
    wellZeroLine.computeLineDistances();
    const wellEtotLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-1.95, 2.4, -0.25),
        new THREE.Vector3(0.75, 2.4, -0.25),
      ]),
      new THREE.LineDashedMaterial({ color: 0x10b981, dashSize: 0.12, gapSize: 0.06 }),
    );
    wellEtotLine.computeLineDistances();
    const wellCurveLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xf43f5e }),
    );
    const wellCurveDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 16, 14),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.8,
        roughness: 0.2,
      }),
    );
    const wellEtotBadge = createBadgeRig('E_tot = +108 mJ', '#34d399', '#d1fae5', 1.36, 0.23, 380, 78, 25);
    wellGroup.add(wellZeroLine, wellEtotLine, wellCurveLine, wellCurveDot, wellEtotBadge.sprite);

    const wellForceArrow = createArrowRig(0xf43f5e, '#fb7185', '#ffe4e6', 'F_E', 0.9);
    const wellVelArrow = createArrowRig(0x38bdf8, '#38bdf8', '#e0f2fe', 'v', 0.85);
    wellGroup.add(wellForceArrow.group, wellVelArrow.group);
    let lastWellCurveKey = '';

    // =====================================================================
    // MODE 3: MULTI-CHARGE PAIRWISE SUMMATION LATTICE (EK 9.1.A.3)
    // =====================================================================
    const pairGroup = new THREE.Group();
    scene.add(pairGroup);

    const pairStagePlate = new THREE.Mesh(
      new THREE.CylinderGeometry(1.72, 1.84, 0.12, 32),
      new THREE.MeshStandardMaterial({ color: 0x0c1a32, metalness: 0.45, roughness: 0.5 }),
    );
    pairStagePlate.position.set(-0.92, 0.06, 0);
    const pairStageRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.032, 10, 48),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
        metalness: 0.4,
        roughness: 0.25,
      }),
    );
    pairStageRim.rotation.x = Math.PI / 2;
    pairStageRim.position.set(-0.92, 0.13, 0);
    pairGroup.add(pairStagePlate, pairStageRim);

    const pairNodeRigs = [
      createChargeAssembly('q₁', 0.21, false),
      createChargeAssembly('q₂', 0.21, false),
      createChargeAssembly('q₃', 0.21, false),
      createChargeAssembly('q₄', 0.21, false),
    ];
    pairNodeRigs.forEach(r => pairGroup.add(r.group));

    // Up to 6 pair links (square has 6 pairs, triangle/line have 3)
    const pairLinkRigs: PairLinkRig[] = Array.from({ length: 6 }, (_, idx) =>
      createPairLinkRig(`U_${idx}`),
    );
    pairLinkRigs.forEach(r => pairGroup.add(r.group));

    const pairSummaryBadge = createBadgeRig('Σ U_ij = -64.2 mJ', '#38bdf8', '#e0f2fe', 1.62, 0.27, 420, 82, 27);
    pairSummaryBadge.sprite.position.set(-0.92, 2.98, 0);
    pairGroup.add(pairSummaryBadge.sprite);

    // =====================================================================
    // MODE 4: 3-CHARGE AXIS LANDSCAPE (EK 9.1.A.2 & 9.1.A.3)
    // =====================================================================
    const axisGroup = new THREE.Group();
    scene.add(axisGroup);

    const axisDeck = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.14, 0.92), railMat);
    axisDeck.position.set(-0.92, 0.07, 0);
    const axisRailF = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.04, 0.05), chromeMat);
    axisRailF.position.set(-0.92, 0.16, 0.28);
    const axisRailB = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.04, 0.05), chromeMat);
    axisRailB.position.set(-0.92, 0.16, -0.28);
    axisGroup.add(axisDeck, axisRailF, axisRailB);

    const axisQ1Rig = createChargeAssembly('q₁', 0.23, true);
    const axisQ2Rig = createChargeAssembly('q₂', 0.23, true);
    const axisQ3Rig = createChargeAssembly('q₃', 0.19, true);
    axisGroup.add(axisQ1Rig.group, axisQ2Rig.group, axisQ3Rig.group);

    const axisZeroLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-2.35, 2.02, -0.25),
        new THREE.Vector3(0.55, 2.02, -0.25),
      ]),
      new THREE.LineDashedMaterial({ color: 0x64748b, dashSize: 0.11, gapSize: 0.08 }),
    );
    axisZeroLine.computeLineDistances();
    const axisCurveLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x38bdf8 }),
    );
    const axisCurveDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 16, 14),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.78,
        roughness: 0.2,
      }),
    );
    const axisCurveBadge = createBadgeRig('U_sys(x)', '#38bdf8', '#e0f2fe', 1.36, 0.24, 380, 80, 26);
    const axisForceArrow = createArrowRig(0xfbbf24, '#fbbf24', '#fef3c7', 'F_x', 0.9);
    axisGroup.add(
      axisZeroLine,
      axisCurveLine,
      axisCurveDot,
      axisCurveBadge.sprite,
      axisForceArrow.group,
    );
    let lastAxisCurveKey = '';

    // =====================================================================
    // SCENE SYNCHRONIZATION FUNCTION
    // =====================================================================
    let suppressControlEvents = false;

    const updateScene = () => {
      const p = latestParamsRef.current;
      const ev = latestEvalRef.current;
      const vm = latestViewRef.current;

      activeCamera = vm === '2d' ? orthoCam : perspCam;
      controls.enabled = vm === '3d';

      if (prevModeRef.current !== p.mode) {
        prevModeRef.current = p.mode;
        suppressControlEvents = true;
        perspCam.position.set(0.05, 2.7, 11.4);
        controls.target.set(-0.05, 1.45, 0);
        controls.update();
        suppressControlEvents = false;
      }

      infGroup.visible = p.mode === 'work_from_inf';
      wellGroup.visible = p.mode === 'two_charge_well';
      pairGroup.visible = p.mode === 'multi_pair_sum';
      axisGroup.visible = p.mode === 'axis_landscape';
      plinthGroup.visible = p.showEnergyPillars;

      const px = [1.46, 1.85, 2.24, 2.63];

      // ─── MODE 1: WORK FROM INFINITY ───────────────────────────────────
      if (p.mode === 'work_from_inf') {
        const W = ev.workInf;
        updateChargeAssembly(infQ1Rig, W.q1MicroC, 'q₁');
        updateChargeAssembly(infQ2Rig, W.q2MicroC, 'q₂');

        const q1X = -2.32;
        const q2X = q1X + clamp91(W.rM * 0.68, 0.45, 2.78);
        infQ2Rig.group.position.set(q2X, 0.82, 0);
        // Stagger q1/q2 charge badges cleanly when close together
        const closePair = q2X - q1X < 1.25;
        infQ1Rig.badge.sprite.position.set(closePair ? -0.16 : 0, 0.50, 0.1);
        infQ2Rig.badge.sprite.position.set(closePair ? 0.18 : 0, closePair ? 0.78 : 0.50, 0.1);

        // Approach dashed beam from far right of rail to q2
        infApproachLine.visible = p.showRefGuides;
        infOriginBadge.sprite.visible = p.showRefGuides;
        infDistBadge.sprite.visible = p.showRefGuides;
        const aPos = infApproachLine.geometry.attributes.position as THREE.BufferAttribute;
        aPos.setXYZ(0, q2X + 0.28, 0.82, 0);
        aPos.setXYZ(1, 0.85, 0.82, 0);
        aPos.needsUpdate = true;
        infApproachLine.computeLineDistances();

        updateBadgeRig(infDistBadge, `r = ${W.rM.toFixed(2)} m`, '#38bdf8', '#e0f2fe', 25);
        infDistBadge.sprite.position.set((q1X + q2X) * 0.5, 0.24, 0.48);

        // Floating U_E(r) hyperbola curve
        const cKey = `${W.q1MicroC}|${W.q2MicroC}`;
        const uScaleRef = Math.max(40, Math.abs(pairEnergyMj(W.q1MicroC, W.q2MicroC, 0.6)));
        if (cKey !== lastInfCurveKey) {
          lastInfCurveKey = cKey;
          const pts: THREE.Vector3[] = [];
          for (let i = 0; i <= 38; i++) {
            const rVal = 0.55 + (3.45 * i) / 38;
            const wx = q1X + clamp91(rVal * 0.68, 0.45, 2.78);
            const uVal = pairEnergyMj(W.q1MicroC, W.q2MicroC, rVal);
            const wy = 2.08 + clamp91((uVal / uScaleRef) * 0.72, -0.76, 0.78);
            pts.push(new THREE.Vector3(wx, wy, -0.28));
          }
          infCurveLine.geometry.dispose();
          infCurveLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
          (infCurveLine.material as THREE.LineBasicMaterial).color.setHex(
            W.regime === 'repulsive' ? 0xf97316 : W.regime === 'attractive' ? 0x38bdf8 : 0x94a3b8,
          );
        }
        infZeroCurveLine.visible = p.showEnergyCurves;
        infCurveLine.visible = p.showEnergyCurves;
        infCurveDot.visible = p.showEnergyCurves;
        infCurveBadge.sprite.visible = p.showEnergyCurves;

        const dotY = 2.08 + clamp91((W.uExactMj / uScaleRef) * 0.72, -0.76, 0.78);
        infCurveDot.position.set(q2X, dotY, -0.28);
        const uSign = W.uExactMj > 0 ? '+' : '';
        updateBadgeRig(
          infCurveBadge,
          `U_E = ${uSign}${W.uExactMj.toFixed(1)} mJ`,
          W.regime === 'repulsive' ? '#fb923c' : W.regime === 'attractive' ? '#38bdf8' : '#94a3b8',
          W.regime === 'repulsive' ? '#ffedd5' : W.regime === 'attractive' ? '#e0f2fe' : '#e2e8f0',
          26,
        );
        infCurveBadge.sprite.position.set(
          clamp91(q2X, -1.55, 0.15),
          dotY + (W.uExactMj >= 0 ? 0.28 : -0.28),
          -0.12,
        );

        // Opposing F_ext & F_E force arrows on q2
        if (p.showForceVectors && Math.abs(W.fElectricN) > 1e-4) {
          const fLen = clamp91(Math.abs(W.fElectricN) * 6.5, 0.35, 1.05);
          const elecDirX = W.fElectricN >= 0 ? 1 : -1;
          setArrowVector(
            infFElecArrow,
            new THREE.Vector3(q2X + elecDirX * 0.28, 0.82, 0.08),
            new THREE.Vector3(elecDirX * fLen, 0, 0),
            `F_E ${(Math.abs(W.fElectricN) * 1000).toFixed(0)}mN`,
            '#fb7185',
            '#ffe4e6',
            new THREE.Vector3(elecDirX * 0.26, 0.32, 0.08),
            0xf43f5e,
          );
          setArrowVector(
            infFExtArrow,
            new THREE.Vector3(q2X - elecDirX * 0.28, 0.82, 0.08),
            new THREE.Vector3(-elecDirX * fLen, 0, 0),
            `F_ext ${(Math.abs(W.fExternalN) * 1000).toFixed(0)}mN`,
            '#fbbf24',
            '#fef3c7',
            new THREE.Vector3(-elecDirX * 0.16, -0.32, 0.08),
            0xfbbf24,
          );
        } else {
          infFElecArrow.group.visible = false;
          infFExtArrow.group.visible = false;
        }

        // Right-side signed pillars: W_ext, U_E, W_field, W_path
        const maxE = Math.max(40, Math.abs(W.uExactMj) * 1.15);
        const hScale = 1.15 / maxE;
        const posOrNegCol = W.uExactMj >= 0 ? 0xf97316 : 0x38bdf8;
        const posOrNegBorder = W.uExactMj >= 0 ? '#fb923c' : '#38bdf8';
        const posOrNegText = W.uExactMj >= 0 ? '#ffedd5' : '#e0f2fe';

        updateSignedPillarRig(
          pillar1,
          px[0],
          zeroShelfY,
          0,
          W.wExtExactMj * hScale,
          `W_ext ${W.wExtExactMj.toFixed(0)}`,
          '#fbbf24',
          '#fef3c7',
          0xfbbf24,
        );
        updateSignedPillarRig(
          pillar2,
          px[1],
          zeroShelfY,
          0,
          W.uExactMj * hScale,
          `U_E ${W.uExactMj.toFixed(0)}`,
          posOrNegBorder,
          posOrNegText,
          posOrNegCol,
        );
        updateSignedPillarRig(
          pillar3,
          px[2],
          zeroShelfY,
          0,
          W.wFieldExactMj * hScale,
          `W_E ${W.wFieldExactMj.toFixed(0)}`,
          '#818cf8',
          '#e0e7ff',
          0x818cf8,
        );
        updateSignedPillarRig(
          pillar4,
          px[3],
          zeroShelfY,
          0,
          W.wExtFromStartMj * hScale,
          `ΔU_f ${W.wExtFromStartMj.toFixed(0)}`,
          '#34d399',
          '#d1fae5',
          0x10b981,
        );
      }

      // ─── MODE 2: TWO-CHARGE WELL & RELEASE ────────────────────────────
      if (p.mode === 'two_charge_well') {
        const L = ev.well;
        updateChargeAssembly(wellQ1Rig, L.q1MicroC, 'q₁');
        updateChargeAssembly(wellQ2Rig, L.q2MicroC, 'q₂');

        const ringCol = L.regime === 'attractive' ? 0x0ea5e9 : L.regime === 'repulsive' ? 0xf43f5e : 0x64748b;
        wellRingMats.forEach(m => m.color.setHex(ringCol));

        const q1X = -2.22;
        const q2X = q1X + clamp91(L.rCurrentM * 0.68, 0.42, 2.85);
        wellQ2Rig.group.position.set(q2X, 0.82, 0);

        const cKey = `${L.q1MicroC}|${L.q2MicroC}`;
        const uRef = Math.max(45, Math.abs(pairEnergyMj(L.q1MicroC, L.q2MicroC, 0.55)));
        if (cKey !== lastWellCurveKey) {
          lastWellCurveKey = cKey;
          const pts: THREE.Vector3[] = [];
          for (let i = 0; i <= 38; i++) {
            const rVal = 0.5 + (3.6 * i) / 38;
            const wx = q1X + clamp91(rVal * 0.68, 0.42, 2.85);
            const uVal = pairEnergyMj(L.q1MicroC, L.q2MicroC, rVal);
            const wy = 2.02 + clamp91((uVal / uRef) * 0.78, -0.78, 0.82);
            pts.push(new THREE.Vector3(wx, wy, -0.25));
          }
          wellCurveLine.geometry.dispose();
          wellCurveLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
          (wellCurveLine.material as THREE.LineBasicMaterial).color.setHex(ringCol);
        }

        wellZeroLine.visible = p.showEnergyCurves;
        wellEtotLine.visible = p.showEnergyCurves;
        wellCurveLine.visible = p.showEnergyCurves;
        wellCurveDot.visible = p.showEnergyCurves;
        wellEtotBadge.sprite.visible = p.showEnergyCurves;

        const etotY = 2.02 + clamp91((L.totalEnergyMj / uRef) * 0.78, -0.78, 0.82);
        const ePos = wellEtotLine.geometry.attributes.position as THREE.BufferAttribute;
        ePos.setXYZ(0, -1.95, etotY, -0.25);
        ePos.setXYZ(1, 0.75, etotY, -0.25);
        ePos.needsUpdate = true;
        wellEtotLine.computeLineDistances();

        const dotY = 2.02 + clamp91((L.uCurrentMj / uRef) * 0.78, -0.78, 0.82);
        wellCurveDot.position.set(q2X, dotY, -0.25);

        const eSign = L.totalEnergyMj > 0 ? '+' : '';
        updateBadgeRig(wellEtotBadge, `E_tot = ${eSign}${L.totalEnergyMj.toFixed(1)} mJ`, '#34d399', '#d1fae5', 25);
        wellEtotBadge.sprite.position.set(-0.62, etotY + 0.25, -0.1);

        if (p.showForceVectors && Math.abs(L.fElectricN) > 1e-4) {
          const fLen = clamp91(Math.abs(L.fElectricN) * 5.8, 0.32, 0.95);
          const dirX = L.fElectricN >= 0 ? 1 : -1;
          setArrowVector(
            wellForceArrow,
            new THREE.Vector3(q2X + dirX * 0.28, 0.82, 0.08),
            new THREE.Vector3(dirX * fLen, 0, 0),
            `F_E ${(Math.abs(L.fElectricN) * 1000).toFixed(0)}mN`,
            '#fb7185',
            '#ffe4e6',
            new THREE.Vector3(0, 0.26, 0),
          );
        } else {
          wellForceArrow.group.visible = false;
        }

        if (p.showForceVectors && L.speedMs > 0.1) {
          const vDir = L.regime === 'attractive' ? -1 : 1;
          const vLen = clamp91(L.speedMs * 0.085, 0.3, 0.95);
          setArrowVector(
            wellVelArrow,
            new THREE.Vector3(q2X, 0.44, 0.24),
            new THREE.Vector3(vDir * vLen, 0, 0),
            `v=${L.speedMs.toFixed(1)}m/s`,
            '#38bdf8',
            '#e0f2fe',
            new THREE.Vector3(0, -0.24, 0),
          );
        } else {
          wellVelArrow.group.visible = false;
        }

        const maxE = Math.max(40, Math.abs(L.uInitialMj), Math.abs(L.uCurrentMj), L.kineticMj);
        const hScale = 1.15 / maxE;
        const uCol = L.uCurrentMj >= 0 ? 0xf97316 : 0x38bdf8;
        const uBorder = L.uCurrentMj >= 0 ? '#fb923c' : '#38bdf8';
        const uText = L.uCurrentMj >= 0 ? '#ffedd5' : '#e0f2fe';

        updateSignedPillarRig(pillar1, px[0], zeroShelfY, 0, L.uCurrentMj * hScale, `U_E ${L.uCurrentMj.toFixed(0)}`, uBorder, uText, uCol);
        updateSignedPillarRig(pillar2, px[1], zeroShelfY, 0, L.kineticMj * hScale, `K ${L.kineticMj.toFixed(0)}`, '#34d399', '#d1fae5', 0x10b981, L.kineticMj < 0.2);
        updateSignedPillarRig(pillar3, px[2], zeroShelfY, 0, L.totalEnergyMj * hScale, `E_t ${L.totalEnergyMj.toFixed(0)}`, '#fbbf24', '#fef3c7', 0xfbbf24);
        updateSignedPillarRig(pillar4, px[3], zeroShelfY, 0, L.uInitialMj * hScale, `U₀ ${L.uInitialMj.toFixed(0)}`, '#818cf8', '#e0e7ff', 0x818cf8);
      }

      // ─── MODE 3: MULTI-CHARGE PAIRWISE SUM ────────────────────────────
      if (p.mode === 'multi_pair_sum') {
        const M = ev.multiPair;
        const centerX = -0.92;
        const centerY = 1.48;
        const geomScale = M.geometry === 'line' ? 0.92 : 1.08;

        const nodeWorldPos: Array<{ x: number; y: number; z: number }> = [];
        for (let idx = 0; idx < 4; idx++) {
          const node = M.nodes[idx];
          const rig = pairNodeRigs[idx];
          if (!node) {
            rig.group.visible = false;
            nodeWorldPos.push({ x: 0, y: 0, z: 0 });
            continue;
          }
          rig.group.visible = true;
          const wx = centerX + node.x * geomScale;
          const wy = centerY + node.y * geomScale;
          const wz = 0;
          rig.group.position.set(wx, wy, wz);
          updateChargeAssembly(rig, node.qMicroC, node.label, !node.active);
          // Position badge cleanly outward from centroid so edge pair badges have ample room
          const outX = node.x === 0 ? 0 : Math.sign(node.x) * (M.geometry === 'square' ? 0.52 : 0.34);
          const outY = node.y >= 0 ? 0.44 : -0.44;
          rig.badge.sprite.position.set(outX, outY, 0.12);
          nodeWorldPos.push({ x: wx, y: wy, z: wz });
        }

        // Update all pairwise interaction bond tubes & midpoint energy badges
        for (let idx = 0; idx < 6; idx++) {
          const pair = M.pairs[idx];
          const link = pairLinkRigs[idx];
          if (!pair) {
            link.group.visible = false;
            continue;
          }
          const posA = nodeWorldPos[pair.i - 1];
          const posB = nodeWorldPos[pair.j - 1];
          // Stagger diagonals & line pairs cleanly so badges never collide
          let offX = 0;
          let offY = 0;
          if (M.geometry === 'line' && pair.i === 1 && pair.j === 3) {
            offY = 0.48;
          } else if (M.geometry === 'square') {
            if (pair.id === '1-3') {
              offX = -0.32;
              offY = 0.2;
            } else if (pair.id === '2-4') {
              offX = 0.32;
              offY = -0.2;
            } else if (pair.id === '1-2') {
              offY = -0.26;
            } else if (pair.id === '3-4') {
              offY = 0.26;
            } else if (pair.id === '1-4') {
              offX = -0.42;
            } else if (pair.id === '2-3') {
              offX = 0.42;
            }
          } else if (M.geometry === 'triangle') {
            if (pair.id === '1-2') offY = -0.26;
            if (pair.id === '1-3') offX = -0.36;
            if (pair.id === '2-3') offX = 0.36;
          }

          updatePairLinkRig(
            link,
            posA.x,
            posA.y,
            posA.z,
            posB.x,
            posB.y,
            posB.z,
            pair.uMj,
            pair.label,
            pair.active && p.showEnergyCurves,
            offY,
            offX,
          );
        }

        const sumSign = M.uActiveSystemMj > 0 ? '+' : '';
        updateBadgeRig(
          pairSummaryBadge,
          `U_sys = ${sumSign}${M.uActiveSystemMj.toFixed(1)} mJ (${M.pairs.filter(pr => pr.active).length}/${M.pairCount} pairs)`,
          M.regime === 'repulsive' ? '#fb923c' : M.regime === 'attractive' ? '#38bdf8' : '#94a3b8',
          M.regime === 'repulsive' ? '#ffedd5' : M.regime === 'attractive' ? '#e0f2fe' : '#e2e8f0',
          26,
        );

        // Pillars: first 3 pair terms (or +Pairs / -Pairs / Step ΔW / Total U_sys for square)
        const maxVal = Math.max(
          35,
          Math.abs(M.uActiveSystemMj),
          Math.abs(M.positivePairSumMj),
          Math.abs(M.negativePairSumMj),
          ...M.pairs.map(pr => Math.abs(pr.uMj)),
        );
        const hScale = 1.15 / maxVal;

        if (M.geometry === 'square') {
          updateSignedPillarRig(pillar1, px[0], zeroShelfY, 0, M.positivePairSumMj * hScale, `Σ+ ${M.positivePairSumMj.toFixed(0)}`, '#fb923c', '#ffedd5', 0xf97316, M.positivePairSumMj < 0.1);
          updateSignedPillarRig(pillar2, px[1], zeroShelfY, 0, M.negativePairSumMj * hScale, `Σ− ${M.negativePairSumMj.toFixed(0)}`, '#38bdf8', '#e0f2fe', 0x38bdf8, Math.abs(M.negativePairSumMj) < 0.1);
          const lastStepW = M.stepWorks[M.activeStep - 1]?.deltaWMj ?? 0;
          updateSignedPillarRig(pillar3, px[2], zeroShelfY, 0, lastStepW * hScale, `ΔW${M.activeStep} ${lastStepW.toFixed(0)}`, '#fbbf24', '#fef3c7', 0xfbbf24);
          updateSignedPillarRig(pillar4, px[3], zeroShelfY, 0, M.uActiveSystemMj * hScale, `U_sys ${M.uActiveSystemMj.toFixed(0)}`, '#34d399', '#d1fae5', 0x10b981);
        } else {
          const p0 = M.pairs[0];
          const p1 = M.pairs[1];
          const p2 = M.pairs[2];
          updateSignedPillarRig(pillar1, px[0], zeroShelfY, 0, (p0?.active ? p0.uMj : 0) * hScale, `U₁₂ ${(p0?.active ? p0.uMj : 0).toFixed(0)}`, p0 && p0.uMj < 0 ? '#38bdf8' : '#fb923c', '#f8fafc', p0 && p0.uMj < 0 ? 0x38bdf8 : 0xf97316, !p0?.active);
          updateSignedPillarRig(pillar2, px[1], zeroShelfY, 0, (p1?.active ? p1.uMj : 0) * hScale, `U₁₃ ${(p1?.active ? p1.uMj : 0).toFixed(0)}`, p1 && p1.uMj < 0 ? '#38bdf8' : '#fb923c', '#f8fafc', p1 && p1.uMj < 0 ? 0x38bdf8 : 0xf97316, !p1?.active);
          updateSignedPillarRig(pillar3, px[2], zeroShelfY, 0, (p2?.active ? p2.uMj : 0) * hScale, `U₂₃ ${(p2?.active ? p2.uMj : 0).toFixed(0)}`, p2 && p2.uMj < 0 ? '#38bdf8' : '#fb923c', '#f8fafc', p2 && p2.uMj < 0 ? 0x38bdf8 : 0xf97316, !p2?.active);
          updateSignedPillarRig(pillar4, px[3], zeroShelfY, 0, M.uActiveSystemMj * hScale, `U_sys ${M.uActiveSystemMj.toFixed(0)}`, '#fbbf24', '#fef3c7', 0xfbbf24);
        }
      }

      // ─── MODE 4: 3-CHARGE AXIS LANDSCAPE ──────────────────────────────
      if (p.mode === 'axis_landscape') {
        const A = ev.axis;
        const leftX = -2.28;
        const rightX = 0.44;
        const midX = (leftX + rightX) * 0.5;
        const halfWorld = (rightX - leftX) * 0.5;

        axisQ1Rig.group.position.set(leftX, 0.82, 0);
        axisQ2Rig.group.position.set(rightX, 0.82, 0);
        const probeWorldX = midX + (A.probeXM / A.halfSpanM) * halfWorld;
        axisQ3Rig.group.position.set(probeWorldX, 0.82, 0);

        updateChargeAssembly(axisQ1Rig, A.q1MicroC, 'q₁');
        updateChargeAssembly(axisQ2Rig, A.q2MicroC, 'q₂');
        updateChargeAssembly(axisQ3Rig, A.q3MicroC, 'q₃');
        axisQ3Rig.badge.sprite.position.set(0, -0.5, 0.25);

        const cKey = `${A.q1MicroC}|${A.q2MicroC}|${A.q3MicroC}|${A.halfSpanM}`;
        const maxSampleX = A.halfSpanM * 0.72;
        const sampleScaleRef = Math.max(
          60,
          Math.abs(A.uTotalSystemMj),
          Math.abs(
            A.u12Mj +
              pairEnergyMj(A.q1MicroC, A.q3MicroC, A.halfSpanM * 0.3) +
              pairEnergyMj(A.q2MicroC, A.q3MicroC, A.halfSpanM * 1.7),
          ),
        );
        if (cKey !== lastAxisCurveKey) {
          lastAxisCurveKey = cKey;
          const pts: THREE.Vector3[] = [];
          for (let i = 0; i <= 40; i++) {
            const xv = -maxSampleX + (2 * maxSampleX * i) / 40;
            const wx = midX + (xv / A.halfSpanM) * halfWorld;
            const uVal =
              A.u12Mj +
              pairEnergyMj(A.q1MicroC, A.q3MicroC, xv + A.halfSpanM) +
              pairEnergyMj(A.q2MicroC, A.q3MicroC, A.halfSpanM - xv);
            const wy = 2.02 + clamp91((uVal / sampleScaleRef) * 0.78, -0.78, 0.82);
            pts.push(new THREE.Vector3(wx, wy, -0.25));
          }
          axisCurveLine.geometry.dispose();
          axisCurveLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
        }

        axisZeroLine.visible = p.showEnergyCurves;
        axisCurveLine.visible = p.showEnergyCurves;
        axisCurveDot.visible = p.showEnergyCurves;
        axisCurveBadge.sprite.visible = p.showEnergyCurves;

        const dotY = 2.02 + clamp91((A.uTotalSystemMj / sampleScaleRef) * 0.78, -0.78, 0.82);
        axisCurveDot.position.set(probeWorldX, dotY, -0.25);
        const signU = A.uTotalSystemMj > 0 ? '+' : '';
        updateBadgeRig(axisCurveBadge, `U_sys = ${signU}${A.uTotalSystemMj.toFixed(1)} mJ`, '#38bdf8', '#e0f2fe', 25);
        axisCurveBadge.sprite.position.set(clamp91(probeWorldX, -1.65, -0.1), dotY + 0.3, -0.1);

        if (p.showForceVectors && Math.abs(A.fNetXN) > 1e-4) {
          const fLen = clamp91(Math.abs(A.fNetXN) * 5.2, 0.28, 0.92);
          const dirX = A.fNetXN >= 0 ? 1 : -1;
          setArrowVector(
            axisForceArrow,
            new THREE.Vector3(probeWorldX, 1.18, 0.14),
            new THREE.Vector3(dirX * fLen, 0, 0),
            `F_x ${(A.fNetXN * 1000).toFixed(0)}mN`,
            '#fbbf24',
            '#fef3c7',
            new THREE.Vector3(0, 0.24, 0),
          );
        } else {
          axisForceArrow.group.visible = false;
        }

        const maxE = Math.max(45, Math.abs(A.u12Mj), Math.abs(A.u13Mj), Math.abs(A.u23Mj), Math.abs(A.uTotalSystemMj));
        const hScale = 1.15 / maxE;
        updateSignedPillarRig(pillar1, px[0], zeroShelfY, 0, A.u13Mj * hScale, `U₁₃ ${A.u13Mj.toFixed(0)}`, A.u13Mj < 0 ? '#38bdf8' : '#fb923c', '#f8fafc', A.u13Mj < 0 ? 0x38bdf8 : 0xf97316);
        updateSignedPillarRig(pillar2, px[1], zeroShelfY, 0, A.u23Mj * hScale, `U₂₃ ${A.u23Mj.toFixed(0)}`, A.u23Mj < 0 ? '#38bdf8' : '#fb923c', '#f8fafc', A.u23Mj < 0 ? 0x38bdf8 : 0xf97316);
        updateSignedPillarRig(pillar3, px[2], zeroShelfY, 0, A.u12Mj * hScale, `U₁₂ ${A.u12Mj.toFixed(0)}`, '#818cf8', '#e0e7ff', 0x818cf8);
        updateSignedPillarRig(pillar4, px[3], zeroShelfY, 0, A.uTotalSystemMj * hScale, `U_sys ${A.uTotalSystemMj.toFixed(0)}`, '#fbbf24', '#fef3c7', 0xfbbf24);
      }

      resolvePillarBadgeOverlaps([pillar1, pillar2, pillar3, pillar4]);
    };

    // Coalesced render scheduler with WebGL2 fenceSync pacing on software WebGL
    let rafId = 0;
    let timerId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        timerId = window.setTimeout(cb, 20);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      let polls = 0;
      const poll = () => {
        if (disposed) return;
        polls += 1;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED && polls < 30) {
          timerId = window.setTimeout(poll, 4);
        } else {
          if (sync) gl.deleteSync(sync);
          timerId = window.setTimeout(cb, 16);
        }
      };
      timerId = window.setTimeout(poll, 4);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      rafId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        updateScene();
        if (latestViewRef.current === '3d') {
          suppressControlEvents = true;
          controls.update();
          suppressControlEvents = false;
        }
        renderer.render(scene, activeCamera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const onControlChange = () => {
      if (!suppressControlEvents) requestRender();
    };

    updateSceneRef.current = requestRender;
    controls.addEventListener('change', onControlChange);

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const asp = w / h;
      perspCam.aspect = asp;
      perspCam.updateProjectionMatrix();
      orthoCam.left = -orthoSize * asp;
      orthoCam.right = orthoSize * asp;
      orthoCam.top = orthoSize;
      orthoCam.bottom = -orthoSize;
      orthoCam.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, activeCamera);
    }
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('change', onControlChange);
      unregisterSceneCamera();
      controls.dispose();
      floorTex.dispose();
      envTex?.dispose();
      pmrem?.dispose();
      renderer.dispose();
      updateSceneRef.current = null;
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
      ref={containerRef}
      data-testid="potential91-viewport"
      data-mode={params.mode}
      data-view={viewMode}
      className="h-full w-full cursor-grab active:cursor-grabbing"
    />
  );
};
