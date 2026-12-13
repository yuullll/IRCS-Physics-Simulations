'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  cleanZero,
  type RollingBodyShapeId,
  type RotKe61Mode,
  type RotKe61Params,
  type RotKe61Result,
  type RotorBodyShapeId,
} from '@/lib/physics/rotational-kinetic-energy-6-1';

export interface RotKe61ViewportProps {
  params: RotKe61Params;
  result: RotKe61Result;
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
  scaleX = 2.0,
  scaleY = 0.36,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const hPx = 96;
  const aspect = Math.max(1.6, scaleX / Math.max(0.15, scaleY));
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

    let fontSize = 32;
    ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    while (ctx.measureText(text).width > w - 28 && fontSize > 15) {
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
  shaftRadius = 0.034,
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
    metalness: 0.2,
  });

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(shaftRadius, shaftRadius, shaftLen, 12),
    mat,
  );
  shaft.position.y = shaftLen / 2;
  g.add(shaft);

  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(shaftRadius * 2.5, headLen, 14),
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
  startAngle = Math.PI * 0.22,
): THREE.Group {
  const g = new THREE.Group();
  const segments = 24;
  const pts: THREE.Vector3[] = [];
  const dirSign = ccw ? 1 : -1;
  for (let i = 0; i <= segments; i++) {
    const a = startAngle + dirSign * (i / segments) * spanRad;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.03, 10, false);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.6,
    roughness: 0.25,
  });
  g.add(new THREE.Mesh(tubeGeo, mat));

  const endPt = pts[pts.length - 1];
  const prevPt = pts[pts.length - 2];
  const tangent = new THREE.Vector3().subVectors(endPt, prevPt).normalize();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.21, 12), mat);
  cone.position.copy(endPt);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
  g.add(cone);

  g.position.copy(center);
  return g;
}

function createDashedCircleXY(
  center: THREE.Vector3,
  radius: number,
  colorHex: number,
  opacity = 0.72,
): THREE.Line {
  const pts: THREE.Vector3[] = [];
  const segs = 64;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pts.push(new THREE.Vector3(center.x + Math.cos(a) * radius, center.y + Math.sin(a) * radius, center.z));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineDashedMaterial({
    color: colorHex,
    dashSize: 0.14,
    gapSize: 0.09,
    transparent: true,
    opacity,
  });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  return line;
}

function createDashedSegment(
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  colorHex: number,
  opacity = 0.85,
): THREE.Line {
  const geo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
  const mat = new THREE.LineDashedMaterial({
    color: colorHex,
    dashSize: 0.12,
    gapSize: 0.08,
    transparent: true,
    opacity,
  });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  return line;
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

  // Grounded base plinth resting at y = -2.4
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.24, 1.05), plinthMat);
  base.position.set(centerX, -2.28, -0.35);
  stand.add(base);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.045, 0.06), trimMat);
  trim.position.set(centerX, -2.18, 0.18);
  stand.add(trim);

  // Rear vertical column rising behind rotor
  const colH = hubY - -2.16 + 0.12;
  const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, colH, 0.28), steelMat);
  col.position.set(centerX, -2.16 + colH / 2, -0.45);
  stand.add(col);

  // Bearing housing + precision brass spindle projecting forward along +Z
  const housing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.26, 0.36, 20),
    steelMat,
  );
  housing.rotation.x = Math.PI / 2;
  housing.position.set(centerX, hubY, -0.32);
  stand.add(housing);

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a441,
    roughness: 0.28,
    metalness: 0.85,
  });
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.85, 18), brassMat);
  axle.rotation.x = Math.PI / 2;
  axle.position.set(centerX, hubY, -0.02);
  stand.add(axle);

  return stand;
}

function buildCompositeRotorMesh(
  shape: RotorBodyShapeId,
  visR: number,
  collarVisR: number,
  accentHex: number,
  omegaRadS: number,
  showVelocityVectors: boolean,
  showEnergyRings: boolean,
  metalBump: THREE.CanvasTexture,
): THREE.Group {
  const rotor = new THREE.Group();
  const omegaAbs = Math.abs(cleanZero(omegaRadS, 0.01));
  const dirSign = omegaRadS >= 0 ? 1 : -1;

  const bodyMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e3834,
    roughness: 0.34,
    metalness: 0.72,
    bumpMap: metalBump,
    bumpScale: 0.015,
  });
  const rimSteelMat = new THREE.MeshStandardMaterial({
    color: 0x3b5b55,
    roughness: 0.26,
    metalness: 0.85,
    bumpMap: metalBump,
    bumpScale: 0.01,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.45,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe6b450,
    roughness: 0.25,
    metalness: 0.88,
  });

  if (shape === 'solid_disk') {
    // Machined solid flywheel disk
    const disk = new THREE.Mesh(new THREE.CylinderGeometry(visR, visR, 0.2, 48), bodyMetalMat);
    disk.rotation.x = Math.PI / 2;
    rotor.add(disk);

    // Outer chamfer flange ring
    const flange = new THREE.Mesh(new THREE.TorusGeometry(visR, 0.055, 14, 48), rimSteelMat);
    rotor.add(flange);

    // 3 concentric energy-density rings illustrating Σ ½m_i(r_i ω)² increasing outward
    if (showEnergyRings) {
      const bandColors = [0x38bdf8, 0x10b981, 0xf59e0b];
      const bandFracs = [0.33, 0.66, 0.94];
      bandFracs.forEach((f, idx) => {
        const glow = Math.min(0.9, 0.16 + (omegaAbs / 10) * (0.25 + idx * 0.22));
        const ringMat = new THREE.MeshStandardMaterial({
          color: bandColors[idx],
          emissive: bandColors[idx],
          emissiveIntensity: glow,
          roughness: 0.3,
        });
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(Math.max(0.05, visR * (f - 0.045)), visR * f, 40),
          ringMat,
        );
        ring.position.z = 0.106;
        rotor.add(ring);
      });
    }

    // 4 machined calibration spokes on front face for unmistakable spin perception
    for (let i = 0; i < 4; i++) {
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(visR * 1.88, 0.055, 0.03),
        i === 0 ? accentMat : rimSteelMat,
      );
      spoke.rotation.z = (i * Math.PI) / 4;
      spoke.position.z = 0.112;
      rotor.add(spoke);
    }

    // Discrete mass-element beads (mid at 0.5R and outer at R) + live tangential v arrows
    const innerR = visR * 0.5;
    const outerR = visR * 0.96;

    const innerNode = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.55,
      }),
    );
    innerNode.position.set(innerR, 0, 0.14);
    rotor.add(innerNode);

    const outerNode = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.65,
      }),
    );
    outerNode.position.set(0, outerR, 0.14);
    rotor.add(outerNode);

    if (showVelocityVectors && omegaAbs > 0.05) {
      const vOuterLen = Math.min(1.25, 0.34 + omegaAbs * 0.095);
      const vInnerLen = vOuterLen * 0.5;
      // At (innerR, 0), CCW tangent is (0, +1); CW tangent is (0, -1)
      rotor.add(
        createVectorArrow(
          new THREE.Vector3(innerR, 0, 0.16),
          new THREE.Vector3(0, dirSign, 0),
          vInnerLen,
          0x38bdf8,
          0.028,
        ),
      );
      // At (0, outerR), CCW tangent is (-1, 0); CW tangent is (+1, 0)
      rotor.add(
        createVectorArrow(
          new THREE.Vector3(0, outerR, 0.16),
          new THREE.Vector3(-dirSign, 0, 0),
          vOuterLen,
          0xf59e0b,
          0.032,
        ),
      );
    }
  } else if (shape === 'thin_hoop') {
    // Heavy outer hoop ring + 6 thin low-mass radial spokes
    const rim = new THREE.Mesh(new THREE.TorusGeometry(visR, 0.115, 20, 56), rimSteelMat);
    rotor.add(rim);

    if (showEnergyRings) {
      const energyGlow = new THREE.Mesh(
        new THREE.TorusGeometry(visR, 0.032, 12, 56),
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xf59e0b,
          emissiveIntensity: Math.min(0.95, 0.25 + omegaAbs * 0.07),
          roughness: 0.25,
        }),
      );
      energyGlow.position.z = 0.115;
      rotor.add(energyGlow);
    }

    for (let i = 0; i < 6; i++) {
      const spoke = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, visR * 1.92, 10),
        i === 0 ? accentMat : bodyMetalMat,
      );
      spoke.rotation.z = (i * Math.PI) / 6;
      rotor.add(spoke);
    }

    // 4 rim mass markers with tangential velocity vectors
    const angles = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
    const vLen = Math.min(1.15, 0.32 + omegaAbs * 0.088);
    angles.forEach((a, idx) => {
      const px = Math.cos(a) * visR;
      const py = Math.sin(a) * visR;
      const node = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 14, 14),
        idx === 1
          ? new THREE.MeshStandardMaterial({
              color: 0xf59e0b,
              emissive: 0xf59e0b,
              emissiveIntensity: 0.65,
            })
          : brassMat,
      );
      node.position.set(px, py, 0.12);
      rotor.add(node);

      if (showVelocityVectors && omegaAbs > 0.05 && idx % 2 === 0) {
        const tx = -Math.sin(a) * dirSign;
        const ty = Math.cos(a) * dirSign;
        rotor.add(
          createVectorArrow(
            new THREE.Vector3(px, py, 0.15),
            new THREE.Vector3(tx, ty, 0),
            vLen,
            0xf59e0b,
            0.03,
          ),
        );
      }
    });
  } else if (shape === 'thin_rod') {
    // Uniform machined rod of length 2*visR pivoted at center
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, visR * 2.0, 20), rimSteelMat);
    bar.rotation.z = Math.PI / 2;
    rotor.add(bar);

    // End caps + mid energy collars
    [-1, 1].forEach((s) => {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.14, 18), brassMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.x = s * (visR - 0.05);
      rotor.add(cap);

      const midBand = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.1, 18), accentMat);
      midBand.rotation.z = Math.PI / 2;
      midBand.position.x = s * visR * 0.5;
      rotor.add(midBand);

      if (showVelocityVectors && omegaAbs > 0.05) {
        const vTipLen = Math.min(1.2, 0.32 + omegaAbs * 0.09);
        rotor.add(
          createVectorArrow(
            new THREE.Vector3(s * visR, 0, 0.14),
            new THREE.Vector3(0, s * dirSign, 0),
            vTipLen,
            0xf59e0b,
            0.03,
          ),
        );
        rotor.add(
          createVectorArrow(
            new THREE.Vector3(s * visR * 0.5, 0, 0.14),
            new THREE.Vector3(0, s * dirSign, 0),
            vTipLen * 0.5,
            0x38bdf8,
            0.025,
          ),
        );
      }
    });
  } else {
    // Two-Mass Dumbbell with sliding brass collars at ±collarVisR
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, visR * 2.05, 16), bodyMetalMat);
    bar.rotation.z = Math.PI / 2;
    rotor.add(bar);

    [-1, 1].forEach((s) => {
      const endStop = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 14), rimSteelMat);
      endStop.rotation.z = Math.PI / 2;
      endStop.position.x = s * visR;
      rotor.add(endStop);

      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.3, 24), brassMat);
      collar.rotation.z = Math.PI / 2;
      collar.position.x = s * collarVisR;
      rotor.add(collar);

      const collarGlow = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.025, 10, 24), accentMat);
      collarGlow.rotation.y = Math.PI / 2;
      collarGlow.position.x = s * collarVisR;
      rotor.add(collarGlow);

      if (showVelocityVectors && omegaAbs > 0.05) {
        const vLen = Math.min(1.25, 0.28 + (collarVisR / Math.max(0.4, visR)) * omegaAbs * 0.095);
        rotor.add(
          createVectorArrow(
            new THREE.Vector3(s * collarVisR, 0, 0.24),
            new THREE.Vector3(0, s * dirSign, 0),
            vLen,
            0xf59e0b,
            0.032,
          ),
        );
      }
    });
  }

  // Central hub clamp (stationary CM visual reference)
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.28, 20), rimSteelMat);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  return rotor;
}

function buildRollingBodyMesh(
  shape: RollingBodyShapeId,
  visR: number,
  metalBump: THREE.CanvasTexture,
): THREE.Group {
  const body = new THREE.Group();

  const shellMat = new THREE.MeshStandardMaterial({
    color: 0x1c4a40,
    roughness: 0.3,
    metalness: 0.65,
    bumpMap: metalBump,
    bumpScale: 0.015,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe6b450,
    roughness: 0.24,
    metalness: 0.88,
  });
  const emeraldStripeMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  const skyStripeMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });

  if (shape === 'solid_sphere') {
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(visR, 32, 24), shellMat);
    body.add(sphere);

    const eqRing = new THREE.Mesh(new THREE.TorusGeometry(visR * 1.005, 0.026, 10, 40), brassMat);
    body.add(eqRing);

    const meridian1 = new THREE.Mesh(new THREE.TorusGeometry(visR * 1.008, 0.022, 10, 40), emeraldStripeMat);
    meridian1.rotation.y = Math.PI / 2;
    body.add(meridian1);

    const markerDot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), skyStripeMat);
    markerDot.position.set(0, visR * 0.98, 0.08);
    body.add(markerDot);
  } else if (shape === 'solid_cylinder') {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(visR, visR, 0.56, 40), shellMat);
    cyl.rotation.x = Math.PI / 2;
    body.add(cyl);

    [-0.285, 0.285].forEach((zOff) => {
      const bevel = new THREE.Mesh(new THREE.TorusGeometry(visR * 0.96, 0.032, 12, 40), brassMat);
      bevel.position.z = zOff;
      body.add(bevel);
    });

    for (let i = 0; i < 4; i++) {
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(visR * 1.82, 0.045, 0.025),
        i === 0 ? emeraldStripeMat : brassMat,
      );
      spoke.rotation.z = (i * Math.PI) / 4;
      spoke.position.z = 0.295;
      body.add(spoke);
    }
  } else if (shape === 'hollow_sphere') {
    const outerShell = new THREE.Mesh(
      new THREE.SphereGeometry(visR, 32, 24),
      new THREE.MeshStandardMaterial({
        color: 0x0f2d27,
        roughness: 0.26,
        metalness: 0.55,
        transparent: true,
        opacity: 0.72,
      }),
    );
    body.add(outerShell);

    const innerCavity = new THREE.Mesh(
      new THREE.SphereGeometry(visR * 0.76, 20, 16),
      new THREE.MeshStandardMaterial({
        color: 0x030b09,
        roughness: 0.8,
        metalness: 0.1,
      }),
    );
    body.add(innerCavity);

    const bandA = new THREE.Mesh(new THREE.TorusGeometry(visR * 1.01, 0.038, 12, 40), brassMat);
    body.add(bandA);
    const bandB = new THREE.Mesh(new THREE.TorusGeometry(visR * 1.01, 0.028, 12, 40), skyStripeMat);
    bandB.rotation.x = Math.PI / 2;
    body.add(bandB);
    const bandC = new THREE.Mesh(new THREE.TorusGeometry(visR * 1.01, 0.028, 12, 40), emeraldStripeMat);
    bandC.rotation.y = Math.PI / 2;
    body.add(bandC);
  } else {
    // Thin hoop
    const rim = new THREE.Mesh(new THREE.TorusGeometry(visR - 0.055, 0.08, 16, 48), brassMat);
    body.add(rim);
    const innerAccent = new THREE.Mesh(
      new THREE.TorusGeometry(visR - 0.125, 0.022, 10, 48),
      emeraldStripeMat,
    );
    body.add(innerAccent);

    for (let i = 0; i < 4; i++) {
      const spoke = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, (visR - 0.06) * 2, 10),
        i === 0 ? skyStripeMat : shellMat,
      );
      spoke.rotation.z = (i * Math.PI) / 4;
      body.add(spoke);
    }
  }

  // Center of mass pin
  const cmPin = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 14, 14),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.75,
    }),
  );
  cmPin.position.z = shape === 'solid_cylinder' ? 0.31 : visR * 0.25;
  body.add(cmPin);

  return body;
}

function buildEnergyColumn(
  x: number,
  baseY: number,
  z: number,
  height: number,
  colorHex: number,
  topLabel: string,
  topColorCss: string,
): THREE.Group {
  const g = new THREE.Group();
  const h = Math.max(0.08, height);

  // Pedestal pad
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.08, 0.44),
    new THREE.MeshStandardMaterial({ color: 0x10221e, roughness: 0.4, metalness: 0.6 }),
  );
  pad.position.set(x, baseY + 0.04, z);
  g.add(pad);

  // Glowing energy bar column
  const col = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, h, 0.3),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.42,
      roughness: 0.25,
      metalness: 0.3,
    }),
  );
  col.position.set(x, baseY + 0.08 + h / 2, z);
  g.add(col);

  const sprite = createLabelSprite(topLabel, topColorCss, 'rgba(4, 16, 13, 0.94)', 1.55, 0.31);
  sprite.position.set(x, baseY + 0.36 + h, z + 0.05);
  g.add(sprite);

  return g;
}

function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => {
        if ('map' in m && m.map) (m.map as THREE.Texture).dispose();
        m.dispose();
      });
    } else if (mat) {
      if ('map' in mat && mat.map) (mat.map as THREE.Texture).dispose();
      mat.dispose();
    }
  });
}

export function RotKe61Viewport({
  params,
  result,
  viewMode,
  resetSimNonce,
}: RotKe61ViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ params, result, viewMode });
  const requestRebuildRef = useRef<(() => void) | null>(null);
  const resetMotionRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    stateRef.current = { params, result, viewMode };
    requestRebuildRef.current?.();
  }, [params, result, viewMode]);

  useEffect(() => {
    resetMotionRef.current?.();
    requestRebuildRef.current?.();
  }, [resetSimNonce, params.mode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(container.clientWidth, 640);
    const height = Math.max(container.clientHeight, 480);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040c0a);
    scene.fog = new THREE.FogExp2(0x040c0a, 0.022);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const metalBump = createBrushedMetalBump();

    // Studio laboratory lighting rig
    const hemi = new THREE.HemisphereLight(0xa7f3d0, 0x061411, 0.92);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.9);
    keyLight.position.set(6, 9, 8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rimLight.position.set(-7, 4, -5);
    scene.add(rimLight);

    const grid = new THREE.GridHelper(22, 22, 0x10b981, 0x09241e);
    grid.position.y = -2.42;
    scene.add(grid);

    const perspCamera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    const aspect = width / height;
    let frustumSize = 6.6;
    const orthoCamera = new THREE.OrthographicCamera(
      (-frustumSize * aspect) / 2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      60,
    );

    const controls = new OrbitControls(perspCamera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.5;
    controls.maxDistance = 17;
    controls.maxPolarAngle = Math.PI * 0.85;

    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);

    const simMotion = {
      rotorAngleZ: 0.35,
      orbitAngleZ: 0.45,
      rollingPosX: -1.4,
      rollingAngleZ: 0,
      dualAngleA: 0.3,
      dualAngleB: -0.3,
    };

    const animTargets: {
      rotor1?: THREE.Object3D;
      orbitRig?: THREE.Object3D;
      contactRollCyl?: THREE.Object3D;
      rollingCarrier?: THREE.Object3D;
      rollingSpinGroup?: THREE.Object3D;
      dualRotorA?: THREE.Object3D;
      dualRotorB?: THREE.Object3D;
    } = {};

    let lastBuiltMode: RotKe61Mode | null = null;
    let disposed = false;
    let frameId: number | null = null;
    let isTimeout = false;
    let lastTs: number | null = null;
    let sceneDirty = true;
    let frameNeeded = true;
    let inControlUpdate = false;

    const afterDraw = (fn: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext();
      if (gl && 'fenceSync' in gl) {
        const gl2 = gl as WebGL2RenderingContext;
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl2.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl2.deleteSync(sync);
            return;
          }
          if (!sync || gl2.clientWaitSync(sync, 0, 0) !== gl2.TIMEOUT_EXPIRED) {
            if (sync) gl2.deleteSync(sync);
            isTimeout = true;
            frameId = window.setTimeout(fn, 80);
            return;
          }
          isTimeout = true;
          frameId = window.setTimeout(poll, 16);
        };
        isTimeout = true;
        frameId = window.setTimeout(poll, 16);
      } else {
        isTimeout = true;
        frameId = window.setTimeout(fn, 85);
      }
    };

    const applyCameraForMode = (mode: RotKe61Mode) => {
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      const asp = w / h;

      if (mode === 'scalar_comparison') {
        frustumSize = 7.4;
        perspCamera.position.set(0.0, 1.35, 9.6);
        controls.target.set(0.0, -0.05, 0.0);
        orthoCamera.position.set(0.0, 0.0, 12.0);
        orthoCamera.lookAt(0.0, 0.0, 0.0);
      } else if (mode === 'rolling_energy_split') {
        frustumSize = 6.8;
        perspCamera.position.set(0.35, 1.4, 8.9);
        controls.target.set(0.0, -0.1, 0.0);
        orthoCamera.position.set(0.0, 0.0, 12.0);
        orthoCamera.lookAt(0.0, 0.0, 0.0);
      } else {
        frustumSize = 6.4;
        perspCamera.position.set(0.65, 1.25, 8.1);
        controls.target.set(0.0, 0.05, 0.0);
        orthoCamera.position.set(0.0, 0.05, 12.0);
        orthoCamera.lookAt(0.0, 0.05, 0.0);
      }

      orthoCamera.left = (-frustumSize * asp) / 2;
      orthoCamera.right = (frustumSize * asp) / 2;
      orthoCamera.top = frustumSize / 2;
      orthoCamera.bottom = -frustumSize / 2;
      orthoCamera.updateProjectionMatrix();
      controls.update();
    };

    resetMotionRef.current = () => {
      simMotion.rotorAngleZ = 0.35;
      simMotion.orbitAngleZ = 0.45;
      simMotion.rollingPosX = -1.4;
      simMotion.rollingAngleZ = 0;
      simMotion.dualAngleA = 0.3;
      simMotion.dualAngleB = -0.3;
    };

    const rebuildScene = () => {
      const { params: p, result: res } = stateRef.current;

      if (lastBuiltMode !== p.mode) {
        applyCameraForMode(p.mode);
        lastBuiltMode = p.mode;
      }

      while (dynamicGroup.children.length > 0) {
        const child = dynamicGroup.children[0];
        dynamicGroup.remove(child);
        disposeObject3D(child);
      }
      animTargets.rotor1 = undefined;
      animTargets.orbitRig = undefined;
      animTargets.contactRollCyl = undefined;
      animTargets.rollingCarrier = undefined;
      animTargets.rollingSpinGroup = undefined;
      animTargets.dualRotorA = undefined;
      animTargets.dualRotorB = undefined;

      // ================= MODE 1: STATIONARY CM & MOVING ELEMENTS =================
      if (p.mode === 'cm_at_rest_elements') {
        const cm = res.cmLab;
        const hubY = -0.12;
        const visR = 0.92 + (p.rotorRadiusM - 0.5) * 0.68;
        const collarVisR = visR * Math.min(0.95, Math.max(0.22, p.collarOffsetM / Math.max(0.3, p.rotorRadiusM)));

        dynamicGroup.add(createPedestalStand(0, hubY, 0x10b981, metalBump));

        const rotor = buildCompositeRotorMesh(
          p.rotorShape,
          visR,
          collarVisR,
          0x10b981,
          cm.omegaRadS,
          p.showVelocityVectors,
          p.showEnergyRings,
          metalBump,
        );
        rotor.position.set(0, hubY, 0.14);
        rotor.rotation.z = simMotion.rotorAngleZ;
        dynamicGroup.add(rotor);
        animTargets.rotor1 = rotor;

        // Stationary CM glowing beacon pinned on front axle
        const cmBeacon = new THREE.Mesh(
          new THREE.SphereGeometry(0.105, 18, 18),
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x38bdf8,
            emissiveIntensity: 0.75,
          }),
        );
        cmBeacon.position.set(0, hubY, 0.34);
        dynamicGroup.add(cmBeacon);

        if (p.showAxisGuides) {
          const cmLabel = createLabelSprite('CM AT REST (v_cm = 0)', '#38bdf8', 'rgba(4,16,13,0.95)', 2.15, 0.33);
          cmLabel.position.set(0, hubY - visR - 0.36, 0.45);
          dynamicGroup.add(cmLabel);

          if (cm.omegaAbsRadS > 0.05) {
            const arcColor = cm.omegaRadS > 0 ? 0x10b981 : 0xf59e0b;
            const arc = createCurvedXYArcArrow(
              new THREE.Vector3(0, hubY, 0.36),
              visR + 0.28,
              cm.omegaRadS > 0,
              arcColor,
              Math.PI * 0.48,
              Math.PI * 0.26,
            );
            dynamicGroup.add(arc);

            const omegaLabel = createLabelSprite(
              `ω = ${cm.omegaRadS >= 0 ? '+' : ''}${cm.omegaRadS.toFixed(1)} rad/s (${cm.omegaRadS > 0 ? 'CCW' : 'CW'})`,
              cm.omegaRadS > 0 ? '#6ee7b7' : '#fcd34d',
              'rgba(4,16,13,0.95)',
              2.55,
              0.33,
            );
            omegaLabel.position.set(0, hubY + visR + 0.56, 0.4);
            dynamicGroup.add(omegaLabel);
          }
        }
        return;
      }

      // ================= MODE 2: FIXED-AXIS EQUIVALENCE (EK 6.1.A.1.i) =================
      if (p.mode === 'fixed_axis_equiv') {
        const fx = res.fixedAxis;
        const hubY = -0.12;
        const omegaAbs = Math.abs(fx.omegaRadS);
        const dirSign = fx.omegaRadS >= 0 ? 1 : -1;

        if (p.fixedAxisSetup === 'contact_pivot_roll') {
          // Rolling solid cylinder about instantaneous contact pivot P on horizontal track
          const railY = -1.25;
          const visR = 0.8 + (p.orbitRadiusM - 0.5) * 0.38;

          const rail = new THREE.Mesh(
            new THREE.BoxGeometry(5.6, 0.2, 1.3),
            new THREE.MeshStandardMaterial({
              color: 0x10221e,
              roughness: 0.42,
              metalness: 0.65,
              bumpMap: metalBump,
              bumpScale: 0.015,
            }),
          );
          rail.position.set(0, railY - 0.1, 0);
          dynamicGroup.add(rail);

          const railTrim = new THREE.Mesh(
            new THREE.BoxGeometry(5.62, 0.04, 0.06),
            new THREE.MeshStandardMaterial({
              color: 0x10b981,
              emissive: 0x10b981,
              emissiveIntensity: 0.4,
            }),
          );
          railTrim.position.set(0, railY, 0.66);
          dynamicGroup.add(railTrim);

          const cyl = buildRollingBodyMesh('solid_cylinder', visR, metalBump);
          cyl.position.set(0, railY + visR, 0);
          cyl.rotation.z = simMotion.orbitAngleZ;
          dynamicGroup.add(cyl);
          animTargets.contactRollCyl = cyl;

          // Instantaneous pivot P at bottom contact point
          const pivotPin = new THREE.Mesh(
            new THREE.SphereGeometry(0.11, 16, 16),
            new THREE.MeshStandardMaterial({
              color: 0x10b981,
              emissive: 0x10b981,
              emissiveIntensity: 0.85,
            }),
          );
          pivotPin.position.set(0, railY + 0.02, 0.38);
          dynamicGroup.add(pivotPin);

          if (p.showAxisGuides) {
            dynamicGroup.add(
              createDashedSegment(
                new THREE.Vector3(0, railY, 0.36),
                new THREE.Vector3(0, railY + 2 * visR, 0.36),
                0x34d399,
                0.85,
              ),
            );
            const pLabel = createLabelSprite(
              'Instantaneous Axis P (v_P = 0, I_P = 3/2 mR²)',
              '#34d399',
              'rgba(4,16,13,0.95)',
              3.45,
              0.33,
            );
            pLabel.position.set(0, railY - 0.45, 0.4);
            dynamicGroup.add(pLabel);
          }

          if (p.showVelocityVectors && omegaAbs > 0.05) {
            const vLen = Math.min(1.3, 0.38 + omegaAbs * 0.09);
            const moveSign = -dirSign; // CW (-ω) rolls right (+x)
            dynamicGroup.add(
              createVectorArrow(
                new THREE.Vector3(0, railY + visR, 0.42),
                new THREE.Vector3(moveSign, 0, 0),
                vLen,
                0x38bdf8,
                0.034,
              ),
            );
            dynamicGroup.add(
              createVectorArrow(
                new THREE.Vector3(0, railY + 2 * visR, 0.42),
                new THREE.Vector3(moveSign, 0, 0),
                vLen * 1.8,
                0xf59e0b,
                0.034,
              ),
            );
            const cmTag = createLabelSprite(`v_cm = ${fx.vCmMps.toFixed(1)} m/s`, '#38bdf8', 'rgba(4,16,13,0.94)', 1.7, 0.3);
            cmTag.position.set(moveSign * (vLen + 0.75), railY + visR, 0.45);
            dynamicGroup.add(cmTag);
          }
        } else {
          // Point mass orbit OR Rim-pivoted solid disk around central fixed axis
          const orbitVisR = 0.95 + (p.orbitRadiusM - 0.5) * 0.58;
          dynamicGroup.add(createPedestalStand(0, hubY, 0x38bdf8, metalBump));

          if (p.showAxisGuides) {
            dynamicGroup.add(createDashedCircleXY(new THREE.Vector3(0, hubY, 0.18), orbitVisR, 0x38bdf8, 0.7));
            const axisTag = createLabelSprite(
              'Fixed Axis O',
              '#6ee7b7',
              'rgba(4,16,13,0.94)',
              1.35,
              0.3,
            );
            axisTag.position.set(0, hubY - 0.45, 0.42);
            dynamicGroup.add(axisTag);
          }

          const orbitRig = new THREE.Group();
          orbitRig.position.set(0, hubY, 0.18);
          orbitRig.rotation.z = simMotion.orbitAngleZ;

          // Rigid lightweight tether arm from O to mass CM
          const arm = new THREE.Mesh(
            new THREE.CylinderGeometry(0.032, 0.032, orbitVisR, 12),
            new THREE.MeshStandardMaterial({
              color: 0x3d5c55,
              roughness: 0.3,
              metalness: 0.8,
            }),
          );
          arm.rotation.z = Math.PI / 2;
          arm.position.x = orbitVisR / 2;
          orbitRig.add(arm);

          if (p.fixedAxisSetup === 'point_orbit') {
            const brassBall = new THREE.Mesh(
              new THREE.SphereGeometry(0.24, 24, 20),
              new THREE.MeshStandardMaterial({
                color: 0xe6b450,
                roughness: 0.24,
                metalness: 0.88,
              }),
            );
            brassBall.position.set(orbitVisR, 0, 0);
            orbitRig.add(brassBall);

            const ringBand = new THREE.Mesh(
              new THREE.TorusGeometry(0.25, 0.028, 12, 28),
              new THREE.MeshStandardMaterial({
                color: 0x10b981,
                emissive: 0x10b981,
                emissiveIntensity: 0.55,
              }),
            );
            ringBand.position.set(orbitVisR, 0, 0);
            orbitRig.add(ringBand);
          } else {
            // Offset rim-pivoted solid disk
            const diskVisR = Math.max(0.38, orbitVisR * 0.45);
            const diskBody = buildCompositeRotorMesh(
              'solid_disk',
              diskVisR,
              diskVisR * 0.6,
              0xf59e0b,
              fx.omegaRadS,
              false,
              p.showEnergyRings,
              metalBump,
            );
            diskBody.position.set(orbitVisR, 0, 0);
            orbitRig.add(diskBody);
          }

          // Live tangential velocity vector v = rω
          if (p.showVelocityVectors && omegaAbs > 0.05) {
            const vLen = Math.min(1.4, 0.42 + omegaAbs * 0.11);
            orbitRig.add(
              createVectorArrow(
                new THREE.Vector3(orbitVisR, 0, 0.24),
                new THREE.Vector3(0, dirSign, 0),
                vLen,
                0x38bdf8,
                0.036,
              ),
            );
          }

          dynamicGroup.add(orbitRig);
          animTargets.orbitRig = orbitRig;

          if (p.showAxisGuides && omegaAbs > 0.05) {
            dynamicGroup.add(
              createCurvedXYArcArrow(
                new THREE.Vector3(0, hubY, 0.34),
                0.55,
                fx.omegaRadS > 0,
                0x10b981,
                Math.PI * 0.6,
                Math.PI * 0.2,
              ),
            );
          }
        }

        return;
      }

      // ================= MODE 3: ROLLING RIGID BODY ENERGY SPLIT (EK 6.1.A.1.ii) =================
      if (p.mode === 'rolling_energy_split') {
        const roll = res.rolling;
        const railY = -1.6;
        const visR = 0.56 + (p.rollingRadiusM - 0.25) * 0.72;

        // Horizontal precision optical track
        const track = new THREE.Mesh(
          new THREE.BoxGeometry(6.6, 0.22, 1.45),
          new THREE.MeshStandardMaterial({
            color: 0x0f211d,
            roughness: 0.42,
            metalness: 0.62,
            bumpMap: metalBump,
            bumpScale: 0.015,
          }),
        );
        track.position.set(0, railY - 0.11, 0.2);
        dynamicGroup.add(track);

        const trimBar = new THREE.Mesh(
          new THREE.BoxGeometry(6.62, 0.04, 0.06),
          new THREE.MeshStandardMaterial({
            color: 0x10b981,
            emissive: 0x10b981,
            emissiveIntensity: 0.4,
          }),
        );
        trimBar.position.set(0, railY, 0.93);
        dynamicGroup.add(trimBar);

        // Track calibration hash ticks
        for (let tx = -2.8; tx <= 2.81; tx += 0.7) {
          const tick = new THREE.Mesh(
            new THREE.BoxGeometry(0.03, 0.02, 0.28),
            new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.25 }),
          );
          tick.position.set(tx, railY + 0.015, 0.75);
          dynamicGroup.add(tick);
        }

        // Rear 3D Live Energy Bar Columns comparing K_trans, K_rot, K_total
        const maxRefK = Math.max(40, roll.kTotalJ * 1.15);
        const maxBarH = 2.15;
        const hTrans = (roll.kTransJ / maxRefK) * maxBarH;
        const hRot = (roll.kRotJ / maxRefK) * maxBarH;
        const hTot = (roll.kTotalJ / maxRefK) * maxBarH;

        const benchBaseY = -0.55;
        const benchZ = -1.45;
        const benchShelf = new THREE.Mesh(
          new THREE.BoxGeometry(4.4, 0.14, 0.9),
          new THREE.MeshStandardMaterial({ color: 0x0a1916, roughness: 0.5, metalness: 0.55 }),
        );
        benchShelf.position.set(0, benchBaseY - 0.07, benchZ);
        dynamicGroup.add(benchShelf);

        dynamicGroup.add(
          buildEnergyColumn(
            -1.45,
            benchBaseY,
            benchZ,
            hTrans,
            0x38bdf8,
            `K_tr ${roll.kTransJ.toFixed(1)}J (${roll.transSharePct.toFixed(0)}%)`,
            '#7dd3fc',
          ),
        );
        dynamicGroup.add(
          buildEnergyColumn(
            0.0,
            benchBaseY,
            benchZ,
            hRot,
            0xf59e0b,
            `K_rot ${roll.kRotJ.toFixed(1)}J (${roll.rotSharePct.toFixed(0)}%)`,
            '#fcd34d',
          ),
        );
        dynamicGroup.add(
          buildEnergyColumn(
            1.45,
            benchBaseY,
            benchZ,
            hTot,
            0x10b981,
            `K_tot ${roll.kTotalJ.toFixed(1)}J`,
            '#6ee7b7',
          ),
        );

        // Rolling carrier moving horizontally along rail
        const carrier = new THREE.Group();
        carrier.position.set(simMotion.rollingPosX, railY + visR, 0.25);

        const rollingBody = buildRollingBodyMesh(p.rollingShape, visR, metalBump);
        rollingBody.rotation.z = simMotion.rollingAngleZ;
        carrier.add(rollingBody);
        animTargets.rollingSpinGroup = rollingBody;

        // Velocity arrows attached to carrier (do NOT spin with wheel)
        if (p.showVelocityVectors) {
          if (roll.vCmMps > 0.05) {
            const vLen = Math.min(1.25, 0.35 + roll.vCmMps * 0.11);
            carrier.add(
              createVectorArrow(
                new THREE.Vector3(0, 0, 0.38),
                new THREE.Vector3(1, 0, 0),
                vLen,
                0x38bdf8,
                0.032,
              ),
            );
          }
          if (roll.topPointSpeedMps > 0.05) {
            const topLen = Math.min(1.65, 0.35 + roll.topPointSpeedMps * 0.09);
            carrier.add(
              createVectorArrow(
                new THREE.Vector3(0, visR, 0.38),
                new THREE.Vector3(1, 0, 0),
                topLen,
                0x10b981,
                0.03,
              ),
            );
          }
          if (roll.bottomPointSpeedMps > 0.12) {
            const botDir = roll.vCmMps >= roll.rimSpeedMps ? 1 : -1;
            const botLen = Math.min(1.0, 0.25 + roll.bottomPointSpeedMps * 0.1);
            carrier.add(
              createVectorArrow(
                new THREE.Vector3(0, -visR + 0.03, 0.38),
                new THREE.Vector3(botDir, 0, 0),
                botLen,
                0xf43f5e,
                0.028,
              ),
            );
          }
        }

        if (p.showAxisGuides && roll.omegaRadS > 0.05) {
          carrier.add(
            createCurvedXYArcArrow(
              new THREE.Vector3(0, 0, 0.42),
              visR + 0.22,
              false, // rolling right spins CW (-z)
              0xf59e0b,
              Math.PI * 0.45,
              Math.PI * 0.72,
            ),
          );
        }

        dynamicGroup.add(carrier);
        animTargets.rollingCarrier = carrier;
        return;
      }

      // ================= MODE 4: DUAL-ROTOR SCALAR COMPARISON (EK 6.1.A.3 & 2.C) =================
      const cmp = res.comparison;
      const hubY = -0.15;
      const leftX = -1.78;
      const rightX = 1.78;

      const visRA = 0.7 + (p.rotorARadiusM - 0.5) * 0.44;
      const visRB = 0.7 + (p.rotorBRadiusM - 0.5) * 0.44;

      // Pedestal stands A (sky) and B (amber)
      dynamicGroup.add(createPedestalStand(leftX, hubY, 0x38bdf8, metalBump));
      dynamicGroup.add(createPedestalStand(rightX, hubY, 0xf59e0b, metalBump));

      const rotorA = buildCompositeRotorMesh(
        p.rotorAShape,
        visRA,
        visRA * 0.75,
        0x38bdf8,
        cmp.rotorA.omegaRadS,
        p.showVelocityVectors,
        p.showEnergyRings,
        metalBump,
      );
      rotorA.position.set(leftX, hubY, 0.14);
      rotorA.rotation.z = simMotion.dualAngleA;
      dynamicGroup.add(rotorA);
      animTargets.dualRotorA = rotorA;

      const rotorB = buildCompositeRotorMesh(
        p.rotorBShape,
        visRB,
        visRB * 0.75,
        0xf59e0b,
        cmp.rotorB.omegaRadS,
        p.showVelocityVectors,
        p.showEnergyRings,
        metalBump,
      );
      rotorB.position.set(rightX, hubY, 0.14);
      rotorB.rotation.z = simMotion.dualAngleB;
      dynamicGroup.add(rotorB);
      animTargets.dualRotorB = rotorB;

      // Directional spin arcs for A & B
      if (p.showAxisGuides) {
        if (Math.abs(cmp.rotorA.omegaRadS) > 0.05) {
          dynamicGroup.add(
            createCurvedXYArcArrow(
              new THREE.Vector3(leftX, hubY, 0.34),
              visRA + 0.24,
              cmp.rotorA.omegaRadS > 0,
              0x38bdf8,
              Math.PI * 0.48,
              Math.PI * 0.26,
            ),
          );
        }
        if (Math.abs(cmp.rotorB.omegaRadS) > 0.05) {
          dynamicGroup.add(
            createCurvedXYArcArrow(
              new THREE.Vector3(rightX, hubY, 0.34),
              visRB + 0.24,
              cmp.rotorB.omegaRadS > 0,
              0xf59e0b,
              Math.PI * 0.48,
              Math.PI * 0.26,
            ),
          );
        }
      }

      // Live 3D vertical energy columns in center comparing K_A vs K_B
      const maxPairK = Math.max(25, cmp.rotorA.kRotJ, cmp.rotorB.kRotJ);
      const colMaxH = 1.9;
      dynamicGroup.add(
        buildEnergyColumn(
          -0.36,
          -2.15,
          -0.8,
          (cmp.rotorA.kRotJ / maxPairK) * colMaxH,
          0x38bdf8,
          `K_A ${cmp.rotorA.kRotJ.toFixed(1)}J`,
          '#7dd3fc',
        ),
      );
      dynamicGroup.add(
        buildEnergyColumn(
          0.36,
          -2.15,
          -0.8,
          (cmp.rotorB.kRotJ / maxPairK) * colMaxH,
          0xf59e0b,
          `K_B ${cmp.rotorB.kRotJ.toFixed(1)}J`,
          '#fcd34d',
        ),
      );

      // Rotor A & B labels below each pedestal
      const lblA = createLabelSprite(
        `A: ${cmp.rotorA.shapeLabel} | ω=${cmp.rotorA.omegaRadS >= 0 ? '+' : ''}${cmp.rotorA.omegaRadS.toFixed(1)}`,
        '#7dd3fc',
        'rgba(4,16,13,0.95)',
        2.55,
        0.33,
      );
      lblA.position.set(leftX, -1.78, 0.45);
      dynamicGroup.add(lblA);

      const lblB = createLabelSprite(
        `B: ${cmp.rotorB.shapeLabel} | ω=${cmp.rotorB.omegaRadS >= 0 ? '+' : ''}${cmp.rotorB.omegaRadS.toFixed(1)}`,
        '#fcd34d',
        'rgba(4,16,13,0.95)',
        2.55,
        0.33,
      );
      lblB.position.set(rightX, -1.78, 0.45);
      dynamicGroup.add(lblB);
    };

    const stepMotion = (dt: number) => {
      const { params: p, result: res } = stateRef.current;
      const visualScale = 0.65;

      if (p.mode === 'cm_at_rest_elements' && animTargets.rotor1) {
        simMotion.rotorAngleZ += res.cmLab.omegaRadS * dt * visualScale;
        animTargets.rotor1.rotation.z = simMotion.rotorAngleZ;
      } else if (p.mode === 'fixed_axis_equiv') {
        simMotion.orbitAngleZ += res.fixedAxis.omegaRadS * dt * visualScale;
        if (animTargets.orbitRig) {
          animTargets.orbitRig.rotation.z = simMotion.orbitAngleZ;
        }
        if (animTargets.contactRollCyl) {
          animTargets.contactRollCyl.rotation.z = simMotion.orbitAngleZ;
        }
      } else if (p.mode === 'rolling_energy_split') {
        const roll = res.rolling;
        const visR = 0.56 + (p.rollingRadiusM - 0.25) * 0.72;
        const dx = roll.vCmMps * dt * 0.48;
        simMotion.rollingPosX += dx;
        if (simMotion.rollingPosX > 2.35) {
          simMotion.rollingPosX = -2.35;
        }
        // Clockwise rotation (-z) when rolling to the right (+x)
        const dTheta = roll.isPureRolling ? -(dx / visR) : -roll.omegaRadS * dt * 0.48;
        simMotion.rollingAngleZ += dTheta;

        if (animTargets.rollingCarrier) {
          animTargets.rollingCarrier.position.x = simMotion.rollingPosX;
        }
        if (animTargets.rollingSpinGroup) {
          animTargets.rollingSpinGroup.rotation.z = simMotion.rollingAngleZ;
        }
      } else if (p.mode === 'scalar_comparison') {
        simMotion.dualAngleA += res.comparison.rotorA.omegaRadS * dt * visualScale;
        simMotion.dualAngleB += res.comparison.rotorB.omegaRadS * dt * visualScale;
        if (animTargets.dualRotorA) {
          animTargets.dualRotorA.rotation.z = simMotion.dualAngleA;
        }
        if (animTargets.dualRotorB) {
          animTargets.dualRotorB.rotation.z = simMotion.dualAngleB;
        }
      }
    };

    const scheduleRender = () => {
      if (disposed || frameId !== null) return;
      isTimeout = false;
      frameId = requestAnimationFrame(renderFrame);
    };

    const renderFrame = (ts: number) => {
      frameId = null;
      if (disposed) return;

      const dt = lastTs === null ? 0.016 : Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      frameNeeded = false;
      if (sceneDirty) {
        sceneDirty = false;
        rebuildScene();
      }

      if (stateRef.current.params.isPlaying) {
        stepMotion(dt);
      }

      if (stateRef.current.viewMode === '3d') {
        inControlUpdate = true;
        controls.update();
        inControlUpdate = false;
        renderer.render(scene, perspCamera);
      } else {
        renderer.render(scene, orthoCamera);
      }

      const keepAnimating = stateRef.current.params.isPlaying;
      const shouldContinue = keepAnimating || frameNeeded || sceneDirty;

      if (shouldContinue) {
        if (isSoftwareGl) {
          afterDraw(() => {
            frameId = null;
            if (!disposed) scheduleRender();
          });
        } else {
          scheduleRender();
        }
      } else {
        lastTs = null;
      }
    };

    const requestRebuild = () => {
      sceneDirty = true;
      frameNeeded = true;
      scheduleRender();
    };
    requestRebuildRef.current = requestRebuild;

    const handleControlChange = () => {
      if (inControlUpdate) return;
      frameNeeded = true;
      scheduleRender();
    };
    controls.addEventListener('change', handleControlChange);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      const asp = w / h;
      perspCamera.aspect = asp;
      perspCamera.updateProjectionMatrix();
      orthoCamera.left = (-frustumSize * asp) / 2;
      orthoCamera.right = (frustumSize * asp) / 2;
      orthoCamera.top = frustumSize / 2;
      orthoCamera.bottom = -frustumSize / 2;
      orthoCamera.updateProjectionMatrix();
      renderer.setSize(w, h);
      frameNeeded = true;
      scheduleRender();
    };
    window.addEventListener('resize', handleResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, perspCamera);
    }
    scheduleRender();

    return () => {
      disposed = true;
      if (frameId !== null) {
        if (isTimeout) window.clearTimeout(frameId);
        else cancelAnimationFrame(frameId);
      }
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('change', handleControlChange);
      unregisterSceneCamera();
      controls.dispose();
      disposeObject3D(dynamicGroup);
      metalBump.dispose();
      envTarget.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="rotke61-viewport"
      className="w-full h-full relative"
    />
  );
}
