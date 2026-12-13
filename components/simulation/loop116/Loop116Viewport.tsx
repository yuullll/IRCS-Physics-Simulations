'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  KirchhoffLoop116Params,
  KirchhoffLoop116Result,
  LoopWalkResult,
} from '@/lib/physics/kirchhoff-loop-11-6';
import { formatSignedJ, formatSignedV } from '@/lib/physics/kirchhoff-loop-11-6';

interface Loop116ViewportProps {
  params: KirchhoffLoop116Params;
  result: KirchhoffLoop116Result;
  viewMode: '3d' | '2d';
  resetNonce: number;
}

interface CarrierPath {
  start: THREE.Vector3;
  end: THREE.Vector3;
  speed: number;
}

const _dummy = new THREE.Object3D();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vPos = new THREE.Vector3();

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
          const std = mat as THREE.MeshBasicMaterial;
          if (std.map) std.map.dispose();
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
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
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
  scaleH = 0.28,
): THREE.Sprite {
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d')!;
  ctx.font = '700 28px ui-monospace, SFMono-Regular, Menlo, monospace';
  const metrics = ctx.measureText(text);
  const padX = 22;
  const w = Math.max(96, Math.ceil(metrics.width + padX * 2));
  const h = 52;
  c.width = w;
  c.height = h;

  ctx.fillStyle = bgColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3;
  const r = 12;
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

  ctx.font = '700 26px ui-monospace, SFMono-Regular, Menlo, monospace';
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
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(mesh);
}

/** Composite 3D real battery cell (casing + brass + cap + steel − terminal + label) */
function buildBatteryCell(
  pos: THREE.Vector3,
  emfV: number,
  label: string,
  accentHex: string,
  polarityUp: boolean,
  orientation: 'z' | 'x' = 'z',
): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(pos);

  const casingMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.38,
    metalness: 0.45,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 0.25,
    roughness: 0.3,
    metalness: 0.55,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.22,
    metalness: 0.88,
  });
  const negMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.28,
    metalness: 0.82,
  });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.92, 24), casingMat);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.248, 0.248, 0.34, 24), accentMat);
  const posCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.14, 20), brassMat);
  const negCap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 20), negMat);

  const cellHolder = new THREE.Group();
  cellHolder.add(body);
  band.position.y = polarityUp ? 0.16 : -0.16;
  cellHolder.add(band);
  posCap.position.y = polarityUp ? 0.52 : -0.52;
  negCap.position.y = polarityUp ? -0.49 : 0.49;
  cellHolder.add(posCap);
  cellHolder.add(negCap);

  // Orient cylinder horizontally along Z (vertical on screen in 2D) or X
  if (orientation === 'z') {
    // +Y becomes -Z (top of bench)
    cellHolder.rotation.x = -Math.PI / 2;
  } else {
    cellHolder.rotation.z = -Math.PI / 2;
  }
  cellHolder.position.y = 0.28;
  g.add(cellHolder);

  // Subtle base cradle
  const cradle = new THREE.Mesh(
    new THREE.BoxGeometry(orientation === 'z' ? 0.56 : 0.85, 0.1, orientation === 'z' ? 0.85 : 0.56),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.35 }),
  );
  cradle.position.y = 0.05;
  g.add(cradle);

  const lbl = createLabelSprite(`${label} = ${emfV.toFixed(1)}V`, accentHex, 'rgba(7, 17, 34, 0.94)', 0.24);
  lbl.position.set(0, 0.72, 0);
  g.add(lbl);

  return g;
}

/** Composite 3D ceramic precision resistor with color bands and metallic end caps */
function buildResistor3D(
  pos: THREE.Vector3,
  resistanceOhm: number,
  label: string,
  bandHex: string,
  orientation: 'x' | 'z' = 'x',
): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(pos);

  const holder = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.84, 20),
    new THREE.MeshStandardMaterial({ color: 0xd8c39e, roughness: 0.42, metalness: 0.12 }),
  );
  holder.add(body);

  const capMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.88 });
  const capL = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.172, 0.11, 20), capMat);
  capL.position.y = -0.39;
  const capR = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.172, 0.11, 20), capMat);
  capR.position.y = 0.39;
  holder.add(capL, capR);

  const accentColor = new THREE.Color(bandHex);
  [accentColor, new THREE.Color(0x0ea5e9), new THREE.Color(0xf59e0b)].forEach((col, i) => {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.166, 0.166, 0.075, 20),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }),
    );
    band.position.y = -0.18 + i * 0.18;
    holder.add(band);
  });

  if (orientation === 'x') {
    holder.rotation.z = Math.PI / 2;
  } else {
    holder.rotation.x = Math.PI / 2;
  }
  holder.position.y = 0.26;
  g.add(holder);

  const lbl = createLabelSprite(`${label} = ${resistanceOhm.toFixed(1)}Ω`, bandHex, 'rgba(7, 17, 34, 0.94)', 0.22);
  lbl.position.set(0, 0.62, 0);
  g.add(lbl);

  return g;
}

/** Sample a point along a closed loop where each corner i sits at exact parameter cornerS[i] in [0, 1] */
function sampleClosedPolyline(
  corners: THREE.Vector3[],
  s: number,
  cornerS?: number[],
): THREE.Vector3 {
  const sc = ((s % 1) + 1) % 1;
  if (cornerS && cornerS.length === corners.length) {
    for (let i = 0; i < corners.length; i++) {
      const s0 = cornerS[i];
      const s1 = i === corners.length - 1 ? 1.0 : cornerS[i + 1];
      if (sc <= s1 + 1e-9 || i === corners.length - 1) {
        const span = Math.max(1e-6, s1 - s0);
        const t = Math.max(0, Math.min(1, (sc - s0) / span));
        return new THREE.Vector3().lerpVectors(corners[i], corners[(i + 1) % corners.length], t);
      }
    }
  }
  const segLens: number[] = [];
  let total = 0;
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % corners.length];
    const l = a.distanceTo(b);
    segLens.push(l);
    total += l;
  }
  let target = sc * total;
  for (let i = 0; i < corners.length; i++) {
    const l = segLens[i];
    if (target <= l || i === corners.length - 1) {
      const t = l > 1e-6 ? Math.max(0, Math.min(1, target / l)) : 0;
      return new THREE.Vector3().lerpVectors(corners[i], corners[(i + 1) % corners.length], t);
    }
    target -= l;
  }
  return corners[0].clone();
}

function stepMid(walk: LoopWalkResult, id: string, frac = 0.5, fallback = 0.5): number {
  const st = walk.steps.find((item) => item.id === id);
  if (!st) return fallback;
  return st.sStart + frac * (st.sEnd - st.sStart);
}

/** Evaluate V(s) from the walk's piecewise-linear profile */
function evalWalkPotential(walk: LoopWalkResult, s: number): { v: number; colorHex: string } {
  const sc = Math.max(0, Math.min(1, s));
  for (const st of walk.steps) {
    if (sc >= st.sStart - 1e-9 && sc <= st.sEnd + 1e-9) {
      const span = Math.max(1e-6, st.sEnd - st.sStart);
      const frac = Math.max(0, Math.min(1, (sc - st.sStart) / span));
      return {
        v: st.vStart + frac * (st.vEnd - st.vStart),
        colorHex: st.accentHex,
      };
    }
  }
  const first = walk.profile[0]?.v ?? 0;
  return { v: first, colorHex: '#38bdf8' };
}

/**
 * Builds the signature 3D Electric Potential Elevation Curtain + Ribbon directly above
 * the active closed circuit loop, plus the movable test-charge probe q!
 */
function buildPotentialElevationLandscape(
  parent: THREE.Group,
  loopCorners: THREE.Vector3[],
  cornerS: number[] | undefined,
  walk: LoopWalkResult,
  probeS: number,
  qC: number,
  showRibbon: boolean,
  showGroundPlane: boolean,
  vRefV: number,
) {
  const baseBenchY = 0.28;
  const vSpan = Math.max(6, walk.vMax - walk.vMin);
  const vFloor = Math.min(0, walk.vMin);
  const heightScale = 2.05 / vSpan; // Keeps elevation curtain cleanly between y=0.55 and y=2.75
  const mapVToY = (v: number) => 0.72 + (v - vFloor) * heightScale;

  // Optional 0 V horizontal reference plane (highlighted in Mode 4)
  if (showGroundPlane) {
    const zeroY = mapVToY(0);
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 3.8),
      new THREE.MeshBasicMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(0, zeroY, 0);
    parent.add(plane);

    const zeroLbl = createLabelSprite(
      `0 V Plane · Ground Ref = ${vRefV.toFixed(1)} V`,
      '#38bdf8',
      'rgba(7, 17, 34, 0.9)',
      0.21,
    );
    zeroLbl.position.set(-1.35, zeroY + 0.2, 1.82);
    parent.add(zeroLbl);
  }

  if (showRibbon) {
    const SAMPLES = 128;
    const ribbonPts: THREE.Vector3[] = [];
    const curtainPositions: number[] = [];
    const curtainColors: number[] = [];

    for (let i = 0; i <= SAMPLES; i++) {
      const s = i / SAMPLES;
      const basePt = sampleClosedPolyline(loopCorners, s, cornerS);
      const { v, colorHex } = evalWalkPotential(walk, s);
      const topY = mapVToY(v);
      ribbonPts.push(new THREE.Vector3(basePt.x, topY, basePt.z));

      if (i > 0) {
        const prevBase = sampleClosedPolyline(loopCorners, (i - 1) / SAMPLES, cornerS);
        const prevTop = ribbonPts[i - 1];
        const curTop = ribbonPts[i];
        const col = new THREE.Color(colorHex);

        // Quad made of 2 triangles connecting bench wire up to potential ribbon
        curtainPositions.push(
          prevBase.x, baseBenchY, prevBase.z,
          basePt.x, baseBenchY, basePt.z,
          curTop.x, curTop.y, curTop.z,
          prevBase.x, baseBenchY, prevBase.z,
          curTop.x, curTop.y, curTop.z,
          prevTop.x, prevTop.y, prevTop.z,
        );
        for (let k = 0; k < 6; k++) {
          curtainColors.push(col.r, col.g, col.b);
        }
      }
    }

    // Translucent colored potential elevation curtain
    const curtainGeo = new THREE.BufferGeometry();
    curtainGeo.setAttribute('position', new THREE.Float32BufferAttribute(curtainPositions, 3));
    curtainGeo.setAttribute('color', new THREE.Float32BufferAttribute(curtainColors, 3));
    curtainGeo.computeVertexNormals();
    const curtainMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    parent.add(new THREE.Mesh(curtainGeo, curtainMat));

    // Luminous top potential tube V(s)
    const tubeCurve = new THREE.CatmullRomCurve3(ribbonPts, true, 'centripetal', 0.05);
    const tubeMesh = new THREE.Mesh(
      new THREE.TubeGeometry(tubeCurve, 148, 0.042, 8, true),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.15,
        roughness: 0.2,
      }),
    );
    parent.add(tubeMesh);
  }

  // Movable Test Charge Probe q riding along the loop
  const pBase = sampleClosedPolyline(loopCorners, probeS, cornerS);
  const { v: pV } = evalWalkPotential(walk, probeS);
  const pTopY = showRibbon ? mapVToY(pV) : 0.92;

  // Vertical plumb beam from circuit wire up to probe potential height
  addTubeSegment(
    parent,
    new THREE.Vector3(pBase.x, baseBenchY, pBase.z),
    new THREE.Vector3(pBase.x, pTopY, pBase.z),
    0.02,
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 }),
  );

  // Glowing probe sphere
  const probeOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 18, 18),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.15,
    }),
  );
  probeOrb.position.set(pBase.x, pTopY, pBase.z);
  parent.add(probeOrb);

  const probeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.022, 10, 28),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  probeRing.rotation.x = Math.PI / 2;
  probeRing.position.set(pBase.x, pTopY, pBase.z);
  parent.add(probeRing);

  const probeLbl = createLabelSprite(
    `V(s) = ${pV.toFixed(2)} V · ΔU = ${formatSignedJ(qC * (pV - (walk.profile[0]?.v ?? 0)), 1)}`,
    '#fbbf24',
    'rgba(7, 17, 34, 0.95)',
    0.23,
  );
  // Keep probe badge strictly clear of left/right HUD panels when near side rails
  const clampedLblX =
    pBase.x > 1.5 ? pBase.x - 0.85 : pBase.x < -1.5 ? pBase.x + 0.85 : pBase.x;
  probeLbl.position.set(clampedLblX, pTopY + 0.44, pBase.z);
  parent.add(probeLbl);
}

export function Loop116Viewport({
  params,
  result,
  viewMode,
  resetNonce,
}: Loop116ViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<{
    params: KirchhoffLoop116Params;
    result: KirchhoffLoop116Result;
    viewMode: '3d' | '2d';
  }>({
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
    const orthoHalfH = 4.6;
    const orthoCam = new THREE.OrthographicCamera(
      -orthoHalfH * aspect,
      orthoHalfH * aspect,
      orthoHalfH,
      -orthoHalfH,
      0.1,
      80,
    );

    // Slight positive X target bias centers the 3D circuit bench cleanly between left & right docks
    const defaultTarget = new THREE.Vector3(0.22, 0.72, 0.05);
    const resetCamera = () => {
      perspCam.position.set(0.22, 6.5, 12.1);
      perspCam.lookAt(defaultTarget);
      // Overhead 2D schematic view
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
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.95);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff1db, 1.55);
    keyLight.position.set(5.5, 10.0, 6.5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.72);
    rimLight.position.set(-7, 5.5, -5.5);
    scene.add(rimLight);

    // Circuit Workbench Surface
    const benchTex = createBenchGridTexture();
    benchTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 0.24, 4.8),
      new THREE.MeshStandardMaterial({ map: benchTex, roughness: 0.62, metalness: 0.22 }),
    );
    bench.position.set(0, -0.12, 0);
    scene.add(bench);

    const benchEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(8.64, 0.26, 4.84)),
      new THREE.LineBasicMaterial({ color: 0x1e3a5f }),
    );
    benchEdges.position.set(0, -0.12, 0);
    scene.add(benchEdges);

    const apparatusGroup = new THREE.Group();
    scene.add(apparatusGroup);

    // InstancedMesh for conventional charge carriers
    const MAX_CARRIERS = 96;
    const carrierGeo = new THREE.SphereGeometry(0.064, 12, 12);
    const carrierMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    const carrierMesh = new THREE.InstancedMesh(carrierGeo, carrierMat, MAX_CARRIERS);
    carrierMesh.count = 0;
    carrierMesh.frustumCulled = false;
    scene.add(carrierMesh);

    let carrierPaths: CarrierPath[] = [];
    let frameNeeded = true;

    const rebuildScene = () => {
      disposeGroup(apparatusGroup);
      carrierPaths = [];
      const { params: p, result: r } = stateRef.current;

      const wireMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.28,
        metalness: 0.72,
      });
      const activeRailMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.65,
      });
      const dimWireMat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        roughness: 0.48,
        metalness: 0.5,
      });

      const yW = 0.26;
      const xL = -2.55;
      const xR = 2.55;
      const zT = -1.35;
      const zB = 1.35;

      // ------------------------------------------------------------------
      // MODE 1: SINGLE-LOOP POTENTIAL ELEVATION V(s)
      // ------------------------------------------------------------------
      if (p.mode === 'single_loop_elevation') {
        const corners = [
          new THREE.Vector3(xL, yW, zB), // bottom-left (start before battery)
          new THREE.Vector3(xL, yW, zT), // top-left (after battery)
          new THREE.Vector3(xR, yW, zT), // top-right (after R1)
          new THREE.Vector3(xR, yW, zB), // bottom-right (after R2)
        ];
        for (let i = 0; i < 4; i++) {
          addTubeSegment(apparatusGroup, corners[i], corners[(i + 1) % 4], 0.042, wireMat);
        }

        // Left branch: Real Battery ε1
        apparatusGroup.add(buildBatteryCell(new THREE.Vector3(xL, 0, 0), p.emf1V, 'ε', '#fbbf24', true, 'z'));
        // Top branch: R1
        apparatusGroup.add(buildResistor3D(new THREE.Vector3(0, 0, zT), p.r1Ohm, 'R₁', '#fb7185', 'x'));
        // Right branch: R2
        apparatusGroup.add(buildResistor3D(new THREE.Vector3(xR, 0, 0), p.r2Ohm, 'R₂', '#a78bfa', 'z'));
        // Bottom branch: R3
        apparatusGroup.add(buildResistor3D(new THREE.Vector3(0, 0, zB), p.r3Ohm, 'R₃', '#34d399', 'x'));

        // Center loop verification badge on bench
        const badge = createLabelSprite(
          `ΣΔV = ${r.singleLoop.walk.sumDeltaV.toFixed(2)} V · I = ${r.singleLoop.currentA.toFixed(2)} A`,
          '#38bdf8',
          'rgba(7, 17, 34, 0.92)',
          0.25,
        );
        badge.position.set(0, 0.35, 0);
        apparatusGroup.add(badge);

        const m1CornerS = [
          0,
          stepMid(r.singleLoop.walk, 'w1', 0.5, 0.28),
          stepMid(r.singleLoop.walk, 'w2', 0.5, 0.52),
          stepMid(r.singleLoop.walk, 'w3', 0.5, 0.76),
        ];

        buildPotentialElevationLandscape(
          apparatusGroup,
          corners,
          m1CornerS,
          r.singleLoop.walk,
          p.probePosition,
          p.testChargeC,
          p.showPotentialRibbon,
          false,
          p.groundRefV,
        );

        const spd = Math.min(2.4, Math.max(0.35, r.singleLoop.currentA * 0.7));
        for (let i = 0; i < 4; i++) {
          carrierPaths.push({ start: corners[i], end: corners[(i + 1) % 4], speed: spd });
        }
      }

      // ------------------------------------------------------------------
      // MODE 2: TWO-BATTERY OPPOSING / AIDING EMFs + CW / CCW TRAVERSAL
      // ------------------------------------------------------------------
      else if (p.mode === 'opposing_emfs') {
        const opp = r.opposing;
        const cwCorners = [
          new THREE.Vector3(xL, yW, zB),
          new THREE.Vector3(xL, yW, zT),
          new THREE.Vector3(xR, yW, zT),
          new THREE.Vector3(xR, yW, zB),
        ];
        const walkCorners = p.traversalDir === 'cw' ? cwCorners : [cwCorners[0], cwCorners[3], cwCorners[2], cwCorners[1]];

        for (let i = 0; i < 4; i++) {
          addTubeSegment(apparatusGroup, cwCorners[i], cwCorners[(i + 1) % 4], 0.042, wireMat);
        }

        // Left battery ε1 (pushes up / CW)
        apparatusGroup.add(buildBatteryCell(new THREE.Vector3(xL, 0, 0), p.emf1V, 'ε₁', '#fbbf24', true, 'z'));
        // Right battery ε2: opposing pushes UP (CCW), aiding pushes DOWN (CW)
        apparatusGroup.add(
          buildBatteryCell(
            new THREE.Vector3(xR, 0, 0),
            p.emf2V,
            'ε₂',
            '#38bdf8',
            p.emfArrangement === 'opposing',
            'z',
          ),
        );
        // Top resistor R1 & bottom resistor R2
        apparatusGroup.add(buildResistor3D(new THREE.Vector3(0, 0, zT), p.r1Ohm, 'R₁', '#fb7185', 'x'));
        apparatusGroup.add(buildResistor3D(new THREE.Vector3(0, 0, zB), p.r2Ohm, 'R₂', '#a78bfa', 'x'));

        const statusLbl = createLabelSprite(
          `${p.traversalDir.toUpperCase()} Walk · ΣΔV = 0.00 V · ε₁ ${opp.battery1State} / ε₂ ${opp.battery2State}`,
          '#fbbf24',
          'rgba(7, 17, 34, 0.93)',
          0.23,
        );
        statusLbl.position.set(0, 0.35, 0);
        apparatusGroup.add(statusLbl);

        const m2CornerS =
          p.traversalDir === 'cw'
            ? [
                0,
                stepMid(opp.walk, 'w1', 0.5, 0.28),
                stepMid(opp.walk, 'w2', 0.5, 0.52),
                stepMid(opp.walk, 'w3', 0.5, 0.76),
              ]
            : [
                0,
                stepMid(opp.walk, 'w3', 0.5, 0.24),
                stepMid(opp.walk, 'w2', 0.5, 0.48),
                stepMid(opp.walk, 'w1', 0.5, 0.72),
              ];

        buildPotentialElevationLandscape(
          apparatusGroup,
          walkCorners,
          m2CornerS,
          opp.walk,
          p.probePosition,
          p.testChargeC,
          p.showPotentialRibbon,
          false,
          0,
        );

        if (opp.currentMagnitudeA > 0.02) {
          const spd = Math.min(2.6, Math.max(0.3, opp.currentMagnitudeA * 0.72));
          const flowCorners =
            opp.currentCwA > 0 ? cwCorners : [cwCorners[0], cwCorners[3], cwCorners[2], cwCorners[1]];
          for (let i = 0; i < 4; i++) {
            carrierPaths.push({ start: flowCorners[i], end: flowCorners[(i + 1) % 4], speed: spd });
          }
        }
      }

      // ------------------------------------------------------------------
      // MODE 3: COUPLED TWO-LOOP CIRCUIT (LOOP 1 / LOOP 2 / OUTER LOOP)
      // ------------------------------------------------------------------
      else if (p.mode === 'multi_loop_selector') {
        const ml = r.multiLoop;
        const xM = 0;
        const pBL = new THREE.Vector3(xL, yW, zB);
        const pTL = new THREE.Vector3(xL, yW, zT);
        const pTM = new THREE.Vector3(xM, yW, zT);
        const pBM = new THREE.Vector3(xM, yW, zB);
        const pTR = new THREE.Vector3(xR, yW, zT);
        const pBR = new THREE.Vector3(xR, yW, zB);

        const isLeft = p.activeLoop === 'left';
        const isRight = p.activeLoop === 'right';
        const isOuter = p.activeLoop === 'outer';

        // Left perimeter segments
        addTubeSegment(apparatusGroup, pBL, pTL, 0.042, isLeft || isOuter ? activeRailMat : dimWireMat);
        addTubeSegment(apparatusGroup, pTL, pTM, 0.042, isLeft || isOuter ? activeRailMat : dimWireMat);
        addTubeSegment(apparatusGroup, pBM, pBL, 0.042, isLeft || isOuter ? activeRailMat : dimWireMat);
        // Shared center branch
        addTubeSegment(apparatusGroup, pTM, pBM, 0.044, isLeft || isRight ? activeRailMat : dimWireMat);
        // Right perimeter segments
        addTubeSegment(apparatusGroup, pTM, pTR, 0.042, isRight || isOuter ? activeRailMat : dimWireMat);
        addTubeSegment(apparatusGroup, pTR, pBR, 0.042, isRight || isOuter ? activeRailMat : dimWireMat);
        addTubeSegment(apparatusGroup, pBR, pBM, 0.042, isRight || isOuter ? activeRailMat : dimWireMat);

        // Junction nodes A (top center) and B (bottom center)
        const juncMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.7,
        });
        const jA = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), juncMat);
        jA.position.copy(pTM);
        const jB = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), juncMat);
        jB.position.copy(pBM);
        apparatusGroup.add(jA, jB);

        const lblA = createLabelSprite(`Node A: ${ml.vTopJunctionV.toFixed(2)}V`, '#38bdf8', 'rgba(7,17,34,0.92)', 0.21);
        lblA.position.set(0, 0.56, zT - 0.52);
        apparatusGroup.add(lblA);

        // Components: Left ε1 & R1, Center R2, Right ε2 & R3
        apparatusGroup.add(buildBatteryCell(new THREE.Vector3(xL, 0, 0), p.emf1V, 'ε₁', '#fbbf24', true, 'z'));
        apparatusGroup.add(buildResistor3D(new THREE.Vector3(-1.28, 0, zT), p.r1Ohm, 'R₁', '#fb7185', 'x'));
        apparatusGroup.add(buildResistor3D(new THREE.Vector3(0, 0, 0.12), p.r2Ohm, 'R₂', '#a78bfa', 'z'));
        apparatusGroup.add(buildResistor3D(new THREE.Vector3(1.28, 0, zT), p.r3Ohm, 'R₃', '#34d399', 'x'));
        apparatusGroup.add(buildBatteryCell(new THREE.Vector3(xR, 0, 0), p.emf2V, 'ε₂', '#38bdf8', true, 'z'));

        const activeCorners = isLeft
          ? [pBL, pTL, pTM, pBM]
          : isRight
            ? [pBM, pTM, pTR, pBR]
            : [pBL, pTL, pTR, pBR];

        const m3CornerS = isLeft
          ? [0, stepMid(ml.walk, 'w1', 0.5, 0.3), stepMid(ml.walk, 'w2', 0.5, 0.6), stepMid(ml.walk, 'w3', 0.25, 0.88)]
          : isRight
            ? [0, stepMid(ml.walk, 'w1', 0.5, 0.3), stepMid(ml.walk, 'w2', 0.5, 0.6), stepMid(ml.walk, 'w3', 0.25, 0.88)]
            : [0, stepMid(ml.walk, 'w1', 0.5, 0.26), stepMid(ml.walk, 'w3', 0.5, 0.72), stepMid(ml.walk, 'w4', 0.2, 0.9)];

        buildPotentialElevationLandscape(
          apparatusGroup,
          activeCorners,
          m3CornerS,
          ml.walk,
          p.probePosition,
          p.testChargeC,
          p.showPotentialRibbon,
          false,
          0,
        );

        // Animated conventional branch currents
        if (Math.abs(ml.i1LeftUpA) > 0.02) {
          const s1 = Math.min(2.4, Math.max(0.3, Math.abs(ml.i1LeftUpA) * 0.65));
          carrierPaths.push(
            ml.i1LeftUpA > 0
              ? { start: pBL, end: pTL, speed: s1 }
              : { start: pTL, end: pBL, speed: s1 },
          );
          carrierPaths.push(
            ml.i1LeftUpA > 0
              ? { start: pTL, end: pTM, speed: s1 }
              : { start: pTM, end: pTL, speed: s1 },
          );
        }
        if (Math.abs(ml.i2CenterDownA) > 0.02) {
          const s2 = Math.min(2.4, Math.max(0.3, Math.abs(ml.i2CenterDownA) * 0.65));
          carrierPaths.push(
            ml.i2CenterDownA > 0
              ? { start: pTM, end: pBM, speed: s2 }
              : { start: pBM, end: pTM, speed: s2 },
          );
        }
        if (Math.abs(ml.i3RightUpA) > 0.02) {
          const s3 = Math.min(2.4, Math.max(0.3, Math.abs(ml.i3RightUpA) * 0.65));
          carrierPaths.push(
            ml.i3RightUpA > 0
              ? { start: pBR, end: pTR, speed: s3 }
              : { start: pTR, end: pBR, speed: s3 },
          );
          carrierPaths.push(
            ml.i3RightUpA > 0
              ? { start: pTR, end: pTM, speed: s3 }
              : { start: pTM, end: pTR, speed: s3 },
          );
        }
      }

      // ------------------------------------------------------------------
      // MODE 4: CONSERVATION OF ENERGY ΔU_E = qΔV & GROUND SHIFT
      // ------------------------------------------------------------------
      else {
        const en = r.energy;
        const corners = [
          new THREE.Vector3(xL, yW, zB),
          new THREE.Vector3(xL, yW, zT),
          new THREE.Vector3(xR, yW, zT),
          new THREE.Vector3(xR, yW, zB),
        ];
        for (let i = 0; i < 4; i++) {
          addTubeSegment(apparatusGroup, corners[i], corners[(i + 1) % 4], 0.042, wireMat);
        }

        apparatusGroup.add(buildBatteryCell(new THREE.Vector3(xL, 0, 0), p.emf1V, 'ε', '#fbbf24', true, 'z'));
        apparatusGroup.add(buildResistor3D(new THREE.Vector3(0, 0, zT), p.r1Ohm, 'R₁', '#fb7185', 'x'));
        apparatusGroup.add(buildResistor3D(new THREE.Vector3(0, 0, zB), p.r2Ohm, 'R₂', '#a78bfa', 'x'));

        const eBadge = createLabelSprite(
          `q = ${en.qC.toFixed(1)} C · +${en.uGainBatteryJ.toFixed(1)} J ${formatSignedJ(en.uLossR1J, 1)} ${formatSignedJ(en.uLossR2J, 1)} = 0 J`,
          '#34d399',
          'rgba(7, 17, 34, 0.94)',
          0.23,
        );
        eBadge.position.set(0, 0.35, 0);
        apparatusGroup.add(eBadge);

        const m4CornerS = [
          0,
          stepMid(en.walk, 'w1', 0.5, 0.32),
          stepMid(en.walk, 'w2', 0.25, 0.6),
          stepMid(en.walk, 'w2', 0.85, 0.7),
        ];

        buildPotentialElevationLandscape(
          apparatusGroup,
          corners,
          m4CornerS,
          en.walk,
          p.probePosition,
          en.qC,
          p.showPotentialRibbon,
          true,
          en.vRefV,
        );

        const spd = Math.min(2.4, Math.max(0.35, en.currentA * 0.7));
        for (let i = 0; i < 4; i++) {
          carrierPaths.push({ start: corners[i], end: corners[(i + 1) % 4], speed: spd });
        }
      }

      frameNeeded = true;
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
    let simTime = 0;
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

      const { params: p, viewMode: vm } = stateRef.current;
      if (p.isPlaying) {
        simTime += dt;
        frameNeeded = true;
      }

      if (frameNeeded) {
        frameNeeded = false;

        // Update animated charge carrier instances
        if (p.showChargeFlow && carrierPaths.length > 0) {
          let idx = 0;
          const perPath = Math.max(4, Math.floor(MAX_CARRIERS / carrierPaths.length));
          for (const path of carrierPaths) {
            _vA.copy(path.start);
            _vB.copy(path.end);
            for (let k = 0; k < perPath && idx < MAX_CARRIERS; k++) {
              const u = (((k / perPath) + simTime * path.speed * 0.24) % 1 + 1) % 1;
              _vPos.lerpVectors(_vA, _vB, u);
              _dummy.position.copy(_vPos);
              _dummy.scale.setScalar(1);
              _dummy.updateMatrix();
              carrierMesh.setMatrixAt(idx++, _dummy.matrix);
            }
          }
          carrierMesh.count = idx;
          carrierMesh.instanceMatrix.needsUpdate = true;
        } else {
          carrierMesh.count = 0;
        }

        if (vm === '3d') {
          controls.update();
          renderer.render(scene, perspCam);
        } else {
          renderer.render(scene, orthoCam);
        }
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(rafId);
      window.removeEventListener('resize', onResize);
      unregisterSceneCamera();
      controls.dispose();
      disposeGroup(apparatusGroup);
      carrierGeo.dispose();
      carrierMat.dispose();
      benchTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="loop-11-6-viewport"
      className="fixed inset-0 w-full h-full select-none"
      aria-label="Interactive 3D Kirchhoff's Loop Rule Potential Elevation Viewport"
    />
  );
}
