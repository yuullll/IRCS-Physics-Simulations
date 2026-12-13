'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Collisions44Evaluation,
  Collisions44Params,
  clamp44,
} from '@/lib/physics/elastic-inelastic-4-4';

interface Collisions44ViewportProps {
  params: Collisions44Params;
  evaluation: Collisions44Evaluation;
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

interface CartRig {
  group: THREE.Group;
  massPlates: THREE.Mesh[];
  wheels: THREE.Mesh[];
  springBumper: THREE.Group;
  damperBumper: THREE.Group;
  velcroBumper: THREE.Group;
  thermalStripMat: THREE.MeshStandardMaterial;
  badge: BadgeRig;
}

interface EnergyTowerRig {
  group: THREE.Group;
  fillMesh: THREE.Mesh;
  capMesh: THREE.Mesh;
  topBadge: BadgeRig;
}

function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl =
      c.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      c.getContext('webgl', { failIfMajorPerformanceCaveat: false });
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    return /SwiftShader|llvmpipe|Software|Mesa|Microsoft Basic/i.test(rendererStr);
  } catch {
    return true;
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
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  ctx.font = '700 23px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 1);
}

function createBadgeRig(
  initialText: string,
  borderColor: string,
  textColor = '#f8fafc',
  scaleX = 1.75,
  scaleY = 0.34,
  widthPx = 440,
): BadgeRig {
  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = 76;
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

function createTrackRulerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0d1d19';
  ctx.fillRect(0, 0, 1024, 128);

  // Subtle brushed horizontal grain
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < 128; y += 4) {
    ctx.fillRect(0, y, 1024, 1);
  }

  // Ruler ticks along track length (-6 m to +6 m)
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
  ctx.fillStyle = 'rgba(209, 250, 229, 0.85)';
  ctx.font = '700 20px ui-monospace, monospace';
  ctx.textAlign = 'center';

  for (let i = 0; i <= 24; i++) {
    const x = (i / 24) * 1024;
    const isMajor = i % 2 === 0;
    ctx.lineWidth = isMajor ? 2.5 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, isMajor ? 34 : 18);
    ctx.moveTo(x, 128);
    ctx.lineTo(x, isMajor ? 94 : 110);
    ctx.stroke();

    if (isMajor && i > 0 && i < 24) {
      const mVal = -6 + i / 2;
      ctx.fillText(`${mVal > 0 ? '+' : ''}${mVal}m`, x, 70);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowDisc(radiusX = 0.72, radiusZ = 0.48): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0,0,0,0.58)');
  grad.addColorStop(0.6, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 24), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.scale.set(radiusX, radiusZ, 1);
  return mesh;
}

function createHelicalSpringMesh(facingDir: 1 | -1, colorHex: number): THREE.Mesh {
  const pts: THREE.Vector3[] = [];
  const turns = 4.5;
  const steps = 42;
  const length = 0.24;
  const radius = 0.085;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * turns * Math.PI * 2;
    pts.push(
      new THREE.Vector3(
        facingDir * t * length,
        Math.cos(angle) * radius,
        Math.sin(angle) * radius,
      ),
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 44, 0.016, 8, false);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.28,
    metalness: 0.72,
    roughness: 0.22,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Builds a composite 9-part precision physics cart (chassis, deck, 4 wheels,
 * calibrated stacked mass plates, and 3 morphable collision bumpers).
 */
function createCompositeCart(
  accentHex: number,
  borderCss: string,
  textCss: string,
  facingDir: 1 | -1,
  initialLabel: string,
): CartRig {
  const group = new THREE.Group();

  // Contact shadow disc
  const shadowDisc = createContactShadowDisc(0.78, 0.52);
  shadowDisc.position.set(0, 0.018, 0);
  group.add(shadowDisc);

  // 1. Primary beveled chassis hull
  const hullMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.36,
    metalness: 0.42,
  });
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.3, 0.72), hullMat);
  chassis.position.set(0, 0.27, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // 2. Dark anodized upper instrument deck
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.68,
    metalness: 0.28,
  });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.07, 0.62), deckMat);
  deck.position.set(0, 0.45, 0);
  deck.castShadow = true;
  group.add(deck);

  // 3. Thermal dissipation accent strip along cart sides (glows in inelastic collisions)
  const thermalStripMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: 0xfb7185,
    emissiveIntensity: 0.0,
    roughness: 0.25,
    metalness: 0.35,
  });
  const thermalStrip = new THREE.Mesh(
    new THREE.BoxGeometry(1.08, 0.055, 0.745),
    thermalStripMat,
  );
  thermalStrip.position.set(0, 0.27, 0);
  group.add(thermalStrip);

  // 4. Four machined steel wheels + hubs
  const wheels: THREE.Mesh[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.08, 18);
  wheelGeo.rotateX(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.24,
    metalness: 0.78,
  });
  const wheelOffsets: Array<[number, number]> = [
    [-0.34, 0.36],
    [0.34, 0.36],
    [-0.34, -0.36],
    [0.34, -0.36],
  ];
  for (const [wx, wz] of wheelOffsets) {
    const wMesh = new THREE.Mesh(wheelGeo, wheelMat);
    wMesh.position.set(wx, 0.11, wz);
    wMesh.castShadow = true;
    group.add(wMesh);
    wheels.push(wMesh);
  }

  // 5. Calibrated stackable mass plates (up to 5 visible plates scaling with mass)
  const massPlates: THREE.Mesh[] = [];
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.32,
    metalness: 0.68,
  });
  for (let i = 0; i < 5; i++) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.068, 0.44), plateMat);
    plate.position.set(0, 0.525 + i * 0.074, 0);
    plate.castShadow = true;
    group.add(plate);
    massPlates.push(plate);
  }

  // 6A. Elastic helical spring + magnetic bumper
  const springBumper = new THREE.Group();
  springBumper.position.set(facingDir * 0.53, 0.27, 0);
  const coil = createHelicalSpringMesh(facingDir, 0x34d399);
  const magCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.045, 18),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.6,
    }),
  );
  magCap.rotation.z = Math.PI / 2;
  magCap.position.set(facingDir * 0.25, 0, 0);
  springBumper.add(coil, magCap);
  group.add(springBumper);

  // 6B. Partially Inelastic hydraulic damper + rubber bumper
  const damperBumper = new THREE.Group();
  damperBumper.position.set(facingDir * 0.53, 0.27, 0);
  const pistonHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.16, 16),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.55 }),
  );
  pistonHousing.rotation.z = Math.PI / 2;
  pistonHousing.position.set(facingDir * 0.08, 0, 0);
  const rubberPad = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.24, 0.34),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.82, metalness: 0.08 }),
  );
  rubberPad.position.set(facingDir * 0.2, 0, 0);
  damperBumper.add(pistonHousing, rubberPad);
  damperBumper.visible = false;
  group.add(damperBumper);

  // 6C. Perfectly Inelastic Velcro / Magnetic Latch Coupler
  const velcroBumper = new THREE.Group();
  velcroBumper.position.set(facingDir * 0.53, 0.27, 0);
  const latchPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.26, 0.42),
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.9,
      metalness: 0.1,
    }),
  );
  latchPlate.position.set(facingDir * 0.07, 0, 0);
  const hookStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.22, 0.36),
    new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xe11d48,
      emissiveIntensity: 0.35,
      roughness: 0.75,
    }),
  );
  hookStripe.position.set(facingDir * 0.13, 0, 0);
  velcroBumper.add(latchPlate, hookStripe);
  velcroBumper.visible = false;
  group.add(velcroBumper);

  const badge = createBadgeRig(initialLabel, borderCss, textCss, 1.92, 0.34, 480);
  badge.sprite.position.set(0, 1.28, 0);
  group.add(badge.sprite);

  return {
    group,
    massPlates,
    wheels,
    springBumper,
    damperBumper,
    velcroBumper,
    thermalStripMat,
    badge,
  };
}

function createArrowRig(
  colorHex: number,
  borderCss: string,
  textCss: string,
  initialLabel: string,
): ArrowRig {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.2,
  });
  const shaftGeo = new THREE.CylinderGeometry(0.038, 0.038, 1, 12);
  shaftGeo.translate(0, 0.5, 0);
  const shaft = new THREE.Mesh(shaftGeo, mat);

  const headGeo = new THREE.ConeGeometry(0.105, 0.24, 14);
  headGeo.translate(0, 0.12, 0);
  const head = new THREE.Mesh(headGeo, mat);

  const badge = createBadgeRig(initialLabel, borderCss, textCss, 1.38, 0.28, 360);
  group.add(shaft, head, badge.sprite);
  return { group, shaft, head, badge };
}

const UP_AXIS = new THREE.Vector3(0, 1, 0);

function updateHorizontalArrow(
  rig: ArrowRig,
  originX: number,
  originY: number,
  originZ: number,
  velocityMs: number,
  visible: boolean,
  label: string,
  borderCss: string,
  textCss: string,
  badgeYOffset = 0.26,
) {
  const speed = Math.abs(velocityMs);
  rig.group.visible = visible && speed > 0.08;
  if (!rig.group.visible) return;

  const sign = velocityMs >= 0 ? 1 : -1;
  const len = clamp44(speed * 0.22, 0.34, 2.2);
  const shaftLen = Math.max(0.1, len - 0.24);
  const dir = new THREE.Vector3(sign, 0, 0);
  const quat = new THREE.Quaternion().setFromUnitVectors(UP_AXIS, dir);

  rig.group.position.set(originX, originY, originZ);
  rig.shaft.quaternion.copy(quat);
  rig.shaft.scale.set(1, shaftLen, 1);

  rig.head.quaternion.copy(quat);
  rig.head.position.set(sign * shaftLen, 0, 0);

  rig.badge.sprite.position.set(sign * (len * 0.58), badgeYOffset, 0);
  updateBadgeRig(rig.badge, label, borderCss, textCss);
}

function createEnergyTower(
  xPos: number,
  colorHex: number,
  borderCss: string,
  labelText: string,
): EnergyTowerRig {
  const group = new THREE.Group();
  group.position.set(xPos, 0, -2.05);

  // Pedestal base
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.1, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x0f2520, roughness: 0.55, metalness: 0.35 }),
  );
  base.position.set(0, 0.05, 0);
  group.add(base);

  // Backlit housing guide frame (max height = 2.4m)
  const guide = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 2.4, 0.28),
    new THREE.MeshStandardMaterial({
      color: 0x081a16,
      transparent: true,
      opacity: 0.34,
      roughness: 0.35,
      depthWrite: false,
    }),
  );
  guide.position.set(0, 1.3, 0);
  group.add(guide);

  // Dynamic fill column (pivot at bottom)
  const fillGeo = new THREE.BoxGeometry(0.42, 1, 0.22);
  fillGeo.translate(0, 0.5, 0);
  const fillMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.36,
    roughness: 0.24,
    metalness: 0.25,
  });
  const fillMesh = new THREE.Mesh(fillGeo, fillMat);
  fillMesh.position.set(0, 0.1, 0);
  group.add(fillMesh);

  // Glowing top cap
  const capMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.045, 0.26),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: colorHex,
      emissiveIntensity: 0.75,
      roughness: 0.2,
    }),
  );
  capMesh.position.set(0, 0.12, 0);
  group.add(capMesh);

  const topBadge = createBadgeRig(`${labelText}: 0.0 J`, borderCss, '#ffffff', 1.46, 0.27, 360);
  topBadge.sprite.position.set(0, 2.74, 0.18);
  group.add(topBadge.sprite);

  return { group, fillMesh, capMesh, topBadge };
}

export const Collisions44Viewport: React.FC<Collisions44ViewportProps> = ({
  params,
  evaluation,
  viewMode,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const latestPropsRef = useRef({ params, evaluation, viewMode });
  const requestRenderRef = useRef<() => void>(() => {});
  const syncCameraRef = useRef<(isBallistic: boolean, vm: '3d' | '2d') => void>(() => {});
  const lastCamSigRef = useRef<string>('');

  useEffect(() => {
    latestPropsRef.current = { params, evaluation, viewMode };
    const sig = `${evaluation.isBallisticActive ? 'bp' : 'track'}:${viewMode}`;
    if (lastCamSigRef.current !== sig) {
      lastCamSigRef.current = sig;
      syncCameraRef.current(evaluation.isBallisticActive, viewMode);
    }
    requestRenderRef.current();
  }, [params, evaluation, viewMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040c0a');
    scene.fog = new THREE.FogExp2('#040c0a', 0.015);

    const perspCamera = new THREE.PerspectiveCamera(38, width / height, 0.1, 140);
    perspCamera.position.set(0.3, 3.05, 10.6);

    const frustumH = 6.2;
    const aspect = width / height;
    const orthoCamera = new THREE.OrthographicCamera(
      (-frustumH * aspect) / 2,
      (frustumH * aspect) / 2,
      frustumH / 2,
      -frustumH / 2,
      0.1,
      100,
    );
    orthoCamera.position.set(0, 1.35, 14);
    orthoCamera.lookAt(0, 1.35, 0);

    let activeCamera: THREE.Camera =
      latestPropsRef.current.viewMode === '2d' ? orthoCamera : perspCamera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Studio PBR environment reflections (kept on both GPU and software WebGL)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    // Warm/Cool Lighting Contrast
    const hemiLight = new THREE.HemisphereLight(0xd1fae5, 0x061411, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.55);
    keyLight.position.set(5.5, 9.5, 6.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -8;
      keyLight.shadow.camera.right = 8;
      keyLight.shadow.camera.top = 6;
      keyLight.shadow.camera.bottom = -6;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    // Controls
    const controls = new OrbitControls(perspCamera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.5;
    controls.maxDistance = 20;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 1.1, -0.3);
    controls.update();

    // Lab Bench Floor & Subtle Grid
    const labFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 26),
      new THREE.MeshStandardMaterial({
        color: 0x05120f,
        roughness: 0.86,
        metalness: 0.12,
      }),
    );
    labFloor.rotation.x = -Math.PI / 2;
    labFloor.position.y = -0.34;
    labFloor.receiveShadow = true;
    scene.add(labFloor);

    const grid = new THREE.GridHelper(32, 32, 0x10b981, 0x0a251e);
    grid.position.y = -0.32;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.35;
    scene.add(grid);

    // =========================================================================
    // GROUP A: PRECISION AIR-TRACK & COLLISION CARTS
    // =========================================================================
    const trackGroup = new THREE.Group();
    scene.add(trackGroup);

    const rulerTex = createTrackRulerTexture();
    const benchBody = new THREE.Mesh(
      new THREE.BoxGeometry(12.8, 0.32, 1.48),
      new THREE.MeshStandardMaterial({
        color: 0x0c1e1a,
        roughness: 0.55,
        metalness: 0.35,
      }),
    );
    benchBody.position.set(0, -0.16, 0);
    benchBody.receiveShadow = true;
    trackGroup.add(benchBody);

    const rulerStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(12.2, 0.88),
      new THREE.MeshStandardMaterial({
        map: rulerTex,
        color: 0xffffff,
        roughness: 0.5,
        metalness: 0.2,
      }),
    );
    rulerStrip.rotation.x = -Math.PI / 2;
    rulerStrip.position.set(0, 0.008, 0);
    trackGroup.add(rulerStrip);

    // Dual precision rails
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.25,
      metalness: 0.78,
    });
    for (const rz of [-0.36, 0.36]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.04, 0.055), railMat);
      rail.position.set(0, 0.02, rz);
      trackGroup.add(rail);
    }

    // End bumpers
    const endStopMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.65,
      metalness: 0.35,
    });
    for (const ex of [-6.35, 6.35]) {
      const stop = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 1.46), endStopMat);
      stop.position.set(ex, 0.08, 0);
      trackGroup.add(stop);
    }

    const cart1 = createCompositeCart(
      0x10b981,
      '#34d399',
      '#d1fae5',
      1,
      'm₁ · v₁=6.0 · K₁=36J',
    );
    const cart2 = createCompositeCart(
      0xf59e0b,
      '#fbbf24',
      '#fef3c7',
      -1,
      'm₂ · v₂=0.0 · K₂=0J',
    );
    trackGroup.add(cart1.group, cart2.group);

    // Impact thermal / energy-dissipation shockwave ring
    const impactRingMat = new THREE.MeshBasicMaterial({
      color: 0xfb7185,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const impactRing = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.34, 32),
      impactRingMat,
    );
    impactRing.rotation.y = Math.PI / 2;
    impactRing.position.set(0, 0.32, 0);
    trackGroup.add(impactRing);

    // Thermal heat plume particles (8 spheres rising subtly on inelastic loss)
    const heatParticles: THREE.Mesh[] = [];
    const heatParticleMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const heatSphereGeo = new THREE.SphereGeometry(0.055, 10, 10);
    for (let i = 0; i < 8; i++) {
      const pMesh = new THREE.Mesh(heatSphereGeo, heatParticleMat);
      trackGroup.add(pMesh);
      heatParticles.push(pMesh);
    }

    // Velocity vector arrows
    const arrowV1 = createArrowRig(0x34d399, '#34d399', '#d1fae5', 'v₁');
    const arrowV2 = createArrowRig(0xfbbf24, '#fbbf24', '#fef3c7', 'v₂');
    trackGroup.add(arrowV1.group, arrowV2.group);

    // =========================================================================
    // GROUP B: BALLISTIC PENDULUM RIG (Mode 3 Sub-Mode)
    // =========================================================================
    const ballisticGroup = new THREE.Group();
    ballisticGroup.visible = false;
    scene.add(ballisticGroup);

    const gantryMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.42,
      metalness: 0.65,
    });
    // Base deck
    const bpBase = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 0.22, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x0c1e1a, roughness: 0.6, metalness: 0.3 }),
    );
    bpBase.position.set(-0.2, -0.22, 0);
    ballisticGroup.add(bpBase);

    // A-frame twin towers supporting pivot at (0, 2.65, 0)
    const pivotY = 2.65;
    for (const gz of [-0.72, 0.72]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.0, 0.14), gantryMat);
      col.position.set(0, 1.32, gz);
      ballisticGroup.add(col);
    }
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 1.66), gantryMat);
    topBeam.position.set(0, pivotY + 0.12, 0);
    ballisticGroup.add(topBeam);

    const pivotBearing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 1.56, 18),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.8 }),
    );
    pivotBearing.rotation.x = Math.PI / 2;
    pivotBearing.position.set(0, pivotY, 0);
    ballisticGroup.add(pivotBearing);

    // Launcher barrel on the left
    const launcherMount = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.46), gantryMat);
    launcherMount.position.set(-4.05, 0.58, 0);
    ballisticGroup.add(launcherMount);
    const launcherBarrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.11, 1.15, 18),
      new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.3, metalness: 0.6 }),
    );
    launcherBarrel.rotation.z = Math.PI / 2;
    launcherBarrel.position.set(-3.7, 0.85, 0);
    ballisticGroup.add(launcherBarrel);

    // Pendulum swing pivot group
    const pendulumPivot = new THREE.Group();
    pendulumPivot.position.set(0, pivotY, 0);
    ballisticGroup.add(pendulumPivot);

    const rodMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.25,
      metalness: 0.78,
    });
    const rodLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 12), rodMat);
    const rodRight = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 12), rodMat);
    pendulumPivot.add(rodLeft, rodRight);

    // Catcher block assembly
    const catcherBlock = new THREE.Group();
    const blockBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.56, 0.64),
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        roughness: 0.68,
        metalness: 0.14,
      }),
    );
    const blockCavity = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.12, 16),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 }),
    );
    blockCavity.rotation.z = Math.PI / 2;
    blockCavity.position.set(-0.46, 0, 0);
    const embeddedDart = new THREE.Mesh(
      new THREE.ConeGeometry(0.09, 0.28, 16),
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.72,
      }),
    );
    embeddedDart.rotation.z = -Math.PI / 2;
    embeddedDart.position.set(-0.46, 0, 0);
    catcherBlock.add(blockBody, blockCavity, embeddedDart);
    pendulumPivot.add(catcherBlock);

    // Free-flying projectile before capture
    const flyingProjectile = new THREE.Mesh(
      new THREE.ConeGeometry(0.09, 0.34, 16),
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 0.45,
        roughness: 0.22,
        metalness: 0.7,
      }),
    );
    flyingProjectile.rotation.z = -Math.PI / 2;
    ballisticGroup.add(flyingProjectile);

    // Peak height h_max laser marker & vertical gauge post
    const hMaxMarker = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.028, 0.04),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 }),
    );
    ballisticGroup.add(hMaxMarker);

    const hMaxBadge = createBadgeRig('h_max = 0.13 m', '#38bdf8', '#e0f2fe', 1.75, 0.32, 420);
    ballisticGroup.add(hMaxBadge.sprite);

    const bpStatusBadge = createBadgeRig(
      'CAPTURE: v_f = 1.60 m/s',
      '#fbbf24',
      '#fef3c7',
      2.1,
      0.34,
      500,
    );
    ballisticGroup.add(bpStatusBadge.sprite);

    // =========================================================================
    // GROUP C: ELEVATED 3D ENERGY PARTITION TOWERS (K₁, K₂, K_sys, E_nc)
    // =========================================================================
    const towersGroup = new THREE.Group();
    scene.add(towersGroup);

    const towerK1 = createEnergyTower(-2.25, 0x34d399, '#34d399', 'K₁');
    const towerK2 = createEnergyTower(-0.75, 0xfbbf24, '#fbbf24', 'K₂');
    const towerKsys = createEnergyTower(0.75, 0x38bdf8, '#38bdf8', 'K_sys');
    const towerEnc = createEnergyTower(2.25, 0xfb7185, '#fb7185', 'E_nc');
    towersGroup.add(towerK1.group, towerK2.group, towerKsys.group, towerEnc.group);

    // Horizontal K_sys,i reference ceiling line across all 4 towers
    const refLinePts = [new THREE.Vector3(-2.75, 2.5, -1.9), new THREE.Vector3(2.75, 2.5, -1.9)];
    const refLineGeo = new THREE.BufferGeometry().setFromPoints(refLinePts);
    const refLine = new THREE.Line(
      refLineGeo,
      new THREE.LineDashedMaterial({
        color: 0x38bdf8,
        dashSize: 0.16,
        gapSize: 0.1,
        transparent: true,
        opacity: 0.85,
      }),
    );
    refLine.computeLineDistances();
    towersGroup.add(refLine);

    const refCapBadge = createBadgeRig('Initial K_sys,i = 36.0 J', '#38bdf8', '#bae6fd', 2.05, 0.27, 460);
    refCapBadge.sprite.position.set(0, 3.12, -1.9);
    towersGroup.add(refCapBadge.sprite);

    // Camera switcher for 3D / 2D & Track / Ballistic rigs
    const syncCamera = (isBallistic: boolean, vm: '3d' | '2d') => {
      if (vm === '2d') {
        activeCamera = orthoCamera;
        const w = Math.max(container.clientWidth, 320);
        const h = Math.max(container.clientHeight, 320);
        const asp = w / h;
        const fh = isBallistic ? 7.2 : 7.4;
        orthoCamera.left = (-fh * asp) / 2;
        orthoCamera.right = (fh * asp) / 2;
        orthoCamera.top = fh / 2;
        orthoCamera.bottom = -fh / 2;
        orthoCamera.position.set(0, isBallistic ? 1.45 : 1.35, 14);
        orthoCamera.lookAt(0, isBallistic ? 1.45 : 1.35, 0);
        orthoCamera.updateProjectionMatrix();
        controls.enabled = false;
      } else {
        activeCamera = perspCamera;
        controls.enabled = true;
        if (isBallistic) {
          perspCamera.position.set(0.2, 2.4, 9.6);
          controls.target.set(-0.2, 1.35, -0.3);
        } else {
          perspCamera.position.set(0.25, 3.0, 10.4);
          controls.target.set(0, 1.15, -0.35);
        }
        controls.update();
      }
    };
    syncCameraRef.current = syncCamera;
    syncCamera(
      latestPropsRef.current.evaluation.isBallisticActive,
      latestPropsRef.current.viewMode,
    );

    // Scene state updater (zero allocations)
    const updateSceneFromState = () => {
      const { params: p, evaluation: ev } = latestPropsRef.current;
      const isBP = ev.isBallisticActive;

      trackGroup.visible = !isBP;
      ballisticGroup.visible = isBP;
      towersGroup.visible = p.showEnergyTowers;

      if (!isBP) {
        const tr = ev.track;
        const effM1 = p.mode === 'collision_classifier' ? ev.activeMystery.m1Kg : p.m1Kg;
        const effM2 = p.mode === 'collision_classifier' ? ev.activeMystery.m2Kg : p.m2Kg;

        cart1.group.position.set(tr.x1M, 0.02, 0);
        cart2.group.position.set(tr.x2M, 0.02, 0);

        // Wheel roll rotation proportional to track displacement
        for (const w of cart1.wheels) w.rotation.z = -tr.x1M / 0.11;
        for (const w of cart2.wheels) w.rotation.z = -tr.x2M / 0.11;

        // Calibrated mass plate stacks (1 to 5 plates visible)
        const plates1 = clamp44(Math.round(effM1 / 1.8), 1, 5);
        const plates2 = clamp44(Math.round(effM2 / 1.8), 1, 5);
        cart1.massPlates.forEach((m, idx) => {
          m.visible = idx < plates1;
        });
        cart2.massPlates.forEach((m, idx) => {
          m.visible = idx < plates2;
        });

        // Morph bumper assembly by collision regime
        const isElastic = tr.classification === 'elastic' || tr.classification === 'super_elastic';
        const isSticky = tr.classification === 'perfectly_inelastic';
        const isPartial = tr.classification === 'partially_inelastic';

        cart1.springBumper.visible = isElastic;
        cart2.springBumper.visible = isElastic;
        cart1.damperBumper.visible = isPartial;
        cart2.damperBumper.visible = isPartial;
        cart1.velcroBumper.visible = isSticky;
        cart2.velcroBumper.visible = isSticky;

        // Compress springs/dampers cleanly during contact window
        const compScale = 1 - 0.55 * tr.compression01;
        cart1.springBumper.scale.set(compScale, 1, 1);
        cart2.springBumper.scale.set(compScale, 1, 1);
        cart1.damperBumper.scale.set(compScale, 1, 1);
        cart2.damperBumper.scale.set(compScale, 1, 1);

        // Thermal glow strip on carts proportional to nonconservative loss after impact
        const lossRatio =
          tr.kSysI > 0.1 ? clamp44(tr.eNcNow / tr.kSysI, 0, 1) : 0;
        const glowIntensity = p.showThermalGlow ? lossRatio * 1.45 : 0;
        cart1.thermalStripMat.emissiveIntensity = glowIntensity;
        cart2.thermalStripMat.emissiveIntensity = glowIntensity;

        // Impact shockwave ring & rising thermal heat plume
        const contactX = (tr.x1M + tr.x2M) * 0.5;
        impactRing.position.set(contactX, 0.34, 0);
        if (p.showThermalGlow && tr.compression01 > 0.02) {
          const ringScale = 0.7 + tr.compression01 * 1.7;
          impactRing.scale.set(ringScale, ringScale, 1);
          impactRingMat.color.setHex(isElastic ? 0x34d399 : 0xfb7185);
          impactRingMat.opacity = tr.compression01 * 0.8;
        } else {
          impactRingMat.opacity = 0;
        }

        // Rising thermal heat dots for inelastic dissipation
        const heatActive = p.showThermalGlow && tr.eNcNow > 0.3;
        heatParticleMat.opacity = heatActive ? clamp44(lossRatio * 0.9, 0.18, 0.78) : 0;
        for (let i = 0; i < heatParticles.length; i++) {
          const hp = heatParticles[i];
          hp.visible = heatActive;
          if (heatActive) {
            const age = (p.simTimeS - tr.tImpactS + i * 0.18) % 1.1;
            const norm = clamp44(age / 1.1, 0, 1);
            const spread = ((i % 4) - 1.5) * 0.24;
            hp.position.set(
              contactX + spread + Math.sin(norm * 6 + i) * 0.08,
              0.45 + norm * 1.15,
              ((i % 2) - 0.5) * 0.22,
            );
            const s = (1 - norm * 0.65) * (0.7 + lossRatio * 0.7);
            hp.scale.setScalar(s);
          }
        }

        // Non-overlapping Cart 1 & Cart 2 badges (elevated cleanly above velocity arrows)
        const sep = tr.x2M - tr.x1M;
        const badgeSpread = sep < 2.3 ? (2.3 - sep) * 0.62 : 0;
        cart1.badge.sprite.position.set(-badgeSpread, 1.54, 0);
        cart2.badge.sprite.position.set(badgeSpread, 1.54, 0);
        updateBadgeRig(
          cart1.badge,
          `m₁ ${tr.v1Now >= 0 ? '+' : ''}${tr.v1Now.toFixed(1)}m/s · K₁=${tr.k1Now.toFixed(1)}J`,
          '#34d399',
          '#d1fae5',
        );
        updateBadgeRig(
          cart2.badge,
          `m₂ ${tr.v2Now >= 0 ? '+' : ''}${tr.v2Now.toFixed(1)}m/s · K₂=${tr.k2Now.toFixed(1)}J`,
          '#fbbf24',
          '#fef3c7',
        );

        // Velocity arrows positioned cleanly below cart badges
        updateHorizontalArrow(
          arrowV1,
          tr.x1M,
          0.74,
          0.42,
          tr.v1Now,
          p.showVectors,
          `v₁ ${tr.v1Now >= 0 ? '+' : ''}${tr.v1Now.toFixed(1)}`,
          '#34d399',
          '#d1fae5',
          0.24,
        );
        updateHorizontalArrow(
          arrowV2,
          tr.x2M,
          0.74,
          -0.42,
          tr.v2Now,
          p.showVectors,
          `v₂ ${tr.v2Now >= 0 ? '+' : ''}${tr.v2Now.toFixed(1)}`,
          '#fbbf24',
          '#fef3c7',
          0.24,
        );

        // Update 3D Energy Partition Towers
        const maxE = Math.max(10, tr.kSysI, tr.kSysF, tr.kSysI + Math.max(0, -tr.deltaEncFinal));
        const maxH = 2.32;
        const setTower = (
          rig: EnergyTowerRig,
          valJ: number,
          labelTitle: string,
          borderCss: string,
        ) => {
          const frac = clamp44(valJ / maxE, 0.015, 1.0);
          const h = frac * maxH;
          rig.fillMesh.scale.set(1, h, 1);
          rig.capMesh.position.y = 0.1 + h;
          updateBadgeRig(rig.topBadge, `${labelTitle}: ${valJ.toFixed(1)} J`, borderCss, '#ffffff');
        };
        setTower(towerK1, tr.k1Now, 'K₁', '#34d399');
        setTower(towerK2, tr.k2Now, 'K₂', '#fbbf24');
        setTower(towerKsys, tr.kSysNow, 'K_sys', '#38bdf8');
        const fourthVal = tr.phase === 'contact' && tr.uSpringNow > tr.eNcNow ? tr.uSpringNow : tr.eNcNow;
        const fourthLbl = tr.phase === 'contact' && tr.uSpringNow > tr.eNcNow ? 'U_spr' : 'E_nc';
        setTower(towerEnc, fourthVal, fourthLbl, '#fb7185');

        const refY = 0.1 + clamp44(tr.kSysI / maxE, 0.05, 1.0) * maxH;
        const refPos = refLine.geometry.getAttribute('position') as THREE.BufferAttribute;
        refPos.setXYZ(0, -2.75, refY, -1.9);
        refPos.setXYZ(1, 2.75, refY, -1.9);
        refPos.needsUpdate = true;
        refLine.computeLineDistances();
        refCapBadge.sprite.position.set(0, 3.12, -1.9);
        updateBadgeRig(refCapBadge, `Initial K_sys,i = ${tr.kSysI.toFixed(1)} J`, '#38bdf8', '#bae6fd');
      } else {
        // Ballistic Pendulum Rig Update
        const bp = ev.ballistic;
        const visualL = clamp44(bp.pendulumLengthM, 1.2, 2.25);
        rodLeft.scale.set(1, visualL, 1);
        rodRight.scale.set(1, visualL, 1);
        rodLeft.position.set(0, -visualL / 2, -0.34);
        rodRight.position.set(0, -visualL / 2, 0.34);
        catcherBlock.position.set(0, -visualL, 0);

        pendulumPivot.rotation.z = bp.thetaNowRad;
        embeddedDart.visible = bp.isEmbedded;
        flyingProjectile.visible = !bp.isEmbedded;
        const restBlockY = pivotY - visualL;
        flyingProjectile.position.set(bp.bulletX, restBlockY, 0);
        launcherBarrel.position.y = restBlockY;
        launcherMount.position.y = restBlockY - 0.27;

        const peakY = restBlockY + Math.min(visualL * 1.4, bp.hMaxM * (visualL / bp.pendulumLengthM));
        hMaxMarker.position.set(0.9, peakY, 0);
        hMaxBadge.sprite.position.set(1.25, peakY + 0.24, 0.25);
        updateBadgeRig(
          hMaxBadge,
          `h_max = ${bp.hMaxM.toFixed(2)} m (${bp.thetaMaxDeg.toFixed(0)}°)`,
          '#38bdf8',
          '#e0f2fe',
        );

        const blockWorldX = visualL * Math.sin(bp.thetaNowRad);
        const blockWorldY = pivotY - visualL * Math.cos(bp.thetaNowRad);
        bpStatusBadge.sprite.position.set(blockWorldX, blockWorldY - 0.62, 0.3);
        updateBadgeRig(
          bpStatusBadge,
          bp.isEmbedded
            ? `STUCK v_f=${bp.vAfterCaptureMs.toFixed(2)}m/s · h=${bp.hNowM.toFixed(2)}m`
            : `INCOMING v₁i=${bp.bulletSpeedMs.toFixed(1)}m/s · K_i=${bp.kBeforeJ.toFixed(1)}J`,
          bp.isEmbedded ? '#fbbf24' : '#34d399',
          '#ffffff',
        );

        // Energy towers for Ballistic Pendulum: K(t), U_g(t), E_mech, E_nc
        const maxE = Math.max(10, bp.kBeforeJ);
        const maxH = 2.32;
        const setTowerBP = (
          rig: EnergyTowerRig,
          valJ: number,
          labelTitle: string,
          borderCss: string,
        ) => {
          const frac = clamp44(valJ / maxE, 0.015, 1.0);
          const h = frac * maxH;
          rig.fillMesh.scale.set(1, h, 1);
          rig.capMesh.position.y = 0.1 + h;
          updateBadgeRig(rig.topBadge, `${labelTitle}: ${valJ.toFixed(1)} J`, borderCss, '#ffffff');
        };
        setTowerBP(towerK1, bp.kNowJ, 'K(t)', '#34d399');
        setTowerBP(towerK2, bp.uGravNowJ, 'U_g', '#fbbf24');
        setTowerBP(towerKsys, bp.kNowJ + bp.uGravNowJ, 'E_mech', '#38bdf8');
        setTowerBP(towerEnc, bp.eNcNowJ, 'E_nc', '#fb7185');

        const refY = 0.1 + maxH;
        const refPos = refLine.geometry.getAttribute('position') as THREE.BufferAttribute;
        refPos.setXYZ(0, -2.75, refY, -1.9);
        refPos.setXYZ(1, 2.75, refY, -1.9);
        refPos.needsUpdate = true;
        refLine.computeLineDistances();
        refCapBadge.sprite.position.set(0, 3.12, -1.9);
        updateBadgeRig(refCapBadge, `Initial K_i = ${bp.kBeforeJ.toFixed(1)} J`, '#38bdf8', '#bae6fd');
      }
    };

    // Paced rendering (prevents software WebGL queue stall while guaranteeing every update redraws)
    let pendingTimer: number | null = null;
    let pendingRaf = 0;
    let scheduled = false;
    let dirty = false;
    let disposed = false;

    const afterDraw = (fn: () => void) => {
      if (isSoftwareGl) {
        const gl = renderer.getContext();
        gl.finish();
        pendingTimer = window.setTimeout(fn, 18);
      } else {
        pendingRaf = requestAnimationFrame(fn);
      }
    };

    const drawOnce = () => {
      scheduled = false;
      if (disposed) return;
      dirty = false;
      updateSceneFromState();
      if (controls.enabled) controls.update();
      renderer.render(scene, activeCamera);
      if (dirty && !scheduled) {
        scheduled = true;
        afterDraw(drawOnce);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      dirty = true;
      if (scheduled) return;
      scheduled = true;
      afterDraw(drawOnce);
    };
    requestRenderRef.current = requestRender;

    controls.addEventListener('change', requestRender);

    const onResize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      perspCamera.aspect = w / h;
      perspCamera.updateProjectionMatrix();
      const asp = w / h;
      const fh = latestPropsRef.current.evaluation.isBallisticActive ? 7.2 : 7.4;
      orthoCamera.left = (-fh * asp) / 2;
      orthoCamera.right = (fh * asp) / 2;
      orthoCamera.top = fh / 2;
      orthoCamera.bottom = -fh / 2;
      orthoCamera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    // Initial synchronous draw so frame 0 is immediately populated
    updateSceneFromState();
    renderer.render(scene, activeCamera);

    return () => {
      disposed = true;
      if (pendingRaf) cancelAnimationFrame(pendingRaf);
      if (pendingTimer !== null) clearTimeout(pendingTimer);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('change', requestRender);
      unregisterSceneCamera();
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      rulerTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="collisions44-viewport"
      className="w-full h-full cursor-grab active:cursor-grabbing"
    />
  );
};
