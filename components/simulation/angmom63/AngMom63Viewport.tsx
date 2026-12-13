'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  cleanZero,
  evaluateComparisonScheduleImpulseAt,
  evaluateComparisonScheduleTorque,
  evaluateImpulseAntiderivative,
  evaluateImpulseTorqueAt,
  type AngMom63Mode,
  type AngMom63Params,
  type AngMom63Result,
  type RigidShapeId,
  type TimeTorquePoint,
} from '@/lib/physics/ang-mom-6-3';

export interface AngMom63ViewportProps {
  params: AngMom63Params;
  result: AngMom63Result;
  viewMode: '3d' | '2d';
  resetSimNonce: number;
}

function createBrushedMetalBump(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const v = 112 + ((y * 37) % 30);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, 256, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createLabelSprite(
  text: string,
  color: string,
  bgColor = 'rgba(4, 16, 13, 0.94)',
  scaleX = 1.9,
  scaleY = 0.34,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const hPx = 96;
  const aspect = Math.max(1.5, scaleX / Math.max(0.15, scaleY));
  const wPx = Math.round(hPx * aspect);
  canvas.width = wPx;
  canvas.height = hPx;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = bgColor;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.5;

    const r = 16;
    const x = 6;
    const y = 6;
    const w = canvas.width - 12;
    const h = canvas.height - 12;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    let fontSize = 31;
    ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    while (ctx.measureText(text).width > w - 24 && fontSize > 14) {
      fontSize -= 2;
      ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    }
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleX, scaleY, 1);
  sprite.renderOrder = 25;
  return sprite;
}

function createVectorArrow(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  colorHex: number,
  shaftRadius = 0.036,
): THREE.Group {
  const g = new THREE.Group();
  if (length < 0.08 || dir.lengthSq() < 1e-8) return g;
  const u = dir.clone().normalize();
  const headLen = Math.min(0.26, Math.max(0.14, length * 0.28));
  const shaftLen = Math.max(0.04, length - headLen);

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.48,
    roughness: 0.25,
    metalness: 0.22,
  });

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(shaftRadius, shaftRadius, shaftLen, 12),
    mat,
  );
  shaft.position.y = shaftLen / 2;
  g.add(shaft);

  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(shaftRadius * 2.45, headLen, 14),
    mat,
  );
  cone.position.y = shaftLen + headLen / 2;
  g.add(cone);

  g.position.copy(origin);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), u);
  return g;
}

function createCurvedXYArcArrow(
  center: THREE.Vector3,
  radius: number,
  ccw: boolean,
  colorHex: number,
  spanRad = Math.PI * 0.55,
  startAngle = Math.PI * 0.2,
  tubeRadius = 0.032,
): THREE.Group {
  const g = new THREE.Group();
  const clampedSpan = Math.max(0.15, Math.min(Math.PI * 1.85, Math.abs(spanRad)));
  const segments = 28;
  const pts: THREE.Vector3[] = [];
  const dirSign = ccw ? 1 : -1;
  for (let i = 0; i <= segments; i++) {
    const a = startAngle + dirSign * (i / segments) * clampedSpan;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tubeGeo = new THREE.TubeGeometry(curve, 28, tubeRadius, 10, false);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  g.add(new THREE.Mesh(tubeGeo, mat));

  const endPt = pts[pts.length - 1];
  const prevPt = pts[pts.length - 2];
  const tangent = new THREE.Vector3().subVectors(endPt, prevPt).normalize();
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(tubeRadius * 2.65, tubeRadius * 6.2, 12),
    mat,
  );
  cone.position.copy(endPt);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
  g.add(cone);

  g.position.copy(center);
  return g;
}

function createPedestalStand(
  centerX: number,
  hubY: number,
  accentHex: number,
  metalBump: THREE.CanvasTexture,
): THREE.Group {
  const stand = new THREE.Group();

  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x0d1c19,
    roughness: 0.45,
    metalness: 0.55,
    bumpMap: metalBump,
    bumpScale: 0.012,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.4,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x2a3b38,
    roughness: 0.35,
    metalness: 0.78,
    bumpMap: metalBump,
    bumpScale: 0.015,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a441,
    roughness: 0.28,
    metalness: 0.85,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.24, 1.02), plinthMat);
  base.position.set(centerX, -2.28, -0.34);
  stand.add(base);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.045, 0.06), trimMat);
  trim.position.set(centerX, -2.18, 0.17);
  stand.add(trim);

  const colH = hubY - -2.16 + 0.12;
  const col = new THREE.Mesh(new THREE.BoxGeometry(0.26, colH, 0.26), steelMat);
  col.position.set(centerX, -2.16 + colH / 2, -0.44);
  stand.add(col);

  const housing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.24, 0.34, 20),
    steelMat,
  );
  housing.rotation.x = Math.PI / 2;
  housing.position.set(centerX, hubY, -0.3);
  stand.add(housing);

  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.86, 18), brassMat);
  axle.rotation.x = Math.PI / 2;
  axle.position.set(centerX, hubY, 0.02);
  stand.add(axle);

  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext('2d');
  if (sctx) {
    const grad = sctx.createRadialGradient(64, 64, 10, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0,0,0,0.52)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 128, 128);
  }
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.38, 28),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.set(centerX, -2.385, -0.2);
  stand.add(shadowDisc);

  return stand;
}

function createRigidRotorMesh(
  shape: RigidShapeId,
  radius: number,
  axisOffsetVisual: number,
  accentHex: number,
  metalBump: THREE.CanvasTexture,
): THREE.Group {
  const rotor = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x3b4d4a,
    roughness: 0.32,
    metalness: 0.82,
    bumpMap: metalBump,
    bumpScale: 0.015,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.25,
    roughness: 0.24,
    metalness: 0.78,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.26,
    metalness: 0.88,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x162421,
    roughness: 0.58,
    metalness: 0.42,
  });

  // Child group offset by +axisOffsetVisual along local X so the pivot axle stays at (0,0)
  // while the body's Center of Mass orbits at radius d = axisOffsetVisual!
  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(axisOffsetVisual, 0, 0);

  if (shape === 'solid_disk') {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.24, 40), bodyMat);
    disc.rotation.x = Math.PI / 2;
    bodyGroup.add(disc);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.96, 0.055, 14, 40), rimMat);
    rim.position.z = 0.08;
    bodyGroup.add(rim);

    // 4 machined grooves + brass rim marker
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.72, 0.06, 0.26), darkMat);
      spoke.position.set(Math.cos(ang) * radius * 0.45, Math.sin(ang) * radius * 0.45, 0);
      spoke.rotation.z = ang;
      bodyGroup.add(spoke);
    }
    const marker = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.3, 14), brassMat);
    marker.rotation.x = Math.PI / 2;
    marker.position.set(radius * 0.78, 0, 0);
    bodyGroup.add(marker);
  } else if (shape === 'thin_hoop') {
    const outer = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.11, 18, 44), rimMat);
    bodyGroup.add(outer);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.88, 0.035, 12, 40), bodyMat);
    bodyGroup.add(inner);
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3;
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, radius * 1.9, 8), darkMat);
      wire.rotation.z = ang;
      bodyGroup.add(wire);
    }
    const marker = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), brassMat);
    marker.position.set(radius, 0, 0.08);
    bodyGroup.add(marker);
  } else if (shape === 'solid_sphere') {
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.86, 30, 22), bodyMat);
    bodyGroup.add(sphere);
    const bandA = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.87, 0.038, 12, 36), rimMat);
    bodyGroup.add(bandA);
    const bandB = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.87, 0.032, 12, 36), brassMat);
    bandB.rotation.y = Math.PI / 2;
    bodyGroup.add(bandB);
  } else {
    // Uniform rod of length 2*radius
    const rod = new THREE.Mesh(new THREE.BoxGeometry(radius * 2.1, 0.18, 0.2), bodyMat);
    bodyGroup.add(rod);
    const endA = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 16), rimMat);
    endA.rotation.x = Math.PI / 2;
    endA.position.set(radius * 1.05, 0, 0);
    bodyGroup.add(endA);
    const endB = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 16), brassMat);
    endB.rotation.x = Math.PI / 2;
    endB.position.set(-radius * 1.05, 0, 0);
    bodyGroup.add(endB);
  }

  // Center of Mass marker dot
  const cmDot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), brassMat);
  cmDot.position.z = 0.17;
  bodyGroup.add(cmDot);

  rotor.add(bodyGroup);

  // Axis clamp / parallel-axis linkage bar if d > 0.04
  if (axisOffsetVisual > 0.04) {
    const linkBar = new THREE.Mesh(
      new THREE.BoxGeometry(axisOffsetVisual, 0.07, 0.1),
      brassMat,
    );
    linkBar.position.set(axisOffsetVisual * 0.5, 0, 0.16);
    rotor.add(linkBar);
  }

  const pivotCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.34, 18),
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 0.4,
      roughness: 0.25,
      metalness: 0.7,
    }),
  );
  pivotCollar.rotation.x = Math.PI / 2;
  rotor.add(pivotCollar);

  return rotor;
}

function createFlywheelRotor(
  radius: number,
  accentHex: number,
  metalBump: THREE.CanvasTexture,
): THREE.Group {
  return createRigidRotorMesh('solid_disk', radius, 0, accentHex, metalBump);
}

function create3DGraphPlate(
  originX: number,
  originY: number,
  plateW: number,
  plateH: number,
  title: string,
  titleColor: string,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  curves: Array<{
    pts: Array<{ x: number; y: number }>;
    colorHex: number;
    shadeSignedArea?: boolean;
  }>,
): {
  group: THREE.Group;
  mapX: (x: number) => number;
  mapY: (y: number) => number;
} {
  const g = new THREE.Group();

  // Deep obsidian-emerald unlit backing plate so it stays dark & high-contrast under RoomEnvironment
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(plateW + 0.34, plateH + 0.44),
    new THREE.MeshBasicMaterial({
      color: 0x051410,
      side: THREE.DoubleSide,
    }),
  );
  plate.position.set(originX + plateW / 2, originY + plateH / 2, -0.05);
  g.add(plate);

  // Crisp emerald perimeter border frame
  const bx0 = originX - 0.17;
  const bx1 = originX + plateW + 0.17;
  const by0 = originY - 0.22;
  const by1 = originY + plateH + 0.22;
  const borderGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(bx0, by0, -0.03),
    new THREE.Vector3(bx1, by0, -0.03),
    new THREE.Vector3(bx1, by1, -0.03),
    new THREE.Vector3(bx0, by1, -0.03),
  ]);
  g.add(
    new THREE.LineLoop(
      borderGeo,
      new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.42 }),
    ),
  );

  const mapX = (x: number) => {
    const span = Math.max(1e-5, xMax - xMin);
    return originX + ((x - xMin) / span) * plateW;
  };
  const mapY = (y: number) => {
    const span = Math.max(1e-5, yMax - yMin);
    return originY + ((y - yMin) / span) * plateH;
  };

  // Horizontal subtle gridlines
  const gridMat = new THREE.LineBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.14,
  });
  for (const frac of [0.25, 0.75]) {
    const gy = originY + frac * plateH;
    g.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(originX, gy, -0.015),
          new THREE.Vector3(originX + plateW, gy, -0.015),
        ]),
        gridMat,
      ),
    );
  }

  // Zero axis line
  const zeroY = Math.max(originY, Math.min(originY + plateH, mapY(0)));
  const axisMat = new THREE.LineBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.58 });
  g.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(originX, zeroY, 0),
        new THREE.Vector3(originX + plateW, zeroY, 0),
      ]),
      axisMat,
    ),
  );
  // Left vertical axis
  g.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(originX, originY, 0),
        new THREE.Vector3(originX, originY + plateH, 0),
      ]),
      axisMat,
    ),
  );

  for (const c of curves) {
    if (c.pts.length < 2) continue;

    if (c.shadeSignedArea) {
      const posPositions: number[] = [];
      const negPositions: number[] = [];
      for (let i = 0; i < c.pts.length - 1; i++) {
        const a = c.pts[i];
        const b = c.pts[i + 1];
        const x1 = mapX(a.x);
        const x2 = mapX(b.x);
        const y1 = mapY(a.y);
        const y2 = mapY(b.y);
        const target = 0.5 * (a.y + b.y) >= 0 ? posPositions : negPositions;
        target.push(x1, zeroY, 0.01, x1, y1, 0.01, x2, y2, 0.01);
        target.push(x1, zeroY, 0.01, x2, y2, 0.01, x2, zeroY, 0.01);
      }
      if (posPositions.length > 0) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(posPositions, 3));
        g.add(
          new THREE.Mesh(
            geo,
            new THREE.MeshBasicMaterial({
              color: 0x10b981,
              transparent: true,
              opacity: 0.32,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          ),
        );
      }
      if (negPositions.length > 0) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(negPositions, 3));
        g.add(
          new THREE.Mesh(
            geo,
            new THREE.MeshBasicMaterial({
              color: 0xf43f5e,
              transparent: true,
              opacity: 0.34,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          ),
        );
      }
    }

    const linePts = c.pts.map((pt) => new THREE.Vector3(mapX(pt.x), mapY(pt.y), 0.03));
    g.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(linePts),
        new THREE.LineBasicMaterial({ color: c.colorHex }),
      ),
    );
  }

  const label = createLabelSprite(title, titleColor, 'rgba(4, 16, 13, 0.94)', 2.15, 0.28);
  label.position.set(originX + plateW / 2, originY + plateH + 0.16, 0.06);
  g.add(label);

  return { group: g, mapX, mapY };
}

function createSignedColumn(
  x: number,
  baseY: number,
  value: number,
  maxScale: number,
  maxH: number,
  label: string,
  colorHex: number,
  labelYOffset = 0,
): THREE.Group {
  const g = new THREE.Group();
  const h = Math.max(0.08, (Math.abs(value) / Math.max(1, maxScale)) * maxH);
  const isNeg = value < -0.02;

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.36,
    roughness: 0.28,
    metalness: 0.45,
  });
  const col = new THREE.Mesh(new THREE.BoxGeometry(0.4, h, 0.4), mat);
  col.position.set(x, isNeg ? baseY - h / 2 : baseY + h / 2, 0);
  g.add(col);

  const hexStr = `#${colorHex.toString(16).padStart(6, '0')}`;
  const sprite = createLabelSprite(label, hexStr, 'rgba(4, 16, 13, 0.95)', 0.94, 0.24);
  sprite.position.set(
    x,
    (isNeg ? baseY - h - 0.22 : baseY + h + 0.22) + labelYOffset,
    0.1,
  );
  g.add(sprite);

  return g;
}

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Line || child instanceof THREE.LineLoop) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        if (!m) return;
        const sm = m as THREE.MeshStandardMaterial;
        sm.map?.dispose();
        m.dispose();
      });
    } else if (child instanceof THREE.Sprite) {
      child.material.map?.dispose();
      child.material.dispose();
    }
  });
}

export function AngMom63Viewport({
  params,
  result,
  viewMode,
  resetSimNonce,
}: AngMom63ViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const paramsRef = useRef(params);
  const resultRef = useRef(result);
  const viewModeRef = useRef(viewMode);

  const rebuildSceneRef = useRef<(() => void) | null>(null);
  const updateCameraModeRef = useRef<(() => void) | null>(null);
  const animStateRef = useRef({
    rotorAngleA: 0,
    rotorAngleB: 0,
    sweepFrac: 0.35,
    particlePhase: 0.3,
  });

  useEffect(() => {
    animStateRef.current.rotorAngleA = 0;
    animStateRef.current.rotorAngleB = 0;
    animStateRef.current.sweepFrac = 0.0;
    animStateRef.current.particlePhase = 0.25;
  }, [resetSimNonce, params.mode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const aspect = width / Math.max(1, height);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040c0a);
    scene.fog = new THREE.FogExp2(0x040c0a, 0.022);

    const perspCamera = new THREE.PerspectiveCamera(42, aspect, 0.1, 120);
    perspCamera.position.set(0.35, 1.35, 10.6);

    const frustumSize = 8.4;
    const orthoCamera = new THREE.OrthographicCamera(
      (-frustumSize * aspect) / 2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      120,
    );
    orthoCamera.position.set(0.3, 0.05, 14);
    orthoCamera.lookAt(0.3, 0.05, 0);

    let activeCamera: THREE.Camera = viewModeRef.current === '2d' ? orthoCamera : perspCamera;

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
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const controls = new OrbitControls(perspCamera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.target.set(0.28, -0.05, 0);
    controls.minDistance = 4.5;
    controls.maxDistance = 24;
    controls.update();

    // Studio warm key + cool hemisphere fill + emerald rim light
    const hemiLight = new THREE.HemisphereLight(0xd1fae5, 0x061914, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.38);
    keyLight.position.set(6, 9, 8);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x34d399, 0.58);
    rimLight.position.set(-7, 4, -5);
    scene.add(rimLight);

    // Grounded lab bench floor & coordinate grid
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x061411,
      roughness: 0.72,
      metalness: 0.25,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 22), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -2.41, 0);
    scene.add(floor);

    const grid = new THREE.GridHelper(28, 28, 0x10b981, 0x0d2b24);
    grid.position.set(0, -2.39, 0);
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.28;
    scene.add(grid);

    const metalBump = createBrushedMetalBump();
    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);

    // Animated handles populated by rebuildScene
    let rotorAMesh: THREE.Group | null = null;
    let rotorBMesh: THREE.Group | null = null;
    let particleGliderGroup: THREE.Group | null = null;
    let particleRLine: THREE.Line | null = null;
    let particleRLoopCoords: { refX: number; refY: number; trackY: number } | null = null;
    let impulseCursorTop: THREE.Mesh | null = null;
    let impulseCursorBot: THREE.Mesh | null = null;
    let impulseTangentLine: THREE.Line | null = null;
    let impulseMapTop: { mapX: (x: number) => number; mapY: (y: number) => number } | null = null;
    let impulseMapBot: { mapX: (x: number) => number; mapY: (y: number) => number } | null = null;
    let compCursorTop: THREE.Mesh | null = null;
    let compMapTop: { mapX: (x: number) => number; mapY: (y: number) => number } | null = null;

    const rebuildScene = () => {
      while (dynamicGroup.children.length > 0) {
        const child = dynamicGroup.children[0];
        dynamicGroup.remove(child);
        disposeObject3D(child);
      }
      rotorAMesh = null;
      rotorBMesh = null;
      particleGliderGroup = null;
      particleRLine = null;
      particleRLoopCoords = null;
      impulseCursorTop = null;
      impulseCursorBot = null;
      impulseTangentLine = null;
      impulseMapTop = null;
      impulseMapBot = null;
      compCursorTop = null;
      compMapTop = null;

      const p = paramsRef.current;
      const res = resultRef.current;

      // ============== MODE 1: RIGID BODY L = Iω & AXIS SHIFT ==============
      if (p.mode === 'rigid_body') {
        const rb = res.rigidBody;
        const cx = -1.35;
        const cy = -0.15;
        const visRadius = 0.92 + (rb.radiusM - 0.4) * 0.42;
        const visOffset = rb.axisOffsetM * 0.72;

        dynamicGroup.add(createPedestalStand(cx, cy, 0x10b981, metalBump));

        const rotor = createRigidRotorMesh(rb.shape, visRadius, visOffset, 0x10b981, metalBump);
        rotor.position.set(cx, cy, 0);
        rotor.rotation.z = animStateRef.current.rotorAngleA;
        dynamicGroup.add(rotor);
        rotorAMesh = rotor;

        // Curved ω rotation arc & right-hand-rule axial L vector
        if (p.showVectors && Math.abs(rb.omegaRadS) > 0.05) {
          const isPos = rb.omegaRadS > 0;
          const vecCol = isPos ? 0x34d399 : 0xfb7185;
          const arc = createCurvedXYArcArrow(
            new THREE.Vector3(cx, cy, 0.25),
            visRadius + 0.34,
            isPos,
            vecCol,
            Math.PI * 0.52,
            isPos ? Math.PI * 0.18 : Math.PI * 0.72,
          );
          dynamicGroup.add(arc);

          // Axial L vector along +Z (out of page, CCW) or -Z (into page, CW)
          const lLen = Math.min(2.3, 0.65 + Math.abs(rb.angularMomentumAxisKgM2S) * 0.032);
          const lDir = new THREE.Vector3(0, 0, isPos ? 1 : -1);
          const lOrigin = new THREE.Vector3(cx, cy, isPos ? 0.2 : -0.2);
          dynamicGroup.add(createVectorArrow(lOrigin, lDir, lLen, vecCol, 0.055));

          const lBadge = createLabelSprite(
            `L_axis = ${rb.angularMomentumAxisKgM2S >= 0 ? '+' : ''}${rb.angularMomentumAxisKgM2S.toFixed(1)} kg·m²/s (${isPos ? '+z' : '−z'})`,
            isPos ? '#6ee7b7' : '#fda4af',
            'rgba(4, 16, 13, 0.94)',
            2.5,
            0.33,
          );
          lBadge.position.set(cx, cy + visRadius + 0.76, 0.2);
          dynamicGroup.add(lBadge);
        }

        const shapeTag = createLabelSprite(
          `${rb.shapeLabel}  (${rb.shapeFactorLabel})`,
          '#a7f3d0',
          'rgba(4, 16, 13, 0.94)',
          2.5,
          0.32,
        );
        shapeTag.position.set(cx, -2.02, 0.25);
        dynamicGroup.add(shapeTag);

        if (rb.axisOffsetM > 0.02) {
          const offsetTag = createLabelSprite(
            `Axis Shift d = ${rb.axisOffsetM.toFixed(2)} m  ⇒  I = ${rb.axisRatio.toFixed(2)}× I_cm`,
            '#fde68a',
            'rgba(4, 16, 13, 0.94)',
            2.45,
            0.31,
          );
          offsetTag.position.set(cx, cy - visRadius - 0.5, 0.2);
          dynamicGroup.add(offsetTag);
        }

        // Right-side 3D comparison columns (L_cm vs L_axis and I_cm vs I_axis)
        if (p.showColumns) {
          const baseY = -1.65;
          const maxL = Math.max(18, Math.abs(rb.angularMomentumAxisKgM2S) * 1.15);
          const colBase = new THREE.Mesh(
            new THREE.BoxGeometry(2.8, 0.08, 0.8),
            new THREE.MeshStandardMaterial({ color: 0x0d211d, roughness: 0.5, metalness: 0.5 }),
          );
          colBase.position.set(1.85, baseY - 0.04, 0);
          dynamicGroup.add(colBase);

          dynamicGroup.add(
            createSignedColumn(
              1.0,
              baseY,
              rb.angularMomentumCmKgM2S,
              maxL,
              2.25,
              `L_cm ${rb.angularMomentumCmKgM2S.toFixed(1)}`,
              0x38bdf8,
              0,
            ),
          );
          dynamicGroup.add(
            createSignedColumn(
              1.85,
              baseY,
              rb.angularMomentumAxisKgM2S,
              maxL,
              2.25,
              `L_axis ${rb.angularMomentumAxisKgM2S.toFixed(1)}`,
              rb.angularMomentumAxisKgM2S >= 0 ? 0x10b981 : 0xf43f5e,
              0.24,
            ),
          );
          dynamicGroup.add(
            createSignedColumn(
              2.7,
              baseY,
              rb.inertiaAxisKgM2,
              Math.max(8, rb.inertiaAxisKgM2 * 1.2),
              2.1,
              `I ${rb.inertiaAxisKgM2.toFixed(2)}`,
              0xfbbf24,
              0,
            ),
          );

          const colTitle = createLabelSprite(
            'Axis Choice Impact (EK 6.3.A.2.i)',
            '#a7f3d0',
            'rgba(4, 16, 13, 0.94)',
            2.35,
            0.3,
          );
          colTitle.position.set(1.85, 1.55, 0.1);
          dynamicGroup.add(colTitle);
        }
        return;
      }

      // ============== MODE 2: STRAIGHT-LINE PARTICLE L = r × p ==============
      if (p.mode === 'point_particle') {
        const pp = res.pointParticle;
        const trackY = -0.55;
        const scaleX = 0.82; // world units per meter
        const refWorldX = pp.refXM * scaleX;
        const refWorldY = trackY + pp.impactParamM * scaleX;

        // Horizontal Air-Track Rail
        const railMat = new THREE.MeshStandardMaterial({
          color: 0x1e322e,
          roughness: 0.35,
          metalness: 0.78,
          bumpMap: metalBump,
          bumpScale: 0.01,
        });
        const rail = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.14, 0.44), railMat);
        rail.position.set(0.2, trackY - 0.14, 0);
        dynamicGroup.add(rail);

        // Track edge trim
        const railGlow = new THREE.Mesh(
          new THREE.BoxGeometry(6.42, 0.03, 0.04),
          new THREE.MeshBasicMaterial({ color: 0x10b981 }),
        );
        railGlow.position.set(0.2, trackY - 0.07, 0.22);
        dynamicGroup.add(railGlow);

        // Two support legs under track
        for (const lx of [-2.4, 2.8]) {
          const legH = trackY - 0.2 - -2.38;
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, legH, 0.28), railMat);
          leg.position.set(lx, -2.38 + legH / 2, 0);
          dynamicGroup.add(leg);
        }

        // Reference Point P (movable brass/emerald pivot target)
        const pivotGroup = new THREE.Group();
        pivotGroup.position.set(refWorldX, refWorldY, 0);
        const pivotCore = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.14, 0.24, 20),
          new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            emissive: 0xfbbf24,
            emissiveIntensity: 0.4,
            roughness: 0.25,
            metalness: 0.85,
          }),
        );
        pivotCore.rotation.x = Math.PI / 2;
        pivotGroup.add(pivotCore);
        const pivotRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.24, 0.032, 12, 28),
          new THREE.MeshStandardMaterial({
            color: 0x34d399,
            emissive: 0x34d399,
            emissiveIntensity: 0.45,
          }),
        );
        pivotGroup.add(pivotRing);
        dynamicGroup.add(pivotGroup);

        const pLabel = createLabelSprite(
          `Pivot P  (r_⊥ = ${pp.impactParamM.toFixed(2)} m)`,
          '#fde68a',
          'rgba(4, 16, 13, 0.95)',
          2.05,
          0.3,
        );
        pLabel.position.set(refWorldX, refWorldY + (pp.impactParamM >= 0 ? 0.48 : -0.48), 0.15);
        dynamicGroup.add(pLabel);

        // Perpendicular lever arm drop-line r_perp from Pivot P straight to line of motion
        if (p.showLeverArm && Math.abs(pp.impactParamM) > 0.04) {
          const dropGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(refWorldX, refWorldY, 0.06),
            new THREE.Vector3(refWorldX, trackY, 0.06),
          ]);
          const dropLine = new THREE.Line(
            dropGeo,
            new THREE.LineDashedMaterial({
              color: 0x38bdf8,
              dashSize: 0.12,
              gapSize: 0.07,
            }),
          );
          dropLine.computeLineDistances();
          dynamicGroup.add(dropLine);

          // Right-angle corner square at track foot
          const sq = 0.16;
          const sy = pp.impactParamM > 0 ? 1 : -1;
          const cornerGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(refWorldX, trackY + sy * sq, 0.07),
            new THREE.Vector3(refWorldX + sq, trackY + sy * sq, 0.07),
            new THREE.Vector3(refWorldX + sq, trackY, 0.07),
          ]);
          dynamicGroup.add(
            new THREE.Line(cornerGeo, new THREE.LineBasicMaterial({ color: 0x38bdf8 })),
          );

          const rPerpLabel = createLabelSprite(
            `r_⊥ = r sin φ = ${Math.abs(pp.impactParamM).toFixed(2)} m`,
            '#7dd3fc',
            'rgba(4, 16, 13, 0.94)',
            2.1,
            0.29,
          );
          rPerpLabel.position.set(refWorldX + 1.18, (refWorldY + trackY) * 0.5, 0.12);
          dynamicGroup.add(rPerpLabel);
        }

        // Axial Angular Momentum Vector L = r × p sprouting from Pivot P along +z / -z
        if (p.showVectors && !pp.isCollinearZero) {
          const isPos = pp.angularMomentumZKgM2S > 0;
          const lCol = isPos ? 0x34d399 : 0xfb7185;
          const lLen = Math.min(2.1, 0.6 + Math.abs(pp.angularMomentumZKgM2S) * 0.055);
          dynamicGroup.add(
            createVectorArrow(
              new THREE.Vector3(refWorldX, refWorldY, isPos ? 0.14 : -0.14),
              new THREE.Vector3(0, 0, isPos ? 1 : -1),
              lLen,
              lCol,
              0.052,
            ),
          );
        }

        // Moving Straight-Line Glider Puck with Momentum Vector p = mv
        const glider = new THREE.Group();
        const puckBody = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.26, 0.18, 26),
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0284c7,
            emissiveIntensity: 0.35,
            roughness: 0.24,
            metalness: 0.78,
          }),
        );
        puckBody.rotation.x = Math.PI / 2;
        glider.add(puckBody);

        const puckCap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, 0.24, 18),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.85 }),
        );
        puckCap.rotation.x = Math.PI / 2;
        glider.add(puckCap);

        // Linear momentum vector p = mv along +X
        if (p.showVectors) {
          const pLen = Math.min(1.85, 0.65 + pp.linearMomentumKgMS * 0.05);
          glider.add(
            createVectorArrow(
              new THREE.Vector3(0.26, 0, 0.06),
              new THREE.Vector3(1, 0, 0),
              pLen,
              0x38bdf8,
              0.042,
            ),
          );
          const pTag = createLabelSprite(
            `p = mv = ${pp.linearMomentumKgMS.toFixed(1)} kg·m/s`,
            '#7dd3fc',
            'rgba(4, 16, 13, 0.94)',
            2.1,
            0.29,
          );
          pTag.position.set(0.26 + pLen * 0.5, -0.42, 0.12);
          glider.add(pTag);
        }

        const initGliderX = pp.posXM * scaleX;
        glider.position.set(initGliderX, trackY + 0.08, 0.05);
        dynamicGroup.add(glider);
        particleGliderGroup = glider;

        // Dynamic radial position vector r from Pivot P to Glider
        const rLineGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(refWorldX, refWorldY, 0.08),
          new THREE.Vector3(initGliderX, trackY + 0.08, 0.08),
        ]);
        const rLine = new THREE.Line(
          rLineGeo,
          new THREE.LineBasicMaterial({ color: 0xfbbf24 }),
        );
        dynamicGroup.add(rLine);
        particleRLine = rLine;
        particleRLoopCoords = { refX: refWorldX, refY: refWorldY, trackY: trackY + 0.08 };

        // Top summary badge showing constancy of L = r_perp * m * v
        const LBadge = createLabelSprite(
          pp.isCollinearZero
            ? 'r_⊥ = 0  ⇒  L = r × p = 0.0 kg·m²/s (Collinear!)'
            : `L_z = r m v sin φ = r_⊥ m v = ${pp.angularMomentumZKgM2S >= 0 ? '+' : ''}${pp.angularMomentumZKgM2S.toFixed(1)} kg·m²/s (Constant!)`,
          pp.isCollinearZero ? '#fde68a' : pp.angularMomentumZKgM2S > 0 ? '#6ee7b7' : '#fda4af',
          'rgba(4, 16, 13, 0.95)',
          3.4,
          0.34,
        );
        LBadge.position.set(0.2, -2.02, 0.2);
        dynamicGroup.add(LBadge);
        return;
      }

      // ============== MODE 3: ANGULAR IMPULSE & ΔL = ∫ τ dt ==============
      if (p.mode === 'impulse_theorem') {
        const imp = res.impulseTheorem;
        const cx = -2.0;
        const cy = -0.1;

        dynamicGroup.add(createPedestalStand(cx, cy, 0x10b981, metalBump));
        const rotor = createFlywheelRotor(1.06, 0x10b981, metalBump);
        rotor.position.set(cx, cy, 0);
        rotor.rotation.z = animStateRef.current.rotorAngleA;
        dynamicGroup.add(rotor);
        rotorAMesh = rotor;

        if (p.showVectors) {
          // Impulse vector direction matches average torque (EK 6.3.B.2)
          if (Math.abs(imp.exactImpulseNms) > 0.05) {
            const posJ = imp.exactImpulseNms > 0;
            const jCol = posJ ? 0xfbbf24 : 0xfb7185;
            dynamicGroup.add(
              createCurvedXYArcArrow(
                new THREE.Vector3(cx, cy, 0.22),
                1.34,
                posJ,
                jCol,
                Math.PI * 0.56,
                posJ ? Math.PI * 0.16 : Math.PI * 0.72,
              ),
            );
          }

          // Axial L_f vector
          if (Math.abs(imp.lFinalKgM2S) > 0.05) {
            const posL = imp.lFinalKgM2S > 0;
            const lLen = Math.min(2.0, 0.55 + Math.abs(imp.lFinalKgM2S) * 0.03);
            dynamicGroup.add(
              createVectorArrow(
                new THREE.Vector3(cx, cy, posL ? 0.2 : -0.2),
                new THREE.Vector3(0, 0, posL ? 1 : -1),
                lLen,
                posL ? 0x34d399 : 0xf43f5e,
                0.05,
              ),
            );
          }
        }

        const rotorLabel = createLabelSprite(
          `J = ΔL = ${imp.exactImpulseNms >= 0 ? '+' : ''}${imp.exactImpulseNms.toFixed(1)} N·m·s`,
          imp.exactImpulseNms >= 0 ? '#6ee7b7' : '#fda4af',
          'rgba(4, 16, 13, 0.94)',
          2.15,
          0.31,
        );
        rotorLabel.position.set(cx, -2.02, 0.2);
        dynamicGroup.add(rotorLabel);

        // Stacked Dual 3D Calculus Plates on right: Top = τ(t) Area, Bottom = L(t) Slope
        const maxTau = Math.max(10, imp.tauPeakAbsNm * 1.25);
        const topPlate = create3DGraphPlate(
          0.0,
          0.42,
          2.95,
          1.35,
          'τ_net(t) Area = Angular Impulse J',
          '#6ee7b7',
          imp.t1S,
          imp.t2S,
          -maxTau,
          maxTau,
          [
            {
              pts: imp.curve.map((c: TimeTorquePoint) => ({ x: c.t, y: c.tau })),
              colorHex: 0x34d399,
              shadeSignedArea: true,
            },
          ],
        );
        dynamicGroup.add(topPlate.group);
        impulseMapTop = { mapX: topPlate.mapX, mapY: topPlate.mapY };

        const tInit = imp.t1S + animStateRef.current.sweepFrac * imp.deltaTS;
        const tauInit = evaluateImpulseTorqueAt(
          p.impProfile,
          tInit,
          imp.t1S,
          imp.t2S,
          p.impTau0Nm,
          p.impSlopeNmS,
        );
        const lInitAtT =
          imp.lInitKgM2S +
          evaluateImpulseAntiderivative(
            p.impProfile,
            tInit,
            imp.t1S,
            imp.t2S,
            p.impTau0Nm,
            p.impSlopeNmS,
          );

        const curTop = new THREE.Mesh(
          new THREE.SphereGeometry(0.075, 14, 14),
          new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
        );
        curTop.position.set(topPlate.mapX(tInit), topPlate.mapY(tauInit), 0.08);
        dynamicGroup.add(curTop);
        impulseCursorTop = curTop;

        const lVals = imp.curve.map((c) => c.L);
        const minL = Math.min(0, ...lVals);
        const maxL = Math.max(0, ...lVals);
        const padL = Math.max(6, (maxL - minL) * 0.22);
        const botPlate = create3DGraphPlate(
          0.0,
          -1.62,
          2.95,
          1.35,
          'L(t) Slope dL/dt = τ_net(t)',
          '#7dd3fc',
          imp.t1S,
          imp.t2S,
          minL - padL,
          maxL + padL,
          [
            {
              pts: imp.curve.map((c: TimeTorquePoint) => ({ x: c.t, y: c.L })),
              colorHex: 0x38bdf8,
              shadeSignedArea: false,
            },
          ],
        );
        dynamicGroup.add(botPlate.group);
        impulseMapBot = { mapX: botPlate.mapX, mapY: botPlate.mapY };

        const curBot = new THREE.Mesh(
          new THREE.SphereGeometry(0.075, 14, 14),
          new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
        );
        curBot.position.set(botPlate.mapX(tInit), botPlate.mapY(lInitAtT), 0.08);
        dynamicGroup.add(curBot);
        impulseCursorBot = curBot;

        // Live tangent slope line on bottom L(t) graph (dL/dt = τ_net)
        const dtHalfInit = imp.deltaTS * 0.14;
        const tAInit = Math.max(imp.t1S, tInit - dtHalfInit);
        const tBInit = Math.min(imp.t2S, tInit + dtHalfInit);
        const lAInit = lInitAtT + tauInit * (tAInit - tInit);
        const lBInit = lInitAtT + tauInit * (tBInit - tInit);
        const tangGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(botPlate.mapX(tAInit), botPlate.mapY(lAInit), 0.07),
          new THREE.Vector3(botPlate.mapX(tBInit), botPlate.mapY(lBInit), 0.07),
        ]);
        const tangLine = new THREE.Line(
          tangGeo,
          new THREE.LineBasicMaterial({ color: 0xfbbf24 }),
        );
        dynamicGroup.add(tangLine);
        impulseTangentLine = tangLine;
        return;
      }

      // ============== MODE 4: DUAL-SCENARIO SLOPE & AREA COMPARISON ==============
      const g = res.graphSlopeArea;

      // Rotor A (Sky, Left-Top) and Rotor B (Amber, Left-Bottom)
      const ax = -2.25;
      const ay = 0.72;
      const bx = -2.25;
      const by = -1.15;

      const rotorA = createFlywheelRotor(0.68, 0x38bdf8, metalBump);
      rotorA.position.set(ax, ay, 0);
      rotorA.rotation.z = animStateRef.current.rotorAngleA;
      dynamicGroup.add(rotorA);
      rotorAMesh = rotorA;

      const rotorB = createFlywheelRotor(0.68, 0xf59e0b, metalBump);
      rotorB.position.set(bx, by, 0);
      rotorB.rotation.z = animStateRef.current.rotorAngleB;
      dynamicGroup.add(rotorB);
      rotorBMesh = rotorB;

      const tagA = createLabelSprite(
        `A: J=${g.trialA.exactImpulseNms >= 0 ? '+' : ''}${g.trialA.exactImpulseNms.toFixed(1)} · L_f=${g.trialA.lFinalKgM2S.toFixed(1)}`,
        '#7dd3fc',
        'rgba(4, 16, 13, 0.94)',
        2.15,
        0.29,
      );
      tagA.position.set(ax, ay + 0.96, 0.15);
      dynamicGroup.add(tagA);

      const tagB = createLabelSprite(
        `B: J=${g.trialB.exactImpulseNms >= 0 ? '+' : ''}${g.trialB.exactImpulseNms.toFixed(1)} · L_f=${g.trialB.lFinalKgM2S.toFixed(1)}`,
        '#fde68a',
        'rgba(4, 16, 13, 0.94)',
        2.15,
        0.29,
      );
      tagB.position.set(bx, by - 0.96, 0.15);
      dynamicGroup.add(tagB);

      // Right-Top 3D Dual τ(t) Signed-Area Plate
      const maxTau =
        Math.max(
          10,
          ...g.trialA.curve.map((c) => Math.abs(c.tau)),
          ...g.trialB.curve.map((c) => Math.abs(c.tau)),
        ) * 1.18;

      const compPlate = create3DGraphPlate(
        -0.42,
        0.56,
        3.35,
        1.38,
        'τ(t) Signed Area Overlay: A (Sky) vs B (Amber)',
        '#a7f3d0',
        0,
        g.durationS,
        -maxTau,
        maxTau,
        [
          {
            pts: g.trialA.curve.map((c) => ({ x: c.t, y: c.tau })),
            colorHex: 0x38bdf8,
            shadeSignedArea: true,
          },
          {
            pts: g.trialB.curve.map((c) => ({ x: c.t, y: c.tau })),
            colorHex: 0xf59e0b,
            shadeSignedArea: false,
          },
        ],
      );
      dynamicGroup.add(compPlate.group);
      compMapTop = { mapX: compPlate.mapX, mapY: compPlate.mapY };

      const cDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.072, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffffff }),
      );
      cDot.position.set(compPlate.mapX(0), compPlate.mapY(0), 0.08);
      dynamicGroup.add(cDot);
      compCursorTop = cDot;

      // Right-Bottom 3D Angular Momentum Comparison Columns (L₀, J_A, L_A, J_B, L_B)
      if (p.showColumns) {
        const baseY = -1.78;
        const maxCol = Math.max(
          20,
          Math.abs(g.trialA.lInitKgM2S),
          Math.abs(g.trialA.deltaLKgM2S),
          Math.abs(g.trialA.lFinalKgM2S),
          Math.abs(g.trialB.deltaLKgM2S),
          Math.abs(g.trialB.lFinalKgM2S),
        );
        const colBase = new THREE.Mesh(
          new THREE.BoxGeometry(3.85, 0.07, 0.72),
          new THREE.MeshStandardMaterial({ color: 0x0d211d, roughness: 0.5, metalness: 0.5 }),
        );
        colBase.position.set(1.25, baseY - 0.035, 0);
        dynamicGroup.add(colBase);

        dynamicGroup.add(
          createSignedColumn(-0.35, baseY, g.trialA.lInitKgM2S, maxCol, 1.18, `L₀ ${g.trialA.lInitKgM2S.toFixed(0)}`, 0x94a3b8, 0),
        );
        dynamicGroup.add(
          createSignedColumn(0.45, baseY, g.trialA.deltaLKgM2S, maxCol, 1.18, `J_A ${g.trialA.deltaLKgM2S.toFixed(0)}`, 0x38bdf8, 0.28),
        );
        dynamicGroup.add(
          createSignedColumn(1.25, baseY, g.trialA.lFinalKgM2S, maxCol, 1.18, `L_A ${g.trialA.lFinalKgM2S.toFixed(0)}`, 0x10b981, 0),
        );
        dynamicGroup.add(
          createSignedColumn(2.05, baseY, g.trialB.deltaLKgM2S, maxCol, 1.18, `J_B ${g.trialB.deltaLKgM2S.toFixed(0)}`, 0xf59e0b, 0.28),
        );
        dynamicGroup.add(
          createSignedColumn(2.85, baseY, g.trialB.lFinalKgM2S, maxCol, 1.18, `L_B ${g.trialB.lFinalKgM2S.toFixed(0)}`, 0xfbbf24, 0),
        );
      }
    };

    const updateCameraMode = () => {
      const m: AngMom63Mode = paramsRef.current.mode;
      const is2d = viewModeRef.current === '2d';
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const asp = w / Math.max(1, h);

      const fSize = m === 'graph_slope_area' ? 8.3 : 8.1;
      orthoCamera.left = (-fSize * asp) / 2;
      orthoCamera.right = (fSize * asp) / 2;
      orthoCamera.top = fSize / 2;
      orthoCamera.bottom = -fSize / 2;
      orthoCamera.position.set(0.28, 0.0, 14);
      orthoCamera.lookAt(0.28, 0.0, 0);
      orthoCamera.updateProjectionMatrix();

      if (is2d) {
        activeCamera = orthoCamera;
        controls.enabled = false;
      } else {
        activeCamera = perspCamera;
        controls.enabled = true;
        perspCamera.aspect = asp;
        perspCamera.updateProjectionMatrix();
        if (m === 'point_particle') {
          perspCamera.position.set(0.25, 1.05, 10.2);
          controls.target.set(0.25, -0.1, 0);
        } else {
          perspCamera.position.set(0.32, 1.3, 10.9);
          controls.target.set(0.28, -0.05, 0);
        }
        controls.update();
      }
    };

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const renderNow = () => {
      if (disposed) return;
      renderer.render(scene, activeCamera);
    };

    const rebuildAndRender = () => {
      rebuildScene();
      renderNow();
    };

    const updateCameraAndRender = () => {
      updateCameraMode();
      renderNow();
    };

    rebuildSceneRef.current = rebuildAndRender;
    updateCameraModeRef.current = updateCameraAndRender;

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
      updateCameraAndRender();
    };
    window.addEventListener('resize', handleResize);

    controls.addEventListener('change', () => {
      if (!disposed && isSoftwareGl && !paramsRef.current.isPlaying) {
        renderer.render(scene, activeCamera);
      }
    });

    rebuildScene();
    updateCameraMode();
    renderNow();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const p = paramsRef.current;
      const res = resultRef.current;

      if (p.isPlaying) {
        if (p.mode === 'rigid_body' && rotorAMesh) {
          animStateRef.current.rotorAngleA += p.rigidOmegaRadS * dt * 0.55;
          rotorAMesh.rotation.z = animStateRef.current.rotorAngleA;
        } else if (p.mode === 'point_particle' && particleGliderGroup && particleRLine && particleRLoopCoords) {
          animStateRef.current.particlePhase =
            (animStateRef.current.particlePhase + dt * (0.14 + p.particleSpeedMS * 0.022)) % 1;
          const xMeters = -3.3 + animStateRef.current.particlePhase * 6.6;
          const xWorld = xMeters * 0.82;
          particleGliderGroup.position.x = xWorld;

          const posAttr = particleRLine.geometry.getAttribute('position') as THREE.BufferAttribute;
          posAttr.setXYZ(0, particleRLoopCoords.refX, particleRLoopCoords.refY, 0.08);
          posAttr.setXYZ(1, xWorld, particleRLoopCoords.trackY, 0.08);
          posAttr.needsUpdate = true;
        } else if (p.mode === 'impulse_theorem') {
          const imp = res.impulseTheorem;
          animStateRef.current.sweepFrac = (animStateRef.current.sweepFrac + dt * 0.24) % 1;
          const tNow = imp.t1S + animStateRef.current.sweepFrac * imp.deltaTS;
          const tauNow = evaluateImpulseTorqueAt(
            p.impProfile,
            tNow,
            imp.t1S,
            imp.t2S,
            p.impTau0Nm,
            p.impSlopeNmS,
          );
          const lNow =
            imp.lInitKgM2S +
            evaluateImpulseAntiderivative(
              p.impProfile,
              tNow,
              imp.t1S,
              imp.t2S,
              p.impTau0Nm,
              p.impSlopeNmS,
            );
          const omegaNow = lNow / imp.inertiaKgM2;
          if (rotorAMesh) {
            animStateRef.current.rotorAngleA += omegaNow * dt * 0.48;
            rotorAMesh.rotation.z = animStateRef.current.rotorAngleA;
          }
          if (impulseCursorTop && impulseMapTop) {
            impulseCursorTop.position.set(impulseMapTop.mapX(tNow), impulseMapTop.mapY(tauNow), 0.08);
          }
          if (impulseCursorBot && impulseMapBot && impulseTangentLine) {
            const cxPos = impulseMapBot.mapX(tNow);
            const cyPos = impulseMapBot.mapY(lNow);
            impulseCursorBot.position.set(cxPos, cyPos, 0.08);

            const dtHalf = imp.deltaTS * 0.14;
            const tA = Math.max(imp.t1S, tNow - dtHalf);
            const tB = Math.min(imp.t2S, tNow + dtHalf);
            const lA = lNow + tauNow * (tA - tNow);
            const lB = lNow + tauNow * (tB - tNow);
            const posAttr = impulseTangentLine.geometry.getAttribute('position') as THREE.BufferAttribute;
            posAttr.setXYZ(0, impulseMapBot.mapX(tA), impulseMapBot.mapY(lA), 0.07);
            posAttr.setXYZ(1, impulseMapBot.mapX(tB), impulseMapBot.mapY(lB), 0.07);
            posAttr.needsUpdate = true;
          }
        } else if (p.mode === 'graph_slope_area') {
          const g = res.graphSlopeArea;
          animStateRef.current.sweepFrac = (animStateRef.current.sweepFrac + dt * 0.24) % 1;
          const tNow = animStateRef.current.sweepFrac * g.durationS;
          const lA =
            g.trialA.lInitKgM2S +
            evaluateComparisonScheduleImpulseAt(
              p.compScheduleA,
              tNow,
              g.durationS,
              p.compPeakTauNm,
            );
          const lB =
            g.trialB.lInitKgM2S +
            evaluateComparisonScheduleImpulseAt(
              p.compScheduleB,
              tNow,
              g.durationS,
              p.compPeakTauNm,
            );
          const tauA = evaluateComparisonScheduleTorque(
            p.compScheduleA,
            tNow,
            g.durationS,
            p.compPeakTauNm,
          );
          const I = Math.max(0.5, p.compInertiaKgM2);
          if (rotorAMesh) {
            animStateRef.current.rotorAngleA += (lA / I) * dt * 0.45;
            rotorAMesh.rotation.z = animStateRef.current.rotorAngleA;
          }
          if (rotorBMesh) {
            animStateRef.current.rotorAngleB += (lB / I) * dt * 0.45;
            rotorBMesh.rotation.z = animStateRef.current.rotorAngleB;
          }
          if (compCursorTop && compMapTop) {
            compCursorTop.position.set(compMapTop.mapX(tNow), compMapTop.mapY(tauA), 0.08);
          }
        }
      } else if (isSoftwareGl) {
        frameId = window.setTimeout(tick, 140);
        return;
      }

      if (controls.enabled) controls.update();
      renderer.render(scene, activeCamera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      unregisterSceneCamera();
      controls.dispose();
      disposeObject3D(dynamicGroup);
      metalBump.dispose();
      envTarget.dispose();
      floor.geometry.dispose();
      floorMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    paramsRef.current = params;
    resultRef.current = result;
    rebuildSceneRef.current?.();
  }, [params, result, resetSimNonce]);

  useEffect(() => {
    viewModeRef.current = viewMode;
    updateCameraModeRef.current?.();
  }, [viewMode, params.mode]);

  return (
    <div
      ref={mountRef}
      data-testid="angmom63-viewport"
      className="absolute inset-0 w-full h-full"
    />
  );
}
