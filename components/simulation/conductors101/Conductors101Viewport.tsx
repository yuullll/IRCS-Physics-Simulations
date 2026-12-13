'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Conductors101Evaluation,
  Conductors101Params,
  clamp101,
} from '@/lib/physics/conductors-10-1';

interface Conductors101ViewportProps {
  params: Conductors101Params;
  evaluation: Conductors101Evaluation;
  viewMode: '3d' | '2d';
}

const DECK_CX = -0.05;
const DECK_Y = 0.0;
const CENTER_Y = 1.48;

function makeLabelSprite(
  text: string,
  color: string,
  bgColor = 'rgba(5, 13, 30, 0.92)',
  borderColor = 'rgba(56, 189, 248, 0.45)',
  worldHeight = 0.24,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const fontSize = 36;
  const padX = 28;
  const heightPx = 90;

  const probeCtx = canvas.getContext('2d');
  let measuredW = 220;
  if (probeCtx) {
    probeCtx.font = `700 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    measuredW = Math.ceil(probeCtx.measureText(text).width);
  }
  const widthPx = Math.max(140, measuredW + padX * 2);
  canvas.width = widthPx;
  canvas.height = heightPx;

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, widthPx, heightPx);
    ctx.fillStyle = bgColor;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 4;
    const r = 16;
    ctx.beginPath();
    ctx.moveTo(r + 6, 6);
    ctx.lineTo(widthPx - r - 6, 6);
    ctx.quadraticCurveTo(widthPx - 6, 6, widthPx - 6, r + 6);
    ctx.lineTo(widthPx - 6, heightPx - r - 6);
    ctx.quadraticCurveTo(widthPx - 6, heightPx - 6, widthPx - r - 6, heightPx - 6);
    ctx.lineTo(r + 6, heightPx - 6);
    ctx.quadraticCurveTo(6, heightPx - 6, 6, heightPx - r - 6);
    ctx.lineTo(6, r + 6);
    ctx.quadraticCurveTo(6, 6, r + 6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, widthPx / 2, heightPx / 2 + 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  const aspect = widthPx / heightPx;
  sprite.scale.set(worldHeight * aspect, worldHeight, 1);
  sprite.renderOrder = 25;
  return sprite;
}

function makeBrushedDeckTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#071226';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 1.5;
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
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(512, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(256, 0);
    ctx.lineTo(256, 512);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function makeVectorArrow(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  colorHex: number,
  shaftRadius = 0.026,
): THREE.Group {
  const group = new THREE.Group();
  const safeLen = Math.max(0.14, length);
  const headLen = Math.min(0.22, safeLen * 0.42);
  const shaftLen = Math.max(0.05, safeLen - headLen);

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.48,
    roughness: 0.28,
    metalness: 0.22,
  });

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(shaftRadius, shaftRadius, shaftLen, 10),
    mat,
  );
  shaft.position.y = shaftLen / 2;
  group.add(shaft);

  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(shaftRadius * 2.5, headLen, 12),
    mat,
  );
  cone.position.y = shaftLen + headLen / 2;
  group.add(cone);

  const unit = dir.clone().normalize();
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
  group.position.copy(origin);
  return group;
}

/** Composite insulated ceramic dielectric stand grounded flush on deck */
function makeInsulatingStand(x: number, topY: number, z = 0, radius = 0.26): THREE.Group {
  const group = new THREE.Group();
  const h = Math.max(0.2, topY - DECK_Y);

  // Heavy anodized steel footplate
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.12, radius * 1.24, 0.1, 20),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.52, metalness: 0.55 }),
  );
  base.position.set(0, 0.05, 0);
  group.add(base);

  // Ribbed ceramic insulator column
  const ceramicMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.72,
    metalness: 0.06,
  });
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.36, radius * 0.44, h - 0.14, 16),
    ceramicMat,
  );
  stem.position.set(0, 0.08 + (h - 0.14) / 2, 0);
  group.add(stem);

  // Insulator skirt rings
  for (let i = 1; i <= 2; i++) {
    const skirt = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.48, 0.028, 10, 20),
      ceramicMat,
    );
    skirt.rotation.x = Math.PI / 2;
    skirt.position.set(0, 0.12 + (i / 3) * (h - 0.2), 0);
    group.add(skirt);
  }

  // Brass saddle collar cradling conductor
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.52, radius * 0.42, 0.08, 16),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.32, metalness: 0.72 }),
  );
  collar.position.set(0, h - 0.04, 0);
  group.add(collar);

  // Contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 1.4, 20),
    new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.48, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.015, 0);
  group.add(shadow);

  group.position.set(x, DECK_Y, z);
  return group;
}

/** Crisp glowing + or - charge carrier bead */
function makeChargeBead(isPositive: boolean, radius = 0.062): THREE.Group {
  const g = new THREE.Group();
  const color = isPositive ? 0xf43f5e : 0x38bdf8;
  const bead = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 12, 12),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.65,
      roughness: 0.24,
      metalness: 0.18,
    }),
  );
  g.add(bead);

  const barMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.15, radius * 0.28, radius * 0.28), barMat);
  hBar.position.z = radius * 0.88;
  g.add(hBar);

  if (isPositive) {
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.28, radius * 1.15, radius * 0.28), barMat);
    vBar.position.z = radius * 0.88;
    g.add(vBar);
  }
  return g;
}

/** Composite external field capacitor plate */
function makeExternalPlate(xPos: number, isPositive: boolean, label: string): THREE.Group {
  const g = new THREE.Group();
  const accent = isPositive ? 0xf43f5e : 0x38bdf8;
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 2.1, 1.95),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.34, metalness: 0.72 }),
  );
  plate.position.set(0, CENTER_Y, 0);
  g.add(plate);

  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.06, 2.02),
    new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.55, roughness: 0.3 }),
  );
  trim.position.set(0, CENTER_Y + 1.07, 0);
  g.add(trim);

  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72, metalness: 0.08 });
  for (const zOff of [-0.65, 0.65]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.44, 12), ceramicMat);
    post.position.set(0, 0.22, zOff);
    g.add(post);
  }

  const badge = makeLabelSprite(
    label,
    '#f8fafc',
    isPositive ? 'rgba(136, 19, 55, 0.92)' : 'rgba(7, 89, 133, 0.92)',
    isPositive ? 'rgba(251, 113, 133, 0.65)' : 'rgba(56, 189, 248, 0.65)',
    0.23,
  );
  badge.position.set(0, CENTER_Y + 1.38, 0);
  g.add(badge);

  g.position.set(xPos, DECK_Y, 0);
  return g;
}

/** Movable dielectric probe rod with tip & live badge */
function makeProbeAssembly(xPos: number, yPos: number, zPos: number, text: string, regionColor: string): THREE.Group {
  const g = new THREE.Group();
  const tip = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 16, 16),
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 0.75,
      roughness: 0.22,
    }),
  );
  g.add(tip);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.015, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0x6ee7b7 }),
  );
  g.add(ring);

  // Vertical insulated probe wand anchored down to deck
  const wandH = Math.max(0.25, yPos - DECK_Y);
  const wand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.026, wandH, 10),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.4 }),
  );
  wand.position.set(0, -wandH / 2, 0);
  g.add(wand);

  const foot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.12, 0.05, 14),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.5 }),
  );
  foot.position.set(0, -wandH + 0.025, 0);
  g.add(foot);

  const badge = makeLabelSprite(
    text,
    regionColor,
    'rgba(5, 13, 30, 0.94)',
    'rgba(16, 185, 129, 0.65)',
    0.22,
  );
  badge.position.set(0, -0.36, 0.26);
  g.add(badge);

  g.position.set(xPos, yPos, zPos);
  return g;
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse(obj => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = (mesh as unknown as { material?: THREE.Material | THREE.Material[] }).material;
    if (Array.isArray(mat)) {
      mat.forEach(m => {
        const map = (m as THREE.SpriteMaterial).map;
        if (map) map.dispose();
        m.dispose();
      });
    } else if (mat) {
      const map = (mat as THREE.SpriteMaterial).map;
      if (map) map.dispose();
      mat.dispose();
    }
  });
}

/** Asymmetric pear/teardrop surface radius profile for Mode 2 (tNorm 0 = rounded blunt dome, 1 = sharp tip) */
function pearProfileRadius(tNorm: number, sharpness: number): number {
  const u = clamp101(tNorm, 0, 1);
  // True vertical-tangent hemispherical dome on left (u -> 0), tapering smoothly to tight tip on right (u -> 1)
  const dome = 2 * Math.sqrt(Math.max(0, u * (1 - u)));
  const taperExp = 0.55 + (sharpness - 1.5) * 0.22;
  const taper = Math.pow(Math.max(0.08, 1 - 0.72 * Math.pow(u, 1.15)), taperExp);
  return Math.max(0.005, 0.84 * dome * taper);
}

export const Conductors101Viewport: React.FC<Conductors101ViewportProps> = ({
  params,
  evaluation,
  viewMode,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const paramsRef = useRef<Conductors101Params>(params);
  const evalRef = useRef<Conductors101Evaluation>(evaluation);
  const viewModeRef = useRef<'3d' | '2d'>(viewMode);
  const rebuildFnRef = useRef<(() => void) | null>(null);
  const updateCameraFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    paramsRef.current = params;
    evalRef.current = evaluation;
    viewModeRef.current = viewMode;
    rebuildFnRef.current?.();
  }, [params, evaluation, viewMode]);

  useEffect(() => {
    updateCameraFnRef.current?.();
  }, [viewMode, params.mode, params.curvSubMode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 1280;
    const height = container.clientHeight || 800;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040914);
    scene.fog = new THREE.FogExp2(0x040914, 0.02);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
    camera.position.set(DECK_CX, 3.25, 10.65);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const gl = renderer.getContext();
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugExt ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software|basic render/i.test(rendererStr);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    // 3-point warm/cool studio laboratory lighting
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.98);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.65);
    keyLight.position.set(5.5, 9.5, 6.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rimLight.position.set(-6.0, 5.0, -5.0);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.2;
    controls.maxDistance = 18.0;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(DECK_CX, 1.38, 0);

    // Persistent laboratory optical deck centered cleanly between left/right panels
    const deckGroup = new THREE.Group();
    const deckTex = makeBrushedDeckTexture();
    const deckPlate = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.16, 3.2),
      new THREE.MeshStandardMaterial({
        map: deckTex,
        color: 0xffffff,
        roughness: 0.62,
        metalness: 0.22,
      }),
    );
    deckPlate.position.set(DECK_CX, DECK_Y - 0.08, 0);
    deckPlate.receiveShadow = true;
    deckGroup.add(deckPlate);

    const deckFrame = new THREE.Mesh(
      new THREE.BoxGeometry(5.72, 0.06, 3.32),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.38,
        roughness: 0.35,
        metalness: 0.45,
      }),
    );
    deckFrame.position.set(DECK_CX, DECK_Y - 0.17, 0);
    deckGroup.add(deckFrame);
    scene.add(deckGroup);

    const dynamicRoot = new THREE.Group();
    scene.add(dynamicRoot);

    let rafId = 0;
    let needsRender = true;
    const requestRender = () => {
      needsRender = true;
      if (!rafId) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const renderFrame = () => {
      rafId = 0;
      const moved = controls.update();
      if (needsRender || moved) {
        needsRender = false;
        renderer.render(scene, camera);
      }
      if (moved) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    controls.addEventListener('change', requestRender);

    const applyCameraPreset = () => {
      const vm = viewModeRef.current;
      const mode = paramsRef.current.mode;
      if (vm === '2d') {
        // Clean front orthographic-style cross-section view (ideal for cutaways, E⊥, & Faraday shells)
        camera.position.set(DECK_CX, CENTER_Y, 10.25);
        controls.target.set(DECK_CX, CENTER_Y, 0);
      } else {
        if (mode === 'external_polarization') {
          camera.position.set(DECK_CX, 3.15, 11.2);
          controls.target.set(DECK_CX, 1.42, 0);
        } else if (mode === 'curvature_density') {
          camera.position.set(DECK_CX, 3.05, 10.95);
          controls.target.set(DECK_CX, 1.42, 0);
        } else {
          camera.position.set(DECK_CX, 3.15, 10.65);
          controls.target.set(DECK_CX, 1.42, 0);
        }
      }
      controls.update();
      requestRender();
    };
    updateCameraFnRef.current = applyCameraPreset;

    const rebuildScene = () => {
      while (dynamicRoot.children.length > 0) {
        const child = dynamicRoot.children[0];
        dynamicRoot.remove(child);
        disposeObjectTree(child);
      }

      const p = paramsRef.current;
      const ev = evalRef.current;

      const metalMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.22,
        metalness: 0.86,
        side: THREE.DoubleSide,
      });

      const interiorBulkMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.72,
        metalness: 0.28,
        side: THREE.DoubleSide,
      });

      // ================================================================
      // MODE 1: SURFACE EQUILIBRIUM & RELAXATION (10.1.A.1–5)
      // ================================================================
      if (p.mode === 'equilibrium_relaxation') {
        const eq = ev.equilibrium;
        const visR = eq.radiusM * 1.05;
        const cx = DECK_CX - 0.15;

        // Insulating ceramic stand
        dynamicRoot.add(makeInsulatingStand(cx, CENTER_Y - visR + 0.04, 0, 0.28));

        // Main conducting sphere (front cutaway hemisphere exposes E_in = 0 interior!)
        if (p.eqCutaway) {
          const backShell = new THREE.Mesh(
            new THREE.SphereGeometry(visR, 36, 24, Math.PI, Math.PI),
            metalMat,
          );
          backShell.position.set(cx, CENTER_Y, 0);
          dynamicRoot.add(backShell);

          // Cross-section flat disc showing solid metal interior bulk
          const cutFace = new THREE.Mesh(new THREE.CircleGeometry(visR - 0.015, 36), interiorBulkMat);
          cutFace.position.set(cx, CENTER_Y, 0.005);
          dynamicRoot.add(cutFace);

          // Metallic rim ring highlighting outer surface boundary
          const rimRing = new THREE.Mesh(
            new THREE.TorusGeometry(visR, 0.032, 12, 48),
            new THREE.MeshStandardMaterial({
              color: eq.chargeMicroC >= 0 ? 0xf43f5e : 0x38bdf8,
              emissive: eq.chargeMicroC >= 0 ? 0xe11d48 : 0x0284c7,
              emissiveIntensity: 0.45,
              roughness: 0.25,
              metalness: 0.6,
            }),
          );
          rimRing.position.set(cx, CENTER_Y, 0.01);
          dynamicRoot.add(rimRing);

          // Interior status badge right inside cutaway
          const inBadge = makeLabelSprite(
            eq.isEquilibrium
              ? `E_in = 0 · V = ${eq.surfacePotentialKV >= 0 ? '+' : ''}${eq.surfacePotentialKV.toFixed(1)} kV`
              : `Relaxing ${(eq.relaxationFrac * 100).toFixed(0)}% (τ ~ 10⁻¹⁸ s)`,
            eq.isEquilibrium ? '#6ee7b7' : '#fde68a',
            'rgba(5, 13, 30, 0.90)',
            eq.isEquilibrium ? 'rgba(16, 185, 129, 0.55)' : 'rgba(251, 191, 36, 0.6)',
            0.22,
          );
          inBadge.position.set(cx, CENTER_Y + 0.05, 0.24);
          dynamicRoot.add(inBadge);
        } else {
          const fullSphere = new THREE.Mesh(new THREE.SphereGeometry(visR, 36, 24), metalMat);
          fullSphere.position.set(cx, CENTER_Y, 0);
          dynamicRoot.add(fullSphere);
        }

        // Excess charge carriers migrating from interior to surface during relaxation
        if (p.showChargeCarriers && Math.abs(eq.chargeMicroC) > 0.1) {
          const isPos = eq.chargeMicroC > 0;
          const count = Math.max(8, Math.min(20, Math.round(Math.abs(eq.chargeMicroC) * 2.2)));
          // Radial distance scales smoothly from 0.24*visR (0% relaxation) to visR + 0.04 (100% equilibrium)
          const rCarrierFrac = 0.24 + 0.76 * Math.pow(eq.relaxationFrac, 0.72);
          for (let i = 0; i < count; i++) {
            const theta = (i / count) * Math.PI * 2;
            const ringScale = i % 2 === 0 ? 1.0 : 0.78 + 0.22 * eq.relaxationFrac;
            const rr = visR * Math.min(1.03, rCarrierFrac * ringScale);
            const bead = makeChargeBead(isPos, 0.062);
            bead.position.set(
              cx + Math.cos(theta) * rr,
              CENTER_Y + Math.sin(theta) * rr,
              p.eqCutaway ? 0.08 : Math.sin(i * 1.7) * 0.25 + 0.15,
            );
            dynamicRoot.add(bead);
          }
        }

        // Perpendicular surface electric field vectors E ⊥ surface (10.1.A.5)
        if (p.showFieldVectors && Math.abs(eq.chargeMicroC) > 0.15) {
          const isPos = eq.chargeMicroC > 0;
          const arrowLen = clamp101(0.32 + eq.surfaceFieldKVPerM * 0.006, 0.36, 0.92);
          const nArrows = 10;
          for (let i = 0; i < nArrows; i++) {
            const ang = (i / nArrows) * Math.PI * 2;
            // Skip bottom vertical arrow where ceramic stand meets sphere
            if (Math.abs(ang - (3 * Math.PI) / 2) < 0.38) continue;
            const dir = new THREE.Vector3(Math.cos(ang), Math.sin(ang), 0);
            const start = new THREE.Vector3(
              cx + dir.x * (visR + 0.08),
              CENTER_Y + dir.y * (visR + 0.08),
              0,
            );
            const arrowOrigin = isPos ? start : start.clone().addScaledVector(dir, arrowLen);
            const arrowDir = isPos ? dir : dir.clone().negate();
            dynamicRoot.add(makeVectorArrow(arrowOrigin, arrowDir, arrowLen, 0x38bdf8, 0.022));
          }
        }

        // Equipotential shells outside conductor
        if (p.showEquipotentials && Math.abs(eq.chargeMicroC) > 0.15) {
          const ringColor = eq.chargeMicroC >= 0 ? 0xf59e0b : 0x38bdf8;
          for (const mult of [1.28, 1.65, 2.05]) {
            const iso = new THREE.Mesh(
              new THREE.TorusGeometry(visR * mult, 0.011, 8, 48),
              new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.34 }),
            );
            iso.position.set(cx, CENTER_Y, -0.02);
            dynamicRoot.add(iso);
          }
        }

        // Optional Gaussian Sphere at probe radius r
        const probeVisR = eq.probeRM * 1.05;
        if (p.showGaussianShell && probeVisR > 0.08) {
          const gRing = new THREE.Mesh(
            new THREE.TorusGeometry(probeVisR, 0.018, 10, 48),
            new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.72 }),
          );
          gRing.position.set(cx, CENTER_Y, 0.04);
          dynamicRoot.add(gRing);
        }

        // Movable 3D Field & Potential Probe along +x
        const probeX = cx + probeVisR;
        dynamicRoot.add(
          makeProbeAssembly(
            probeX,
            CENTER_Y,
            0.12,
            `r=${eq.probeRM.toFixed(2)}m · E=${Math.abs(eq.probeEKVPerM).toFixed(1)} kV/m`,
            eq.probeRegion === 'interior' ? '#6ee7b7' : '#fde68a',
          ),
        );

        // Top summary badge
        const topBadge = makeLabelSprite(
          `Q = ${eq.chargeMicroC >= 0 ? '+' : ''}${eq.chargeMicroC.toFixed(1)} μC · E(R⁺) = σ/ε₀ = ${eq.surfaceFieldKVPerM.toFixed(1)} kV/m`,
          '#f8fafc',
          'rgba(7, 19, 42, 0.94)',
          'rgba(56, 189, 248, 0.5)',
          0.23,
        );
        topBadge.position.set(cx, CENTER_Y + visR + 1.06, 0);
        dynamicRoot.add(topBadge);
      }

      // ================================================================
      // MODE 2: SHARP POINTS & CONNECTED SPHERES (10.1.A.3.iii, 2.C)
      // ================================================================
      else if (p.mode === 'curvature_density') {
        const curv = ev.curvature;
        const isPos = curv.totalQMicroC >= 0;

        if (p.curvSubMode === 'pear_conductor') {
          const cx = DECK_CX;
          const lengthVis = 2.6;
          const xStart = cx - lengthVis * 0.52;

          // Build smooth cosine-spaced LatheGeometry pear along +X axis (true blunt dome on left, sharp tip on right)
          const lathePts: THREE.Vector2[] = [];
          const steps = 48;
          for (let i = 0; i <= steps; i++) {
            const t = 0.5 * (1 - Math.cos((i / steps) * Math.PI));
            const r = i === 0 || i === steps ? 0.002 : pearProfileRadius(t, p.curvSharpness);
            const yLocal = (t - 0.5) * lengthVis;
            lathePts.push(new THREE.Vector2(r, yLocal));
          }
          const pearGeo = new THREE.LatheGeometry(lathePts, 40);
          const pearMesh = new THREE.Mesh(pearGeo, metalMat);
          // Rotate so lathe +Y axis aligns with +X (blunt on left, sharp tip on right!)
          pearMesh.rotation.z = -Math.PI / 2;
          pearMesh.position.set(cx, CENTER_Y, 0);
          dynamicRoot.add(pearMesh);

          // Ceramic stand supporting blunt belly of pear
          const bellyR = pearProfileRadius(0.32, p.curvSharpness);
          dynamicRoot.add(makeInsulatingStand(cx - 0.42, CENTER_Y - bellyR + 0.05, 0, 0.25));

          // Nonuniform charge carriers tightly crowded at sharp right tip!
          if (p.showChargeCarriers && Math.abs(curv.totalQMicroC) > 0.1) {
            // Place charges using inverse-curvature spacing: more near t -> 1
            const tPositions = [0.06, 0.22, 0.40, 0.56, 0.69, 0.79, 0.86, 0.92, 0.96, 0.99];
            tPositions.forEach((t, idx) => {
              const rLocal = pearProfileRadius(t, p.curvSharpness);
              const px = xStart + t * lengthVis;
              const ringCount = t > 0.85 ? 2 : 2;
              for (let s = -1; s <= 1; s += 2) {
                if (t > 0.97 && s === -1) continue;
                const bead = makeChargeBead(isPos, 0.056);
                bead.position.set(px, CENTER_Y + s * (rLocal + 0.045), idx % 2 === 0 ? 0.12 : -0.05);
                dynamicRoot.add(bead);
              }
              if (ringCount === 2 && t > 0.88) {
                const tipBead = makeChargeBead(isPos, 0.056);
                tipBead.position.set(px + 0.06, CENTER_Y, 0.14);
                dynamicRoot.add(tipBead);
              }
            });
          }

          // Perpendicular surface E arrows: SHORT on blunt left, LONG at sharp right tip!
          if (p.showFieldVectors && Math.abs(curv.totalQMicroC) > 0.15) {
            const sampleTs = [0.14, 0.34, 0.56, 0.78, 0.93];
            const dt = 0.015;
            sampleTs.forEach(t => {
              const r0 = pearProfileRadius(t, p.curvSharpness);
              const rPlus = pearProfileRadius(Math.min(1, t + dt), p.curvSharpness);
              const rMinus = pearProfileRadius(Math.max(0, t - dt), p.curvSharpness);
              const drdx = (rPlus - rMinus) / (2 * dt * lengthVis);
              const px = xStart + t * lengthVis;
              // Local field scales strongly toward tip
              const localFactor = 1 + (p.curvSharpness - 1) * Math.pow(t, 1.85);
              const arrowLen = clamp101(0.28 + localFactor * 0.18, 0.3, 1.05);

              for (const signY of [1, -1]) {
                // Skip bottom arrow right over stand
                if (signY === -1 && t < 0.42) continue;
                // Outward surface normal for y = signY * r(x): (-signY * dr/dx, signY) normalized
                const normal = new THREE.Vector3(-drdx, signY, 0).normalize();
                const start = new THREE.Vector3(px + normal.x * 0.06, CENTER_Y + signY * r0 + normal.y * 0.06, 0);
                const origin = isPos ? start : start.clone().addScaledVector(normal, arrowLen);
                const dir = isPos ? normal : normal.clone().negate();
                dynamicRoot.add(makeVectorArrow(origin, dir, arrowLen, 0x38bdf8, 0.022));
              }
            });
            // Dominant axial tip arrow right off the sharp apex
            const apexX = xStart + lengthVis + 0.06;
            const tipLen = clamp101(0.55 + p.curvSharpness * 0.14, 0.65, 1.25);
            const tipDir = new THREE.Vector3(isPos ? 1 : -1, 0, 0);
            const tipOrigin = new THREE.Vector3(isPos ? apexX : apexX + tipLen, CENTER_Y, 0);
            dynamicRoot.add(makeVectorArrow(tipOrigin, tipDir, tipLen, 0xf59e0b, 0.028));
          }

          // Equipotential contour hugging the pear conductor
          if (p.showEquipotentials) {
            const isoPts: THREE.Vector3[] = [];
            for (let i = 0; i <= 48; i++) {
              const ang = (i / 48) * Math.PI * 2;
              const rx = lengthVis * 0.66;
              const ry = 1.18;
              isoPts.push(new THREE.Vector3(cx + Math.cos(ang) * rx, CENTER_Y + Math.sin(ang) * ry, -0.05));
            }
            const isoCurve = new THREE.CatmullRomCurve3(isoPts, true);
            const isoTube = new THREE.Mesh(
              new THREE.TubeGeometry(isoCurve, 64, 0.012, 8, true),
              new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.4 }),
            );
            dynamicRoot.add(isoTube);
          }

          // Crisp comparison badges: Blunt End vs Sharp Tip + Constant Potential
          const bluntBadge = makeLabelSprite(
            `Blunt: |σ|=${Math.abs(curv.bluntSigmaMicroCPerM2).toFixed(2)} μC/m²`,
            '#bae6fd',
            'rgba(7, 19, 42, 0.94)',
            'rgba(56, 189, 248, 0.5)',
            0.22,
          );
          bluntBadge.position.set(cx - 1.35, CENTER_Y + 1.26, 0.1);
          dynamicRoot.add(bluntBadge);

          const tipBadge = makeLabelSprite(
            `Sharp Tip: ${curv.sigmaRatioTipToBlunt.toFixed(1)}× denser (E=${curv.tipEKVPerM.toFixed(0)} kV/m)`,
            '#fde68a',
            'rgba(120, 53, 15, 0.92)',
            'rgba(251, 191, 36, 0.65)',
            0.22,
          );
          tipBadge.position.set(cx + 1.18, CENTER_Y + 1.26, 0.1);
          dynamicRoot.add(tipBadge);

          const equipBadge = makeLabelSprite(
            `Equipotential Conductor: V_tip = V_blunt = ${curv.pearPotentialKV >= 0 ? '+' : ''}${curv.pearPotentialKV.toFixed(1)} kV`,
            '#6ee7b7',
            'rgba(5, 13, 30, 0.94)',
            'rgba(16, 185, 129, 0.55)',
            0.21,
          );
          equipBadge.position.set(cx, 0.36, 0.9);
          dynamicRoot.add(equipBadge);
        } else {
          // SUB-MODE B: TWO CONNECTED SPHERES (R1, R2) VIA THIN CONDUCTING WIRE
          const x1 = DECK_CX - 1.45;
          const x2 = DECK_CX + 1.35;
          const r1Vis = clamp101(curv.r1M * 0.95, 0.28, 0.9);
          const r2Vis = clamp101(curv.r2M * 0.95, 0.28, 0.9);

          dynamicRoot.add(makeInsulatingStand(x1, CENTER_Y - r1Vis + 0.03, 0, 0.22));
          dynamicRoot.add(makeInsulatingStand(x2, CENTER_Y - r2Vis + 0.03, 0, 0.24));

          const s1 = new THREE.Mesh(new THREE.SphereGeometry(r1Vis, 32, 24), metalMat);
          s1.position.set(x1, CENTER_Y, 0);
          dynamicRoot.add(s1);

          const s2 = new THREE.Mesh(new THREE.SphereGeometry(r2Vis, 32, 24), metalMat);
          s2.position.set(x2, CENTER_Y, 0);
          dynamicRoot.add(s2);

          // Connecting copper wire (solid arch when connected, open switch gap when disconnected)
          if (curv.wireConnected) {
            const wireCurve = new THREE.CatmullRomCurve3([
              new THREE.Vector3(x1 + r1Vis - 0.02, CENTER_Y, 0),
              new THREE.Vector3((x1 + x2) / 2, CENTER_Y + 0.24, 0),
              new THREE.Vector3(x2 - r2Vis + 0.02, CENTER_Y, 0),
            ]);
            const wire = new THREE.Mesh(
              new THREE.TubeGeometry(wireCurve, 28, 0.026, 10, false),
              new THREE.MeshStandardMaterial({
                color: 0xf59e0b,
                emissive: 0xd97706,
                emissiveIntensity: 0.4,
                roughness: 0.26,
                metalness: 0.8,
              }),
            );
            dynamicRoot.add(wire);
          }

          // Charge beads & normal E arrows around each sphere
          const spheres = [
            { x: x1, r: r1Vis, q: curv.q1MicroC, e: curv.e1KVPerM, v: curv.v1KV, label: 'R₁' },
            { x: x2, r: r2Vis, q: curv.q2MicroC, e: curv.e2KVPerM, v: curv.v2KV, label: 'R₂' },
          ];
          spheres.forEach(sp => {
            if (p.showChargeCarriers && Math.abs(sp.q) > 0.1) {
              const nBeads = clamp101(Math.round(Math.abs(sp.q) * 2.2), 5, 14);
              for (let i = 0; i < nBeads; i++) {
                const ang = (i / nBeads) * Math.PI * 2;
                const bead = makeChargeBead(sp.q >= 0, 0.052);
                bead.position.set(sp.x + Math.cos(ang) * (sp.r + 0.04), CENTER_Y + Math.sin(ang) * (sp.r + 0.04), 0.14);
                dynamicRoot.add(bead);
              }
            }
            if (p.showFieldVectors && sp.e > 0.5) {
              const len = clamp101(0.24 + sp.e * 0.0028, 0.28, 0.85);
              for (let i = 0; i < 8; i++) {
                const ang = (i / 8) * Math.PI * 2;
                if (Math.abs(ang - (3 * Math.PI) / 2) < 0.45) continue;
                const dir = new THREE.Vector3(Math.cos(ang), Math.sin(ang), 0);
                const start = new THREE.Vector3(sp.x + dir.x * (sp.r + 0.07), CENTER_Y + dir.y * (sp.r + 0.07), 0);
                const origin = sp.q >= 0 ? start : start.clone().addScaledVector(dir, len);
                const aDir = sp.q >= 0 ? dir : dir.clone().negate();
                dynamicRoot.add(makeVectorArrow(origin, aDir, len, 0x38bdf8, 0.02));
              }
            }
            const tag = makeLabelSprite(
              `${sp.label}: q=${sp.q >= 0 ? '+' : ''}${sp.q.toFixed(1)}μC · V=${sp.v.toFixed(0)}kV`,
              '#f8fafc',
              'rgba(7, 19, 42, 0.94)',
              'rgba(56, 189, 248, 0.55)',
              0.22,
            );
            tag.position.set(sp.x, CENTER_Y + sp.r + 0.65, 0.1);
            dynamicRoot.add(tag);
          });

          const wireBadge = makeLabelSprite(
            curv.wireConnected
              ? `Wire Connected: V₁ = V₂ · E₁/E₂ = ${curv.ratioE1ToE2.toFixed(2)}×`
              : `Wire Open: Isolated Spheres (V₁ ≠ V₂)`,
            curv.wireConnected ? '#6ee7b7' : '#fda4af',
            'rgba(5, 13, 30, 0.94)',
            curv.wireConnected ? 'rgba(16, 185, 129, 0.55)' : 'rgba(244, 63, 94, 0.6)',
            0.22,
          );
          wireBadge.position.set((x1 + x2) / 2, 0.36, 0.9);
          dynamicRoot.add(wireBadge);
        }
      }

      // ================================================================
      // MODE 3: POLARIZATION IN EXTERNAL FIELD (10.1.A.5, 10.1.A.6)
      // ================================================================
      else if (p.mode === 'external_polarization') {
        const pol = ev.polarization;
        const cx = DECK_CX;
        const plateSpan = 4.35;
        const xLeft = cx - plateSpan / 2;
        const xRight = cx + plateSpan / 2;
        const fieldRight = pol.eExtKVPerM >= 0;

        dynamicRoot.add(
          makeExternalPlate(xLeft, fieldRight, fieldRight ? '+ Plate (High V)' : '− Plate (Low V)'),
        );
        dynamicRoot.add(
          makeExternalPlate(xRight, !fieldRight, fieldRight ? '− Plate (Low V)' : '+ Plate (High V)'),
        );

        const bodyR = pol.radiusM * 0.95;
        dynamicRoot.add(makeInsulatingStand(cx, CENTER_Y - bodyR + 0.04, 0, 0.26));

        // Central conductor: cutaway sphere or metallic slab
        if (p.polarGeometry === 'sphere') {
          const backHalf = new THREE.Mesh(
            new THREE.SphereGeometry(bodyR, 36, 24, Math.PI, Math.PI),
            metalMat,
          );
          backHalf.position.set(cx, CENTER_Y, 0);
          dynamicRoot.add(backHalf);

          const cutDisc = new THREE.Mesh(new THREE.CircleGeometry(bodyR - 0.015, 36), interiorBulkMat);
          cutDisc.position.set(cx, CENTER_Y, 0.006);
          dynamicRoot.add(cutDisc);

          const rim = new THREE.Mesh(
            new THREE.TorusGeometry(bodyR, 0.028, 10, 44),
            new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.8 }),
          );
          rim.position.set(cx, CENTER_Y, 0.01);
          dynamicRoot.add(rim);
        } else {
          const slabW = bodyR * 1.48;
          const slabH = 1.65;
          const slab = new THREE.Mesh(
            new THREE.BoxGeometry(slabW, slabH, 0.72),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.45 }),
          );
          slab.position.set(cx, CENTER_Y, -0.22);
          dynamicRoot.add(slab);

          const frameMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.24, metalness: 0.82 });
          const leftFace = new THREE.Mesh(new THREE.BoxGeometry(0.06, slabH, 0.78), frameMat);
          leftFace.position.set(cx - slabW / 2, CENTER_Y, -0.2);
          dynamicRoot.add(leftFace);
          const rightFace = new THREE.Mesh(new THREE.BoxGeometry(0.06, slabH, 0.78), frameMat);
          rightFace.position.set(cx + slabW / 2, CENTER_Y, -0.2);
          dynamicRoot.add(rightFace);
        }

        // Induced surface charges on left & right faces (electrons shift opposite E_ext!)
        if (p.showChargeCarriers && (Math.abs(pol.eExtKVPerM) > 0.3 || Math.abs(pol.netQMicroC) > 0.1)) {
          const leftIsPos = pol.leftFaceSigmaMicroCPerM2 > 0;
          const rightIsPos = pol.rightFaceSigmaMicroCPerM2 > 0;
          const nSide = clamp101(Math.round(Math.abs(pol.eExtKVPerM) * 0.55) + 3, 4, 8);
          for (let i = 0; i < nSide; i++) {
            const frac = (i / Math.max(1, nSide - 1)) * 2 - 1; // -1..1
            const ang = frac * 1.05;
            if (p.polarGeometry === 'sphere') {
              if (Math.abs(pol.leftFaceSigmaMicroCPerM2) > 0.002) {
                const lb = makeChargeBead(leftIsPos, 0.056);
                lb.position.set(cx - Math.cos(ang) * (bodyR + 0.03), CENTER_Y + Math.sin(ang) * (bodyR + 0.03), 0.1);
                dynamicRoot.add(lb);
              }
              if (Math.abs(pol.rightFaceSigmaMicroCPerM2) > 0.002) {
                const rb = makeChargeBead(rightIsPos, 0.056);
                rb.position.set(cx + Math.cos(ang) * (bodyR + 0.03), CENTER_Y + Math.sin(ang) * (bodyR + 0.03), 0.1);
                dynamicRoot.add(rb);
              }
            } else {
              const halfW = bodyR * 0.74 + 0.06;
              const yy = CENTER_Y + frac * 0.65;
              if (Math.abs(pol.leftFaceSigmaMicroCPerM2) > 0.002) {
                const lb = makeChargeBead(leftIsPos, 0.056);
                lb.position.set(cx - halfW, yy, 0.15);
                dynamicRoot.add(lb);
              }
              if (Math.abs(pol.rightFaceSigmaMicroCPerM2) > 0.002) {
                const rb = makeChargeBead(rightIsPos, 0.056);
                rb.position.set(cx + halfW, yy, 0.15);
                dynamicRoot.add(rb);
              }
            }
          }
        }

        // External electric field lines terminating & leaving strictly perpendicular to conductor!
        if (p.showFieldVectors && Math.abs(pol.eExtKVPerM) > 0.3) {
          const dirSign = pol.eExtKVPerM >= 0 ? 1 : -1;
          const yOffsets = [-0.55, 0, 0.55];
          const halfSpanBody = p.polarGeometry === 'sphere' ? bodyR : bodyR * 0.74;
          yOffsets.forEach(yOff => {
            // Left gap arrows
            const edgeLeft =
              p.polarGeometry === 'sphere'
                ? cx - Math.sqrt(Math.max(0.05, bodyR * bodyR - yOff * yOff)) - 0.1
                : cx - halfSpanBody - 0.1;
            const lenL = Math.max(0.32, edgeLeft - (xLeft + 0.22));
            const originL = new THREE.Vector3(dirSign > 0 ? xLeft + 0.22 : edgeLeft, CENTER_Y + yOff, 0);
            dynamicRoot.add(makeVectorArrow(originL, new THREE.Vector3(dirSign, 0, 0), lenL, 0x38bdf8, 0.022));

            // Right gap arrows
            const edgeRight =
              p.polarGeometry === 'sphere'
                ? cx + Math.sqrt(Math.max(0.05, bodyR * bodyR - yOff * yOff)) + 0.1
                : cx + halfSpanBody + 0.1;
            const lenR = Math.max(0.32, xRight - 0.22 - edgeRight);
            const originR = new THREE.Vector3(dirSign > 0 ? edgeRight : xRight - 0.22, CENTER_Y + yOff, 0);
            dynamicRoot.add(makeVectorArrow(originR, new THREE.Vector3(dirSign, 0, 0), lenR, 0x38bdf8, 0.022));
          });
        }

        // Interior vector cancellation decomposition: E_ext (sky) + E_ind (rose) = 0!
        if (p.polarShowDecomp && Math.abs(pol.eExtKVPerM) > 0.3) {
          const dSign = pol.eExtKVPerM >= 0 ? 1 : -1;
          const vLen = clamp101(bodyR * 1.05, 0.55, 0.85);
          // Top arrow: E_ext
          dynamicRoot.add(
            makeVectorArrow(
              new THREE.Vector3(cx - dSign * (vLen / 2), CENTER_Y + 0.24, 0.16),
              new THREE.Vector3(dSign, 0, 0),
              vLen,
              0x38bdf8,
              0.024,
            ),
          );
          const extTag = makeLabelSprite(
            'E_ext',
            '#7dd3fc',
            'rgba(7, 19, 42, 0.88)',
            'rgba(56, 189, 248, 0.5)',
            0.165,
          );
          extTag.position.set(cx, CENTER_Y + 0.44, 0.2);
          dynamicRoot.add(extTag);

          // Bottom arrow: E_ind = -E_ext
          dynamicRoot.add(
            makeVectorArrow(
              new THREE.Vector3(cx + dSign * (vLen / 2), CENTER_Y - 0.18, 0.16),
              new THREE.Vector3(-dSign, 0, 0),
              vLen,
              0xf43f5e,
              0.024,
            ),
          );
          const indTag = makeLabelSprite(
            'E_ind = −E_ext',
            '#fda4af',
            'rgba(60, 10, 28, 0.88)',
            'rgba(244, 63, 94, 0.55)',
            0.165,
          );
          indTag.position.set(cx, CENTER_Y - 0.39, 0.2);
          dynamicRoot.add(indTag);
        }

        // Equipotential vertical sheets outside + equipotential label on conductor
        if (p.showEquipotentials) {
          for (const xFrac of [-0.36, 0.36]) {
            const sheet = new THREE.Mesh(
              new THREE.PlaneGeometry(1.5, 1.75),
              new THREE.MeshBasicMaterial({
                color: 0xf59e0b,
                transparent: true,
                opacity: 0.08,
                side: THREE.DoubleSide,
                depthWrite: false,
              }),
            );
            sheet.rotation.y = Math.PI / 2;
            sheet.position.set(cx + xFrac * plateSpan, CENTER_Y, 0);
            dynamicRoot.add(sheet);
          }
        }

        const cancelBadge = makeLabelSprite(
          `Inside: E_ext + E_ind = 0 · Equipotential V = ${pol.conductorPotentialKV >= 0 ? '+' : ''}${pol.conductorPotentialKV.toFixed(1)} kV`,
          '#6ee7b7',
          'rgba(5, 13, 30, 0.94)',
          'rgba(16, 185, 129, 0.55)',
          0.22,
        );
        cancelBadge.position.set(cx, CENTER_Y + bodyR + 0.62, 0.1);
        dynamicRoot.add(cancelBadge);
      }

      // ================================================================
      // MODE 4: FARADAY CAGE & HOLLOW SHELL SHIELDING (10.1.A.4, 10.1.A.7)
      // ================================================================
      else {
        const sh = ev.shielding;
        const cx = DECK_CX - 0.1;
        const rInVis = sh.innerRM * 1.05;
        const rOutVis = sh.outerRM * 1.05;

        dynamicRoot.add(makeInsulatingStand(cx, CENTER_Y - rOutVis + 0.04, 0, 0.28));

        // Cutaway hollow spherical conducting shell: outer back hemisphere + inner cavity hemisphere + annular metal face
        const outerHem = new THREE.Mesh(
          new THREE.SphereGeometry(rOutVis, 36, 24, Math.PI, Math.PI),
          metalMat,
        );
        outerHem.position.set(cx, CENTER_Y, 0);
        dynamicRoot.add(outerHem);

        const innerCavMat = new THREE.MeshStandardMaterial({
          color: 0x0b1730,
          roughness: 0.78,
          metalness: 0.2,
          side: THREE.BackSide,
        });
        const innerHem = new THREE.Mesh(
          new THREE.SphereGeometry(rInVis, 32, 20, Math.PI, Math.PI),
          innerCavMat,
        );
        innerHem.position.set(cx, CENTER_Y, 0);
        dynamicRoot.add(innerHem);

        // Flat annular metal wall cross-section (a <= r <= b) clearly showing solid metal bulk (E_metal = 0!)
        const wallRing = new THREE.Mesh(
          new THREE.RingGeometry(rInVis, rOutVis, 48),
          new THREE.MeshStandardMaterial({
            color: 0x334155,
            roughness: 0.42,
            metalness: 0.68,
            side: THREE.DoubleSide,
          }),
        );
        wallRing.position.set(cx, CENTER_Y, 0.008);
        dynamicRoot.add(wallRing);

        // Crisp inner & outer boundary rims
        const innerRim = new THREE.Mesh(
          new THREE.TorusGeometry(rInVis, 0.022, 10, 44),
          new THREE.MeshStandardMaterial({
            color: sh.qInnerWallMicroC < -0.05 ? 0x38bdf8 : sh.qInnerWallMicroC > 0.05 ? 0xf43f5e : 0x64748b,
            emissive: sh.qInnerWallMicroC < -0.05 ? 0x0284c7 : sh.qInnerWallMicroC > 0.05 ? 0xe11d48 : 0x000000,
            emissiveIntensity: 0.45,
          }),
        );
        innerRim.position.set(cx, CENTER_Y, 0.015);
        dynamicRoot.add(innerRim);

        const outerRim = new THREE.Mesh(
          new THREE.TorusGeometry(rOutVis, 0.026, 10, 48),
          new THREE.MeshStandardMaterial({
            color: sh.qOuterWallMicroC > 0.05 ? 0xf43f5e : sh.qOuterWallMicroC < -0.05 ? 0x38bdf8 : 0x94a3b8,
            emissive: sh.qOuterWallMicroC > 0.05 ? 0xe11d48 : sh.qOuterWallMicroC < -0.05 ? 0x0284c7 : 0x000000,
            emissiveIntensity: 0.45,
          }),
        );
        outerRim.position.set(cx, CENTER_Y, 0.015);
        dynamicRoot.add(outerRim);

        // Central cavity charge q_cav (if nonzero) + radial cavity field lines terminating on inner wall
        if (Math.abs(sh.cavityQMicroC) > 0.05) {
          const cavIsPos = sh.cavityQMicroC > 0;
          const cavSphere = makeChargeBead(cavIsPos, 0.14);
          cavSphere.position.set(cx, CENTER_Y, 0.08);
          dynamicRoot.add(cavSphere);

          if (p.showFieldVectors) {
            const cavLen = Math.max(0.16, rInVis - 0.24);
            for (let i = 0; i < 8; i++) {
              const ang = (i / 8) * Math.PI * 2;
              const dir = new THREE.Vector3(Math.cos(ang), Math.sin(ang), 0);
              const start = new THREE.Vector3(cx + dir.x * 0.17, CENTER_Y + dir.y * 0.17, 0.04);
              const origin = cavIsPos ? start : start.clone().addScaledVector(dir, cavLen);
              const aDir = cavIsPos ? dir : dir.clone().negate();
              dynamicRoot.add(makeVectorArrow(origin, aDir, cavLen, 0xf59e0b, 0.016));
            }
          }
        } else {
          // Empty Faraday cavity badge proving E_cav = 0!
          const cavSafe = makeLabelSprite(
            'Cavity Shielded: E = 0',
            '#6ee7b7',
            'rgba(6, 78, 59, 0.90)',
            'rgba(16, 185, 129, 0.65)',
            0.20,
          );
          cavSafe.position.set(cx, CENTER_Y, 0.22);
          dynamicRoot.add(cavSafe);
        }

        // Induced inner-wall charges q_inner = -q_cav
        if (p.showChargeCarriers && Math.abs(sh.qInnerWallMicroC) > 0.08) {
          const inPos = sh.qInnerWallMicroC > 0;
          const nIn = clamp101(Math.round(Math.abs(sh.qInnerWallMicroC) * 2.2), 6, 12);
          for (let i = 0; i < nIn; i++) {
            const ang = (i / nIn) * Math.PI * 2;
            const b = makeChargeBead(inPos, 0.048);
            b.position.set(cx + Math.cos(ang) * (rInVis + 0.025), CENTER_Y + Math.sin(ang) * (rInVis + 0.025), 0.08);
            dynamicRoot.add(b);
          }
        }

        // Outer-wall charges q_outer = Q_shell + q_cav (plus external polarization shift)
        if (p.showChargeCarriers && (Math.abs(sh.qOuterWallMicroC) > 0.08 || sh.extFieldKVPerM > 0.4)) {
          const nOut = 14;
          for (let i = 0; i < nOut; i++) {
            const ang = (i / nOut) * Math.PI * 2;
            const localDensity = sh.qOuterWallMicroC + sh.extFieldKVPerM * 0.45 * Math.cos(ang);
            if (Math.abs(localDensity) < 0.18) continue;
            const b = makeChargeBead(localDensity > 0, 0.054);
            b.position.set(cx + Math.cos(ang) * (rOutVis + 0.03), CENTER_Y + Math.sin(ang) * (rOutVis + 0.03), 0.08);
            dynamicRoot.add(b);
          }
        }

        // External electric field arrows approaching from left and leaving on right (blocked from cavity!)
        if (p.showFieldVectors && sh.extFieldKVPerM > 0.4) {
          const len = clamp101(0.42 + sh.extFieldKVPerM * 0.035, 0.48, 0.92);
          for (const yOff of [-0.62, 0, 0.62]) {
            dynamicRoot.add(
              makeVectorArrow(
                new THREE.Vector3(cx - rOutVis - 0.25 - len, CENTER_Y + yOff, 0),
                new THREE.Vector3(1, 0, 0),
                len,
                0x38bdf8,
                0.022,
              ),
            );
            dynamicRoot.add(
              makeVectorArrow(
                new THREE.Vector3(cx + rOutVis + 0.22, CENTER_Y + yOff, 0),
                new THREE.Vector3(1, 0, 0),
                len,
                0x38bdf8,
                0.022,
              ),
            );
          }
        }

        // Optional Gaussian surface at probe radius
        const probeVisR = sh.probeRM * 1.05;
        if (p.showGaussianShell) {
          const gRing = new THREE.Mesh(
            new THREE.TorusGeometry(probeVisR, 0.018, 10, 48),
            new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.78 }),
          );
          gRing.position.set(cx, CENTER_Y, 0.06);
          dynamicRoot.add(gRing);
        }

        // Movable 3D Probe along +x (can enter cavity, metal wall, or exterior!)
        dynamicRoot.add(
          makeProbeAssembly(
            cx + probeVisR,
            CENTER_Y,
            0.16,
            `${sh.probeRegion.toUpperCase()} r=${sh.probeRM.toFixed(2)}m · E=${Math.abs(sh.probeEKVPerM).toFixed(1)} kV/m`,
            sh.probeRegion === 'metal' || (sh.probeRegion === 'cavity' && Math.abs(sh.cavityQMicroC) < 0.05)
              ? '#6ee7b7'
              : '#fde68a',
          ),
        );

        // Top summary badge showing exact Gauss's Law induced charges
        const shellBadge = makeLabelSprite(
          `q_in = ${sh.qInnerWallMicroC >= 0 ? '+' : ''}${sh.qInnerWallMicroC.toFixed(1)} μC · q_out = ${sh.qOuterWallMicroC >= 0 ? '+' : ''}${sh.qOuterWallMicroC.toFixed(1)} μC · E_metal = 0`,
          '#f8fafc',
          'rgba(7, 19, 42, 0.94)',
          'rgba(56, 189, 248, 0.55)',
          0.22,
        );
        shellBadge.position.set(cx, CENTER_Y + rOutVis + 0.65, 0.1);
        dynamicRoot.add(shellBadge);
      }

      requestRender();
    };

    rebuildFnRef.current = rebuildScene;
    applyCameraPreset();
    rebuildScene();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    renderer.render(scene, camera);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 1280;
      const h = container.clientHeight || 800;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('change', requestRender);
      if (rafId) window.cancelAnimationFrame(rafId);
      unregisterSceneCamera();
      controls.dispose();
      disposeObjectTree(dynamicRoot);
      disposeObjectTree(deckGroup);
      deckTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      rebuildFnRef.current = null;
      updateCameraFnRef.current = null;
    };
  }, []);

  return <div ref={mountRef} data-testid="conductors101-viewport" className="w-full h-full" />;
};

export default Conductors101Viewport;
