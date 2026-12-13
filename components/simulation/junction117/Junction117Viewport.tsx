'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  KirchhoffJunction117Params,
  KirchhoffJunction117Result,
} from '@/lib/physics/kirchhoff-junction-11-7';

interface Junction117ViewportProps {
  params: KirchhoffJunction117Params;
  result: KirchhoffJunction117Result;
  viewMode: '3d' | '2d';
  resetNonce: number;
}

interface PacketPath {
  start: THREE.Vector3;
  end: THREE.Vector3;
  currentA: number;
  color: THREE.Color;
}

const _dummy = new THREE.Object3D();
const _vPos = new THREE.Vector3();
const _upY = new THREE.Vector3(0, 1, 0);

function disposeGroup(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    group.remove(child);
    child.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          const basic = mat as THREE.MeshBasicMaterial;
          if (basic.map) basic.map.dispose();
          mat.dispose();
        }
      }
    });
  }
}

function createBenchGridTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#071225';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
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
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
  ctx.lineWidth = 2;
  ctx.strokeRect(4, 4, 504, 504);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function createLabelSprite(
  text: string,
  borderColor = '#38bdf8',
  bgColor = 'rgba(7, 17, 34, 0.94)',
  scaleH = 0.24,
): THREE.Sprite {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d')!;
  ctx.font = '700 26px ui-monospace, SFMono-Regular, Menlo, monospace';
  const metrics = ctx.measureText(text);
  const padX = 20;
  const w = Math.max(92, Math.ceil(metrics.width + padX * 2));
  const h = 48;
  c.width = w;
  c.height = h;

  ctx.fillStyle = bgColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3;
  const r = 11;
  ctx.beginPath();
  ctx.moveTo(r, 2);
  ctx.lineTo(w - r, 2);
  ctx.quadraticCurveTo(w - 2, 2, w - 2, r);
  ctx.lineTo(w - 2, h - r);
  ctx.quadraticCurveTo(w - 2, h - 2, w - r, h - 2);
  ctx.lineTo(r, h - 2);
  ctx.quadraticCurveTo(2, h - 2, 2, h - r);
  ctx.lineTo(2, r);
  ctx.quadraticCurveTo(2, 2, r, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.font = '700 24px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 1);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set((w / h) * scaleH, scaleH, 1);
  sprite.renderOrder = 25;
  return sprite;
}

function addTubeSegment(
  parent: THREE.Object3D,
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  mat: THREE.Material,
) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 0.001) return;
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 12), mat);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(_upY, dir.normalize());
  parent.add(mesh);
}

/**
 * Adds a copper wire segment + optional proportional luminous current-flux conduit + directional 3D cone arrow!
 */
function addFluxWire(
  parent: THREE.Object3D,
  a: THREE.Vector3,
  b: THREE.Vector3,
  currentA: number,
  colorHex: string,
  showFluxConduits: boolean,
  arrowPosFrac = 0.5,
  showArrow = true,
) {
  const wireMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.34,
    metalness: 0.72,
  });
  addTubeSegment(parent, a, b, 0.036, wireMat);

  const mag = Math.abs(currentA);
  if (mag < 0.015) return;

  // Determine physical flow direction: positive current flows a -> b, negative flows b -> a
  const from = currentA >= 0 ? a : b;
  const to = currentA >= 0 ? b : a;
  const dir = new THREE.Vector3().subVectors(to, from);
  const len = dir.length();
  if (len < 0.02) return;
  const unitDir = dir.clone().normalize();

  if (showFluxConduits) {
    const auraRadius = Math.min(0.155, 0.052 + Math.sqrt(mag) * 0.036);
    const auraMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex),
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const auraMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(auraRadius, auraRadius, len, 14, 1, true),
      auraMat,
    );
    auraMesh.position.copy(from).add(to).multiplyScalar(0.5);
    auraMesh.quaternion.setFromUnitVectors(_upY, unitDir);
    auraMesh.renderOrder = 6;
    parent.add(auraMesh);
  }

  if (showArrow) {
    const coneRadius = Math.min(0.145, 0.085 + Math.sqrt(mag) * 0.022);
    const coneLen = Math.min(0.32, 0.21 + Math.sqrt(mag) * 0.035);
    const coneMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex),
      emissive: new THREE.Color(colorHex),
      emissiveIntensity: 0.65,
      roughness: 0.22,
      metalness: 0.3,
    });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(coneRadius, coneLen, 14), coneMat);
    cone.position.lerpVectors(from, to, arrowPosFrac);
    cone.quaternion.setFromUnitVectors(_upY, unitDir);
    cone.renderOrder = 12;
    parent.add(cone);
  }
}

/** Composite 3D Charge-Conservation Junction Chamber (brass collar + translucent glass dome + glowing core + halo) */
function buildJunctionHub3D(
  pos: THREE.Vector3,
  title: string,
  subtitle: string,
  accentHex: string,
  radius = 0.28,
  labelOffset = new THREE.Vector3(0, 0.95, 0),
): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(pos);

  // Grounded brass collar pedestal
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.15, radius * 1.32, 0.14, 24),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.24, metalness: 0.86 }),
  );
  collar.position.y = 0.07;
  g.add(collar);

  // Inner copper bus core
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.56, 20, 20),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentHex),
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: 1.05,
      roughness: 0.18,
      metalness: 0.45,
    }),
  );
  core.position.y = 0.28;
  g.add(core);

  // Outer translucent conservation glass chamber
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.08, 24, 20),
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.26,
      roughness: 0.12,
      metalness: 0.1,
      depthWrite: false,
    }),
  );
  dome.position.y = 0.28;
  dome.renderOrder = 11;
  g.add(dome);

  // Equatorial conservation ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.24, 0.024, 10, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(accentHex) }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.28;
  g.add(ring);

  const lbl = createLabelSprite(`${title} · ${subtitle}`, accentHex, 'rgba(7, 17, 34, 0.95)', 0.22);
  lbl.position.copy(labelOffset);
  g.add(lbl);

  return g;
}

/** Composite 3D real battery cell */
function buildBatteryCell(
  pos: THREE.Vector3,
  emfV: number,
  label: string,
  accentHex: string,
  polarityUp = true,
): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(pos);

  const casingMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.45 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 0.28,
    roughness: 0.28,
    metalness: 0.55,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.22, metalness: 0.88 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.82 });

  const holder = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.86, 22), casingMat);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.228, 0.228, 0.3, 22), accentMat);
  const posCap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.13, 18), brassMat);
  const negCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 18), steelMat);

  band.position.y = polarityUp ? 0.14 : -0.14;
  posCap.position.y = polarityUp ? 0.48 : -0.48;
  negCap.position.y = polarityUp ? -0.45 : 0.45;
  holder.add(body, band, posCap, negCap);
  holder.rotation.x = -Math.PI / 2;
  holder.position.y = 0.27;
  g.add(holder);

  const cradle = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.1, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.35 }),
  );
  cradle.position.y = 0.05;
  g.add(cradle);

  const lbl = createLabelSprite(`${label} = ${emfV.toFixed(1)}V`, accentHex, 'rgba(7, 17, 34, 0.94)', 0.21);
  lbl.position.set(0, 0.72, 0);
  g.add(lbl);

  return g;
}

/** Composite 3D ceramic resistor with metallic end caps and color bands */
function buildResistor3D(
  pos: THREE.Vector3,
  resistanceOhm: number,
  label: string,
  bandHex: string,
  orientation: 'x' | 'z' = 'x',
  labelOffset = new THREE.Vector3(0, 0.58, 0),
): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(pos);

  const holder = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.145, 0.145, 0.76, 18),
    new THREE.MeshStandardMaterial({ color: 0xd8c39e, roughness: 0.42, metalness: 0.12 }),
  );
  holder.add(body);

  const capMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.88 });
  const capL = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.156, 0.1, 18), capMat);
  capL.position.y = -0.35;
  const capR = new THREE.Mesh(new THREE.CylinderGeometry(0.156, 0.156, 0.1, 18), capMat);
  capR.position.y = 0.35;
  holder.add(capL, capR);

  [new THREE.Color(bandHex), new THREE.Color(0x0ea5e9), new THREE.Color(0xf59e0b)].forEach((col, i) => {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.151, 0.151, 0.068, 18),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }),
    );
    band.position.y = -0.16 + i * 0.16;
    holder.add(band);
  });

  if (orientation === 'x') holder.rotation.z = Math.PI / 2;
  else holder.rotation.x = Math.PI / 2;
  holder.position.y = 0.26;
  g.add(holder);

  const lbl = createLabelSprite(`${label} = ${resistanceOhm.toFixed(1)}Ω`, bandHex, 'rgba(7, 17, 34, 0.94)', 0.2);
  lbl.position.copy(labelOffset);
  g.add(lbl);

  return g;
}

/** Composite 3D Inline Digital Ammeter Clamp */
function buildAmmeter3D(
  pos: THREE.Vector3,
  tag: string,
  readingA: number,
  accentHex: string,
  isFault = false,
  labelOffset = new THREE.Vector3(0, 0.64, 0),
): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(pos);

  const bezel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.26, 0.16, 24),
    new THREE.MeshStandardMaterial({
      color: isFault ? 0x991b1b : 0x1e293b,
      roughness: 0.32,
      metalness: 0.65,
    }),
  );
  bezel.position.y = 0.26;
  g.add(bezel);

  const face = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.03, 24),
    new THREE.MeshStandardMaterial({
      color: isFault ? 0xef4444 : new THREE.Color(accentHex),
      emissive: isFault ? 0xef4444 : new THREE.Color(accentHex),
      emissiveIntensity: isFault ? 0.85 : 0.42,
      roughness: 0.2,
    }),
  );
  face.position.y = 0.35;
  g.add(face);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.245, 0.02, 8, 28),
    new THREE.MeshBasicMaterial({ color: isFault ? 0xf87171 : new THREE.Color(accentHex) }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.34;
  g.add(ring);

  const text = isFault ? `${tag} SHORT: ${readingA.toFixed(1)}A` : `${tag}: ${readingA.toFixed(2)}A`;
  const lbl = createLabelSprite(
    text,
    isFault ? '#f87171' : accentHex,
    isFault ? 'rgba(69, 10, 10, 0.96)' : 'rgba(7, 17, 34, 0.95)',
    0.2,
  );
  lbl.position.copy(labelOffset);
  g.add(lbl);

  return g;
}

/** Composite 3D Knife Switch for Mode 4 */
function buildKnifeSwitch3D(pos: THREE.Vector3, closed: boolean): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(pos);

  const postMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.85 });
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.28, 14), postMat);
  postL.position.set(-0.26, 0.14, 0);
  const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.28, 14), postMat);
  postR.position.set(0.26, 0.14, 0);
  g.add(postL, postR);

  const bladeHolder = new THREE.Group();
  bladeHolder.position.set(-0.26, 0.26, 0);
  bladeHolder.rotation.z = closed ? 0 : 0.72;
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.04, 0.07),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.9 }),
  );
  blade.position.x = 0.27;
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.16, 12),
    new THREE.MeshStandardMaterial({ color: closed ? 0x10b981 : 0xf43f5e, roughness: 0.4 }),
  );
  handle.position.set(0.52, 0.08, 0);
  bladeHolder.add(blade, handle);
  g.add(bladeHolder);

  const lbl = createLabelSprite(
    closed ? 'S₂ Closed' : 'S₂ Open',
    closed ? '#34d399' : '#fb7185',
    'rgba(7, 17, 34, 0.94)',
    0.19,
  );
  lbl.position.set(0, 0.62, 0.22);
  g.add(lbl);

  return g;
}

export function Junction117Viewport({
  params,
  result,
  viewMode,
  resetNonce,
}: Junction117ViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ params, result, viewMode });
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
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 1200, container.clientHeight || 800);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#060d1b');
    scene.fog = new THREE.Fog('#060d1b', 22, 42);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const width = container.clientWidth || 1200;
    const height = container.clientHeight || 800;
    const aspect = width / height;

    const perspCam = new THREE.PerspectiveCamera(38, aspect, 0.1, 80);
    const orthoHalfH = 4.65;
    const orthoCam = new THREE.OrthographicCamera(
      -orthoHalfH * aspect,
      orthoHalfH * aspect,
      orthoHalfH,
      -orthoHalfH,
      0.1,
      80,
    );

    const defaultTarget = new THREE.Vector3(0.22, 0.45, 0.05);
    const resetCamera = () => {
      perspCam.position.set(0.22, 6.4, 11.9);
      perspCam.lookAt(defaultTarget);
      orthoCam.position.set(0.22, 15.0, 0.01);
      orthoCam.up.set(0, 0, -1);
      orthoCam.lookAt(new THREE.Vector3(0.22, 0, 0));
      controls.target.copy(defaultTarget);
      controls.update();
    };

    const controls = new OrbitControls(perspCam, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minDistance = 5.2;
    controls.maxDistance = 19.5;
    resetCamera();
    resetCamRef.current = resetCamera;

    // 3-Point Studio Lighting
    scene.add(new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.95));
    const keyLight = new THREE.DirectionalLight(0xfff1db, 1.55);
    keyLight.position.set(5.5, 10.0, 6.5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.72);
    rimLight.position.set(-7, 5.5, -5.5);
    scene.add(rimLight);

    // Circuit Workbench Platform
    const benchTex = createBenchGridTexture();
    benchTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 0.24, 5.0),
      new THREE.MeshStandardMaterial({ map: benchTex, roughness: 0.62, metalness: 0.22 }),
    );
    bench.position.set(0, -0.12, 0);
    scene.add(bench);

    const benchEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(8.84, 0.26, 5.04)),
      new THREE.LineBasicMaterial({ color: 0x1e3a5f }),
    );
    benchEdges.position.set(0, -0.12, 0);
    scene.add(benchEdges);

    const apparatusGroup = new THREE.Group();
    scene.add(apparatusGroup);

    // InstancedMesh for animated charge packets
    const MAX_PACKETS = 140;
    const packetGeo = new THREE.SphereGeometry(0.068, 12, 12);
    const packetMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.85,
      roughness: 0.18,
    });
    const packetMesh = new THREE.InstancedMesh(packetGeo, packetMat, MAX_PACKETS);
    packetMesh.count = 0;
    packetMesh.frustumCulled = false;
    scene.add(packetMesh);

    let packetPaths: PacketPath[] = [];
    let frameNeeded = true;
    let simTime = 0;

    const updatePacketsAndRender = () => {
      const { params: p, viewMode: vm } = stateRef.current;
      if (!p.showChargePackets || packetPaths.length === 0) {
        packetMesh.count = 0;
      } else {
        let idx = 0;
        for (const path of packetPaths) {
          const mag = Math.abs(path.currentA);
          if (mag < 0.02) continue;
          const len = path.start.distanceTo(path.end);
          // Density scales subtly with current so higher-current branches show denser charge flow
          const countForPath = Math.max(2, Math.min(14, Math.round(len * (0.9 + Math.min(mag, 8) * 0.22))));
          const speed = Math.min(2.6, Math.max(0.32, 0.35 + mag * 0.28));
          const from = path.currentA >= 0 ? path.start : path.end;
          const to = path.currentA >= 0 ? path.end : path.start;
          for (let j = 0; j < countForPath && idx < MAX_PACKETS; j++) {
            const phase = (j / countForPath + (simTime * speed) / Math.max(0.6, len)) % 1;
            _vPos.lerpVectors(from, to, phase);
            _dummy.position.copy(_vPos);
            const s = 0.85 + Math.min(0.45, Math.sqrt(mag) * 0.14);
            _dummy.scale.setScalar(s);
            _dummy.updateMatrix();
            packetMesh.setMatrixAt(idx, _dummy.matrix);
            packetMesh.setColorAt(idx, path.color);
            idx++;
          }
        }
        packetMesh.count = idx;
        packetMesh.instanceMatrix.needsUpdate = true;
        if (packetMesh.instanceColor) packetMesh.instanceColor.needsUpdate = true;
      }

      controls.update();
      renderer.render(scene, vm === '2d' ? orthoCam : perspCam);
    };

    const rebuildScene = () => {
      disposeGroup(apparatusGroup);
      packetPaths = [];
      const { params: p, result: r } = stateRef.current;
      const yW = 0.26;

      // ======================================================================
      // MODE 1: PARALLEL 3-BRANCH CURRENT DIVIDER (JUNCTIONS A & B)
      // ======================================================================
      if (p.mode === 'parallel_divider') {
        const d = r.parallel;
        const xBat = -2.85;
        const xJA = -1.35;
        const xJB = 2.15;
        const zR1 = -1.3;
        const zR2 = 0.0;
        const zR3 = 1.3;
        const zRet = 1.98;

        const pBatBot = new THREE.Vector3(xBat, yW, zRet);
        const pBatTop = new THREE.Vector3(xBat, yW, zR2);
        const pJA = new THREE.Vector3(xJA, yW, zR2);
        const pJB = new THREE.Vector3(xJB, yW, zR2);
        const pRetR = new THREE.Vector3(xJB, yW, zRet);

        const pA1 = new THREE.Vector3(xJA, yW, zR1);
        const pB1 = new THREE.Vector3(xJB, yW, zR1);
        const pA3 = new THREE.Vector3(xJA, yW, zR3);
        const pB3 = new THREE.Vector3(xJB, yW, zR3);

        // Main trunk into Junction A & return from Junction B
        addFluxWire(apparatusGroup, pBatBot, pBatTop, d.iTotalA, '#fbbf24', p.showFluxConduits, 0.22, true);
        addFluxWire(apparatusGroup, pBatTop, pJA, d.iTotalA, '#fbbf24', p.showFluxConduits, 0.52, true);
        addFluxWire(apparatusGroup, pJB, pRetR, d.iTotalA, '#38bdf8', p.showFluxConduits, 0.5, true);
        addFluxWire(apparatusGroup, pRetR, pBatBot, d.iTotalA, '#38bdf8', p.showFluxConduits, 0.5, true);

        // Branch 1 (Top: R1)
        addFluxWire(apparatusGroup, pJA, pA1, d.i1A, '#fb7185', p.showFluxConduits, 0.5, false);
        addFluxWire(apparatusGroup, pA1, pB1, d.i1A, '#fb7185', p.showFluxConduits, 0.25, true);
        addFluxWire(apparatusGroup, pB1, pJB, d.i1A, '#fb7185', p.showFluxConduits, 0.5, false);

        // Branch 2 (Middle: R2)
        addFluxWire(apparatusGroup, pJA, pJB, d.i2A, '#a78bfa', p.showFluxConduits, 0.25, true);

        // Branch 3 (Bottom: R3)
        addFluxWire(apparatusGroup, pJA, pA3, d.i3A, '#34d399', p.showFluxConduits, 0.5, false);
        addFluxWire(apparatusGroup, pA3, pB3, d.i3A, '#34d399', p.showFluxConduits, 0.25, true);
        addFluxWire(apparatusGroup, pB3, pJB, d.i3A, '#34d399', p.showFluxConduits, 0.5, false);

        // Battery, 3 parallel resistors, and two glowing Junction Chambers
        apparatusGroup.add(buildBatteryCell(new THREE.Vector3(xBat, 0, 0.95), d.emfV, 'ε', '#fbbf24', true));
        apparatusGroup.add(
          buildResistor3D(new THREE.Vector3(0.4, 0, zR1), d.r1Ohm, `R₁ (${d.i1A.toFixed(2)}A)`, '#fb7185', 'x', new THREE.Vector3(0, 0.56, -0.18)),
        );
        apparatusGroup.add(
          buildResistor3D(new THREE.Vector3(0.4, 0, zR2), d.r2Ohm, `R₂ (${d.i2A.toFixed(2)}A)`, '#a78bfa', 'x', new THREE.Vector3(0, 0.56, 0)),
        );
        apparatusGroup.add(
          buildResistor3D(new THREE.Vector3(0.4, 0, zR3), d.r3Ohm, `R₃ (${d.i3A.toFixed(2)}A)`, '#34d399', 'x', new THREE.Vector3(0, 0.56, 0.14)),
        );

        apparatusGroup.add(
          buildJunctionHub3D(
            new THREE.Vector3(xJA, 0, zR2),
            'Node A (Split)',
            `In ${d.sumInA.toFixed(2)}A = Out ${d.sumOutA.toFixed(2)}A`,
            '#38bdf8',
            0.27,
            new THREE.Vector3(-0.52, 1.26, -0.66),
          ),
        );
        apparatusGroup.add(
          buildJunctionHub3D(
            new THREE.Vector3(xJB, 0, zR2),
            'Node B (Merge)',
            `Out ${d.iTotalA.toFixed(2)}A`,
            '#34d399',
            0.27,
            new THREE.Vector3(0.32, 1.22, -0.66),
          ),
        );

        // Charge packet paths
        const cTrunk = new THREE.Color('#fde047');
        const cRet = new THREE.Color('#38bdf8');
        packetPaths.push(
          { start: pBatBot, end: pBatTop, currentA: d.iTotalA, color: cTrunk },
          { start: pBatTop, end: pJA, currentA: d.iTotalA, color: cTrunk },
          { start: pJA, end: pA1, currentA: d.i1A, color: new THREE.Color('#fb7185') },
          { start: pA1, end: pB1, currentA: d.i1A, color: new THREE.Color('#fb7185') },
          { start: pB1, end: pJB, currentA: d.i1A, color: new THREE.Color('#fb7185') },
          { start: pJA, end: pJB, currentA: d.i2A, color: new THREE.Color('#c4b5fd') },
          { start: pJA, end: pA3, currentA: d.i3A, color: new THREE.Color('#34d399') },
          { start: pA3, end: pB3, currentA: d.i3A, color: new THREE.Color('#34d399') },
          { start: pB3, end: pJB, currentA: d.i3A, color: new THREE.Color('#34d399') },
          { start: pJB, end: pRetR, currentA: d.iTotalA, color: cRet },
          { start: pRetR, end: pBatBot, currentA: d.iTotalA, color: cRet },
        );
      }

      // ======================================================================
      // MODE 2: 5-WAY MULTI-BRANCH JUNCTION HUB (SOLVE UNKNOWN I_x)
      // ======================================================================
      else if (p.mode === 'multi_branch_node') {
        const mb = r.multiBranch;
        const center = new THREE.Vector3(0, yW, 0);
        const armR = 2.35;

        // Hero central Charge-Conservation Junction Chamber
        apparatusGroup.add(
          buildJunctionHub3D(
            new THREE.Vector3(0, 0, 0),
            'Node J',
            `ΣI_in = ΣI_out = ${mb.totalSumInA.toFixed(2)} A`,
            '#38bdf8',
            0.38,
            new THREE.Vector3(0, 1.72, -0.18),
          ),
        );

        const termMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.65 });
        for (const b of mb.branches) {
          const rad = (b.angleDeg * Math.PI) / 180;
          const outer = new THREE.Vector3(Math.cos(rad) * armR, yW, -Math.sin(rad) * armR * 0.72);

          // Terminal post at outer end
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.28, 18), termMat);
          post.position.set(outer.x, 0.14, outer.z);
          apparatusGroup.add(post);

          const cap = new THREE.Mesh(
            new THREE.CylinderGeometry(0.11, 0.11, 0.06, 16),
            new THREE.MeshStandardMaterial({
              color: new THREE.Color(b.accentHex),
              emissive: new THREE.Color(b.accentHex),
              emissiveIntensity: b.isUnknown ? 0.75 : 0.35,
            }),
          );
          cap.position.set(outer.x, 0.3, outer.z);
          apparatusGroup.add(cap);

          // Current directed IN flows outer -> center; OUT flows center -> outer
          const flowFrom = b.dir === 'in' ? outer : center;
          const flowTo = b.dir === 'in' ? center : outer;
          addFluxWire(apparatusGroup, flowFrom, flowTo, b.magnitudeA, b.accentHex, p.showFluxConduits, 0.5, true);

          if (b.magnitudeA > 0.02) {
            packetPaths.push({
              start: flowFrom,
              end: flowTo,
              currentA: b.magnitudeA,
              color: new THREE.Color(b.accentHex),
            });
          }

          const dirWord = b.magnitudeA < 0.01 ? '0A' : b.dir === 'in' ? 'IN' : 'OUT';
          const badgeText = b.isUnknown
            ? `Iₓ = ${b.magnitudeA.toFixed(2)}A (${dirWord})`
            : `${b.label} = ${b.magnitudeA.toFixed(1)}A (${dirWord})`;
          const lbl = createLabelSprite(
            badgeText,
            b.accentHex,
            b.isUnknown ? 'rgba(6, 78, 59, 0.95)' : 'rgba(7, 17, 34, 0.94)',
            b.isUnknown ? 0.23 : 0.21,
          );
          // Position labels cleanly outward while keeping wide margin from Node J badge
          const xBias = b.id === 'b2' ? -0.68 : 0;
          const lx = Math.max(-2.28, Math.min(2.28, outer.x * 1.12 + xBias));
          const lz = outer.z * 1.12;
          const ly = b.id === 'b2' ? 0.58 : 0.68;
          lbl.position.set(lx, ly, lz);
          apparatusGroup.add(lbl);
        }
      }

      // ======================================================================
      // MODE 3: COUPLED TWO-BATTERY JUNCTION & REVERSAL LAB
      // ======================================================================
      else if (p.mode === 'coupled_network') {
        const cn = r.coupled;
        const xL = -2.5;
        const xM = 0.0;
        const xR = 2.5;
        const zT = -1.35;
        const zB = 1.35;

        const pBL = new THREE.Vector3(xL, yW, zB);
        const pTL = new THREE.Vector3(xL, yW, zT);
        const pTM = new THREE.Vector3(xM, yW, zT);
        const pBM = new THREE.Vector3(xM, yW, zB);
        const pTR = new THREE.Vector3(xR, yW, zT);
        const pBR = new THREE.Vector3(xR, yW, zB);

        // Left branch: I1 flows BL -> TL -> TM when positive
        addFluxWire(apparatusGroup, pBL, pTL, cn.i1UpA, '#fbbf24', p.showFluxConduits, 0.2, false);
        addFluxWire(apparatusGroup, pTL, pTM, cn.i1UpA, '#fb7185', p.showFluxConduits, 0.22, true);
        addFluxWire(apparatusGroup, pBM, pBL, cn.i1UpA, '#fbbf24', p.showFluxConduits, 0.5, true);

        // Shared center branch: I2 flows TM -> BM when positive
        addFluxWire(apparatusGroup, pTM, pBM, cn.i2DownA, '#a78bfa', p.showFluxConduits, 0.78, true);

        // Right branch: I3 flows BR -> TR -> TM when positive (reverses cleanly when negative!)
        addFluxWire(apparatusGroup, pBR, pTR, cn.i3UpA, '#38bdf8', p.showFluxConduits, 0.2, false);
        addFluxWire(apparatusGroup, pTR, pTM, cn.i3UpA, '#34d399', p.showFluxConduits, 0.22, true);
        addFluxWire(apparatusGroup, pBM, pBR, cn.i3UpA, '#38bdf8', p.showFluxConduits, 0.5, true);

        // Components
        apparatusGroup.add(buildBatteryCell(new THREE.Vector3(xL, 0, 0), cn.emf1V, 'ε₁', '#fbbf24', true));
        apparatusGroup.add(buildBatteryCell(new THREE.Vector3(xR, 0, 0), cn.emf2V, 'ε₂', '#38bdf8', true));
        apparatusGroup.add(
          buildResistor3D(new THREE.Vector3(-1.32, 0, zT), cn.r1Ohm, `R₁ · I₁=${Math.abs(cn.i1UpA).toFixed(2)}A`, '#fb7185', 'x', new THREE.Vector3(0, 0.62, -0.2)),
        );
        apparatusGroup.add(
          buildResistor3D(new THREE.Vector3(0, 0, 0.05), cn.r2Ohm, `R₂ · I₂=${Math.abs(cn.i2DownA).toFixed(2)}A`, '#a78bfa', 'z', new THREE.Vector3(0, 0.58, 0.16)),
        );
        apparatusGroup.add(
          buildResistor3D(
            new THREE.Vector3(1.32, 0, zT),
            cn.r3Ohm,
            `R₃ · I₃=${cn.i3UpA >= 0 ? '+' : '−'}${Math.abs(cn.i3UpA).toFixed(2)}A`,
            '#34d399',
            'x',
            new THREE.Vector3(0, 0.62, -0.2),
          ),
        );

        // Top & Bottom Junction Chambers
        apparatusGroup.add(
          buildJunctionHub3D(
            new THREE.Vector3(xM, 0, zT),
            'Node A',
            `ΣIn = ΣOut = ${cn.sumInNodeAA.toFixed(2)}A`,
            '#38bdf8',
            0.26,
            new THREE.Vector3(0, 1.05, -0.45),
          ),
        );
        apparatusGroup.add(
          buildJunctionHub3D(
            new THREE.Vector3(xM, 0, zB),
            'Node B',
            `V=0V · ${cn.i3RegimeLabel}`,
            '#fbbf24',
            0.24,
            new THREE.Vector3(0, 0.52, 0.88),
          ),
        );

        packetPaths.push(
          { start: pBL, end: pTL, currentA: cn.i1UpA, color: new THREE.Color('#fbbf24') },
          { start: pTL, end: pTM, currentA: cn.i1UpA, color: new THREE.Color('#fb7185') },
          { start: pBM, end: pBL, currentA: cn.i1UpA, color: new THREE.Color('#fbbf24') },
          { start: pTM, end: pBM, currentA: cn.i2DownA, color: new THREE.Color('#c4b5fd') },
          { start: pBR, end: pTR, currentA: cn.i3UpA, color: new THREE.Color('#38bdf8') },
          { start: pTR, end: pTM, currentA: cn.i3UpA, color: new THREE.Color('#34d399') },
          { start: pBM, end: pBR, currentA: cn.i3UpA, color: new THREE.Color('#38bdf8') },
        );
      }

      // ======================================================================
      // MODE 4: EXPERIMENTAL AMMETER LAB (SERIES VALID VS PARALLEL FAULT)
      // ======================================================================
      else {
        const lab = r.ammeterLab;
        const xBat = -2.85;
        const xJA = -1.15;
        const xJB = 2.35;
        const zTop = -1.15;
        const zMid = 0.0;
        const zBot = 1.05;
        const zRet = 1.85;

        const pBatBot = new THREE.Vector3(xBat, yW, zRet);
        const pBatTop = new THREE.Vector3(xBat, yW, zMid);
        const pJA = new THREE.Vector3(xJA, yW, zMid);
        const pJB = new THREE.Vector3(xJB, yW, zMid);
        const pRetR = new THREE.Vector3(xJB, yW, zRet);
        const pA1 = new THREE.Vector3(xJA, yW, zTop);
        const pB1 = new THREE.Vector3(xJB, yW, zTop);
        const pA2 = new THREE.Vector3(xJA, yW, zBot);
        const pB2 = new THREE.Vector3(xJB, yW, zBot);

        // Main trunk with Ammeter A0
        const trunkCol = lab.isShortFault ? '#f87171' : '#fbbf24';
        addFluxWire(apparatusGroup, pBatBot, pBatTop, lab.iTotalA, trunkCol, p.showFluxConduits, 0.22, true);
        addFluxWire(apparatusGroup, pBatTop, pJA, lab.iTotalA, trunkCol, p.showFluxConduits, 0.25, true);
        addFluxWire(apparatusGroup, pJB, pRetR, lab.iTotalA, '#38bdf8', p.showFluxConduits, 0.5, true);
        addFluxWire(apparatusGroup, pRetR, pBatBot, lab.iTotalA, '#38bdf8', p.showFluxConduits, 0.5, true);

        // Top Branch 1 (Fixed R1 + Series Ammeter A1)
        addFluxWire(apparatusGroup, pJA, pA1, lab.i1A, '#fb7185', p.showFluxConduits, 0.5, false);
        addFluxWire(apparatusGroup, pA1, pB1, lab.i1A, '#fb7185', p.showFluxConduits, 0.8, true);
        addFluxWire(apparatusGroup, pB1, pJB, lab.i1A, '#fb7185', p.showFluxConduits, 0.5, false);

        // Bottom Branch 2 (Variable R2 + Switch S2 + Ammeter A2)
        addFluxWire(apparatusGroup, pJA, pA2, lab.i2A, '#34d399', p.showFluxConduits, 0.5, false);
        addFluxWire(apparatusGroup, pA2, pB2, lab.i2A, '#34d399', p.showFluxConduits, 0.82, lab.switch2Closed);
        addFluxWire(apparatusGroup, pB2, pJB, lab.i2A, '#34d399', p.showFluxConduits, 0.5, false);

        // Battery, Resistors, Switch S2, Junction Hubs, and 3 Ammeters (A0, A1, A2)
        apparatusGroup.add(buildBatteryCell(new THREE.Vector3(xBat, 0, 0.9), lab.emfV, 'ε', '#fbbf24', true));
        apparatusGroup.add(buildAmmeter3D(new THREE.Vector3(-2.0, 0, zMid), 'A₀', lab.iTotalA, '#fbbf24', lab.isShortFault, new THREE.Vector3(-0.15, 0.72, -0.35)));
        apparatusGroup.add(buildAmmeter3D(new THREE.Vector3(-0.2, 0, zTop), 'A₁', lab.i1A, '#fb7185', false, new THREE.Vector3(0, 0.68, -0.25)));
        apparatusGroup.add(buildResistor3D(new THREE.Vector3(1.12, 0, zTop), lab.r1Ohm, 'R₁', '#fb7185', 'x', new THREE.Vector3(-0.08, 0.56, 0.36)));
        apparatusGroup.add(buildKnifeSwitch3D(new THREE.Vector3(-0.42, 0, zBot), lab.switch2Closed));
        apparatusGroup.add(buildResistor3D(new THREE.Vector3(0.65, 0, zBot), lab.r2Ohm, 'R₂ (Var)', '#34d399', 'x', new THREE.Vector3(0, 0.56, 0.16)));

        if (!lab.isShortFault) {
          // Valid Series Ammeter A2 in Branch 2
          apparatusGroup.add(buildAmmeter3D(new THREE.Vector3(1.68, 0, zBot), 'A₂', lab.i2A, '#34d399', false, new THREE.Vector3(0, 0.68, 0.28)));
        } else {
          // Miswired Parallel Ammeter A2 shorting directly across R2!
          const pShL = new THREE.Vector3(0.05, yW, zBot);
          const pShR = new THREE.Vector3(1.45, yW, zBot);
          const pShMidL = new THREE.Vector3(0.05, yW, zMid + 0.12);
          const pShMidR = new THREE.Vector3(1.45, yW, zMid + 0.12);
          addFluxWire(apparatusGroup, pShL, pShMidL, lab.iBypassShortA, '#f87171', true, 0.5, false);
          addFluxWire(apparatusGroup, pShMidL, pShMidR, lab.iBypassShortA, '#f87171', true, 0.5, true);
          addFluxWire(apparatusGroup, pShMidR, pShR, lab.iBypassShortA, '#f87171', true, 0.5, false);
          apparatusGroup.add(
            buildAmmeter3D(new THREE.Vector3(0.75, 0, zMid + 0.12), 'A₂', lab.iBypassShortA, '#f87171', true, new THREE.Vector3(0, 0.72, 0)),
          );
          packetPaths.push(
            { start: pShL, end: pShMidL, currentA: lab.iBypassShortA, color: new THREE.Color('#f87171') },
            { start: pShMidL, end: pShMidR, currentA: lab.iBypassShortA, color: new THREE.Color('#f87171') },
            { start: pShMidR, end: pShR, currentA: lab.iBypassShortA, color: new THREE.Color('#f87171') },
          );
        }

        apparatusGroup.add(
          buildJunctionHub3D(
            new THREE.Vector3(xJA, 0, zMid),
            'Node A',
            `A₀ = ${lab.iTotalA.toFixed(2)}A`,
            '#38bdf8',
            0.25,
            new THREE.Vector3(-0.24, 1.24, -0.56),
          ),
        );
        apparatusGroup.add(
          buildJunctionHub3D(
            new THREE.Vector3(xJB, 0, zMid),
            'Node B',
            lab.isShortFault ? 'SHORT FAULT' : `A₁+A₂ = ${lab.sumBranchA.toFixed(2)}A`,
            lab.isShortFault ? '#f87171' : '#34d399',
            0.25,
            new THREE.Vector3(0.22, 1.24, -0.56),
          ),
        );

        packetPaths.push(
          { start: pBatBot, end: pBatTop, currentA: lab.iTotalA, color: new THREE.Color(trunkCol) },
          { start: pBatTop, end: pJA, currentA: lab.iTotalA, color: new THREE.Color(trunkCol) },
          { start: pJA, end: pA1, currentA: lab.i1A, color: new THREE.Color('#fb7185') },
          { start: pA1, end: pB1, currentA: lab.i1A, color: new THREE.Color('#fb7185') },
          { start: pB1, end: pJB, currentA: lab.i1A, color: new THREE.Color('#fb7185') },
          { start: pJA, end: pA2, currentA: lab.i2A, color: new THREE.Color('#34d399') },
          { start: pA2, end: pB2, currentA: lab.i2A, color: new THREE.Color('#34d399') },
          { start: pB2, end: pJB, currentA: lab.i2A, color: new THREE.Color('#34d399') },
          { start: pJB, end: pRetR, currentA: lab.iTotalA, color: new THREE.Color('#38bdf8') },
          { start: pRetR, end: pBatBot, currentA: lab.iTotalA, color: new THREE.Color('#38bdf8') },
        );
      }

      frameNeeded = true;
      // Render immediately when scene topology changes so React state & WebGL canvas stay 100% in sync
      updatePacketsAndRender();
    };

    rebuildRef.current = rebuildScene;
    rebuildScene();

    controls.addEventListener('change', () => {
      frameNeeded = true;
    });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 1200;
      const h = container.clientHeight || 800;
      const a = w / h;
      perspCam.aspect = a;
      perspCam.updateProjectionMatrix();
      orthoCam.left = -orthoHalfH * a;
      orthoCam.right = orthoHalfH * a;
      orthoCam.top = orthoHalfH;
      orthoCam.bottom = -orthoHalfH;
      orthoCam.updateProjectionMatrix();
      renderer.setSize(w, h);
      frameNeeded = true;
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let lastTs = performance.now();
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl2 = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl2.fenceSync ? gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl2.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl2.getSyncParameter ? gl2.getSyncParameter(sync, gl2.SYNC_STATUS) : gl2.SIGNALED;
        if (st === gl2.UNSIGNALED) {
          rafId = window.setTimeout(poll, 5);
        } else {
          if (sync && gl2.deleteSync) gl2.deleteSync(sync);
          rafId = window.setTimeout(cb, 85);
        }
      };
      rafId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const { params: p } = stateRef.current;
      if (p.isPlaying) {
        simTime += dt;
        frameNeeded = true;
      }

      if (frameNeeded) {
        frameNeeded = false;
        updatePacketsAndRender();
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(rafId);
      window.removeEventListener('resize', onResize);
      unregisterSceneCamera();
      controls.dispose();
      disposeGroup(apparatusGroup);
      packetGeo.dispose();
      packetMat.dispose();
      benchTex.dispose();
      renderer.dispose();
    };
  }, []);

  return <div ref={containerRef} className="w-full h-full" data-testid="junction117-viewport" />;
}
