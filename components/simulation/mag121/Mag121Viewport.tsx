'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  type BarMagnetPiece,
  type Mag121Params,
  type Mag121Result,
  EARTH_DIPOLE_TILT_DEG,
  evaluateBarMagnetsB,
  traceClosedFieldLoop,
} from '@/lib/physics/magnetic-fields-12-1';

interface Mag121ViewportProps {
  params: Mag121Params;
  result: Mag121Result;
  viewMode: '3d' | '2d';
  isPlaying: boolean;
  resetNonce: number;
}

// Meters-to-world scale so a 0.14 m bar magnet is ~1.96 world units long
const WORLD_SCALE = 14;
const BENCH_Y = -1.35;

interface AnimatedPulse {
  mesh: THREE.Mesh;
  points: THREE.Vector3[];
  phase: number;
  speed: number;
}

interface AnimatedOrbit {
  group: THREE.Group;
  speed: number;
  phase: number;
}

function createBenchGridTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#09152b';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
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

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function createEarthTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Deep ocean gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#133a63');
  grad.addColorStop(0.14, '#0c2749');
  grad.addColorStop(0.5, '#0a203e');
  grad.addColorStop(0.86, '#0c2749');
  grad.addColorStop(1, '#16426d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Stylized translucent continents
  ctx.fillStyle = 'rgba(45, 212, 191, 0.34)';
  const blobs = [
    [115, 78, 48, 30], // North America
    [152, 162, 28, 44], // South America
    [262, 74, 42, 24], // Europe
    [275, 134, 34, 40], // Africa
    [358, 86, 62, 34], // Asia
    [402, 174, 28, 20], // Australia
  ];
  for (const [cx, cy, rx, ry] of blobs) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }

  // Polar ice caps
  ctx.fillStyle = 'rgba(226, 232, 240, 0.28)';
  ctx.fillRect(0, 0, 512, 18);
  ctx.fillRect(0, 238, 512, 18);

  // Latitude & longitude graticule
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.25)';
  ctx.lineWidth = 1;
  for (let lat = 32; lat < 256; lat += 32) {
    ctx.beginPath();
    ctx.moveTo(0, lat);
    ctx.lineTo(512, lat);
    ctx.stroke();
  }
  for (let lon = 0; lon < 512; lon += 42.67) {
    ctx.beginPath();
    ctx.moveTo(lon, 0);
    ctx.lineTo(lon, 256);
    ctx.stroke();
  }

  // Equator highlight
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(512, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLabelSprite(
  text: string,
  borderColor = '#38bdf8',
  bgColor = 'rgba(7, 17, 34, 0.94)',
  scaleY = 0.26,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const font = '700 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.font = font;
  const tw = Math.ceil(ctx.measureText(text).width);
  canvas.width = Math.max(96, tw + 26);
  canvas.height = 44;

  ctx.fillStyle = bgColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(3, 3, canvas.width - 6, canvas.height - 6, 9);
  ctx.fill();
  ctx.stroke();

  ctx.font = font;
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set((canvas.width / canvas.height) * scaleY, scaleY, 1);
  sprite.renderOrder = 30;
  return sprite;
}

function disposeGroup(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mat = mesh.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => {
          const anyM = m as THREE.MeshBasicMaterial;
          if (anyM.map) anyM.map.dispose();
          m.dispose();
        });
      } else if (mat) {
        const anyM = mat as THREE.MeshBasicMaterial;
        if (anyM.map) anyM.map.dispose();
        mat.dispose();
      }
    });
  }
}

/**
 * Composite 3D bar magnet (brushed crimson N, deep cobalt S, brushed steel collar,
 * beveled end plates, internal S->N flux arrow window, and crisp N/S badges).
 */
function buildCompositeBarMagnet(
  piece: BarMagnetPiece,
  showInternalArrow = true,
  translucentBody = false,
): THREE.Group {
  const group = new THREE.Group();
  const lenW = piece.lengthM * WORLD_SCALE;
  const hW = Math.max(0.36, piece.radiusM * WORLD_SCALE * 1.9);
  const dW = hW;
  const halfLen = lenW / 2;
  const northOnRight = piece.dipoleMomentAm2 >= 0;

  const northMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.34,
    metalness: 0.3,
    transparent: translucentBody,
    opacity: translucentBody ? 0.52 : 1,
  });
  const southMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    roughness: 0.34,
    metalness: 0.3,
    transparent: translucentBody,
    opacity: translucentBody ? 0.52 : 1,
  });
  const seamMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.22,
    metalness: 0.72,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.25,
    metalness: 0.65,
  });

  const segLen = Math.max(0.14, halfLen - 0.03);
  const northMesh = new THREE.Mesh(new THREE.BoxGeometry(segLen, hW, dW), northMat);
  northMesh.position.x = (northOnRight ? 1 : -1) * (segLen / 2 + 0.02);
  group.add(northMesh);

  const southMesh = new THREE.Mesh(new THREE.BoxGeometry(segLen, hW, dW), southMat);
  southMesh.position.x = (northOnRight ? -1 : 1) * (segLen / 2 + 0.02);
  group.add(southMesh);

  // Center brushed-steel collar seam
  const collar = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, hW + 0.03, dW + 0.03),
    seamMat,
  );
  group.add(collar);

  // Beveled end trim rims
  const rimGeo = new THREE.BoxGeometry(0.035, hW + 0.025, dW + 0.025);
  const rightRim = new THREE.Mesh(rimGeo, capMat);
  rightRim.position.x = halfLen;
  group.add(rightRim);
  const leftRim = new THREE.Mesh(rimGeo, capMat);
  leftRim.position.x = -halfLen;
  group.add(leftRim);

  // Internal S -> N field arrow (demonstrates EK 12.1.A.3 closed loops inside magnet)
  if (showInternalArrow) {
    const arrowColor = 0xfbbf24;
    const shaftLen = Math.max(0.2, lenW * 0.58);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, shaftLen, 10),
      new THREE.MeshBasicMaterial({ color: arrowColor }),
    );
    shaft.rotation.z = Math.PI / 2;
    shaft.position.y = hW * 0.5 + 0.045;
    group.add(shaft);

    const head = new THREE.Mesh(
      new THREE.ConeGeometry(0.072, 0.16, 12),
      new THREE.MeshBasicMaterial({ color: arrowColor }),
    );
    head.rotation.z = northOnRight ? -Math.PI / 2 : Math.PI / 2;
    head.position.set((northOnRight ? 1 : -1) * (shaftLen / 2 + 0.06), hW * 0.5 + 0.045, 0);
    group.add(head);
  }

  // Contact shadow disc on bench below magnet
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(Math.max(0.45, halfLen * 0.95), 20),
    new THREE.MeshBasicMaterial({
      color: 0x020617,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = BENCH_Y + 0.02;
  group.add(shadowDisc);

  // Crisp Pole labels
  const badgeScale = piece.lengthM < 0.05 ? 0.2 : 0.25;
  const nSprite = createLabelSprite('N', '#f87171', 'rgba(127, 29, 29, 0.95)', badgeScale);
  nSprite.position.set(
    (northOnRight ? 1 : -1) * (halfLen * 0.55),
    hW * 0.5 + 0.34,
    0,
  );
  group.add(nSprite);

  const sSprite = createLabelSprite('S', '#60a5fa', 'rgba(30, 58, 138, 0.95)', badgeScale);
  sSprite.position.set(
    (northOnRight ? -1 : 1) * (halfLen * 0.55),
    hW * 0.5 + 0.34,
    0,
  );
  group.add(sSprite);

  group.position.x = piece.centerX * WORLD_SCALE;
  return group;
}

/**
 * Composite 3D brass magnetic compass with pivoted red/white needle.
 */
function buildCompositeCompass(angleRad: number, labelText?: string): THREE.Group {
  const group = new THREE.Group();

  // Brass housing ring
  const bezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.036, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.72 }),
  );
  group.add(bezel);

  // Dark compass face dial
  const dial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.26, 0.05, 20),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75, metalness: 0.15 }),
  );
  dial.rotation.x = Math.PI / 2;
  dial.position.z = -0.025;
  group.add(dial);

  // Pivot needle group rotating around Z axis in XY plane
  const needleGroup = new THREE.Group();
  needleGroup.rotation.z = angleRad;

  const northHalf = new THREE.Mesh(
    new THREE.ConeGeometry(0.058, 0.21, 8),
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    }),
  );
  northHalf.rotation.z = -Math.PI / 2;
  northHalf.position.x = 0.105;
  needleGroup.add(northHalf);

  const southHalf = new THREE.Mesh(
    new THREE.ConeGeometry(0.058, 0.21, 8),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }),
  );
  southHalf.rotation.z = Math.PI / 2;
  southHalf.position.x = -0.105;
  needleGroup.add(southHalf);

  const pin = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.2, metalness: 0.8 }),
  );
  needleGroup.add(pin);
  needleGroup.position.z = 0.02;
  group.add(needleGroup);

  if (labelText) {
    const sprite = createLabelSprite(labelText, '#fbbf24', 'rgba(7, 17, 34, 0.94)', 0.23);
    sprite.position.set(0, 0.48, 0.05);
    group.add(sprite);
  }

  return group;
}

function addVectorArrow(
  parent: THREE.Group,
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  colorHex: number,
  radius = 0.022,
) {
  const norm = dir.clone();
  if (norm.lengthSq() < 1e-10) return;
  norm.normalize();

  const arrowGroup = new THREE.Group();
  const shaftLen = Math.max(0.08, length * 0.68);
  const headLen = Math.max(0.07, length * 0.32);

  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, shaftLen, 7),
    mat,
  );
  shaft.position.y = shaftLen / 2;
  arrowGroup.add(shaft);

  const head = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 2.4, headLen, 8),
    mat,
  );
  head.position.y = shaftLen + headLen / 2;
  arrowGroup.add(head);

  arrowGroup.position.copy(origin);
  arrowGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), norm);
  parent.add(arrowGroup);
}

function addClosedFieldLinesForPieces(
  parent: THREE.Group,
  pieces: BarMagnetPiece[],
  is3D: boolean,
  pulses: AnimatedPulse[],
) {
  const azimuthAngles = is3D ? [0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, -Math.PI / 3, -(2 * Math.PI) / 3] : [0, Math.PI];
  const radialFractions = pieces.length === 1 ? [0.42, 0.72] : [0.58];

  const lineMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.78,
  });
  const coneMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
  const pulseGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });

  let loopIdx = 0;
  for (const piece of pieces) {
    for (const rFrac of radialFractions) {
      const seedR = piece.radiusM * rFrac;
      for (const az of azimuthAngles) {
        const sy = seedR * Math.cos(az);
        const sz = seedR * Math.sin(az);
        const ptsM = traceClosedFieldLoop(pieces, piece.centerX, sy, sz, 0.009, 185);
        if (ptsM.length < 10) continue;

        const worldPts = ptsM.map(
          (p) => new THREE.Vector3(p.x * WORLD_SCALE, p.y * WORLD_SCALE, p.z * WORLD_SCALE),
        );
        const curve = new THREE.CatmullRomCurve3(worldPts);
        const tubeGeo = new THREE.TubeGeometry(curve, Math.min(72, worldPts.length), 0.017, 5, false);
        parent.add(new THREE.Mesh(tubeGeo, lineMat));

        // Add directional arrowhead along the external return arc
        const midIdx = Math.floor(worldPts.length * 0.52);
        const pA = worldPts[midIdx];
        const pB = worldPts[Math.min(worldPts.length - 1, midIdx + 2)];
        const dir = new THREE.Vector3().subVectors(pB, pA);
        if (dir.lengthSq() > 1e-6) {
          dir.normalize();
          const cone = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 7), coneMat);
          cone.position.copy(pA);
          cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
          parent.add(cone);
        }

        // Animated pulse bead tracing the closed loop continuously (external N->S and internal S->N)
        if (loopIdx % 2 === 0) {
          const bead = new THREE.Mesh(pulseGeo, pulseMat);
          bead.position.copy(worldPts[0]);
          parent.add(bead);
          pulses.push({
            mesh: bead,
            points: worldPts,
            phase: (loopIdx * 0.23) % 1,
            speed: 0.24,
          });
        }
        loopIdx += 1;
      }
    }
  }
}

function addVectorFieldMap(parent: THREE.Group, pieces: BarMagnetPiece[]) {
  const xs = [-0.30, -0.22, -0.14, -0.06, 0.06, 0.14, 0.22, 0.30];
  const ys = [-0.22, -0.14, -0.07, 0.07, 0.14, 0.22];

  for (const x of xs) {
    for (const y of ys) {
      // Skip points overlapping magnet interiors
      let insideMagnet = false;
      for (const p of pieces) {
        if (
          Math.abs(x - p.centerX) < p.lengthM * 0.58 &&
          Math.abs(y) < p.radiusM * 1.9
        ) {
          insideMagnet = true;
          break;
        }
      }
      if (insideMagnet) continue;

      const B = evaluateBarMagnetsB(x, y, 0, pieces);
      const bMagMT = Math.hypot(B.x, B.y, B.z) * 1e3;
      if (bMagMT < 1e-4) continue;

      const intensity = Math.min(1, Math.log10(1 + bMagMT * 8) / 2.2);
      const arrowLen = 0.24 + intensity * 0.36;
      const color = new THREE.Color().setHSL(0.56 - intensity * 0.44, 0.88, 0.56 + intensity * 0.1);

      const dir = new THREE.Vector3(B.x, B.y, B.z).normalize();
      const origin = new THREE.Vector3(
        x * WORLD_SCALE - dir.x * arrowLen * 0.5,
        y * WORLD_SCALE - dir.y * arrowLen * 0.5,
        0,
      );
      addVectorArrow(parent, origin, dir, arrowLen, color.getHex(), 0.017);
    }
  }
}

function addGaussianBoxOverlay(
  parent: THREE.Group,
  result: Mag121Result,
) {
  const { box, preset, fluxNetMicroWb } = result.gauss;
  const gx = box.centerX * WORLD_SCALE;
  const gy = box.centerY * WORLD_SCALE;
  const gz = box.centerZ * WORLD_SCALE;
  const sx = box.halfX * 2 * WORLD_SCALE;
  const sy = box.halfY * 2 * WORLD_SCALE;
  const sz = box.halfZ * 2 * WORLD_SCALE;

  const gGroup = new THREE.Group();
  gGroup.position.set(gx, gy, gz);

  const boxGeo = new THREE.BoxGeometry(sx, sy, sz);
  const fillMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.1,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  gGroup.add(new THREE.Mesh(boxGeo, fillMat));

  const edges = new THREE.EdgesGeometry(boxGeo);
  const line = new THREE.LineSegments(
    edges,
    new THREE.LineBasicMaterial({ color: 0x34d399 }),
  );
  gGroup.add(line);

  // Visual flux indicators on left/right faces
  if (preset === 'north_pole_only') {
    // Outward flux on right face (+x)
    addVectorArrow(
      gGroup,
      new THREE.Vector3(sx / 2, 0.14, 0),
      new THREE.Vector3(1, 0.15, 0),
      0.46,
      0xf87171,
      0.025,
    );
    addVectorArrow(
      gGroup,
      new THREE.Vector3(sx / 2, -0.14, 0),
      new THREE.Vector3(1, -0.15, 0),
      0.46,
      0xf87171,
      0.025,
    );
    // Inward internal S->N flux entering the cut face (-x)!
    addVectorArrow(
      gGroup,
      new THREE.Vector3(-sx / 2 - 0.42, 0, 0),
      new THREE.Vector3(1, 0, 0),
      0.44,
      0xfbbf24,
      0.028,
    );
  }

  const label = createLabelSprite(
    `∮ B·dA = ${Math.abs(fluxNetMicroWb) < 0.05 ? '0.00' : fluxNetMicroWb.toFixed(2)} μWb`,
    '#34d399',
    'rgba(6, 78, 59, 0.92)',
    0.25,
  );
  label.position.set(0, sy / 2 + 0.34, 0);
  gGroup.add(label);

  parent.add(gGroup);
}

function buildEarthDipoleScene(
  parent: THREE.Group,
  result: Mag121Result,
  earthTex: THREE.CanvasTexture,
  is3D: boolean,
  pulses: AnimatedPulse[],
) {
  const earthRadius = 1.65;
  const tiltRad = (EARTH_DIPOLE_TILT_DEG * Math.PI) / 180;

  // Translucent stylized Earth globe
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(earthRadius, 28, 20),
    new THREE.MeshStandardMaterial({
      map: earthTex,
      color: 0xffffff,
      roughness: 0.65,
      metalness: 0.08,
      transparent: true,
      opacity: 0.72,
    }),
  );
  parent.add(globe);

  // Geographic N-S rotation axis (vertical Y)
  const geoAxis = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, earthRadius * 2.55, 10),
    new THREE.MeshBasicMaterial({ color: 0x94a3b8 }),
  );
  parent.add(geoAxis);

  const geoN = createLabelSprite('Geographic North', '#cbd5e1', 'rgba(15, 23, 42, 0.92)', 0.22);
  geoN.position.set(0, earthRadius + 0.58, 0);
  parent.add(geoN);

  const geoS = createLabelSprite('Geographic South', '#cbd5e1', 'rgba(15, 23, 42, 0.92)', 0.22);
  geoS.position.set(0, -(earthRadius + 0.52), 0);
  parent.add(geoS);

  // Tilted internal magnetic dipole group (Magnetic SOUTH near Geographic NORTH!)
  const dipoleGroup = new THREE.Group();
  dipoleGroup.rotation.z = -tiltRad;

  const magBodyH = 1.55;
  const magBodyW = 0.42;
  // Top half is Magnetic SOUTH (blue) so external field lines enter here!
  const topSouth = new THREE.Mesh(
    new THREE.BoxGeometry(magBodyW, magBodyH / 2, magBodyW),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35, metalness: 0.3 }),
  );
  topSouth.position.y = magBodyH / 4;
  dipoleGroup.add(topSouth);

  // Bottom half is Magnetic NORTH (red) so external field lines exit here!
  const botNorth = new THREE.Mesh(
    new THREE.BoxGeometry(magBodyW, magBodyH / 2, magBodyW),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.3 }),
  );
  botNorth.position.y = -magBodyH / 4;
  dipoleGroup.add(botNorth);

  const magSBadge = createLabelSprite('Mag S', '#60a5fa', 'rgba(30, 58, 138, 0.95)', 0.22);
  magSBadge.position.set(0.56, 0.72, 0.2);
  dipoleGroup.add(magSBadge);

  const magNBadge = createLabelSprite('Mag N', '#f87171', 'rgba(127, 29, 29, 0.95)', 0.22);
  magNBadge.position.set(-0.56, -0.72, 0.2);
  dipoleGroup.add(magNBadge);

  // Dipole field lines r = L * cos²(λ), exiting Magnetic North (bottom) -> Magnetic South (top)
  const shellRadii = [2.6, 3.6];
  const azimuths = is3D ? [0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, -Math.PI / 3, -(2 * Math.PI) / 3] : [0, Math.PI];
  const tubeMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.72,
  });
  const coneMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
  const pulseGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });

  let idx = 0;
  for (const L of shellRadii) {
    for (const az of azimuths) {
      const pts: THREE.Vector3[] = [];
      const steps = 44;
      for (let i = 0; i <= steps; i++) {
        // Latitude from -80° (bottom Mag N) to +80° (top Mag S)
        const lat = (-0.44 + (0.88 * i) / steps) * Math.PI;
        const r = L * Math.cos(lat) * Math.cos(lat);
        if (r < 0.35) continue;
        const x = r * Math.cos(lat) * Math.cos(az);
        const y = r * Math.sin(lat);
        const z = r * Math.cos(lat) * Math.sin(az);
        pts.push(new THREE.Vector3(x, y, z));
      }
      if (pts.length < 6) continue;
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 36, 0.018, 5, false);
      dipoleGroup.add(new THREE.Mesh(geo, tubeMat));

      const mid = Math.floor(pts.length / 2);
      const dir = new THREE.Vector3().subVectors(pts[mid + 1], pts[mid]).normalize();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 7), coneMat);
      cone.position.copy(pts[mid]);
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      dipoleGroup.add(cone);

      if (idx % 2 === 0) {
        const bead = new THREE.Mesh(pulseGeo, pulseMat);
        dipoleGroup.add(bead);
        pulses.push({ mesh: bead, points: pts, phase: (idx * 0.19) % 1, speed: 0.22 });
      }
      idx += 1;
    }
  }

  // Interactive Latitude Compass on Earth's surface (right meridian in XY plane)
  const latRad = (result.earth.latitudeDeg * Math.PI) / 180;
  const cx = (earthRadius + 0.32) * Math.cos(latRad);
  const cy = (earthRadius + 0.32) * Math.sin(latRad);

  // Tangent northward direction at (cos lat, sin lat) is (-sin lat, cos lat)
  // Inward radial direction is (-cos lat, -sin lat)
  const bH = result.earth.bHorizontalUT;
  const bV = result.earth.bVerticalUT; // positive = downward into Earth
  const fx = -Math.sin(latRad) * bH - Math.cos(latRad) * bV;
  const fy = Math.cos(latRad) * bH - Math.sin(latRad) * bV;
  const compassAngle = Math.atan2(fy, fx);

  const compass = buildCompositeCompass(
    compassAngle,
    `${Math.abs(result.earth.latitudeDeg).toFixed(0)}°${result.earth.latitudeDeg >= 0 ? 'N' : 'S'} · Dip ${result.earth.inclinationDipDeg.toFixed(0)}°`,
  );
  compass.position.set(cx, cy, 0.08);
  dipoleGroup.add(compass);

  parent.add(dipoleGroup);
}

function buildMaterialsDomainsScene(
  parent: THREE.Group,
  params: Mag121Params,
  result: Mag121Result,
  orbits: AnimatedOrbit[],
) {
  const matRes = result.material;
  const applied = matRes.appliedFieldMT;

  // Flanking Helmholtz / solenoid copper coil rings showing external field source
  const coilMat = new THREE.MeshStandardMaterial({
    color: applied !== 0 ? 0xd97706 : 0x475569,
    emissive: applied !== 0 ? 0x78350f : 0x000000,
    emissiveIntensity: 0.35,
    roughness: 0.32,
    metalness: 0.72,
  });
  for (const xPos of [-2.45, 2.45]) {
    const coilRing = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.095, 12, 28), coilMat);
    coilRing.rotation.y = Math.PI / 2;
    coilRing.position.x = xPos;
    parent.add(coilRing);
  }

  // External field guide arrows when B_ext != 0
  if (Math.abs(applied) > 0.2) {
    const sign = applied > 0 ? 1 : -1;
    for (const yOff of [-1.25, 1.25]) {
      addVectorArrow(
        parent,
        new THREE.Vector3(-sign * 2.1, yOff, 0),
        new THREE.Vector3(sign, 0, 0),
        4.2,
        0x38bdf8,
        0.022,
      );
    }
    const extBadge = createLabelSprite(
      `B_ext = ${applied > 0 ? '+' : ''}${applied.toFixed(0)} mT`,
      '#38bdf8',
      'rgba(7, 17, 34, 0.94)',
      0.24,
    );
    extBadge.position.set(0, 1.62, 0);
    parent.add(extBadge);
  } else {
    const offBadge = createLabelSprite(
      'B_ext = 0 mT (External Field Removed)',
      '#fbbf24',
      'rgba(69, 26, 3, 0.92)',
      0.24,
    );
    offBadge.position.set(0, 1.62, 0);
    parent.add(offBadge);
  }

  // Translucent 3D Material Specimen Block
  const slabGeo = new THREE.BoxGeometry(3.4, 2.0, 1.4);
  const tintMap: Record<string, number> = {
    ferromagnetic: 0xf59e0b,
    paramagnetic: 0x38bdf8,
    diamagnetic: 0xa78bfa,
    vacuum: 0x64748b,
  };
  const tintColor = tintMap[matRes.spec.materialClass] ?? 0x38bdf8;
  const slabMat = new THREE.MeshStandardMaterial({
    color: tintColor,
    roughness: 0.35,
    metalness: 0.2,
    transparent: true,
    opacity: matRes.spec.materialClass === 'vacuum' ? 0.05 : 0.16,
    depthWrite: false,
  });
  parent.add(new THREE.Mesh(slabGeo, slabMat));
  parent.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(slabGeo),
      new THREE.LineBasicMaterial({ color: tintColor }),
    ),
  );

  // Induced N/S pole caps on the specimen when magnetized
  if (Math.abs(matRes.netAlignmentFraction) > 0.06 && matRes.spec.materialClass !== 'vacuum') {
    const northOnRight = matRes.netAlignmentFraction > 0;
    const nBadge = createLabelSprite('Induced N', '#f87171', 'rgba(127, 29, 29, 0.94)', 0.21);
    nBadge.position.set(northOnRight ? 1.88 : -1.88, 1.15, 0);
    parent.add(nBadge);
    const sBadge = createLabelSprite('Induced S', '#60a5fa', 'rgba(30, 58, 138, 0.94)', 0.21);
    sBadge.position.set(northOnRight ? -1.88 : 1.88, 1.15, 0);
    parent.add(sBadge);
  }

  // Render 24 atomic magnetic dipoles / domains (skipped in Vacuum)
  if (matRes.spec.materialClass !== 'vacuum') {
    const orbitRingGeo = new THREE.TorusGeometry(0.145, 0.01, 6, 18);
    const orbitRingMat = new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.55,
    });
    const electronGeo = new THREE.SphereGeometry(0.032, 8, 8);
    const electronMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

    for (const dom of matRes.domains) {
      const pos = new THREE.Vector3(
        dom.gx * WORLD_SCALE * 1.15,
        dom.gy * WORLD_SCALE * 1.15,
        dom.gz * WORLD_SCALE * 1.15,
      );
      const dir = new THREE.Vector3(dom.dirX, dom.dirY, dom.dirZ).normalize();
      const arrowColor =
        matRes.spec.materialClass === 'diamagnetic' && Math.abs(applied) > 0.2
          ? 0xc084fc
          : dom.alignedWithField
          ? 0xf59e0b
          : 0x94a3b8;

      const dGroup = new THREE.Group();
      dGroup.position.copy(pos);
      dGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

      // Dipole arrow shaft & red N tip
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.24, 7),
        new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 }),
      );
      shaft.position.y = -0.05;
      dGroup.add(shaft);

      const tip = new THREE.Mesh(
        new THREE.ConeGeometry(0.06, 0.14, 8),
        new THREE.MeshStandardMaterial({
          color: arrowColor,
          emissive: arrowColor,
          emissiveIntensity: 0.35,
          roughness: 0.35,
        }),
      );
      tip.position.y = 0.13;
      dGroup.add(tip);

      // Orbiting electron current loop perpendicular to dipole axis (EK 12.1.B.1)
      if (params.showElectronOrbits) {
        const ring = new THREE.Mesh(orbitRingGeo, orbitRingMat);
        ring.rotation.x = Math.PI / 2;
        dGroup.add(ring);

        const spinPivot = new THREE.Group();
        const electron = new THREE.Mesh(electronGeo, electronMat);
        electron.position.set(0.145, 0, 0);
        spinPivot.add(electron);
        dGroup.add(spinPivot);

        orbits.push({
          group: spinPivot,
          speed: 3.4 + (dom.id % 4) * 0.35,
          phase: dom.id * 0.7,
        });
      }

      parent.add(dGroup);
    }
  } else {
    const vacLabel = createLabelSprite(
      'Free Space · μ = μ₀ = 4π×10⁻⁷ T·m/A',
      '#94a3b8',
      'rgba(15, 23, 42, 0.94)',
      0.24,
    );
    parent.add(vacLabel);
  }
}

function buildPermeabilityLabScene(
  parent: THREE.Group,
  params: Mag121Params,
  result: Mag121Result,
  pulses: AnimatedPulse[],
) {
  const perm = result.permeability;
  const isFerro = perm.spec.materialClass === 'ferromagnetic';
  const isDia = perm.spec.materialClass === 'diamagnetic';
  const isVac = perm.spec.materialClass === 'vacuum';

  // Solenoid windings around the core (7 copper turns)
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.3,
    metalness: 0.75,
  });
  for (let i = -3; i <= 3; i++) {
    const turn = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.055, 10, 26), copperMat);
    turn.rotation.y = Math.PI / 2;
    turn.position.x = i * 0.48;
    parent.add(turn);
  }

  // Cylindrical material core inside solenoid
  const tempFrac = Math.min(1, Math.max(0, (params.temperatureK - 300) / 1000));
  const coreColor = isVac
    ? 0x64748b
    : perm.isAboveCurie
    ? 0xef4444
    : isFerro
    ? new THREE.Color(0x94a3b8).lerp(new THREE.Color(0xf97316), tempFrac * 0.8).getHex()
    : isDia
    ? 0xa78bfa
    : 0x38bdf8;

  const coreMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 3.1, 22),
    new THREE.MeshStandardMaterial({
      color: coreColor,
      emissive: perm.isAboveCurie ? 0x991b1b : 0x000000,
      emissiveIntensity: perm.isAboveCurie ? 0.55 : 0,
      roughness: 0.36,
      metalness: isVac ? 0.1 : 0.45,
      transparent: true,
      opacity: isVac ? 0.12 : 0.42,
    }),
  );
  coreMesh.rotation.z = Math.PI / 2;
  parent.add(coreMesh);

  // Crystalline easy-axis orientation indicator rods inside core
  if (!isVac) {
    const orientGroup = new THREE.Group();
    orientGroup.rotation.z = (params.orientationDeg * Math.PI) / 180;
    const axisMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.72,
    });
    for (const xOff of [-0.9, 0, 0.9]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.76, 8), axisMat);
      rod.rotation.z = Math.PI / 2;
      rod.position.x = xOff;
      orientGroup.add(rod);
    }
    parent.add(orientGroup);
  }

  // Flux lines demonstrating funneling (μ_r > 1), straight (μ_r = 1), or subtle expulsion (μ_r < 1)
  const funnelStrength = isVac
    ? 0
    : isDia
    ? -0.22
    : perm.muR > 1.5
    ? Math.min(0.72, Math.log10(perm.muR) * 0.34)
    : 0.08;

  const yOffsets = [-1.45, -1.0, -0.55, 0, 0.55, 1.0, 1.45];
  const fluxColor = perm.muR > 2 ? 0xfbbf24 : isDia ? 0xc084fc : 0x38bdf8;
  const tubeMat = new THREE.MeshBasicMaterial({
    color: fluxColor,
    transparent: true,
    opacity: 0.82,
  });
  const pulseGeo = new THREE.SphereGeometry(0.052, 8, 8);
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  yOffsets.forEach((y0, idx) => {
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 28; s++) {
      const x = -3.4 + (6.8 * s) / 28;
      // Smooth bell envelope inside the core [-1.55, +1.55]
      const insideEnv = Math.exp(-Math.pow(x / 1.45, 4));
      const y = y0 * (1 - funnelStrength * insideEnv);
      pts.push(new THREE.Vector3(x, y, 0));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    parent.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.02, 5, false), tubeMat));

    const bead = new THREE.Mesh(pulseGeo, pulseMat);
    parent.add(bead);
    pulses.push({
      mesh: bead,
      points: pts,
      phase: (idx * 0.14) % 1,
      speed: 0.35 + Math.min(0.4, params.appliedB0MT / 220),
    });
  });

  const badge = createLabelSprite(
    `μ / μ₀ = ${perm.muR > 2 ? perm.muR.toFixed(1) : perm.muR.toFixed(5)} · B = ${perm.bInsideMT.toFixed(1)} mT`,
    perm.isAboveCurie ? '#f87171' : '#38bdf8',
    'rgba(7, 17, 34, 0.95)',
    0.25,
  );
  badge.position.set(0, 1.72, 0);
  parent.add(badge);
}

export function Mag121Viewport({
  params,
  result,
  viewMode,
  isPlaying,
  resetNonce,
}: Mag121ViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const paramsRef = useRef(params);
  const resultRef = useRef(result);
  const viewModeRef = useRef(viewMode);
  const isPlayingRef = useRef(isPlaying);

  const rebuildSceneRef = useRef<(() => void) | null>(null);
  const updateCameraRef = useRef<((mode: '3d' | '2d') => void) | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#060d1b');
    scene.fog = new THREE.Fog('#060d1b', 16, 36);

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100,
    );
    camera.position.set(0.3, 2.9, 6.8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const gl = renderer.getContext();
    const rendererInfo = String(gl.getParameter(gl.RENDERER) ?? '');
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|Mesa/i.test(rendererInfo);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const controls = new OrbitControls(camera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxDistance = 16;
    controls.minDistance = 2.6;
    controls.target.set(0, 0, 0);

    // Warm/Cool Lighting Contrast
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.95);
    scene.add(hemiLight);
    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.35);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    rimLight.position.set(-6, 3, -5);
    scene.add(rimLight);

    // Static Lab Bench Surface
    const benchTex = createBenchGridTexture();
    const benchGeo = new THREE.BoxGeometry(11.5, 0.24, 7.6);
    const benchMat = new THREE.MeshStandardMaterial({
      map: benchTex,
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.14,
    });
    const benchMesh = new THREE.Mesh(benchGeo, benchMat);
    benchMesh.position.y = BENCH_Y - 0.12;
    scene.add(benchMesh);

    const earthTex = createEarthTexture();
    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);

    let pulses: AnimatedPulse[] = [];
    let orbits: AnimatedOrbit[] = [];

    const rebuildScene = () => {
      disposeGroup(dynamicGroup);
      pulses = [];
      orbits = [];

      const p = paramsRef.current;
      const r = resultRef.current;
      const is3D = viewModeRef.current === '3d';

      benchMesh.visible = !(p.mode === 'two_dipoles_earth' && p.twoDipoleSubMode === 'earth_dipole');

      if (p.mode === 'dipole_gauss') {
        for (const piece of r.pieces) {
          dynamicGroup.add(buildCompositeBarMagnet(piece, true, p.showGaussSurface));
        }
        if (p.showFieldLines) {
          addClosedFieldLinesForPieces(dynamicGroup, r.pieces, is3D, pulses);
        }
        if (p.showVectorMap) {
          addVectorFieldMap(dynamicGroup, r.pieces);
        }
        if (p.showGaussSurface) {
          addGaussianBoxOverlay(dynamicGroup, r);
        }
        // Movable Magnetic Compass Probe
        const angleRad = (r.probe.fieldDirDeg * Math.PI) / 180;
        const compass = buildCompositeCompass(
          angleRad,
          `|B| = ${r.probe.bMagMT.toFixed(2)} mT`,
        );
        compass.position.set(r.probe.xM * WORLD_SCALE, r.probe.yM * WORLD_SCALE, 0.08);
        dynamicGroup.add(compass);
      } else if (p.mode === 'two_dipoles_earth') {
        if (p.twoDipoleSubMode === 'two_magnets') {
          for (const piece of r.twoMagnets.pieces) {
            dynamicGroup.add(buildCompositeBarMagnet(piece, true, false));
          }
          if (p.showFieldLines) {
            addClosedFieldLinesForPieces(dynamicGroup, r.twoMagnets.pieces, is3D, pulses);
          }
          if (p.showVectorMap) {
            addVectorFieldMap(dynamicGroup, r.twoMagnets.pieces);
          }

          // Force interaction arrows on both magnets
          const isAttract = r.twoMagnets.interaction === 'attract';
          const forceColor = isAttract ? 0x34d399 : 0xf43f5e;
          const leftPiece = r.twoMagnets.pieces[0];
          const rightPiece = r.twoMagnets.pieces[1];

          addVectorArrow(
            dynamicGroup,
            new THREE.Vector3(leftPiece.centerX * WORLD_SCALE, -0.78, 0),
            new THREE.Vector3(isAttract ? 1 : -1, 0, 0),
            0.95,
            forceColor,
            0.032,
          );
          addVectorArrow(
            dynamicGroup,
            new THREE.Vector3(rightPiece.centerX * WORLD_SCALE, -0.78, 0),
            new THREE.Vector3(isAttract ? -1 : 1, 0, 0),
            0.95,
            forceColor,
            0.032,
          );

          const forceLabel = createLabelSprite(
            `${isAttract ? 'ATTRACT' : 'REPEL'} · F = ${r.twoMagnets.forceNewtons.toFixed(2)} N`,
            isAttract ? '#34d399' : '#f43f5e',
            'rgba(7, 17, 34, 0.94)',
            0.25,
          );
          forceLabel.position.set(0, -1.06, 0);
          dynamicGroup.add(forceLabel);

          if (r.twoMagnets.hasNullPointAtMidpoint) {
            const nullRing = new THREE.Mesh(
              new THREE.TorusGeometry(0.18, 0.025, 8, 20),
              new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
            );
            dynamicGroup.add(nullRing);
            const nullBadge = createLabelSprite('B = 0 Null', '#fbbf24', 'rgba(69, 26, 3, 0.92)', 0.2);
            nullBadge.position.set(0, 0.42, 0.06);
            dynamicGroup.add(nullBadge);
          }
        } else {
          buildEarthDipoleScene(dynamicGroup, r, earthTex, is3D, pulses);
        }
      } else if (p.mode === 'materials_domains') {
        buildMaterialsDomainsScene(dynamicGroup, p, r, orbits);
      } else {
        buildPermeabilityLabScene(dynamicGroup, p, r, pulses);
      }
    };

    const setCameraForMode = (mode: '3d' | '2d') => {
      if (mode === '2d') {
        camera.position.set(0, 0.15, 7.6);
        controls.enableRotate = false;
      } else {
        camera.position.set(0.35, 2.7, 6.7);
        controls.enableRotate = true;
      }
      controls.target.set(0, 0, 0);
      controls.update();
    };

    rebuildSceneRef.current = rebuildScene;
    updateCameraRef.current = setCameraForMode;

    rebuildScene();
    setCameraForMode(viewModeRef.current);

    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (isPlayingRef.current) {
        for (const p of pulses) {
          p.phase = (p.phase + dt * p.speed) % 1;
          const exactIdx = p.phase * (p.points.length - 1);
          const i0 = Math.floor(exactIdx);
          const i1 = Math.min(p.points.length - 1, i0 + 1);
          const frac = exactIdx - i0;
          p.mesh.position.lerpVectors(p.points[i0], p.points[i1], frac);
        }
        for (const o of orbits) {
          o.phase += dt * o.speed;
          o.group.rotation.y = o.phase;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        timerId = window.setTimeout(() => {
          if (!disposed) rafId = window.requestAnimationFrame(animate);
        }, 75);
      } else {
        rafId = window.requestAnimationFrame(animate);
      }
    };
    rafId = window.requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      window.removeEventListener('resize', handleResize);
      unregisterSceneCamera();
      controls.dispose();
      disposeGroup(dynamicGroup);
      benchGeo.dispose();
      benchMat.dispose();
      benchTex.dispose();
      earthTex.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    paramsRef.current = params;
    resultRef.current = result;
    viewModeRef.current = viewMode;
    rebuildSceneRef.current?.();
  }, [params, result, viewMode]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    viewModeRef.current = viewMode;
    updateCameraRef.current?.(viewMode);
  }, [viewMode, resetNonce]);

  return (
    <div
      ref={mountRef}
      data-testid="mag121-viewport"
      data-mode={params.mode}
      className="w-full h-full"
    />
  );
}
