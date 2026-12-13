'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Conservation43Evaluation,
  Conservation43Mode,
  Conservation43Params,
  clamp,
} from '@/lib/physics/conservation-momentum-4-3';

interface Conservation43ViewportProps {
  params: Conservation43Params;
  evaluation: Conservation43Evaluation;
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
  maxLen = 2.65,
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

export const Conservation43Viewport: React.FC<Conservation43ViewportProps> = ({
  params,
  evaluation,
  viewMode,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const latestPropsRef = useRef({ params, evaluation, viewMode });
  const requestRenderRef = useRef<() => void>(() => {});
  const lastCameraSigRef = useRef<string>('');
  const syncCameraRef = useRef<(mode: Conservation43Mode, vm: '3d' | '2d') => void>(() => {});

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

    // Lab bench floor & grid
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
    const violetMat = new THREE.MeshStandardMaterial({
      color: '#a78bfa',
      emissive: '#4c1d95',
      emissiveIntensity: 0.45,
      roughness: 0.24,
      metalness: 0.48,
    });

    const unitTowerGeo = new THREE.BoxGeometry(0.58, 1, 0.58);
    unitTowerGeo.translate(0, 0.5, 0);

    // =========================================================================
    // GROUP 1: 1D COLLISION & CENTER-OF-MASS INVARIANCE (4.3.A.1–4)
    // =========================================================================
    const coll1dGroup = new THREE.Group();
    scene.add(coll1dGroup);

    const track1D = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.22, 1.38), darkMetalMat);
    track1D.position.set(0, -1.06, 0.25);
    track1D.receiveShadow = true;
    coll1dGroup.add(track1D);

    for (const rz of [-0.25, 0.75]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.06, 0.08), chromeMat);
      rail.position.set(0, -0.92, rz);
      coll1dGroup.add(rail);
    }

    const cart1D1 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.48, 0.66), emeraldMat);
    cart1D1.castShadow = true;
    const cart1D2 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.48, 0.66), amberMat);
    cart1D2.castShadow = true;
    coll1dGroup.add(cart1D1, cart1D2);

    const impactSpark1D = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 16, 16),
      new THREE.MeshStandardMaterial({
        color: '#fde68a',
        emissive: '#f59e0b',
        emissiveIntensity: 1.0,
        transparent: true,
        opacity: 0.78,
      }),
    );
    coll1dGroup.add(impactSpark1D);

    // Overhead COM Beacon & Rail
    const comRail1D = createDashedSegment(0x38bdf8);
    updateSegment(comRail1D, new THREE.Vector3(-4.8, 0.38, 0.25), new THREE.Vector3(4.8, 0.38, 0.25), true);
    coll1dGroup.add(comRail1D);

    const comBeacon1D = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), skyMat);
    coll1dGroup.add(comBeacon1D);
    const comDropLine1D = createDashedSegment(0x38bdf8);
    coll1dGroup.add(comDropLine1D);

    const c1Badge = createBadgeRig('m₁', '#10b981', '#a7f3d0', 1.3, 0.29);
    const c2Badge = createBadgeRig('m₂', '#f59e0b', '#fde68a', 1.3, 0.29);
    const com1DBadge = createBadgeRig('COM · v_cm', '#38bdf8', '#bae6fd', 1.65, 0.31);
    coll1dGroup.add(c1Badge.sprite, c2Badge.sprite, com1DBadge.sprite);

    const c1dArrowP1 = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'p₁');
    const c1dArrowP2 = createArrowRig(0xf59e0b, '#f59e0b', '#fde68a', 'p₂');
    const c1dArrowF21 = createArrowRig(0xfb7185, '#fb7185', '#fecdd3', 'F₂→₁', 0.85);
    const c1dArrowF12 = createArrowRig(0xfb7185, '#fb7185', '#fecdd3', 'F₁→₂', 0.85);
    coll1dGroup.add(
      c1dArrowP1.group,
      c1dArrowP2.group,
      c1dArrowF21.group,
      c1dArrowF12.group,
    );

    // Rear 3D Impulse & Total Momentum Towers
    const c1dTowers = new THREE.Group();
    c1dTowers.position.set(0, -1.16, -2.0);
    coll1dGroup.add(c1dTowers);
    const c1dTowerBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 1.0), darkMetalMat);
    c1dTowerBase.position.y = 0.08;
    c1dTowers.add(c1dTowerBase);

    const j21Tower = new THREE.Mesh(unitTowerGeo, emeraldMat);
    j21Tower.position.set(-1.35, 0.16, 0);
    const j12Tower = new THREE.Mesh(unitTowerGeo, amberMat);
    j12Tower.position.set(0, 0.16, 0);
    const pSysTower1D = new THREE.Mesh(unitTowerGeo, skyMat);
    pSysTower1D.position.set(1.35, 0.16, 0);
    c1dTowers.add(j21Tower, j12Tower, pSysTower1D);

    const j21Badge = createBadgeRig('|J₂→₁|', '#10b981', '#a7f3d0', 1.5, 0.3);
    const j12Badge = createBadgeRig('|J₁→₂|', '#f59e0b', '#fde68a', 1.5, 0.3);
    const pSysBadge1D = createBadgeRig('p_sys', '#38bdf8', '#bae6fd', 1.5, 0.3);
    c1dTowers.add(j21Badge.sprite, j12Badge.sprite, pSysBadge1D.sprite);

    // =========================================================================
    // GROUP 2: SYSTEM SELECTION & BOUNDARY AUDIT (LO 4.3.B)
    // =========================================================================
    const boundaryGroup = new THREE.Group();
    scene.add(boundaryGroup);

    const trackSys = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.22, 1.38), darkMetalMat);
    trackSys.position.set(0, -1.06, 0.25);
    boundaryGroup.add(trackSys);

    const sysCart1 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.48, 0.66), emeraldMat);
    sysCart1.castShadow = true;
    const sysCart2 = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.48, 0.66), amberMat);
    sysCart2.castShadow = true;
    boundaryGroup.add(sysCart1, sysCart2);

    // Dynamic 3D Translucent Boundary Box + Wireframe
    const boundaryBoxMat = new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: '#10b981',
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const boundaryBoxMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), boundaryBoxMat);
    const boundaryWireMat = new THREE.LineBasicMaterial({ color: '#34d399' });
    const boundaryWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
      boundaryWireMat,
    );
    boundaryBoxMesh.add(boundaryWire);
    boundaryGroup.add(boundaryBoxMesh);

    const boundaryLabelBadge = createBadgeRig(
      'SYSTEM: {Cart 1 + Cart 2}',
      '#10b981',
      '#a7f3d0',
      2.35,
      0.35,
    );
    boundaryGroup.add(boundaryLabelBadge.sprite);

    const sysArrowP1 = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'p₁');
    const sysArrowP2 = createArrowRig(0xf59e0b, '#f59e0b', '#fde68a', 'p₂');
    const sysArrowFext = createArrowRig(0xfb7185, '#fb7185', '#fecdd3', 'F_ext');
    boundaryGroup.add(sysArrowP1.group, sysArrowP2.group, sysArrowFext.group);

    // Rear System vs Environment Transfer Bars
    const sysTowers = new THREE.Group();
    sysTowers.position.set(0, -1.16, -2.05);
    boundaryGroup.add(sysTowers);
    const sysTowerBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 1.0), darkMetalMat);
    sysTowerBase.position.y = 0.08;
    sysTowers.add(sysTowerBase);

    const barSysMesh = new THREE.Mesh(unitTowerGeo, skyMat);
    barSysMesh.position.set(-1.3, 0.16, 0);
    const barEnvMesh = new THREE.Mesh(unitTowerGeo, roseMat);
    barEnvMesh.position.set(0, 0.16, 0);
    const barUnivMesh = new THREE.Mesh(unitTowerGeo, emeraldMat);
    barUnivMesh.position.set(1.3, 0.16, 0);
    sysTowers.add(barSysMesh, barEnvMesh, barUnivMesh);

    const barSysBadge = createBadgeRig('p_sys', '#38bdf8', '#bae6fd', 1.55, 0.3);
    const barEnvBadge = createBadgeRig('p_env', '#fb7185', '#fecdd3', 1.55, 0.3);
    const barUnivBadge = createBadgeRig('p_univ', '#10b981', '#a7f3d0', 1.55, 0.3);
    sysTowers.add(barSysBadge.sprite, barEnvBadge.sprite, barUnivBadge.sprite);

    // =========================================================================
    // GROUP 3: EXPLOSIONS & MULTI-BODY RECOIL (4.3.A.1, 4.3.A.4)
    // =========================================================================
    const explosionGroup = new THREE.Group();
    scene.add(explosionGroup);

    const expPlatform = new THREE.Mesh(
      new THREE.CylinderGeometry(3.8, 3.95, 0.2, 64),
      darkMetalMat,
    );
    expPlatform.position.set(0, -1.06, 0);
    expPlatform.receiveShadow = true;
    explosionGroup.add(expPlatform);

    const expRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.5, 0.04, 12, 36),
      amberMat,
    );
    expRing.rotation.x = Math.PI / 2;
    expRing.position.y = -0.92;
    explosionGroup.add(expRing);

    const expBody1 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.44, 0.56), emeraldMat);
    const expBody2 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.44, 0.56), amberMat);
    const expBody3 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.44, 0.56), violetMat);
    expBody1.castShadow = true;
    expBody2.castShadow = true;
    expBody3.castShadow = true;
    explosionGroup.add(expBody1, expBody2, expBody3);

    const comBeaconExp = new THREE.Mesh(new THREE.OctahedronGeometry(0.21, 0), skyMat);
    explosionGroup.add(comBeaconExp);
    const comExpBadge = createBadgeRig('COM · v_cm', '#38bdf8', '#bae6fd', 1.65, 0.31);
    explosionGroup.add(comExpBadge.sprite);

    const expArrowP1 = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'p₁');
    const expArrowP2 = createArrowRig(0xf59e0b, '#f59e0b', '#fde68a', 'p₂');
    const expArrowP3 = createArrowRig(0xa78bfa, '#a78bfa', '#ddd6fe', 'p₃');
    const expArrowCom = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'v_cm', 0.85);
    explosionGroup.add(
      expArrowP1.group,
      expArrowP2.group,
      expArrowP3.group,
      expArrowCom.group,
    );

    // =========================================================================
    // GROUP 4: 2D GLANCING COLLISION & 3D QUALITATIVE BOUNDARY (4.3.A.2, 4.3.A.4)
    // =========================================================================
    const coll2dGroup = new THREE.Group();
    scene.add(coll2dGroup);

    const table2D = new THREE.Mesh(
      new THREE.CylinderGeometry(3.15, 3.3, 0.2, 64),
      darkMetalMat,
    );
    table2D.position.set(-0.9, -1.06, 0);
    table2D.receiveShadow = true;
    coll2dGroup.add(table2D);

    const tableRim2D = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.055, 14, 72), chromeMat);
    tableRim2D.rotation.x = Math.PI / 2;
    tableRim2D.position.set(-0.9, -0.94, 0);
    coll2dGroup.add(tableRim2D);

    const puck2D1 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.2, 28), emeraldMat);
    const puck2D2 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.2, 28), amberMat);
    puck2D1.castShadow = true;
    puck2D2.castShadow = true;
    coll2dGroup.add(puck2D1, puck2D2);

    const com2DMarker = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), skyMat);
    coll2dGroup.add(com2DMarker);

    const ray2DIn = createDashedSegment(0x38bdf8);
    const ray2DOut1 = createDashedSegment(0x10b981);
    const ray2DOut2 = createDashedSegment(0xf59e0b);
    coll2dGroup.add(ray2DIn, ray2DOut1, ray2DOut2);

    const c2dArrowP1 = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'p₁');
    const c2dArrowP2 = createArrowRig(0xf59e0b, '#f59e0b', '#fde68a', 'p₂');
    const c2dArrowCom = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'v_cm', 0.85);
    coll2dGroup.add(c2dArrowP1.group, c2dArrowP2.group, c2dArrowCom.group);

    // Right-side 3D Momentum Vector Sum Rig (p1f + p2f = p_sys)
    const sumRig = new THREE.Group();
    sumRig.position.set(3.55, -0.82, 0);
    coll2dGroup.add(sumRig);
    const sumPad = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.85, 0.16, 40), darkMetalMat);
    sumPad.position.y = -0.22;
    sumRig.add(sumPad);

    const sumArrowP1 = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'p₁f', 0.82);
    const sumArrowP2 = createArrowRig(0xf59e0b, '#f59e0b', '#fde68a', 'p₂f', 0.82);
    const sumArrowTot = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'p_sys', 0.82);
    sumRig.add(sumArrowP1.group, sumArrowP2.group, sumArrowTot.group);

    const sumBadge = createBadgeRig(
      'Vector Sum: p₁f + p₂f = p₁i',
      '#38bdf8',
      '#bae6fd',
      2.05,
      0.32,
    );
    sumBadge.sprite.position.set(0, 0.72, -1.55);
    sumRig.add(sumBadge.sprite);

    // =========================================================================
    // CAMERA SYNC
    // =========================================================================
    const syncCamera = (mode: Conservation43Mode, vm: '3d' | '2d') => {
      if (vm === '2d') {
        if (mode === 'collision_2d' || (mode === 'explosion_recoil' && latestPropsRef.current.params.explosionKind === 'burst_2d_3body')) {
          camera.position.set(0.3, 11.4, 0.05);
          controls.target.set(0.3, -0.9, 0);
        } else {
          camera.position.set(0.1, 0.65, 11.8);
          controls.target.set(0.1, 0.15, 0);
        }
        controls.enableRotate = false;
      } else {
        if (mode === 'collision_2d') {
          camera.position.set(0.5, 6.4, 9.2);
          controls.target.set(0.4, -0.5, 0);
        } else if (mode === 'explosion_recoil') {
          camera.position.set(0.8, 5.2, 9.6);
          controls.target.set(0, -0.3, 0);
        } else {
          camera.position.set(1.8, 3.3, 10.6);
          controls.target.set(0, 0.15, -0.35);
        }
        controls.enableRotate = true;
      }
      controls.update();
    };
    syncCameraRef.current = syncCamera;
    syncCamera(latestPropsRef.current.params.mode, latestPropsRef.current.viewMode);

    // =========================================================================
    // RENDER SCENE
    // =========================================================================
    const renderScene = () => {
      const { params: p, evaluation: ev } = latestPropsRef.current;

      coll1dGroup.visible = p.mode === 'collision_1d';
      boundaryGroup.visible = p.mode === 'system_boundary';
      explosionGroup.visible = p.mode === 'explosion_recoil';
      coll2dGroup.visible = p.mode === 'collision_2d';

      if (p.mode === 'collision_1d') {
        const c = ev.coll1d;
        const s1 = clamp(Math.pow(c.m1Kg / 2, 1 / 3), 0.7, 1.48);
        const s2 = clamp(Math.pow(c.m2Kg / 2, 1 / 3), 0.7, 1.48);
        cart1D1.scale.setScalar(s1);
        cart1D2.scale.setScalar(s2);

        const x1 = clamp(c.x1M, -4.4, 4.4);
        const x2 = clamp(c.x2M, -4.4, 4.4);
        const y1 = -0.92 + 0.26 * s1;
        const y2 = -0.92 + 0.26 * s2;
        cart1D1.position.set(x1, y1, 0.25);
        cart1D2.position.set(x2, y2, 0.25);

        impactSpark1D.visible = c.isColliding;
        impactSpark1D.position.set((x1 + x2) * 0.5, -0.68, 0.25);

        const xCmVis = clamp(c.xCmM, -4.4, 4.4);
        comBeacon1D.visible = p.showComBeacon;
        comDropLine1D.visible = p.showComBeacon;
        com1DBadge.sprite.visible = p.showComBeacon;
        if (p.showComBeacon) {
          comBeacon1D.position.set(xCmVis, 0.38, 0.25);
          updateSegment(
            comDropLine1D,
            new THREE.Vector3(xCmVis, 0.38, 0.25),
            new THREE.Vector3(xCmVis, -0.9, 0.25),
            true,
          );
          com1DBadge.sprite.position.set(xCmVis, 0.82, 0.25);
          updateBadgeRig(
            com1DBadge,
            `COM v_cm=${c.vCmMs.toFixed(2)} m/s`,
            '#38bdf8',
            '#bae6fd',
          );
        }

        c1Badge.sprite.position.set(x1, y1 + 0.55, 0.25);
        c2Badge.sprite.position.set(x2, y2 + 0.55, 0.25);
        updateBadgeRig(c1Badge, `m₁=${c.m1Kg.toFixed(1)}kg`, '#10b981', '#a7f3d0');
        updateBadgeRig(c2Badge, `m₂=${c.m2Kg.toFixed(1)}kg`, '#f59e0b', '#fde68a');

        updateArrowRig(
          c1dArrowP1,
          new THREE.Vector3(x1, y1 + 0.14, 0.25),
          new THREE.Vector3(c.p1NowKgMs >= 0 ? 1 : -1, 0, 0),
          Math.abs(c.p1NowKgMs) * 0.08,
          p.showVectors && Math.abs(c.p1NowKgMs) > 0.1,
          `p₁=${c.p1NowKgMs.toFixed(1)}`,
          '#10b981',
          '#a7f3d0',
          new THREE.Vector3(0, 0.25, 0),
        );
        updateArrowRig(
          c1dArrowP2,
          new THREE.Vector3(x2, y2 + 0.14, 0.25),
          new THREE.Vector3(c.p2NowKgMs >= 0 ? 1 : -1, 0, 0),
          Math.abs(c.p2NowKgMs) * 0.08,
          p.showVectors && Math.abs(c.p2NowKgMs) > 0.1,
          `p₂=${c.p2NowKgMs.toFixed(1)}`,
          '#f59e0b',
          '#fde68a',
          new THREE.Vector3(0, 0.25, 0),
        );
        updateArrowRig(
          c1dArrowF21,
          new THREE.Vector3(x1, y1 - 0.1, 0.65),
          new THREE.Vector3(c.f2on1NowN >= 0 ? 1 : -1, 0, 0),
          Math.abs(c.f2on1NowN) * 0.025,
          p.showVectors && c.isColliding && Math.abs(c.f2on1NowN) > 0.5,
          `F₂→₁`,
          '#fb7185',
          '#fecdd3',
          new THREE.Vector3(0, -0.25, 0),
        );
        updateArrowRig(
          c1dArrowF12,
          new THREE.Vector3(x2, y2 - 0.1, 0.65),
          new THREE.Vector3(c.f1on2NowN >= 0 ? 1 : -1, 0, 0),
          Math.abs(c.f1on2NowN) * 0.025,
          p.showVectors && c.isColliding && Math.abs(c.f1on2NowN) > 0.5,
          `F₁→₂`,
          '#fb7185',
          '#fecdd3',
          new THREE.Vector3(0, -0.25, 0),
        );

        const maxT = Math.max(Math.abs(c.j2on1Ns), Math.abs(c.pSysKgMs), 10);
        const hJ21 = clamp((Math.abs(c.j2on1Ns) / maxT) * 2.1, 0.1, 2.3);
        const hJ12 = clamp((Math.abs(c.j1on2Ns) / maxT) * 2.1, 0.1, 2.3);
        const hPS = clamp((Math.abs(c.pSysKgMs) / maxT) * 2.1, 0.1, 2.3);
        j21Tower.scale.y = hJ21;
        j12Tower.scale.y = hJ12;
        pSysTower1D.scale.y = hPS;
        j21Badge.sprite.position.set(-1.35, 0.42 + hJ21, 0);
        j12Badge.sprite.position.set(0, 0.42 + hJ12, 0);
        pSysBadge1D.sprite.position.set(1.35, 0.42 + hPS, 0);
        updateBadgeRig(j21Badge, `J₂→₁=${c.j2on1Ns.toFixed(1)}`, '#10b981', '#a7f3d0');
        updateBadgeRig(j12Badge, `J₁→₂=${c.j1on2Ns.toFixed(1)}`, '#f59e0b', '#fde68a');
        updateBadgeRig(pSysBadge1D, `p_sys=${c.pSysKgMs.toFixed(1)}`, '#38bdf8', '#bae6fd');
      } else if (p.mode === 'system_boundary') {
        const b = ev.boundary;
        const s1 = clamp(Math.pow(b.m1Kg / 2, 1 / 3), 0.7, 1.45);
        const s2 = clamp(Math.pow(b.m2Kg / 2, 1 / 3), 0.7, 1.45);
        sysCart1.scale.setScalar(s1);
        sysCart2.scale.setScalar(s2);

        const x1 = clamp(b.x1M, -4.4, 4.4);
        const x2 = clamp(b.x2M, -4.4, 4.4);
        const y1 = -0.92 + 0.26 * s1;
        const y2 = -0.92 + 0.26 * s2;
        sysCart1.position.set(x1, y1, 0.25);
        sysCart2.position.set(x2, y2, 0.25);

        // Morphable 3D System Boundary Box
        boundaryBoxMesh.visible = p.showBoundaryBox;
        boundaryLabelBadge.sprite.visible = p.showBoundaryBox;
        if (p.showBoundaryBox) {
          let boxMinX = Math.min(x1, x2) - 0.85;
          let boxMaxX = Math.max(x1, x2) + 0.85;
          let boxH = 1.45;
          let boxD = 1.45;
          if (b.selectedSystem === 'cart1_only') {
            boxMinX = x1 - 0.75;
            boxMaxX = x1 + 0.75;
          } else if (b.selectedSystem === 'cart2_only') {
            boxMinX = x2 - 0.75;
            boxMaxX = x2 + 0.75;
          } else if (b.selectedSystem === 'carts_plus_env') {
            boxMinX = -4.95;
            boxMaxX = 4.95;
            boxH = 2.05;
            boxD = 2.15;
          }
          const boxW = Math.max(1.4, boxMaxX - boxMinX);
          const boxCx = (boxMinX + boxMaxX) * 0.5;
          boundaryBoxMesh.position.set(boxCx, -0.5, 0.25);
          boundaryBoxMesh.scale.set(boxW, boxH, boxD);

          const colHex = b.isConserved ? 0x10b981 : 0xfb7185;
          const borderCss = b.isConserved ? '#10b981' : '#fb7185';
          const textCss = b.isConserved ? '#a7f3d0' : '#fecdd3';
          boundaryBoxMat.color.setHex(colHex);
          boundaryBoxMat.emissive.setHex(colHex);
          boundaryWireMat.color.setHex(b.isConserved ? 0x34d399 : 0xfda4af);

          boundaryLabelBadge.sprite.position.set(boxCx, -0.5 + boxH * 0.5 + 0.35, 0.25);
          updateBadgeRig(
            boundaryLabelBadge,
            `${b.systemLabel} · ${b.isConserved ? 'Δp=0 (CONSERVED)' : `Δp=${b.deltaPSys.toFixed(1)}`}`,
            borderCss,
            textCss,
          );
        }

        updateArrowRig(
          sysArrowP1,
          new THREE.Vector3(x1, y1 + 0.14, 0.25),
          new THREE.Vector3(b.p1Now >= 0 ? 1 : -1, 0, 0),
          Math.abs(b.p1Now) * 0.08,
          p.showVectors && Math.abs(b.p1Now) > 0.1,
          `p₁=${b.p1Now.toFixed(1)}`,
          '#10b981',
          '#a7f3d0',
          new THREE.Vector3(0, 0.24, 0),
        );
        updateArrowRig(
          sysArrowP2,
          new THREE.Vector3(x2, y2 + 0.14, 0.25),
          new THREE.Vector3(b.p2Now >= 0 ? 1 : -1, 0, 0),
          Math.abs(b.p2Now) * 0.08,
          p.showVectors && Math.abs(b.p2Now) > 0.1,
          `p₂=${b.p2Now.toFixed(1)}`,
          '#f59e0b',
          '#fde68a',
          new THREE.Vector3(0, 0.24, 0),
        );
        updateArrowRig(
          sysArrowFext,
          new THREE.Vector3((x1 + x2) * 0.5, 0.32, 0.25),
          new THREE.Vector3(b.externalForceN >= 0 ? 1 : -1, 0, 0),
          Math.abs(b.externalForceN) * 0.14,
          p.showVectors && Math.abs(b.externalForceN) > 0.2,
          `F_ext=${b.externalForceN.toFixed(1)}N`,
          '#fb7185',
          '#fecdd3',
          new THREE.Vector3(0, 0.3, 0),
        );

        const maxB = Math.max(Math.abs(b.pSysNow), Math.abs(b.pEnvNow), Math.abs(b.pUnivNow), 10);
        const hSys = clamp((Math.abs(b.pSysNow) / maxB) * 2.0, 0.1, 2.2);
        const hEnv = clamp((Math.abs(b.pEnvNow) / maxB) * 2.0, 0.08, 2.2);
        const hUniv = clamp((Math.abs(b.pUnivNow) / maxB) * 2.0, 0.1, 2.2);
        barSysMesh.scale.y = hSys;
        barEnvMesh.scale.y = hEnv;
        barUnivMesh.scale.y = hUniv;
        barSysBadge.sprite.position.set(-1.3, 0.42 + hSys, 0);
        barEnvBadge.sprite.position.set(0, 0.42 + hEnv, 0);
        barUnivBadge.sprite.position.set(1.3, 0.42 + hUniv, 0);
        updateBadgeRig(barSysBadge, `p_sys=${b.pSysNow.toFixed(1)}`, '#38bdf8', '#bae6fd');
        updateBadgeRig(barEnvBadge, `p_env=${b.pEnvNow.toFixed(1)}`, '#fb7185', '#fecdd3');
        updateBadgeRig(barUnivBadge, `p_univ=${b.pUnivNow.toFixed(1)}`, '#10b981', '#a7f3d0');
      } else if (p.mode === 'explosion_recoil') {
        const ex = ev.explosion;
        const b1 = ex.bodies[0];
        const b2 = ex.bodies[1];
        const b3 = ex.bodies[2];

        const s1 = clamp(Math.pow(b1.massKg / 2, 1 / 3), 0.72, 1.42);
        const s2 = clamp(Math.pow(b2.massKg / 2, 1 / 3), 0.72, 1.42);
        expBody1.scale.setScalar(s1);
        expBody2.scale.setScalar(s2);
        expBody1.position.set(clamp(b1.xM, -3.6, 3.6), -0.74, clamp(-b1.yM, -3.2, 3.2));
        expBody2.position.set(clamp(b2.xM, -3.6, 3.6), -0.74, clamp(-b2.yM, -3.2, 3.2));

        expBody3.visible = ex.is3Body2D && Boolean(b3);
        if (b3 && expBody3.visible) {
          const s3 = clamp(Math.pow(b3.massKg / 2, 1 / 3), 0.72, 1.42);
          expBody3.scale.setScalar(s3);
          expBody3.position.set(clamp(b3.xM, -3.6, 3.6), -0.74, clamp(-b3.yM, -3.2, 3.2));
        }

        expRing.visible = ex.hasSplit;
        const ringPulse = ex.hasSplit ? clamp(1 + (p.expTimeS - 1.0) * 1.4, 0.8, 3.4) : 0.6;
        expRing.scale.setScalar(ringPulse);

        const cmX = clamp(ex.xCmM, -3.4, 3.4);
        const cmZ = clamp(-ex.yCmM, -3.4, 3.4);
        comBeaconExp.visible = p.showComBeacon;
        comExpBadge.sprite.visible = p.showComBeacon;
        if (p.showComBeacon) {
          comBeaconExp.position.set(cmX, 0.25, cmZ);
          comExpBadge.sprite.position.set(cmX, 0.72, cmZ);
          updateBadgeRig(
            comExpBadge,
            `COM v_cm=(${ex.vCmXMs.toFixed(1)}, ${ex.vCmYMs.toFixed(1)})`,
            '#38bdf8',
            '#bae6fd',
          );
        }

        const pScale = 0.08;
        updateArrowRig(
          expArrowP1,
          expBody1.position.clone().add(new THREE.Vector3(0, 0.3, 0)),
          new THREE.Vector3(b1.px, 0, -b1.py),
          Math.hypot(b1.px, b1.py) * pScale,
          p.showVectors && Math.hypot(b1.px, b1.py) > 0.1,
          `p₁=${Math.hypot(b1.px, b1.py).toFixed(1)}`,
          '#10b981',
          '#a7f3d0',
          new THREE.Vector3(0, 0.25, 0),
        );
        updateArrowRig(
          expArrowP2,
          expBody2.position.clone().add(new THREE.Vector3(0, 0.3, 0)),
          new THREE.Vector3(b2.px, 0, -b2.py),
          Math.hypot(b2.px, b2.py) * pScale,
          p.showVectors && Math.hypot(b2.px, b2.py) > 0.1,
          `p₂=${Math.hypot(b2.px, b2.py).toFixed(1)}`,
          '#f59e0b',
          '#fde68a',
          new THREE.Vector3(0, 0.25, 0),
        );
        if (b3 && expBody3.visible) {
          updateArrowRig(
            expArrowP3,
            expBody3.position.clone().add(new THREE.Vector3(0, 0.3, 0)),
            new THREE.Vector3(b3.px, 0, -b3.py),
            Math.hypot(b3.px, b3.py) * pScale,
            p.showVectors && Math.hypot(b3.px, b3.py) > 0.1,
            `p₃=${Math.hypot(b3.px, b3.py).toFixed(1)}`,
            '#a78bfa',
            '#ddd6fe',
            new THREE.Vector3(0, 0.25, 0),
          );
        } else {
          expArrowP3.group.visible = false;
        }
        updateArrowRig(
          expArrowCom,
          new THREE.Vector3(cmX, 0.25, cmZ),
          new THREE.Vector3(ex.vCmXMs, 0, -ex.vCmYMs),
          Math.hypot(ex.vCmXMs, ex.vCmYMs) * 0.25,
          p.showVectors && p.showComBeacon && Math.hypot(ex.vCmXMs, ex.vCmYMs) > 0.1,
          `v_cm`,
          '#38bdf8',
          '#bae6fd',
          new THREE.Vector3(0, 0.2, 0),
        );
      } else {
        // collision_2d
        const d2 = ev.coll2d;
        const cx = -0.9;
        const s1 = clamp(Math.pow(d2.m1Kg / 2, 1 / 3), 0.72, 1.42);
        const s2 = clamp(Math.pow(d2.m2Kg / 2, 1 / 3), 0.72, 1.42);
        puck2D1.scale.setScalar(s1);
        puck2D2.scale.setScalar(s2);

        const p1X = cx + clamp(d2.p1Pos.x, -2.7, 2.7);
        const p1Z = clamp(-d2.p1Pos.y, -2.7, 2.7);
        const p1Y = -0.84 + clamp(d2.p1Pos.z, -0.8, 1.4);

        const p2X = cx + clamp(d2.p2Pos.x, -2.7, 2.7);
        const p2Z = clamp(-d2.p2Pos.y, -2.7, 2.7);
        const p2Y = -0.84 + clamp(d2.p2Pos.z, -0.8, 1.4);

        puck2D1.position.set(p1X, p1Y, p1Z);
        puck2D2.position.set(p2X, p2Y, p2Z);

        com2DMarker.visible = p.showComBeacon;
        com2DMarker.position.set(
          cx + clamp(d2.cmPos.x, -2.7, 2.7),
          -0.68,
          clamp(-d2.cmPos.y, -2.7, 2.7),
        );

        const origin = new THREE.Vector3(cx, -0.86, 0);
        updateSegment(ray2DIn, new THREE.Vector3(cx - 2.6, -0.86, 0), origin, true);
        updateSegment(
          ray2DOut1,
          origin,
          new THREE.Vector3(
            cx + 2.5 * Math.cos((d2.theta1Deg * Math.PI) / 180),
            -0.86 + (p.show3DQualitative ? 0.55 : 0),
            -2.5 * Math.sin((d2.theta1Deg * Math.PI) / 180),
          ),
          true,
        );
        updateSegment(
          ray2DOut2,
          origin,
          new THREE.Vector3(
            cx + 2.5 * Math.cos((d2.theta2Deg * Math.PI) / 180),
            -0.86 - (p.show3DQualitative ? 0.35 : 0),
            -2.5 * Math.sin((d2.theta2Deg * Math.PI) / 180),
          ),
          true,
        );

        const vecScale = 0.085;
        const p1Vec = d2.hasImpacted
          ? new THREE.Vector3(d2.p1fx, d2.p1fz * 0.45, -d2.p1fy)
          : new THREE.Vector3(d2.p1ix, 0, 0);
        const p2Vec = d2.hasImpacted
          ? new THREE.Vector3(d2.p2fx, d2.p2fz * 0.45, -d2.p2fy)
          : new THREE.Vector3(0, 0, 0);

        updateArrowRig(
          c2dArrowP1,
          new THREE.Vector3(p1X, p1Y + 0.16, p1Z),
          p1Vec,
          p1Vec.length() * vecScale,
          p.showVectors && p1Vec.length() > 0.1,
          `p₁=${p1Vec.length().toFixed(1)}`,
          '#10b981',
          '#a7f3d0',
          new THREE.Vector3(0, 0.25, 0),
        );
        updateArrowRig(
          c2dArrowP2,
          new THREE.Vector3(p2X, p2Y + 0.16, p2Z),
          p2Vec,
          p2Vec.length() * vecScale,
          p.showVectors && p2Vec.length() > 0.1,
          `p₂=${p2Vec.length().toFixed(1)}`,
          '#f59e0b',
          '#fde68a',
          new THREE.Vector3(0, 0.25, 0),
        );
        updateArrowRig(
          c2dArrowCom,
          com2DMarker.position.clone().add(new THREE.Vector3(0, 0.18, 0)),
          new THREE.Vector3(d2.vCmXMs, 0, 0),
          d2.vCmXMs * 0.24,
          p.showVectors && p.showComBeacon && d2.vCmXMs > 0.1,
          `v_cm=${d2.vCmXMs.toFixed(1)}`,
          '#38bdf8',
          '#bae6fd',
          new THREE.Vector3(0, 0.26, 0),
        );

        // Right-side Vector Sum Rig (p1f + p2f = p1i)
        const sScale = 1.8 / Math.max(8, d2.p1ix);
        const v1Sum = new THREE.Vector3(d2.p1fx * sScale, 0, -d2.p1fy * sScale);
        const v2Sum = new THREE.Vector3(d2.p2fx * sScale, 0, -d2.p2fy * sScale);
        const vTotSum = new THREE.Vector3(d2.p1ix * sScale, 0, 0);

        updateArrowRig(
          sumArrowP1,
          new THREE.Vector3(-0.9, 0, 0),
          v1Sum,
          v1Sum.length(),
          v1Sum.length() > 0.05,
          'p₁f',
          '#10b981',
          '#a7f3d0',
          new THREE.Vector3(0, 0.22, 0),
          2.2,
        );
        updateArrowRig(
          sumArrowP2,
          new THREE.Vector3(-0.9, 0, 0).add(v1Sum),
          v2Sum,
          v2Sum.length(),
          v2Sum.length() > 0.05,
          'p₂f',
          '#f59e0b',
          '#fde68a',
          new THREE.Vector3(0, 0.22, 0),
          2.2,
        );
        updateArrowRig(
          sumArrowTot,
          new THREE.Vector3(-0.9, 0.08, 0),
          vTotSum,
          vTotSum.length(),
          vTotSum.length() > 0.05,
          'p_sys = p₁i',
          '#38bdf8',
          '#bae6fd',
          new THREE.Vector3(0, 0.3, 0),
          2.2,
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
