'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Impulse42Evaluation,
  Impulse42Mode,
  Impulse42Params,
  TOTAL_SIM_WINDOW_S,
  clamp,
  evalForceProfile,
} from '@/lib/physics/impulse-momentum-4-2';

interface Impulse42ViewportProps {
  params: Impulse42Params;
  evaluation: Impulse42Evaluation;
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
  badge: BadgeRig;
}

function drawBadgeCanvas(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  text: string,
  borderColor: string,
  textColor = '#f8fafc',
  bgColor = 'rgba(4, 16, 13, 0.92)',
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
  if (rig.lastText === text) return;
  drawBadgeCanvas(rig.ctx, rig.canvas, text, borderColor, textColor);
  rig.tex.needsUpdate = true;
  rig.lastText = text;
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
    emissiveIntensity: 0.36,
    roughness: 0.28,
    metalness: 0.2,
  });

  const shaftGeo = new THREE.CylinderGeometry(
    0.042 * radiusScale,
    0.042 * radiusScale,
    1,
    14,
  );
  shaftGeo.translate(0, 0.5, 0);
  const shaft = new THREE.Mesh(shaftGeo, mat);

  const headGeo = new THREE.ConeGeometry(0.118 * radiusScale, 0.26 * radiusScale, 16);
  headGeo.translate(0, 0.13 * radiusScale, 0);
  const head = new THREE.Mesh(headGeo, mat);

  const badge = createBadgeRig(initialLabel, borderCss, textCss, 1.5, 0.31);
  group.add(shaft, head, badge.sprite);

  return { group, shaft, head, badge };
}

const UP_VEC = new THREE.Vector3(0, 1, 0);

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
  maxLen = 2.75,
) {
  rig.group.visible = visible && length > 0.06 && dir.lengthSq() > 1e-8;
  if (!rig.group.visible) return;

  const clampedLen = clamp(length, 0.24, maxLen);
  const shaftLen = Math.max(0.06, clampedLen - 0.25);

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
    dashSize: 0.14,
    gapSize: 0.09,
    transparent: true,
    opacity: 0.78,
  });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  return line;
}

function updateSegment(line: THREE.Line, a: THREE.Vector3, b: THREE.Vector3, visible: boolean) {
  line.visible = visible && a.distanceToSquared(b) > 1e-6;
  if (!line.visible) return;
  const pos = line.geometry.getAttribute('position') as THREE.BufferAttribute;
  pos.setXYZ(0, a.x, a.y, a.z);
  pos.setXYZ(1, b.x, b.y, b.z);
  pos.needsUpdate = true;
  line.computeLineDistances();
}

export const Impulse42Viewport: React.FC<Impulse42ViewportProps> = ({
  params,
  evaluation,
  viewMode,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const latestPropsRef = useRef({ params, evaluation, viewMode });
  const requestRenderRef = useRef<() => void>(() => {});
  const lastCameraSigRef = useRef<string>('');
  const syncCameraRef = useRef<(mode: Impulse42Mode, vm: '3d' | '2d') => void>(() => {});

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

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040c0a');
    scene.fog = new THREE.FogExp2('#040c0a', 0.017);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 160);
    camera.position.set(2.0, 3.2, 10.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const controls = new OrbitControls(camera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.2;
    controls.maxDistance = 26;
    controls.target.set(0, 0.2, 0);

    // Studio lighting
    const hemiLight = new THREE.HemisphereLight('#a7f3d0', '#061310', 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#f8fafc', 1.8);
    keyLight.position.set(7, 12, 8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 32;
    keyLight.shadow.camera.left = -9;
    keyLight.shadow.camera.right = 9;
    keyLight.shadow.camera.top = 9;
    keyLight.shadow.camera.bottom = -9;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#34d399', 0.85);
    rimLight.position.set(-8, 4, -7);
    scene.add(rimLight);

    // Lab floor & grid
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#061511',
      roughness: 0.85,
      metalness: 0.15,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(56, 56), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.2;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(34, 34, '#10b981', '#0c2921');
    grid.position.y = -2.19;
    const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
    gridMats.forEach(m => {
      m.transparent = true;
      m.opacity = 0.3;
    });
    scene.add(grid);

    // Shared PBR materials
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: '#0f231e',
      roughness: 0.35,
      metalness: 0.78,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.18,
      metalness: 0.92,
    });
    const emeraldMat = new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: '#064e3b',
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.52,
    });
    const amberMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#78350f',
      emissiveIntensity: 0.42,
      roughness: 0.24,
      metalness: 0.5,
    });
    const skyMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0c4a6e',
      emissiveIntensity: 0.42,
      roughness: 0.24,
      metalness: 0.5,
    });
    const roseMat = new THREE.MeshStandardMaterial({
      color: '#fb7185',
      emissive: '#881337',
      emissiveIntensity: 0.48,
      roughness: 0.25,
      metalness: 0.45,
    });

    const unitTowerGeo = new THREE.BoxGeometry(0.62, 1, 0.62);
    unitTowerGeo.translate(0, 0.5, 0);

    // =========================================================================
    // GROUP 1: FORCE-TIME INTEGRAL & p(t) SLOPE LAB (4.2.A.1–5, 4.2.B.2.i–ii)
    // =========================================================================
    const integralGroup = new THREE.Group();
    scene.add(integralGroup);

    const trackLength = 9.4;
    const intTrack = new THREE.Mesh(
      new THREE.BoxGeometry(trackLength, 0.22, 1.35),
      darkMetalMat,
    );
    intTrack.position.set(-0.2, -1.06, 0.35);
    intTrack.receiveShadow = true;
    integralGroup.add(intTrack);

    for (const rz of [-0.15, 0.85]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(trackLength - 0.1, 0.06, 0.08),
        chromeMat,
      );
      rail.position.set(-0.2, -0.92, rz);
      integralGroup.add(rail);
    }

    // Sliding Cart + Thruster Glow
    const intCart = new THREE.Group();
    const intCartBody = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.48, 0.68), emeraldMat);
    intCartBody.castShadow = true;
    const intCartCap = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.5), chromeMat);
    intCartCap.position.y = 0.3;
    const intThrusterRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.04, 12, 24),
      amberMat,
    );
    intThrusterRing.rotation.y = Math.PI / 2;
    intThrusterRing.position.set(-0.46, 0.02, 0);
    intCart.add(intCartBody, intCartCap, intThrusterRing);
    integralGroup.add(intCart);

    const intCartBadge = createBadgeRig('p(t)=4.0', '#10b981', '#a7f3d0', 1.55, 0.31);
    integralGroup.add(intCartBadge.sprite);

    const intArrowF = createArrowRig(0xf59e0b, '#f59e0b', '#fde68a', 'F_net');
    const intArrowP = createArrowRig(0x34d399, '#34d399', '#a7f3d0', 'p(t)');
    integralGroup.add(intArrowF.group, intArrowP.group);

    // 3D Force-Time Hologram Ribbon (Rear z = -1.65)
    const ribbonGroup = new THREE.Group();
    ribbonGroup.position.set(-0.65, 0.35, -1.65);
    integralGroup.add(ribbonGroup);

    const ribbonBackplane = new THREE.Mesh(
      new THREE.BoxGeometry(6.6, 2.75, 0.06),
      new THREE.MeshStandardMaterial({
        color: '#071713',
        transparent: true,
        opacity: 0.72,
        roughness: 0.6,
      }),
    );
    ribbonBackplane.position.set(0, 0, -0.08);
    ribbonGroup.add(ribbonBackplane);

    const ribbonZeroAxis = createDashedSegment(0x64748b);
    updateSegment(
      ribbonZeroAxis,
      new THREE.Vector3(-3.1, 0, 0.02),
      new THREE.Vector3(3.1, 0, 0.02),
      true,
    );
    ribbonGroup.add(ribbonZeroAxis);

    const RIBBON_SAMPLES = 72;
    const outlinePositions = new Float32Array((RIBBON_SAMPLES + 1) * 3);
    const outlineGeo = new THREE.BufferGeometry();
    outlineGeo.setAttribute('position', new THREE.BufferAttribute(outlinePositions, 3));
    const outlineLine = new THREE.Line(
      outlineGeo,
      new THREE.LineBasicMaterial({ color: '#38bdf8' }),
    );
    ribbonGroup.add(outlineLine);

    const createAreaMesh = (colorHex: number) => {
      const verts = new Float32Array((RIBBON_SAMPLES + 1) * 2 * 3);
      const indices: number[] = [];
      for (let i = 0; i < RIBBON_SAMPLES; i++) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      geo.setIndex(indices);
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.55,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
      });
      return new THREE.Mesh(geo, mat);
    };

    const posAreaMesh = createAreaMesh(0x10b981);
    const negAreaMesh = createAreaMesh(0xfb7185);
    ribbonGroup.add(posAreaMesh, negAreaMesh);

    const timeSweepBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 2.5, 10),
      new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        emissive: '#38bdf8',
        emissiveIntensity: 0.8,
      }),
    );
    ribbonGroup.add(timeSweepBar);

    const ribbonTitleBadge = createBadgeRig(
      '∫F(t)dt = Area = 0.0 N·s',
      '#38bdf8',
      '#bae6fd',
      2.15,
      0.34,
    );
    ribbonTitleBadge.sprite.position.set(0, 1.56, 0.05);
    ribbonGroup.add(ribbonTitleBadge.sprite);

    // Momentum Comparison Pillars (Right side: p0 vs pNow)
    const intPillarGroup = new THREE.Group();
    intPillarGroup.position.set(3.85, -1.16, -1.55);
    integralGroup.add(intPillarGroup);
    const intPillarBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 1.05), darkMetalMat);
    intPillarBase.position.y = 0.08;
    intPillarGroup.add(intPillarBase);

    const p0Pillar = new THREE.Mesh(unitTowerGeo, skyMat);
    p0Pillar.position.set(-0.48, 0.16, 0);
    const pNowPillar = new THREE.Mesh(unitTowerGeo, emeraldMat);
    pNowPillar.position.set(0.48, 0.16, 0);
    intPillarGroup.add(p0Pillar, pNowPillar);

    const p0PillarBadge = createBadgeRig('p₀=4.0', '#38bdf8', '#bae6fd', 1.35, 0.29);
    const pNowPillarBadge = createBadgeRig('p(t)=4.0', '#10b981', '#a7f3d0', 1.45, 0.31);
    intPillarGroup.add(p0PillarBadge.sprite, pNowPillarBadge.sprite);

    // =========================================================================
    // GROUP 2: 2D VECTOR IMPULSE & ALIGNMENT LAB (4.2.A.3, 4.2.B.1)
    // =========================================================================
    const vectorGroup = new THREE.Group();
    scene.add(vectorGroup);

    const arenaDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(3.05, 3.2, 0.2, 64),
      darkMetalMat,
    );
    arenaDisc.position.set(-1.1, -1.06, 0);
    arenaDisc.receiveShadow = true;
    vectorGroup.add(arenaDisc);

    const arenaRim = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.055, 14, 72), chromeMat);
    arenaRim.rotation.x = Math.PI / 2;
    arenaRim.position.set(-1.1, -0.94, 0);
    vectorGroup.add(arenaRim);

    const impactRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.035, 12, 32),
      amberMat,
    );
    impactRing.rotation.x = Math.PI / 2;
    impactRing.position.set(-1.1, -0.93, 0);
    vectorGroup.add(impactRing);

    const vecPuck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.32, 0.2, 28),
      emeraldMat,
    );
    vecPuck.castShadow = true;
    vectorGroup.add(vecPuck);

    const vecRayIn = createDashedSegment(0x38bdf8);
    const vecRayOut = createDashedSegment(0x10b981);
    vectorGroup.add(vecRayIn, vecRayOut);

    const vecArrowP0 = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'p₀');
    const vecArrowPf = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'p_f');
    const vecArrowJ = createArrowRig(0xf59e0b, '#f59e0b', '#fde68a', 'J=Δp');
    const vecArrowF = createArrowRig(0xfb7185, '#fb7185', '#fecdd3', 'F_avg', 0.82);
    vectorGroup.add(
      vecArrowP0.group,
      vecArrowPf.group,
      vecArrowJ.group,
      vecArrowF.group,
    );

    // Dedicated Tip-to-Tail Vector Subtraction Rig on the right (x = 3.45)
    const triGroup = new THREE.Group();
    triGroup.position.set(3.45, -0.82, 0);
    vectorGroup.add(triGroup);
    const triPad = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 0.16, 40), darkMetalMat);
    triPad.position.y = -0.22;
    triGroup.add(triPad);

    const triArrowP0 = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'p₀', 0.82);
    const triArrowJ = createArrowRig(0xf59e0b, '#f59e0b', '#fde68a', 'J', 0.82);
    const triArrowPf = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'p_f', 0.82);
    triGroup.add(triArrowP0.group, triArrowJ.group, triArrowPf.group);

    const triTitleBadge = createBadgeRig(
      'Vector Sum: p₀ + J = p_f',
      '#f59e0b',
      '#fde68a',
      1.95,
      0.32,
    );
    triTitleBadge.sprite.position.set(0, 0.65, -1.6);
    triGroup.add(triTitleBadge.sprite);

    // =========================================================================
    // GROUP 3: CUSHIONING VS. REBOUND COMPARATOR (SKILL 2.C)
    // =========================================================================
    const cushionGroup = new THREE.Group();
    scene.add(cushionGroup);

    const laneADeck = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.18, 1.05), darkMetalMat);
    laneADeck.position.set(-0.7, -1.06, -0.95);
    const laneBDeck = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.18, 1.05), darkMetalMat);
    laneBDeck.position.set(-0.7, -1.06, 0.95);
    cushionGroup.add(laneADeck, laneBDeck);

    // Rigid Wall A (Steel/Rose) & Compliant Foam Cushion B (Emerald)
    const wallA = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.9, 1.0), roseMat);
    wallA.position.set(2.85, -0.52, -0.95);
    const wallB = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.9, 1.0), emeraldMat);
    wallB.position.set(2.75, -0.52, 0.95);
    cushionGroup.add(wallA, wallB);

    const cushCartA = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.46, 0.62), amberMat);
    cushCartA.castShadow = true;
    const cushCartB = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.46, 0.62), skyMat);
    cushCartB.castShadow = true;
    cushionGroup.add(cushCartA, cushCartB);

    const cushArrowFA = createArrowRig(0xfb7185, '#fb7185', '#fecdd3', 'F_A');
    const cushArrowFB = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'F_B');
    cushionGroup.add(cushArrowFA.group, cushArrowFB.group);

    // Peak Force Spike Towers on right (x = 4.6)
    const cushTowers = new THREE.Group();
    cushTowers.position.set(4.55, -1.16, 0);
    cushionGroup.add(cushTowers);
    const cushBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.18, 2.95), darkMetalMat);
    cushBase.position.y = 0.09;
    cushTowers.add(cushBase);

    const peakTowerA = new THREE.Mesh(unitTowerGeo, roseMat);
    peakTowerA.position.set(0, 0.18, -0.82);
    const peakTowerB = new THREE.Mesh(unitTowerGeo, emeraldMat);
    peakTowerB.position.set(0, 0.18, 0.82);
    cushTowers.add(peakTowerA, peakTowerB);

    const peakBadgeA = createBadgeRig('F_peak,A', '#fb7185', '#fecdd3', 1.75, 0.31);
    const peakBadgeB = createBadgeRig('F_peak,B', '#10b981', '#a7f3d0', 1.75, 0.31);
    const cushRatioBadge = createBadgeRig('J_B/J_A = 1.00x', '#38bdf8', '#bae6fd', 1.85, 0.32);
    cushTowers.add(peakBadgeA.sprite, peakBadgeB.sprite, cushRatioBadge.sprite);

    // =========================================================================
    // GROUP 4: VARIABLE-MASS CONSTANT-VELOCITY HOPPER (4.2.B.2.iii)
    // =========================================================================
    const varMassGroup = new THREE.Group();
    scene.add(varMassGroup);

    const varTrack = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.2, 1.45), darkMetalMat);
    varTrack.position.set(0, -1.06, 0);
    varTrack.receiveShadow = true;
    varMassGroup.add(varTrack);

    // Overhead feed chute spanning track
    const chuteBeam = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.24, 0.72), darkMetalMat);
    chuteBeam.position.set(0, 1.55, 0);
    varMassGroup.add(chuteBeam);
    for (const px of [-4.1, 4.1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 12), chromeMat);
      post.position.set(px, 0.25, -0.55);
      varMassGroup.add(post);
    }

    // Open Hopper Cart + Growing Golden Sand Pile
    const varCart = new THREE.Group();
    const varCartBed = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 0.84), emeraldMat);
    varCartBed.position.y = -0.14;
    const varWallL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.84), chromeMat);
    varWallL.position.set(-0.55, 0.08, 0);
    const varWallR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.84), chromeMat);
    varWallR.position.set(0.55, 0.08, 0);
    const sandPileGeo = new THREE.BoxGeometry(0.98, 1, 0.72);
    sandPileGeo.translate(0, 0.5, 0);
    const sandPile = new THREE.Mesh(sandPileGeo, amberMat);
    sandPile.position.y = -0.02;
    varCart.add(varCartBed, varWallL, varWallR, sandPile);
    varMassGroup.add(varCart);

    // Animated falling sand grains
    const grainGroup = new THREE.Group();
    const grains: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const g = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), amberMat);
      g.position.set(((i % 3) - 1) * 0.1, 0.1 + i * 0.15, ((i % 2) - 0.5) * 0.12);
      grains.push(g);
      grainGroup.add(g);
    }
    varMassGroup.add(grainGroup);

    const varMassBadge = createBadgeRig('m(t)=8.0kg · a=0', '#f59e0b', '#fde68a', 1.85, 0.32);
    varMassGroup.add(varMassBadge.sprite);

    const varArrowV = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'v=const');
    const varArrowF = createArrowRig(0xf59e0b, '#f59e0b', '#fde68a', 'F_net=(dm/dt)v');
    const varArrowP = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'p(t)');
    varMassGroup.add(varArrowV.group, varArrowF.group, varArrowP.group);

    // =========================================================================
    // CAMERA SYNC
    // =========================================================================
    const syncCamera = (mode: Impulse42Mode, vm: '3d' | '2d') => {
      if (vm === '2d') {
        if (mode === 'vector_impulse') {
          camera.position.set(0.4, 11.4, 0.05);
          controls.target.set(0.4, -0.9, 0);
        } else {
          camera.position.set(0.2, 0.6, 11.8);
          controls.target.set(0.2, 0.15, 0);
        }
        controls.enableRotate = false;
      } else {
        if (mode === 'vector_impulse') {
          camera.position.set(0.6, 6.4, 9.2);
          controls.target.set(0.4, -0.5, 0);
        } else if (mode === 'cushion_compare') {
          camera.position.set(2.2, 3.8, 10.6);
          controls.target.set(0.5, 0.1, 0);
        } else {
          camera.position.set(2.0, 3.3, 10.6);
          controls.target.set(0, 0.2, -0.4);
        }
        controls.enableRotate = true;
      }
      controls.update();
    };
    syncCameraRef.current = syncCamera;
    syncCamera(latestPropsRef.current.params.mode, latestPropsRef.current.viewMode);

    // =========================================================================
    // RENDER LOOP
    // =========================================================================
    const renderScene = () => {
      const { params: p, evaluation: ev } = latestPropsRef.current;

      integralGroup.visible = p.mode === 'force_integral';
      vectorGroup.visible = p.mode === 'vector_impulse';
      cushionGroup.visible = p.mode === 'cushion_compare';
      varMassGroup.visible = p.mode === 'variable_mass';

      if (p.mode === 'force_integral') {
        const s = ev.integral;
        const scaleM = clamp(Math.pow(s.massKg / 2.0, 1 / 3), 0.7, 1.48);
        intCart.scale.setScalar(scaleM);
        const rawCartX = -3.6 + s.cartPosM * 0.45;
        const wrappedX = ((((rawCartX + 4.1) % 8.2) + 8.2) % 8.2) - 4.1;
        const cartY = -0.92 + 0.26 * scaleM;
        intCart.position.set(wrappedX, cartY, 0.35);

        intThrusterRing.visible = Math.abs(s.fNowN) > 0.25;
        intCartBadge.sprite.position.set(wrappedX, cartY + 0.62, 0.35);
        updateBadgeRig(
          intCartBadge,
          `p=${s.pNowKgMs.toFixed(1)} · v=${s.vNowMs.toFixed(1)}`,
          '#10b981',
          '#a7f3d0',
        );

        updateArrowRig(
          intArrowF,
          new THREE.Vector3(wrappedX, cartY + 0.14, 0.35),
          new THREE.Vector3(s.fNowN >= 0 ? 1 : -1, 0, 0),
          Math.abs(s.fNowN) * 0.062,
          p.showVectors && Math.abs(s.fNowN) > 0.25,
          `F=${s.fNowN.toFixed(1)}N`,
          s.fNowN >= 0 ? '#f59e0b' : '#fb7185',
          s.fNowN >= 0 ? '#fde68a' : '#fecdd3',
          new THREE.Vector3(0, 0.32, 0),
        );

        updateArrowRig(
          intArrowP,
          new THREE.Vector3(wrappedX, cartY - 0.04, 0.35),
          new THREE.Vector3(s.pNowKgMs >= 0 ? 1 : -1, 0, 0),
          Math.abs(s.pNowKgMs) * 0.055,
          p.showVectors && Math.abs(s.pNowKgMs) > 0.15,
          `p=${s.pNowKgMs.toFixed(1)}`,
          '#34d399',
          '#a7f3d0',
          new THREE.Vector3(0, -0.34, 0),
        );

        // Update 3D Force-Time Hologram Ribbon
        ribbonGroup.visible = p.showAreaRibbon;
        if (p.showAreaRibbon) {
          const fScale = 1.1 / Math.max(12, Math.abs(s.peakForceN));
          const xSpan = 6.2;
          const outAttr = outlineGeo.getAttribute('position') as THREE.BufferAttribute;
          const posAttr = posAreaMesh.geometry.getAttribute('position') as THREE.BufferAttribute;
          const negAttr = negAreaMesh.geometry.getAttribute('position') as THREE.BufferAttribute;

          for (let i = 0; i <= RIBBON_SAMPLES; i++) {
            const frac = i / RIBBON_SAMPLES;
            const tSample = frac * TOTAL_SIM_WINDOW_S;
            const x3d = -xSpan / 2 + frac * xSpan;
            const fVal = evalForceProfile(
              s.profile,
              s.peakForceN,
              s.tStart,
              s.durationS,
              tSample,
            );
            const y3d = clamp(fVal * fScale, -1.18, 1.18);
            outAttr.setXYZ(i, x3d, y3d, 0.02);

            const active = tSample <= s.simTimeS + 1e-4;
            const yPos = active && y3d > 0 ? y3d : 0;
            const yNeg = active && y3d < 0 ? y3d : 0;
            posAttr.setXYZ(i * 2, x3d, 0, 0.01);
            posAttr.setXYZ(i * 2 + 1, x3d, yPos, 0.01);
            negAttr.setXYZ(i * 2, x3d, 0, 0.01);
            negAttr.setXYZ(i * 2 + 1, x3d, yNeg, 0.01);
          }
          outAttr.needsUpdate = true;
          posAttr.needsUpdate = true;
          negAttr.needsUpdate = true;

          const sweepX = -xSpan / 2 + (s.simTimeS / TOTAL_SIM_WINDOW_S) * xSpan;
          timeSweepBar.position.set(sweepX, 0, 0.04);
          updateBadgeRig(
            ribbonTitleBadge,
            `∫F(t)dt = ${s.jNowNs.toFixed(1)} N·s  |  dp/dt = ${s.slopeDpDtN.toFixed(1)} N`,
            '#38bdf8',
            '#bae6fd',
          );
        }

        const maxP = Math.max(Math.abs(s.p0KgMs), Math.abs(s.pNowKgMs), Math.abs(s.pFinalKgMs), 20);
        const h0 = clamp((Math.abs(s.p0KgMs) / maxP) * 2.1, 0.1, 2.3);
        const hNow = clamp((Math.abs(s.pNowKgMs) / maxP) * 2.1, 0.1, 2.3);
        p0Pillar.scale.y = h0;
        pNowPillar.scale.y = hNow;
        p0PillarBadge.sprite.position.set(-0.48, 0.42 + h0, 0);
        pNowPillarBadge.sprite.position.set(0.48, 0.42 + hNow, 0);
        updateBadgeRig(p0PillarBadge, `p₀=${s.p0KgMs.toFixed(1)}`, '#38bdf8', '#bae6fd');
        updateBadgeRig(pNowPillarBadge, `p=${s.pNowKgMs.toFixed(1)}`, '#10b981', '#a7f3d0');
      } else if (p.mode === 'vector_impulse') {
        const v = ev.vector;
        const cx = -1.1;
        const cz = 0;
        const r0 = (v.angle0Deg * Math.PI) / 180;
        const rf = (v.angleFDeg * Math.PI) / 180;
        const dirIn = new THREE.Vector3(Math.cos(r0), 0, -Math.sin(r0));
        const dirOut = new THREE.Vector3(Math.cos(rf), 0, -Math.sin(rf));

        const startPt = new THREE.Vector3(cx, -0.82, cz).addScaledVector(dirIn, -2.55);
        const midPt = new THREE.Vector3(cx, -0.82, cz);
        const endPt = new THREE.Vector3(cx, -0.82, cz).addScaledVector(dirOut, 2.55);
        updateSegment(vecRayIn, startPt, midPt, true);
        updateSegment(vecRayOut, midPt, endPt, true);

        const anim = p.vecAnimT;
        if (anim < 0.45) {
          const u = anim / 0.45;
          vecPuck.position.lerpVectors(startPt, midPt, u);
        } else if (anim < 0.55) {
          vecPuck.position.copy(midPt);
        } else {
          const u = (anim - 0.55) / 0.45;
          vecPuck.position.lerpVectors(midPt, endPt, u);
        }

        const scaleM = clamp(Math.pow(v.massKg / 2.0, 1 / 3), 0.72, 1.45);
        vecPuck.scale.setScalar(scaleM);
        impactRing.scale.setScalar(anim >= 0.43 && anim <= 0.57 ? 1.35 : 1.0);

        const pScale = 0.085;
        updateArrowRig(
          vecArrowP0,
          new THREE.Vector3(cx, -0.68, cz),
          dirIn,
          v.p0Mag * pScale,
          p.showVectors && v.p0Mag > 0.1,
          `p₀=${v.p0Mag.toFixed(1)}`,
          '#38bdf8',
          '#bae6fd',
          new THREE.Vector3(0, 0.34, 0),
        );
        updateArrowRig(
          vecArrowPf,
          new THREE.Vector3(cx, -0.68, cz),
          dirOut,
          v.pfMag * pScale,
          p.showVectors && v.pfMag > 0.1,
          `p_f=${v.pfMag.toFixed(1)}`,
          '#10b981',
          '#a7f3d0',
          new THREE.Vector3(0, 0.34, 0),
        );

        const dirJ = new THREE.Vector3(v.jx, 0, -v.jy);
        updateArrowRig(
          vecArrowJ,
          new THREE.Vector3(cx, -0.58, cz),
          dirJ,
          v.jMag * pScale,
          p.showVectors && v.jMag > 0.1,
          `J=${v.jMag.toFixed(1)} N·s`,
          '#f59e0b',
          '#fde68a',
          new THREE.Vector3(0, 0.46, 0),
        );
        updateArrowRig(
          vecArrowF,
          new THREE.Vector3(cx, -0.44, cz),
          dirJ,
          Math.min(2.2, v.jMag * pScale * 0.78),
          p.showVectors && v.jMag > 0.1,
          `F_avg=${v.fAvgMag.toFixed(0)}N`,
          '#fb7185',
          '#fecdd3',
          new THREE.Vector3(0, 0.78, 0),
        );

        // Tip-to-Tail Vector Subtraction Rig (p0 + J = pf)
        const maxTri = Math.max(v.p0Mag, v.pfMag, v.jMag, 6);
        const triScale = 1.45 / maxTri;
        const p0Vec3 = new THREE.Vector3(v.p0x * triScale, 0, -v.p0y * triScale);
        const jVec3 = new THREE.Vector3(v.jx * triScale, 0, -v.jy * triScale);
        const pfVec3 = new THREE.Vector3(v.pfx * triScale, 0, -v.pfy * triScale);

        updateArrowRig(
          triArrowP0,
          new THREE.Vector3(0, 0, 0),
          p0Vec3,
          p0Vec3.length(),
          p0Vec3.length() > 0.05,
          'p₀',
          '#38bdf8',
          '#bae6fd',
          new THREE.Vector3(0, 0.24, 0),
          2.2,
        );
        updateArrowRig(
          triArrowJ,
          p0Vec3,
          jVec3,
          jVec3.length(),
          jVec3.length() > 0.05,
          'J = Δp',
          '#f59e0b',
          '#fde68a',
          new THREE.Vector3(0, 0.34, 0),
          2.2,
        );
        updateArrowRig(
          triArrowPf,
          new THREE.Vector3(0, 0.08, 0),
          pfVec3,
          pfVec3.length(),
          pfVec3.length() > 0.05,
          'p_f',
          '#10b981',
          '#a7f3d0',
          new THREE.Vector3(0, 0.24, 0),
          2.2,
        );
      } else if (p.mode === 'cushion_compare') {
        const c = ev.cushion;
        const wallContactX = 2.45;
        const xA = clamp(wallContactX - 0.42 + c.laneA.cartOffsetFromWallM, -4.2, wallContactX - 0.15);
        const xB = clamp(wallContactX - 0.42 + c.laneB.cartOffsetFromWallM, -4.2, wallContactX - 0.15);

        cushCartA.position.set(xA, -0.74, -0.95);
        cushCartB.position.set(xB, -0.74, 0.95);

        // Compress compliant foam cushion B visibly during impact
        const foamScaleX = 1 - 0.55 * c.laneB.compressionFrac;
        wallB.scale.x = clamp(foamScaleX, 0.35, 1.0);
        wallB.position.x = 2.75 + (1 - wallB.scale.x) * 0.26;

        updateArrowRig(
          cushArrowFA,
          new THREE.Vector3(xA, -0.45, -0.95),
          new THREE.Vector3(-1, 0, 0),
          Math.abs(c.laneA.fNowN) * 0.015,
          p.showVectors && Math.abs(c.laneA.fNowN) > 0.5,
          `F_A=${Math.abs(c.laneA.fNowN).toFixed(0)}N`,
          '#fb7185',
          '#fecdd3',
          new THREE.Vector3(0, 0.32, 0),
        );
        updateArrowRig(
          cushArrowFB,
          new THREE.Vector3(xB, -0.45, 0.95),
          new THREE.Vector3(-1, 0, 0),
          Math.abs(c.laneB.fNowN) * 0.015,
          p.showVectors && Math.abs(c.laneB.fNowN) > 0.5,
          `F_B=${Math.abs(c.laneB.fNowN).toFixed(0)}N`,
          '#10b981',
          '#a7f3d0',
          new THREE.Vector3(0, 0.32, 0),
        );

        const maxPeak = Math.max(Math.abs(c.laneA.fPeakN), Math.abs(c.laneB.fPeakN), 30);
        const hA = clamp((Math.abs(c.laneA.fPeakN) / maxPeak) * 2.45, 0.12, 2.65);
        const hB = clamp((Math.abs(c.laneB.fPeakN) / maxPeak) * 2.45, 0.12, 2.65);
        peakTowerA.scale.y = hA;
        peakTowerB.scale.y = hB;
        peakBadgeA.sprite.position.set(0, 0.45 + hA, -0.82);
        peakBadgeB.sprite.position.set(0, 0.45 + hB, 0.82);
        cushRatioBadge.sprite.position.set(0, 0.9 + Math.max(hA, hB), 0);

        updateBadgeRig(
          peakBadgeA,
          `F_pk,A=${Math.abs(c.laneA.fPeakN).toFixed(0)}N`,
          '#fb7185',
          '#fecdd3',
        );
        updateBadgeRig(
          peakBadgeB,
          `F_pk,B=${Math.abs(c.laneB.fPeakN).toFixed(0)}N`,
          '#10b981',
          '#a7f3d0',
        );
        updateBadgeRig(
          cushRatioBadge,
          `J_B/J_A=${c.jRatioBtoA.toFixed(2)}x · F_pk=${c.fPeakRatioBtoA.toFixed(2)}x`,
          '#38bdf8',
          '#bae6fd',
        );
      } else {
        // variable_mass
        const vm = ev.varMass;
        const rawX = -3.8 + vm.constVelMs * vm.tNowS * 0.42;
        const cartX = ((((rawX + 3.8) % 7.6) + 7.6) % 7.6) - 3.8;
        varCart.position.set(cartX, -0.72, 0);

        // Sand pile height grows linearly with added mass
        const maxAdded = Math.max(4, vm.dmDtKgS * vm.durationS);
        sandPile.scale.y = clamp((vm.mAddedKg / maxAdded) * 0.65 + 0.04, 0.04, 0.72);

        grainGroup.position.set(cartX, -0.55, 0);
        for (let i = 0; i < grains.length; i++) {
          const cycle = ((vm.tNowS * 2.2 + i * 0.19) % 1);
          grains[i].position.y = 2.0 - cycle * 1.9;
          grains[i].visible = vm.dmDtKgS > 0.05;
        }

        varMassBadge.sprite.position.set(cartX, 0.15, 0);
        updateBadgeRig(
          varMassBadge,
          `m=${vm.mNowKg.toFixed(1)}kg · p=${vm.pNowKgMs.toFixed(1)} · a=0`,
          '#f59e0b',
          '#fde68a',
        );

        updateArrowRig(
          varArrowV,
          new THREE.Vector3(cartX, -0.45, -0.35),
          new THREE.Vector3(1, 0, 0),
          vm.constVelMs * 0.17,
          p.showVectors && vm.constVelMs > 0.05,
          `v=${vm.constVelMs.toFixed(1)} (const)`,
          '#38bdf8',
          '#bae6fd',
          new THREE.Vector3(0, 0.3, 0),
        );
        updateArrowRig(
          varArrowF,
          new THREE.Vector3(cartX, -0.72, 0.45),
          new THREE.Vector3(1, 0, 0),
          vm.fNetN * 0.04,
          p.showVectors && vm.fNetN > 0.1,
          `F_net=${vm.fNetN.toFixed(1)}N`,
          '#f59e0b',
          '#fde68a',
          new THREE.Vector3(0, 0.32, 0),
        );
        updateArrowRig(
          varArrowP,
          new THREE.Vector3(cartX, -0.92, 0.45),
          new THREE.Vector3(1, 0, 0),
          vm.pNowKgMs * 0.024,
          p.showVectors && vm.pNowKgMs > 0.1,
          `p(t)=${vm.pNowKgMs.toFixed(1)}`,
          '#10b981',
          '#a7f3d0',
          new THREE.Vector3(0, -0.32, 0),
        );
      }

      controls.update();
      renderer.render(scene, camera);
    };

    let rafPending = 0;
    const scheduleRender = () => {
      if (rafPending) return;
      rafPending = requestAnimationFrame(() => {
        rafPending = 0;
        renderScene();
      });
    };
    requestRenderRef.current = scheduleRender;
    controls.addEventListener('change', scheduleRender);
    scheduleRender();

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      scheduleRender();
    });
    ro.observe(container);

    return () => {
      ro.disconnect();
      if (rafPending) cancelAnimationFrame(rafPending);
      controls.removeEventListener('change', scheduleRender);
      unregisterSceneCamera();
      controls.dispose();
      scene.traverse(obj => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material;
        if (Array.isArray(mat)) {
          mat.forEach(m => {
            if ((m as THREE.SpriteMaterial).map) (m as THREE.SpriteMaterial).map?.dispose();
            m.dispose();
          });
        } else if (mat) {
          if ((mat as THREE.SpriteMaterial).map) (mat as THREE.SpriteMaterial).map?.dispose();
          mat.dispose();
        }
      });
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  return <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />;
};
