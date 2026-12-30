'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  Circuits112Params,
  Circuits112Result,
} from '@/lib/physics/simple-circuits-11-2';

export interface Circuits112ViewportProps {
  params: Circuits112Params;
  result: Circuits112Result;
  viewMode: '3d' | '2d';
  resetNonce: number;
}

interface FlowSegment {
  points: THREE.Vector3[];
  currentA: number;
  isShort?: boolean;
}

function createBrushedBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      const shade = 112 + Math.floor(Math.sin(y * 0.45) * 14 + (y % 5) * 3);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, 256, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createBenchGridTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#091529';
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
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function createLabelSprite(
  text: string,
  accentColor = '#38bdf8',
  bgHex = 'rgba(6, 15, 32, 0.92)',
  scaleH = 0.42,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const fontSize = 30;
  const padX = 20;
  let width = 260;
  const height = 56;
  if (ctx) {
    ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
    const measured = ctx.measureText(text).width;
    width = Math.max(120, Math.ceil(measured + padX * 2));
  }
  canvas.width = width;
  canvas.height = height;
  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    const r = 12;
    ctx.beginPath();
    ctx.moveTo(r, 2);
    ctx.lineTo(width - r, 2);
    ctx.quadraticCurveTo(width - 2, 2, width - 2, r);
    ctx.lineTo(width - 2, height - r);
    ctx.quadraticCurveTo(width - 2, height - 2, width - r, height - 2);
    ctx.lineTo(r, height - 2);
    ctx.quadraticCurveTo(2, height - 2, 2, height - r);
    ctx.lineTo(2, r);
    ctx.quadraticCurveTo(2, 2, r, 2);
    ctx.closePath();
    ctx.fillStyle = bgHex;
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, width / 2, height / 2 + 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  const aspect = width / height;
  sprite.scale.set(scaleH * aspect, scaleH, 1);
  sprite.renderOrder = 25;
  return sprite;
}

function createMeterFaceTexture(
  letter: 'A' | 'V',
  reading: string,
  isFault = false,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = isFault ? '#2a0c12' : '#08182e';
    ctx.fillRect(0, 0, 256, 192);
    ctx.strokeStyle = isFault ? '#f87171' : letter === 'A' ? '#38bdf8' : '#34d399';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 240, 176);

    // Circle badge with A or V
    ctx.beginPath();
    ctx.arc(54, 58, 28, 0, Math.PI * 2);
    ctx.fillStyle = isFault ? 'rgba(248, 113, 113, 0.22)' : letter === 'A' ? 'rgba(56, 189, 248, 0.18)' : 'rgba(52, 211, 153, 0.18)';
    ctx.fill();
    ctx.strokeStyle = isFault ? '#fca5a5' : letter === 'A' ? '#7dd3fc' : '#6ee7b7';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 32px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, 54, 59);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 20px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(letter === 'A' ? 'AMMETER' : 'VOLTMETER', 94, 58);

    ctx.fillStyle = isFault ? '#fca5a5' : '#f8fafc';
    ctx.font = '800 44px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(reading, 128, 134);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Sprite) {
      if (obj.geometry) obj.geometry.dispose();
      const mat = obj.material;
      const disposeMat = (m: THREE.Material) => {
        if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose();
        m.dispose();
      };
      if (Array.isArray(mat)) mat.forEach(disposeMat);
      else if (mat) disposeMat(mat);
    }
  });
  while (group.children.length > 0) {
    group.remove(group.children[0]);
  }
}

function addWireSegment(
  parent: THREE.Group,
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  mat: THREE.Material,
) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 0.001) return;
  const geo = new THREE.CylinderGeometry(radius, radius, len, 12);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(mesh);
}

function addWirePath(
  parent: THREE.Group,
  points: THREE.Vector3[],
  mat: THREE.Material,
  nodeMat: THREE.Material,
  radius = 0.042,
) {
  for (let i = 0; i < points.length - 1; i++) {
    addWireSegment(parent, points[i], points[i + 1], radius, mat);
  }
  for (let i = 0; i < points.length; i++) {
    const post = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.45, 12, 12), nodeMat);
    post.position.copy(points[i]);
    parent.add(post);
  }
}

function buildBattery3D(
  emfLabel: string,
  bumpMap: THREE.Texture,
  options?: { vertical?: boolean; isVariable?: boolean; dialNorm?: number },
): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x162238,
    roughness: 0.55,
    metalness: 0.3,
  });
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.35,
    metalness: 0.65,
    bumpMap,
    bumpScale: 0.015,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.28,
    metalness: 0.85,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.25,
    metalness: 0.9,
  });

  // Base cradle
  const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 1.45), baseMat);
  cradle.position.y = 0.07;
  g.add(cradle);

  // Main cylindrical battery cell oriented along Z (-Z is +, +Z is -)
  const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.06, 24), bodyMat);
  cell.rotation.x = Math.PI / 2;
  cell.position.y = 0.42;
  g.add(cell);

  // Positive brass collar & terminal nub at -Z
  const posCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.26, 24), copperMat);
  posCollar.rotation.x = Math.PI / 2;
  posCollar.position.set(0, 0.42, -0.42);
  g.add(posCollar);

  const posNub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 18), steelMat);
  posNub.rotation.x = Math.PI / 2;
  posNub.position.set(0, 0.42, -0.6);
  g.add(posNub);

  // Negative flat cap at +Z
  const negCap = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.08, 24), steelMat);
  negCap.rotation.x = Math.PI / 2;
  negCap.position.set(0, 0.42, 0.56);
  g.add(negCap);

  // Terminal posts at wire height (y = 0.18)
  const postPos = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.28, 14), copperMat);
  postPos.position.set(0, 0.22, -0.65);
  g.add(postPos);
  const postNeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.28, 14), steelMat);
  postNeg.position.set(0, 0.22, 0.65);
  g.add(postNeg);

  // Variable dial ring if variable power supply
  if (options?.isVariable) {
    const knobBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.18, 0.12, 20),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.6 }),
    );
    knobBase.position.set(0, 0.74, 0);
    g.add(knobBase);

    const angle = -Math.PI * 0.7 + (options.dialNorm ?? 0.5) * Math.PI * 1.4;
    const pointer = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.06, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.5 }),
    );
    pointer.position.set(Math.sin(angle) * 0.06, 0.81, -Math.cos(angle) * 0.06);
    pointer.rotation.y = -angle;
    g.add(pointer);
  }

  const label = createLabelSprite(`+ ${emfLabel} −`, '#fbbf24', 'rgba(15, 23, 42, 0.92)', 0.30);
  label.position.set(0, 1.04, 0);
  g.add(label);

  if (!options?.vertical) {
    g.rotation.y = 0;
  }
  return g;
}

function buildBulb3D(
  tag: string,
  glow: number,
  options?: { unscrewed?: boolean; sharedHighlight?: boolean; subText?: string },
): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x17253d,
    roughness: 0.5,
    metalness: 0.35,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a038,
    roughness: 0.26,
    metalness: 0.88,
  });

  // Pedestal base
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.48, 0.16, 24),
    baseMat,
  );
  ped.position.y = 0.08;
  g.add(ped);

  // Shared-element highlight halo on bench if Mode 2 center rung
  if (options?.sharedHighlight) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.54, 0.035, 10, 32),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.85,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.03;
    g.add(ring);
  }

  // Brass socket collar
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.22, 20), brassMat);
  socket.position.y = 0.25;
  g.add(socket);

  // Two side terminal posts
  const pLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.2, 12), brassMat);
  pLeft.position.set(-0.38, 0.16, 0);
  g.add(pLeft);
  const pRight = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.2, 12), brassMat);
  pRight.position.set(0.38, 0.16, 0);
  g.add(pRight);

  // Removable bulb sub-group (lifts up & tilts when unscrewed!)
  const bulbUnit = new THREE.Group();
  const screwBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.17, 0.22, 20), brassMat);
  screwBase.position.y = 0.42;
  bulbUnit.add(screwBase);

  const clampedGlow = Math.max(0, Math.min(1, glow));
  const filColor = new THREE.Color().lerpColors(
    new THREE.Color(0x475569),
    new THREE.Color(0xfff4b0),
    clampedGlow,
  );
  const filMat = new THREE.MeshStandardMaterial({
    color: filColor,
    emissive: new THREE.Color(0xffb703),
    emissiveIntensity: clampedGlow * 3.2,
    roughness: 0.2,
  });

  // Filament arch inside globe
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.54, 0),
    new THREE.Vector3(-0.06, 0.78, 0.03),
    new THREE.Vector3(0, 0.86, 0),
    new THREE.Vector3(0.06, 0.78, -0.03),
    new THREE.Vector3(0.08, 0.54, 0),
  ]);
  const filament = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.02, 8, false), filMat);
  bulbUnit.add(filament);

  // Inner warm glow core when lit
  if (clampedGlow > 0.03) {
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.18 + clampedGlow * 0.14, 18, 18),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.18 + clampedGlow * 0.48,
        depthWrite: false,
      }),
    );
    core.position.y = 0.78;
    bulbUnit.add(core);

    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.42 + clampedGlow * 0.22, 18, 18),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: clampedGlow * 0.22,
        depthWrite: false,
      }),
    );
    halo.position.y = 0.78;
    bulbUnit.add(halo);
  }

  // Translucent glass globe
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 22, 22),
    new THREE.MeshPhysicalMaterial({
      color: clampedGlow > 0.05 ? 0xfffbeb : 0xcbd5e1,
      emissive: 0xfbbf24,
      emissiveIntensity: clampedGlow * 0.35,
      transparent: true,
      opacity: 0.34,
      roughness: 0.1,
      metalness: 0.05,
      depthWrite: false,
    }),
  );
  glass.position.y = 0.78;
  bulbUnit.add(glass);

  if (options?.unscrewed) {
    bulbUnit.position.set(0.16, 0.52, 0.08);
    bulbUnit.rotation.z = -0.34;
  }
  g.add(bulbUnit);

  const labelText = options?.subText ? `${tag} · ${options.subText}` : tag;
  const label = createLabelSprite(
    labelText,
    options?.unscrewed ? '#f87171' : clampedGlow > 0.1 ? '#fbbf24' : '#64748b',
    'rgba(7, 17, 34, 0.92)',
    0.29,
  );
  label.position.set(0, options?.unscrewed ? 1.72 : 1.32, 0);
  g.add(label);

  return g;
}

function buildSwitch3D(labelTag: string, closed: boolean): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x162238,
    roughness: 0.55,
    metalness: 0.3,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.25,
    metalness: 0.88,
  });
  const handleMat = new THREE.MeshStandardMaterial({
    color: closed ? 0x10b981 : 0xef4444,
    roughness: 0.35,
    metalness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.44), baseMat);
  base.position.y = 0.07;
  g.add(base);

  const pivotPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 14), brassMat);
  pivotPost.position.set(-0.42, 0.22, 0);
  g.add(pivotPost);

  const catchPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 14), brassMat);
  catchPost.position.set(0.42, 0.22, 0);
  g.add(catchPost);

  const bladePivot = new THREE.Group();
  bladePivot.position.set(-0.42, 0.3, 0);
  bladePivot.rotation.z = closed ? 0 : 0.72;

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.045, 0.08), brassMat);
  blade.position.x = 0.46;
  bladePivot.add(blade);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 12), handleMat);
  grip.rotation.z = Math.PI / 2;
  grip.position.set(0.96, 0.04, 0);
  bladePivot.add(grip);

  g.add(bladePivot);

  const lbl = createLabelSprite(
    `${labelTag} ${closed ? 'CLOSED' : 'OPEN'}`,
    closed ? '#34d399' : '#f87171',
    'rgba(7, 17, 34, 0.92)',
    0.27,
  );
  lbl.position.set(0, 0.88, -0.45);
  g.add(lbl);

  return g;
}

function buildResistor3D(
  tag: string,
  options?: { isVariable?: boolean; dialNorm?: number },
): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x162238, roughness: 0.55, metalness: 0.3 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xd6b98c, roughness: 0.42, metalness: 0.1 });
  const leadMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.9 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.14, 0.54), baseMat);
  base.position.y = 0.07;
  g.add(base);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.86, 20), ceramicMat);
  body.rotation.z = Math.PI / 2;
  body.position.y = 0.36;
  g.add(body);

  // 4 color bands
  const bandColors = [0xd97706, 0x0284c7, 0xef4444, 0xfbbf24];
  bandColors.forEach((col, idx) => {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.188, 0.188, 0.07, 20),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }),
    );
    band.rotation.z = Math.PI / 2;
    band.position.set(-0.27 + idx * 0.18, 0.36, 0);
    g.add(band);
  });

  // Axial wire leads into posts
  const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.16, 12), leadMat);
  lead.rotation.z = Math.PI / 2;
  lead.position.y = 0.36;
  g.add(lead);

  [-0.56, 0.56].forEach((x) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.28, 12), leadMat);
    post.position.set(x, 0.24, 0);
    g.add(post);
  });

  if (options?.isVariable) {
    // Rheostat brass slider rail + sliding wiper block
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.98, 12),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.22 }),
    );
    rail.rotation.z = Math.PI / 2;
    rail.position.y = 0.68;
    g.add(rail);

    const wiperX = -0.34 + (options.dialNorm ?? 0.5) * 0.68;
    const wiper = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.22, 0.24),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.5,
        roughness: 0.25,
      }),
    );
    wiper.position.set(wiperX, 0.64, 0);
    g.add(wiper);
  }

  const lbl = createLabelSprite(tag, '#38bdf8', 'rgba(7, 17, 34, 0.92)', 0.29);
  lbl.position.set(0, 1.04, -0.68);
  g.add(lbl);
  return g;
}

function buildCapacitor3D(
  tag: string,
  options?: { isVariable?: boolean; dialNorm?: number },
): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.14, 0.68),
    new THREE.MeshStandardMaterial({ color: 0x162238, roughness: 0.55, metalness: 0.3 }),
  );
  base.position.y = 0.07;
  g.add(base);

  const plateMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.22, metalness: 0.88 });
  // Higher C => closer plates!
  const gap = options?.isVariable ? 0.36 - (options.dialNorm ?? 0.5) * 0.22 : 0.22;

  const leftPlate = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.68, 0.56), plateMat);
  leftPlate.position.set(-gap * 0.5, 0.48, 0);
  g.add(leftPlate);

  const rightPlate = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.68, 0.56), plateMat);
  rightPlate.position.set(gap * 0.5, 0.48, 0);
  g.add(rightPlate);

  const dielectric = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(0.04, gap - 0.08), 0.58, 0.48),
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  );
  dielectric.position.y = 0.48;
  g.add(dielectric);

  const lbl = createLabelSprite(tag, '#38bdf8', 'rgba(7, 17, 34, 0.92)', 0.29);
  lbl.position.set(0, 1.06, -0.68);
  g.add(lbl);
  return g;
}

function buildInductor3D(
  tag: string,
  options?: { isVariable?: boolean; dialNorm?: number },
): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.14, 0.64),
    new THREE.MeshStandardMaterial({ color: 0x162238, roughness: 0.55, metalness: 0.3 }),
  );
  base.position.y = 0.07;
  g.add(base);

  const pts: THREE.Vector3[] = [];
  const turns = 6;
  const steps = 96;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = -0.46 + t * 0.92;
    const angle = t * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(x, 0.44 + Math.cos(angle) * 0.2, Math.sin(angle) * 0.2));
  }
  const helix = new THREE.CatmullRomCurve3(pts);
  const coil = new THREE.Mesh(
    new THREE.TubeGeometry(helix, 96, 0.036, 10, false),
    new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.25, metalness: 0.85 }),
  );
  g.add(coil);

  if (options?.isVariable) {
    // Sliding ferrite core rod
    const coreX = -0.44 + (options.dialNorm ?? 0.5) * 0.44;
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.88, 18),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.7 }),
    );
    core.rotation.z = Math.PI / 2;
    core.position.set(coreX, 0.44, 0);
    g.add(core);
  }

  const lbl = createLabelSprite(tag, '#fb923c', 'rgba(7, 17, 34, 0.92)', 0.29);
  lbl.position.set(0, 1.02, -0.68);
  g.add(lbl);
  return g;
}

function buildMeter3D(
  letter: 'A' | 'V',
  reading: string,
  isFault = false,
): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: isFault ? 0x450a0a : 0x162238,
    roughness: 0.45,
    metalness: 0.35,
  });
  const bezelMat = new THREE.MeshStandardMaterial({
    color: isFault ? 0xf87171 : letter === 'A' ? 0x38bdf8 : 0x34d399,
    roughness: 0.3,
    metalness: 0.7,
  });

  const casing = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.36, 0.72), bodyMat);
  casing.position.y = 0.18;
  g.add(casing);

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.04, 0.64), bezelMat);
  bezel.position.y = 0.365;
  g.add(bezel);

  const faceTex = createMeterFaceTexture(letter, reading, isFault);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 0.58),
    new THREE.MeshBasicMaterial({ map: faceTex }),
  );
  screen.rotation.x = -Math.PI / 2;
  screen.position.y = 0.39;
  g.add(screen);

  return g;
}

function addLoopRibbon(
  parent: THREE.Group,
  corners: THREE.Vector3[],
  colorHex: number,
  yHeight: number,
) {
  const pts = corners.map((c) => new THREE.Vector3(c.x, yHeight, c.z));
  pts.push(pts[0].clone());
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.78,
  });
  for (let i = 0; i < pts.length - 1; i++) {
    addWireSegment(parent, pts[i], pts[i + 1], 0.055, mat);
  }
}

export function Circuits112Viewport({
  params,
  result,
  viewMode,
  resetNonce,
}: Circuits112ViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<{ params: Circuits112Params; result: Circuits112Result; viewMode: '3d' | '2d' }>({
    params,
    result,
    viewMode,
  });
  const rebuildRef = useRef<(() => void) | null>(null);
  const resetCamRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    stateRef.current = { params, result, viewMode };
    if (rebuildRef.current) rebuildRef.current();
  }, [params, result, viewMode]);

  useEffect(() => {
    if (resetCamRef.current) resetCamRef.current();
  }, [resetNonce, viewMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(rendererStr);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(container.clientWidth || 1200, container.clientHeight || 800);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0a0d14');
    scene.fog = new THREE.Fog('#0a0d14', 18, 34);

    if (!isSoftwareGl) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    }

    const width = container.clientWidth || 1200;
    const height = container.clientHeight || 800;
    const aspect = width / height;

    const perspCam = new THREE.PerspectiveCamera(38, aspect, 0.1, 80);
    const orthoHalfH = 5.45;
    const orthoCam = new THREE.OrthographicCamera(
      -orthoHalfH * aspect,
      orthoHalfH * aspect,
      orthoHalfH,
      -orthoHalfH,
      0.1,
      80,
    );

    // Slight positive X target bias so apparatus centers cleanly between 300px left dock & 352px right panel
    const defaultTarget = new THREE.Vector3(0.32, 0.12, 0.12);
    const resetCamera = () => {
      perspCam.position.set(0.32, 9.6, 12.6);
      perspCam.lookAt(defaultTarget);
      orthoCam.position.set(0.32, 14.0, 0.15);
      orthoCam.lookAt(defaultTarget);
      controls.target.copy(defaultTarget);
      controls.update();
    };

    const controls = new OrbitControls(perspCam, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.minDistance = 4.5;
    controls.maxDistance = 18;
    resetCamera();
    resetCamRef.current = resetCamera;

    // Studio Lighting (warm key + cool hemisphere + rim)
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.95);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff1db, 1.55);
    keyLight.position.set(5.5, 10.5, 6.2);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.72);
    rimLight.position.set(-7, 5, -5);
    scene.add(rimLight);

    // Lab Bench Surface
    const bumpMap = createBrushedBumpTexture();
    const benchTex = createBenchGridTexture();
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(9.2, 0.24, 5.8),
      new THREE.MeshStandardMaterial({
        map: benchTex,
        roughness: 0.62,
        metalness: 0.22,
      }),
    );
    bench.position.set(0, -0.12, 0);
    scene.add(bench);

    // Anodized bezel trim around bench
    const bezelEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(9.24, 0.26, 5.84)),
      new THREE.LineBasicMaterial({ color: 0x1e3a5f }),
    );
    bezelEdges.position.set(0, -0.12, 0);
    scene.add(bezelEdges);

    // Dynamic apparatus group
    const apparatusGroup = new THREE.Group();
    scene.add(apparatusGroup);

    // Animated Conventional Current Beads (InstancedMesh)
    const MAX_BEADS = 120;
    const beadGeo = new THREE.SphereGeometry(0.082, 12, 12);
    const beadMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    const beadMesh = new THREE.InstancedMesh(beadGeo, beadMat, MAX_BEADS);
    beadMesh.count = 0;
    scene.add(beadMesh);

    let flowSegments: FlowSegment[] = [];
    let frameNeeded = true;

    const rebuildScene = () => {
      disposeGroup(apparatusGroup);
      flowSegments = [];
      const { params: p, result: r } = stateRef.current;

      const wireY = 0.18;
      const copperWireMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.28,
        metalness: 0.72,
      });
      const inactiveWireMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.55,
        metalness: 0.4,
      });
      const shortWireMat = new THREE.MeshStandardMaterial({
        color: 0xf87171,
        emissive: 0xdc2626,
        emissiveIntensity: 0.9,
        roughness: 0.2,
        metalness: 0.75,
      });
      const nodeMat = new THREE.MeshStandardMaterial({
        color: 0xd97706,
        roughness: 0.24,
        metalness: 0.88,
      });

      // ------------------------------------------------------------------
      // MODE 1: CLOSED, OPEN & SHORT CIRCUITS (EK 11.2.A.2.i-iii)
      // ------------------------------------------------------------------
      if (p.mode === 'loop_states') {
        const ls = r.loopStates;
        const mainLoopActive = p.loopState === 'closed' || p.loopState === 'short_b2';
        const b2Active = p.loopState === 'closed';
        const mainMat = mainLoopActive ? copperWireMat : inactiveWireMat;

        // Battery on left rail (-3.0, z=0)
        const bat = buildBattery3D(`${p.emfV.toFixed(1)}V`, bumpMap);
        bat.position.set(-3.0, 0, 0);
        apparatusGroup.add(bat);

        // Switch S1 on top-left (-1.25, z=-1.55)
        const sw = buildSwitch3D('S₁', p.loopState !== 'open_switch');
        sw.position.set(-1.25, 0, -1.55);
        apparatusGroup.add(sw);

        // Ammeter A on top-center (0.65, z=-1.55)
        const amm = buildMeter3D('A', `${ls.batteryCurrentA.toFixed(2)}A`, ls.isShortAlert);
        amm.position.set(0.65, 0, -1.55);
        apparatusGroup.add(amm);

        // Bulb B1 on right-top (2.75, z=-0.65)
        const b1 = buildBulb3D('B₁', ls.b1Glow, {
          subText: p.showPotentialLabels ? `${ls.vBulb1V.toFixed(1)}V` : `${p.bulb1Ohm.toFixed(0)}Ω`,
        });
        b1.position.set(2.75, 0, -0.65);
        apparatusGroup.add(b1);

        // Bulb B2 on bottom-right (1.0, z=1.35)
        const b2 = buildBulb3D('B₂', ls.b2Glow, {
          subText: p.showPotentialLabels ? `ΔV=${ls.vBulb2V.toFixed(1)}V` : `${p.bulb2Ohm.toFixed(0)}Ω`,
        });
        b2.position.set(1.0, 0, 1.35);
        apparatusGroup.add(b2);

        // Voltmeter V wired in parallel across B2 (1.0, z=2.28)
        const volt = buildMeter3D('V', `${ls.vBulb2V.toFixed(2)}V`, p.loopState === 'short_b2');
        volt.position.set(1.0, 0, 2.28);
        apparatusGroup.add(volt);

        // Main outer wire loop segments
        const pBatPos = new THREE.Vector3(-3.0, wireY, -0.65);
        const pTopLeft = new THREE.Vector3(-3.0, wireY, -1.55);
        const pTopRight = new THREE.Vector3(2.75, wireY, -1.55);
        const pBotRight = new THREE.Vector3(2.75, wireY, 1.35);
        const pB2Right = new THREE.Vector3(1.55, wireY, 1.35);
        const pB2Left = new THREE.Vector3(0.45, wireY, 1.35);
        const pBotLeft = new THREE.Vector3(-3.0, wireY, 1.35);
        const pBatNeg = new THREE.Vector3(-3.0, wireY, 0.65);

        addWirePath(apparatusGroup, [pBatPos, pTopLeft, pTopRight, pBotRight, pB2Right], mainMat, nodeMat);
        addWirePath(apparatusGroup, [pB2Right, pB2Left], b2Active ? copperWireMat : inactiveWireMat, nodeMat);
        addWirePath(apparatusGroup, [pB2Left, pBotLeft, pBatNeg], mainMat, nodeMat);

        // Parallel voltmeter leads across B2
        const vMat = new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.4, metalness: 0.5 });
        addWirePath(
          apparatusGroup,
          [
            pB2Right,
            new THREE.Vector3(1.55, wireY, 2.28),
            new THREE.Vector3(1.42, wireY, 2.28),
          ],
          vMat,
          nodeMat,
          0.028,
        );
        addWirePath(
          apparatusGroup,
          [
            pB2Left,
            new THREE.Vector3(0.45, wireY, 2.28),
            new THREE.Vector3(0.58, wireY, 2.28),
          ],
          vMat,
          nodeMat,
          0.028,
        );

        // Short-circuit bypass wires
        if (p.loopState === 'short_b2') {
          const shortPts = [
            pB2Right,
            new THREE.Vector3(1.55, wireY, 0.42),
            new THREE.Vector3(0.45, wireY, 0.42),
            pB2Left,
          ];
          addWirePath(apparatusGroup, shortPts, shortWireMat, nodeMat, 0.052);
          const lbl = createLabelSprite('SHORT BYPASS (ΔV₂ = 0 V)', '#fca5a5', 'rgba(69, 10, 10, 0.94)', 0.28);
          lbl.position.set(-0.68, 0.72, 0.36);
          apparatusGroup.add(lbl);

          flowSegments.push({
            points: [pBatPos, pTopLeft, pTopRight, pBotRight, pB2Right, ...shortPts.slice(1), pBotLeft, pBatNeg],
            currentA: ls.batteryCurrentA,
            isShort: true,
          });
        } else if (p.loopState === 'short_battery') {
          const shortBatPts = [
            pBatPos,
            new THREE.Vector3(-1.85, wireY, -0.65),
            new THREE.Vector3(-1.85, wireY, 0.65),
            pBatNeg,
          ];
          addWirePath(apparatusGroup, shortBatPts, shortWireMat, nodeMat, 0.058);
          const lbl = createLabelSprite('DIRECT SHORT! (ΔV = 0 V)', '#fca5a5', 'rgba(69, 10, 10, 0.94)', 0.36);
          lbl.position.set(-1.35, 0.85, 0);
          apparatusGroup.add(lbl);

          flowSegments.push({
            points: shortBatPts,
            currentA: Math.min(8, ls.batteryCurrentA),
            isShort: true,
          });
        } else if (p.loopState === 'closed') {
          flowSegments.push({
            points: [pBatPos, pTopLeft, pTopRight, pBotRight, pBotLeft, pBatNeg],
            currentA: ls.batteryCurrentA,
          });
        } else {
          // Open switch label
          const lbl = createLabelSprite('OPEN GAP · I = 0 A', '#fca5a5', 'rgba(69, 10, 10, 0.94)', 0.34);
          lbl.position.set(-1.25, 1.4, -1.55);
          apparatusGroup.add(lbl);
        }
      }

      // ------------------------------------------------------------------
      // MODE 2: MULTI-LOOP & SHARED ELEMENTS (EK 11.2.A.3)
      // ------------------------------------------------------------------
      else if (p.mode === 'multi_loop_shared') {
        const ml = r.multiLoop;

        const bat = buildBattery3D(`${p.multiEmfV.toFixed(0)}V`, bumpMap);
        bat.position.set(-3.1, 0, 0);
        apparatusGroup.add(bat);

        const r1Bulb = buildBulb3D('R₁', ml.glowR1, {
          subText: `${ml.iMainA.toFixed(2)}A`,
        });
        r1Bulb.position.set(-1.35, 0, -1.5);
        apparatusGroup.add(r1Bulb);

        // Center shared bulb Rc (belongs to Loop 1 & Loop 2!)
        const rcBulb = buildBulb3D('Shared R_c', ml.glowRc, {
          sharedHighlight: true,
          subText: `${ml.iSharedCenterA.toFixed(2)}A`,
        });
        rcBulb.position.set(0.35, 0, 0);
        apparatusGroup.add(rcBulb);

        const sw2 = buildSwitch3D('S₂', p.switchS2Closed);
        sw2.position.set(1.75, 0, -1.5);
        apparatusGroup.add(sw2);

        const r2Bulb = buildBulb3D('R₂', ml.glowR2, {
          subText: `${ml.iRightBranchA.toFixed(2)}A`,
        });
        r2Bulb.position.set(3.05, 0, 0);
        apparatusGroup.add(r2Bulb);

        const nLTop = new THREE.Vector3(-3.1, wireY, -1.5);
        const nCTop = new THREE.Vector3(0.35, wireY, -1.5);
        const nRTop = new THREE.Vector3(3.05, wireY, -1.5);
        const nRBot = new THREE.Vector3(3.05, wireY, 1.5);
        const nCBot = new THREE.Vector3(0.35, wireY, 1.5);
        const nLBot = new THREE.Vector3(-3.1, wireY, 1.5);

        // Left window wires (Loop 1)
        addWirePath(
          apparatusGroup,
          [new THREE.Vector3(-3.1, wireY, -0.65), nLTop, nCTop, nCBot, nLBot, new THREE.Vector3(-3.1, wireY, 0.65)],
          copperWireMat,
          nodeMat,
        );

        // Right window wires (Loop 2)
        const rightMat = p.switchS2Closed ? copperWireMat : inactiveWireMat;
        addWirePath(apparatusGroup, [nCTop, nRTop, nRBot, nCBot], rightMat, nodeMat);

        // Flow beads along branches (clockwise conventional current)
        flowSegments.push({
          points: [new THREE.Vector3(-3.1, wireY, -0.65), nLTop, nCTop],
          currentA: ml.iMainA,
        });
        flowSegments.push({
          points: [nCBot, nLBot, new THREE.Vector3(-3.1, wireY, 0.65)],
          currentA: ml.iMainA,
        });
        flowSegments.push({
          points: [nCTop, nCBot],
          currentA: ml.iSharedCenterA,
        });
        if (p.switchS2Closed && ml.iRightBranchA > 0.01) {
          flowSegments.push({
            points: [nCTop, nRTop, nRBot, nCBot],
            currentA: ml.iRightBranchA,
          });
        }

        // Elevated Loop Highlight Ribbons
        if (p.highlightedLoop === 'loop1' || p.highlightedLoop === 'all') {
          addLoopRibbon(
            apparatusGroup,
            [
              new THREE.Vector3(-2.75, 0, -1.18),
              new THREE.Vector3(0.05, 0, -1.18),
              new THREE.Vector3(0.05, 0, 1.18),
              new THREE.Vector3(-2.75, 0, 1.18),
            ],
            0x38bdf8,
            0.05,
          );
          const l1Tag = createLabelSprite('LOOP 1', '#38bdf8', 'rgba(7, 17, 34, 0.9)', 0.3);
          l1Tag.position.set(-1.35, 0.42, 0.1);
          apparatusGroup.add(l1Tag);
        }

        if ((p.highlightedLoop === 'loop2' || p.highlightedLoop === 'all') && p.switchS2Closed) {
          addLoopRibbon(
            apparatusGroup,
            [
              new THREE.Vector3(0.68, 0, -1.18),
              new THREE.Vector3(2.75, 0, -1.18),
              new THREE.Vector3(2.75, 0, 1.18),
              new THREE.Vector3(0.68, 0, 1.18),
            ],
            0xfbbf24,
            0.05,
          );
          const l2Tag = createLabelSprite('LOOP 2', '#fbbf24', 'rgba(7, 17, 34, 0.9)', 0.3);
          l2Tag.position.set(1.72, 0.42, 0.1);
          apparatusGroup.add(l2Tag);
        }

        if (p.highlightedLoop === 'outer' && p.switchS2Closed) {
          addLoopRibbon(
            apparatusGroup,
            [
              new THREE.Vector3(-3.35, 0, -1.78),
              new THREE.Vector3(3.35, 0, -1.78),
              new THREE.Vector3(3.35, 0, 1.78),
              new THREE.Vector3(-3.35, 0, 1.78),
            ],
            0x34d399,
            0.07,
          );
          const lOutTag = createLabelSprite('OUTER LOOP (Bat → R₁ → R₂)', '#34d399', 'rgba(7, 17, 34, 0.92)', 0.34);
          lOutTag.position.set(0.2, 0.52, 1.98);
          apparatusGroup.add(lOutTag);
        }
      }

      // ------------------------------------------------------------------
      // MODE 3: PHYSICAL ARRANGEMENT & METER PLACEMENT (EK 11.2.A.4.i)
      // ------------------------------------------------------------------
      else if (p.mode === 'arrangement_compare') {
        const arr = r.arrangement;

        const bat = buildBattery3D(`${p.arrEmfV.toFixed(0)}V`, bumpMap);
        bat.position.set(-3.1, 0, 0);
        apparatusGroup.add(bat);

        if (p.arrangement === 'series') {
          const active = !p.unscrewBulb2;
          const mat = active ? copperWireMat : inactiveWireMat;

          const amm = buildMeter3D('A', `${arr.ammeterReadingA.toFixed(2)}A`);
          amm.position.set(-1.35, 0, -1.5);
          apparatusGroup.add(amm);

          const b1 = buildBulb3D('B₁', arr.glowB1, { subText: `${arr.vB1V.toFixed(1)}V` });
          b1.position.set(0.95, 0, -1.5);
          apparatusGroup.add(b1);

          const b2 = buildBulb3D('B₂', arr.glowB2, {
            unscrewed: p.unscrewBulb2,
            subText: p.unscrewBulb2 ? 'UNSCREWED' : `${arr.vB2V.toFixed(1)}V`,
          });
          b2.position.set(2.8, 0, 0.25);
          apparatusGroup.add(b2);

          const pts = [
            new THREE.Vector3(-3.1, wireY, -0.65),
            new THREE.Vector3(-3.1, wireY, -1.5),
            new THREE.Vector3(2.8, wireY, -1.5),
            new THREE.Vector3(2.8, wireY, 1.5),
            new THREE.Vector3(-3.1, wireY, 1.5),
            new THREE.Vector3(-3.1, wireY, 0.65),
          ];
          addWirePath(apparatusGroup, pts, mat, nodeMat);
          if (active) flowSegments.push({ points: pts, currentA: arr.batteryCurrentA });
        } else if (p.arrangement === 'parallel') {
          const amm = buildMeter3D('A', `${arr.ammeterReadingA.toFixed(2)}A`);
          amm.position.set(-1.45, 0, -1.5);
          apparatusGroup.add(amm);

          const b1 = buildBulb3D('B₁', arr.glowB1, { subText: `${arr.iB1A.toFixed(2)}A` });
          b1.position.set(0.55, 0, 0);
          apparatusGroup.add(b1);

          const b2 = buildBulb3D('B₂', arr.glowB2, {
            unscrewed: p.unscrewBulb2,
            subText: p.unscrewBulb2 ? 'OPEN' : `${arr.iB2A.toFixed(2)}A`,
          });
          b2.position.set(2.85, 0, 0);
          apparatusGroup.add(b2);

          const nLT = new THREE.Vector3(-3.1, wireY, -1.5);
          const nMT = new THREE.Vector3(0.55, wireY, -1.5);
          const nRT = new THREE.Vector3(2.85, wireY, -1.5);
          const nRB = new THREE.Vector3(2.85, wireY, 1.5);
          const nMB = new THREE.Vector3(0.55, wireY, 1.5);
          const nLB = new THREE.Vector3(-3.1, wireY, 1.5);

          addWirePath(
            apparatusGroup,
            [new THREE.Vector3(-3.1, wireY, -0.65), nLT, nMT, nMB, nLB, new THREE.Vector3(-3.1, wireY, 0.65)],
            copperWireMat,
            nodeMat,
          );
          addWirePath(
            apparatusGroup,
            [nMT, nRT, nRB, nMB],
            p.unscrewBulb2 ? inactiveWireMat : copperWireMat,
            nodeMat,
          );

          flowSegments.push({ points: [new THREE.Vector3(-3.1, wireY, -0.65), nLT, nMT], currentA: arr.batteryCurrentA });
          flowSegments.push({ points: [nMB, nLB, new THREE.Vector3(-3.1, wireY, 0.65)], currentA: arr.batteryCurrentA });
          flowSegments.push({ points: [nMT, nMB], currentA: arr.iB1A });
          if (!p.unscrewBulb2) {
            flowSegments.push({ points: [nMT, nRT, nRB, nMB], currentA: arr.iB2A });
          }
        } else if (p.arrangement === 'series_parallel') {
          const b1 = buildBulb3D('B₁', arr.glowB1, { subText: `${arr.iB1A.toFixed(2)}A` });
          b1.position.set(-1.3, 0, -1.5);
          apparatusGroup.add(b1);

          const b2 = buildBulb3D('B₂', arr.glowB2, {
            unscrewed: p.unscrewBulb2,
            subText: p.unscrewBulb2 ? 'OPEN' : `${arr.iB2A.toFixed(2)}A`,
          });
          b2.position.set(0.7, 0, 0);
          apparatusGroup.add(b2);

          const b3 = buildBulb3D('B₃', arr.glowB3, { subText: `${arr.iB3A.toFixed(2)}A` });
          b3.position.set(2.95, 0, 0);
          apparatusGroup.add(b3);

          const nLT = new THREE.Vector3(-3.1, wireY, -1.5);
          const nMT = new THREE.Vector3(0.7, wireY, -1.5);
          const nRT = new THREE.Vector3(2.95, wireY, -1.5);
          const nRB = new THREE.Vector3(2.95, wireY, 1.5);
          const nMB = new THREE.Vector3(0.7, wireY, 1.5);
          const nLB = new THREE.Vector3(-3.1, wireY, 1.5);

          addWirePath(
            apparatusGroup,
            [new THREE.Vector3(-3.1, wireY, -0.65), nLT, nRT, nRB, nLB, new THREE.Vector3(-3.1, wireY, 0.65)],
            copperWireMat,
            nodeMat,
          );
          addWirePath(
            apparatusGroup,
            [nMT, nMB],
            p.unscrewBulb2 ? inactiveWireMat : copperWireMat,
            nodeMat,
          );

          flowSegments.push({ points: [new THREE.Vector3(-3.1, wireY, -0.65), nLT, nMT], currentA: arr.iB1A });
          flowSegments.push({ points: [nMB, nLB, new THREE.Vector3(-3.1, wireY, 0.65)], currentA: arr.iB1A });
          flowSegments.push({ points: [nMT, nRT, nRB, nMB], currentA: arr.iB3A });
          if (!p.unscrewBulb2) {
            flowSegments.push({ points: [nMT, nMB], currentA: arr.iB2A });
          }
        } else {
          // meter_lab
          const b1 = buildBulb3D('B₁', arr.glowB1, { subText: `${arr.vB1V.toFixed(1)}V` });
          b1.position.set(2.55, 0, 0);
          apparatusGroup.add(b1);

          const nLT = new THREE.Vector3(-3.1, wireY, -1.45);
          const nRT = new THREE.Vector3(2.55, wireY, -1.45);
          const nRB = new THREE.Vector3(2.55, wireY, 1.45);
          const nLB = new THREE.Vector3(-3.1, wireY, 1.45);

          if (p.meterWiring === 'correct') {
            const amm = buildMeter3D('A', `${arr.ammeterReadingA.toFixed(2)}A`);
            amm.position.set(-0.35, 0, -1.45);
            apparatusGroup.add(amm);

            const volt = buildMeter3D('V', `${arr.voltmeterReadingV.toFixed(1)}V`);
            volt.position.set(0.65, 0, 0);
            apparatusGroup.add(volt);

            addWirePath(
              apparatusGroup,
              [new THREE.Vector3(-3.1, wireY, -0.65), nLT, nRT, nRB, nLB, new THREE.Vector3(-3.1, wireY, 0.65)],
              copperWireMat,
              nodeMat,
            );
            const vMat = new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.35, metalness: 0.5 });
            addWirePath(
              apparatusGroup,
              [new THREE.Vector3(0.65, wireY, -1.45), new THREE.Vector3(0.65, wireY, 1.45)],
              vMat,
              nodeMat,
              0.03,
            );

            flowSegments.push({
              points: [new THREE.Vector3(-3.1, wireY, -0.65), nLT, nRT, nRB, nLB, new THREE.Vector3(-3.1, wireY, 0.65)],
              currentA: arr.batteryCurrentA,
            });
          } else if (p.meterWiring === 'ammeter_parallel') {
            // Ammeter wired in parallel across B1 -> SHORT!
            const amm = buildMeter3D('A', `${arr.ammeterReadingA.toFixed(1)}A`, true);
            amm.position.set(0.55, 0, 0);
            apparatusGroup.add(amm);

            const nMT = new THREE.Vector3(0.55, wireY, -1.45);
            const nMB = new THREE.Vector3(0.55, wireY, 1.45);

            addWirePath(
              apparatusGroup,
              [new THREE.Vector3(-3.1, wireY, -0.65), nLT, nMT, nMB, nLB, new THREE.Vector3(-3.1, wireY, 0.65)],
              shortWireMat,
              nodeMat,
              0.052,
            );
            addWirePath(apparatusGroup, [nMT, nRT, nRB, nMB], inactiveWireMat, nodeMat);

            const lbl = createLabelSprite('SHORT THROUGH AMMETER!', '#fca5a5', 'rgba(69, 10, 10, 0.94)', 0.36);
            lbl.position.set(0.55, 0.95, 0);
            apparatusGroup.add(lbl);

            flowSegments.push({
              points: [new THREE.Vector3(-3.1, wireY, -0.65), nLT, nMT, nMB, nLB, new THREE.Vector3(-3.1, wireY, 0.65)],
              currentA: Math.min(8, arr.ammeterReadingA),
              isShort: true,
            });
          } else {
            // voltmeter_series -> OPEN!
            const volt = buildMeter3D('V', `${arr.voltmeterReadingV.toFixed(1)}V`, true);
            volt.position.set(-0.35, 0, -1.45);
            apparatusGroup.add(volt);

            addWirePath(
              apparatusGroup,
              [new THREE.Vector3(-3.1, wireY, -0.65), nLT, nRT, nRB, nLB, new THREE.Vector3(-3.1, wireY, 0.65)],
              inactiveWireMat,
              nodeMat,
            );
            const lbl = createLabelSprite('HIGH-R VOLTMETER BLOCKS I = 0', '#fca5a5', 'rgba(69, 10, 10, 0.94)', 0.34);
            lbl.position.set(-0.35, 0.98, -1.45);
            apparatusGroup.add(lbl);
          }
        }
      }

      // ------------------------------------------------------------------
      // MODE 4: CED SCHEMATIC SYMBOLS & VARIABLE ELEMENTS (EK 11.2.A.4.ii)
      // ------------------------------------------------------------------
      else {
        const sl = r.symbolLab;
        const activeFlow = sl.testLoopCurrentA > 0.01;
        const wireMat = activeFlow ? copperWireMat : inactiveWireMat;

        // Reference battery on left (unless battery is the spotlight element)
        const leftBat = buildBattery3D(
          p.selectedSymbol === 'battery' ? sl.liveParameterDisplay : '9.0V',
          bumpMap,
          p.selectedSymbol === 'battery'
            ? { isVariable: sl.effectiveVariableActive, dialNorm: p.variableDialNorm }
            : undefined,
        );
        leftBat.position.set(-2.95, 0, 0);
        apparatusGroup.add(leftBat);

        // Indicator test bulb on right (unless bulb is the spotlight element)
        const rightBulb = buildBulb3D(
          p.selectedSymbol === 'bulb' ? 'CED Bulb' : 'Test Bulb',
          sl.testBulbGlow,
          { subText: `${sl.testLoopCurrentA.toFixed(2)}A` },
        );
        rightBulb.position.set(2.95, 0, 0);
        apparatusGroup.add(rightBulb);

        // Center showcase pedestal for selected element on front/top rail
        const heroPos = new THREE.Vector3(0.0, 0, -1.4);
        const halo = new THREE.Mesh(
          new THREE.RingGeometry(0.75, 0.88, 36),
          new THREE.MeshBasicMaterial({
            color: sl.effectiveVariableActive ? 0xfbbf24 : 0x38bdf8,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.72,
          }),
        );
        halo.rotation.x = -Math.PI / 2;
        halo.position.set(
          p.selectedSymbol === 'battery' ? -2.95 : p.selectedSymbol === 'bulb' ? 2.95 : 0,
          0.02,
          p.selectedSymbol === 'battery' || p.selectedSymbol === 'bulb' ? 0 : -1.4,
        );
        apparatusGroup.add(halo);

        if (p.selectedSymbol === 'resistor') {
          const el = buildResistor3D(`Resistor ${sl.liveParameterDisplay}`, {
            isVariable: sl.effectiveVariableActive,
            dialNorm: p.variableDialNorm,
          });
          el.position.copy(heroPos);
          apparatusGroup.add(el);
        } else if (p.selectedSymbol === 'switch') {
          const el = buildSwitch3D('Switch', p.symbolSwitchClosed);
          el.position.copy(heroPos);
          apparatusGroup.add(el);
        } else if (p.selectedSymbol === 'capacitor') {
          const el = buildCapacitor3D(`Capacitor ${sl.liveParameterDisplay}`, {
            isVariable: sl.effectiveVariableActive,
            dialNorm: p.variableDialNorm,
          });
          el.position.copy(heroPos);
          apparatusGroup.add(el);
        } else if (p.selectedSymbol === 'inductor') {
          const el = buildInductor3D(`Inductor ${sl.liveParameterDisplay}`, {
            isVariable: sl.effectiveVariableActive,
            dialNorm: p.variableDialNorm,
          });
          el.position.copy(heroPos);
          apparatusGroup.add(el);
        } else if (p.selectedSymbol === 'ammeter') {
          const el = buildMeter3D('A', sl.liveParameterDisplay);
          el.position.copy(heroPos);
          apparatusGroup.add(el);
        } else if (p.selectedSymbol === 'voltmeter') {
          const el = buildMeter3D('V', sl.liveParameterDisplay);
          el.position.set(0.0, 0, 0.05);
          apparatusGroup.add(el);
          const vMat = new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.35, metalness: 0.5 });
          addWirePath(
            apparatusGroup,
            [new THREE.Vector3(0, wireY, -1.4), new THREE.Vector3(0, wireY, 1.4)],
            vMat,
            nodeMat,
            0.03,
          );
        }

        // Main loop wiring
        const loopPts = [
          new THREE.Vector3(-2.95, wireY, -0.65),
          new THREE.Vector3(-2.95, wireY, -1.4),
          new THREE.Vector3(2.95, wireY, -1.4),
          new THREE.Vector3(2.95, wireY, 1.4),
          new THREE.Vector3(-2.95, wireY, 1.4),
          new THREE.Vector3(-2.95, wireY, 0.65),
        ];
        addWirePath(apparatusGroup, loopPts, wireMat, nodeMat);
        if (activeFlow) {
          flowSegments.push({ points: loopPts, currentA: sl.testLoopCurrentA });
        }

        // Conventional current direction banner along bottom rail
        const convLbl = createLabelSprite(
          activeFlow ? '← Conventional Current I (+ → −)' : 'Steady I = 0 A (No Closed DC Flow)',
          activeFlow ? '#fbbf24' : '#94a3b8',
          'rgba(7, 17, 34, 0.92)',
          0.30,
        );
        convLbl.position.set(0, 0.55, 1.98);
        apparatusGroup.add(convLbl);
      }

      frameNeeded = true;
    };

    rebuildRef.current = rebuildScene;
    rebuildScene();

    const onControlsChange = () => {
      frameNeeded = true;
    };
    controls.addEventListener('change', onControlsChange);

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || 1200;
      const h = container.clientHeight || 800;
      const asp = w / h;
      perspCam.aspect = asp;
      perspCam.updateProjectionMatrix();
      orthoCam.left = -orthoHalfH * asp;
      orthoCam.right = orthoHalfH * asp;
      orthoCam.top = orthoHalfH;
      orthoCam.bottom = -orthoHalfH;
      orthoCam.updateProjectionMatrix();
      renderer.setSize(w, h);
      frameNeeded = true;
    });
    resizeObserver.observe(container);

    let disposed = false;
    let rafId = 0;
    let phase = 0;
    let lastTime = performance.now();
    const dummy = new THREE.Object3D();
    const tmpPos = new THREE.Vector3();

    const updateBeads = (dt: number) => {
      const { params: p } = stateRef.current;
      if (!p.showConventionalFlow || flowSegments.length === 0) {
        beadMesh.count = 0;
        return;
      }
      if (p.isPlaying) {
        phase += dt * 0.55;
      }

      let idx = 0;
      for (const seg of flowSegments) {
        if (seg.currentA <= 0.01) continue;
        // Calculate total polyline length
        const segLens: number[] = [];
        let totalLen = 0;
        for (let i = 0; i < seg.points.length - 1; i++) {
          const d = seg.points[i].distanceTo(seg.points[i + 1]);
          segLens.push(d);
          totalLen += d;
        }
        if (totalLen < 0.1) continue;

        const spacing = seg.isShort ? 0.62 : 0.88;
        const beadCount = Math.min(34, Math.max(3, Math.floor(totalLen / spacing)));
        const speedFactor = Math.min(3.4, Math.max(0.35, seg.currentA * 0.55));
        const offset = (phase * speedFactor) % 1;

        for (let b = 0; b < beadCount && idx < MAX_BEADS; b++) {
          const frac = (b / beadCount + offset) % 1;
          let targetDist = frac * totalLen;
          for (let i = 0; i < segLens.length; i++) {
            if (targetDist <= segLens[i] || i === segLens.length - 1) {
              const t = segLens[i] > 1e-4 ? Math.min(1, targetDist / segLens[i]) : 0;
              tmpPos.lerpVectors(seg.points[i], seg.points[i + 1], t);
              break;
            }
            targetDist -= segLens[i];
          }
          dummy.position.set(tmpPos.x, tmpPos.y + 0.05, tmpPos.z);
          const s = seg.isShort ? 1.2 : 0.95;
          dummy.scale.set(s, s, s);
          dummy.updateMatrix();
          beadMesh.setMatrixAt(idx, dummy.matrix);
          idx++;
        }
      }
      beadMesh.count = idx;
      beadMesh.instanceMatrix.needsUpdate = true;
    };

    const scheduleNext = (afterDrawMs = 0) => {
      if (disposed) return;
      if (afterDrawMs > 0) {
        window.setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(animate);
        }, afterDrawMs);
      } else {
        rafId = requestAnimationFrame(animate);
      }
    };

    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const { params: p, viewMode: vm } = stateRef.current;
      const hasFlow = p.isPlaying && p.showConventionalFlow && flowSegments.some((s) => s.currentA > 0.01);
      if (hasFlow) {
        updateBeads(dt);
        frameNeeded = true;
      } else if (frameNeeded) {
        updateBeads(0);
      }

      if (vm === '3d') {
        controls.update();
      }

      if (frameNeeded) {
        frameNeeded = false;
        renderer.render(scene, vm === '3d' ? perspCam : orthoCam);
      }

      scheduleNext(isSoftwareGl ? 60 : 0);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      controls.removeEventListener('change', onControlsChange);
      unregisterSceneCamera();
      controls.dispose();
      resizeObserver.disconnect();
      disposeGroup(apparatusGroup);
      beadGeo.dispose();
      beadMat.dispose();
      bumpMap.dispose();
      benchTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 w-full h-full bg-[var(--surface-canvas)] select-none"
      aria-label="Topic 11.2 Simple Circuits 3D Interactive Viewport"
    />
  );
}
