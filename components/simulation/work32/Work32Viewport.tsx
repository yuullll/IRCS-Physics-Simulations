'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  PathChoice32,
  Work32Evaluation,
  Work32Mode,
  Work32Params,
  clamp,
  evaluateForceAtX32,
  sampleConsistentTrackPoint32,
} from '@/lib/physics/work-3-2';

interface Work32ViewportProps {
  params: Work32Params;
  evaluation: Work32Evaluation;
  viewMode: '3d' | '2d';
}

interface BadgeRig {
  sprite: THREE.Sprite;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  lastText: string;
}

interface ArrowRig {
  group: THREE.Group;
  shaft: THREE.Mesh;
  head: THREE.Mesh;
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
    if (!dbg) return false;
    const rendererStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|Software|Mesa OffScreen/i.test(rendererStr);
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

  ctx.font = '700 24px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 1);
}

function createBadgeRig(
  initialText: string,
  borderColor: string,
  textColor = '#f8fafc',
  scaleX = 1.62,
  scaleY = 0.34,
): BadgeRig {
  const canvas = document.createElement('canvas');
  canvas.width = 420;
  canvas.height = 80;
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
  sprite.renderOrder = 30;
  return { sprite, canvas, ctx, tex, lastText: initialText };
}

function updateBadgeRig(
  rig: BadgeRig,
  text: string,
  borderColor: string,
  textColor = '#f8fafc',
) {
  const key = `${text}|${borderColor}`;
  if (rig.lastText === key) return;
  drawBadgeCanvas(rig.ctx, rig.canvas, text, borderColor, textColor);
  rig.tex.needsUpdate = true;
  rig.lastText = key;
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
    0.04 * radiusScale,
    0.04 * radiusScale,
    1,
    14,
  );
  shaftGeo.translate(0, 0.5, 0);
  const shaft = new THREE.Mesh(shaftGeo, mat);

  const headGeo = new THREE.ConeGeometry(0.115 * radiusScale, 0.25 * radiusScale, 16);
  headGeo.translate(0, 0.125 * radiusScale, 0);
  const head = new THREE.Mesh(headGeo, mat);

  const badge = createBadgeRig(initialLabel, borderCss, textCss, 1.54, 0.32);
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

  const clampedLen = clamp(length, 0.25, 2.75);
  const shaftLen = Math.max(0.06, clampedLen - 0.24);

  rig.group.position.copy(origin);
  const unitDir = dir.clone().normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(UP_VEC, unitDir);

  rig.shaft.quaternion.copy(quat);
  rig.shaft.scale.set(1, shaftLen, 1);

  rig.head.quaternion.copy(quat);
  rig.head.position.copy(unitDir).multiplyScalar(shaftLen);

  rig.badge.sprite.position
    .copy(unitDir)
    .multiplyScalar(clampedLen + 0.32)
    .add(labelOffset);
  updateBadgeRig(rig.badge, labelText, borderCss, textCss);
}

function createDashedSegment(colorHex: number): THREE.Line {
  const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0)];
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineDashedMaterial({
    color: colorHex,
    dashSize: 0.12,
    gapSize: 0.08,
    transparent: true,
    opacity: 0.82,
  });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  return line;
}

function updateSegment(
  line: THREE.Line,
  a: THREE.Vector3,
  b: THREE.Vector3,
  visible: boolean,
) {
  line.visible = visible && a.distanceToSquared(b) > 1e-6;
  if (!line.visible) return;
  const pos = line.geometry.getAttribute('position') as THREE.BufferAttribute;
  pos.setXYZ(0, a.x, a.y, a.z);
  pos.setXYZ(1, b.x, b.y, b.z);
  pos.needsUpdate = true;
  line.computeLineDistances();
}

function createHelicalSpringGeometry(
  turns = 12,
  radius = 0.2,
  segments = 140,
): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const angle = t * turns * Math.PI * 2;
    const r = i < 6 || i > segments - 6 ? radius * 0.25 : radius;
    pts.push(new THREE.Vector3(t, Math.cos(angle) * r, Math.sin(angle) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, segments, 0.032, 8, false);
}

function createCompositeSled(accentHex: number): THREE.Group {
  const g = new THREE.Group();

  const chassisMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.42,
    metalness: 0.55,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.22,
    roughness: 0.3,
    metalness: 0.35,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    roughness: 0.28,
    metalness: 0.82,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    emissive: '#d97706',
    emissiveIntensity: 0.2,
    roughness: 0.32,
    metalness: 0.72,
  });

  // Main beveled body
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.42, 0.78), chassisMat);
  body.position.y = 0.32;
  body.castShadow = true;
  body.receiveShadow = true;

  // Top emerald load deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.1, 0.66), deckMat);
  deck.position.y = 0.57;
  deck.castShadow = true;

  // Center payload cylinder
  const payload = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.2, 20), metalMat);
  payload.position.y = 0.7;

  // Twin steel sled runners
  for (const zOff of [-0.32, 0.32]) {
    const runner = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.08, 0.09), metalMat);
    runner.position.set(0, 0.06, zOff);
    g.add(runner);
    for (const xOff of [-0.42, 0.42]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 10), metalMat);
      strut.position.set(xOff, 0.14, zOff);
      g.add(strut);
    }
  }

  // Front tow-ring bracket
  const towRing = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.026, 10, 20), brassMat);
  towRing.position.set(0.62, 0.38, 0);
  towRing.rotation.y = Math.PI / 2;

  g.add(body, deck, payload, towRing);
  return g;
}

function createSignedTower(
  xPos: number,
  zPos: number,
  colorHex: number,
  label: string,
  borderCss: string,
  textCss: string,
  baselineY = 1.4,
  badgeScaleX = 1.24,
  badgeScaleY = 0.28,
) {
  const group = new THREE.Group();
  group.position.set(xPos, 0, zPos);

  const ped = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.08, 0.44),
    new THREE.MeshStandardMaterial({
      color: '#0f241f',
      roughness: 0.55,
      metalness: 0.4,
    }),
  );
  ped.position.y = baselineY;

  const barMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.3,
    roughness: 0.28,
    metalness: 0.22,
  });
  const barGeo = new THREE.BoxGeometry(0.46, 1, 0.32);
  barGeo.translate(0, 0.5, 0);
  const bar = new THREE.Mesh(barGeo, barMat);
  bar.position.y = baselineY;

  const badge = createBadgeRig(label, borderCss, textCss, badgeScaleX, badgeScaleY);
  badge.sprite.position.set(0, baselineY + 1.35, 0);

  group.add(ped, bar, badge.sprite);
  return { group, bar, barMat, badge, baselineY };
}

function updateSignedTower(
  tower: ReturnType<typeof createSignedTower>,
  valueJ: number,
  maxAbsJ: number,
  labelText: string,
  posHex: number,
  negHex: number,
  posBorder: string,
  negBorder: string,
) {
  const frac = clamp(valueJ / Math.max(10, maxAbsJ), -1.0, 1.0);
  const h = Math.abs(frac) * 1.45;
  const isNeg = valueJ < -0.05;
  const col = isNeg ? negHex : posHex;
  tower.barMat.color.setHex(col);
  tower.barMat.emissive.setHex(col);

  if (h < 0.03) {
    tower.bar.scale.set(1, 0.04, 1);
    tower.bar.position.y = tower.baselineY - 0.02;
    tower.badge.sprite.position.y = tower.baselineY + 0.42;
  } else if (isNeg) {
    tower.bar.scale.set(1, h, 1);
    tower.bar.position.y = tower.baselineY - h;
    tower.badge.sprite.position.y = tower.baselineY + 0.38;
  } else {
    tower.bar.scale.set(1, h, 1);
    tower.bar.position.y = tower.baselineY;
    tower.badge.sprite.position.y = tower.baselineY + h + 0.32;
  }
  updateBadgeRig(tower.badge, labelText, isNeg ? negBorder : posBorder, '#f8fafc');
}

export const Work32Viewport: React.FC<Work32ViewportProps> = ({
  params,
  evaluation,
  viewMode,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const latestPropsRef = useRef({ params, evaluation, viewMode });
  const requestRenderRef = useRef<() => void>(() => {});
  const lastCameraSigRef = useRef<string>('');
  const syncCameraRef = useRef<(mode: Work32Mode, vm: '3d' | '2d') => void>(() => {});

  useEffect(() => {
    latestPropsRef.current = { params, evaluation, viewMode };
    const sig = `${params.mode}:${viewMode}`;
    if (lastCameraSigRef.current !== sig) {
      lastCameraSigRef.current = sig;
      syncCameraRef.current(params.mode, viewMode);
    }
    requestRenderRef.current();
  }, [params, evaluation, viewMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040c0a');
    scene.fog = new THREE.FogExp2('#040c0a', 0.0155);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 160);
    camera.position.set(1.8, 3.2, 10.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    if (!isSoftwareGl) {
      renderer.shadowMap.type = THREE.PCFShadowMap;
    }
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const controls = new OrbitControls(camera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.2;
    controls.maxDistance = 26;
    controls.target.set(0, 0.65, 0);

    // Studio lab lighting
    const hemiLight = new THREE.HemisphereLight('#a7f3d0', '#061310', 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff8eb', 1.85);
    keyLight.position.set(7, 13, 8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 32;
      keyLight.shadow.camera.left = -9;
      keyLight.shadow.camera.right = 9;
      keyLight.shadow.camera.top = 9;
      keyLight.shadow.camera.bottom = -9;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#34d399', 0.9);
    rimLight.position.set(-8, 5, -7);
    scene.add(rimLight);

    // Lab floor & subtle emerald grid
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(52, 52),
      new THREE.MeshStandardMaterial({
        color: '#051410',
        roughness: 0.86,
        metalness: 0.14,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    floor.receiveShadow = true;
    scene.add(floor);

    const gridHelper = new THREE.GridHelper(32, 32, '#10b981', '#0a2920');
    gridHelper.position.y = -0.01;
    const gridMats = Array.isArray(gridHelper.material)
      ? gridHelper.material
      : [gridHelper.material];
    gridMats.forEach(m => {
      m.transparent = true;
      m.opacity = 0.28;
    });
    scene.add(gridHelper);

    // =========================================================================
    // GROUP 1: CONSTANT FORCE DOT PRODUCT & WORK-ENERGY TRACK
    // =========================================================================
    const dotGroup = new THREE.Group();
    scene.add(dotGroup);

    const railDeck = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 0.18, 1.55),
      new THREE.MeshStandardMaterial({ color: '#0c231c', roughness: 0.6, metalness: 0.3 }),
    );
    railDeck.position.set(0, 0.09, 0);
    railDeck.receiveShadow = true;
    dotGroup.add(railDeck);

    const steelMat = new THREE.MeshStandardMaterial({
      color: '#64748b',
      roughness: 0.3,
      metalness: 0.8,
    });
    for (const zRail of [-0.52, 0.52]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.06, 0.08), steelMat);
      rail.position.set(0, 0.21, zRail);
      dotGroup.add(rail);
    }

    // Graduated meter ticks along track
    for (let i = 0; i <= 10; i++) {
      const tickX = -4.0 + i * 0.8;
      const tick = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.02, i % 2 === 0 ? 1.36 : 0.85),
        new THREE.MeshBasicMaterial({ color: i === 0 ? '#38bdf8' : '#1e4e3f' }),
      );
      tick.position.set(tickX, 0.19, 0);
      dotGroup.add(tick);
    }

    // Active displacement glowing strip from x=0 to currentDist
    const dispStripGeo = new THREE.BoxGeometry(1, 0.04, 0.32);
    dispStripGeo.translate(0.5, 0, 0);
    const dispStripMat = new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: '#10b981',
      emissiveIntensity: 0.5,
      roughness: 0.3,
    });
    const dispStrip = new THREE.Mesh(dispStripGeo, dispStripMat);
    dispStrip.position.set(-3.8, 0.2, 0);
    dotGroup.add(dispStrip);

    // Start & target finish gates
    const startGate = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.72, 0.06),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.4 }),
    );
    startGate.position.set(-3.8, 0.54, -0.78);
    dotGroup.add(startGate);

    const endGate = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.72, 0.06),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#d97706', emissiveIntensity: 0.4 }),
    );
    endGate.position.set(3.4, 0.54, -0.78);
    dotGroup.add(endGate);

    const dotSled = createCompositeSled(0x10b981);
    dotSled.position.set(-3.8, 0.22, 0);
    dotGroup.add(dotSled);

    // Angle theta arc sector attached at tow point
    const angleArcMat = new THREE.MeshBasicMaterial({
      color: '#f59e0b',
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    });
    const angleArcMesh = new THREE.Mesh(new THREE.CircleGeometry(0.75, 24, 0, Math.PI / 4), angleArcMat);
    dotGroup.add(angleArcMesh);
    let lastArcDeg = -1;

    // Dot product force & component arrows
    const dotFAppArrow = createArrowRig(0xf59e0b, '#f59e0b', '#fde68a', 'F_app');
    const dotFParArrow = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'F∥', 0.86);
    const dotFPerpArrow = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'F⊥', 0.82);
    const dotFricArrow = createArrowRig(0xfb7185, '#fb7185', '#fecdd3', 'f_k', 0.85);
    const dotDispArrow = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'd', 0.78);
    const dotDropLine = createDashedSegment(0x94a3b8);
    const dotAngleBadge = createBadgeRig('θ = 35°', '#f59e0b', '#fde68a', 1.15, 0.28);
    dotGroup.add(
      dotFAppArrow.group,
      dotFParArrow.group,
      dotFPerpArrow.group,
      dotFricArrow.group,
      dotDispArrow.group,
      dotDropLine,
      dotAngleBadge.sprite,
    );

    // Rear 3D Work-Energy Accounting Towers (positioned clearly above & behind sled vectors)
    const dotTowersGroup = new THREE.Group();
    const dotBaseBeam = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.05, 0.1),
      new THREE.MeshBasicMaterial({ color: '#334155' }),
    );
    dotBaseBeam.position.set(-0.1, 2.0, -2.75);
    dotTowersGroup.add(dotBaseBeam);
    const dotTowerKi = createSignedTower(-2.05, -2.75, 0x38bdf8, 'K_i', '#38bdf8', '#bae6fd', 2.0, 1.2, 0.27);
    const dotTowerWapp = createSignedTower(-0.75, -2.75, 0x10b981, 'W_app', '#10b981', '#a7f3d0', 2.0, 1.2, 0.27);
    const dotTowerWf = createSignedTower(0.55, -2.75, 0xfb7185, 'W_f', '#fb7185', '#fecdd3', 2.0, 1.2, 0.27);
    const dotTowerKf = createSignedTower(1.85, -2.75, 0x34d399, 'K_f', '#34d399', '#a7f3d0', 2.0, 1.2, 0.27);
    dotTowersGroup.add(
      dotTowerKi.group,
      dotTowerWapp.group,
      dotTowerWf.group,
      dotTowerKf.group,
    );
    dotGroup.add(dotTowersGroup);

    // =========================================================================
    // GROUP 2: VARIABLE FORCE INTEGRAL & 3D SIGNED-AREA RIEMANN WALL
    // =========================================================================
    const varGroup = new THREE.Group();
    varGroup.visible = false;
    scene.add(varGroup);

    // Track bench spanning x in [-3, 5] mapped neatly inside unobstructed center [-2.95, 2.95]
    const mapVarX = (xVal: number) => (xVal - 1.0) * 0.72 - 0.1;

    const varBench = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.18, 1.38),
      new THREE.MeshStandardMaterial({ color: '#0c231c', roughness: 0.6, metalness: 0.3 }),
    );
    varBench.position.set(-0.1, 0.09, 0.55);
    varBench.receiveShadow = true;
    varGroup.add(varBench);

    // Left fixed anchor wall at x = -3.2 -> world X = -3.15
    const varWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 1.45, 1.38),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.65 }),
    );
    varWall.position.set(-3.25, 0.78, 0.55);
    varGroup.add(varWall);

    // Origin x = 0 reference marker on track
    const varOriginTick = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.04, 1.35),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
    );
    varOriginTick.position.set(mapVarX(0), 0.2, 0.55);
    varGroup.add(varOriginTick);

    // Dynamic helical spring connecting wall to block
    const springMat = new THREE.MeshStandardMaterial({
      color: '#34d399',
      emissive: '#059669',
      emissiveIntensity: 0.25,
      roughness: 0.28,
      metalness: 0.72,
    });
    const varSpring = new THREE.Mesh(createHelicalSpringGeometry(12, 0.16, 120), springMat);
    varSpring.position.set(-3.12, 0.56, 0.55);
    varGroup.add(varSpring);

    // Composite block (and secondary deformable point-of-application handle)
    const varBlock = createCompositeSled(0x38bdf8);
    varBlock.scale.set(0.84, 0.84, 0.84);
    varBlock.position.set(0, 0.2, 0.55);
    varGroup.add(varBlock);

    const varDeformSpring = new THREE.Mesh(
      createHelicalSpringGeometry(6, 0.12, 60),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.7, roughness: 0.3 }),
    );
    varDeformSpring.position.set(0, 0.56, 0.55);
    varGroup.add(varDeformSpring);

    const varHandleMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.52, 16),
      new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#d97706',
        emissiveIntensity: 0.4,
      }),
    );
    varHandleMesh.position.set(0.8, 0.56, 0.55);
    varGroup.add(varHandleMesh);

    const varComBadge = createBadgeRig('COM (d_cm)', '#38bdf8', '#bae6fd', 1.32, 0.26);
    const varAppBadge = createBadgeRig('Pt App (d_app)', '#f59e0b', '#fde68a', 1.45, 0.26);
    varGroup.add(varComBadge.sprite, varAppBadge.sprite);

    const varForceArrow = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'F(x)', 0.92);
    varGroup.add(varForceArrow.group);

    // 3D Volumetric Signed-Area Riemann Wall behind track (z = -1.65)
    const riemannWallGroup = new THREE.Group();
    riemannWallGroup.position.set(0, 2.05, -1.55);
    varGroup.add(riemannWallGroup);

    const zeroAxisBar = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 0.05, 0.08),
      new THREE.MeshBasicMaterial({ color: '#64748b' }),
    );
    zeroAxisBar.position.x = -0.1;
    riemannWallGroup.add(zeroAxisBar);

    const boundPostA = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 3.0, 0.06),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
    );
    const boundPostB = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 3.0, 0.06),
      new THREE.MeshBasicMaterial({ color: '#f59e0b' }),
    );
    riemannWallGroup.add(boundPostA, boundPostB);

    const wallTitleBadge = createBadgeRig('∫ F∥ dx = 0.0 J', '#10b981', '#a7f3d0', 2.45, 0.34);
    wallTitleBadge.sprite.position.set(-0.1, 1.92, 0);
    riemannWallGroup.add(wallTitleBadge.sprite);

    // Pre-allocate 40 Riemann bar meshes
    const MAX_RIEMANN = 40;
    const riemannBars: Array<{ mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial }> = [];
    const unitBarGeo = new THREE.BoxGeometry(1, 1, 0.22);
    unitBarGeo.translate(0, 0.5, 0);
    for (let i = 0; i < MAX_RIEMANN; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: '#10b981',
        emissive: '#059669',
        emissiveIntensity: 0.26,
        transparent: true,
        opacity: 0.85,
        roughness: 0.35,
      });
      const mesh = new THREE.Mesh(unitBarGeo, mat);
      mesh.visible = false;
      riemannWallGroup.add(mesh);
      riemannBars.push({ mesh, mat });
    }

    // Continuous curve line over the Riemann wall (80 sample points)
    const CURVE_PTS = 81;
    const varCurvePos = new Float32Array(CURVE_PTS * 3);
    const varCurveGeo = new THREE.BufferGeometry();
    varCurveGeo.setAttribute('position', new THREE.BufferAttribute(varCurvePos, 3));
    const varCurveLine = new THREE.Line(
      varCurveGeo,
      new THREE.LineBasicMaterial({ color: '#f8fafc', transparent: true, opacity: 0.92 }),
    );
    varCurveLine.position.z = 0.14;
    riemannWallGroup.add(varCurveLine);

    // =========================================================================
    // GROUP 3: CONSERVATIVE VS NONCONSERVATIVE 3D PATH LAB
    // =========================================================================
    const pathGroup = new THREE.Group();
    pathGroup.visible = false;
    scene.add(pathGroup);

    const platAMat = new THREE.MeshStandardMaterial({
      color: '#0f2d24',
      roughness: 0.5,
      metalness: 0.4,
    });
    const platA = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.18, 1.6), platAMat);
    const platB = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.18, 1.6), platAMat);
    const platBColumn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.18, 1, 14),
      steelMat,
    );
    const platABadge = createBadgeRig('A (y=0)', '#38bdf8', '#bae6fd', 1.18, 0.28);
    const platBBadge = createBadgeRig('B (y=H)', '#10b981', '#a7f3d0', 1.18, 0.28);
    const heightRuler = createDashedSegment(0x38bdf8);
    const heightBadge = createBadgeRig('Δy = 3.0m', '#38bdf8', '#bae6fd', 1.25, 0.28);

    pathGroup.add(
      platA,
      platB,
      platBColumn,
      platABadge.sprite,
      platBBadge.sprite,
      heightRuler,
      heightBadge.sprite,
    );

    const pathTubeMeshes: Record<PathChoice32, THREE.Mesh> = {
      direct: new THREE.Mesh(
        new THREE.BufferGeometry(),
        new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.35, metalness: 0.35, transparent: true, opacity: 0.9 }),
      ),
      stepped: new THREE.Mesh(
        new THREE.BufferGeometry(),
        new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.35, metalness: 0.35, transparent: true, opacity: 0.45 }),
      ),
      detour: new THREE.Mesh(
        new THREE.BufferGeometry(),
        new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.35, metalness: 0.35, transparent: true, opacity: 0.45 }),
      ),
    };
    pathGroup.add(pathTubeMeshes.direct, pathTubeMeshes.stepped, pathTubeMeshes.detour);
    let lastTrackGeoSig = '';

    const pathCart = createCompositeSled(0xf59e0b);
    pathCart.scale.set(0.62, 0.62, 0.62);
    pathGroup.add(pathCart);

    const pathFgArrow = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'F_g', 0.8);
    const pathFkArrow = createArrowRig(0xfb7185, '#fb7185', '#fecdd3', 'f_k', 0.8);
    pathGroup.add(pathFgArrow.group, pathFkArrow.group);

    // Rear Path Comparison Towers (compact, zero badge collisions, cleanly centered)
    const pathTowersGroup = new THREE.Group();
    const p1Wg = createSignedTower(-2.85, -3.15, 0x38bdf8, 'P1 Wg', '#38bdf8', '#bae6fd', 1.85, 1.0, 0.24);
    const p2Wg = createSignedTower(-1.75, -3.15, 0x38bdf8, 'P2 Wg', '#38bdf8', '#bae6fd', 1.85, 1.0, 0.24);
    const p3Wg = createSignedTower(-0.65, -3.15, 0x38bdf8, 'P3 Wg', '#38bdf8', '#bae6fd', 1.85, 1.0, 0.24);
    const p1Wf = createSignedTower(0.65, -3.15, 0xfb7185, 'P1 Wf', '#fb7185', '#fecdd3', 1.85, 1.0, 0.24);
    const p2Wf = createSignedTower(1.75, -3.15, 0xfb7185, 'P2 Wf', '#fb7185', '#fecdd3', 1.85, 1.0, 0.24);
    const p3Wf = createSignedTower(2.85, -3.15, 0xfb7185, 'P3 Wf', '#fb7185', '#fecdd3', 1.85, 1.0, 0.24);
    pathTowersGroup.add(
      p1Wg.group,
      p2Wg.group,
      p3Wg.group,
      p1Wf.group,
      p2Wf.group,
      p3Wf.group,
    );
    pathGroup.add(pathTowersGroup);

    // =========================================================================
    // GROUP 4: PERPENDICULAR FORCE & CIRCULAR AIR-TABLE ARENA
    // =========================================================================
    const perpGroup = new THREE.Group();
    perpGroup.visible = false;
    scene.add(perpGroup);

    const tableDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(3.15, 3.28, 0.16, 64),
      new THREE.MeshStandardMaterial({ color: '#081d17', roughness: 0.72, metalness: 0.25 }),
    );
    tableDisc.position.y = 0.08;
    tableDisc.receiveShadow = true;
    perpGroup.add(tableDisc);

    const tableRim = new THREE.Mesh(
      new THREE.TorusGeometry(3.15, 0.055, 12, 64),
      new THREE.MeshStandardMaterial({ color: '#10b981', emissive: '#059669', emissiveIntensity: 0.25, metalness: 0.6, roughness: 0.35 }),
    );
    tableRim.rotation.x = Math.PI / 2;
    tableRim.position.y = 0.17;
    perpGroup.add(tableRim);

    const centerTurret = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.32, 0.44, 24),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35, metalness: 0.8 }),
    );
    centerTurret.position.y = 0.36;
    perpGroup.add(centerTurret);

    // Orbit ring (scaled dynamically to radius)
    const orbitPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      orbitPts.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
    }
    const orbitRing = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(orbitPts),
      new THREE.LineBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.7 }),
    );
    orbitRing.position.y = 0.2;
    perpGroup.add(orbitRing);

    // Composite orbiting puck
    const perpPuck = new THREE.Group();
    const puckOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.45, 0.24, 28),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.65 }),
    );
    puckOuter.position.y = 0.28;
    const puckCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.26, 0.28, 20),
      new THREE.MeshStandardMaterial({ color: '#10b981', emissive: '#10b981', emissiveIntensity: 0.35, roughness: 0.25 }),
    );
    puckCore.position.y = 0.3;
    perpPuck.add(puckOuter, puckCore);
    perpGroup.add(perpPuck);

    // Radial tether rod
    const tetherGeo = new THREE.CylinderGeometry(0.025, 0.025, 1, 10);
    tetherGeo.translate(0, 0.5, 0);
    const tetherMesh = new THREE.Mesh(
      tetherGeo,
      new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#d97706', emissiveIntensity: 0.28, metalness: 0.7 }),
    );
    perpGroup.add(tetherMesh);

    // 90-degree right-angle indicator L-bracket between F_perp and v
    const rightAngleGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    const rightAngleLine = new THREE.Line(
      rightAngleGeo,
      new THREE.LineBasicMaterial({ color: '#fde047' }),
    );
    const rightAngleBadge = createBadgeRig('90° (F⊥·dr=0)', '#fde047', '#fef08a', 1.48, 0.28);
    perpGroup.add(rightAngleLine, rightAngleBadge.sprite);

    const perpFPerpArrow = createArrowRig(0xf59e0b, '#f59e0b', '#fde68a', 'F⊥', 0.9);
    const perpVelArrow = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'v', 0.9);
    const perpFTanArrow = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'F∥', 0.86);
    perpGroup.add(perpFPerpArrow.group, perpVelArrow.group, perpFTanArrow.group);

    // Back-Center Energy Pillars for Mode 4 (fully visible in center viewport, never clipped by right dock)
    const perpTowersGroup = new THREE.Group();
    const perpTowerK0 = createSignedTower(-1.45, -4.15, 0x38bdf8, 'K_0', '#38bdf8', '#bae6fd', 1.15, 1.18, 0.27);
    const perpTowerK = createSignedTower(0.0, -4.15, 0x10b981, 'K(t)', '#10b981', '#a7f3d0', 1.15, 1.18, 0.27);
    const perpTowerWperp = createSignedTower(1.45, -4.15, 0xf59e0b, 'W⊥=0', '#f59e0b', '#fde68a', 1.15, 1.18, 0.27);
    perpTowersGroup.add(perpTowerK0.group, perpTowerK.group, perpTowerWperp.group);
    perpGroup.add(perpTowersGroup);

    // =========================================================================
    // CAMERA PRESETS (3D / 2D) — Tuned for center viewport between left/right docks
    // =========================================================================
    const syncCamera = (mode: Work32Mode, vm: '3d' | '2d') => {
      if (vm === '2d') {
        if (mode === 'perpendicular_work') {
          camera.position.set(0, 12.2, 0.01);
          controls.target.set(0, 0.2, -0.5);
        } else if (mode === 'conservative_paths') {
          camera.position.set(0, 2.3, 14.2);
          controls.target.set(0, 1.4, 0);
        } else {
          camera.position.set(0, 1.85, 13.6);
          controls.target.set(0, 1.35, 0);
        }
      } else {
        if (mode === 'dot_product') {
          camera.position.set(1.2, 4.1, 12.4);
          controls.target.set(-0.05, 1.15, -0.45);
        } else if (mode === 'variable_force') {
          camera.position.set(0.4, 3.8, 11.4);
          controls.target.set(-0.05, 1.45, -0.45);
        } else if (mode === 'conservative_paths') {
          camera.position.set(0.6, 5.7, 13.8);
          controls.target.set(0.0, 1.4, -0.55);
        } else {
          camera.position.set(0.0, 7.6, 9.8);
          controls.target.set(0.0, 0.55, -0.75);
        }
      }
      controls.update();
    };
    syncCameraRef.current = syncCamera;
    syncCamera(latestPropsRef.current.params.mode, latestPropsRef.current.viewMode);

    // =========================================================================
    // SCENE SYNCHRONIZATION FUNCTION
    // =========================================================================
    const updateScene = () => {
      const { params: p, evaluation: ev } = latestPropsRef.current;

      dotGroup.visible = p.mode === 'dot_product';
      varGroup.visible = p.mode === 'variable_force';
      pathGroup.visible = p.mode === 'conservative_paths';
      perpGroup.visible = p.mode === 'perpendicular_work';

      // -------------------- MODE 1: DOT PRODUCT --------------------
      if (p.mode === 'dot_product') {
        const d = ev.dot;
        const xScale = 5.4 / Math.max(2, d.targetDistM);
        const startWorldX = -2.8;
        const sledX = startWorldX + d.currentDistM * xScale;
        const targetEndX = startWorldX + d.effectiveDistM * xScale;

        dotSled.position.set(sledX, 0.22, 0);
        startGate.position.x = startWorldX;
        endGate.position.x = targetEndX;

        const stripLen = Math.max(0.05, d.currentDistM * xScale);
        dispStrip.position.x = startWorldX;
        dispStrip.scale.set(stripLen, 1, 1);
        dispStripMat.color.setHex(d.workAppliedTotalJ < -0.05 ? 0xfb7185 : 0x10b981);
        dispStripMat.emissive.setHex(d.workAppliedTotalJ < -0.05 ? 0xfb7185 : 0x10b981);

        const towOrigin = new THREE.Vector3(sledX + 0.62, 0.62, 0);
        const fDir = new THREE.Vector3(Math.cos(d.angleRad), Math.sin(d.angleRad), 0);
        const fLen = clamp(d.appliedForceN * 0.068, 0.35, 2.55);

        updateArrowRig(
          dotFAppArrow,
          towOrigin,
          fDir,
          fLen,
          p.showVectors && d.appliedForceN > 0.2,
          `F=${d.appliedForceN.toFixed(0)}N`,
          '#f59e0b',
          '#fde68a',
          new THREE.Vector3(0, 0.16, 0),
        );

        // Angle arc sector
        const degRounded = Math.round(d.angleDeg);
        angleArcMesh.visible = p.showVectors && degRounded > 2 && d.appliedForceN > 0.2;
        if (angleArcMesh.visible) {
          if (degRounded !== lastArcDeg) {
            angleArcMesh.geometry.dispose();
            angleArcMesh.geometry = new THREE.CircleGeometry(
              0.72,
              28,
              0,
              Math.max(0.05, d.angleRad),
            );
            lastArcDeg = degRounded;
          }
          angleArcMesh.position.set(towOrigin.x, towOrigin.y, 0.04);
        }
        dotAngleBadge.sprite.visible = angleArcMesh.visible;
        if (dotAngleBadge.sprite.visible) {
          const halfRad = d.angleRad * 0.5;
          dotAngleBadge.sprite.position.set(
            towOrigin.x + Math.cos(halfRad) * 1.05,
            towOrigin.y + Math.sin(halfRad) * 1.05,
            0.08,
          );
          updateBadgeRig(dotAngleBadge, `θ=${d.angleDeg.toFixed(0)}°`, '#f59e0b', '#fde68a');
        }

        // Parallel & Perpendicular component arrows
        const fParLen = Math.abs(d.fParallelN) * 0.068;
        const fParPositive = d.fParallelN >= 0;
        updateArrowRig(
          dotFParArrow,
          new THREE.Vector3(towOrigin.x, towOrigin.y - 0.02, 0.14),
          new THREE.Vector3(fParPositive ? 1 : -1, 0, 0),
          fParLen,
          p.showVectors && p.showComponents && Math.abs(d.fParallelN) > 0.3,
          `F∥=${d.fParallelN.toFixed(1)}N`,
          fParPositive ? '#10b981' : '#fb7185',
          fParPositive ? '#a7f3d0' : '#fecdd3',
          new THREE.Vector3(0, -0.34, 0),
          fParPositive ? 0x10b981 : 0xfb7185,
        );

        const fPerpLen = Math.abs(d.fPerpN) * 0.068;
        updateArrowRig(
          dotFPerpArrow,
          new THREE.Vector3(towOrigin.x, towOrigin.y, -0.14),
          new THREE.Vector3(0, 1, 0),
          fPerpLen,
          p.showVectors && p.showComponents && d.fPerpN > 0.3,
          `F⊥=${d.fPerpN.toFixed(1)}N`,
          '#38bdf8',
          '#bae6fd',
          new THREE.Vector3(-0.35, 0.18, 0),
        );

        // Dashed projection line from F tip to F_parallel tip
        const fTip = towOrigin.clone().addScaledVector(fDir, clamp(fLen, 0.25, 2.75));
        const parTip = new THREE.Vector3(fTip.x, towOrigin.y, 0);
        updateSegment(
          dotDropLine,
          fTip,
          parTip,
          p.showVectors && p.showComponents && d.appliedForceN > 0.3 && d.angleDeg > 3 && d.angleDeg < 177,
        );

        // Kinetic friction arrow opposing motion
        updateArrowRig(
          dotFricArrow,
          new THREE.Vector3(sledX - 0.56, 0.32, 0.12),
          new THREE.Vector3(-1, 0, 0),
          d.frictionForceN * 0.075,
          p.showVectors && d.frictionForceN > 0.2,
          `f_k=${d.frictionForceN.toFixed(1)}N`,
          '#fb7185',
          '#fecdd3',
          new THREE.Vector3(0, 0.3, 0),
        );

        // Displacement arrow below track
        updateArrowRig(
          dotDispArrow,
          new THREE.Vector3(startWorldX, 0.14, 0.92),
          new THREE.Vector3(1, 0, 0),
          Math.max(0.25, stripLen),
          p.showVectors && d.currentDistM > 0.05,
          `d=${d.currentDistM.toFixed(1)}m`,
          '#38bdf8',
          '#bae6fd',
          new THREE.Vector3(0, -0.1, 0.25),
        );

        // Rear Work-Energy Towers
        dotTowersGroup.visible = p.showEnergyTowers;
        if (p.showEnergyTowers) {
          const maxJ = Math.max(
            40,
            d.kInitialJ,
            d.kFinalJ,
            Math.abs(d.workAppliedTotalJ),
            Math.abs(d.workFrictionTotalJ),
          );
          updateSignedTower(
            dotTowerKi,
            d.kInitialJ,
            maxJ,
            `K_i ${d.kInitialJ.toFixed(0)}J`,
            0x38bdf8,
            0x38bdf8,
            '#38bdf8',
            '#38bdf8',
          );
          updateSignedTower(
            dotTowerWapp,
            d.workAppliedNowJ,
            maxJ,
            `W_app ${d.workAppliedNowJ.toFixed(0)}J`,
            0x10b981,
            0xfb7185,
            '#10b981',
            '#fb7185',
          );
          updateSignedTower(
            dotTowerWf,
            d.workFrictionNowJ,
            maxJ,
            `W_f ${d.workFrictionNowJ.toFixed(0)}J`,
            0x10b981,
            0xfb7185,
            '#10b981',
            '#fb7185',
          );
          updateSignedTower(
            dotTowerKf,
            d.kCurrentJ,
            maxJ,
            `K ${d.kCurrentJ.toFixed(0)}J`,
            0x34d399,
            0xfb7185,
            '#34d399',
            '#fb7185',
          );
        }
      }

      // -------------------- MODE 2: VARIABLE FORCE INTEGRAL --------------------
      if (p.mode === 'variable_force') {
        const v = ev.variable;
        const blockWorldX = mapVarX(v.currentXM);
        const comWorldX = v.deformableSystem
          ? mapVarX(v.startXM + (v.currentXM - v.startXM) * 0.5)
          : blockWorldX;

        varBlock.position.set(comWorldX, 0.2, 0.55);

        // Anchor spring stretches from wall (-3.12) to left face of block
        const springEndX = comWorldX - 0.52;
        const springSpan = Math.max(0.35, springEndX - -3.12);
        varSpring.scale.set(springSpan, 1, 1);

        // Deformable point-of-application handle (3.2.A.4.i-ii)
        varDeformSpring.visible = v.deformableSystem;
        varHandleMesh.visible = v.deformableSystem;
        varComBadge.sprite.visible = v.deformableSystem;
        varAppBadge.sprite.visible = v.deformableSystem;
        if (v.deformableSystem) {
          const handleX = Math.max(comWorldX + 0.85, blockWorldX + 0.55);
          const span2 = Math.max(0.32, handleX - (comWorldX + 0.45));
          varDeformSpring.position.set(comWorldX + 0.45, 0.54, 0.55);
          varDeformSpring.scale.set(span2, 1, 1);
          varHandleMesh.position.set(handleX, 0.54, 0.55);
          varComBadge.sprite.position.set(comWorldX - 0.32, 1.38, 0.55);
          varAppBadge.sprite.position.set(handleX + 0.32, 1.15, 0.55);
        }

        // Live variable force arrow
        const fPos = v.currentForceN >= 0;
        const fOriginX = v.deformableSystem ? varHandleMesh.position.x : comWorldX;
        updateArrowRig(
          varForceArrow,
          new THREE.Vector3(fOriginX, 0.72, 0.85),
          new THREE.Vector3(fPos ? 1 : -1, 0, 0),
          Math.abs(v.currentForceN) * 0.055,
          p.showVectors && Math.abs(v.currentForceN) > 0.25,
          `F(x)=${v.currentForceN.toFixed(1)}N`,
          fPos ? '#10b981' : '#fb7185',
          fPos ? '#a7f3d0' : '#fecdd3',
          new THREE.Vector3(0, 0.28, 0),
          fPos ? 0x10b981 : 0xfb7185,
        );

        // 3D Signed-Area Riemann Wall
        riemannWallGroup.visible = p.showEnergyTowers;
        if (p.showEnergyTowers) {
          boundPostA.position.x = mapVarX(v.startXM);
          boundPostB.position.x = mapVarX(v.endXM);

          // Determine vertical scaling for curve & bars
          let maxF = 12;
          for (let i = 0; i < CURVE_PTS; i++) {
            const xVal = -3.0 + (i / (CURVE_PTS - 1)) * 8.0;
            maxF = Math.max(
              maxF,
              Math.abs(evaluateForceAtX32(p.forceProfile, xVal, p.profileScale, p.profileSlope)),
            );
          }
          const yScale = 1.45 / maxF;

          // Update continuous curve ribbon
          const cAttr = varCurveGeo.getAttribute('position') as THREE.BufferAttribute;
          for (let i = 0; i < CURVE_PTS; i++) {
            const xVal = -3.0 + (i / (CURVE_PTS - 1)) * 8.0;
            const fVal = evaluateForceAtX32(p.forceProfile, xVal, p.profileScale, p.profileSlope);
            cAttr.setXYZ(i, mapVarX(xVal), fVal * yScale, 0);
          }
          cAttr.needsUpdate = true;

          // Update Riemann bars
          const rects = v.rects;
          const xLo = Math.min(v.startXM, v.currentXM);
          const xHi = Math.max(v.startXM, v.currentXM);
          for (let i = 0; i < MAX_RIEMANN; i++) {
            const { mesh, mat } = riemannBars[i];
            if (i < rects.length) {
              const r = rects[i];
              const wBar = Math.max(0.045, Math.abs(r.x1 - r.x0) * 0.72 * 0.86);
              const hBar = Math.max(0.03, Math.abs(r.fMid) * yScale);
              const isPos = r.fMid >= 0;
              const isSwept = r.xMid >= xLo - 1e-4 && r.xMid <= xHi + 1e-4;
              mesh.visible = true;
              mesh.position.set(mapVarX(r.xMid), isPos ? 0 : -hBar, 0);
              mesh.scale.set(wBar, hBar, 1);
              mat.color.setHex(isPos ? 0x10b981 : 0xfb7185);
              mat.emissive.setHex(isPos ? 0x059669 : 0xe11d48);
              mat.emissiveIntensity = isSwept ? 0.36 : 0.08;
              mat.opacity = isSwept ? 0.88 : 0.24;
            } else {
              mesh.visible = false;
            }
          }

          updateBadgeRig(
            wallTitleBadge,
            `W_now = ${v.exactWorkNowJ.toFixed(1)} J · ∫ = ${v.exactWorkTotalJ.toFixed(1)} J`,
            v.exactWorkNowJ >= 0 ? '#10b981' : '#fb7185',
            '#f8fafc',
          );
        }
      }

      // -------------------- MODE 3: CONSERVATIVE VS NONCONSERVATIVE PATHS --------------------
      if (p.mode === 'conservative_paths') {
        const c = ev.paths;
        const L = c.horizontalM;
        const H = c.heightM;
        const pathScale = 0.76;
        const xShift = -(L * pathScale) * 0.5;

        platA.position.set(xShift, 0.09, 0);
        platB.position.set(xShift + L * pathScale, H * pathScale + 0.09, 0);
        platBColumn.scale.set(1, Math.max(0.2, H * pathScale), 1);
        platBColumn.position.set(xShift + L * pathScale, (H * pathScale) * 0.5, 0);

        platABadge.sprite.position.set(xShift, 0.82, 0.82);
        platBBadge.sprite.position.set(xShift + L * pathScale, H * pathScale + 0.75, 0.75);
        updateBadgeRig(platBBadge, `B (y=${H.toFixed(1)}m)`, '#10b981', '#a7f3d0');

        updateSegment(
          heightRuler,
          new THREE.Vector3(xShift + L * pathScale + 0.72, 0.1, 0),
          new THREE.Vector3(xShift + L * pathScale + 0.72, H * pathScale + 0.1, 0),
          true,
        );
        heightBadge.sprite.position.set(xShift + L * pathScale + 0.75, (H * pathScale) * 0.5 + 0.15, 0.65);
        updateBadgeRig(heightBadge, `Δy=${H.toFixed(1)}m`, '#38bdf8', '#bae6fd');

        // Rebuild 3D track tube geometries when L or H changes
        const trackSig = `${L.toFixed(2)}:${H.toFixed(2)}`;
        if (trackSig !== lastTrackGeoSig) {
          lastTrackGeoSig = trackSig;
          (['direct', 'stepped', 'detour'] as PathChoice32[]).forEach(pid => {
            const pts: THREE.Vector3[] = [];
            const samples = 64;
            for (let i = 0; i <= samples; i++) {
              const pt = sampleConsistentTrackPoint32(pid, i / samples, L, H);
              pts.push(new THREE.Vector3(xShift + pt.x * pathScale, pt.y * pathScale + 0.18, pt.z * pathScale));
            }
            const curve = new THREE.CatmullRomCurve3(pts);
            const newGeo = new THREE.TubeGeometry(curve, 72, 0.088, 10, false);
            pathTubeMeshes[pid].geometry.dispose();
            pathTubeMeshes[pid].geometry = newGeo;
          });
        }

        // Highlight active path vs inactive tracks
        (['direct', 'stepped', 'detour'] as PathChoice32[]).forEach(pid => {
          const mat = pathTubeMeshes[pid].material as THREE.MeshStandardMaterial;
          const isActive = pid === c.activePath;
          const isReturnDirect = c.closedLoop && pid === 'direct' && c.currentLeg === 'return';
          if (isActive || isReturnDirect) {
            const col = isReturnDirect ? 0x38bdf8 : pid === 'direct' ? 0x10b981 : pid === 'stepped' ? 0x38bdf8 : 0xf59e0b;
            mat.color.setHex(col);
            mat.emissive.setHex(col);
            mat.emissiveIntensity = 0.42;
            mat.opacity = 0.96;
          } else {
            mat.color.setHex(0x475569);
            mat.emissive.setHex(0x0f172a);
            mat.emissiveIntensity = 0.05;
            mat.opacity = 0.34;
          }
        });

        // Position cart along active path (matching pathScale)
        const pt = c.currentPoint;
        const cartPos = new THREE.Vector3(xShift + pt.x * pathScale, pt.y * pathScale + 0.28, pt.z * pathScale);
        pathCart.position.copy(cartPos);
        const yaw = Math.atan2(-pt.tz, pt.tx);
        pathCart.rotation.set(0, yaw, 0);

        // Gravity & friction vectors on cart
        const fgLen = clamp(c.massKg * 0.25, 0.65, 1.8);
        updateArrowRig(
          pathFgArrow,
          cartPos.clone().add(new THREE.Vector3(0, 0.25, 0)),
          new THREE.Vector3(0, -1, 0),
          fgLen,
          p.showVectors,
          `F_g=${(c.massKg * 9.8).toFixed(0)}N`,
          '#38bdf8',
          '#bae6fd',
          new THREE.Vector3(0.45, -0.1, 0),
        );

        const fkMag = c.muK * c.massKg * 9.8;
        const oppTan = new THREE.Vector3(-pt.tx, -pt.ty, -pt.tz);
        updateArrowRig(
          pathFkArrow,
          cartPos.clone().add(new THREE.Vector3(0, 0.4, 0)),
          oppTan,
          clamp(fkMag * 0.12, 0.35, 1.8),
          p.showVectors && c.muK > 0.01,
          `f_k (${c.currentWorkFrictionJ.toFixed(0)}J)`,
          '#fb7185',
          '#fecdd3',
          new THREE.Vector3(0, 0.35, 0),
        );

        // Rear Path Comparison Towers
        pathTowersGroup.visible = p.showEnergyTowers;
        if (p.showEnergyTowers) {
          const maxW = Math.max(
            40,
            Math.abs(c.paths.direct.workGravityJ),
            Math.abs(c.paths.detour.workFrictionJ),
          );
          updateSignedTower(p1Wg, c.paths.direct.workGravityJ, maxW, `P1 Wg ${c.paths.direct.workGravityJ.toFixed(0)}J`, 0x38bdf8, 0x38bdf8, '#38bdf8', '#38bdf8');
          updateSignedTower(p2Wg, c.paths.stepped.workGravityJ, maxW, `P2 Wg ${c.paths.stepped.workGravityJ.toFixed(0)}J`, 0x38bdf8, 0x38bdf8, '#38bdf8', '#38bdf8');
          updateSignedTower(p3Wg, c.paths.detour.workGravityJ, maxW, `P3 Wg ${c.paths.detour.workGravityJ.toFixed(0)}J`, 0x38bdf8, 0x38bdf8, '#38bdf8', '#38bdf8');
          updateSignedTower(p1Wf, c.paths.direct.workFrictionJ, maxW, `P1 Wf ${c.paths.direct.workFrictionJ.toFixed(0)}J`, 0x10b981, 0xfb7185, '#10b981', '#fb7185');
          updateSignedTower(p2Wf, c.paths.stepped.workFrictionJ, maxW, `P2 Wf ${c.paths.stepped.workFrictionJ.toFixed(0)}J`, 0x10b981, 0xfb7185, '#10b981', '#fb7185');
          updateSignedTower(p3Wf, c.paths.detour.workFrictionJ, maxW, `P3 Wf ${c.paths.detour.workFrictionJ.toFixed(0)}J`, 0x10b981, 0xfb7185, '#10b981', '#fb7185');
        }
      }

      // -------------------- MODE 4: PERPENDICULAR FORCE CIRCULAR TABLE --------------------
      if (p.mode === 'perpendicular_work') {
        const r = ev.perp;
        const rVis = clamp(r.radiusM * 0.72, 0.85, 2.65);
        orbitRing.scale.set(rVis, 1, rVis);

        const px = Math.cos(r.angleRad) * rVis;
        const pz = -Math.sin(r.angleRad) * rVis;
        perpPuck.position.set(px, 0, pz);

        // Radial tether rod from center (0, 0.34, 0) to puck (px, 0.34, pz)
        const radOut = new THREE.Vector3(px, 0, pz).normalize();
        const radIn = radOut.clone().negate();
        const tanDir = new THREE.Vector3(-Math.sin(r.angleRad), 0, -Math.cos(r.angleRad)).normalize();

        tetherMesh.position.set(0, 0.34, 0);
        tetherMesh.quaternion.setFromUnitVectors(UP_VEC, radOut);
        tetherMesh.scale.set(1, rVis, 1);

        const puckTop = new THREE.Vector3(px, 0.44, pz);

        // Centripetal inward F_perp
        updateArrowRig(
          perpFPerpArrow,
          puckTop,
          radIn,
          clamp(r.centripetalForceN * 0.06, 0.55, Math.min(2.2, rVis * 0.8)),
          p.showVectors && r.centripetalForceN > 0.1,
          `F⊥=${r.centripetalForceN.toFixed(1)}N`,
          '#f59e0b',
          '#fde68a',
          new THREE.Vector3(0, 0.32, 0),
        );

        // Tangential velocity v
        updateArrowRig(
          perpVelArrow,
          puckTop,
          tanDir,
          clamp(r.currentSpeedMs * 0.25, 0.45, 2.3),
          p.showVectors && r.currentSpeedMs > 0.08,
          `v=${r.currentSpeedMs.toFixed(1)}m/s`,
          '#38bdf8',
          '#bae6fd',
          new THREE.Vector3(0, 0.32, 0),
        );

        // Optional tangential force F_parallel
        const fTanPos = r.tangentialForceN >= 0;
        updateArrowRig(
          perpFTanArrow,
          puckTop.clone().add(new THREE.Vector3(0, 0.24, 0)),
          fTanPos ? tanDir : tanDir.clone().negate(),
          clamp(Math.abs(r.tangentialForceN) * 0.22, 0.4, 2.0),
          p.showVectors && Math.abs(r.tangentialForceN) > 0.08,
          `F∥=${r.tangentialForceN.toFixed(1)}N`,
          fTanPos ? '#10b981' : '#fb7185',
          fTanPos ? '#a7f3d0' : '#fecdd3',
          new THREE.Vector3(0, 0.34, 0),
          fTanPos ? 0x10b981 : 0xfb7185,
        );

        // Crisp 90-degree L-bracket corner between F_perp and v
        rightAngleLine.visible = p.showVectors && r.currentSpeedMs > 0.1;
        rightAngleBadge.sprite.visible = p.showVectors && p.showComponents && r.currentSpeedMs > 0.1;
        if (rightAngleLine.visible) {
          const sCorner = 0.42;
          const c1 = puckTop.clone().addScaledVector(radIn, sCorner);
          const c2 = c1.clone().addScaledVector(tanDir, sCorner);
          const c3 = puckTop.clone().addScaledVector(tanDir, sCorner);
          const attr = rightAngleGeo.getAttribute('position') as THREE.BufferAttribute;
          attr.setXYZ(0, c1.x, c1.y, c1.z);
          attr.setXYZ(1, c2.x, c2.y, c2.z);
          attr.setXYZ(2, c3.x, c3.y, c3.z);
          attr.needsUpdate = true;
          rightAngleBadge.sprite.position.copy(c2).add(new THREE.Vector3(0, 0.42, 0));
        }

        // Side Energy Pillars
        perpTowersGroup.visible = p.showEnergyTowers;
        if (p.showEnergyTowers) {
          const maxK = Math.max(30, r.kInitialJ, r.kCurrentJ);
          updateSignedTower(perpTowerK0, r.kInitialJ, maxK, `K₀ ${r.kInitialJ.toFixed(0)}J`, 0x38bdf8, 0x38bdf8, '#38bdf8', '#38bdf8');
          updateSignedTower(perpTowerK, r.kCurrentJ, maxK, `K ${r.kCurrentJ.toFixed(0)}J`, 0x10b981, 0xfb7185, '#10b981', '#fb7185');
          updateSignedTower(perpTowerWperp, 0, maxK, 'W⊥ 0.0J', 0xf59e0b, 0xf59e0b, '#f59e0b', '#f59e0b');
        }
      }
    };

    // =========================================================================
    // COALESCED ON-DEMAND RENDERING WITH SOFTWARE-GL FENCE SYNC
    // =========================================================================
    let disposed = false;
    let rafPending = false;
    let dirty = false;
    let inFlight = false;
    let rafId = 0;

    const afterDraw = (onDone: () => void) => {
      const gl = renderer.getContext();
      if (!isSoftwareGl || !(gl instanceof WebGL2RenderingContext)) {
        onDone();
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        onDone();
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.SIGNALED) {
          gl.deleteSync(sync);
          onDone();
        } else {
          setTimeout(poll, 8);
        }
      };
      setTimeout(poll, 0);
    };

    const drawFrame = () => {
      rafPending = false;
      if (disposed) return;
      if (inFlight) {
        dirty = true;
        return;
      }
      dirty = false;
      inFlight = true;
      updateScene();
      if (!isSoftwareGl) {
        controls.update();
      }
      renderer.render(scene, camera);
      afterDraw(() => {
        inFlight = false;
        if (dirty && !disposed) {
          requestRender();
        }
      });
    };

    const requestRender = () => {
      if (disposed) return;
      if (inFlight) {
        dirty = true;
        return;
      }
      if (!rafPending) {
        rafPending = true;
        rafId = requestAnimationFrame(drawFrame);
      }
    };
    requestRenderRef.current = requestRender;

    const handleControlChange = () => requestRender();
    controls.addEventListener('change', handleControlChange);

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    // Trigger initial render
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('change', handleControlChange);
      unregisterSceneCamera();
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      scene.traverse(obj => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry?.dispose();
          const m = obj.material;
          if (Array.isArray(m)) m.forEach(mat => mat.dispose());
          else m?.dispose();
        } else if (obj instanceof THREE.Sprite) {
          obj.material.map?.dispose();
          obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full"
      aria-label="Topic 3.2 Work Interactive 3D Viewport"
    />
  );
};
