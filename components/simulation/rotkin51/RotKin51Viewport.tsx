'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  type RotKin51Evaluation,
  type RotKin51Params,
  clamp51,
} from '@/lib/physics/rotational-kinematics-5-1';

export interface RotKin51ViewportProps {
  params: RotKin51Params;
  evaluation: RotKin51Evaluation;
  viewMode: '3d' | '2d';
}

// ---------------------------------------------------------------------------
// Procedural Canvas Textures (Protractor Face, Planet Grid, Crisp Sprites)
// ---------------------------------------------------------------------------

function createProtractorTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const R = size * 0.46;

  // Radial brushed metallic disk gradient
  const grad = ctx.createRadialGradient(cx, cy, R * 0.08, cx, cy, R);
  grad.addColorStop(0, '#1e293b');
  grad.addColorStop(0.55, '#111c27');
  grad.addColorStop(0.88, '#0b151e');
  grad.addColorStop(1, '#1f3340');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric lathe rings
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
  ctx.lineWidth = 1.5;
  for (let r = 80; r < R; r += 34) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Highlight mid-radius ring & outer measurement ring
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.30)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.55, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(16, 185, 129, 0.48)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.94, 0, Math.PI * 2);
  ctx.stroke();

  // Radial protractor ticks every pi/12 (15 deg)
  for (let i = 0; i < 24; i++) {
    const ang = (i * Math.PI) / 12;
    const isMajor = i % 6 === 0;
    const isMid = i % 3 === 0;
    const rOuter = R * 0.94;
    const rInner = isMajor ? R * 0.78 : isMid ? R * 0.84 : R * 0.89;
    ctx.strokeStyle = isMajor
      ? 'rgba(52, 211, 153, 0.85)'
      : isMid
        ? 'rgba(148, 163, 184, 0.55)'
        : 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = isMajor ? 3.5 : isMid ? 2 : 1.5;
    // Canvas y points downward, so negate sin to match standard CCW math angle
    ctx.beginPath();
    ctx.moveTo(cx + rInner * Math.cos(ang), cy - rInner * Math.sin(ang));
    ctx.lineTo(cx + rOuter * Math.cos(ang), cy - rOuter * Math.sin(ang));
    ctx.stroke();
  }

  // Crisp radian labels at 0, pi/2, pi, 3pi/2
  const labels: Array<{ ang: number; text: string; color: string }> = [
    { ang: 0, text: '0', color: '#34d399' },
    { ang: Math.PI / 2, text: 'π/2', color: '#e2e8f0' },
    { ang: Math.PI, text: 'π', color: '#fbbf24' },
    { ang: (3 * Math.PI) / 2, text: '3π/2', color: '#e2e8f0' },
  ];
  ctx.font = '700 44px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const lbl of labels) {
    const rText = R * 0.67;
    const lx = cx + rText * Math.cos(lbl.ang);
    const ly = cy - rText * Math.sin(lbl.ang);
    ctx.fillStyle = lbl.color;
    ctx.fillText(lbl.text, lx, ly);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createPlanetGridTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0f3a4f');
  bg.addColorStop(0.5, '#0b5d73');
  bg.addColorStop(1, '#0f3a4f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Stylized landmass bands so axial spin is unmistakable
  ctx.fillStyle = '#15803d';
  ctx.beginPath();
  ctx.ellipse(120, 110, 62, 34, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(340, 145, 76, 38, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.ellipse(240, 82, 42, 24, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Meridian & equator lines
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const x = (i / 12) * w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface LabelSpriteHandle {
  sprite: THREE.Sprite;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  lastText: string;
  lastColor: string;
  update: (text: string, color?: string, bg?: string) => void;
}

function createLabelSprite(
  initialText: string,
  color = '#ecfdf5',
  bg = 'rgba(4, 16, 13, 0.88)',
  scaleX = 1.45,
  scaleY = 0.42,
  canvasWidth = 420,
): LabelSpriteHandle {
  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth;
  canvas.height = 104;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleX, scaleY, 1);
  sprite.renderOrder = 20;

  const handle: LabelSpriteHandle = {
    sprite,
    canvas,
    ctx,
    texture,
    lastText: '',
    lastColor: '',
    update(text: string, c = color, b = bg) {
      if (handle.lastText === text && handle.lastColor === c) return;
      handle.lastText = text;
      handle.lastColor = c;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Pill card with crisp border
      const pad = 8;
      const w = canvas.width - pad * 2;
      const h = canvas.height - pad * 2;
      const r = 16;
      ctx.fillStyle = b;
      ctx.beginPath();
      ctx.moveTo(pad + r, pad);
      ctx.lineTo(pad + w - r, pad);
      ctx.quadraticCurveTo(pad + w, pad, pad + w, pad + r);
      ctx.lineTo(pad + w, pad + h - r);
      ctx.quadraticCurveTo(pad + w, pad + h, pad + w - r, pad + h);
      ctx.lineTo(pad + r, pad + h);
      ctx.quadraticCurveTo(pad, pad + h, pad, pad + h - r);
      ctx.lineTo(pad, pad + r);
      ctx.quadraticCurveTo(pad, pad, pad + r, pad);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = c;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Auto-fit font size so text NEVER clips horizontally
      let fontPx = 34;
      ctx.font = `700 ${fontPx}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      const maxTextW = w - 28;
      while (fontPx > 18 && ctx.measureText(text).width > maxTextW) {
        fontPx -= 2;
        ctx.font = `700 ${fontPx}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      }
      ctx.fillStyle = c;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);
      texture.needsUpdate = true;
    },
  };
  handle.update(initialText, color, bg);
  return handle;
}

// ---------------------------------------------------------------------------
// Reusable 3D Arrow Helper (Cylinder Shaft + Cone Tip)
// ---------------------------------------------------------------------------

interface VectorArrow3D {
  group: THREE.Group;
  shaft: THREE.Mesh;
  tip: THREE.Mesh;
  setVector: (origin: THREE.Vector3, dirVec: THREE.Vector3, visible: boolean) => void;
}

function createVectorArrow(colorHex: number, radius = 0.036): VectorArrow3D {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.25,
  });
  const shaftGeo = new THREE.CylinderGeometry(radius, radius, 1, 14);
  shaftGeo.translate(0, 0.5, 0);
  const shaft = new THREE.Mesh(shaftGeo, mat);

  const tipGeo = new THREE.ConeGeometry(radius * 2.5, 0.22, 16);
  tipGeo.translate(0, 0.11, 0);
  const tip = new THREE.Mesh(tipGeo, mat);

  group.add(shaft, tip);
  const up = new THREE.Vector3(0, 1, 0);
  const quat = new THREE.Quaternion();
  const norm = new THREE.Vector3();

  return {
    group,
    shaft,
    tip,
    setVector(origin: THREE.Vector3, dirVec: THREE.Vector3, visible: boolean) {
      const len = dirVec.length();
      if (!visible || len < 0.08) {
        group.visible = false;
        return;
      }
      group.visible = true;
      group.position.copy(origin);
      norm.copy(dirVec).divideScalar(len);
      quat.setFromUnitVectors(up, norm);
      group.quaternion.copy(quat);

      const tipLen = Math.min(0.22, len * 0.4);
      const shaftLen = Math.max(0.02, len - tipLen);
      shaft.scale.set(1, shaftLen, 1);
      tip.position.set(0, shaftLen, 0);
      tip.scale.set(1, tipLen / 0.22, 1);
    },
  };
}

// ---------------------------------------------------------------------------
// Curved CW / CCW Rim Indicator Arc (No Right-Hand-Rule Axial Arrows!)
// ---------------------------------------------------------------------------

interface CurvedHaloArc {
  group: THREE.Group;
  line: THREE.Line;
  cone: THREE.Mesh;
  setArc: (
    radius: number,
    startAng: number,
    sweepAng: number,
    zOffset: number,
    visible: boolean,
  ) => void;
}

function createCurvedHaloArc(colorHex: number): CurvedHaloArc {
  const group = new THREE.Group();
  const segments = 32;
  const positions = new Float32Array((segments + 1) * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const lineMat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.92,
  });
  const line = new THREE.Line(geo, lineMat);

  const coneGeo = new THREE.ConeGeometry(0.075, 0.21, 14);
  const coneMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  const cone = new THREE.Mesh(coneGeo, coneMat);
  group.add(line, cone);

  const up = new THREE.Vector3(0, 1, 0);
  const tang = new THREE.Vector3();
  const quat = new THREE.Quaternion();

  return {
    group,
    line,
    cone,
    setArc(radius, startAng, sweepAng, zOffset, visible) {
      if (!visible || Math.abs(sweepAng) < 0.06) {
        group.visible = false;
        return;
      }
      group.visible = true;
      const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i <= segments; i++) {
        const u = i / segments;
        const a = startAng + sweepAng * u;
        posAttr.setXYZ(i, radius * Math.cos(a), radius * Math.sin(a), zOffset);
      }
      posAttr.needsUpdate = true;

      const endAng = startAng + sweepAng;
      cone.position.set(radius * Math.cos(endAng), radius * Math.sin(endAng), zOffset);
      const dirSign = sweepAng >= 0 ? 1 : -1;
      tang.set(-Math.sin(endAng) * dirSign, Math.cos(endAng) * dirSign, 0).normalize();
      quat.setFromUnitVectors(up, tang);
      cone.quaternion.copy(quat);
    },
  };
}

// ---------------------------------------------------------------------------
// Dynamic Sweeping Angular Displacement Sector Mesh (Δθ Fan)
// ---------------------------------------------------------------------------

interface SectorFanHandle {
  mesh: THREE.Mesh;
  rimLine: THREE.Line;
  update: (
    theta0Phys: number,
    deltaThetaPhys: number,
    radius: number,
    zOffset: number,
    colorHex: number,
    visible: boolean,
  ) => void;
}

function createSectorFan(): SectorFanHandle {
  const segs = 48;
  const verts = new Float32Array(segs * 3 * 3);
  const fanGeo = new THREE.BufferGeometry();
  fanGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  const fanMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(fanGeo, fanMat);

  const rimPositions = new Float32Array((segs + 1) * 3);
  const rimGeo = new THREE.BufferGeometry();
  rimGeo.setAttribute('position', new THREE.BufferAttribute(rimPositions, 3));
  const rimMat = new THREE.LineBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.9,
  });
  const rimLine = new THREE.Line(rimGeo, rimMat);

  return {
    mesh,
    rimLine,
    update(theta0Phys, deltaThetaPhys, radius, zOffset, colorHex, visible) {
      if (!visible || Math.abs(deltaThetaPhys) < 0.02) {
        mesh.visible = false;
        rimLine.visible = false;
        return;
      }
      mesh.visible = true;
      rimLine.visible = true;
      fanMat.color.setHex(colorHex);
      rimMat.color.setHex(colorHex);

      // Show up to 1 full revolution cleanly as a translucent swept fan
      const clampedSweep = clamp51(deltaThetaPhys, -Math.PI * 1.98, Math.PI * 1.98);
      const posAttr = fanGeo.getAttribute('position') as THREE.BufferAttribute;
      const rimAttr = rimGeo.getAttribute('position') as THREE.BufferAttribute;

      for (let i = 0; i < segs; i++) {
        const a0 = theta0Phys + (clampedSweep * i) / segs;
        const a1 = theta0Phys + (clampedSweep * (i + 1)) / segs;
        const idx = i * 3;
        posAttr.setXYZ(idx, 0, 0, zOffset);
        posAttr.setXYZ(idx + 1, radius * Math.cos(a0), radius * Math.sin(a0), zOffset);
        posAttr.setXYZ(idx + 2, radius * Math.cos(a1), radius * Math.sin(a1), zOffset);
      }
      for (let i = 0; i <= segs; i++) {
        const a = theta0Phys + (clampedSweep * i) / segs;
        rimAttr.setXYZ(i, radius * Math.cos(a), radius * Math.sin(a), zOffset + 0.005);
      }
      posAttr.needsUpdate = true;
      rimAttr.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------------------
// Main Viewport Component
// ---------------------------------------------------------------------------

export function RotKin51Viewport({
  params,
  evaluation,
  viewMode,
}: RotKin51ViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const latestPropsRef = useRef({ params, evaluation, viewMode });
  const requestRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    latestPropsRef.current = { params, evaluation, viewMode };
    requestRenderRef.current?.();
  }, [params, evaluation, viewMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    // Detect software WebGL (SwiftShader/llvmpipe) to keep frame rate crisp
    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (gl) {
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        const rend = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
        if (/swiftshader|llvmpipe|software/i.test(rend)) {
          isSoftwareGl = true;
        }
      }
    } catch {
      // Ignore WebGL probe failures
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040c0a');

    // PBR Environment reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    // Cameras
    const aspect = width / height;
    const perspCam = new THREE.PerspectiveCamera(36, aspect, 0.1, 100);
    perspCam.position.set(0.25, 0.45, 10.6);

    const orthoFrustumH = 7.6;
    const orthoCam = new THREE.OrthographicCamera(
      (-orthoFrustumH * aspect) / 2,
      (orthoFrustumH * aspect) / 2,
      orthoFrustumH / 2,
      -orthoFrustumH / 2,
      0.1,
      100,
    );
    orthoCam.position.set(0, 0, 12);
    orthoCam.lookAt(0, 0, 0);

    const controls = new OrbitControls(perspCam, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.8;
    controls.maxDistance = 17.5;
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.target.set(0, -0.05, 0);

    // Lighting
    const hemi = new THREE.HemisphereLight(0xd1fae5, 0x061310, 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xf8fafc, 1.55);
    keyLight.position.set(4.5, 6.5, 7.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x34d399, 0.85);
    rimLight.position.set(-5.0, 2.5, -4.0);
    scene.add(rimLight);

    // Subtle dark laboratory grid backdrop
    const labFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 18),
      new THREE.MeshStandardMaterial({
        color: 0x05110e,
        roughness: 0.88,
        metalness: 0.15,
      }),
    );
    labFloor.rotation.x = -Math.PI / 2;
    labFloor.position.set(0, -2.95, 0);
    labFloor.receiveShadow = true;
    scene.add(labFloor);

    const gridHelper = new THREE.GridHelper(18, 24, 0x10b981, 0x0b2620);
    gridHelper.position.set(0, -2.94, 0);
    (gridHelper.material as THREE.Material).transparent = true;
    (gridHelper.material as THREE.Material).opacity = 0.25;
    scene.add(gridHelper);

    // =======================================================================
    // ASSEMBLY 1: PRECISION 3D ROTARY FLYWHEEL RIG (Modes 1, 2, 3)
    // =======================================================================
    const wheelRoot = new THREE.Group();
    scene.add(wheelRoot);

    const darkSteelMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.42,
      metalness: 0.78,
    });
    const brushedSteelMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.32,
      metalness: 0.86,
    });
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.36,
      metalness: 0.82,
    });

    // Pedestal base & A-frame stanchion mounted behind wheel
    const pedestalGroup = new THREE.Group();
    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.22, 1.35), darkSteelMat);
    basePlate.position.set(0, -2.35, -0.45);
    basePlate.castShadow = true;
    basePlate.receiveShadow = true;
    pedestalGroup.add(basePlate);

    const legGeo = new THREE.BoxGeometry(0.18, 2.45, 0.22);
    const leftLeg = new THREE.Mesh(legGeo, darkSteelMat);
    leftLeg.position.set(-0.56, -1.16, -0.58);
    leftLeg.rotation.z = -0.22;
    const rightLeg = new THREE.Mesh(legGeo, darkSteelMat);
    rightLeg.position.set(0.56, -1.16, -0.58);
    rightLeg.rotation.z = 0.22;
    pedestalGroup.add(leftLeg, rightLeg);

    // Rear bearing housing + steel axle shaft
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.48, 24), darkSteelMat);
    housing.rotation.x = Math.PI / 2;
    housing.position.set(0, 0, -0.46);
    pedestalGroup.add(housing);

    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.15, 20), brushedSteelMat);
    axle.rotation.x = Math.PI / 2;
    axle.position.set(0, 0, -0.1);
    pedestalGroup.add(axle);
    wheelRoot.add(pedestalGroup);

    // Keep bronze thrust bearing & hex nut always visible on wheel center (even in Mode 2)
    const bearingCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 24), bronzeMat);
    bearingCollar.rotation.x = Math.PI / 2;
    bearingCollar.position.set(0, 0, 0.24);
    wheelRoot.add(bearingCollar);

    const hexNut = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 6), brushedSteelMat);
    hexNut.rotation.x = Math.PI / 2;
    hexNut.position.set(0, 0, 0.36);
    wheelRoot.add(hexNut);

    // Static protractor bezel behind the rotating rotor (CircleGeometry has exact standard UV: 0 at 3 o'clock, π/2 at 12 o'clock)
    const protractorTex = createProtractorTexture();
    const backDialBody = new THREE.Mesh(
      new THREE.CylinderGeometry(1.76, 1.76, 0.06, 64),
      darkSteelMat,
    );
    backDialBody.rotation.x = Math.PI / 2;
    backDialBody.position.set(0, 0, -0.14);
    wheelRoot.add(backDialBody);

    const backDialFace = new THREE.Mesh(
      new THREE.CircleGeometry(1.75, 64),
      new THREE.MeshStandardMaterial({
        map: protractorTex,
        roughness: 0.45,
        metalness: 0.3,
      }),
    );
    backDialFace.position.set(0, 0, -0.105);
    wheelRoot.add(backDialFace);

    // Rotating flywheel rotor group (rotates around +Z by thetaPhysCCW)
    const rotorGroup = new THREE.Group();
    wheelRoot.add(rotorGroup);

    const outerRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.56, 0.11, 18, 64),
      brushedSteelMat,
    );
    outerRim.castShadow = true;
    rotorGroup.add(outerRim);

    const innerRimAccent = new THREE.Mesh(
      new THREE.TorusGeometry(1.45, 0.025, 12, 64),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.35,
        roughness: 0.3,
        metalness: 0.5,
      }),
    );
    innerRimAccent.position.z = 0.09;
    rotorGroup.add(innerRimAccent);

    // Translucent precision rotor web disk
    const rotorDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(1.48, 1.48, 0.06, 48),
      new THREE.MeshStandardMaterial({
        color: 0x0f2420,
        roughness: 0.5,
        metalness: 0.65,
        transparent: true,
        opacity: 0.56,
      }),
    );
    rotorDisk.rotation.x = Math.PI / 2;
    rotorGroup.add(rotorDisk);

    // 4 machined radial spokes (Primary spoke along +X at angle 0 highlighted emerald)
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      const isPrimary = i === 0;
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(1.46, isPrimary ? 0.11 : 0.075, 0.09),
        isPrimary
          ? new THREE.MeshStandardMaterial({
              color: 0x10b981,
              emissive: 0x047857,
              emissiveIntensity: 0.32,
              roughness: 0.32,
              metalness: 0.55,
            })
          : darkSteelMat,
      );
      spoke.position.set(0.73 * Math.cos(ang), 0.73 * Math.sin(ang), 0.03);
      spoke.rotation.z = ang;
      rotorGroup.add(spoke);
    }

    // Center rotor hub
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.16, 28), darkSteelMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.z = 0.06;
    rotorGroup.add(hub);

    // Fixed θ0 Reference Baseline Ray
    const refRayGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0.14),
      new THREE.Vector3(1.88, 0, 0.14),
    ]);
    const refRayMat = new THREE.LineDashedMaterial({
      color: 0x94a3b8,
      dashSize: 0.1,
      gapSize: 0.06,
      transparent: true,
      opacity: 0.75,
    });
    const refRayLine = new THREE.Line(refRayGeo, refRayMat);
    refRayLine.computeLineDistances();
    wheelRoot.add(refRayLine);

    // Sweeping Δθ Angular Displacement Sector
    const sectorFan = createSectorFan();
    wheelRoot.add(sectorFan.mesh, sectorFan.rimLine);

    // Rigid-body probe spheres A (emerald rim), B (sky mid), C (amber opposite rim)
    const makeProbe = (colorHex: number) => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.105, 20, 20),
        new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 0.45,
          roughness: 0.25,
          metalness: 0.3,
        }),
      );
      return m;
    };
    const probeA = makeProbe(0x10b981);
    const probeB = makeProbe(0x38bdf8);
    const probeC = makeProbe(0xf59e0b);
    wheelRoot.add(probeA, probeB, probeC);

    // Tangential velocity arrows for points A, B, C (EK 5.1.A.1.i)
    const arrowVA = createVectorArrow(0x34d399, 0.032);
    const arrowVB = createVectorArrow(0x38bdf8, 0.028);
    const arrowVC = createVectorArrow(0xfbbf24, 0.032);
    wheelRoot.add(arrowVA.group, arrowVB.group, arrowVC.group);

    // Curved CW / CCW Halo Arcs (strictly adhering to CED Boundary Statement)
    const omegaArc = createCurvedHaloArc(0x38bdf8);
    const alphaArc = createCurvedHaloArc(0xf59e0b);
    wheelRoot.add(omegaArc.group, alphaArc.group);

    // Crisp 3D sprite labels on the wheel
    const labelA = createLabelSprite('A (Rim)', '#34d399', 'rgba(4,16,13,0.88)', 0.92, 0.28);
    const labelB = createLabelSprite('B (Mid)', '#38bdf8', 'rgba(4,16,13,0.88)', 0.92, 0.28);
    const labelC = createLabelSprite('C (Opp)', '#fbbf24', 'rgba(4,16,13,0.88)', 0.92, 0.28);
    const labelOmega = createLabelSprite('ω CCW', '#38bdf8', 'rgba(4,16,13,0.9)', 1.25, 0.34);
    const labelAlpha = createLabelSprite('α CCW', '#fbbf24', 'rgba(4,16,13,0.9)', 1.25, 0.34);
    const labelSign = createLabelSprite('+ CCW', '#a7f3d0', 'rgba(4,16,13,0.86)', 1.1, 0.3);
    wheelRoot.add(
      labelA.sprite,
      labelB.sprite,
      labelC.sprite,
      labelOmega.sprite,
      labelAlpha.sprite,
      labelSign.sprite,
    );

    // =======================================================================
    // ASSEMBLY 2: 1D LINEAR ANALOGY COMPANION TRACK (Mode 2: constant_alpha)
    // =======================================================================
    const linearTrackRoot = new THREE.Group();
    linearTrackRoot.position.set(0, -1.96, 0.2);
    scene.add(linearTrackRoot);

    const trackRail = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.14, 0.42), darkSteelMat);
    linearTrackRoot.add(trackRail);

    const railHighlight = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 0.025, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.4 }),
    );
    railHighlight.position.set(0, 0.075, 0.19);
    linearTrackRoot.add(railHighlight);

    // End bumpers comfortably inside open canvas between floating docks
    const bumperGeo = new THREE.BoxGeometry(0.14, 0.34, 0.46);
    const leftBumper = new THREE.Mesh(bumperGeo, bronzeMat);
    leftBumper.position.set(-2.3, 0.1, 0);
    const rightBumper = new THREE.Mesh(bumperGeo, bronzeMat);
    rightBumper.position.set(2.3, 0.1, 0);
    linearTrackRoot.add(leftBumper, rightBumper);

    // Track tick marks
    for (let i = -5; i <= 5; i++) {
      const tick = new THREE.Mesh(
        new THREE.BoxGeometry(0.025, 0.06, 0.02),
        i === 0 ? bronzeMat : brushedSteelMat,
      );
      tick.position.set(i * 0.4, 0.09, 0.22);
      linearTrackRoot.add(tick);
    }

    // Glider cart moving in lockstep with x ↔ θ
    const cartGroup = new THREE.Group();
    const cartBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.24, 0.34),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        roughness: 0.35,
        metalness: 0.45,
      }),
    );
    cartBody.position.y = 0.23;
    const cartCap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.26), darkSteelMat);
    cartCap.position.y = 0.38;
    cartGroup.add(cartBody, cartCap);
    linearTrackRoot.add(cartGroup);

    const cartVelArrow = createVectorArrow(0x38bdf8, 0.028);
    const cartAccArrow = createVectorArrow(0xfbbf24, 0.024);
    linearTrackRoot.add(cartVelArrow.group, cartAccArrow.group);

    const trackLabel = createLabelSprite(
      '1D Analogy: x=0.0m · v=0.0 · a=0.0',
      '#a7f3d0',
      'rgba(4,16,13,0.92)',
      3.15,
      0.36,
      680,
    );
    trackLabel.sprite.position.set(0, -0.44, 0.2);
    linearTrackRoot.add(trackLabel.sprite);

    // =======================================================================
    // ASSEMBLY 3: EARTH–SUN ORBITAL ORRERY RIG (Mode 4: earth_sun_model)
    // =======================================================================
    const orbitalRoot = new THREE.Group();
    scene.add(orbitalRoot);

    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.54, 28, 28),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.9,
        roughness: 0.25,
      }),
    );
    const sunCorona = new THREE.Mesh(
      new THREE.SphereGeometry(0.72, 24, 24),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.18,
      }),
    );
    orbitalRoot.add(sunMesh, sunCorona);

    // Dynamic orbital path ring
    const orbitSegs = 96;
    const orbitPts = new Float32Array((orbitSegs + 1) * 3);
    const orbitGeo = new THREE.BufferGeometry();
    orbitGeo.setAttribute('position', new THREE.BufferAttribute(orbitPts, 3));
    const orbitRingLine = new THREE.Line(
      orbitGeo,
      new THREE.LineBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.55,
      }),
    );
    orbitalRoot.add(orbitRingLine);

    // Planet assembly (rotates around its own Z spin axis)
    const planetCarrier = new THREE.Group();
    const planetSpinGroup = new THREE.Group();
    const planetTex = createPlanetGridTexture();
    const planetSphere = new THREE.Mesh(
      new THREE.SphereGeometry(1, 28, 28),
      new THREE.MeshStandardMaterial({
        map: planetTex,
        roughness: 0.45,
        metalness: 0.15,
      }),
    );
    // Rotate sphere so grid equator lies in XY plane (spinning about Z axis)
    planetSphere.rotation.x = Math.PI / 2;
    planetSpinGroup.add(planetSphere);

    // Bright equatorial marker pin & rim point P
    const rimPointP = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.7,
      }),
    );
    rimPointP.position.set(1.06, 0, 0);
    planetSpinGroup.add(rimPointP);

    const spinSpoke = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.08, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.4 }),
    );
    spinSpoke.position.set(0.53, 0, 0.05);
    planetSpinGroup.add(spinSpoke);

    planetCarrier.add(planetSpinGroup);

    // Center-of-mass emerald beacon ring
    const comRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.035, 12, 32),
      new THREE.MeshBasicMaterial({ color: 0x34d399 }),
    );
    comRing.position.z = 0.05;
    planetCarrier.add(comRing);
    orbitalRoot.add(planetCarrier);

    // Orbital COM velocity vs Rim Point P total velocity arrows
    const arrowVCom = createVectorArrow(0x34d399, 0.036);
    const arrowVRim = createVectorArrow(0xfbbf24, 0.032);
    orbitalRoot.add(arrowVCom.group, arrowVRim.group);

    const sunLabel = createLabelSprite('Sun (Axis)', '#fde68a', 'rgba(4,16,13,0.88)', 1.2, 0.32);
    sunLabel.sprite.position.set(0, -0.82, 0.3);
    const comLabel = createLabelSprite('COM v_cm', '#34d399', 'rgba(4,16,13,0.92)', 1.32, 0.32, 420);
    const rimLabel = createLabelSprite('Rim P', '#fbbf24', 'rgba(4,16,13,0.92)', 1.48, 0.32, 460);
    const verdictLabel = createLabelSprite(
      'Object Model Valid',
      '#34d399',
      'rgba(4,16,13,0.92)',
      3.0,
      0.36,
      640,
    );
    verdictLabel.sprite.position.set(0, -2.35, 0.3);
    orbitalRoot.add(sunLabel.sprite, comLabel.sprite, rimLabel.sprite, verdictLabel.sprite);

    // =======================================================================
    // Scene Sync Function
    // =======================================================================
    let lastMode: string | null = null;
    let lastView: '3d' | '2d' | null = null;

    const syncScene = () => {
      const { params: p, evaluation: ev, viewMode: vm } = latestPropsRef.current;
      const isOrbital = p.mode === 'earth_sun_model';
      const isConstAlpha = p.mode === 'constant_alpha';

      wheelRoot.visible = !isOrbital;
      linearTrackRoot.visible = isConstAlpha;
      orbitalRoot.visible = isOrbital;
      pedestalGroup.visible = !isConstAlpha; // keep space spotless for linear track beneath wheel

      // Adjust camera neatly on mode / view switch so nothing clips under top badge or side docks
      if (lastMode !== p.mode || lastView !== vm) {
        lastMode = p.mode;
        lastView = vm;
        if (vm === '3d') {
          if (isOrbital) {
            perspCam.position.set(0, -1.65, 10.6);
            controls.target.set(0, -0.1, 0);
          } else if (isConstAlpha) {
            perspCam.position.set(0.2, 0.35, 11.2);
            controls.target.set(0, -0.22, 0);
          } else {
            perspCam.position.set(0.25, 0.45, 10.4);
            controls.target.set(0, -0.05, 0);
          }
          controls.update();
        }
      }

      // -------------------------------------------------------------------
      // Update Rotary Flywheel (Modes 1, 2, 3)
      // -------------------------------------------------------------------
      if (!isOrbital) {
        const k = ev.kin;
        wheelRoot.position.y = isConstAlpha ? 0.65 : 0.02;

        // Rotate rotor cleanly by physical CCW angle
        rotorGroup.rotation.z = k.thetaPhysCCWRad;

        // Update reference θ0 ray
        refRayLine.rotation.z = k.theta0PhysCCWRad;

        // Update Δθ sweeping sector
        const sectorColor =
          k.dispDir === 'CCW' ? 0x10b981 : k.dispDir === 'CW' ? 0xf59e0b : 0x64748b;
        sectorFan.update(
          k.theta0PhysCCWRad,
          k.thetaPhysCCWRad - k.theta0PhysCCWRad,
          1.42,
          0.11,
          sectorColor,
          p.showArcSector,
        );

        // Update probes A, B, C and their tangential velocity arrows (EK 5.1.A.1.i)
        const [ptA, ptB, ptC] = k.points;
        const rScale = 1.45 / Math.max(1.45, p.radiusAM);
        const posA = new THREE.Vector3(ptA.xM * rScale, ptA.yM * rScale, 0.18);
        const posB = new THREE.Vector3(ptB.xM * rScale, ptB.yM * rScale, 0.18);
        const posC = new THREE.Vector3(ptC.xM * rScale, ptC.yM * rScale, 0.18);

        probeA.position.copy(posA);
        probeB.position.copy(posB);
        probeC.position.copy(posC);

        // Scale tangential velocity vectors nicely (cap max length so they stay framed)
        const vVisScale = 0.22;
        const clampVec = (vx: number, vy: number) => {
          const v = new THREE.Vector3(vx * vVisScale, vy * vVisScale, 0);
          if (v.length() > 1.38) v.setLength(1.38);
          return v;
        };
        const vecA = clampVec(ptA.vxMs, ptA.vyMs);
        const vecB = clampVec(ptB.vxMs, ptB.vyMs);
        const vecC = clampVec(ptC.vxMs, ptC.vyMs);

        arrowVA.setVector(posA, vecA, p.showTangentialVectors);
        arrowVB.setVector(posB, vecB, p.showTangentialVectors);
        arrowVC.setVector(posC, vecC, p.showTangentialVectors);

        // Offset labels outward slightly so they never overlap wheel rim
        const placeLabel = (
          lbl: LabelSpriteHandle,
          pos: THREE.Vector3,
          radialBoost: number,
          text: string,
        ) => {
          const r = Math.hypot(pos.x, pos.y) || 1;
          lbl.sprite.position.set(
            pos.x + (pos.x / r) * radialBoost,
            pos.y + (pos.y / r) * radialBoost,
            0.34,
          );
          lbl.update(text);
        };
        placeLabel(labelA, posA, 0.36, `A (${ptA.speedMs.toFixed(1)} m/s)`);
        placeLabel(labelB, posB, -0.34, `B (${ptB.speedMs.toFixed(1)})`);
        placeLabel(labelC, posC, 0.36, `C (${ptC.speedMs.toFixed(1)} m/s)`);

        // Curved CW / CCW halo arcs (ω inner halo, α outer halo)
        const wMag = Math.abs(k.omegaPhysCCWRadS);
        const wSweep = clamp51(wMag * 0.22, 0.22, 1.3) * Math.sign(k.omegaPhysCCWRadS || 1);
        const wStart = Math.PI * 0.5 - wSweep * 0.5;
        omegaArc.setArc(1.86, wStart, wSweep, 0.16, p.showCwCcwGuides && wMag > 0.04);

        const aMag = Math.abs(k.alphaPhysCCWRadS2);
        const aSweep = clamp51(aMag * 0.32, 0.22, 1.2) * Math.sign(k.alphaPhysCCWRadS2 || 1);
        const aStart = -Math.PI * 0.5 - aSweep * 0.5;
        alphaArc.setArc(2.0, aStart, aSweep, 0.16, p.showCwCcwGuides && aMag > 0.04);

        labelOmega.sprite.visible = p.showCwCcwGuides;
        labelOmega.sprite.position.set(isConstAlpha ? 1.82 : 0, isConstAlpha ? 1.62 : 2.15, 0.28);
        labelOmega.update(
          `ω: ${k.velDir}`,
          k.velDir === 'AT REST' ? '#94a3b8' : '#38bdf8',
        );

        labelAlpha.sprite.visible = p.showCwCcwGuides && !isConstAlpha;
        labelAlpha.sprite.position.set(0, -2.22, 0.28);
        labelAlpha.update(
          `α: ${k.accDir}`,
          k.accDir === 'ZERO' ? '#94a3b8' : '#fbbf24',
        );

        // Sign convention guide positioned cleanly beside the wheel (clear of left dock)
        labelSign.sprite.visible = p.showCwCcwGuides;
        labelSign.sprite.position.set(-1.82, 1.84, 0.28);
        labelSign.update(
          p.signConvention === 'ccw_pos' ? '+ = CCW' : '+ = CW',
          p.signConvention === 'ccw_pos' ? '#34d399' : '#fbbf24',
        );

        // Update 1D Linear Analogy companion track (Mode 2)
        if (isConstAlpha) {
          // Map θ smoothly into [-1.85, +1.85] so cart never leaves rail
          const cartX = clamp51(k.linearXM * 0.16, -1.85, 1.85);
          cartGroup.position.x = cartX;

          const vLen = clamp51(k.linearVMs * 0.2, -1.15, 1.15);
          cartVelArrow.setVector(
            new THREE.Vector3(cartX, 0.54, 0.06),
            new THREE.Vector3(vLen, 0, 0),
            Math.abs(vLen) > 0.08,
          );
          const aLen = clamp51(k.linearAMs2 * 0.32, -0.95, 0.95);
          cartAccArrow.setVector(
            new THREE.Vector3(cartX, 0.74, 0.06),
            new THREE.Vector3(aLen, 0, 0),
            Math.abs(aLen) > 0.08,
          );
          trackLabel.update(
            `1D Analogy: x=${k.linearXM.toFixed(1)}m · v=${k.linearVMs.toFixed(1)} m/s · a=${k.linearAMs2.toFixed(1)} m/s²`,
          );
        }
      }

      // -------------------------------------------------------------------
      // Update Earth–Sun Orbital Orrery (Mode 4: EK 5.1.A.1.iii)
      // -------------------------------------------------------------------
      if (isOrbital) {
        const o = ev.orbital;
        // Visual orbit radius kept centered cleanly; body radius shrinks visibly as R/r grows
        const visOrbitR = 1.9;
        const visBodyR = clamp51(1.85 / Math.sqrt(o.orbitRadiusRatio), 0.18, 0.58);

        const orbAttr = orbitGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i <= orbitSegs; i++) {
          const ang = (i / orbitSegs) * Math.PI * 2;
          orbAttr.setXYZ(i, visOrbitR * Math.cos(ang), visOrbitR * Math.sin(ang), 0);
        }
        orbAttr.needsUpdate = true;

        const px = visOrbitR * Math.cos(o.orbitAngleRad);
        const py = visOrbitR * Math.sin(o.orbitAngleRad);
        planetCarrier.position.set(px, py, 0);
        planetSpinGroup.scale.setScalar(visBodyR);
        planetSpinGroup.rotation.z = o.spinAngleRad;

        // Tangent direction of COM orbital velocity
        const signDir = p.signConvention === 'ccw_pos' ? 1 : -1;
        const orbDir = Math.sign(p.orbitOmegaRadS || 1) * signDir;
        const vComDirX = -Math.sin(o.orbitAngleRad) * orbDir;
        const vComDirY = Math.cos(o.orbitAngleRad) * orbDir;

        const vComVisLen = 1.05;
        const vComVec = new THREE.Vector3(vComDirX * vComVisLen, vComDirY * vComVisLen, 0);

        // Rim point P velocity = v_cm + v_spin (scaled accurately by v_spin / v_cm)
        const spinDir = Math.sign(p.spinOmegaRadS || 1) * signDir;
        const spinTangX = -Math.sin(o.spinAngleRad) * spinDir;
        const spinTangY = Math.cos(o.spinAngleRad) * spinDir;
        const ratioVis = clamp51(o.speedRatioSpinToOrbit, 0, 1.15);
        const vRimVec = new THREE.Vector3(
          vComVec.x + spinTangX * vComVisLen * ratioVis,
          vComVec.y + spinTangY * vComVisLen * ratioVis,
          0,
        );
        if (vRimVec.length() > 1.35) vRimVec.setLength(1.35);

        const rimWorldPos = new THREE.Vector3(
          px + visBodyR * 1.05 * Math.cos(o.spinAngleRad),
          py + visBodyR * 1.05 * Math.sin(o.spinAngleRad),
          0.08,
        );

        arrowVCom.setVector(new THREE.Vector3(px, py, 0.1), vComVec, p.showTangentialVectors);
        arrowVRim.setVector(rimWorldPos, vRimVec, p.showTangentialVectors);

        // Separate COM and Rim labels radially (outward vs inward) so they NEVER overlap!
        const radX = Math.cos(o.orbitAngleRad);
        const radY = Math.sin(o.orbitAngleRad);
        comLabel.sprite.position.set(px + radX * 0.72, py + radY * 0.72, 0.34);
        comLabel.update(`v_cm (${o.vComSpeed.toFixed(1)})`);

        rimLabel.sprite.position.set(px - radX * 0.68, py - radY * 0.68, 0.34);
        rimLabel.update(`Rim P (Δφ≤${o.directionDeviationDeg.toFixed(0)}°)`);

        verdictLabel.update(
          o.objectModelValid
            ? `R/r = ${o.orbitRadiusRatio.toFixed(0)}× · Object Model Valid (5.1.A.1.iii)`
            : `R/r = ${o.orbitRadiusRatio.toFixed(0)}× · Rigid System Required (5.1.A.1.i)`,
          o.objectModelValid ? '#34d399' : '#fbbf24',
        );
      }
    };

    // Paced render loop (CRITICAL: scheduled=false, dirty=false initially!)
    let disposed = false;
    let rafId = 0;
    let scheduled = false;
    let dirty = false;
    let interactionActive = false;

    const drawFrame = () => {
      scheduled = false;
      if (disposed) return;
      dirty = false;
      syncScene();
      const activeCam = latestPropsRef.current.viewMode === '2d' ? orthoCam : perspCam;
      if (latestPropsRef.current.viewMode === '3d') {
        controls.update();
      }
      renderer.render(scene, activeCam);
      if (dirty || interactionActive) {
        scheduleRender();
      }
    };

    const scheduleRender = () => {
      dirty = true;
      if (scheduled || disposed) return;
      scheduled = true;
      rafId = window.requestAnimationFrame(drawFrame);
    };

    requestRenderRef.current = scheduleRender;

    controls.addEventListener('start', () => {
      interactionActive = true;
      scheduleRender();
    });
    controls.addEventListener('change', () => {
      scheduleRender();
    });
    controls.addEventListener('end', () => {
      interactionActive = false;
      scheduleRender();
    });

    // Resize observer
    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      const asp = w / h;
      perspCam.aspect = asp;
      perspCam.updateProjectionMatrix();
      orthoCam.left = (-orthoFrustumH * asp) / 2;
      orthoCam.right = (orthoFrustumH * asp) / 2;
      orthoCam.top = orthoFrustumH / 2;
      orthoCam.bottom = -orthoFrustumH / 2;
      orthoCam.updateProjectionMatrix();
      renderer.setSize(w, h);
      scheduleRender();
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // Trigger initial render cleanly
    scheduleRender();

    return () => {
      disposed = true;
      requestRenderRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      unregisterSceneCamera();
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      protractorTex.dispose();
      planetTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="rotkin51-viewport"
      className="w-full h-full cursor-grab active:cursor-grabbing"
    />
  );
}
