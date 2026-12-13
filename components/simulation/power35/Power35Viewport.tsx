'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Power35Evaluation,
  Power35Mode,
  Power35Params,
  clamp35,
} from '@/lib/physics/power-3-5';

interface Power35ViewportProps {
  params: Power35Params;
  evaluation: Power35Evaluation;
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
const _diff = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();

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
  bgColor = 'rgba(4, 16, 13, 0.95)',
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
  drawBadgeCanvas(ctx, canvas, initialText, borderColor, textColor, 'rgba(4, 16, 13, 0.95)', baseFontPx);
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
  drawBadgeCanvas(rig.ctx, rig.canvas, text, borderColor, textColor, 'rgba(4, 16, 13, 0.95)', baseFontPx);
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
    metalness: 0.28,
    roughness: 0.3,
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
  const badge = createBadgeRig(initialLabel, borderCss, textCss, 1.24, 0.26, 380, 82, 28);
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
  badgeOffset = new THREE.Vector3(0, 0.26, 0),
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
  rig.badge.sprite.position.copy(origin).addScaledVector(_dir, len * 0.62).add(badgeOffset);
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
    metalness: 0.25,
    roughness: 0.32,
    transparent: true,
    opacity: 0.92,
  });
  const column = new THREE.Mesh(new THREE.BoxGeometry(0.23, 1, 0.23), mat);
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: colorHex,
    emissiveIntensity: 0.5,
    roughness: 0.2,
  });
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.04, 0.27), capMat);
  group.add(column, cap);
  const badge = createBadgeRig(initialLabel, borderCss, textCss, 0.78, 0.22, 340, 84, 30);
  group.add(badge.sprite);
  return { group, column, cap, mat, capMat, badge };
}

function updatePillarRig(
  rig: PillarRig,
  x: number,
  baseY: number,
  z: number,
  height: number,
  label: string,
  borderCss: string,
  textCss: string,
  colorHex: number,
  dimmed = false,
) {
  const h = clamp35(height, 0.04, 2.72);
  rig.group.visible = true;
  rig.mat.color.setHex(colorHex);
  rig.mat.emissive.setHex(colorHex);
  rig.capMat.emissive.setHex(colorHex);
  rig.mat.opacity = dimmed ? 0.24 : 0.92;
  rig.mat.emissiveIntensity = dimmed ? 0.06 : 0.3;
  rig.column.scale.set(1, h, 1);
  rig.column.position.set(x, baseY + h * 0.5, z);
  rig.cap.position.set(x, baseY + h + 0.02, z);
  updateBadgeRig(rig.badge, label, dimmed ? '#475569' : borderCss, dimmed ? '#94a3b8' : textCss, 30);
  rig.badge.sprite.position.set(x, baseY + h + 0.2, z);
}

function resolvePillarBadgeOverlaps(pillars: PillarRig[]) {
  const minVertGap = 0.30;
  const minHorizGap = 0.84;
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < pillars.length; i++) {
      for (let j = i + 1; j < pillars.length; j++) {
        const a = pillars[i].badge.sprite.position;
        const b = pillars[j].badge.sprite.position;
        if (Math.abs(a.x - b.x) < minHorizGap && Math.abs(a.y - b.y) < minVertGap) {
          if (b.y >= a.y) {
            b.y = a.y + minVertGap;
          } else {
            a.y = b.y + minVertGap;
          }
        }
      }
    }
  }
}

function createFloorGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#061310';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(16, 185, 129, 0.09)';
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
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.22)';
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

export const Power35Viewport: React.FC<Power35ViewportProps> = ({
  params,
  evaluation,
  viewMode,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const latestParamsRef = useRef<Power35Params>(params);
  const latestEvalRef = useRef<Power35Evaluation>(evaluation);
  const latestViewRef = useRef<'3d' | '2d'>(viewMode);
  const updateSceneRef = useRef<(() => void) | null>(null);
  const prevModeRef = useRef<Power35Mode>(params.mode);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040c0a');
    scene.fog = new THREE.FogExp2('#040c0a', 0.015);

    const perspCam = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
    perspCam.position.set(0.05, 2.75, 11.4);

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
    orthoCam.position.set(-0.05, 1.55, 16);
    orthoCam.lookAt(-0.05, 1.55, 0);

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

    // Studio RoomEnvironment PBR reflections on hardware GPUs; fast 3-point lighting on software GL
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

    // Warm key + cool sky/ground HemisphereLight + emerald rim
    const hemi = new THREE.HemisphereLight(0x9ff6e6, 0x0c241d, isSoftwareGl ? 1.38 : 0.88);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff5e4, isSoftwareGl ? 2.1 : 1.75);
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
    const rimLight = new THREE.DirectionalLight(0x34d399, isSoftwareGl ? 0.96 : 0.72);
    rimLight.position.set(-6, 4.5, -5);
    scene.add(rimLight);

    // Floor grid plane
    const floorTex = createFloorGridTexture(renderer.capabilities.getMaxAnisotropy());
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 42),
      new THREE.MeshStandardMaterial({
        map: floorTex,
        color: 0xffffff,
        roughness: 0.78,
        metalness: 0.14,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);

    // Shared right-side Power Instrument Plinth (x in [1.20, 2.86], pillars at 1.44..2.61)
    const plinthGroup = new THREE.Group();
    const plinthBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.66, 0.14, 0.74),
      new THREE.MeshStandardMaterial({ color: 0x0c211c, metalness: 0.55, roughness: 0.35 }),
    );
    plinthBase.position.set(2.03, 0.07, 0);
    const plinthTrim = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.02, 0.78),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 0.38,
      }),
    );
    plinthTrim.position.set(2.03, 0.14, 0);
    plinthGroup.add(plinthBase, plinthTrim);

    const pillar1 = createPillarRig(0x10b981, '#10b981', '#a7f3d0', 'W_A');
    const pillar2 = createPillarRig(0x38bdf8, '#38bdf8', '#bae6fd', 'W_B');
    const pillar3 = createPillarRig(0xfbbf24, '#fbbf24', '#fef3c7', 'P_A');
    const pillar4 = createPillarRig(0xf97316, '#fb923c', '#fed7aa', 'P_B');
    plinthGroup.add(pillar1.group, pillar2.group, pillar3.group, pillar4.group);
    scene.add(plinthGroup);

    // =====================================================================
    // MODE 1: DUAL WINCH HOIST RACE (x in [-2.85, +0.78])
    // =====================================================================
    const winchGroup = new THREE.Group();
    scene.add(winchGroup);

    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x1d3b34,
      metalness: 0.75,
      roughness: 0.28,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xdce7e4,
      metalness: 0.88,
      roughness: 0.18,
    });

    // Twin overhead gantry frame spanning Motor A (x = -1.90) & Motor B (x = -0.25)
    const winchAX = -1.92;
    const winchBX = -0.26;
    const gantryTopY = 3.42;

    [-2.78, -1.09, 0.6].forEach(pxPos => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.072, gantryTopY, 14), steelMat);
      post.position.set(pxPos, gantryTopY * 0.5, -0.35);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.06, 16), chromeMat);
      foot.position.set(pxPos, 0.03, -0.35);
      winchGroup.add(post, foot);
    });
    const mainBeam = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.15, 0.24), steelMat);
    mainBeam.position.set(-1.09, gantryTopY, -0.18);
    winchGroup.add(mainBeam);

    // Build two motorized winch drums + composite crane payloads
    const buildWinchRig = (cx: number, accentHex: number, borderCss: string, textCss: string, tag: string) => {
      const motorHousing = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.3, 0.36),
        new THREE.MeshStandardMaterial({ color: 0x0f2520, metalness: 0.6, roughness: 0.35 }),
      );
      motorHousing.position.set(cx, gantryTopY + 0.18, -0.14);
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.36, 18),
        new THREE.MeshStandardMaterial({
          color: accentHex,
          emissive: accentHex,
          emissiveIntensity: 0.25,
          metalness: 0.72,
          roughness: 0.22,
        }),
      );
      drum.rotation.z = Math.PI / 2;
      drum.position.set(cx, gantryTopY - 0.12, 0);
      winchGroup.add(motorHousing, drum);

      const cable = new THREE.Mesh(
        new THREE.CylinderGeometry(0.017, 0.017, 1, 10),
        chromeMat,
      );
      winchGroup.add(cable);

      // Composite Payload Crate (5 parts: body, corner frame bands, lift shackle, glow trim)
      const crateGroup = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.44, 0.48),
        new THREE.MeshStandardMaterial({ color: accentHex, metalness: 0.32, roughness: 0.55 }),
      );
      body.position.y = 0.22;
      const trimTop = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.06, 0.52),
        new THREE.MeshStandardMaterial({ color: 0x0d211d, metalness: 0.75, roughness: 0.25 }),
      );
      trimTop.position.y = 0.42;
      const trimBot = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.06, 0.52),
        new THREE.MeshStandardMaterial({ color: 0x0d211d, metalness: 0.75, roughness: 0.25 }),
      );
      trimBot.position.y = 0.04;
      const hookRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.08, 0.022, 10, 18),
        chromeMat,
      );
      hookRing.position.y = 0.51;
      const contactDisc = new THREE.Mesh(
        new THREE.CircleGeometry(0.42, 24),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false }),
      );
      contactDisc.rotation.x = -Math.PI / 2;
      contactDisc.position.set(cx, 0.015, 0);
      winchGroup.add(contactDisc);

      crateGroup.add(body, trimTop, trimBot, hookRing);
      winchGroup.add(crateGroup);

      const motorBadge = createBadgeRig(tag, borderCss, textCss, 1.18, 0.24, 340, 80, 26);
      motorBadge.sprite.position.set(cx, gantryTopY + 0.52, 0);
      winchGroup.add(motorBadge.sprite);

      const velArrow = createArrowRig(accentHex, borderCss, textCss, 'v', 0.85);
      winchGroup.add(velArrow.group);

      return { drum, cable, crateGroup, motorBadge, velArrow };
    };

    const winchRigA = buildWinchRig(winchAX, 0x10b981, '#10b981', '#a7f3d0', 'Motor A');
    const winchRigB = buildWinchRig(winchBX, 0x38bdf8, '#38bdf8', '#bae6fd', 'Motor B');

    // Target lift height horizontal laser line
    const winchTargetLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-2.72, 2.5, 0),
        new THREE.Vector3(0.55, 2.5, 0),
      ]),
      new THREE.LineDashedMaterial({ color: 0xfbbf24, dashSize: 0.14, gapSize: 0.09 }),
    );
    winchTargetLine.computeLineDistances();
    const winchTargetBadge = createBadgeRig('Target h = 8.0 m', '#fbbf24', '#fef3c7', 1.38, 0.25, 380, 82, 26);
    winchGroup.add(winchTargetLine, winchTargetBadge.sprite);

    // =====================================================================
    // MODE 2: ANGLED TRACTOR PULL P_inst = F v cos(theta)
    // =====================================================================
    const tractorGroup = new THREE.Group();
    tractorGroup.position.x = -0.35;
    scene.add(tractorGroup);

    // Machined linear test track (x in [-2.65, +1.05])
    const trackDeck = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.12, 1.05),
      new THREE.MeshStandardMaterial({ color: 0x0d241e, metalness: 0.48, roughness: 0.55 }),
    );
    trackDeck.position.set(-0.8, 0.06, 0);
    const railFront = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.04, 0.06), chromeMat);
    railFront.position.set(-0.8, 0.14, 0.36);
    const railBack = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.04, 0.06), chromeMat);
    railBack.position.set(-0.8, 0.14, -0.36);
    tractorGroup.add(trackDeck, railFront, railBack);

    // Composite 8-part Tow Rover
    const roverGroup = new THREE.Group();
    const roverHull = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.28, 0.56),
      new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.42, roughness: 0.35 }),
    );
    roverHull.position.y = 0.24;
    const roverCabin = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.2, 0.46),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.28,
        metalness: 0.2,
        roughness: 0.14,
      }),
    );
    roverCabin.position.set(-0.1, 0.46, 0);
    const roverHitch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.16, 14),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.82, roughness: 0.2 }),
    );
    roverHitch.position.set(0.32, 0.44, 0);
    roverGroup.add(roverHull, roverCabin, roverHitch);

    const roverWheels: THREE.Mesh[] = [];
    const rWheelGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.08, 18);
    rWheelGeo.rotateX(Math.PI / 2);
    const rWheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.35, roughness: 0.72 });
    [
      [-0.3, 0.3],
      [0.3, 0.3],
      [-0.3, -0.3],
      [0.3, -0.3],
    ].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(rWheelGeo, rWheelMat);
      w.position.set(wx, 0.11, wz);
      roverGroup.add(w);
      roverWheels.push(w);
    });
    tractorGroup.add(roverGroup);

    // Dynamic angle sector mesh showing angle theta between F and v
    const sectorMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const angleSectorMesh = new THREE.Mesh(new THREE.CircleGeometry(0.65, 28, 0, Math.PI / 4), sectorMat);
    const angleBadge = createBadgeRig('θ = 35°', '#fbbf24', '#fef3c7', 0.96, 0.22, 320, 76, 26);
    tractorGroup.add(angleSectorMesh, angleBadge.sprite);

    const tractorForceArrow = createArrowRig(0xfbbf24, '#fbbf24', '#fef3c7', 'F', 1.0);
    const tractorFParArrow = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'F_∥', 0.82);
    const tractorFPerpArrow = createArrowRig(0x94a3b8, '#94a3b8', '#cbd5e1', 'F_⊥ (0W)', 0.68);
    const tractorVelArrow = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'v', 0.92);
    tractorGroup.add(
      tractorForceArrow.group,
      tractorFParArrow.group,
      tractorFPerpArrow.group,
      tractorVelArrow.group,
    );
    let lastTractorAngleKey = '';

    // =====================================================================
    // MODE 3: CALCULUS MAGLEV DRIVE (P_inst = dW/dt & W = integral P dt)
    // =====================================================================
    const driveGroup = new THREE.Group();
    driveGroup.position.x = -0.35;
    scene.add(driveGroup);

    const magTrack = new THREE.Mesh(
      new THREE.BoxGeometry(3.85, 0.14, 0.84),
      new THREE.MeshStandardMaterial({ color: 0x0b221e, metalness: 0.6, roughness: 0.35 }),
    );
    magTrack.position.set(-0.82, 0.07, 0);
    driveGroup.add(magTrack);

    // 10 glowing electromagnetic induction coils along guideway
    const coilGeo = new THREE.BoxGeometry(0.12, 0.04, 0.56);
    const coilMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      metalness: 0.4,
      roughness: 0.25,
    });
    for (let i = 0; i < 10; i++) {
      const c = new THREE.Mesh(coilGeo, coilMat);
      c.position.set(-2.48 + i * 0.37, 0.16, 0);
      driveGroup.add(c);
    }

    // Composite Maglev Thruster Sled (6 parts)
    const sledGroup = new THREE.Group();
    const sledBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.24, 0.48),
      new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.58, roughness: 0.24 }),
    );
    sledBody.position.y = 0.24;
    const sledNose = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.36, 4),
      new THREE.MeshStandardMaterial({ color: 0x34d399, metalness: 0.7, roughness: 0.2 }),
    );
    sledNose.rotation.z = -Math.PI / 2;
    sledNose.rotation.x = Math.PI / 4;
    sledNose.position.set(0.58, 0.24, 0);
    const sledCanopy = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.14, 0.34),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0369a1,
        emissiveIntensity: 0.35,
        roughness: 0.14,
      }),
    );
    sledCanopy.position.set(0.05, 0.41, 0);
    const sledNozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.12, 0.16, 14),
      steelMat,
    );
    sledNozzle.rotation.z = Math.PI / 2;
    sledNozzle.position.set(-0.48, 0.24, 0);
    const flameMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xf97316,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.85,
    });
    const sledFlame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 14), flameMat);
    sledFlame.rotation.z = Math.PI / 2;
    sledFlame.position.set(-0.82, 0.24, 0);
    sledGroup.add(sledBody, sledNose, sledCanopy, sledNozzle, sledFlame);
    driveGroup.add(sledGroup);

    // Floating 3D Power Profile Ribbon above the maglev track
    const ribbonLineMat = new THREE.LineBasicMaterial({ color: 0xfbbf24 });
    const ribbonLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-2.5, 1.5, -0.3),
        new THREE.Vector3(0.85, 2.3, -0.3),
      ]),
      ribbonLineMat,
    );
    const ribbonProbeDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.75,
      }),
    );
    const ribbonBadge = createBadgeRig('P_inst = dW/dt', '#fbbf24', '#fef3c7', 1.48, 0.26, 400, 82, 26);
    driveGroup.add(ribbonLine, ribbonProbeDot, ribbonBadge.sprite);

    const driveForceArrow = createArrowRig(0xf97316, '#fb923c', '#fed7aa', 'F(t)', 0.9);
    const driveVelArrow = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'v(t)', 0.9);
    driveGroup.add(driveForceArrow.group, driveVelArrow.group);
    let lastDriveCurveKey = '';

    // =====================================================================
    // MODE 4: HIGHWAY HILL CRUISE & DRAG POWER (P = F_drive * v)
    // =====================================================================
    const hillGroup = new THREE.Group();
    hillGroup.position.x = -0.38;
    scene.add(hillGroup);

    const hillPivot = new THREE.Group();
    hillPivot.position.set(-2.55, 0.18, 0);
    const roadSlab = new THREE.Mesh(
      new THREE.BoxGeometry(3.65, 0.16, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x112521, metalness: 0.25, roughness: 0.78 }),
    );
    roadSlab.position.set(1.825, -0.08, 0);
    const roadEdgeFront = new THREE.Mesh(
      new THREE.BoxGeometry(3.65, 0.04, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x059669, emissiveIntensity: 0.35 }),
    );
    roadEdgeFront.position.set(1.825, 0.01, 0.52);
    hillPivot.add(roadSlab, roadEdgeFront);

    // Dashed road lane markers
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    for (let i = 0; i < 6; i++) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.015, 0.06), dashMat);
      dash.position.set(0.35 + i * 0.58, 0.012, 0);
      hillPivot.add(dash);
    }

    // Composite 8-part Electric Highway Vehicle sitting inside hillPivot
    const evGroup = new THREE.Group();
    const evBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.24, 0.56),
      new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.55, roughness: 0.25 }),
    );
    evBody.position.y = 0.22;
    const evCabin = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.19, 0.48),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.3,
        metalness: 0.2,
        roughness: 0.12,
      }),
    );
    evCabin.position.set(-0.04, 0.42, 0);
    const evBatteryCore = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.07, 0.6),
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 0.65,
      }),
    );
    evBatteryCore.position.set(0, 0.12, 0);
    const evHeadlight = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.07, 0.46),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.9 }),
    );
    evHeadlight.position.set(0.49, 0.24, 0);
    evGroup.add(evBody, evCabin, evBatteryCore, evHeadlight);

    const evWheels: THREE.Mesh[] = [];
    [
      [-0.3, 0.28],
      [0.3, 0.28],
      [-0.3, -0.28],
      [0.3, -0.28],
    ].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(rWheelGeo, rWheelMat);
      w.position.set(wx, 0.11, wz);
      evGroup.add(w);
      evWheels.push(w);
    });
    hillPivot.add(evGroup);
    hillGroup.add(hillPivot);

    // Support strut under raised viaduct end
    const viaductPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1, 14), steelMat);
    const hillGradeBadge = createBadgeRig('Grade α = 8°', '#fbbf24', '#fef3c7', 1.24, 0.24, 340, 80, 26);
    hillGroup.add(viaductPillar, hillGradeBadge.sprite);

    const hillDriveArrow = createArrowRig(0x10b981, '#10b981', '#a7f3d0', 'F_drive', 0.92);
    const hillDragArrow = createArrowRig(0xf97316, '#fb923c', '#fed7aa', 'F_drag', 0.85);
    const hillVelArrow = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'v', 0.85);
    hillGroup.add(hillDriveArrow.group, hillDragArrow.group, hillVelArrow.group);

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
        perspCam.position.set(0.05, 2.75, 11.4);
        controls.target.set(-0.05, 1.45, 0);
        controls.update();
        suppressControlEvents = false;
      }

      winchGroup.visible = p.mode === 'winch_hoist';
      tractorGroup.visible = p.mode === 'angled_tractor';
      driveGroup.visible = p.mode === 'calculus_drive';
      hillGroup.visible = p.mode === 'hill_cruise';
      plinthGroup.visible = p.showPowerPillars;

      const pillarBaseY = 0.15;
      const px = [1.44, 1.83, 2.22, 2.61];

      // ─── MODE 1: DUAL WINCH HOIST RACE ────────────────────────────────
      if (p.mode === 'winch_hoist') {
        const W = ev.winch;
        const maxLiftWorld = 2.38;
        const liftScale = maxLiftWorld / Math.max(1, p.winchHeightM);

        const syncWinch = (
          rig: typeof winchRigA,
          cx: number,
          state: typeof W.motorA,
          borderCss: string,
          textCss: string,
        ) => {
          const yWorld = state.heightM * liftScale;
          rig.crateGroup.position.set(cx, yWorld, 0);
          rig.drum.rotation.x = state.heightM * 2.2;

          const topY = gantryTopY - 0.12;
          const hookY = yWorld + 0.51;
          const cableLen = Math.max(0.05, topY - hookY);
          rig.cable.scale.set(1, cableLen, 1);
          rig.cable.position.set(cx, hookY + cableLen * 0.5, 0);

          updateBadgeRig(
            rig.motorBadge,
            `${state.label} · ${state.pAvgW.toFixed(0)}W`,
            borderCss,
            textCss,
            26,
          );

          if (p.showVelocityVector && state.speedMs > 0.05) {
            const vLen = clamp35(state.speedMs * 0.28, 0.28, 0.95);
            setArrowVector(
              rig.velArrow,
              new THREE.Vector3(cx + 0.42, yWorld + 0.25, 0),
              new THREE.Vector3(0, vLen, 0),
              `v=${state.speedMs.toFixed(1)}m/s`,
              borderCss,
              textCss,
              new THREE.Vector3(0.46, 0.06, 0),
            );
          } else {
            rig.velArrow.group.visible = false;
          }
        };

        syncWinch(winchRigA, winchAX, W.motorA, '#10b981', '#a7f3d0');
        syncWinch(winchRigB, winchBX, W.motorB, '#38bdf8', '#bae6fd');

        const targetLineY = maxLiftWorld + 0.44;
        winchTargetLine.visible = p.showReferenceGuide;
        winchTargetBadge.sprite.visible = p.showReferenceGuide;
        const tPos = winchTargetLine.geometry.attributes.position as THREE.BufferAttribute;
        tPos.setXYZ(0, -2.72, targetLineY, 0);
        tPos.setXYZ(1, 0.55, targetLineY, 0);
        tPos.needsUpdate = true;
        winchTargetLine.computeLineDistances();
        updateBadgeRig(
          winchTargetBadge,
          `Target h = ${p.winchHeightM.toFixed(1)} m`,
          '#fbbf24',
          '#fef3c7',
          26,
        );
        winchTargetBadge.sprite.position.set(-1.09, targetLineY + 0.22, 0);

        const maxWork = Math.max(100, W.motorA.workTotalJ, W.motorB.workTotalJ);
        const maxPow = Math.max(50, W.motorA.pPeakW, W.motorB.pPeakW);
        const wScale = 2.35 / maxWork;
        const pScale = 2.35 / maxPow;

        updatePillarRig(
          pillar1,
          px[0],
          pillarBaseY,
          0,
          W.motorA.workCurrentJ * wScale,
          `W_A ${(W.motorA.workCurrentJ / 1000).toFixed(1)}kJ`,
          '#10b981',
          '#a7f3d0',
          0x10b981,
        );
        updatePillarRig(
          pillar2,
          px[1],
          pillarBaseY,
          0,
          W.motorB.workCurrentJ * wScale,
          `W_B ${(W.motorB.workCurrentJ / 1000).toFixed(1)}kJ`,
          '#38bdf8',
          '#bae6fd',
          0x38bdf8,
        );
        updatePillarRig(
          pillar3,
          px[2],
          pillarBaseY,
          0,
          W.motorA.pAvgW * pScale,
          `P_A ${W.motorA.pAvgW.toFixed(0)}W`,
          '#fbbf24',
          '#fef3c7',
          0xfbbf24,
        );
        updatePillarRig(
          pillar4,
          px[3],
          pillarBaseY,
          0,
          W.motorB.pAvgW * pScale,
          `P_B ${W.motorB.pAvgW.toFixed(0)}W`,
          '#fb923c',
          '#fed7aa',
          0xf97316,
        );
      }

      // ─── MODE 2: ANGLED TRACTOR PULL ──────────────────────────────────
      if (p.mode === 'angled_tractor') {
        const T = ev.tractor;
        const xFrac = ((p.tractorTimeS * p.tractorSpeedMs * 0.14) % 1 + 1) % 1;
        const rx = -2.0 + xFrac * 2.25;
        roverGroup.position.set(rx, 0.12, 0);
        roverWheels.forEach(w => {
          w.rotation.z = -xFrac * Math.PI * 6;
        });

        const hitchOrigin = new THREE.Vector3(rx + 0.32, 0.56, 0);
        const fScale = 1.55 / Math.max(80, T.forceN);
        const fLen = clamp35(T.forceN * fScale, 0.65, 1.65);
        const fx = Math.cos(T.angleRad) * fLen;
        const fy = Math.sin(T.angleRad) * fLen;

        if (p.showForceVectors) {
          const isObtuse = T.angleDeg > 90;
          setArrowVector(
            tractorForceArrow,
            hitchOrigin,
            new THREE.Vector3(fx, fy, 0),
            `F=${T.forceN.toFixed(0)}N`,
            '#fbbf24',
            '#fef3c7',
            new THREE.Vector3(isObtuse ? -0.25 : 0.1, 0.28, 0),
          );

          const parColorHex = T.regime === 'negative' ? 0xf43f5e : 0x10b981;
          const parBorder = T.regime === 'negative' ? '#f43f5e' : '#10b981';
          const parText = T.regime === 'negative' ? '#fecdd3' : '#a7f3d0';
          setArrowVector(
            tractorFParArrow,
            hitchOrigin,
            new THREE.Vector3(fx, 0, 0),
            `F_∥=${T.fParallelN.toFixed(0)}N`,
            parBorder,
            parText,
            new THREE.Vector3(isObtuse ? -0.15 : 0.15, isObtuse ? -0.26 : 0.22, 0),
            parColorHex,
          );

          setArrowVector(
            tractorFPerpArrow,
            hitchOrigin,
            new THREE.Vector3(0, fy, 0),
            `F_⊥=${T.fPerpN.toFixed(0)}N`,
            '#94a3b8',
            '#cbd5e1',
            new THREE.Vector3(isObtuse ? 0.62 : -0.62, 0.12, 0),
          );
        } else {
          tractorForceArrow.group.visible = false;
          tractorFParArrow.group.visible = false;
          tractorFPerpArrow.group.visible = false;
        }

        if (p.showVelocityVector && T.speedMs > 0.05) {
          const vLen = clamp35(T.speedMs * 0.14, 0.38, 1.15);
          setArrowVector(
            tractorVelArrow,
            new THREE.Vector3(rx + 0.46, 0.32, 0.32),
            new THREE.Vector3(vLen, 0, 0),
            `v=${T.speedMs.toFixed(1)}m/s`,
            '#38bdf8',
            '#bae6fd',
            new THREE.Vector3(0, -0.28, 0),
          );
        } else {
          tractorVelArrow.group.visible = false;
        }

        // Angle arc sector
        angleSectorMesh.visible = p.showReferenceGuide && T.angleDeg > 2;
        angleBadge.sprite.visible = p.showReferenceGuide;
        const angKey = T.angleDeg.toFixed(1);
        if (angKey !== lastTractorAngleKey && T.angleDeg > 2) {
          lastTractorAngleKey = angKey;
          angleSectorMesh.geometry.dispose();
          angleSectorMesh.geometry = new THREE.CircleGeometry(0.62, 24, 0, T.angleRad);
        }
        sectorMat.color.setHex(
          T.regime === 'negative' ? 0xf43f5e : T.regime === 'zero' ? 0x94a3b8 : 0xfbbf24,
        );
        angleSectorMesh.position.set(hitchOrigin.x, hitchOrigin.y, -0.02);
        const midAng = T.angleRad * 0.5;
        const badgeRad = T.angleDeg > 95 ? 0.92 : 0.86;
        angleBadge.sprite.position.set(
          hitchOrigin.x + Math.cos(midAng) * badgeRad + (T.angleDeg > 95 ? 0.36 : 0.12),
          hitchOrigin.y + Math.sin(midAng) * badgeRad + (T.angleDeg > 95 ? 0.28 : 0.0),
          0.05,
        );
        updateBadgeRig(
          angleBadge,
          `θ = ${T.angleDeg.toFixed(0)}°`,
          T.regime === 'negative' ? '#f43f5e' : '#fbbf24',
          T.regime === 'negative' ? '#fecdd3' : '#fef3c7',
          26,
        );

        // Pillars: |F_par|, F_perp, |P_inst| (emerald positive / rose negative), |W(t)|
        const fMax = Math.max(50, T.forceN);
        const pMax = Math.max(50, T.pMaxPossibleW);
        const wMax = Math.max(100, T.pMaxPossibleW * 5);
        const pColor = T.regime === 'negative' ? 0xf43f5e : T.regime === 'zero' ? 0x64748b : 0x10b981;
        const pBorder = T.regime === 'negative' ? '#f43f5e' : T.regime === 'zero' ? '#64748b' : '#10b981';
        const pText = T.regime === 'negative' ? '#fecdd3' : T.regime === 'zero' ? '#cbd5e1' : '#a7f3d0';

        updatePillarRig(
          pillar1,
          px[0],
          pillarBaseY,
          0,
          (Math.abs(T.fParallelN) / fMax) * 2.35,
          `F_∥ ${T.fParallelN.toFixed(0)}N`,
          pBorder,
          pText,
          pColor,
          T.regime === 'zero',
        );
        updatePillarRig(
          pillar2,
          px[1],
          pillarBaseY,
          0,
          (T.fPerpN / fMax) * 2.35,
          `F_⊥ ${T.fPerpN.toFixed(0)}N`,
          '#64748b',
          '#cbd5e1',
          0x64748b,
          true,
        );
        updatePillarRig(
          pillar3,
          px[2],
          pillarBaseY,
          0,
          (Math.abs(T.pInstW) / pMax) * 2.45,
          `P ${T.pInstW.toFixed(0)}W`,
          pBorder,
          pText,
          pColor,
          T.regime === 'zero',
        );
        updatePillarRig(
          pillar4,
          px[3],
          pillarBaseY,
          0,
          (Math.abs(T.workDoneJ) / wMax) * 2.35,
          `W ${(T.workDoneJ / 1000).toFixed(2)}kJ`,
          '#38bdf8',
          '#bae6fd',
          0x38bdf8,
          T.regime === 'zero',
        );
      }

      // ─── MODE 3: CALCULUS MAGLEV DRIVE ────────────────────────────────
      if (p.mode === 'calculus_drive') {
        const D = ev.drive;
        const frac = clamp35(D.timeS / Math.max(0.1, D.totalTimeS), 0, 1);
        const sx = -2.18 + frac * 2.75;
        sledGroup.position.set(sx, 0.14, 0);

        const thrustNorm = clamp35(D.forceNowN / 45, 0.05, 1.5);
        sledFlame.visible = D.forceNowN > 0.5;
        sledFlame.scale.set(1, thrustNorm, 1);
        sledFlame.position.x = -0.52 - 0.27 * thrustNorm;

        // Floating 3D P_inst(t) curve above guideway
        const curveKey = `${p.driveProfile}|${p.driveMassKg}|${p.driveForceOrPower}|${p.driveTotalTimeS}`;
        if (curveKey !== lastDriveCurveKey) {
          lastDriveCurveKey = curveKey;
          const pts: THREE.Vector3[] = [];
          const peak = Math.max(20, D.pPeakW);
          for (let i = 0; i <= 36; i++) {
            const u = i / 36;
            const ti = u * D.totalTimeS;
            // Re-evaluate directly using simple ratio against D.pPeakW
            const wx = -2.35 + u * 3.1;
            let py = 0;
            if (p.driveProfile === 'const_force') {
              py = u * 1.45;
            } else if (p.driveProfile === 'const_power') {
              py = 1.05;
            } else {
              const s = Math.sin(Math.PI * u) * (1 - Math.cos(Math.PI * u));
              py = (s / 1.3) * 1.45;
            }
            pts.push(new THREE.Vector3(wx, 1.25 + clamp35(py, 0, 1.6), -0.35));
            void ti;
            void peak;
          }
          ribbonLine.geometry.dispose();
          ribbonLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
        }

        ribbonLine.visible = p.showReferenceGuide;
        ribbonProbeDot.visible = p.showReferenceGuide;
        ribbonBadge.sprite.visible = p.showReferenceGuide;
        const probeY = 1.25 + clamp35((D.pInstNowW / Math.max(1, D.pPeakW)) * 1.45, 0, 1.55);
        const probeX = -2.35 + frac * 3.1;
        ribbonProbeDot.position.set(probeX, probeY, -0.35);
        updateBadgeRig(
          ribbonBadge,
          `dW/dt = ${D.pInstNowW.toFixed(0)} W`,
          '#fbbf24',
          '#fef3c7',
          26,
        );
        ribbonBadge.sprite.position.set(clamp35(probeX, -1.7, 0.1), probeY + 0.28, -0.2);

        if (p.showForceVectors && D.forceNowN > 0.5) {
          setArrowVector(
            driveForceArrow,
            new THREE.Vector3(sx, 0.68, 0),
            new THREE.Vector3(clamp35(D.forceNowN * 0.024, 0.28, 1.15), 0, 0),
            `F=${D.forceNowN.toFixed(1)}N`,
            '#fb923c',
            '#fed7aa',
            new THREE.Vector3(0, 0.24, 0),
          );
        } else {
          driveForceArrow.group.visible = false;
        }

        if (p.showVelocityVector && D.speedNowMs > 0.1) {
          setArrowVector(
            driveVelArrow,
            new THREE.Vector3(sx + 0.55, 0.36, 0.22),
            new THREE.Vector3(clamp35(D.speedNowMs * 0.032, 0.3, 1.1), 0, 0),
            `v=${D.speedNowMs.toFixed(1)}m/s`,
            '#38bdf8',
            '#bae6fd',
            new THREE.Vector3(0, -0.24, 0),
          );
        } else {
          driveVelArrow.group.visible = false;
        }

        const pMax = Math.max(20, D.pPeakW);
        const wMax = Math.max(20, D.workTotalJ);
        updatePillarRig(
          pillar1,
          px[0],
          pillarBaseY,
          0,
          (D.pInstNowW / pMax) * 2.45,
          `P_i ${D.pInstNowW.toFixed(0)}W`,
          '#fbbf24',
          '#fef3c7',
          0xfbbf24,
        );
        updatePillarRig(
          pillar2,
          px[1],
          pillarBaseY,
          0,
          (D.pAvgTotalW / pMax) * 2.45,
          `P_av ${D.pAvgTotalW.toFixed(0)}W`,
          '#10b981',
          '#a7f3d0',
          0x10b981,
        );
        updatePillarRig(
          pillar3,
          px[2],
          pillarBaseY,
          0,
          (D.workNowJ / wMax) * 2.45,
          `W(t) ${(D.workNowJ / 1000).toFixed(1)}kJ`,
          '#38bdf8',
          '#bae6fd',
          0x38bdf8,
        );
        updatePillarRig(
          pillar4,
          px[3],
          pillarBaseY,
          0,
          2.45,
          `W_T ${(D.workTotalJ / 1000).toFixed(1)}kJ`,
          '#fb923c',
          '#fed7aa',
          0xf97316,
        );
      }

      // ─── MODE 4: HIGHWAY HILL CRUISE ──────────────────────────────────
      if (p.mode === 'hill_cruise') {
        const H = ev.hill;
        const alphaRad = (H.gradeDeg * Math.PI) / 180;
        hillPivot.rotation.z = alphaRad;

        // Position viaduct support strut cleanly at far right end of slab
        const endX = -2.55 + Math.cos(alphaRad) * 3.45;
        const endY = 0.18 + Math.sin(alphaRad) * 3.45;
        viaductPillar.scale.set(1, Math.max(0.18, endY), 1);
        viaductPillar.position.set(endX, Math.max(0.18, endY) * 0.5, 0);

        hillGradeBadge.sprite.visible = p.showReferenceGuide;
        updateBadgeRig(hillGradeBadge, `Grade α = ${H.gradeDeg.toFixed(0)}°`, '#fbbf24', '#fef3c7', 26);
        hillGradeBadge.sprite.position.set(-1.6, 0.52, 0.65);

        const sLocal = 0.72 + ((p.hillDistancePhase % 1 + 1) % 1) * 1.95;
        evGroup.position.set(sLocal, 0.02, 0);
        evWheels.forEach(w => {
          w.rotation.z = -p.hillDistancePhase * Math.PI * 10;
        });

        // Compute world coordinates of EV center (in hillGroup frame)
        const carX = -2.55 + sLocal * Math.cos(alphaRad) - 0.34 * Math.sin(alphaRad);
        const carY = 0.18 + sLocal * Math.sin(alphaRad) + 0.34 * Math.cos(alphaRad);
        const cosA = Math.cos(alphaRad);
        const sinA = Math.sin(alphaRad);

        if (p.showForceVectors) {
          const driveLen = clamp35(H.fDriveTotalN / 2600, 0.38, 1.15);
          setArrowVector(
            hillDriveArrow,
            new THREE.Vector3(carX + cosA * 0.45, carY + sinA * 0.45, 0),
            new THREE.Vector3(cosA * driveLen, sinA * driveLen, 0),
            `F_drv ${(H.fDriveTotalN / 1000).toFixed(1)}kN`,
            '#10b981',
            '#a7f3d0',
            new THREE.Vector3(0.26, -0.26, 0),
          );

          const oppN = H.fDragN + H.fGravityN + H.fRollN;
          const dragLen = clamp35(oppN / 2600, 0.35, 1.05);
          setArrowVector(
            hillDragArrow,
            new THREE.Vector3(carX - cosA * 0.45, carY - sinA * 0.45, 0),
            new THREE.Vector3(-cosA * dragLen, -sinA * dragLen, 0),
            `F_opp ${(oppN / 1000).toFixed(1)}kN`,
            '#fb923c',
            '#fed7aa',
            new THREE.Vector3(-0.18, 0.34, 0),
          );
        } else {
          hillDriveArrow.group.visible = false;
          hillDragArrow.group.visible = false;
        }

        if (p.showVelocityVector) {
          const vLen = clamp35(H.speedMs * 0.032, 0.35, 1.05);
          setArrowVector(
            hillVelArrow,
            new THREE.Vector3(carX, carY + 0.56, 0.25),
            new THREE.Vector3(cosA * vLen, sinA * vLen, 0),
            `v=${H.speedMs.toFixed(0)}m/s`,
            '#38bdf8',
            '#bae6fd',
            new THREE.Vector3(0.05, 0.28, 0),
          );
        } else {
          hillVelArrow.group.visible = false;
        }

        const pMax = Math.max(5000, H.pEngineTotalW);
        const hScale = 2.45 / pMax;
        updatePillarRig(
          pillar1,
          px[0],
          pillarBaseY,
          0,
          H.pGravW * hScale,
          `P_g ${(H.pGravW / 1000).toFixed(1)}kW`,
          '#10b981',
          '#a7f3d0',
          0x10b981,
          H.pGravW < 50,
        );
        updatePillarRig(
          pillar2,
          px[1],
          pillarBaseY,
          0,
          H.pDragW * hScale,
          `P_d ${(H.pDragW / 1000).toFixed(1)}kW`,
          '#fb923c',
          '#fed7aa',
          0xf97316,
          H.pDragW < 50,
        );
        updatePillarRig(
          pillar3,
          px[2],
          pillarBaseY,
          0,
          (H.pRollW + H.pAccelW) * hScale,
          `P_r ${(H.pRollW / 1000).toFixed(1)}kW`,
          '#38bdf8',
          '#bae6fd',
          0x38bdf8,
          H.pRollW + H.pAccelW < 50,
        );
        updatePillarRig(
          pillar4,
          px[3],
          pillarBaseY,
          0,
          H.pEngineTotalW * hScale,
          `P_tot ${H.pEngineTotalKw.toFixed(1)}kW`,
          '#fbbf24',
          '#fef3c7',
          0xfbbf24,
        );
      }

      // Prevent any pillar badge collisions across all 4 modes
      resolvePillarBadgeOverlaps([pillar1, pillar2, pillar3, pillar4]);
      void _diff;
    };

    // Coalesced software-WebGL render scheduler with afterDraw fenceSync pacing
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
      data-testid="power35-viewport"
      data-mode={params.mode}
      data-view={viewMode}
      className="h-full w-full cursor-grab active:cursor-grabbing"
    />
  );
};
