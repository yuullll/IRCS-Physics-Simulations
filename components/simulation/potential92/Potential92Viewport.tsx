'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Potential92Evaluation,
  Potential92Mode,
  Potential92Params,
  clamp92,
  evaluateGradientPotentialAt,
  evaluateSuperpositionFieldAt,
} from '@/lib/physics/electric-potential-9-2';

interface Potential92ViewportProps {
  params: Potential92Params;
  evaluation: Potential92Evaluation;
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

interface ChargeNodeRig {
  group: THREE.Group;
  core: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  ring: THREE.Mesh;
  ringMat: THREE.MeshStandardMaterial;
  pin: THREE.Mesh;
  badge: BadgeRig;
}

const UP_VEC = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _mid = new THREE.Vector3();
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _vec = new THREE.Vector3();
const _off = new THREE.Vector3();
const _col = new THREE.Color();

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

function chargeStyle(q: number) {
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
  scaleX = 1.24,
  scaleY = 0.25,
  canvasW = 380,
  canvasH = 80,
  baseFontPx = 27,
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
  baseFontPx = 27,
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
  showBadge = true,
): ArrowRig {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.35,
    metalness: 0.22,
    roughness: 0.32,
  });
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028 * radiusScale, 0.028 * radiusScale, 1, 12),
    mat,
  );
  const head = new THREE.Mesh(
    new THREE.ConeGeometry(0.082 * radiusScale, 0.22 * radiusScale, 14),
    mat,
  );
  group.add(shaft, head);
  const badge = createBadgeRig(initialLabel, borderCss, textCss, 1.15, 0.24, 340, 76, 26);
  badge.sprite.visible = showBadge;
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
  showBadge = true,
) {
  const len = vec.length();
  if (len < 0.06) {
    rig.group.visible = false;
    return;
  }
  rig.group.visible = true;
  if (overrideColorHex !== undefined) {
    rig.mat.color.setHex(overrideColorHex);
    rig.mat.emissive.setHex(overrideColorHex);
  }
  _dir.copy(vec).normalize();
  const headLen = Math.min(0.22, len * 0.38);
  const shaftLen = Math.max(0.02, len - headLen);
  _quat.setFromUnitVectors(UP_VEC, _dir);

  rig.shaft.position.copy(origin).addScaledVector(_dir, shaftLen * 0.5);
  rig.shaft.quaternion.copy(_quat);
  rig.shaft.scale.set(1, shaftLen, 1);

  rig.head.position.copy(origin).addScaledVector(_dir, shaftLen + headLen * 0.5);
  rig.head.quaternion.copy(_quat);

  rig.badge.sprite.visible = showBadge && label.length > 0;
  if (rig.badge.sprite.visible) {
    updateBadgeRig(rig.badge, label, borderCss, textCss, 25);
    rig.badge.sprite.position
      .copy(origin)
      .addScaledVector(_dir, len * 0.6)
      .add(badgeOffset);
  }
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
    metalness: 0.2,
    roughness: 0.32,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: colorHex,
    emissiveIntensity: 0.42,
    metalness: 0.35,
    roughness: 0.24,
  });
  const column = new THREE.Mesh(new THREE.BoxGeometry(0.21, 1, 0.21), mat);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.24), capMat);
  group.add(column, cap);
  const badge = createBadgeRig(initialLabel, borderCss, textCss, 0.92, 0.2, 300, 68, 22);
  group.add(badge.sprite);
  return { group, column, cap, mat, capMat, badge };
}

function updateSignedPillar(
  rig: SignedPillarRig,
  x: number,
  z: number,
  zeroShelfY: number,
  signedVal: number,
  maxAbs: number,
  maxBarHeight: number,
  label: string,
  posHex: number,
  negHex: number,
  posBorder: string,
  negBorder: string,
  posText: string,
  negText: string,
) {
  const frac = clamp92(signedVal / Math.max(1e-3, maxAbs), -1, 1);
  const h = Math.max(0.055, Math.abs(frac) * maxBarHeight);
  const isNeg = signedVal < -1e-4;
  const hex = isNeg ? negHex : posHex;
  const border = isNeg ? negBorder : posBorder;
  const text = isNeg ? negText : posText;

  rig.mat.color.setHex(hex);
  rig.mat.emissive.setHex(hex);
  rig.capMat.emissive.setHex(hex);

  rig.column.scale.set(1, h, 1);
  if (isNeg) {
    rig.column.position.set(x, zeroShelfY - h * 0.5, z);
    rig.cap.position.set(x, zeroShelfY - h - 0.02, z);
    rig.badge.sprite.position.set(x, zeroShelfY - h - 0.22, z + 0.14);
  } else {
    rig.column.position.set(x, zeroShelfY + h * 0.5, z);
    rig.cap.position.set(x, zeroShelfY + h + 0.02, z);
    rig.badge.sprite.position.set(x, zeroShelfY + h + 0.24, z + 0.14);
  }
  updateBadgeRig(rig.badge, label, border, text, 23);
}

function resolvePillarBadgeOverlaps(pillars: SignedPillarRig[], zeroShelfY: number) {
  const visible = pillars.filter(p => p.group.visible && p.badge.sprite.visible);
  // Separate positive badges upward and negative badges downward so they never overlap
  const pos = visible
    .filter(p => p.badge.sprite.position.y >= zeroShelfY)
    .sort((a, b) => a.badge.sprite.position.y - b.badge.sprite.position.y);
  for (let i = 1; i < pos.length; i++) {
    const prev = pos[i - 1].badge.sprite.position;
    const cur = pos[i].badge.sprite.position;
    if (Math.abs(cur.x - prev.x) < 0.72 && cur.y - prev.y < 0.26) {
      cur.y = prev.y + 0.27;
    }
  }
  const neg = visible
    .filter(p => p.badge.sprite.position.y < zeroShelfY)
    .sort((a, b) => b.badge.sprite.position.y - a.badge.sprite.position.y);
  for (let i = 1; i < neg.length; i++) {
    const prev = neg[i - 1].badge.sprite.position;
    const cur = neg[i].badge.sprite.position;
    if (Math.abs(cur.x - prev.x) < 0.72 && prev.y - cur.y < 0.26) {
      cur.y = prev.y - 0.27;
    }
  }
}

function createChargeNodeRig(initialLabel: string): ChargeNodeRig {
  const group = new THREE.Group();
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 0.45,
    metalness: 0.28,
    roughness: 0.22,
  });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.19, 24, 24), coreMat);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xf43f5e,
    emissiveIntensity: 0.42,
    metalness: 0.55,
    roughness: 0.2,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.018, 10, 32), ringMat);
  ring.rotation.x = Math.PI * 0.46;
  const pin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.036, 1, 10),
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.5,
      roughness: 0.4,
    }),
  );
  const badge = createBadgeRig(initialLabel, '#fb7185', '#ffe4e6', 1.15, 0.24, 340, 76, 25);
  group.add(core, ring, pin, badge.sprite);
  return { group, core, coreMat, ring, ringMat, pin, badge };
}

function setSegmentCylinder(mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
  _dir.subVectors(b, a);
  const len = _dir.length();
  if (len < 1e-4) {
    mesh.visible = false;
    return;
  }
  mesh.visible = true;
  _mid.addVectors(a, b).multiplyScalar(0.5);
  _dir.normalize();
  _quat.setFromUnitVectors(UP_VEC, _dir);
  mesh.position.copy(_mid);
  mesh.quaternion.copy(_quat);
  mesh.scale.set(1, len, 1);
}

/** Marching-squares isoline builder for scalar V(x,y) on a rectangular grid */
function buildIsolineSegments(
  sources: Array<{ qMicroC: number; x: number; y: number }>,
  levelsKV: number[],
  deckCenterX: number,
  scale: number,
  yHeight: number,
): { positions: Float32Array; colors: Float32Array } {
  const nx = 30;
  const ny = 24;
  const xMin = -2.55;
  const xMax = 2.55;
  const yMin = -1.95;
  const yMax = 1.95;

  const grid = new Float32Array((nx + 1) * (ny + 1));
  for (let iy = 0; iy <= ny; iy++) {
    const py = yMin + ((yMax - yMin) * iy) / ny;
    for (let ix = 0; ix <= nx; ix++) {
      const px = xMin + ((xMax - xMin) * ix) / nx;
      grid[iy * (nx + 1) + ix] = evaluateSuperpositionFieldAt(sources as never, px, py, 0.24).vKV;
    }
  }

  const posOut: number[] = [];
  const colOut: number[] = [];

  for (const level of levelsKV) {
    if (Math.abs(level) < 0.01) {
      _col.setHex(0xe2e8f0);
    } else if (level > 0) {
      _col.setHex(level >= 15 ? 0xfb7185 : 0xfbbf24);
    } else {
      _col.setHex(level <= -15 ? 0x38bdf8 : 0x22d3ee);
    }

    for (let iy = 0; iy < ny; iy++) {
      const y0 = yMin + ((yMax - yMin) * iy) / ny;
      const y1 = yMin + ((yMax - yMin) * (iy + 1)) / ny;
      for (let ix = 0; ix < nx; ix++) {
        const x0 = xMin + ((xMax - xMin) * ix) / nx;
        const x1 = xMin + ((xMax - xMin) * (ix + 1)) / nx;

        const v00 = grid[iy * (nx + 1) + ix] - level;
        const v10 = grid[iy * (nx + 1) + (ix + 1)] - level;
        const v11 = grid[(iy + 1) * (nx + 1) + (ix + 1)] - level;
        const v01 = grid[(iy + 1) * (nx + 1) + ix] - level;

        const crossings: Array<[number, number]> = [];
        // Bottom edge (00 -> 10)
        if ((v00 < 0 && v10 >= 0) || (v00 >= 0 && v10 < 0)) {
          const t = v00 / (v00 - v10);
          crossings.push([x0 + t * (x1 - x0), y0]);
        }
        // Right edge (10 -> 11)
        if ((v10 < 0 && v11 >= 0) || (v10 >= 0 && v11 < 0)) {
          const t = v10 / (v10 - v11);
          crossings.push([x1, y0 + t * (y1 - y0)]);
        }
        // Top edge (01 -> 11)
        if ((v01 < 0 && v11 >= 0) || (v01 >= 0 && v11 < 0)) {
          const t = v01 / (v01 - v11);
          crossings.push([x0 + t * (x1 - x0), y1]);
        }
        // Left edge (00 -> 01)
        if ((v00 < 0 && v01 >= 0) || (v00 >= 0 && v01 < 0)) {
          const t = v00 / (v00 - v01);
          crossings.push([x0, y0 + t * (y1 - y0)]);
        }

        if (crossings.length >= 2) {
          for (let k = 0; k + 1 < crossings.length; k += 2) {
            const [ax, ay] = crossings[k];
            const [bx, by] = crossings[k + 1];
            posOut.push(
              deckCenterX + ax * scale,
              yHeight,
              -ay * scale,
              deckCenterX + bx * scale,
              yHeight,
              -by * scale,
            );
            colOut.push(_col.r, _col.g, _col.b, _col.r, _col.g, _col.b);
          }
        }
      }
    }
  }

  return {
    positions: new Float32Array(posOut),
    colors: new Float32Array(colOut),
  };
}

function getCameraTargetForMode(
  mode: Potential92Mode,
  viewMode: '3d' | '2d',
): { pos: [number, number, number]; target: [number, number, number] } {
  if (viewMode === '2d') {
    if (mode === 'scalar_superposition' || mode === 'line_integral_path') {
      return { pos: [-0.72, 10.6, 0.12], target: [-0.72, 0.05, 0.0] };
    }
    return { pos: [0.15, 1.08, 12.2], target: [0.15, 1.08, 0.0] };
  }
  if (mode === 'scalar_superposition') {
    return { pos: [0.15, 6.2, 9.6], target: [0.1, 0.45, 0.0] };
  }
  if (mode === 'continuous_integral') {
    return { pos: [0.35, 4.3, 9.6], target: [0.15, 0.8, 0.0] };
  }
  if (mode === 'gradient_e_from_v') {
    return { pos: [0.18, 4.1, 9.7], target: [0.12, 0.95, 0.0] };
  }
  return { pos: [0.15, 5.6, 9.3], target: [0.12, 0.55, 0.0] };
}

export const Potential92Viewport: React.FC<Potential92ViewportProps> = ({
  params,
  evaluation,
  viewMode,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const paramsRef = useRef(params);
  const evalRef = useRef(evaluation);
  const viewModeRef = useRef(viewMode);
  const syncSceneRef = useRef<(() => void) | null>(null);
  const resetCamRef = useRef<((mode: Potential92Mode, vm: '3d' | '2d') => void) | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0d14);
    scene.fog = new THREE.FogExp2(0x0a0d14, 0.02);

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(240, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    const initCam = getCameraTargetForMode(paramsRef.current.mode, viewModeRef.current);
    camera.position.set(...initCam.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    let pmremGen: THREE.PMREMGenerator | null = null;
    if (!isSoftwareGl) {
      pmremGen = new THREE.PMREMGenerator(renderer);
      scene.environment = pmremGen.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.55;
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3.2;
    controls.maxDistance = 17.0;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(...initCam.target);
    controls.update();

    // Lighting
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0b152a, 0.95);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xf8fafc, 1.35);
    keyLight.position.set(5.5, 9.5, 7.5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.72);
    rimLight.position.set(-6.5, 4.5, -5.5);
    scene.add(rimLight);

    // =========================================================================
    // OPTICAL DECK BASEPLATE (Centered left-of-center to balance the plinth)
    // =========================================================================
    const DECK_CX = -0.82;
    const deckGroup = new THREE.Group();
    scene.add(deckGroup);

    const deckPlate = new THREE.Mesh(
      new THREE.BoxGeometry(5.1, 0.14, 4.2),
      new THREE.MeshStandardMaterial({
        color: 0x0b162c,
        metalness: 0.35,
        roughness: 0.62,
      }),
    );
    deckPlate.position.set(DECK_CX, -0.07, 0);
    deckGroup.add(deckPlate);

    const deckFrame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(5.12, 0.15, 4.22)),
      new THREE.LineBasicMaterial({ color: 0x1e40af, transparent: true, opacity: 0.5 }),
    );
    deckFrame.position.set(DECK_CX, -0.07, 0);
    deckGroup.add(deckFrame);

    const gridHelper = new THREE.GridHelper(4.8, 16, 0x1d4ed8, 0x112442);
    gridHelper.position.set(DECK_CX, 0.006, 0);
    gridHelper.scale.set(1.02, 1, 0.84);
    deckGroup.add(gridHelper);

    // =========================================================================
    // RIGHT-SIDE ZERO-PLANE SIGNED VOLTAGE PLINTH
    // =========================================================================
    const ZERO_SHELF_Y = 1.24;
    const PLINTH_Z = -0.25;
    const plinthGroup = new THREE.Group();
    scene.add(plinthGroup);

    const plinthBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.1, 0.66),
      new THREE.MeshStandardMaterial({ color: 0x0f1f3d, metalness: 0.45, roughness: 0.5 }),
    );
    plinthBase.position.set(2.26, -0.05, PLINTH_Z);
    plinthGroup.add(plinthBase);

    const zeroShelf = new THREE.Mesh(
      new THREE.BoxGeometry(1.44, 0.025, 0.64),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.48,
      }),
    );
    zeroShelf.position.set(2.26, ZERO_SHELF_Y, PLINTH_Z);
    plinthGroup.add(zeroShelf);

    // Compact V = 0 badge pinned cleanly to the LEFT shelf edge (clear of columns)
    const zeroShelfBadge = createBadgeRig('V = 0', '#38bdf8', '#e0f2fe', 0.56, 0.17, 170, 56, 23);
    zeroShelfBadge.sprite.position.set(1.46, ZERO_SHELF_Y + 0.02, PLINTH_Z + 0.18);
    plinthGroup.add(zeroShelfBadge.sprite);

    const plinthCols = [
      createSignedPillarRig(0xf43f5e, '#fb7185', '#ffe4e6', 'V'),
      createSignedPillarRig(0x38bdf8, '#38bdf8', '#e0f2fe', 'E'),
      createSignedPillarRig(0x10b981, '#34d399', '#d1fae5', 'U'),
    ];
    plinthCols.forEach(p => plinthGroup.add(p.group));
    const PLINTH_XS = [1.86, 2.26, 2.66];

    // =========================================================================
    // MODE 1: SCALAR SUPERPOSITION & EQUIPOTENTIAL ISOLINES
    // =========================================================================
    const supGroup = new THREE.Group();
    scene.add(supGroup);

    // Sculpted potential heightfield mesh
    const surfNX = 42;
    const surfNZ = 32;
    const surfGeo = new THREE.PlaneGeometry(4.4, 3.4, surfNX, surfNZ);
    surfGeo.rotateX(-Math.PI / 2);
    const surfVertCount = surfGeo.attributes.position.count;
    const surfColors = new Float32Array(surfVertCount * 3);
    surfGeo.setAttribute('color', new THREE.BufferAttribute(surfColors, 3));

    const surfMesh = new THREE.Mesh(
      surfGeo,
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        metalness: 0.14,
        roughness: 0.42,
      }),
    );
    surfMesh.position.set(DECK_CX, 0, 0);
    supGroup.add(surfMesh);

    const surfWire = new THREE.Mesh(
      surfGeo,
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.14,
      }),
    );
    surfWire.position.set(DECK_CX, 0.005, 0);
    supGroup.add(surfWire);

    // Isoline contour segments on the deck
    const isolineGeo = new THREE.BufferGeometry();
    const isolineLines = new THREE.LineSegments(
      isolineGeo,
      new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.92 }),
    );
    supGroup.add(isolineLines);

    // Up to 4 source charge nodes
    const supChargeNodes = [
      createChargeNodeRig('q₁'),
      createChargeNodeRig('q₂'),
      createChargeNodeRig('q₃'),
      createChargeNodeRig('q₄'),
    ];
    supChargeNodes.forEach(n => supGroup.add(n.group));

    // Probe P assembly (sphere on deck + drop line to surface + E arrow + tangent isoline bar)
    const supProbeSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 20, 20),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.55,
        metalness: 0.25,
        roughness: 0.2,
      }),
    );
    const supProbeTopDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.6,
      }),
    );
    const supProbeStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 1, 8),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xca8a04, emissiveIntensity: 0.4 }),
    );
    const supIsoTangentBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 1.05, 8),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.55 }),
    );
    const supProbeBadge = createBadgeRig('P: V = 0 kV', '#34d399', '#d1fae5', 1.38, 0.25, 420, 78, 25);
    const supEArrow = createArrowRig(0xf59e0b, '#fbbf24', '#fef3c7', 'E ⊥ isoline', 1.0);
    supGroup.add(supProbeSphere, supProbeTopDot, supProbeStem, supIsoTangentBar, supProbeBadge.sprite, supEArrow.group);

    // =========================================================================
    // MODE 2: CONTINUOUS DISTRIBUTIONS (ALL 5 CED BOUNDARY STATEMENT CASES)
    // =========================================================================
    const contGroup = new THREE.Group();
    scene.add(contGroup);

    const contAxisLine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 4.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.4, roughness: 0.5 }),
    );
    contAxisLine.rotation.z = Math.PI / 2;
    contAxisLine.position.set(DECK_CX, 1.05, 0);
    contGroup.add(contAxisLine);

    // Ring torus mesh (for ring_axis)
    const contRingMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.35,
      metalness: 0.35,
      roughness: 0.28,
      transparent: true,
      opacity: 0.65,
    });
    let contRingMesh = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.045, 14, 48), contRingMat);
    contRingMesh.rotation.y = Math.PI / 2;
    contGroup.add(contRingMesh);

    // Arc mesh (for arc_center)
    let contArcMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.048, 12, 40, Math.PI),
      contRingMat,
    );
    contGroup.add(contArcMesh);

    // Rod mesh (for rod_bisector & rod_collinear)
    const contRodMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 1, 14),
      contRingMat,
    );
    contRodMesh.rotation.z = Math.PI / 2;
    contGroup.add(contRodMesh);

    // Infinite line cylinder + translucent reference radius cylinder r0
    const contInfWireMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 3.3, 16),
      contRingMat,
    );
    const contRefCylMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.0, 1.0, 2.7, 32, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
      }),
    );
    const contRefRingTop = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.018, 10, 48),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.55 }),
    );
    contRefRingTop.rotation.x = Math.PI / 2;
    const contRefBadge = createBadgeRig('Ref r₀', '#38bdf8', '#e0f2fe', 1.05, 0.22, 300, 68, 24);
    contGroup.add(contInfWireMesh, contRefCylMesh, contRefRingTop, contRefBadge.sprite);

    // 40 reusable dq element beads & 24 glowing integration rays
    const MAX_DQ = 40;
    const MAX_RAYS = 24;
    const dqSphereGeo = new THREE.SphereGeometry(0.068, 12, 12);
    const dqBeadMat = new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.55,
      metalness: 0.2,
      roughness: 0.25,
    });
    const dqBeads: THREE.Mesh[] = [];
    for (let i = 0; i < MAX_DQ; i++) {
      const m = new THREE.Mesh(dqSphereGeo, dqBeadMat);
      contGroup.add(m);
      dqBeads.push(m);
    }

    const rayCylGeo = new THREE.CylinderGeometry(0.011, 0.011, 1, 6);
    const rayMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.42,
    });
    const dqRays: THREE.Mesh[] = [];
    for (let i = 0; i < MAX_RAYS; i++) {
      const r = new THREE.Mesh(rayCylGeo, rayMat);
      contGroup.add(r);
      dqRays.push(r);
    }

    const contProbeMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 20, 20),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.55,
      }),
    );
    const contProbeBadge = createBadgeRig('P: V = 0 kV', '#34d399', '#d1fae5', 1.48, 0.26, 440, 80, 25);
    const contSourceBadge = createBadgeRig('Q = +6.0 μC', '#fb7185', '#ffe4e6', 1.38, 0.25, 420, 76, 25);
    const contEArrow = createArrowRig(0xf59e0b, '#fbbf24', '#fef3c7', 'E', 1.0);
    contGroup.add(contProbeMesh, contProbeBadge.sprite, contSourceBadge.sprite, contEArrow.group);

    let lastRingR = -1;
    let lastArcKey = '';
    let lastRefR0 = -1;

    // =========================================================================
    // MODE 3: GRADIENT E_x = -dV/dx & BATTERY UNIFORM FIELD (9.2.A.4, 9.2.B.1)
    // =========================================================================
    const gradGroup = new THREE.Group();
    scene.add(gradGroup);

    const gradRail = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.06, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 }),
    );
    gradRail.position.set(DECK_CX, 0.04, 0);
    gradGroup.add(gradRail);

    // Parallel plates + composite 3D chemical battery cell (EK 9.2.A.4)
    const gradLeftPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 2.05, 1.55),
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xbe123c,
        emissiveIntensity: 0.28,
        metalness: 0.45,
        roughness: 0.3,
      }),
    );
    const gradRightPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 2.05, 1.55),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0369a1,
        emissiveIntensity: 0.28,
        metalness: 0.45,
        roughness: 0.3,
      }),
    );
    const gradLeftBadge = createBadgeRig('+V Plate', '#fb7185', '#ffe4e6', 1.15, 0.23, 330, 72, 24);
    const gradRightBadge = createBadgeRig('0 V Plate', '#38bdf8', '#e0f2fe', 1.15, 0.23, 330, 72, 24);
    gradGroup.add(gradLeftPlate, gradRightPlate, gradLeftBadge.sprite, gradRightBadge.sprite);

    // Composite 3D Chemical Battery Assembly
    const batteryGroup = new THREE.Group();
    const battBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.88, 22),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.35 }),
    );
    battBody.rotation.z = Math.PI / 2;
    const battPosBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.248, 0.248, 0.22, 22),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.35, metalness: 0.65, roughness: 0.25 }),
    );
    battPosBand.rotation.z = Math.PI / 2;
    battPosBand.position.x = -0.34;
    const battPosNub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.2 }),
    );
    battPosNub.rotation.z = Math.PI / 2;
    battPosNub.position.x = -0.48;
    const battNegBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.248, 0.248, 0.18, 22),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.3, metalness: 0.6, roughness: 0.3 }),
    );
    battNegBand.rotation.z = Math.PI / 2;
    battNegBand.position.x = 0.36;
    const battWireL = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 1, 8),
      new THREE.MeshStandardMaterial({ color: 0xfb7185, emissive: 0xe11d48, emissiveIntensity: 0.3 }),
    );
    const battWireR = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 1, 8),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.3 }),
    );
    const battBadge = createBadgeRig('Chemical Battery ΔV', '#fbbf24', '#fef3c7', 1.56, 0.24, 460, 74, 24);
    battBadge.sprite.position.set(0, -0.38, 0.12);
    batteryGroup.add(battBody, battPosBand, battPosNub, battNegBand, battWireL, battWireR, battBadge.sprite);
    batteryGroup.position.set(DECK_CX, 0.28, 1.48);
    gradGroup.add(batteryGroup);

    // 3D V(x) Curve & Tangent Slope Line
    const GRAD_SAMPLES = 64;
    const gradCurvePos = new Float32Array((GRAD_SAMPLES + 1) * 3);
    const gradCurveGeo = new THREE.BufferGeometry();
    gradCurveGeo.setAttribute('position', new THREE.BufferAttribute(gradCurvePos, 3));
    const gradCurveLine = new THREE.Line(
      gradCurveGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, linewidth: 2 }),
    );
    gradGroup.add(gradCurveLine);

    const gradTangentMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 1, 8),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.55 }),
    );
    const gradSlopeBadge = createBadgeRig('dV/dx', '#fbbf24', '#fef3c7', 1.42, 0.24, 420, 74, 24);
    gradGroup.add(gradTangentMesh, gradSlopeBadge.sprite);

    // Equipotential vertical curtains (up to 12)
    const MAX_CURTAINS = 12;
    const gradCurtains: THREE.Mesh[] = [];
    const curtainGeo = new THREE.PlaneGeometry(0.02, 1.9);
    const curtainMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < MAX_CURTAINS; i++) {
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.85), curtainMat);
      plane.rotation.y = Math.PI / 2;
      gradGroup.add(plane);
      gradCurtains.push(plane);
    }
    curtainGeo.dispose();

    // Probe on rail + vertical V(x) marker + E_x & F_x arrows
    const gradProbeBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 20, 20),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.5 }),
    );
    const gradCurveDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.65 }),
    );
    const gradDropStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 1, 8),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, emissive: 0x475569, emissiveIntensity: 0.3 }),
    );
    const gradEArrow = createArrowRig(0xf59e0b, '#fbbf24', '#fef3c7', 'E_x', 1.05);
    const gradFArrow = createArrowRig(0x10b981, '#34d399', '#d1fae5', 'F_x', 0.9);
    gradGroup.add(gradProbeBall, gradCurveDot, gradDropStem, gradEArrow.group, gradFArrow.group);

    // =========================================================================
    // MODE 4: LINE INTEGRAL ΔV = -∫ E·dr & PATH INDEPENDENCE
    // =========================================================================
    const pathGroup = new THREE.Group();
    scene.add(pathGroup);

    const pathLeftPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 1.35, 3.2),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 0.25, metalness: 0.45, roughness: 0.3 }),
    );
    const pathRightPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 1.35, 3.2),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.25, metalness: 0.45, roughness: 0.3 }),
    );
    pathLeftPlate.position.set(DECK_CX - 1.52, 0.68, 0);
    pathRightPlate.position.set(DECK_CX + 1.52, 0.68, 0);
    pathGroup.add(pathLeftPlate, pathRightPlate);

    const pathSourceCharge = createChargeNodeRig('+Q');
    pathGroup.add(pathSourceCharge.group);

    // Uniform/radial isoline strips on deck (6)
    const pathIsoStrips: THREE.Mesh[] = [];
    const stripMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 3.1), stripMat);
      m.rotation.x = -Math.PI / 2;
      pathGroup.add(m);
      pathIsoStrips.push(m);
    }
    const pathRadialRings: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) {
      const r = 0.65 + i * 0.56;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.014, 8, 48),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48 }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(DECK_CX - 1.85 * 1.05, 0.03, 0);
      pathGroup.add(ring);
      pathRadialRings.push(ring);
    }

    // Background E field vector hints (6 small arrows without badges)
    const pathFieldArrows: ArrowRig[] = [];
    for (let i = 0; i < 6; i++) {
      const arr = createArrowRig(0x38bdf8, '#38bdf8', '#e0f2fe', '', 0.68, false);
      pathGroup.add(arr.group);
      pathFieldArrows.push(arr);
    }

    // Endpoint A and B markers
    const pathNodeA = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 18, 18),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.55 }),
    );
    const pathNodeB = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 18, 18),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.55 }),
    );
    const pathBadgeA = createBadgeRig('A', '#fbbf24', '#fef3c7', 1.15, 0.23, 330, 70, 24);
    const pathBadgeB = createBadgeRig('B', '#38bdf8', '#e0f2fe', 1.15, 0.23, 330, 70, 24);
    pathGroup.add(pathNodeA, pathNodeB, pathBadgeA.sprite, pathBadgeB.sprite);

    // Active path full line + traversed emerald line
    const PATH_PTS = 81;
    const pathFullPos = new Float32Array(PATH_PTS * 3);
    const pathFullGeo = new THREE.BufferGeometry();
    pathFullGeo.setAttribute('position', new THREE.BufferAttribute(pathFullPos, 3));
    const pathFullLine = new THREE.Line(
      pathFullGeo,
      new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.72 }),
    );

    const pathDonePos = new Float32Array(PATH_PTS * 3);
    const pathDoneGeo = new THREE.BufferGeometry();
    pathDoneGeo.setAttribute('position', new THREE.BufferAttribute(pathDonePos, 3));
    const pathDoneLine = new THREE.Line(
      pathDoneGeo,
      new THREE.LineBasicMaterial({ color: 0x10b981 }),
    );
    pathGroup.add(pathFullLine, pathDoneLine);

    // Traveling charge q0 + E and dr arrows
    const pathTraveler = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 22, 22),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.6 }),
    );
    const pathTravelerBadge = createBadgeRig('−∫E·dr', '#34d399', '#d1fae5', 1.46, 0.25, 440, 76, 24);
    const pathEArrow = createArrowRig(0xf59e0b, '#fbbf24', '#fef3c7', 'E', 0.95);
    const pathDrArrow = createArrowRig(0x10b981, '#34d399', '#d1fae5', 'dr', 0.9);
    pathGroup.add(pathTraveler, pathTravelerBadge.sprite, pathEArrow.group, pathDrArrow.group);

    // =========================================================================
    // SYNC FUNCTION (UPDATES ALL 4 MODES + SIGNED VOLTAGE PLINTH)
    // =========================================================================
    const syncScene = () => {
      const p = paramsRef.current;
      const ev = evalRef.current;

      supGroup.visible = p.mode === 'scalar_superposition';
      contGroup.visible = p.mode === 'continuous_integral';
      gradGroup.visible = p.mode === 'gradient_e_from_v';
      pathGroup.visible = p.mode === 'line_integral_path';
      const isTopDown2D =
        viewModeRef.current === '2d' &&
        (p.mode === 'scalar_superposition' || p.mode === 'line_integral_path');
      plinthGroup.visible = p.showVoltagePlinth && !isTopDown2D;

      // ---------- MODE 1: SCALAR SUPERPOSITION ----------
      if (p.mode === 'scalar_superposition') {
        const s = ev.superposition;
        const SCALE = 0.84;

        // Update potential heightfield surface
        surfMesh.visible = p.showSurfaceOrCurves;
        surfWire.visible = p.showSurfaceOrCurves;
        if (p.showSurfaceOrCurves) {
          const posAttr = surfGeo.attributes.position as THREE.BufferAttribute;
          const colAttr = surfGeo.attributes.color as THREE.BufferAttribute;
          for (let i = 0; i < posAttr.count; i++) {
            const lx = posAttr.getX(i);
            const lz = posAttr.getZ(i);
            const physX = lx / SCALE;
            const physY = -lz / SCALE;
            const vKV = evaluateSuperpositionFieldAt(s.sources, physX, physY, 0.34).vKV;
            const h = clamp92(vKV / 36, -0.88, 1.32);
            posAttr.setY(i, 0.38 + h * 0.65);

            if (vKV > 0.5) {
              const t = clamp92(vKV / 45, 0, 1);
              _col.setRGB(0.28 + 0.68 * t, 0.24 + 0.12 * (1 - t) + 0.2 * t, 0.34 * (1 - t) + 0.16);
            } else if (vKV < -0.5) {
              const t = clamp92(-vKV / 45, 0, 1);
              _col.setRGB(0.08 + 0.12 * (1 - t), 0.35 + 0.42 * t, 0.52 + 0.45 * t);
            } else {
              _col.setRGB(0.18, 0.26, 0.38);
            }
            colAttr.setXYZ(i, _col.r, _col.g, _col.b);
          }
          posAttr.needsUpdate = true;
          colAttr.needsUpdate = true;
          surfGeo.computeVertexNormals();
        }

        // Update marching-squares isolines
        isolineLines.visible = p.showIsolines;
        if (p.showIsolines) {
          const iso = buildIsolineSegments(
            s.sources,
            [-36, -20, -10, -4, 0, 4, 10, 20, 36],
            DECK_CX,
            SCALE,
            0.035,
          );
          isolineGeo.setAttribute('position', new THREE.BufferAttribute(iso.positions, 3));
          isolineGeo.setAttribute('color', new THREE.BufferAttribute(iso.colors, 3));
          isolineGeo.computeBoundingSphere();
        }

        // Update source charge assemblies
        for (let i = 0; i < supChargeNodes.length; i++) {
          const node = supChargeNodes[i];
          const src = s.sources[i];
          if (!src) {
            node.group.visible = false;
            continue;
          }
          node.group.visible = true;
          const st = chargeStyle(src.qMicroC);
          node.coreMat.color.setHex(st.coreHex);
          node.coreMat.emissive.setHex(st.emissiveHex);
          node.ringMat.emissive.setHex(st.emissiveHex);

          const wx = DECK_CX + src.x * SCALE;
          const wz = -src.y * SCALE;
          const wy = 0.44;
          node.core.position.set(wx, wy, wz);
          node.ring.position.set(wx, wy, wz);
          node.pin.scale.set(1, wy, 1);
          node.pin.position.set(wx, wy * 0.5, wz);
          const sign = src.qMicroC >= 0 ? '+' : '';
          updateBadgeRig(node.badge, `${src.label} ${sign}${src.qMicroC.toFixed(1)} μC`, st.borderCss, st.textCss, 24);
          node.badge.sprite.position.set(wx, wy + 0.44, wz);
        }

        // Update movable probe P + E arrow + perpendicular isoline tangent bar
        const pxW = DECK_CX + s.probeX * SCALE;
        const pzW = -s.probeY * SCALE;
        const surfY = p.showSurfaceOrCurves ? 0.38 + clamp92(s.vTotalKV / 36, -0.88, 1.32) * 0.65 : 0.35;
        supProbeSphere.position.set(pxW, 0.24, pzW);
        supProbeTopDot.visible = p.showSurfaceOrCurves;
        supProbeStem.visible = p.showSurfaceOrCurves;
        supProbeTopDot.position.set(pxW, surfY, pzW);
        _pA.set(pxW, 0.24, pzW);
        _pB.set(pxW, surfY, pzW);
        setSegmentCylinder(supProbeStem, _pA, _pB);

        const vSign = s.vTotalKV >= 0 ? '+' : '';
        updateBadgeRig(
          supProbeBadge,
          `P: V = ${vSign}${s.vTotalKV.toFixed(1)} kV`,
          s.vTotalKV >= 0 ? '#fbbf24' : '#38bdf8',
          '#f8fafc',
          24,
        );
        supProbeBadge.sprite.position.set(pxW, Math.max(0.68, surfY + 0.32), pzW);

        // Tangent bar along isoline at P
        supIsoTangentBar.visible = p.showIsolines && s.eMagKVPerM > 0.05;
        if (supIsoTangentBar.visible) {
          _pA.set(pxW - s.isolineTangentX * 0.52, 0.24, pzW + s.isolineTangentY * 0.52);
          _pB.set(pxW + s.isolineTangentX * 0.52, 0.24, pzW - s.isolineTangentY * 0.52);
          setSegmentCylinder(supIsoTangentBar, _pA, _pB);
        }

        // E arrow perpendicular to isoline
        if (p.showFieldVectors && s.eMagKVPerM > 0.05) {
          const eLen = clamp92(0.45 + Math.log1p(s.eMagKVPerM) * 0.26, 0.45, 1.45);
          _pA.set(pxW, 0.26, pzW);
          _vec.set((s.exKVPerM / s.eMagKVPerM) * eLen, 0, -(s.eyKVPerM / s.eMagKVPerM) * eLen);
          _off.set(0, 0.3, 0);
          setArrowVector(supEArrow, _pA, _vec, `E ${s.eMagKVPerM.toFixed(1)} kV/m`, '#fbbf24', '#fef3c7', _off);
        } else {
          supEArrow.group.visible = false;
        }

        // Plinth for Mode 1
        const maxV = Math.max(25, Math.abs(s.vTotalKV) * 1.25, Math.abs(s.vComponentsKV[0]?.vKV ?? 0) * 1.2);
        plinthCols[0].group.visible = true;
        plinthCols[1].group.visible = true;
        plinthCols[2].group.visible = true;
        updateSignedPillar(
          plinthCols[0], PLINTH_XS[0], PLINTH_Z, ZERO_SHELF_Y, s.vTotalKV, maxV, 0.92,
          `V ${s.vTotalKV >= 0 ? '+' : ''}${s.vTotalKV.toFixed(1)} kV`,
          0xf43f5e, 0x0ea5e9, '#fb7185', '#38bdf8', '#ffe4e6', '#e0f2fe',
        );
        const v1 = s.vComponentsKV[0]?.vKV ?? 0;
        updateSignedPillar(
          plinthCols[1], PLINTH_XS[1], PLINTH_Z, ZERO_SHELF_Y, v1, maxV, 0.92,
          `V₁ ${v1 >= 0 ? '+' : ''}${v1.toFixed(1)} kV`,
          0xf59e0b, 0x22d3ee, '#fbbf24', '#22d3ee', '#fef3c7', '#cffafe',
        );
        const maxU = Math.max(30, Math.abs(s.uTestMj) * 1.25);
        updateSignedPillar(
          plinthCols[2], PLINTH_XS[2], PLINTH_Z, ZERO_SHELF_Y, s.uTestMj, maxU, 0.92,
          `U ${s.uTestMj >= 0 ? '+' : ''}${s.uTestMj.toFixed(1)} mJ`,
          0x10b981, 0x6366f1, '#34d399', '#818cf8', '#d1fae5', '#e0e7ff',
        );
        resolvePillarBadgeOverlaps(plinthCols, ZERO_SHELF_Y);
      }

      // ---------- MODE 2: CONTINUOUS INTEGRAL (ALL 5 BOUNDARY CASES) ----------
      if (p.mode === 'continuous_integral') {
        const c = ev.continuous;
        const st = chargeStyle(p.contQMicroC);
        contRingMat.color.setHex(st.coreHex);
        contRingMat.emissive.setHex(st.emissiveHex);
        dqBeadMat.color.setHex(st.coreHex);
        dqBeadMat.emissive.setHex(st.emissiveHex);

        const SCALE = 0.84;
        const BASE_Y = 1.12;
        const ORIGIN_X =
          c.dist === 'ring_axis'
            ? DECK_CX - 0.95
            : c.dist === 'rod_collinear'
            ? DECK_CX + 0.15
            : c.dist === 'infinite_line'
            ? DECK_CX - 0.9
            : DECK_CX;

        contRingMesh.visible = c.dist === 'ring_axis';
        contArcMesh.visible = c.dist === 'arc_center';
        contRodMesh.visible = c.dist === 'rod_bisector' || c.dist === 'rod_collinear';
        contInfWireMesh.visible = c.dist === 'infinite_line';
        contRefCylMesh.visible = c.dist === 'infinite_line';
        contRefRingTop.visible = c.dist === 'infinite_line';
        contRefBadge.sprite.visible = c.dist === 'infinite_line';
        contAxisLine.visible = c.dist !== 'arc_center';

        const size = clamp92(p.contGeomSizeM, 0.5, 2.4);

        if (c.dist === 'ring_axis') {
          if (Math.abs(lastRingR - size) > 0.01) {
            contRingMesh.geometry.dispose();
            contRingMesh.geometry = new THREE.TorusGeometry(size * SCALE, 0.044, 14, 48);
            lastRingR = size;
          }
          contRingMesh.position.set(ORIGIN_X, BASE_Y, 0);
          contAxisLine.rotation.set(0, 0, Math.PI / 2);
          contAxisLine.position.set(DECK_CX, BASE_Y, 0);
        } else if (c.dist === 'arc_center') {
          const arcRad = (clamp92(p.contArcDeg, 30, 360) * Math.PI) / 180;
          const key = `${size.toFixed(2)}|${p.contArcDeg.toFixed(0)}`;
          if (lastArcKey !== key) {
            contArcMesh.geometry.dispose();
            contArcMesh.geometry = new THREE.TorusGeometry(size * SCALE, 0.048, 12, 44, arcRad);
            lastArcKey = key;
          }
          contArcMesh.rotation.set(0, 0, -arcRad / 2);
          contArcMesh.position.set(ORIGIN_X, BASE_Y, 0);
        } else if (c.dist === 'rod_bisector') {
          const L = size * 1.4;
          contRodMesh.scale.set(1, L * SCALE, 1);
          contRodMesh.position.set(ORIGIN_X, 0.42, 0);
          contAxisLine.rotation.set(0, 0, 0);
          contAxisLine.position.set(ORIGIN_X, 1.35, 0);
        } else if (c.dist === 'rod_collinear') {
          const L = size * 1.3;
          contRodMesh.scale.set(1, L * SCALE, 1);
          contRodMesh.position.set(ORIGIN_X - (L * SCALE) / 2, BASE_Y, 0);
          contAxisLine.rotation.set(0, 0, Math.PI / 2);
          contAxisLine.position.set(DECK_CX, BASE_Y, 0);
        } else {
          // infinite_line
          contInfWireMesh.position.set(ORIGIN_X, 1.55, 0);
          if (Math.abs(lastRefR0 - size) > 0.01) {
            contRefCylMesh.geometry.dispose();
            contRefCylMesh.geometry = new THREE.CylinderGeometry(size * SCALE, size * SCALE, 2.5, 32, 1, true);
            contRefRingTop.geometry.dispose();
            contRefRingTop.geometry = new THREE.TorusGeometry(size * SCALE, 0.018, 10, 48);
            lastRefR0 = size;
          }
          contRefCylMesh.position.set(ORIGIN_X, 1.35, 0);
          contRefRingTop.position.set(ORIGIN_X, 2.58, 0);
          contRefBadge.sprite.position.set(ORIGIN_X + size * SCALE * 0.72, 2.75, 0.25);
          updateBadgeRig(contRefBadge, `Ref r₀ = ${size.toFixed(2)} m`, '#38bdf8', '#e0f2fe', 23);
          contAxisLine.rotation.set(0, 0, Math.PI / 2);
          contAxisLine.position.set(DECK_CX + 0.15, BASE_Y, 0);
        }

        // Map physics probe position to 3D world
        const probeBaseY = c.dist === 'rod_bisector' ? 0.42 : BASE_Y;
        const probeWorld = new THREE.Vector3(
          ORIGIN_X + c.probePos.x * SCALE,
          probeBaseY + c.probePos.y * SCALE,
          c.probePos.z * SCALE,
        );
        contProbeMesh.position.copy(probeWorld);
        const vSign = c.vExactKV >= 0 ? '+' : '';
        updateBadgeRig(
          contProbeBadge,
          `P: ${c.dist === 'infinite_line' ? 'ΔV' : 'V'} = ${vSign}${c.vExactKV.toFixed(1)} kV`,
          '#34d399',
          '#d1fae5',
          24,
        );
        contProbeBadge.sprite.position.set(probeWorld.x, probeWorld.y + 0.42, probeWorld.z + 0.12);

        const qSign = p.contQMicroC >= 0 ? '+' : '';
        updateBadgeRig(
          contSourceBadge,
          c.dist === 'infinite_line'
            ? `λ = ${qSign}${p.contQMicroC.toFixed(1)} μC/m`
            : `Q = ${qSign}${p.contQMicroC.toFixed(1)} μC · N=${p.contSegmentsN}`,
          st.borderCss,
          st.textCss,
          23,
        );
        contSourceBadge.sprite.position.set(
          c.dist === 'rod_collinear' ? ORIGIN_X - size * 0.55 : ORIGIN_X,
          c.dist === 'rod_bisector' ? 0.16 : BASE_Y + size * SCALE + 0.34,
          0.16,
        );

        // Place dq beads and glowing integration rays
        const elems = c.elements;
        for (let i = 0; i < MAX_DQ; i++) {
          const bead = dqBeads[i];
          if (i >= elems.length) {
            bead.visible = false;
            continue;
          }
          bead.visible = true;
          const el = elems[i];
          const bx = ORIGIN_X + el.x * SCALE;
          const by =
            c.dist === 'infinite_line'
              ? 1.55 + el.y * 0.65
              : probeBaseY + el.y * SCALE;
          const bz = el.z * SCALE;
          bead.position.set(bx, by, bz);
        }

        const rayStep = Math.max(1, Math.ceil(elems.length / MAX_RAYS));
        let rayIdx = 0;
        for (let i = 0; i < elems.length && rayIdx < MAX_RAYS; i += rayStep) {
          const ray = dqRays[rayIdx++];
          if (!p.showSurfaceOrCurves) {
            ray.visible = false;
            continue;
          }
          const el = elems[i];
          _pA.set(
            ORIGIN_X + el.x * SCALE,
            c.dist === 'infinite_line' ? 1.55 + el.y * 0.65 : probeBaseY + el.y * SCALE,
            el.z * SCALE,
          );
          setSegmentCylinder(ray, _pA, probeWorld);
        }
        for (let i = rayIdx; i < MAX_RAYS; i++) {
          dqRays[i].visible = false;
        }

        // Field arrow at probe
        if (p.showFieldVectors && Math.abs(c.eAlongAxisKVPerM) > 0.05) {
          const len = clamp92(0.45 + Math.log1p(Math.abs(c.eAlongAxisKVPerM)) * 0.25, 0.45, 1.35);
          const dirSign = c.eAlongAxisKVPerM >= 0 ? 1 : -1;
          if (c.dist === 'rod_bisector') {
            _vec.set(0, dirSign * len, 0);
            _off.set(0.65, 0, 0);
          } else {
            _vec.set(dirSign * len, 0, 0);
            _off.set(0, -0.34, 0);
          }
          setArrowVector(
            contEArrow,
            probeWorld,
            _vec,
            `E ${c.eAlongAxisKVPerM >= 0 ? '+' : ''}${c.eAlongAxisKVPerM.toFixed(1)} kV/m`,
            '#fbbf24',
            '#fef3c7',
            _off,
          );
        } else {
          contEArrow.group.visible = false;
        }

        // Plinth for Mode 2
        const maxV = Math.max(25, Math.abs(c.vExactKV) * 1.25, Math.abs(c.vRiemannKV) * 1.25);
        plinthCols[0].group.visible = true;
        plinthCols[1].group.visible = true;
        plinthCols[2].group.visible = true;
        updateSignedPillar(
          plinthCols[0], PLINTH_XS[0], PLINTH_Z, ZERO_SHELF_Y, c.vExactKV, maxV, 0.92,
          `Exact ${c.vExactKV >= 0 ? '+' : ''}${c.vExactKV.toFixed(1)}`,
          0xf43f5e, 0x0ea5e9, '#fb7185', '#38bdf8', '#ffe4e6', '#e0f2fe',
        );
        updateSignedPillar(
          plinthCols[1], PLINTH_XS[1], PLINTH_Z, ZERO_SHELF_Y, c.vRiemannKV, maxV, 0.92,
          `Sum ${c.vRiemannKV >= 0 ? '+' : ''}${c.vRiemannKV.toFixed(1)}`,
          0xf59e0b, 0x22d3ee, '#fbbf24', '#22d3ee', '#fef3c7', '#cffafe',
        );
        const maxE = Math.max(20, Math.abs(c.eAlongAxisKVPerM) * 1.3);
        updateSignedPillar(
          plinthCols[2], PLINTH_XS[2], PLINTH_Z, ZERO_SHELF_Y, c.eAlongAxisKVPerM, maxE, 0.92,
          `E ${c.eAlongAxisKVPerM >= 0 ? '+' : ''}${c.eAlongAxisKVPerM.toFixed(1)}`,
          0x10b981, 0x6366f1, '#34d399', '#818cf8', '#d1fae5', '#e0e7ff',
        );
        resolvePillarBadgeOverlaps(plinthCols, ZERO_SHELF_Y);
      }

      // ---------- MODE 3: GRADIENT E_x = -dV/dx & BATTERY ----------
      if (p.mode === 'gradient_e_from_v') {
        const g = ev.gradient;
        const halfW = 1.68;
        const spanPhys = g.halfSpanM * 2;
        const xToWorld = (xPhys: number) => DECK_CX + (xPhys / g.halfSpanM) * halfW;
        const vZeroY = 1.15;
        const vScaleY = 0.92 / Math.max(2, Math.abs(p.gradVPeakKV));
        const vToWorldY = (vKV: number) => vZeroY + vKV * vScaleY;

        const isBatt = p.gradProfile === 'battery_plates';
        gradLeftPlate.visible = isBatt;
        gradRightPlate.visible = isBatt;
        gradLeftBadge.sprite.visible = isBatt;
        gradRightBadge.sprite.visible = isBatt;
        batteryGroup.visible = isBatt;

        if (isBatt) {
          gradLeftPlate.position.set(DECK_CX - halfW - 0.08, 1.08, 0);
          gradRightPlate.position.set(DECK_CX + halfW + 0.08, 1.08, 0);
          updateBadgeRig(gradLeftBadge, `+${g.vLeftKV.toFixed(1)} kV`, '#fb7185', '#ffe4e6', 24);
          gradLeftBadge.sprite.position.set(DECK_CX - halfW - 0.08, 2.34, 0.12);
          updateBadgeRig(gradRightBadge, `${g.vRightKV.toFixed(1)} kV`, '#38bdf8', '#e0f2fe', 24);
          gradRightBadge.sprite.position.set(DECK_CX + halfW + 0.08, 2.34, 0.12);

          // Connect battery wires to plates
          _pA.set(-0.48, 0, 0);
          _pB.set(-halfW - 0.08, 0.04, -1.48);
          setSegmentCylinder(battWireL, _pA, _pB);
          _pA.set(0.45, 0, 0);
          _pB.set(halfW + 0.08, 0.04, -1.48);
          setSegmentCylinder(battWireR, _pA, _pB);
          updateBadgeRig(battBadge, `Battery ΔV = ${p.gradVPeakKV.toFixed(1)} kV`, '#fbbf24', '#fef3c7', 23);
        }

        // Update 3D V(x) curve
        gradCurveLine.visible = p.showSurfaceOrCurves;
        if (p.showSurfaceOrCurves) {
          const attr = gradCurveGeo.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i <= GRAD_SAMPLES; i++) {
            const xPhys = -g.halfSpanM + (spanPhys * i) / GRAD_SAMPLES;
            const v = evaluateGradientPotentialAt(p.gradProfile, p.gradVPeakKV, spanPhys, xPhys).vKV;
            attr.setXYZ(i, xToWorld(xPhys), vToWorldY(v), 0.18);
          }
          attr.needsUpdate = true;
          gradCurveGeo.computeBoundingSphere();
        }

        // Tangent slope segment at probeXM
        const pxW = xToWorld(g.probeXM);
        const pyV = vToWorldY(g.vAtProbeKV);
        gradTangentMesh.visible = p.showSurfaceOrCurves;
        gradSlopeBadge.sprite.visible = p.showSurfaceOrCurves;
        if (p.showSurfaceOrCurves) {
          const dxWorld = 0.52;
          const dxPhys = (dxWorld / halfW) * g.halfSpanM;
          const dyWorld = g.dVdXKVPerM * dxPhys * vScaleY;
          _pA.set(pxW - dxWorld, pyV - dyWorld, 0.22);
          _pB.set(pxW + dxWorld, pyV + dyWorld, 0.22);
          setSegmentCylinder(gradTangentMesh, _pA, _pB);
          updateBadgeRig(
            gradSlopeBadge,
            `dV/dx = ${g.dVdXKVPerM >= 0 ? '+' : ''}${g.dVdXKVPerM.toFixed(2)} kV/m`,
            '#fbbf24',
            '#fef3c7',
            22,
          );
          gradSlopeBadge.sprite.position.set(pxW, pyV + 0.42, 0.28);
        }

        // Equipotential curtains
        for (let i = 0; i < MAX_CURTAINS; i++) {
          const plane = gradCurtains[i];
          if (!p.showIsolines || i >= g.isolineXs.length) {
            plane.visible = false;
            continue;
          }
          plane.visible = true;
          plane.position.set(xToWorld(g.isolineXs[i]), 0.98, 0);
        }

        // Probe ball on rail + drop line to V(x)
        gradProbeBall.position.set(pxW, 0.22, 0);
        gradCurveDot.position.set(pxW, pyV, 0.18);
        _pA.set(pxW, 0.22, 0);
        _pB.set(pxW, pyV, 0.18);
        setSegmentCylinder(gradDropStem, _pA, _pB);

        if (p.showFieldVectors) {
          const eLen = clamp92(Math.abs(g.exKVPerM) * 0.22, 0, 1.38);
          if (eLen > 0.08) {
            _pA.set(pxW, 0.34, 0.12);
            _vec.set(Math.sign(g.exKVPerM) * eLen, 0, 0);
            _off.set(0, 0.3, 0.1);
            setArrowVector(
              gradEArrow,
              _pA,
              _vec,
              `E_x ${g.exKVPerM >= 0 ? '+' : ''}${g.exKVPerM.toFixed(2)} kV/m`,
              '#fbbf24',
              '#fef3c7',
              _off,
            );
          } else {
            gradEArrow.group.visible = false;
          }

          const fLen = clamp92(Math.abs(g.fxMN) * 0.11, 0, 1.28);
          if (fLen > 0.08) {
            _pA.set(pxW, 0.18, 0.26);
            _vec.set(Math.sign(g.fxMN) * fLen, 0, 0);
            _off.set(0, -0.32, 0.1);
            setArrowVector(
              gradFArrow,
              _pA,
              _vec,
              `F_x ${g.fxMN >= 0 ? '+' : ''}${g.fxMN.toFixed(1)} mN`,
              '#34d399',
              '#d1fae5',
              _off,
            );
          } else {
            gradFArrow.group.visible = false;
          }
        } else {
          gradEArrow.group.visible = false;
          gradFArrow.group.visible = false;
        }

        // Plinth for Mode 3
        const maxV = Math.max(4, p.gradVPeakKV * 1.15);
        const maxE = Math.max(4, Math.abs(g.exKVPerM) * 1.3, p.gradVPeakKV / Math.max(1, spanPhys) * 1.6);
        const maxF = Math.max(8, Math.abs(g.fxMN) * 1.3);
        plinthCols[0].group.visible = true;
        plinthCols[1].group.visible = true;
        plinthCols[2].group.visible = true;
        updateSignedPillar(
          plinthCols[0], PLINTH_XS[0], PLINTH_Z, ZERO_SHELF_Y, g.vAtProbeKV, maxV, 0.92,
          `V ${g.vAtProbeKV >= 0 ? '+' : ''}${g.vAtProbeKV.toFixed(1)} kV`,
          0xf43f5e, 0x0ea5e9, '#fb7185', '#38bdf8', '#ffe4e6', '#e0f2fe',
        );
        updateSignedPillar(
          plinthCols[1], PLINTH_XS[1], PLINTH_Z, ZERO_SHELF_Y, g.exKVPerM, maxE, 0.92,
          `E_x ${g.exKVPerM >= 0 ? '+' : ''}${g.exKVPerM.toFixed(1)}`,
          0xf59e0b, 0x22d3ee, '#fbbf24', '#22d3ee', '#fef3c7', '#cffafe',
        );
        updateSignedPillar(
          plinthCols[2], PLINTH_XS[2], PLINTH_Z, ZERO_SHELF_Y, g.fxMN, maxF, 0.92,
          `F_x ${g.fxMN >= 0 ? '+' : ''}${g.fxMN.toFixed(1)} mN`,
          0x10b981, 0x6366f1, '#34d399', '#818cf8', '#d1fae5', '#e0e7ff',
        );
        resolvePillarBadgeOverlaps(plinthCols, ZERO_SHELF_Y);
      }

      // ---------- MODE 4: LINE INTEGRAL ΔV = -∫ E·dr ----------
      if (p.mode === 'line_integral_path') {
        const l = ev.pathIntegral;
        const SCALE = 0.92;
        const toW = (x: number, y: number, elev = 0.24) =>
          new THREE.Vector3(DECK_CX + x * SCALE, elev, -y * SCALE);

        const isUni = l.fieldKind === 'uniform_battery';
        pathLeftPlate.visible = isUni;
        pathRightPlate.visible = isUni;
        pathSourceCharge.group.visible = !isUni;
        pathIsoStrips.forEach((m, idx) => {
          m.visible = isUni && p.showIsolines;
          m.position.set(DECK_CX - 1.15 + idx * 0.46, 0.025, 0);
        });
        pathRadialRings.forEach(r => {
          r.visible = !isUni && p.showIsolines;
        });

        if (!isUni) {
          const st = chargeStyle(p.pathSourceQMicroC);
          pathSourceCharge.coreMat.color.setHex(st.coreHex);
          pathSourceCharge.coreMat.emissive.setHex(st.emissiveHex);
          pathSourceCharge.ringMat.emissive.setHex(st.emissiveHex);
          const sx = DECK_CX - 1.85 * SCALE;
          pathSourceCharge.core.position.set(sx, 0.44, 0);
          pathSourceCharge.ring.position.set(sx, 0.44, 0);
          pathSourceCharge.pin.scale.set(1, 0.44, 1);
          pathSourceCharge.pin.position.set(sx, 0.22, 0);
          updateBadgeRig(
            pathSourceCharge.badge,
            `Q ${p.pathSourceQMicroC >= 0 ? '+' : ''}${p.pathSourceQMicroC.toFixed(1)} μC`,
            st.borderCss,
            st.textCss,
            23,
          );
          pathSourceCharge.badge.sprite.position.set(sx, 0.9, 0);
        }

        // Background E hints
        for (let i = 0; i < pathFieldArrows.length; i++) {
          const arr = pathFieldArrows[i];
          if (!p.showFieldVectors) {
            arr.group.visible = false;
            continue;
          }
          const row = i < 3 ? -1.05 : 1.05;
          const col = (i % 3) - 1;
          const ox = DECK_CX + col * 1.1;
          const oz = row;
          _pA.set(ox, 0.14, oz);
          if (isUni) {
            _vec.set(0.68 * Math.sign(p.pathBatteryKV || 1), 0, 0);
          } else {
            const dx = ox - (DECK_CX - 1.85 * SCALE);
            const dz = oz;
            const d = Math.hypot(dx, dz) || 1;
            const sgn = p.pathSourceQMicroC >= 0 ? 1 : -1;
            _vec.set((dx / d) * 0.65 * sgn, 0, (dz / d) * 0.65 * sgn);
          }
          setArrowVector(arr, _pA, _vec, '', '#38bdf8', '#e0f2fe', _off.set(0, 0, 0), 0x38bdf8, false);
        }

        // Endpoints A and B
        const wA = toW(l.pointA.x, l.pointA.y, 0.24);
        const wB = toW(l.pointB.x, l.pointB.y, 0.24);
        pathNodeA.position.copy(wA);
        pathNodeB.position.copy(wB);
        updateBadgeRig(pathBadgeA, `A: ${l.pointA.vKV.toFixed(1)} kV`, '#fbbf24', '#fef3c7', 23);
        updateBadgeRig(pathBadgeB, `B: ${l.pointB.vKV.toFixed(1)} kV`, '#38bdf8', '#e0f2fe', 23);
        pathBadgeA.sprite.position.set(wA.x, 0.62, wA.z + 0.18);
        pathBadgeB.sprite.position.set(wB.x, 0.62, wB.z - 0.18);

        // Path curves
        const fullAttr = pathFullGeo.attributes.position as THREE.BufferAttribute;
        const doneAttr = pathDoneGeo.attributes.position as THREE.BufferAttribute;
        const activeIdx = Math.min(
          l.samples.length - 1,
          Math.round(clamp92(p.pathProgress, 0, 1) * (l.samples.length - 1)),
        );
        for (let i = 0; i < l.samples.length; i++) {
          const smp = l.samples[i];
          const wx = DECK_CX + smp.x * SCALE;
          const wz = -smp.y * SCALE;
          fullAttr.setXYZ(i, wx, 0.22, wz);
          const clampedI = Math.min(i, activeIdx);
          const smpD = l.samples[clampedI];
          doneAttr.setXYZ(i, DECK_CX + smpD.x * SCALE, 0.25, -smpD.y * SCALE);
        }
        fullAttr.needsUpdate = true;
        doneAttr.needsUpdate = true;
        pathFullGeo.computeBoundingSphere();
        pathDoneGeo.computeBoundingSphere();

        // Traveler q0 + local E and tangent dr arrows
        const wCur = toW(l.currentPos.x, l.currentPos.y, 0.26);
        pathTraveler.position.copy(wCur);
        const dvSign = l.cumDeltaVCurrentKV >= 0 ? '+' : '';
        updateBadgeRig(
          pathTravelerBadge,
          `−∫E·dr = ${dvSign}${l.cumDeltaVCurrentKV.toFixed(2)} kV`,
          '#34d399',
          '#d1fae5',
          23,
        );
        pathTravelerBadge.sprite.position.set(wCur.x, 0.78, wCur.z);

        const eMag = Math.hypot(l.currentE.ex, l.currentE.ey);
        if (p.showFieldVectors && eMag > 0.05) {
          const eLen = clamp92(0.55 + Math.log1p(eMag) * 0.2, 0.55, 1.15);
          _vec.set((l.currentE.ex / eMag) * eLen, 0, -(l.currentE.ey / eMag) * eLen);
          setArrowVector(pathEArrow, wCur, _vec, 'E', '#fbbf24', '#fef3c7', _off.set(0, 0.26, 0));
        } else {
          pathEArrow.group.visible = false;
        }
        _vec.set(l.currentTangent.tx * 0.75, 0, -l.currentTangent.ty * 0.75);
        setArrowVector(pathDrArrow, wCur, _vec, 'dr', '#34d399', '#d1fae5', _off.set(0, -0.26, 0));

        // Plinth for Mode 4
        const maxV = Math.max(8, Math.abs(l.pointA.vKV) * 1.2, Math.abs(l.deltaVExactKV) * 1.25);
        const maxU = Math.max(12, Math.abs(l.deltaUFullMj) * 1.3);
        plinthCols[0].group.visible = true;
        plinthCols[1].group.visible = true;
        plinthCols[2].group.visible = true;
        updateSignedPillar(
          plinthCols[0], PLINTH_XS[0], PLINTH_Z, ZERO_SHELF_Y, l.currentPos.vKV, maxV, 0.92,
          `V ${l.currentPos.vKV.toFixed(1)} kV`,
          0xf43f5e, 0x0ea5e9, '#fb7185', '#38bdf8', '#ffe4e6', '#e0f2fe',
        );
        updateSignedPillar(
          plinthCols[1], PLINTH_XS[1], PLINTH_Z, ZERO_SHELF_Y, l.cumDeltaVCurrentKV, maxV, 0.92,
          `ΔV ${l.cumDeltaVCurrentKV >= 0 ? '+' : ''}${l.cumDeltaVCurrentKV.toFixed(1)}`,
          0xf59e0b, 0x22d3ee, '#fbbf24', '#22d3ee', '#fef3c7', '#cffafe',
        );
        updateSignedPillar(
          plinthCols[2], PLINTH_XS[2], PLINTH_Z, ZERO_SHELF_Y, l.deltaUCurrentMj, maxU, 0.92,
          `ΔU ${l.deltaUCurrentMj >= 0 ? '+' : ''}${l.deltaUCurrentMj.toFixed(1)}`,
          0x10b981, 0x6366f1, '#34d399', '#818cf8', '#d1fae5', '#e0e7ff',
        );
        resolvePillarBadgeOverlaps(plinthCols, ZERO_SHELF_Y);
      }
    };

    // On-demand coalesced rendering loop with WebGL fenceSync safety on software GL
    let rafId = 0;
    let dirty = true;
    let disposed = false;
    let suppressControlEvents = false;
    const gl = renderer.getContext() as WebGL2RenderingContext;

    const drawFrame = () => {
      rafId = 0;
      if (disposed) return;
      if (!dirty) return;
      dirty = false;
      syncScene();
      suppressControlEvents = true;
      controls.update();
      suppressControlEvents = false;
      renderer.render(scene, camera);
      if (isSoftwareGl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl.flush();
          gl.deleteSync(sync);
        }
      }
    };

    const requestRender = () => {
      if (disposed) return;
      dirty = true;
      if (!rafId) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    syncSceneRef.current = requestRender;
    resetCamRef.current = (mode: Potential92Mode, vm: '3d' | '2d') => {
      const cfg = getCameraTargetForMode(mode, vm);
      camera.position.set(...cfg.pos);
      controls.target.set(...cfg.target);
      suppressControlEvents = true;
      controls.update();
      suppressControlEvents = false;
      requestRender();
    };

    const onControlChange = () => {
      if (suppressControlEvents) return;
      requestRender();
    };
    controls.addEventListener('change', onControlChange);

    const onResize = () => {
      if (!container || disposed) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(240, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    requestRender();

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('change', onControlChange);
      unregisterSceneCamera();
      controls.dispose();
      pmremGen?.dispose();
      renderer.dispose();
    };
  }, []);

  // Re-render whenever params, evaluation, or viewMode update
  useEffect(() => {
    paramsRef.current = params;
    evalRef.current = evaluation;
    viewModeRef.current = viewMode;
    syncSceneRef.current?.();
  }, [params, evaluation, viewMode]);

  // Reframe camera on mode or 3D/2D toggle
  useEffect(() => {
    viewModeRef.current = viewMode;
    resetCamRef.current?.(params.mode, viewMode);
  }, [params.mode, viewMode]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full bg-[var(--surface-canvas)] select-none"
      aria-label="Topic 9.2 Electric Potential Interactive 3D Simulation Viewport"
    />
  );
};

export default Potential92Viewport;
