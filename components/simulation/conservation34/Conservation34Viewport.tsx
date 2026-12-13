'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Conservation34Evaluation,
  Conservation34Mode,
  Conservation34Params,
  clamp34,
  coasterProfileAtX34,
} from '@/lib/physics/conservation-energy-3-4';

interface Conservation34ViewportProps {
  params: Conservation34Params;
  evaluation: Conservation34Evaluation;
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
  return { sprite, canvas, ctx, tex, lastKey: `${initialText}|${borderColor}|${textColor}` };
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
    metalness: 0.3,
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
  const badge = createBadgeRig(initialLabel, borderCss, textCss, 1.32, 0.27);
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
) {
  const len = vec.length();
  if (len < 0.05) {
    rig.group.visible = false;
    return;
  }
  rig.group.visible = true;
  const dir = vec.clone().normalize();
  const headLen = Math.min(0.24, len * 0.38);
  const shaftLen = Math.max(0.02, len - headLen);

  const quat = new THREE.Quaternion().setFromUnitVectors(UP_VEC, dir);

  rig.shaft.scale.set(1, shaftLen, 1);
  rig.shaft.position.copy(origin).addScaledVector(dir, shaftLen * 0.5);
  rig.shaft.quaternion.copy(quat);

  rig.head.position.copy(origin).addScaledVector(dir, shaftLen + headLen * 0.5);
  rig.head.quaternion.copy(quat);

  updateBadgeRig(rig.badge, label, borderCss, textCss);
  rig.badge.sprite.position.copy(origin).addScaledVector(dir, len * 0.62).add(badgeOffset);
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
  const column = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1, 0.22), mat);
  const cap = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.04, 0.26),
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: colorHex,
      emissiveIntensity: 0.5,
      roughness: 0.2,
    }),
  );
  group.add(column, cap);
  const badge = createBadgeRig(initialLabel, borderCss, textCss, 0.72, 0.2);
  group.add(badge.sprite);
  return { group, column, cap, mat, badge };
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
  dimmed = false,
) {
  const h = clamp34(height, 0.04, 2.75);
  rig.group.visible = true;
  rig.mat.opacity = dimmed ? 0.24 : 0.92;
  rig.mat.emissiveIntensity = dimmed ? 0.06 : 0.3;
  rig.column.scale.set(1, h, 1);
  rig.column.position.set(x, baseY + h * 0.5, z);
  rig.cap.position.set(x, baseY + h + 0.02, z);
  updateBadgeRig(rig.badge, label, dimmed ? '#475569' : borderCss, dimmed ? '#64748b' : textCss);
  rig.badge.sprite.position.set(x, baseY + h + 0.19, z);
}

function resolvePillarBadgeOverlaps(pillars: PillarRig[]) {
  const minVertGap = 0.24;
  const minHorizGap = 0.72;
  for (let pass = 0; pass < 3; pass++) {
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

function buildHelixCurve(
  xStart: number,
  xEnd: number,
  yCenter: number,
  zCenter: number,
  coils = 10,
  radius = 0.14,
): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const total = coils * 10;
  for (let i = 0; i <= total; i++) {
    const t = i / total;
    const x = xStart + (xEnd - xStart) * t;
    const envelope = Math.sin(Math.min(1, t * 8) * (Math.PI / 2)) *
      Math.sin(Math.min(1, (1 - t) * 8) * (Math.PI / 2));
    const angle = t * coils * Math.PI * 2;
    const y = yCenter + Math.cos(angle) * radius * envelope;
    const z = zCenter + Math.sin(angle) * radius * envelope;
    pts.push(new THREE.Vector3(x, y, z));
  }
  return new THREE.CatmullRomCurve3(pts);
}

function createFloorGridTexture(): THREE.CanvasTexture {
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
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const Conservation34Viewport: React.FC<Conservation34ViewportProps> = ({
  params,
  evaluation,
  viewMode,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const latestParamsRef = useRef<Conservation34Params>(params);
  const latestEvalRef = useRef<Conservation34Evaluation>(evaluation);
  const latestViewRef = useRef<'3d' | '2d'>(viewMode);
  const updateSceneRef = useRef<(() => void) | null>(null);
  const prevModeRef = useRef<Conservation34Mode>(params.mode);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040c0a');
    scene.fog = new THREE.FogExp2('#040c0a', 0.0155);

    const perspCam = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
    perspCam.position.set(0.05, 2.7, 11.2);

    const aspect = width / height;
    const orthoSize = 3.88;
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
      alpha: false,
      powerPreference: isSoftwareGl ? 'low-power' : 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const controls = new OrbitControls(perspCam, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.minDistance = 4.5;
    controls.maxDistance = 24;
    controls.target.set(0.1, 1.45, 0);

    // Three-point studio lab lighting
    const hemiLight = new THREE.HemisphereLight(0xa7f3d0, 0x05110e, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.45);
    keyLight.position.set(6, 11, 8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 28;
      keyLight.shadow.camera.left = -8;
      keyLight.shadow.camera.right = 8;
      keyLight.shadow.camera.top = 8;
      keyLight.shadow.camera.bottom = -4;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x34d399, 0.85);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);

    // Optical bench floor
    const floorTex = createFloorGridTexture();
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.72,
      metalness: 0.18,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);

    // Shared right-side instrument plinth for the 4 Energy Pillars
    const plinthGroup = new THREE.Group();
    const plinthBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.62, 0.14, 0.72),
      new THREE.MeshStandardMaterial({
        color: 0x0c211c,
        metalness: 0.55,
        roughness: 0.35,
      }),
    );
    plinthBase.position.set(2.03, 0.07, 0);
    const plinthTrim = new THREE.Mesh(
      new THREE.BoxGeometry(1.65, 0.02, 0.75),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 0.35,
      }),
    );
    plinthTrim.position.set(2.03, 0.14, 0);
    plinthGroup.add(plinthBase, plinthTrim);

    const pillar1 = createPillarRig(0x38bdf8, '#38bdf8', '#bae6fd', 'K');
    const pillar2 = createPillarRig(0x10b981, '#10b981', '#a7f3d0', 'U_g');
    const pillar3 = createPillarRig(0xf97316, '#fb923c', '#fed7aa', 'E_th');
    const pillar4 = createPillarRig(0xfbbf24, '#fbbf24', '#fef3c7', 'E_tot');
    plinthGroup.add(pillar1.group, pillar2.group, pillar3.group, pillar4.group);
    scene.add(plinthGroup);

    // =====================================================================
    // MODE 1: ROLLER COASTER TRACK (x mapped to [-2.85, +1.25], y scaled 0.56)
    // =====================================================================
    const coasterGroup = new THREE.Group();
    coasterGroup.position.x = -0.35;
    scene.add(coasterGroup);

    const coasterRailGroup = new THREE.Group();
    coasterGroup.add(coasterRailGroup);

    // Horizontal reference height line h0
    const refLineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-2.95, 2.3, 0),
      new THREE.Vector3(1.35, 2.3, 0),
    ]);
    const refLineMat = new THREE.LineDashedMaterial({
      color: 0x38bdf8,
      dashSize: 0.14,
      gapSize: 0.1,
    });
    const coasterRefLine = new THREE.Line(refLineGeo, refLineMat);
    coasterRefLine.computeLineDistances();
    coasterGroup.add(coasterRefLine);
    const coasterRefBadge = createBadgeRig('h₀ = 4.2 m', '#38bdf8', '#bae6fd', 1.18, 0.24);
    coasterGroup.add(coasterRefBadge.sprite);

    // Composite Roller Coaster Car
    const carGroup = new THREE.Group();
    const carChassisMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      metalness: 0.48,
      roughness: 0.28,
    });
    const carChassis = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.34), carChassisMat);
    carChassis.position.y = 0.14;
    carChassis.castShadow = true;
    const carCanopy = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.12, 0.28),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.3,
        metalness: 0.2,
        roughness: 0.18,
      }),
    );
    carCanopy.position.set(-0.04, 0.27, 0);
    const wheelMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.85,
      roughness: 0.2,
    });
    const wheelGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.06, 16);
    wheelGeo.rotateX(Math.PI / 2);
    const wheelOffsets: Array<[number, number]> = [
      [-0.15, 0.17],
      [0.15, 0.17],
      [-0.15, -0.17],
      [0.15, -0.17],
    ];
    wheelOffsets.forEach(([wx, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.065, wz);
      carGroup.add(w);
    });
    const carGlowMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xf97316,
      emissiveIntensity: 0.0,
      transparent: true,
      opacity: 0.0,
    });
    const carHeatPad = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.36), carGlowMat);
    carHeatPad.position.y = 0.02;
    carGroup.add(carChassis, carCanopy, carHeatPad);
    coasterGroup.add(carGroup);

    const coasterVelArrow = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'v', 0.9);
    coasterGroup.add(coasterVelArrow.group);

    // Probe B marker for Skill 2.C comparison
    const probeBMarker = new THREE.Group();
    const probeBStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.35, 12),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.4,
      }),
    );
    probeBStem.position.y = 0.18;
    const probeBOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.55,
      }),
    );
    probeBOrb.position.y = 0.38;
    const probeBBadge = createBadgeRig('Probe B', '#fbbf24', '#fef3c7', 1.05, 0.22);
    probeBBadge.sprite.position.set(0, 0.62, 0);
    probeBMarker.add(probeBStem, probeBOrb, probeBBadge.sprite);
    coasterGroup.add(probeBMarker);

    let lastCoasterTrackKey = '';
    const rebuildCoasterTrack = (h0: number, muK: number, showThermal: boolean) => {
      const key = `${h0.toFixed(2)}|${muK.toFixed(2)}|${showThermal}`;
      if (key === lastCoasterTrackKey) return;
      lastCoasterTrackKey = key;

      while (coasterRailGroup.children.length > 0) {
        const child = coasterRailGroup.children[0];
        coasterRailGroup.remove(child);
        if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
      }

      const xMinWorld = -2.85;
      const xSpanWorld = 4.1; // [-2.85, +1.25]
      const yScale = 0.56;

      const ptsLeft: THREE.Vector3[] = [];
      const ptsRight: THREE.Vector3[] = [];
      const ptsCenter: THREE.Vector3[] = [];
      const samples = 48;

      for (let i = 0; i <= samples; i++) {
        const frac = i / samples;
        const xM = frac * 10;
        const { yM } = coasterProfileAtX34(xM, h0);
        const wx = xMinWorld + frac * xSpanWorld;
        const wy = 0.12 + yM * yScale;
        ptsLeft.push(new THREE.Vector3(wx, wy, 0.17));
        ptsRight.push(new THREE.Vector3(wx, wy, -0.17));
        ptsCenter.push(new THREE.Vector3(wx, wy - 0.03, 0));
      }

      const railMat = new THREE.MeshStandardMaterial({
        color: 0xd1fae5,
        metalness: 0.85,
        roughness: 0.22,
      });
      const leftRail = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsLeft), 56, 0.03, 8, false),
        railMat,
      );
      const rightRail = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsRight), 56, 0.03, 8, false),
        railMat,
      );
      coasterRailGroup.add(leftRail, rightRail);

      // Center friction ribbon when muK > 0
      if (muK > 0.005 && showThermal) {
        const heatMat = new THREE.MeshStandardMaterial({
          color: 0xf97316,
          emissive: 0xea580c,
          emissiveIntensity: Math.min(0.95, muK * 4.5),
          roughness: 0.45,
        });
        const heatStrip = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ptsCenter), 48, 0.025, 6, false),
          heatMat,
        );
        coasterRailGroup.add(heatStrip);
      }

      // Machined support pylons
      const pylonMat = new THREE.MeshStandardMaterial({
        color: 0x1e3a34,
        metalness: 0.65,
        roughness: 0.35,
      });
      const baseFootMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        metalness: 0.45,
        roughness: 0.4,
      });
      const pylonFracs = [0.02, 0.2, 0.38, 0.56, 0.76, 0.96];
      pylonFracs.forEach(f => {
        const xM = f * 10;
        const { yM } = coasterProfileAtX34(xM, h0);
        const wx = xMinWorld + f * xSpanWorld;
        const wy = 0.12 + yM * yScale;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, wy, 10), pylonMat);
        col.position.set(wx, wy * 0.5, 0);
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.05, 12), baseFootMat);
        foot.position.set(wx, 0.025, 0);
        const crossTie = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.42), pylonMat);
        crossTie.position.set(wx, wy - 0.03, 0);
        coasterRailGroup.add(col, foot, crossTie);
      });
    };

    // =====================================================================
    // MODE 2: SPRING LAUNCHER + INCLINED RAMP
    // =====================================================================
    const launcherGroup = new THREE.Group();
    launcherGroup.position.x = -0.42;
    scene.add(launcherGroup);

    // Backstop wall
    const backstop = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.85, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x1e3a34, metalness: 0.7, roughness: 0.3 }),
    );
    backstop.position.set(-2.78, 0.54, 0);
    launcherGroup.add(backstop);

    // Flat launch bed from x = -2.66 to -0.65
    const flatBed = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 0.14, 0.68),
      new THREE.MeshStandardMaterial({ color: 0x0f2a24, metalness: 0.5, roughness: 0.4 }),
    );
    flatBed.position.set(-1.65, 0.07, 0);
    launcherGroup.add(flatBed);

    // Dynamic helical spring mesh container
    const springCoilMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      metalness: 0.75,
      roughness: 0.22,
    });
    let springCoilMesh = new THREE.Mesh(
      new THREE.TubeGeometry(buildHelixCurve(-2.66, -1.68, 0.34, 0), 64, 0.028, 8, false),
      springCoilMat,
    );
    launcherGroup.add(springCoilMesh);

    // Inclined ramp group (rotates with launcherRampDeg around x = -0.65, y = 0.14)
    const launcherRampPivot = new THREE.Group();
    launcherRampPivot.position.set(-0.65, 0.14, 0);
    const launcherRampSlab = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 0.12, 0.66),
      new THREE.MeshStandardMaterial({ color: 0x13352d, metalness: 0.45, roughness: 0.38 }),
    );
    launcherRampSlab.position.set(1.025, -0.06, 0);
    const launcherRampRail = new THREE.Mesh(
      new THREE.BoxGeometry(2.05, 0.03, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.3 }),
    );
    launcherRampRail.position.set(1.025, 0.015, 0.31);
    launcherRampPivot.add(launcherRampSlab, launcherRampRail);
    launcherGroup.add(launcherRampPivot);

    // Composite Launcher Block
    const launcherBlockGroup = new THREE.Group();
    const lBlockBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.34, 0.38),
      new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.42, roughness: 0.28 }),
    );
    lBlockBody.position.y = 0.17;
    const lBlockStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.06, 0.4),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.25 }),
    );
    lBlockStripe.position.y = 0.26;
    launcherBlockGroup.add(lBlockBody, lBlockStripe);
    launcherGroup.add(launcherBlockGroup);

    // Dashed ideal h_max reference line
    const launcherRefGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-2.6, 1.5, 0),
      new THREE.Vector3(1.5, 1.5, 0),
    ]);
    const launcherRefLine = new THREE.Line(
      launcherRefGeo,
      new THREE.LineDashedMaterial({ color: 0x34d399, dashSize: 0.12, gapSize: 0.08 }),
    );
    launcherRefLine.computeLineDistances();
    launcherGroup.add(launcherRefLine);
    const launcherRefBadge = createBadgeRig('h_ideal', '#34d399', '#a7f3d0', 1.32, 0.25);
    launcherGroup.add(launcherRefBadge.sprite);

    const launcherVelArrow = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'v', 0.9);
    launcherGroup.add(launcherVelArrow.group);

    let lastSpringLenKey = '';

    // =====================================================================
    // MODE 3: INTERACTIVE SYSTEM BOUNDARY SELECTOR
    // =====================================================================
    const boundaryGroup = new THREE.Group();
    boundaryGroup.position.x = -0.35;
    scene.add(boundaryGroup);

    // Solid Earth slab underneath the incline
    const earthSlabGroup = new THREE.Group();
    const earthSlab = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.34, 1.25),
      new THREE.MeshStandardMaterial({ color: 0x0c2432, metalness: 0.3, roughness: 0.6 }),
    );
    earthSlab.position.set(-0.65, 0.17, 0);
    const earthStripe = new THREE.Mesh(
      new THREE.BoxGeometry(3.84, 0.04, 1.28),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45 }),
    );
    earthStripe.position.set(-0.65, 0.34, 0);
    const earthBadge = createBadgeRig('Earth (Gravity Field)', '#38bdf8', '#bae6fd', 1.65, 0.25);
    earthBadge.sprite.position.set(-0.65, 0.2, 0.72);
    earthSlabGroup.add(earthSlab, earthStripe, earthBadge.sprite);
    boundaryGroup.add(earthSlabGroup);

    // Inclined rough wedge ramp sitting on Earth slab (y = 0.34)
    const boundaryRampMeshGroup = new THREE.Group();
    boundaryGroup.add(boundaryRampMeshGroup);
    let lastBoundaryRampKey = '';

    // Sliding block on rough incline
    const boundaryBlockGroup = new THREE.Group();
    const bBlockMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.32, 0.44),
      new THREE.MeshStandardMaterial({ color: 0x10b981, metalness: 0.45, roughness: 0.3 }),
    );
    bBlockMesh.position.y = 0.16;
    const bBlockGlowMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xf97316,
      emissiveIntensity: 0.2,
      transparent: true,
      opacity: 0.4,
    });
    const bBlockContact = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.46), bBlockGlowMat);
    bBlockContact.position.y = 0.02;
    boundaryBlockGroup.add(bBlockMesh, bBlockContact);
    boundaryGroup.add(boundaryBlockGroup);

    // Dynamic glowing 3D System Boundary Enclosure (wireframe + translucent shell)
    const sysBoxMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const sysBoxMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), sysBoxMat);
    const sysEdgeMat = new THREE.LineBasicMaterial({ color: 0x34d399 });
    const sysEdgeLines = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
      sysEdgeMat,
    );
    const sysBoxGroup = new THREE.Group();
    sysBoxGroup.add(sysBoxMesh, sysEdgeLines);
    const sysBoxBadge = createBadgeRig('System Boundary', '#34d399', '#a7f3d0', 1.85, 0.28);
    boundaryGroup.add(sysBoxGroup, sysBoxBadge.sprite);

    // Boundary arrows: velocity, external push, gravity
    const boundaryVelArrow = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'v', 0.85);
    const boundaryExtArrow = createArrowRig(0xfbbf24, '#fbbf24', '#fef3c7', 'F_ext', 0.9);
    const boundaryGravArrow = createArrowRig(0xf43f5e, '#f43f5e', '#fecdd3', 'F_g (ext)', 0.85);
    boundaryGroup.add(boundaryVelArrow.group, boundaryExtArrow.group, boundaryGravArrow.group);

    // =====================================================================
    // MODE 4: PENDULUM, STATIONARY PEG & THERMAL/SOUND DAMPING
    // =====================================================================
    const pendGroup = new THREE.Group();
    scene.add(pendGroup);

    const pendCenterX = -0.95;
    // Overhead machined gantry
    const gantryMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a34,
      metalness: 0.72,
      roughness: 0.3,
    });
    const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 3.55, 14), gantryMat);
    leftPost.position.set(pendCenterX - 1.65, 1.775, -0.32);
    const rightPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 3.55, 14), gantryMat);
    rightPost.position.set(pendCenterX + 1.65, 1.775, -0.32);
    const topCrossbeam = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.14, 0.22), gantryMat);
    topCrossbeam.position.set(pendCenterX, 3.52, -0.15);
    const pivotMount = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.45, 16),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.18 }),
    );
    pivotMount.rotation.x = Math.PI / 2;
    pivotMount.position.set(pendCenterX, 3.44, 0);
    pendGroup.add(leftPost, rightPost, topCrossbeam, pivotMount);

    // Adjustable horizontal catch peg
    const pegMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.65, 18),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.45,
        metalness: 0.7,
        roughness: 0.22,
      }),
    );
    pegMesh.rotation.x = Math.PI / 2;
    const pegBadge = createBadgeRig('Peg (W=0)', '#fbbf24', '#fef3c7', 1.15, 0.23);
    pendGroup.add(pegMesh, pegBadge.sprite);

    // Two-segment pendulum string (upper: pivot -> peg, lower: active anchor -> bob)
    const stringMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x94a3b8,
      emissiveIntensity: 0.2,
      metalness: 0.5,
      roughness: 0.35,
    });
    const upperString = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 10), stringMat);
    const lowerString = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1, 10), stringMat);
    pendGroup.add(upperString, lowerString);

    // Composite Brass & Emerald Pendulum Bob
    const bobGroup = new THREE.Group();
    const bobSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 24, 24),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.32,
        metalness: 0.65,
        roughness: 0.22,
      }),
    );
    const bobRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.21, 0.024, 12, 24),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 }),
    );
    bobRing.rotation.x = Math.PI / 2;
    // Acoustic / thermal dissipation halo ring when damping > 0
    const soundWaveMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
    });
    const soundWaveRing = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.33, 28), soundWaveMat);
    bobGroup.add(bobSphere, bobRing, soundWaveRing);
    pendGroup.add(bobGroup);

    // Horizontal dashed reference line at initial release height h0
    const pendRefGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(pendCenterX - 1.85, 1.5, 0),
      new THREE.Vector3(pendCenterX + 1.85, 1.5, 0),
    ]);
    const pendRefLine = new THREE.Line(
      pendRefGeo,
      new THREE.LineDashedMaterial({ color: 0x38bdf8, dashSize: 0.13, gapSize: 0.09 }),
    );
    pendRefLine.computeLineDistances();
    pendGroup.add(pendRefLine);
    const pendRefBadge = createBadgeRig('h₀ = const', '#38bdf8', '#bae6fd', 1.24, 0.24);
    pendGroup.add(pendRefBadge.sprite);

    const pendVelArrow = createArrowRig(0x38bdf8, '#38bdf8', '#bae6fd', 'v', 0.85);
    pendGroup.add(pendVelArrow.group);

    // =====================================================================
    // SCENE SYNCHRONIZATION FUNCTION
    // =====================================================================
    const updateScene = () => {
      const p = latestParamsRef.current;
      const ev = latestEvalRef.current;
      const vm = latestViewRef.current;

      activeCamera = vm === '2d' ? orthoCam : perspCam;
      controls.enabled = vm === '3d';

      if (prevModeRef.current !== p.mode) {
        prevModeRef.current = p.mode;
        perspCam.position.set(0.05, 2.7, 11.2);
        controls.target.set(-0.05, 1.45, 0);
        controls.update();
      }

      coasterGroup.visible = p.mode === 'coaster_track';
      launcherGroup.visible = p.mode === 'spring_launcher';
      boundaryGroup.visible = p.mode === 'system_boundary';
      pendGroup.visible = p.mode === 'pendulum_peg';
      plinthGroup.visible = p.showEnergyPillars;

      const pillarBaseY = 0.15;
      const px = [1.46, 1.84, 2.22, 2.60];

      // ─── MODE 1: ROLLER COASTER ───────────────────────────────────────
      if (p.mode === 'coaster_track') {
        rebuildCoasterTrack(p.coasterStartHeightM, p.coasterMuK, p.showThermalGlow);
        const xMinWorld = -2.85;
        const xSpanWorld = 4.1;
        const yScale = 0.56;

        const cur = ev.coaster.current;
        const carX = xMinWorld + (cur.xM / 10) * xSpanWorld;
        const carY = 0.12 + cur.yM * yScale;
        carGroup.position.set(carX, carY, 0);
        const slopeWorld = (cur.slopeDyDx * yScale) / (xSpanWorld / 10);
        carGroup.rotation.z = Math.atan(slopeWorld);

        const thermalActive = p.showThermalGlow && p.coasterMuK > 0.005;
        carGlowMat.opacity = thermalActive ? Math.min(0.85, p.coasterMuK * 4.5) : 0;
        carGlowMat.emissiveIntensity = thermalActive ? 0.9 : 0;

        // Probe B marker
        const pb = ev.coaster.pointB;
        const pbX = xMinWorld + (pb.xM / 10) * xSpanWorld;
        const pbY = 0.12 + pb.yM * yScale;
        probeBMarker.position.set(pbX, pbY, -0.34);
        updateBadgeRig(
          probeBBadge,
          `B (${pb.xM.toFixed(1)}m)`,
          '#fbbf24',
          '#fef3c7',
        );

        // Reference height h0 line
        const y0World = 0.12 + p.coasterStartHeightM * yScale;
        coasterRefLine.visible = p.showReferenceHeight;
        coasterRefBadge.sprite.visible = p.showReferenceHeight;
        const refPos = coasterRefLine.geometry.attributes.position as THREE.BufferAttribute;
        refPos.setXYZ(0, -2.95, y0World, 0);
        refPos.setXYZ(1, 1.35, y0World, 0);
        refPos.needsUpdate = true;
        coasterRefLine.computeLineDistances();
        updateBadgeRig(
          coasterRefBadge,
          `h₀ = ${p.coasterStartHeightM.toFixed(1)} m`,
          '#38bdf8',
          '#bae6fd',
        );
        coasterRefBadge.sprite.position.set(-2.2, y0World + 0.22, 0);

        // Velocity vector tangent to track
        if (p.showVelocityVector && cur.speedMs > 0.08) {
          const ang = Math.atan(slopeWorld);
          const vLen = clamp34(cur.speedMs * 0.12, 0.25, 1.15);
          setArrowVector(
            coasterVelArrow,
            new THREE.Vector3(carX, carY + 0.34, 0),
            new THREE.Vector3(Math.cos(ang) * vLen, Math.sin(ang) * vLen, 0),
            `v=${cur.speedMs.toFixed(1)}m/s`,
            '#38bdf8',
            '#bae6fd',
            new THREE.Vector3(0, 0.26, 0),
          );
        } else {
          coasterVelArrow.group.visible = false;
        }

        // Energy pillars: K, U_g, E_th, E_tot
        const eMax = Math.max(10, ev.coaster.initialTotalJ);
        const hScale = 2.45 / eMax;
        updatePillarRig(
          pillar1,
          px[0],
          pillarBaseY,
          0,
          cur.kineticJ * hScale,
          `K ${cur.kineticJ.toFixed(0)}J`,
          '#38bdf8',
          '#bae6fd',
        );
        updatePillarRig(
          pillar2,
          px[1],
          pillarBaseY,
          0,
          cur.potentialJ * hScale,
          `U ${cur.potentialJ.toFixed(0)}J`,
          '#10b981',
          '#a7f3d0',
        );
        updatePillarRig(
          pillar3,
          px[2],
          pillarBaseY,
          0,
          cur.thermalJ * hScale,
          `E_th ${cur.thermalJ.toFixed(0)}J`,
          '#fb923c',
          '#fed7aa',
          cur.thermalJ < 0.05,
        );
        updatePillarRig(
          pillar4,
          px[3],
          pillarBaseY,
          0,
          cur.totalJ * hScale,
          `E_tot ${cur.totalJ.toFixed(0)}J`,
          '#fbbf24',
          '#fef3c7',
        );
      }

      // ─── MODE 2: SPRING LAUNCHER + RAMP ───────────────────────────────
      if (p.mode === 'spring_launcher') {
        const L = ev.launcher;
        const thetaRad = (p.launcherRampDeg * Math.PI) / 180;
        launcherRampPivot.rotation.z = thetaRad;

        // World mapping:
        // Spring anchor at x = -2.66, natural end at x = -1.60 (so compressed end = -1.60 - comp * 0.72)
        const springNaturalX = -1.68;
        const springEndX = springNaturalX - L.springCompressionM * 0.72;
        const spKey = springEndX.toFixed(3);
        if (spKey !== lastSpringLenKey) {
          lastSpringLenKey = spKey;
          springCoilMesh.geometry.dispose();
          springCoilMesh.geometry = new THREE.TubeGeometry(
            buildHelixCurve(-2.66, springEndX, 0.34, 0, 10, 0.13),
            64,
            0.026,
            8,
            false,
          );
        }

        // Map block world coords cleanly onto flat bed [-1.68..-0.65] and inclined ramp
        const rampStartX = -0.65;
        const rampStartY = 0.14;
        const flatLenM = 1.6;
        let bx = springEndX + 0.2;
        let by = 0.14;
        let bRot = 0;

        if (L.xWorldM <= 0) {
          // Still against spring
          bx = springEndX + 0.2;
          by = 0.14;
          bRot = 0;
        } else if (L.xWorldM <= flatLenM) {
          const frac = L.xWorldM / flatLenM;
          bx = springNaturalX + 0.2 + frac * (rampStartX - (springNaturalX + 0.2));
          by = 0.14;
          bRot = 0;
        } else {
          // Climbing ramp: scale ramp distance so max climb stays cleanly inside 1.92 world units
          const sWorld = clamp34(
            Math.hypot(L.xWorldM - flatLenM, L.yWorldM) * 0.45,
            0,
            1.92,
          );
          bx = rampStartX + sWorld * Math.cos(thetaRad);
          by = rampStartY + sWorld * Math.sin(thetaRad);
          bRot = thetaRad;
        }

        launcherBlockGroup.position.set(bx, by, 0);
        launcherBlockGroup.rotation.z = bRot;

        // Ideal height horizontal dashed line
        const idealWorldY = clamp34(rampStartY + L.idealMaxHeightM * 0.45, 0.3, 2.75);
        launcherRefLine.visible = p.showReferenceHeight;
        launcherRefBadge.sprite.visible = p.showReferenceHeight;
        const lRefPos = launcherRefLine.geometry.attributes.position as THREE.BufferAttribute;
        lRefPos.setXYZ(0, -2.55, idealWorldY, 0);
        lRefPos.setXYZ(1, 1.25, idealWorldY, 0);
        lRefPos.needsUpdate = true;
        launcherRefLine.computeLineDistances();
        updateBadgeRig(
          launcherRefBadge,
          `h_ideal = ${L.idealMaxHeightM.toFixed(2)} m`,
          '#34d399',
          '#a7f3d0',
        );
        launcherRefBadge.sprite.position.set(-1.6, idealWorldY + 0.22, 0);

        if (p.showVelocityVector && L.speedMs > 0.08) {
          const vLen = clamp34(L.speedMs * 0.12, 0.24, 1.1);
          setArrowVector(
            launcherVelArrow,
            new THREE.Vector3(bx, by + 0.42, 0),
            new THREE.Vector3(Math.cos(bRot) * vLen, Math.sin(bRot) * vLen, 0),
            `v=${L.speedMs.toFixed(1)}m/s`,
            '#38bdf8',
            '#bae6fd',
            new THREE.Vector3(0, 0.24, 0),
          );
        } else {
          launcherVelArrow.group.visible = false;
        }

        const eMax = Math.max(5, L.initialUsJ);
        const hScale = 2.45 / eMax;
        updatePillarRig(
          pillar1,
          px[0],
          pillarBaseY,
          0,
          L.usJ * hScale,
          `U_s ${L.usJ.toFixed(0)}J`,
          '#38bdf8',
          '#bae6fd',
        );
        updatePillarRig(
          pillar2,
          px[1],
          pillarBaseY,
          0,
          L.kineticJ * hScale,
          `K ${L.kineticJ.toFixed(0)}J`,
          '#10b981',
          '#a7f3d0',
        );
        updatePillarRig(
          pillar3,
          px[2],
          pillarBaseY,
          0,
          L.ugJ * hScale,
          `U_g ${L.ugJ.toFixed(0)}J`,
          '#fbbf24',
          '#fef3c7',
        );
        updatePillarRig(
          pillar4,
          px[3],
          pillarBaseY,
          0,
          L.thermalJ * hScale,
          `E_th ${L.thermalJ.toFixed(0)}J`,
          '#fb923c',
          '#fed7aa',
          L.thermalJ < 0.05,
        );
      }

      // ─── MODE 3: INTERACTIVE SYSTEM BOUNDARY ──────────────────────────
      if (p.mode === 'system_boundary') {
        const B = ev.boundary;
        const thetaRad = (p.boundaryRampDeg * Math.PI) / 180;
        const rampHWorld = clamp34(p.boundaryRampHeightM * 0.48, 0.9, 2.25);
        const rampWWorld = clamp34(rampHWorld / Math.tan(thetaRad), 1.5, 3.25);
        const baseY = 0.34;
        const topX = -0.65 - rampWWorld * 0.5;
        const botX = -0.65 + rampWWorld * 0.5;

        const rKey = `${rampHWorld.toFixed(2)}|${rampWWorld.toFixed(2)}|${p.boundaryMuK.toFixed(2)}`;
        if (rKey !== lastBoundaryRampKey) {
          lastBoundaryRampKey = rKey;
          while (boundaryRampMeshGroup.children.length > 0) {
            const c = boundaryRampMeshGroup.children[0];
            boundaryRampMeshGroup.remove(c);
            if ((c as THREE.Mesh).geometry) (c as THREE.Mesh).geometry.dispose();
          }

          const shape = new THREE.Shape();
          shape.moveTo(topX, baseY);
          shape.lineTo(botX, baseY);
          shape.lineTo(topX, baseY + rampHWorld);
          shape.closePath();

          const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
            depth: 0.84,
            bevelEnabled: false,
          });
          extrudeGeo.translate(0, 0, -0.42);
          const rampMesh = new THREE.Mesh(
            extrudeGeo,
            new THREE.MeshStandardMaterial({
              color: 0x16322b,
              metalness: 0.4,
              roughness: 0.55,
            }),
          );
          boundaryRampMeshGroup.add(rampMesh);

          // Rough surface thermal strip along hypotenuse
          const hypLen = Math.hypot(rampWWorld, rampHWorld);
          const strip = new THREE.Mesh(
            new THREE.BoxGeometry(hypLen, 0.035, 0.86),
            new THREE.MeshStandardMaterial({
              color: p.boundaryMuK > 0.01 ? 0xf97316 : 0x34d399,
              emissive: p.boundaryMuK > 0.01 ? 0xea580c : 0x059669,
              emissiveIntensity: p.boundaryMuK > 0.01 ? Math.min(0.85, p.boundaryMuK * 3.5) : 0.25,
            }),
          );
          strip.position.set((topX + botX) * 0.5, baseY + rampHWorld * 0.5, 0);
          strip.rotation.z = -thetaRad;
          boundaryRampMeshGroup.add(strip);
        }

        // Block position along hypotenuse
        const slideFrac = B.rampLengthM > 1e-4 ? clamp34(B.sTraveledM / B.rampLengthM, 0, 1) : 0;
        const effFrac = 0.1 + slideFrac * 0.8;
        const bx = topX + effFrac * (botX - topX);
        const by = baseY + (1 - effFrac) * rampHWorld;
        boundaryBlockGroup.position.set(bx, by, 0);
        boundaryBlockGroup.rotation.z = -thetaRad;

        const thermalActive = p.showThermalGlow && p.boundaryMuK > 0.01;
        bBlockGlowMat.opacity = thermalActive ? Math.min(0.85, p.boundaryMuK * 3.5) : 0;
        bBlockGlowMat.emissiveIntensity = thermalActive ? 0.9 : 0;

        // Dynamically resize & color-code the glowing 3D System Boundary Enclosure!
        if (p.boundaryChoice === 'block_only') {
          sysBoxGroup.position.set(bx + 0.12 * Math.sin(thetaRad), by + 0.18 * Math.cos(thetaRad), 0);
          sysBoxGroup.rotation.z = -thetaRad;
          sysBoxGroup.scale.set(0.82, 0.68, 0.78);
          sysBoxMat.color.setHex(0xf43f5e);
          sysEdgeMat.color.setHex(0xfb7185);
          updateBadgeRig(sysBoxBadge, 'SYSTEM: {Block Only} · K only', '#fb7185', '#fecdd3');
          sysBoxBadge.sprite.position.set(bx + 0.1, by + 0.82, 0);
        } else if (p.boundaryChoice === 'block_earth') {
          const midY = (baseY + rampHWorld + 0.55) * 0.5;
          sysBoxGroup.position.set(-0.65, midY, 0);
          sysBoxGroup.rotation.z = 0;
          sysBoxGroup.scale.set(rampWWorld + 0.7, baseY + rampHWorld + 0.7, 1.38);
          sysBoxMat.color.setHex(0xf59e0b);
          sysEdgeMat.color.setHex(0xfbbf24);
          updateBadgeRig(sysBoxBadge, 'SYSTEM: {Block + Earth} · K + U_g', '#fbbf24', '#fef3c7');
          sysBoxBadge.sprite.position.set(-0.65, baseY + rampHWorld + 0.68, 0);
        } else {
          const midY = (baseY + rampHWorld + 0.65) * 0.5;
          sysBoxGroup.position.set(-0.65, midY, 0);
          sysBoxGroup.rotation.z = 0;
          sysBoxGroup.scale.set(Math.max(3.95, rampWWorld + 0.95), baseY + rampHWorld + 0.85, 1.52);
          sysBoxMat.color.setHex(0x10b981);
          sysEdgeMat.color.setHex(0x34d399);
          updateBadgeRig(
            sysBoxBadge,
            B.systemTotalConserved
              ? 'SYSTEM: {Block+Earth+Ramp} · ISOLATED'
              : 'SYSTEM: {Block+Earth+Ramp} + F_ext',
            '#34d399',
            '#a7f3d0',
          );
          sysBoxBadge.sprite.position.set(-0.65, baseY + rampHWorld + 0.76, 0);
        }

        // Velocity arrow down ramp
        if (p.showVelocityVector && B.speedMs > 0.08) {
          const vLen = clamp34(B.speedMs * 0.13, 0.25, 1.05);
          setArrowVector(
            boundaryVelArrow,
            new THREE.Vector3(bx + 0.22 * Math.sin(thetaRad), by + 0.28 * Math.cos(thetaRad), 0),
            new THREE.Vector3(Math.cos(thetaRad) * vLen, -Math.sin(thetaRad) * vLen, 0),
            `v=${B.speedMs.toFixed(1)}m/s`,
            '#38bdf8',
            '#bae6fd',
            new THREE.Vector3(0.25, 0.26, 0),
          );
        } else {
          boundaryVelArrow.group.visible = false;
        }

        // External hand force arrow if nonzero
        if (Math.abs(p.boundaryExtForceN) > 0.4) {
          const sign = p.boundaryExtForceN >= 0 ? 1 : -1;
          const fLen = clamp34(Math.abs(p.boundaryExtForceN) * 0.045, 0.35, 1.15);
          setArrowVector(
            boundaryExtArrow,
            new THREE.Vector3(bx, by + 0.38, 0.26),
            new THREE.Vector3(sign * Math.cos(thetaRad) * fLen, -sign * Math.sin(thetaRad) * fLen, 0),
            `F_ext=${p.boundaryExtForceN >= 0 ? '+' : ''}${p.boundaryExtForceN.toFixed(0)}N`,
            '#fbbf24',
            '#fef3c7',
            new THREE.Vector3(0, 0.3, 0),
          );
        } else {
          boundaryExtArrow.group.visible = false;
        }

        // Show external gravity arrow piercing boundary ONLY in block_only mode
        if (p.boundaryChoice === 'block_only') {
          setArrowVector(
            boundaryGravArrow,
            new THREE.Vector3(bx, by + 0.18, 0.32),
            new THREE.Vector3(0, -0.78, 0),
            'F_g (ext)',
            '#fb7185',
            '#fecdd3',
            new THREE.Vector3(0.45, -0.1, 0),
          );
        } else {
          boundaryGravArrow.group.visible = false;
        }

        // Energy pillars reflecting chosen system boundary!
        const eMax = Math.max(
          20,
          B.systemInitialEJ,
          B.systemCurrentEJ,
          B.kineticJ + B.ugJ + B.thermalJ,
        );
        const hScale = 2.45 / eMax;
        updatePillarRig(
          pillar1,
          px[0],
          pillarBaseY,
          0,
          B.kineticJ * hScale,
          `K ${B.kineticJ.toFixed(0)}J`,
          '#38bdf8',
          '#bae6fd',
        );
        updatePillarRig(
          pillar2,
          px[1],
          pillarBaseY,
          0,
          (B.systemHasPotentialEnergy ? B.ugJ : 0.04 / hScale) * hScale,
          B.systemHasPotentialEnergy ? `U_g ${B.ugJ.toFixed(0)}J` : 'U_g OUT',
          '#10b981',
          '#a7f3d0',
          !B.systemHasPotentialEnergy,
        );
        updatePillarRig(
          pillar3,
          px[2],
          pillarBaseY,
          0,
          (B.systemHasThermalInside ? B.thermalJ : 0.04 / hScale) * hScale,
          B.systemHasThermalInside ? `E_th ${B.thermalJ.toFixed(0)}J` : 'E_th OUT',
          '#fb923c',
          '#fed7aa',
          !B.systemHasThermalInside,
        );
        updatePillarRig(
          pillar4,
          px[3],
          pillarBaseY,
          0,
          B.systemCurrentEJ * hScale,
          `E_sys ${B.systemCurrentEJ.toFixed(0)}J`,
          '#fbbf24',
          '#fef3c7',
        );
      }

      // ─── MODE 4: PENDULUM, PEG & THERMAL/SOUND DAMPING ────────────────
      if (p.mode === 'pendulum_peg') {
        const P = ev.pendulum;
        const pivotWorldY = 3.44;
        const scaleM = 2.65 / Math.max(1.5, p.pendLengthM);
        const pegWorldY = pivotWorldY - p.pendPegDepthRatio * p.pendLengthM * scaleM;

        const hasPeg = p.pendPegDepthRatio > 0.02;
        pegMesh.visible = hasPeg;
        pegBadge.sprite.visible = hasPeg;
        pegMesh.position.set(pendCenterX, pegWorldY, 0);
        pegBadge.sprite.position.set(pendCenterX + 0.68, pegWorldY + 0.06, 0);

        const bobWorldX = pendCenterX + P.bobX * scaleM;
        const bobWorldY = pivotWorldY - (P.pivotY - P.bobY) * scaleM;
        bobGroup.position.set(bobWorldX, bobWorldY, 0);

        // Two-segment cord positioning
        const placeSegment = (mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => {
          const diff = new THREE.Vector3().subVectors(b, a);
          const len = diff.length();
          if (len < 0.01) {
            mesh.visible = false;
            return;
          }
          mesh.visible = true;
          mesh.scale.set(1, len, 1);
          mesh.position.copy(a).addScaledVector(diff, 0.5);
          mesh.quaternion.setFromUnitVectors(UP_VEC, diff.normalize());
        };

        const pivotPos = new THREE.Vector3(pendCenterX, pivotWorldY, 0);
        const pegPos = new THREE.Vector3(pendCenterX, pegWorldY, 0);
        const bobPos = new THREE.Vector3(bobWorldX, bobWorldY, 0);

        if (P.pegEngaged) {
          placeSegment(upperString, pivotPos, pegPos);
          placeSegment(lowerString, pegPos, bobPos);
        } else {
          upperString.visible = false;
          placeSegment(lowerString, pivotPos, bobPos);
        }

        // Reference line at initial release height h0
        const lowestWorldY = pivotWorldY - p.pendLengthM * scaleM;
        const h0WorldY = lowestWorldY + P.initialHeightM * scaleM;
        pendRefLine.visible = p.showReferenceHeight;
        pendRefBadge.sprite.visible = p.showReferenceHeight;
        const pRefPos = pendRefLine.geometry.attributes.position as THREE.BufferAttribute;
        pRefPos.setXYZ(0, pendCenterX - 1.55, h0WorldY, 0);
        pRefPos.setXYZ(1, pendCenterX + 1.55, h0WorldY, 0);
        pRefPos.needsUpdate = true;
        pendRefLine.computeLineDistances();
        updateBadgeRig(
          pendRefBadge,
          `h₀ = ${P.initialHeightM.toFixed(2)} m`,
          '#38bdf8',
          '#bae6fd',
        );
        pendRefBadge.sprite.position.set(pendCenterX - 1.1, h0WorldY + 0.22, 0);

        // Thermal & acoustic dissipation ring glow
        const dampGlow = p.showThermalGlow && p.pendDamping > 0.005;
        soundWaveMat.opacity = dampGlow ? clamp34(0.25 + (P.thermalSoundJ / Math.max(1, P.totalJ)) * 0.6, 0, 0.8) : 0;
        const ringScale = 1 + 0.35 * Math.sin(p.pendPhaseRad * 3);
        soundWaveRing.scale.set(ringScale, ringScale, 1);

        // Tangential velocity vector
        if (p.showVelocityVector && P.speedMs > 0.08) {
          // Derivative of cos(phase) is -sin(phase): positive motion to right when sin(phase) > 0
          const dirSign = Math.sin(p.pendPhaseRad) >= 0 ? 1 : -1;
          const tx = Math.cos(P.angleRad) * dirSign;
          const ty = Math.sin(P.angleRad) * dirSign;
          const vLen = clamp34(P.speedMs * 0.18, 0.24, 1.05);
          setArrowVector(
            pendVelArrow,
            bobPos,
            new THREE.Vector3(tx * vLen, ty * vLen, 0),
            `v=${P.speedMs.toFixed(1)}m/s`,
            '#38bdf8',
            '#bae6fd',
            new THREE.Vector3(0, -0.34, 0),
          );
        } else {
          pendVelArrow.group.visible = false;
        }

        const eMax = Math.max(2, P.totalJ);
        const hScale = 2.45 / eMax;
        updatePillarRig(
          pillar1,
          px[0],
          pillarBaseY,
          0,
          P.kineticJ * hScale,
          `K ${P.kineticJ.toFixed(1)}J`,
          '#38bdf8',
          '#bae6fd',
        );
        updatePillarRig(
          pillar2,
          px[1],
          pillarBaseY,
          0,
          P.ugJ * hScale,
          `U_g ${P.ugJ.toFixed(1)}J`,
          '#10b981',
          '#a7f3d0',
        );
        updatePillarRig(
          pillar3,
          px[2],
          pillarBaseY,
          0,
          P.thermalSoundJ * hScale,
          `Th+Snd ${P.thermalSoundJ.toFixed(1)}J`,
          '#fb923c',
          '#fed7aa',
          P.thermalSoundJ < 0.05,
        );
        updatePillarRig(
          pillar4,
          px[3],
          pillarBaseY,
          0,
          P.totalJ * hScale,
          `E_tot ${P.totalJ.toFixed(1)}J`,
          '#fbbf24',
          '#fef3c7',
        );
      }

      // Guarantee zero overlapping pillar badges across all 4 modes
      resolvePillarBadgeOverlaps([pillar1, pillar2, pillar3, pillar4]);
    };

    // Coalesced software-WebGL render scheduler
    let rafId = 0;
    let renderPending = false;
    let dirtyWhilePending = false;

    const drawFrame = () => {
      renderPending = false;
      updateScene();
      if (latestViewRef.current === '3d') {
        controls.update();
      }
      renderer.render(scene, activeCamera);
      if (dirtyWhilePending) {
        dirtyWhilePending = false;
        requestRender();
      }
    };

    const requestRender = () => {
      if (renderPending) {
        dirtyWhilePending = true;
        return;
      }
      renderPending = true;
      rafId = requestAnimationFrame(drawFrame);
    };

    updateSceneRef.current = requestRender;
    controls.addEventListener('change', requestRender);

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

    // Initial render
    requestRender();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('change', requestRender);
      unregisterSceneCamera();
      controls.dispose();
      floorTex.dispose();
      envTex.dispose();
      pmrem.dispose();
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
      data-testid="conservation34-viewport"
      data-mode={params.mode}
      data-view={viewMode}
      className="h-full w-full cursor-grab active:cursor-grabbing"
    />
  );
};
