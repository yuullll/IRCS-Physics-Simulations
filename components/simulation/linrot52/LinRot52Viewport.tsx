'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import {
  type LinRot52Evaluation,
  type LinRot52Params,
  type PointLinearState52,
} from '@/lib/physics/linear-rotational-5-2';

export interface LinRot52ViewportProps {
  params: LinRot52Params;
  evaluation: LinRot52Evaluation;
  viewMode: '3d' | '2d';
}

interface VectorArrow3D {
  group: THREE.Group;
  shaft: THREE.Mesh;
  head: THREE.Mesh;
  shaftMat: THREE.MeshStandardMaterial;
  headMat: THREE.MeshStandardMaterial;
}

function createVectorArrow3D(colorHex: number): VectorArrow3D {
  const group = new THREE.Group();
  const shaftGeom = new THREE.CylinderGeometry(0.036, 0.036, 1, 14);
  shaftGeom.translate(0, 0.5, 0);
  const shaftMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.25,
  });
  const shaft = new THREE.Mesh(shaftGeom, shaftMat);

  const headGeom = new THREE.ConeGeometry(0.095, 0.24, 16);
  headGeom.translate(0, 0.12, 0);
  const headMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.55,
    roughness: 0.3,
    metalness: 0.2,
  });
  const head = new THREE.Mesh(headGeom, headMat);

  group.add(shaft);
  group.add(head);
  return { group, shaft, head, shaftMat, headMat };
}

function updateVectorArrow3D(
  arrow: VectorArrow3D,
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  minLen = 0.05,
): void {
  const len = Math.hypot(dx, dy);
  if (len < minLen) {
    arrow.group.visible = false;
    return;
  }
  arrow.group.visible = true;
  arrow.group.position.set(ox, oy, oz);
  const angle = Math.atan2(dy, dx) - Math.PI / 2;
  arrow.group.rotation.set(0, 0, angle);

  const headLen = Math.min(0.24, len * 0.42);
  const shaftLen = Math.max(0.01, len - headLen);
  arrow.shaft.scale.set(1, shaftLen, 1);
  arrow.head.position.set(0, shaftLen, 0);
  arrow.head.scale.set(1, headLen / 0.24, 1);
}

function createLabelSprite(
  initialText: string,
  color = '#ecfdf5',
  bg = 'rgba(4, 16, 13, 0.88)',
  border = 'rgba(52, 211, 153, 0.48)',
  canvasWidth = 480,
): {
  sprite: THREE.Sprite;
  update: (text: string, newColor?: string) => void;
  dispose: () => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth;
  canvas.height = 92;
  const ctx = canvas.getContext('2d');

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.colorSpace = THREE.SRGBColorSpace;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.renderOrder = 25;

  let lastText = '';
  let lastColor = color;

  const draw = (text: string, textColor = color) => {
    if (!ctx) return;
    if (text === lastText && textColor === lastColor) return;
    lastText = text;
    lastColor = textColor;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Auto-fit font so sprite text never clips horizontally
    let fontSize = 31;
    ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    while (ctx.measureText(text).width > w - 36 && fontSize > 16) {
      fontSize -= 2;
      ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    }

    const metrics = ctx.measureText(text);
    const pillW = Math.min(w - 10, Math.max(124, metrics.width + 38));
    const pillH = 62;
    const x0 = (w - pillW) / 2;
    const y0 = (h - pillH) / 2;
    const rad = 14;

    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(x0, y0, pillW, pillH, rad);
    ctx.fill();

    ctx.strokeStyle = border;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 1);

    texture.needsUpdate = true;
  };

  draw(initialText, color);
  const aspect = canvasWidth / 92;
  sprite.scale.set(0.41 * aspect, 0.41, 1);

  return {
    sprite,
    update: draw,
    dispose: () => {
      texture.dispose();
      material.dispose();
    },
  };
}

/**
 * Procedural dark-anodized protractor dial texture for CircleGeometry facing +Z.
 * 0 rad sits at 3 o'clock, pi/2 at 12 o'clock, pi at 9 o'clock, 3pi/2 at 6 o'clock.
 */
function createProtractorDialTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const rMax = size * 0.48;

    // Brushed metallic dark emerald plate gradient
    const grad = ctx.createRadialGradient(cx, cy, rMax * 0.08, cx, cy, rMax);
    grad.addColorStop(0, '#0f2922');
    grad.addColorStop(0.55, '#091b16');
    grad.addColorStop(0.92, '#061310');
    grad.addColorStop(1, '#134e4a');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, rMax, 0, Math.PI * 2);
    ctx.fill();

    // Concentric calibration rings
    for (const frac of [0.25, 0.5, 0.75, 0.96]) {
      ctx.strokeStyle =
        frac === 0.96 ? 'rgba(52, 211, 153, 0.45)' : 'rgba(110, 231, 183, 0.14)';
      ctx.lineWidth = frac === 0.96 ? 4 : 2;
      ctx.beginPath();
      ctx.arc(cx, cy, rMax * frac, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 72 degree/radian rim ticks (every 5 degrees)
    for (let i = 0; i < 72; i++) {
      const ang = (i * Math.PI * 2) / 72;
      const isMajor = i % 6 === 0;
      const isCardinal = i % 18 === 0;
      const inner = isCardinal ? rMax * 0.83 : isMajor ? rMax * 0.88 : rMax * 0.92;
      const outer = rMax * 0.96;

      ctx.strokeStyle = isCardinal
        ? 'rgba(52, 211, 153, 0.88)'
        : isMajor
        ? 'rgba(110, 231, 183, 0.48)'
        : 'rgba(110, 231, 183, 0.2)';
      ctx.lineWidth = isCardinal ? 4 : isMajor ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * inner, cy - Math.sin(ang) * inner);
      ctx.lineTo(cx + Math.cos(ang) * outer, cy - Math.sin(ang) * outer);
      ctx.stroke();
    }

    // Subtle crosshair axes
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.16)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(cx - rMax * 0.8, cy);
    ctx.lineTo(cx + rMax * 0.8, cy);
    ctx.moveTo(cx, cy - rMax * 0.8);
    ctx.lineTo(cx, cy + rMax * 0.8);
    ctx.stroke();
    ctx.setLineDash([]);

    // Cardinal radian markers (standard math orientation: CCW from +x)
    const labels: Array<{ ang: number; text: string }> = [
      { ang: 0, text: '0' },
      { ang: Math.PI / 2, text: 'π/2' },
      { ang: Math.PI, text: 'π' },
      { ang: (3 * Math.PI) / 2, text: '3π/2' },
    ];
    ctx.font = '700 32px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(167, 243, 208, 0.88)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const lb of labels) {
      const tx = cx + Math.cos(lb.ang) * rMax * 0.77;
      const ty = cy - Math.sin(lb.ang) * rMax * 0.77;
      ctx.fillText(lb.text, tx, ty);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Procedural calibrated linear ruler track texture for Mode 1 (Arc Unroller).
 */
function createRulerTrackTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#071713';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, w - 4, h - 4);

    // 10 major meters tick divisions (0 m to 10 m visual scale)
    const padX = 42;
    const usableW = w - padX * 2;
    const maxMeters = 10;

    for (let i = 0; i <= maxMeters * 4; i++) {
      const x = padX + (usableW * i) / (maxMeters * 4);
      const isMajor = i % 4 === 0;
      const isHalf = i % 2 === 0;
      const tickH = isMajor ? 46 : isHalf ? 30 : 18;

      ctx.strokeStyle = isMajor
        ? 'rgba(110, 231, 183, 0.85)'
        : 'rgba(110, 231, 183, 0.32)';
      ctx.lineWidth = isMajor ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(x, 6);
      ctx.lineTo(x, 6 + tickH);
      ctx.stroke();

      if (isMajor) {
        const meterVal = i / 4;
        ctx.font = '700 24px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = 'rgba(167, 243, 208, 0.88)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(`${meterVal}m`, x, 62);
      }
    }

    ctx.font = '600 20px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(52, 211, 153, 0.7)';
    ctx.textAlign = 'right';
    ctx.fillText('UNROLLED LINEAR DISTANCE  Δs = r·Δθ', w - 26, h - 22);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Helper to build a curved CW/CCW arc line + cone arrowhead in the XY plane (strictly planar, no axial RHR vectors).
 */
function createSenseArc3D(colorHex: number): {
  group: THREE.Group;
  line: THREE.Line;
  cone: THREE.Mesh;
  update: (
    cx: number,
    cy: number,
    radius: number,
    senseValueCcw: number,
    zOffset: number,
  ) => void;
} {
  const group = new THREE.Group();
  const segments = 32;
  const positions = new Float32Array((segments + 1) * 3);
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const lineMat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.92,
  });
  const line = new THREE.Line(geom, lineMat);

  const coneGeom = new THREE.ConeGeometry(0.085, 0.22, 14);
  const coneMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });
  const cone = new THREE.Mesh(coneGeom, coneMat);

  group.add(line);
  group.add(cone);

  const update = (
    cx: number,
    cy: number,
    radius: number,
    senseValueCcw: number,
    zOffset: number,
  ) => {
    if (Math.abs(senseValueCcw) < 0.02) {
      group.visible = false;
      return;
    }
    group.visible = true;
    const isCcw = senseValueCcw > 0;
    const startAng = Math.PI * 0.28;
    const sweep = Math.PI * 0.44;
    const endAng = isCcw ? startAng + sweep : startAng - sweep;

    const posAttr = geom.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const a = startAng + (endAng - startAng) * u;
      posAttr.setXYZ(i, cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, zOffset);
    }
    posAttr.needsUpdate = true;

    const tipX = cx + Math.cos(endAng) * radius;
    const tipY = cy + Math.sin(endAng) * radius;
    const tx = isCcw ? -Math.sin(endAng) : Math.sin(endAng);
    const ty = isCcw ? Math.cos(endAng) : -Math.cos(endAng);
    cone.position.set(tipX, tipY, zOffset);
    cone.rotation.set(0, 0, Math.atan2(ty, tx) - Math.PI / 2);
  };

  return { group, line, cone, update };
}

/**
 * Helper to create a swept rim arc mesh/ribbon along radius R from thetaStart to thetaEnd.
 */
function createSweptArcLine(colorHex: number, maxPoints = 128): {
  line: THREE.Line;
  update: (
    cx: number,
    cy: number,
    radius: number,
    thetaStart: number,
    deltaTheta: number,
    zOffset: number,
  ) => void;
} {
  const positions = new Float32Array((maxPoints + 1) * 3);
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.95,
  });
  const line = new THREE.Line(geom, mat);

  const update = (
    cx: number,
    cy: number,
    radius: number,
    thetaStart: number,
    deltaTheta: number,
    zOffset: number,
  ) => {
    // Clamp displayed wrap arc to +/- 1.92*pi so overlapping turns stay crisp & readable
    const capped = Math.max(-Math.PI * 1.92, Math.min(Math.PI * 1.92, deltaTheta));
    if (Math.abs(capped) < 0.01) {
      line.visible = false;
      return;
    }
    line.visible = true;
    const posAttr = geom.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i <= maxPoints; i++) {
      const a = thetaStart + (capped * i) / maxPoints;
      posAttr.setXYZ(i, cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, zOffset);
    }
    posAttr.needsUpdate = true;
  };

  return { line, update };
}

function createCircleRing(radius: number, colorHex: number, opacity = 0.25): THREE.LineLoop {
  const pts: THREE.Vector3[] = [];
  const segs = 72;
  for (let i = 0; i < segs; i++) {
    const a = (i * Math.PI * 2) / segs;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
  }
  const geom = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity });
  return new THREE.LineLoop(geom, mat);
}

/**
 * Computes exact closed-loop point sampling for an external non-slipping belt around
 * Pulley 1 at (x1, y1) radius R1 and Pulley 2 at (x2, y2) radius R2 (x2 > x1).
 */
function sampleCoupledBeltPoint(
  sNorm: number,
  x1: number,
  x2: number,
  y0: number,
  r1: number,
  r2: number,
): { x: number; y: number } {
  const d = Math.max(0.5, x2 - x1);
  const clampedDiff = Math.max(-d * 0.9, Math.min(d * 0.9, r1 - r2));
  const beta = Math.asin(clampedDiff / d); // angle offset from vertical
  // Top tangent contacts:
  // Pulley 1 top angle = pi/2 - beta; Pulley 2 top angle = pi/2 - beta
  // Bottom tangent contacts:
  // Pulley 1 bottom angle = -pi/2 + beta; Pulley 2 bottom angle = -pi/2 + beta
  const topAng = Math.PI / 2 - beta;
  const botAng = -Math.PI / 2 + beta;

  const tangentLen = Math.sqrt(Math.max(0.01, d * d - clampedDiff * clampedDiff));
  // Arc 1 (left side of pulley 1, going CCW from topAng to 2pi + botAng)
  const arc1Span = Math.PI + 2 * beta;
  // Arc 2 (right side of pulley 2, going CCW from botAng to topAng)
  const arc2Span = Math.PI - 2 * beta;

  const lenTop = tangentLen;
  const lenArc1 = r1 * arc1Span;
  const lenBot = tangentLen;
  const lenArc2 = r2 * arc2Span;
  const perimeter = lenTop + lenArc1 + lenBot + lenArc2;

  let dist = (((sNorm % 1) + 1) % 1) * perimeter;

  // Segment 1: Top straight span from Pulley 2 top to Pulley 1 top (moving CCW = leftward on top)
  const p2TopX = x2 + Math.cos(topAng) * r2;
  const p2TopY = y0 + Math.sin(topAng) * r2;
  const p1TopX = x1 + Math.cos(topAng) * r1;
  const p1TopY = y0 + Math.sin(topAng) * r1;

  if (dist <= lenTop) {
    const u = dist / lenTop;
    return {
      x: p2TopX + (p1TopX - p2TopX) * u,
      y: p2TopY + (p1TopY - p2TopY) * u,
    };
  }
  dist -= lenTop;

  // Segment 2: Left arc around Pulley 1 (CCW from topAng to topAng + arc1Span)
  if (dist <= lenArc1) {
    const u = dist / lenArc1;
    const ang = topAng + u * arc1Span;
    return {
      x: x1 + Math.cos(ang) * r1,
      y: y0 + Math.sin(ang) * r1,
    };
  }
  dist -= lenArc1;

  // Segment 3: Bottom straight span from Pulley 1 bottom to Pulley 2 bottom (moving rightward)
  const p1BotX = x1 + Math.cos(botAng) * r1;
  const p1BotY = y0 + Math.sin(botAng) * r1;
  const p2BotX = x2 + Math.cos(botAng) * r2;
  const p2BotY = y0 + Math.sin(botAng) * r2;

  if (dist <= lenBot) {
    const u = dist / lenBot;
    return {
      x: p1BotX + (p2BotX - p1BotX) * u,
      y: p1BotY + (p2BotY - p1BotY) * u,
    };
  }
  dist -= lenBot;

  // Segment 4: Right arc around Pulley 2 (CCW from botAng to botAng + arc2Span)
  const u = Math.min(1, dist / Math.max(0.001, lenArc2));
  const ang = botAng + u * arc2Span;
  return {
    x: x2 + Math.cos(ang) * r2,
    y: y0 + Math.sin(ang) * r2,
  };
}

function getCoupledBeltPerimeter(x1: number, x2: number, r1: number, r2: number): number {
  const d = Math.max(0.5, x2 - x1);
  const clampedDiff = Math.max(-d * 0.9, Math.min(d * 0.9, r1 - r2));
  const beta = Math.asin(clampedDiff / d);
  const tangentLen = Math.sqrt(Math.max(0.01, d * d - clampedDiff * clampedDiff));
  return 2 * tangentLen + r1 * (Math.PI + 2 * beta) + r2 * (Math.PI - 2 * beta);
}

export function LinRot52Viewport({
  params,
  evaluation,
  viewMode,
}: LinRot52ViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ params, evaluation, viewMode });
  const requestRedrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 1280;
    const height = container.clientHeight || 800;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b0f0e');

    // Perspective & Orthographic cameras carefully framed for zero overlap with floating docks
    const perspCam = new THREE.PerspectiveCamera(35, width / height, 0.1, 120);
    perspCam.position.set(0.0, 0.35, 11.4);

    const orthoFrustumH = 7.9;
    const aspect = width / height;
    const orthoCam = new THREE.OrthographicCamera(
      (-orthoFrustumH * aspect) / 2,
      (orthoFrustumH * aspect) / 2,
      orthoFrustumH / 2,
      -orthoFrustumH / 2,
      0.1,
      100,
    );
    orthoCam.position.set(0.0, -0.1, 14);
    orthoCam.lookAt(0.0, -0.1, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    // Detect software WebGL (SwiftShader / llvmpipe) to pace redraws cleanly
    const gl = renderer.getContext();
    const dbgInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const glRenderer = dbgInfo ? String(gl.getParameter(dbgInfo.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software|mesa/i.test(glRenderer);

    const controls = new OrbitControls(perspCam, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.target.set(0.0, -0.1, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 6.2;
    controls.maxDistance = 18.5;
    controls.maxPolarAngle = Math.PI * 0.85;
    controls.minPolarAngle = Math.PI * 0.15;
    controls.update();

    // Lighting rig: studio dark lab with crisp rim separation
    const ambient = new THREE.AmbientLight(0xd1fae5, 0.85);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
    keyLight.position.set(5, 7, 9);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x34d399, 0.9);
    rimLight.position.set(-7, 4, 5);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0x38bdf8, 0.75, 22);
    fillLight.position.set(4, -5, 6);
    scene.add(fillLight);

    // Subtle precision laboratory backdrop grid
    const gridHelper = new THREE.GridHelper(18, 24, 0x10b981, 0x0b2922);
    gridHelper.rotation.x = Math.PI / 2;
    gridHelper.position.set(0, -0.1, -1.6);
    const gridMats = Array.isArray(gridHelper.material)
      ? gridHelper.material
      : [gridHelper.material];
    for (const m of gridMats) {
      m.transparent = true;
      m.opacity = 0.18;
    }
    scene.add(gridHelper);

    // Shared procedural textures
    const protractorTex = createProtractorDialTexture();
    const rulerTex = createRulerTrackTexture();

    // =========================================================================
    // GROUP A: SINGLE ROTOR MODES (arc_unroller, multi_radius, total_accel)
    // =========================================================================
    const singleRotorGroup = new THREE.Group();
    scene.add(singleRotorGroup);

    // Static protractor dial plate behind rotating drum/spokes
    const dialPlateGroup = new THREE.Group();
    singleRotorGroup.add(dialPlateGroup);

    const dialFace = new THREE.Mesh(
      new THREE.CircleGeometry(1, 72),
      new THREE.MeshStandardMaterial({
        map: protractorTex,
        roughness: 0.48,
        metalness: 0.35,
      }),
    );
    dialFace.position.z = -0.04;
    dialPlateGroup.add(dialFace);

    const dialBezel = new THREE.Mesh(
      new THREE.TorusGeometry(1.015, 0.032, 16, 72),
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.32,
        roughness: 0.3,
        metalness: 0.7,
      }),
    );
    dialBezel.position.z = -0.02;
    dialPlateGroup.add(dialBezel);

    // Back solid housing cylinder for 3D depth
    const dialHousing = new THREE.Mesh(
      new THREE.CylinderGeometry(1.02, 1.04, 0.24, 64),
      new THREE.MeshStandardMaterial({
        color: 0x071a15,
        roughness: 0.55,
        metalness: 0.55,
      }),
    );
    dialHousing.rotation.x = Math.PI / 2;
    dialHousing.position.z = -0.17;
    dialPlateGroup.add(dialHousing);

    // Rotating hub + primary reference spoke arm
    const rotorArmGroup = new THREE.Group();
    singleRotorGroup.add(rotorArmGroup);

    const hubCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.17, 0.22, 24),
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x059669,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.75,
      }),
    );
    hubCap.rotation.x = Math.PI / 2;
    hubCap.position.z = 0.05;
    rotorArmGroup.add(hubCap);

    // Primary spoke (scaled dynamically along X)
    const primarySpokeGeom = new THREE.BoxGeometry(1, 0.075, 0.055);
    primarySpokeGeom.translate(0.5, 0, 0);
    const primarySpoke = new THREE.Mesh(
      primarySpokeGeom,
      new THREE.MeshStandardMaterial({
        color: 0x6ee7b7,
        emissive: 0x10b981,
        emissiveIntensity: 0.28,
        roughness: 0.3,
        metalness: 0.65,
      }),
    );
    primarySpoke.position.z = 0.05;
    rotorArmGroup.add(primarySpoke);

    // 3 secondary structural spokes (subtle)
    const minorSpokes: THREE.Mesh[] = [];
    for (let i = 1; i < 4; i++) {
      const spGeom = new THREE.BoxGeometry(1, 0.04, 0.035);
      spGeom.translate(0.5, 0, 0);
      const spMesh = new THREE.Mesh(
        spGeom,
        new THREE.MeshStandardMaterial({
          color: 0x1e3a34,
          roughness: 0.5,
          metalness: 0.6,
        }),
      );
      spMesh.rotation.z = (i * Math.PI) / 2;
      spMesh.position.z = 0.025;
      rotorArmGroup.add(spMesh);
      minorSpokes.push(spMesh);
    }

    // Swept arc lines (primary + 3 probes)
    const primarySweptArc = createSweptArcLine(0x34d399);
    singleRotorGroup.add(primarySweptArc.line);

    const probeSweptArcs = [
      createSweptArcLine(0x38bdf8),
      createSweptArcLine(0xfbbf24),
      createSweptArcLine(0x34d399),
    ];
    for (const a of probeSweptArcs) singleRotorGroup.add(a.line);

    // Concentric orbit guide rings for multi-radius probes
    const probeRings = [
      createCircleRing(1, 0x38bdf8, 0.35),
      createCircleRing(1, 0xfbbf24, 0.35),
      createCircleRing(1, 0x34d399, 0.42),
    ];
    for (const r of probeRings) {
      r.position.z = 0.02;
      singleRotorGroup.add(r);
    }

    // CW / CCW rotational sense halo arc around hub
    const mainSenseArc = createSenseArc3D(0x34d399);
    singleRotorGroup.add(mainSenseArc.group);

    // Primary probe sphere (for arc_unroller and total_accel)
    const primaryProbeMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 22, 22),
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 0.65,
        roughness: 0.22,
        metalness: 0.25,
      }),
    );
    singleRotorGroup.add(primaryProbeMesh);

    // 3 multi-radius probe spheres
    const probeColors = [0x38bdf8, 0xfbbf24, 0x34d399];
    const probeMeshes = probeColors.map((hex) => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.105, 20, 20),
        new THREE.MeshStandardMaterial({
          color: hex,
          emissive: hex,
          emissiveIntensity: 0.6,
          roughness: 0.25,
        }),
      );
      singleRotorGroup.add(m);
      return m;
    });

    // Vector arrows for single rotor modes
    const primaryVelArrow = createVectorArrow3D(0x38bdf8); // sky cyan v
    const primaryAtArrow = createVectorArrow3D(0xfbbf24); // amber a_T
    const primaryAcArrow = createVectorArrow3D(0xf43f5e); // rose a_c
    const primaryAnetArrow = createVectorArrow3D(0xa855f7); // violet a_net
    singleRotorGroup.add(
      primaryVelArrow.group,
      primaryAtArrow.group,
      primaryAcArrow.group,
      primaryAnetArrow.group,
    );

    // Orthogonal parallelogram guide lines for total_accel mode
    const accelGuideGeom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    const accelGuideMat = new THREE.LineDashedMaterial({
      color: 0xc084fc,
      dashSize: 0.08,
      gapSize: 0.06,
      transparent: true,
      opacity: 0.72,
    });
    const accelGuideLine = new THREE.Line(accelGuideGeom, accelGuideMat);
    singleRotorGroup.add(accelGuideLine);

    // Multi-radius velocity and tangential acceleration arrows + linear profile envelope line
    const probeVelArrows = [
      createVectorArrow3D(0x38bdf8),
      createVectorArrow3D(0xfbbf24),
      createVectorArrow3D(0x34d399),
    ];
    const probeAtArrows = [
      createVectorArrow3D(0xf59e0b),
      createVectorArrow3D(0xf59e0b),
      createVectorArrow3D(0xf59e0b),
    ];
    for (const a of [...probeVelArrows, ...probeAtArrows]) {
      singleRotorGroup.add(a.group);
    }

    const speedEnvelopeGeom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    const speedEnvelopeMat = new THREE.LineDashedMaterial({
      color: 0x38bdf8,
      dashSize: 0.1,
      gapSize: 0.07,
      transparent: true,
      opacity: 0.85,
    });
    const speedEnvelopeLine = new THREE.Line(speedEnvelopeGeom, speedEnvelopeMat);
    singleRotorGroup.add(speedEnvelopeLine);

    // =========================================================================
    // MODE 1 SUB-GROUP: LINEAR UNROLLING TAPE TRACK (Delta s = r * Delta theta)
    // =========================================================================
    const unrollerTrackGroup = new THREE.Group();
    scene.add(unrollerTrackGroup);

    const trackWidth = 5.4;
    const trackY = -2.18;
    const trackMesh = new THREE.Mesh(
      new THREE.BoxGeometry(trackWidth, 0.76, 0.18),
      new THREE.MeshStandardMaterial({
        map: rulerTex,
        roughness: 0.5,
        metalness: 0.25,
      }),
    );
    trackMesh.position.set(0, trackY, -0.06);
    unrollerTrackGroup.add(trackMesh);

    // Unrolled glowing emerald measuring ribbon bar sitting along the ruler top edge
    const ribbonBarGeom = new THREE.BoxGeometry(1, 0.13, 0.09);
    ribbonBarGeom.translate(0.5, 0, 0);
    const ribbonBarMesh = new THREE.Mesh(
      ribbonBarGeom,
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 0.55,
        roughness: 0.25,
        metalness: 0.35,
      }),
    );
    ribbonBarMesh.position.set(-trackWidth * 0.46, trackY + 0.38, 0.08);
    unrollerTrackGroup.add(ribbonBarMesh);

    // Ribbon end-marker cursor bead on the track
    const ribbonCursorMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 18, 18),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfbbf24,
        emissiveIntensity: 0.65,
        roughness: 0.2,
      }),
    );
    unrollerTrackGroup.add(ribbonCursorMesh);

    // Dashed vertical connector linking wheel rim bottom tangent to track ribbon origin
    const dropConnGeom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    const dropConnMat = new THREE.LineDashedMaterial({
      color: 0x34d399,
      dashSize: 0.09,
      gapSize: 0.07,
      transparent: true,
      opacity: 0.65,
    });
    const dropConnLine = new THREE.Line(dropConnGeom, dropConnMat);
    unrollerTrackGroup.add(dropConnLine);

    // =========================================================================
    // GROUP B: COUPLED BELT & PULLEY DRIVE (Mode 4, LO 5.2.A vice versa)
    // =========================================================================
    const pulleyGroup = new THREE.Group();
    scene.add(pulleyGroup);

    const buildPulleyAssembly = (accentHex: number) => {
      const root = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(1, 1, 0.26, 56),
        new THREE.MeshStandardMaterial({
          color: 0x0b221c,
          roughness: 0.45,
          metalness: 0.6,
        }),
      );
      body.rotation.x = Math.PI / 2;
      body.position.z = -0.14;
      root.add(body);

      const face = new THREE.Mesh(
        new THREE.CircleGeometry(0.99, 56),
        new THREE.MeshStandardMaterial({
          map: protractorTex,
          roughness: 0.5,
          metalness: 0.35,
        }),
      );
      face.position.z = 0.0;
      root.add(face);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(1.0, 0.045, 16, 64),
        new THREE.MeshStandardMaterial({
          color: accentHex,
          emissive: accentHex,
          emissiveIntensity: 0.35,
          roughness: 0.3,
          metalness: 0.7,
        }),
      );
      rim.position.z = 0.01;
      root.add(rim);

      const spokeGroup = new THREE.Group();
      const spokeGeom = new THREE.BoxGeometry(0.96, 0.08, 0.05);
      spokeGeom.translate(0.48, 0, 0);
      const spoke = new THREE.Mesh(
        spokeGeom,
        new THREE.MeshStandardMaterial({
          color: accentHex,
          emissive: accentHex,
          emissiveIntensity: 0.45,
          roughness: 0.25,
          metalness: 0.65,
        }),
      );
      spoke.position.z = 0.04;
      spokeGroup.add(spoke);

      const rimDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 18, 18),
        new THREE.MeshStandardMaterial({
          color: accentHex,
          emissive: accentHex,
          emissiveIntensity: 0.75,
        }),
      );
      rimDot.position.set(0.98, 0, 0.07);
      spokeGroup.add(rimDot);

      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.16, 0.2, 20),
        new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          roughness: 0.25,
          metalness: 0.85,
        }),
      );
      hub.rotation.x = Math.PI / 2;
      hub.position.z = 0.05;
      spokeGroup.add(hub);

      root.add(spokeGroup);
      return { root, spokeGroup };
    };

    const pulley1Asm = buildPulleyAssembly(0x34d399);
    const pulley2Asm = buildPulleyAssembly(0x38bdf8);
    pulleyGroup.add(pulley1Asm.root, pulley2Asm.root);

    const pulley1SenseArc = createSenseArc3D(0x34d399);
    const pulley2SenseArc = createSenseArc3D(0x38bdf8);
    pulleyGroup.add(pulley1SenseArc.group, pulley2SenseArc.group);

    // Dynamic closed belt loop line (96 samples)
    const BELT_SAMPLES = 96;
    const beltPositions = new Float32Array((BELT_SAMPLES + 1) * 3);
    const beltGeom = new THREE.BufferGeometry();
    beltGeom.setAttribute('position', new THREE.BufferAttribute(beltPositions, 3));
    const beltLine = new THREE.Line(
      beltGeom,
      new THREE.LineBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.95,
      }),
    );
    pulleyGroup.add(beltLine);

    // 18 animated tracer beads marching along the belt at exact shared arc displacement Delta s
    const BELT_BEADS = 18;
    const beltBeadGeom = new THREE.SphereGeometry(0.068, 14, 14);
    const beltBeadMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    });
    const beltBeads: THREE.Mesh[] = [];
    for (let i = 0; i < BELT_BEADS; i++) {
      const bead = new THREE.Mesh(beltBeadGeom, beltBeadMat);
      pulleyGroup.add(bead);
      beltBeads.push(bead);
    }

    // Shared belt linear velocity & tangential acceleration arrows above top belt span
    const beltVelArrow = createVectorArrow3D(0x38bdf8);
    const beltAtArrow = createVectorArrow3D(0xfbbf24);
    pulleyGroup.add(beltVelArrow.group, beltAtArrow.group);

    // =========================================================================
    // 3D FLOATING SPRITE LABELS (auto-fit width, never clipped)
    // =========================================================================
    const labelMain = createLabelSprite(
      'Δs = r·Δθ',
      '#a7f3d0',
      'rgba(4, 16, 13, 0.9)',
      'rgba(52, 211, 153, 0.55)',
      560,
    );
    const labelRibbon = createLabelSprite(
      'Unrolled Δs = 0.00 m',
      '#fef08a',
      'rgba(4, 16, 13, 0.92)',
      'rgba(251, 191, 36, 0.55)',
      540,
    );
    const labelVecV = createLabelSprite(
      'v',
      '#7dd3fc',
      'rgba(4, 16, 13, 0.92)',
      'rgba(56, 189, 248, 0.65)',
      260,
    );
    const labelVecAt = createLabelSprite(
      'a_T',
      '#fde68a',
      'rgba(4, 16, 13, 0.92)',
      'rgba(251, 191, 36, 0.65)',
      180,
    );
    const labelVecAc = createLabelSprite(
      'a_c',
      '#fda4af',
      'rgba(4, 16, 13, 0.92)',
      'rgba(244, 63, 94, 0.65)',
      180,
    );
    const labelVecAnet = createLabelSprite(
      'a_net',
      '#d8b4fe',
      'rgba(4, 16, 13, 0.92)',
      'rgba(168, 85, 247, 0.65)',
      220,
    );
    labelVecAt.sprite.scale.set(0.32 * (180 / 92), 0.32, 1);
    labelVecAc.sprite.scale.set(0.32 * (180 / 92), 0.32, 1);
    labelVecAnet.sprite.scale.set(0.33 * (220 / 92), 0.33, 1);
    const labelPulley1 = createLabelSprite(
      'P1 (R₁=0.90m): ω₁=1.85 rad/s',
      '#a7f3d0',
      'rgba(4, 16, 13, 0.9)',
      'rgba(52, 211, 153, 0.55)',
      490,
    );
    const labelPulley2 = createLabelSprite(
      'P2 (R₂=0.45m): ω₂=3.70 rad/s',
      '#7dd3fc',
      'rgba(4, 16, 13, 0.9)',
      'rgba(56, 189, 248, 0.55)',
      490,
    );
    labelPulley1.sprite.scale.set(0.35 * (490 / 92), 0.35, 1);
    labelPulley2.sprite.scale.set(0.35 * (490 / 92), 0.35, 1);
    const labelBelt = createLabelSprite(
      'Belt: v = 0.00 m/s',
      '#fde68a',
      'rgba(4, 16, 13, 0.92)',
      'rgba(251, 191, 36, 0.55)',
      560,
    );

    const allLabels = [
      labelMain,
      labelRibbon,
      labelVecV,
      labelVecAt,
      labelVecAc,
      labelVecAnet,
      labelPulley1,
      labelPulley2,
      labelBelt,
    ];
    for (const lb of allLabels) scene.add(lb.sprite);

    const hideAllLabels = () => {
      for (const lb of allLabels) lb.sprite.visible = false;
    };

    // Scale helper for vector visualization (keeps arrows crisp & inside viewport)
    const vecScale = (mag: number, gain: number, maxLen = 1.45) =>
      Math.min(maxLen, mag * gain);

    // =========================================================================
    // RENDER & STATE SYNCHRONIZATION
    // =========================================================================
    const syncSceneToState = () => {
      const { params: p, evaluation: ev } = stateRef.current;
      hideAllLabels();

      const isSingle = p.mode !== 'coupled_pulleys';
      singleRotorGroup.visible = isSingle;
      unrollerTrackGroup.visible = p.mode === 'arc_unroller' && p.showArcRibbon;
      pulleyGroup.visible = p.mode === 'coupled_pulleys';

      if (isSingle) {
        // Position wheel slightly higher in arc_unroller to make room for linear track below
        const wheelCy = p.mode === 'arc_unroller' ? 0.42 : 0.02;
        singleRotorGroup.position.set(0, wheelCy, 0);

        const meterToWorld = p.mode === 'arc_unroller' ? 1.12 : 1.26;
        const diskWorldR =
          p.mode === 'multi_radius'
            ? 1.98
            : Math.max(0.55, Math.min(1.88, ev.primaryPoint.radiusM * meterToWorld));

        dialPlateGroup.scale.set(diskWorldR, diskWorldR, 1);
        rotorArmGroup.rotation.z = ev.thetaCcwRad;
        primarySpoke.scale.set(diskWorldR * 0.97, 1, 1);
        for (const ms of minorSpokes) {
          ms.scale.set(diskWorldR * 0.94, 1, 1);
        }

        // Hub CW/CCW rotational sense halo
        mainSenseArc.update(0, 0, Math.min(0.46, diskWorldR * 0.36), ev.omegaCcwRadS, 0.14);

        // Reset mode-specific visibility
        primaryProbeMesh.visible = p.mode !== 'multi_radius';
        primarySweptArc.line.visible = p.mode !== 'multi_radius';
        primaryVelArrow.group.visible = false;
        primaryAtArrow.group.visible = false;
        primaryAcArrow.group.visible = false;
        primaryAnetArrow.group.visible = false;
        accelGuideLine.visible = false;
        speedEnvelopeLine.visible = false;

        for (let i = 0; i < 3; i++) {
          probeMeshes[i].visible = p.mode === 'multi_radius';
          probeRings[i].visible = p.mode === 'multi_radius';
          probeSweptArcs[i].line.visible = p.mode === 'multi_radius';
          probeVelArrows[i].group.visible = false;
          probeAtArrows[i].group.visible = false;
        }

        if (p.mode === 'arc_unroller' || p.mode === 'total_accel') {
          const pt = ev.primaryPoint;
          const rW = diskWorldR;
          const px = Math.cos(ev.thetaCcwRad) * rW;
          const py = Math.sin(ev.thetaCcwRad) * rW;
          primaryProbeMesh.position.set(px, py, 0.11);

          if (p.showArcRibbon) {
            primarySweptArc.update(0, 0, rW + 0.055, ev.theta0CcwRad, ev.deltaThetaCcwRad, 0.12);
          } else {
            primarySweptArc.line.visible = false;
          }

          // Unit tangent (CCW) and radial vectors
          const cosT = Math.cos(ev.thetaCcwRad);
          const sinT = Math.sin(ev.thetaCcwRad);
          const tx = -sinT;
          const ty = cosT;

          // Velocity arrow v = r*omega
          if (p.showVelocityVectors && pt.linearSpeedMagMS > 0.02) {
            const vSign = ev.omegaCcwRadS >= 0 ? 1 : -1;
            const vLen = vecScale(pt.linearSpeedMagMS, 0.44, 1.45);
            const vdx = tx * vSign * vLen;
            const vdy = ty * vSign * vLen;
            updateVectorArrow3D(primaryVelArrow, px, py, 0.14, vdx, vdy);

            if (p.mode === 'total_accel') {
              labelVecV.update('v');
              labelVecV.sprite.scale.set(0.3 * (260 / 92), 0.3, 1);
              labelVecV.sprite.visible = true;
              labelVecV.sprite.position.set(
                px + vdx * 1.12 + cosT * 0.28,
                wheelCy + py + vdy * 1.12 + sinT * 0.28,
                0.3,
              );
            } else {
              labelVecV.update(`v = ${pt.linearSpeedMagMS.toFixed(2)} m/s`);
              labelVecV.sprite.scale.set(0.36 * (260 / 92), 0.36, 1);
              labelVecV.sprite.visible = true;
              labelVecV.sprite.position.set(
                px + vdx * 0.95 + cosT * 0.55,
                wheelCy + py + vdy * 0.95 + sinT * 0.45,
                0.3,
              );
            }
          }

          // Acceleration arrows
          if (p.showAccelVectors) {
            const atSign = ev.alphaCcwRadS2 >= 0 ? 1 : -1;
            const atLen = vecScale(pt.tangentialAccelMagMS2, 0.65, 1.35);
            const atDx = tx * atSign * atLen;
            const atDy = ty * atSign * atLen;

            if (pt.tangentialAccelMagMS2 > 0.015) {
              updateVectorArrow3D(primaryAtArrow, px, py, 0.17, atDx, atDy);
              if (p.mode === 'total_accel') {
                labelVecAt.update('a_T');
                labelVecAt.sprite.visible = true;
                labelVecAt.sprite.position.set(
                  px + atDx * 1.18 + cosT * 0.32,
                  wheelCy + py + atDy * 1.18 + sinT * 0.32,
                  0.3,
                );
              }
            }

            if (p.mode === 'total_accel' && pt.centripetalAccelMS2 > 0.02) {
              const acLen = vecScale(pt.centripetalAccelMS2, 0.34, Math.min(1.42, rW * 0.88));
              const acDx = -cosT * acLen;
              const acDy = -sinT * acLen;
              updateVectorArrow3D(primaryAcArrow, px, py, 0.17, acDx, acDy);

              // Compact radial tag placed neatly beside the midpoint of a_c (opposite tangent side)
              const oppT = -atSign;
              labelVecAc.update('a_c');
              labelVecAc.sprite.visible = true;
              labelVecAc.sprite.position.set(
                px + acDx * 0.55 + tx * oppT * 0.3,
                wheelCy + py + acDy * 0.55 + ty * oppT * 0.3,
                0.3,
              );

              // Resultant a_net = a_T + a_c
              const netDx = atDx + acDx;
              const netDy = atDy + acDy;
              if (Math.hypot(netDx, netDy) > 0.06) {
                updateVectorArrow3D(primaryAnetArrow, px, py, 0.2, netDx, netDy);
                const netNorm = Math.hypot(netDx, netDy);
                labelVecAnet.update('a_net');
                labelVecAnet.sprite.visible = true;
                labelVecAnet.sprite.position.set(
                  px + netDx + (netDx / netNorm) * 0.32,
                  wheelCy + py + netDy + (netDy / netNorm) * 0.32,
                  0.32,
                );

                // Parallelogram dashed guides if both a_T and a_c are present
                if (atLen > 0.06 && acLen > 0.06) {
                  accelGuideLine.visible = true;
                  const gAttr = accelGuideGeom.getAttribute('position') as THREE.BufferAttribute;
                  gAttr.setXYZ(0, px + atDx, py + atDy, 0.15);
                  gAttr.setXYZ(1, px + netDx, py + netDy, 0.15);
                  gAttr.setXYZ(2, px + acDx, py + acDy, 0.15);
                  gAttr.needsUpdate = true;
                  accelGuideLine.computeLineDistances();
                }
              }
            }
          }

          if (p.mode === 'arc_unroller') {
            labelMain.update(
              `r = ${pt.radiusM.toFixed(2)} m  |  Δθ = ${ev.deltaThetaSignedRad.toFixed(2)} rad (${ev.omegaSense})`,
            );
            labelMain.sprite.visible = true;
            labelMain.sprite.position.set(0, wheelCy + diskWorldR + 0.42, 0.3);

            // Update linear unrolling ribbon on ruler track
            if (p.showArcRibbon) {
              const usableW = trackWidth * 0.92;
              const maxTrackMeters = 10.0;
              const sFrac = Math.min(1, pt.arcLengthMagM / maxTrackMeters);
              const barLen = Math.max(0.03, usableW * sFrac);
              const startX = -trackWidth * 0.46;

              ribbonBarMesh.scale.set(barLen, 1, 1);
              ribbonCursorMesh.position.set(startX + barLen, trackY + 0.38, 0.14);

              // Dashed connector from wheel bottom edge to ribbon start
              const dAttr = dropConnGeom.getAttribute('position') as THREE.BufferAttribute;
              dAttr.setXYZ(0, 0, wheelCy - diskWorldR, 0.06);
              dAttr.setXYZ(1, startX + barLen, trackY + 0.42, 0.06);
              dAttr.needsUpdate = true;
              dropConnLine.computeLineDistances();

              labelRibbon.update(
                `Unrolled Δs = r·Δθ = ${pt.arcLengthMagM.toFixed(2)} m`,
              );
              labelRibbon.sprite.visible = true;
              labelRibbon.sprite.position.set(0, trackY - 0.62, 0.3);
            }
          } else {
            // total_accel top callout + clean bottom numeric breakdown (keeps vector triad 100% unobstructed)
            const stateTag = ev.isSpeedingUp
              ? 'Speeding Up (ω·α > 0)'
              : ev.isSlowingDown
              ? 'Slowing Down (ω·α < 0)'
              : 'Uniform Circular (α = 0)';
            labelMain.update(`${stateTag}  |  ω = ${ev.omegaSignedRadS.toFixed(2)} rad/s (${ev.omegaSense})`);
            labelMain.sprite.visible = true;
            labelMain.sprite.position.set(0, wheelCy + diskWorldR + 0.44, 0.3);

            labelRibbon.update(
              `a_T=${pt.tangentialAccelMagMS2.toFixed(2)}  •  a_c=${pt.centripetalAccelMS2.toFixed(2)}  •  |a_net|=${pt.totalAccelMagMS2.toFixed(2)} m/s² (φ=${pt.accelAngleFromTangentDeg.toFixed(0)}°)`,
            );
            labelRibbon.sprite.visible = true;
            labelRibbon.sprite.position.set(0, wheelCy - diskWorldR - 0.52, 0.3);
          }
        } else if (p.mode === 'multi_radius') {
          // EK 5.2.A.3: 3 rigid probes on the same spoke sharing identical omega, alpha
          const cosT = Math.cos(ev.thetaCcwRad);
          const sinT = Math.sin(ev.thetaCcwRad);
          const tx = -sinT;
          const ty = cosT;
          const vSign = ev.omegaCcwRadS >= 0 ? 1 : -1;
          const atSign = ev.alphaCcwRadS2 >= 0 ? 1 : -1;

          // Shared linear scaling factor for all 3 probes so v_i visually scales strictly linearly with r_i
          const maxV = Math.max(
            0.5,
            ...ev.multiProbes.map((pr) => pr.linearSpeedMagMS),
          );
          const vGain = Math.min(0.42, 1.35 / maxV);

          let outerTipX = 0;
          let outerTipY = 0;
          let maxProbeRW = 0;

          ev.multiProbes.forEach((probe: PointLinearState52, idx: number) => {
            const rW = Math.max(0.24, Math.min(1.9, probe.radiusM * meterToWorld));
            const px = cosT * rW;
            const py = sinT * rW;

            probeMeshes[idx].position.set(px, py, 0.12);
            probeRings[idx].scale.set(rW, rW, 1);

            if (p.showArcRibbon) {
              probeSweptArcs[idx].update(0, 0, rW, ev.theta0CcwRad, ev.deltaThetaCcwRad, 0.08);
            } else {
              probeSweptArcs[idx].line.visible = false;
            }

            if (p.showVelocityVectors && probe.linearSpeedMagMS > 0.02) {
              const vLen = probe.linearSpeedMagMS * vGain;
              const vdx = tx * vSign * vLen;
              const vdy = ty * vSign * vLen;
              updateVectorArrow3D(probeVelArrows[idx], px, py, 0.15, vdx, vdy);

              if (rW >= maxProbeRW) {
                maxProbeRW = rW;
                outerTipX = px + vdx;
                outerTipY = py + vdy;
              }
            }

            if (p.showAccelVectors && probe.tangentialAccelMagMS2 > 0.02) {
              const atLen = vecScale(probe.tangentialAccelMagMS2, 0.34, 1.0);
              updateVectorArrow3D(
                probeAtArrows[idx],
                px,
                py,
                0.18,
                tx * atSign * atLen,
                ty * atSign * atLen,
              );
            }
          });

          // Linear speed profile line connecting axis (0,0) through all 3 v_i tips!
          if (p.showSpeedProfile && p.showVelocityVectors && Math.abs(ev.omegaCcwRadS) > 0.03) {
            speedEnvelopeLine.visible = true;
            const envAttr = speedEnvelopeGeom.getAttribute('position') as THREE.BufferAttribute;
            envAttr.setXYZ(0, 0, 0, 0.16);
            envAttr.setXYZ(1, outerTipX, outerTipY, 0.16);
            envAttr.needsUpdate = true;
            speedEnvelopeLine.computeLineDistances();
          }

          const [p1, , p3] = ev.multiProbes;
          labelMain.update(
            `Same ω = ${Math.abs(ev.omegaSignedRadS).toFixed(2)} rad/s (${ev.omegaSense})  |  v₃/v₁ = ${(p3.radiusM / p1.radiusM).toFixed(2)}×`,
          );
          labelMain.sprite.visible = true;
          labelMain.sprite.position.set(0, wheelCy + diskWorldR + 0.42, 0.3);

          labelRibbon.update(
            `P₁: v=${p1.linearSpeedMagMS.toFixed(2)}  •  P₂: v=${ev.multiProbes[1].linearSpeedMagMS.toFixed(2)}  •  P₃: v=${p3.linearSpeedMagMS.toFixed(2)} m/s`,
          );
          labelRibbon.sprite.visible = true;
          labelRibbon.sprite.position.set(0, wheelCy - diskWorldR - 0.46, 0.3);
        }
      } else {
        // =====================================================================
        // MODE 4: COUPLED BELT & PULLEY DRIVE (LO 5.2.A Linear <-> Rotational)
        // =====================================================================
        const { pulley1, pulley2, radiusRatioR1OverR2 } = ev.coupled;
        const x1 = -1.48;
        const x2 = 1.48;
        const y0 = 0.08;
        const scaleR = 1.0;
        const r1W = Math.max(0.35, Math.min(1.32, pulley1.radiusM * scaleR));
        const r2W = Math.max(0.35, Math.min(1.32, pulley2.radiusM * scaleR));

        pulley1Asm.root.position.set(x1, y0, 0);
        pulley1Asm.root.scale.set(r1W, r1W, 1);
        pulley1Asm.spokeGroup.rotation.z = pulley1.thetaCcwRad;

        pulley2Asm.root.position.set(x2, y0, 0);
        pulley2Asm.root.scale.set(r2W, r2W, 1);
        pulley2Asm.spokeGroup.rotation.z = pulley2.thetaCcwRad;

        pulley1SenseArc.update(x1, y0, r1W + 0.22, pulley1.omegaCcwRadS, 0.12);
        pulley2SenseArc.update(x2, y0, r2W + 0.22, pulley2.omegaCcwRadS, 0.12);

        // Update exact external tangent belt contour
        const beltPosAttr = beltGeom.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i <= BELT_SAMPLES; i++) {
          const pt = sampleCoupledBeltPoint(i / BELT_SAMPLES, x1, x2, y0, r1W, r2W);
          beltPosAttr.setXYZ(i, pt.x, pt.y, 0.06);
        }
        beltPosAttr.needsUpdate = true;

        // Animate tracer beads along exact arc length Delta s = R1 * Delta theta1
        const perimeterW = getCoupledBeltPerimeter(x1, x2, r1W, r2W);
        const arcOffsetW = pulley1.deltaThetaCcwRad * r1W;
        const baseFrac = arcOffsetW / Math.max(0.1, perimeterW);
        for (let i = 0; i < BELT_BEADS; i++) {
          const frac = baseFrac + i / BELT_BEADS;
          const pt = sampleCoupledBeltPoint(frac, x1, x2, y0, r1W, r2W);
          beltBeads[i].position.set(pt.x, pt.y, 0.09);
        }

        // Top belt linear velocity & tangential acceleration arrows
        const beltSpeedCcw = pulley1.radiusM * pulley1.omegaCcwRadS;
        const beltAtCcw = pulley1.radiusM * pulley1.alphaCcwRadS2;
        const topMidY = y0 + (r1W + r2W) * 0.5 + 0.34;

        if (p.showVelocityVectors && Math.abs(beltSpeedCcw) > 0.02) {
          const dirX = beltSpeedCcw > 0 ? -1 : 1; // CCW rotation moves top belt leftward
          const len = vecScale(Math.abs(beltSpeedCcw), 0.45, 1.4);
          updateVectorArrow3D(beltVelArrow, 0, topMidY, 0.16, dirX * len, 0);
        } else {
          beltVelArrow.group.visible = false;
        }

        if (p.showAccelVectors && Math.abs(beltAtCcw) > 0.02) {
          const dirX = beltAtCcw > 0 ? -1 : 1;
          const len = vecScale(Math.abs(beltAtCcw), 0.52, 1.15);
          updateVectorArrow3D(beltAtArrow, 0, topMidY + 0.28, 0.16, dirX * len, 0);
        } else {
          beltAtArrow.group.visible = false;
        }

        // Callout labels for Pulley 1, Pulley 2, and Shared Belt (evenly aligned with dock clearance)
        const maxR = Math.max(r1W, r2W);
        labelBelt.update(
          `Shared Belt: v = ${pulley1.linearSpeedMagMS.toFixed(2)} m/s  |  ω₂/ω₁ = R₁/R₂ = ${radiusRatioR1OverR2.toFixed(2)}×`,
        );
        labelBelt.sprite.visible = true;
        labelBelt.sprite.position.set(0, y0 + maxR + 0.9, 0.3);

        const bottomLabelY = y0 - maxR - 0.58;
        labelPulley1.update(
          `P1 (R₁=${pulley1.radiusM.toFixed(2)}m): ω₁=${Math.abs(pulley1.omegaSignedRadS).toFixed(2)} rad/s`,
        );
        labelPulley1.sprite.visible = true;
        labelPulley1.sprite.position.set(-1.38, bottomLabelY, 0.3);

        labelPulley2.update(
          `P2 (R₂=${pulley2.radiusM.toFixed(2)}m): ω₂=${Math.abs(pulley2.omegaSignedRadS).toFixed(2)} rad/s`,
        );
        labelPulley2.sprite.visible = true;
        labelPulley2.sprite.position.set(1.38, bottomLabelY, 0.3);
      }
    };

    let disposed = false;
    let rafId: number | null = null;
    let timerId: number | null = null;
    let scheduled = false;

    const renderFrame = () => {
      scheduled = false;
      rafId = null;
      timerId = null;
      if (disposed) return;
      syncSceneToState();
      const activeCam = stateRef.current.viewMode === '2d' ? orthoCam : perspCam;
      controls.enabled = stateRef.current.viewMode === '3d';
      if (controls.enabled) {
        controls.update();
      }
      renderer.render(scene, activeCam);
    };

    const scheduleRender = () => {
      if (disposed || scheduled) return;
      scheduled = true;
      if (isSoftwareGl) {
        timerId = window.setTimeout(renderFrame, 65);
      } else {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    requestRedrawRef.current = scheduleRender;
    controls.addEventListener('change', scheduleRender);

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 1280;
      const h = container.clientHeight || 800;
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

    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    // Initial render
    scheduleRender();

    return () => {
      disposed = true;
      requestRedrawRef.current = null;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (timerId !== null) window.clearTimeout(timerId);
      resizeObs.disconnect();
      controls.removeEventListener('change', scheduleRender);
      unregisterSceneCamera();
      controls.dispose();

      for (const lb of allLabels) lb.dispose();
      protractorTex.dispose();
      rulerTex.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.LineLoop) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Trigger render whenever React props change
  useEffect(() => {
    stateRef.current = { params, evaluation, viewMode };
    requestRedrawRef.current?.();
  }, [params, evaluation, viewMode]);

  return (
    <div
      ref={containerRef}
      data-testid="linrot52-viewport"
      className="w-full h-full relative overflow-hidden bg-[var(--surface-canvas)]"
    />
  );
}
