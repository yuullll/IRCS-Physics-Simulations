'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Energy93Evaluation,
  Energy93Params,
  clamp93,
} from '@/lib/physics/electric-energy-conservation-9-3';

interface Energy93ViewportProps {
  params: Energy93Params;
  evaluation: Energy93Evaluation;
  viewMode: '3d' | '2d';
}

// Calibrated open-center viewport coordinates (generous clearance from left 304px & right 348px panels)
const DECK_CX = -0.68;
const DECK_Y = 0.0;
const PLINTH_XS: [number, number, number] = [1.58, 1.94, 2.30];
const ZERO_SHELF_Y = 1.24;

function makeLabelSprite(
  text: string,
  color: string,
  bgColor = 'rgba(5, 13, 30, 0.92)',
  borderColor = 'rgba(56, 189, 248, 0.45)',
  worldHeight = 0.26,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const fontSize = 36;
  const padX = 28;
  const heightPx = 92;

  // Measure exact rendered text width so labels NEVER clip at left/right edges
  const probeCtx = canvas.getContext('2d');
  let measuredW = 240;
  if (probeCtx) {
    probeCtx.font = `700 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    measuredW = Math.ceil(probeCtx.measureText(text).width);
  }
  const widthPx = Math.max(150, measuredW + padX * 2);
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
  sprite.renderOrder = 20;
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
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.30)';
    ctx.lineWidth = 2;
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
  tex.repeat.set(2, 1.4);
  return tex;
}

function makeVectorArrow(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  colorHex: number,
  radius = 0.036,
): THREE.Group {
  const group = new THREE.Group();
  const safeLen = Math.max(0.18, Math.min(1.65, length));
  const headLen = Math.min(0.24, safeLen * 0.38);
  const shaftLen = Math.max(0.06, safeLen - headLen);

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.2,
  });

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, shaftLen, 12),
    mat,
  );
  shaft.position.y = shaftLen / 2;
  group.add(shaft);

  const head = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 2.5, headLen, 14),
    mat,
  );
  head.position.y = shaftLen + headLen / 2;
  group.add(head);

  const unit = dir.clone().normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
  group.quaternion.copy(quat);
  group.position.copy(origin);
  return group;
}

function makeCompositeChargeSphere(
  radius: number,
  chargeSign: number,
  label: string,
  accentOverride?: number,
): THREE.Group {
  const group = new THREE.Group();
  const isPos = chargeSign > 0.001;
  const isNeg = chargeSign < -0.001;
  const coreColor =
    accentOverride ?? (isPos ? 0xf43f5e : isNeg ? 0x0ea5e9 : 0x94a3b8);

  // 1. Primary silhouette: glossy ionized core sphere
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 24, 20),
    new THREE.MeshStandardMaterial({
      color: coreColor,
      emissive: coreColor,
      emissiveIntensity: 0.42,
      roughness: 0.22,
      metalness: 0.18,
    }),
  );
  group.add(core);

  // 2. Secondary read: brushed titanium equatorial collar ring
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.18, radius * 0.11, 12, 28),
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.32,
      metalness: 0.55,
    }),
  );
  collar.rotation.x = Math.PI / 2;
  group.add(collar);

  // 3. Accent detail: translucent electrostatic aura shell
  const aura = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.38, 18, 14),
    new THREE.MeshBasicMaterial({
      color: coreColor,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
  );
  group.add(aura);

  if (label) {
    const sprite = makeLabelSprite(
      label,
      '#f8fafc',
      isPos ? 'rgba(136, 19, 55, 0.90)' : isNeg ? 'rgba(7, 89, 133, 0.90)' : 'rgba(30, 41, 59, 0.9)',
      isPos ? 'rgba(251, 113, 133, 0.7)' : isNeg ? 'rgba(56, 189, 248, 0.7)' : 'rgba(148, 163, 184, 0.6)',
      0.24,
    );
    sprite.position.set(0, radius + 0.34, 0);
    group.add(sprite);
  }

  return group;
}

function makeParallelPlateAssembly(
  xPos: number,
  voltageKV: number,
  label: string,
  hasAperture: boolean,
  height = 1.9,
  depth = 1.85,
): THREE.Group {
  const group = new THREE.Group();
  const isHigh = voltageKV > 0.05;
  const isNeg = voltageKV < -0.05;
  const accent = isHigh ? 0xf43f5e : isNeg ? 0x0ea5e9 : 0x64748b;

  // Main conductor plate
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.55,
  });

  if (hasAperture) {
    // Upper & lower segments with center beam aperture slot
    const topSeg = new THREE.Mesh(new THREE.BoxGeometry(0.11, height * 0.36, depth), plateMat);
    topSeg.position.set(0, 1.24 + height * 0.32, 0);
    group.add(topSeg);

    const botSeg = new THREE.Mesh(new THREE.BoxGeometry(0.11, height * 0.36, depth), plateMat);
    botSeg.position.set(0, 1.24 - height * 0.32, 0);
    group.add(botSeg);

    // Glowing aperture ring framing beam exit
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.032, 12, 28),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.55,
        roughness: 0.25,
        metalness: 0.3,
      }),
    );
    ring.rotation.y = Math.PI / 2;
    ring.position.set(0, 1.24, 0);
    group.add(ring);
  } else {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, height, depth), plateMat);
    body.position.set(0, 1.24, 0);
    group.add(body);
  }

  // Colored potential rim strip along front & top edges
  const rimMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.55,
    roughness: 0.3,
    metalness: 0.2,
  });
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, depth + 0.06), rimMat);
  topTrim.position.set(0, 1.24 + height / 2 + 0.02, 0);
  group.add(topTrim);

  // Two ceramic insulated mounting pedestals grounding plate cleanly on deck
  const ceramicMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.72,
    metalness: 0.08,
  });
  for (const zOff of [-depth * 0.34, depth * 0.34]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.32, 12), ceramicMat);
    post.position.set(0, 0.16, zOff);
    group.add(post);
  }

  // Crisp voltage badge above plate
  const badge = makeLabelSprite(
    label,
    '#f8fafc',
    isHigh ? 'rgba(136, 19, 55, 0.90)' : isNeg ? 'rgba(7, 89, 133, 0.90)' : 'rgba(15, 23, 42, 0.92)',
    isHigh ? 'rgba(251, 113, 133, 0.65)' : isNeg ? 'rgba(56, 189, 248, 0.65)' : 'rgba(148, 163, 184, 0.5)',
    0.26,
  );
  badge.position.set(0, 1.24 + height / 2 + 0.36, 0);
  group.add(badge);

  group.position.set(xPos, DECK_Y, 0);
  return group;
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

export const Energy93Viewport: React.FC<Energy93ViewportProps> = ({
  params,
  evaluation,
  viewMode,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const paramsRef = useRef<Energy93Params>(params);
  const evalRef = useRef<Energy93Evaluation>(evaluation);
  const viewModeRef = useRef<'3d' | '2d'>(viewMode);
  const rebuildFnRef = useRef<(() => void) | null>(null);
  const updateCameraFnRef = useRef<(() => void) | null>(null);

  // Sync latest React state into refs safely inside useEffect (never during render!)
  useEffect(() => {
    paramsRef.current = params;
    evalRef.current = evaluation;
    viewModeRef.current = viewMode;
    rebuildFnRef.current?.();
  }, [params, evaluation, viewMode]);

  useEffect(() => {
    updateCameraFnRef.current?.();
  }, [viewMode, params.mode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 1280;
    const height = container.clientHeight || 800;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040914);
    scene.fog = new THREE.FogExp2(0x040914, 0.022);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
    camera.position.set(0.05, 3.85, 11.15);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const gl = renderer.getContext();
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugExt ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software/i.test(rendererStr);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    let pmrem: THREE.PMREMGenerator | null = null;
    if (!isSoftwareGl) {
      pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    }

    // Calibrated 3-point + hemisphere studio laboratory lighting
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.55);
    keyLight.position.set(5.5, 9.0, 6.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rimLight.position.set(-6.0, 4.5, -5.0);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.2;
    controls.maxDistance = 18.0;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0.05, 1.24, 0);

    // Persistent laboratory optical deck centered cleanly in open viewport
    const deckGroup = new THREE.Group();
    const deckTex = makeBrushedDeckTexture();
    const deckPlate = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.16, 2.9),
      new THREE.MeshStandardMaterial({
        map: deckTex,
        color: 0xffffff,
        roughness: 0.65,
        metalness: 0.2,
      }),
    );
    deckPlate.position.set(DECK_CX, DECK_Y - 0.08, 0);
    deckPlate.receiveShadow = true;
    deckGroup.add(deckPlate);

    const deckFrame = new THREE.Mesh(
      new THREE.BoxGeometry(4.52, 0.06, 3.02),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
        roughness: 0.35,
        metalness: 0.45,
      }),
    );
    deckFrame.position.set(DECK_CX, DECK_Y - 0.17, 0);
    deckGroup.add(deckFrame);
    scene.add(deckGroup);

    // Dynamic scene container rebuilt cleanly whenever params/evaluation change
    const dynamicRoot = new THREE.Group();
    scene.add(dynamicRoot);

    // Coalesced on-demand rendering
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
        if (mode === 'equipotential_track') {
          // Front orthographic-style elevation for U_E(x) energy landscape
          camera.position.set(DECK_CX, 1.42, 10.2);
          controls.target.set(DECK_CX, 1.32, 0);
        } else {
          // Clean overhead top-down 2D laboratory plan view
          camera.position.set(DECK_CX, 10.2, 0.08);
          controls.target.set(DECK_CX, 0.65, 0);
        }
      } else {
        if (mode === 'equipotential_track') {
          camera.position.set(0.05, 2.85, 11.25);
          controls.target.set(0.05, 1.26, 0);
        } else if (mode === 'particle_race') {
          camera.position.set(0.05, 4.25, 11.15);
          controls.target.set(0.05, 1.24, 0);
        } else {
          camera.position.set(0.05, 3.85, 11.15);
          controls.target.set(0.05, 1.24, 0);
        }
      }
      controls.update();
      requestRender();
    };
    updateCameraFnRef.current = applyCameraPreset;

    const buildEnergyPlinth = (
      kMJ: number,
      uMJ: number,
      eTotMJ: number,
      subtitle?: string,
    ) => {
      const plinth = new THREE.Group();
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(1.28, 0.14, 0.84),
        new THREE.MeshStandardMaterial({
          color: 0x0b1730,
          roughness: 0.55,
          metalness: 0.32,
        }),
      );
      base.position.set(PLINTH_XS[1], DECK_Y - 0.07, 0);
      plinth.add(base);

      // E = 0 translucent reference shelf
      const shelf = new THREE.Mesh(
        new THREE.BoxGeometry(1.22, 0.025, 0.68),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.34,
        }),
      );
      shelf.position.set(PLINTH_XS[1], ZERO_SHELF_Y, 0);
      plinth.add(shelf);

      const zeroLabel = makeLabelSprite(
        'E = 0',
        '#7dd3fc',
        'rgba(5, 13, 30, 0.90)',
        'rgba(56, 189, 248, 0.45)',
        0.19,
      );
      zeroLabel.position.set(1.22, ZERO_SHELF_Y, 0.24);
      plinth.add(zeroLabel);

      const maxAbs = Math.max(12, Math.abs(kMJ), Math.abs(uMJ), Math.abs(eTotMJ)) * 1.15;
      const barScale = 1.02 / maxAbs;

      const bars: Array<{
        x: number;
        val: number;
        name: string;
        color: number;
        textColor: string;
      }> = [
        { x: PLINTH_XS[0], val: kMJ, name: 'K', color: 0x10b981, textColor: '#6ee7b7' },
        {
          x: PLINTH_XS[1],
          val: uMJ,
          name: 'U_E',
          color: uMJ >= 0 ? 0xf43f5e : 0x0ea5e9,
          textColor: uMJ >= 0 ? '#fda4af' : '#7dd3fc',
        },
        { x: PLINTH_XS[2], val: eTotMJ, name: 'E_tot', color: 0xf59e0b, textColor: '#fde68a' },
      ];

      bars.forEach(b => {
        const signedH = clamp93(b.val * barScale, -1.08, 1.12);
        const h = Math.max(0.04, Math.abs(signedH));
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.20, h, 0.20),
          new THREE.MeshStandardMaterial({
            color: b.color,
            emissive: b.color,
            emissiveIntensity: 0.35,
            roughness: 0.28,
            metalness: 0.22,
          }),
        );
        mesh.position.set(b.x, ZERO_SHELF_Y + (signedH >= 0 ? h / 2 : -h / 2), 0);
        plinth.add(mesh);

        const capLabel = makeLabelSprite(
          `${b.name} ${b.val >= 0 ? '+' : ''}${b.val.toFixed(1)}`,
          b.textColor,
          'rgba(5, 13, 30, 0.94)',
          'rgba(148, 163, 184, 0.35)',
          0.20,
        );
        const labelY =
          signedH >= 0
            ? ZERO_SHELF_Y + h + 0.19
            : ZERO_SHELF_Y - h - 0.19;
        capLabel.position.set(b.x, clamp93(labelY, 0.25, 2.66), 0.16);
        plinth.add(capLabel);
      });

      const title = makeLabelSprite(
        subtitle ?? 'ENERGY (mJ)',
        '#e2e8f0',
        'rgba(7, 19, 42, 0.94)',
        'rgba(251, 191, 36, 0.45)',
        0.22,
      );
      title.position.set(PLINTH_XS[1], 2.82, 0);
      plinth.add(title);

      dynamicRoot.add(plinth);
    };

    const rebuildScene = () => {
      while (dynamicRoot.children.length > 0) {
        const child = dynamicRoot.children[0];
        dynamicRoot.remove(child);
        disposeObjectTree(child);
      }

      const p = paramsRef.current;
      const ev = evalRef.current;
      const is2D = viewModeRef.current === '2d';

      // ================================================================
      // MODE 1: PARALLEL-PLATE ACCELERATOR / BRAKING CHAMBER
      // ================================================================
      if (p.mode === 'plate_accelerator') {
        const res = ev.plate;
        const spanVis = 3.25;
        const xLeft = DECK_CX - spanVis / 2;
        const xRight = DECK_CX + spanVis / 2;

        // Left & right capacitor plates
        dynamicRoot.add(
          makeParallelPlateAssembly(
            xLeft,
            res.vAKV,
            `Plate A: ${res.vAKV >= 0 ? '+' : ''}${res.vAKV.toFixed(1)} kV`,
            false,
          ),
        );
        dynamicRoot.add(
          makeParallelPlateAssembly(
            xRight,
            res.vBKV,
            `Plate B: ${res.vBKV >= 0 ? '+' : ''}${res.vBKV.toFixed(1)} kV`,
            true,
          ),
        );

        // Laboratory High-Voltage DC Power Supply box on front apron of deck
        const psuGroup = new THREE.Group();
        const psuBox = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.32, 0.46),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.48, metalness: 0.45 }),
        );
        psuBox.position.set(DECK_CX, 0.16, 1.15);
        psuGroup.add(psuBox);

        const psuScreen = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 0.14, 0.02),
          new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }),
        );
        psuScreen.position.set(DECK_CX, 0.19, 1.39);
        psuGroup.add(psuScreen);

        const psuLabel = makeLabelSprite(
          `ΔV = ${res.deltaVFullKV >= 0 ? '+' : ''}${res.deltaVFullKV.toFixed(1)} kV`,
          '#fde68a',
          'rgba(5, 13, 30, 0.94)',
          'rgba(251, 191, 36, 0.5)',
          0.22,
        );
        psuLabel.position.set(DECK_CX, 0.52, 1.15);
        psuGroup.add(psuLabel);
        dynamicRoot.add(psuGroup);

        // Equipotential vertical curtains between plates
        if (p.showEquipotentials) {
          for (let i = 1; i <= 5; i++) {
            const frac = i / 6;
            const px = xLeft + frac * spanVis;
            const vLocal = res.vAKV + frac * res.deltaVFullKV;
            const col = vLocal > 0.2 ? 0xf43f5e : vLocal < -0.2 ? 0x0ea5e9 : 0x94a3b8;
            const curtain = new THREE.Mesh(
              new THREE.PlaneGeometry(1.62, 1.72),
              new THREE.MeshBasicMaterial({
                color: col,
                transparent: true,
                opacity: 0.08,
                side: THREE.DoubleSide,
                depthWrite: false,
              }),
            );
            curtain.rotation.y = Math.PI / 2;
            curtain.position.set(px, 1.24, 0);
            dynamicRoot.add(curtain);
          }
        }

        // Beam guide rail & trajectory trail
        const rail = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.022, spanVis, 10),
          new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.4 }),
        );
        rail.rotation.z = Math.PI / 2;
        rail.position.set(DECK_CX, 1.24, 0);
        dynamicRoot.add(rail);

        const particleX = xLeft + (res.xM / Math.max(0.1, p.plateSpanM)) * spanVis;
        if (p.showTrajectoryTrail && res.xM > 0.05) {
          const trailLen = Math.max(0.05, particleX - xLeft);
          const trail = new THREE.Mesh(
            new THREE.CylinderGeometry(0.04, 0.04, trailLen, 10),
            new THREE.MeshBasicMaterial({
              color: 0x10b981,
              transparent: true,
              opacity: 0.55,
            }),
          );
          trail.rotation.z = Math.PI / 2;
          trail.position.set(xLeft + trailLen / 2, 1.24, 0);
          dynamicRoot.add(trail);
        }

        // Turning point barrier marker if charge stops before Plate B
        if (res.hasTurningPoint && res.turningPointXM !== null) {
          const turnX = xLeft + (res.turningPointXM / p.plateSpanM) * spanVis;
          const turnRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.42, 0.036, 12, 32),
            new THREE.MeshStandardMaterial({
              color: 0xf43f5e,
              emissive: 0xf43f5e,
              emissiveIntensity: 0.7,
              roughness: 0.25,
            }),
          );
          turnRing.rotation.y = Math.PI / 2;
          turnRing.position.set(turnX, 1.24, 0);
          dynamicRoot.add(turnRing);

          const turnBadge = makeLabelSprite(
            `TURN K=0 (x=${res.turningPointXM.toFixed(2)}m)`,
            '#fecdd3',
            'rgba(136, 19, 55, 0.92)',
            'rgba(251, 113, 133, 0.7)',
            0.24,
          );
          turnBadge.position.set(turnX, 1.94, 0);
          dynamicRoot.add(turnBadge);
        }

        // Moving composite charged particle
        const chargeMesh = makeCompositeChargeSphere(
          0.19,
          p.plateQMicroC,
          `q=${p.plateQMicroC >= 0 ? '+' : ''}${p.plateQMicroC.toFixed(1)}μC · v=${res.speedCurrentMS.toFixed(1)}m/s`,
        );
        chargeMesh.position.set(particleX, 1.24, 0);
        dynamicRoot.add(chargeMesh);

        // Contact shadow disc directly beneath particle on deck
        const shadowDisc = new THREE.Mesh(
          new THREE.CircleGeometry(0.24, 24),
          new THREE.MeshBasicMaterial({
            color: 0x020617,
            transparent: true,
            opacity: 0.55,
            depthWrite: false,
          }),
        );
        shadowDisc.rotation.x = -Math.PI / 2;
        shadowDisc.position.set(particleX, DECK_Y + 0.02, 0);
        dynamicRoot.add(shadowDisc);

        // Vectors: velocity v (emerald) and electrostatic force F_E (amber)
        if (p.showVectors) {
          if (res.speedCurrentMS > 0.12) {
            dynamicRoot.add(
              makeVectorArrow(
                new THREE.Vector3(particleX, 1.24, 0.26),
                new THREE.Vector3(1, 0, 0),
                0.28 + res.speedCurrentMS * 0.14,
                0x10b981,
              ),
            );
          }
          if (Math.abs(res.forceMN) > 0.15) {
            dynamicRoot.add(
              makeVectorArrow(
                new THREE.Vector3(particleX, 1.24, -0.26),
                new THREE.Vector3(Math.sign(res.forceMN), 0, 0),
                0.28 + Math.min(1.15, Math.abs(res.forceMN) * 0.12),
                0xf59e0b,
              ),
            );
          }
        }
      }

      // ================================================================
      // MODE 2: DUAL-PARTICLE RACE (SKILLS 2.C & 2.D)
      // ================================================================
      else if (p.mode === 'particle_race') {
        const race = ev.race;
        const spanVis = 3.25;
        const xLeft = DECK_CX - spanVis / 2;
        const xRight = DECK_CX + spanVis / 2;
        const zLaneA = -0.56;
        const zLaneB = 0.56;

        dynamicRoot.add(
          makeParallelPlateAssembly(
            xLeft,
            race.vAKV,
            `Start: +${race.vAKV.toFixed(1)} kV`,
            false,
            1.72,
            2.15,
          ),
        );
        dynamicRoot.add(
          makeParallelPlateAssembly(
            xRight,
            race.vBKV,
            `Exit: 0.0 kV`,
            false,
            1.72,
            2.15,
          ),
        );

        // Dual optical rails + finish photogate rings
        const laneData = [
          {
            state: race.particleA,
            z: zLaneA,
            color: 0x38bdf8,
            tag: `A: ${race.particleA.speedCurrentMS.toFixed(1)} m/s`,
          },
          {
            state: race.particleB,
            z: zLaneB,
            color: 0xf43f5e,
            tag: `B: ${race.particleB.speedCurrentMS.toFixed(1)} m/s`,
          },
        ];

        laneData.forEach(lane => {
          const rail = new THREE.Mesh(
            new THREE.CylinderGeometry(0.025, 0.025, spanVis, 10),
            new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.4 }),
          );
          rail.rotation.z = Math.PI / 2;
          rail.position.set(DECK_CX, 1.18, lane.z);
          dynamicRoot.add(rail);

          // Finish photogate ring near Plate B
          const gate = new THREE.Mesh(
            new THREE.TorusGeometry(0.28, 0.028, 12, 24),
            new THREE.MeshStandardMaterial({
              color: lane.state.finished ? 0x10b981 : 0x64748b,
              emissive: lane.state.finished ? 0x10b981 : 0x000000,
              emissiveIntensity: 0.65,
              roughness: 0.3,
            }),
          );
          gate.rotation.y = Math.PI / 2;
          gate.position.set(xRight - 0.12, 1.18, lane.z);
          dynamicRoot.add(gate);

          const px = xLeft + (lane.state.xM / Math.max(0.1, p.raceSpanM)) * (spanVis - 0.18);
          const radius = clamp93(0.14 + Math.cbrt(lane.state.massG) * 0.055, 0.15, 0.25);

          if (p.showTrajectoryTrail && lane.state.xM > 0.04) {
            const tLen = Math.max(0.05, px - xLeft);
            const trail = new THREE.Mesh(
              new THREE.CylinderGeometry(0.042, 0.042, tLen, 10),
              new THREE.MeshBasicMaterial({
                color: lane.color,
                transparent: true,
                opacity: 0.55,
              }),
            );
            trail.rotation.z = Math.PI / 2;
            trail.position.set(xLeft + tLen / 2, 1.18, lane.z);
            dynamicRoot.add(trail);
          }

          const sphere = makeCompositeChargeSphere(radius, lane.state.qMicroC, lane.tag, lane.color);
          sphere.position.set(px, 1.18, lane.z);
          dynamicRoot.add(sphere);

          if (p.showVectors && lane.state.speedCurrentMS > 0.15) {
            dynamicRoot.add(
              makeVectorArrow(
                new THREE.Vector3(px + radius * 0.8, 1.18, lane.z),
                new THREE.Vector3(1, 0, 0),
                0.24 + lane.state.speedCurrentMS * 0.15,
                0x10b981,
              ),
            );
          }
        });
      }

      // ================================================================
      // MODE 3: COULOMB SCATTERING & DISTANCE OF CLOSEST APPROACH
      // ================================================================
      else if (p.mode === 'point_scattering') {
        const scat = ev.scattering;
        const sourceX = DECK_CX - 1.38;
        const trackLenVis = 3.05;
        const rScale = trackLenVis / Math.max(2.0, p.scatR0M);

        // Dielectric target pedestal holding fixed source charge Q
        const ped = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.32, 0.96, 18),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.45 }),
        );
        ped.position.set(sourceX, 0.48, 0);
        dynamicRoot.add(ped);

        const sourceSphere = makeCompositeChargeSphere(
          0.27,
          p.scatSourceQMicroC,
          `Source Q=${p.scatSourceQMicroC >= 0 ? '+' : ''}${p.scatSourceQMicroC.toFixed(1)}μC`,
        );
        sourceSphere.position.set(sourceX, 1.18, 0);
        dynamicRoot.add(sourceSphere);

        // Concentric radial equipotential rings V(r) = kQ/r on the deck plane
        if (p.showEquipotentials) {
          const ringColor = p.scatSourceQMicroC >= 0 ? 0xf43f5e : 0x0ea5e9;
          for (const rVal of [0.85, 1.45, 2.15, 2.95, 3.6]) {
            const visR = rVal * rScale;
            if (visR > 3.65) continue;
            const iso = new THREE.Mesh(
              new THREE.TorusGeometry(visR, 0.014, 8, 48),
              new THREE.MeshBasicMaterial({
                color: ringColor,
                transparent: true,
                opacity: 0.28,
              }),
            );
            iso.rotation.x = Math.PI / 2;
            iso.position.set(sourceX, 0.04, 0);
            dynamicRoot.add(iso);
          }
        }

        // Optical launch rail from r_0 toward Q
        const rail = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.022, trackLenVis, 10),
          new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.4 }),
        );
        rail.rotation.z = Math.PI / 2;
        rail.position.set(sourceX + trackLenVis / 2, 1.18, 0);
        dynamicRoot.add(rail);

        // Distance of closest approach barrier ring (repulsive)
        const rMinVis = scat.rMinM * rScale;
        if (scat.isRepulsive) {
          const barrier = new THREE.Mesh(
            new THREE.TorusGeometry(0.42, 0.036, 12, 32),
            new THREE.MeshStandardMaterial({
              color: 0xf43f5e,
              emissive: 0xf43f5e,
              emissiveIntensity: 0.72,
              roughness: 0.25,
            }),
          );
          barrier.rotation.y = Math.PI / 2;
          barrier.position.set(sourceX + rMinVis, 1.18, 0);
          dynamicRoot.add(barrier);

          const rMinTag = makeLabelSprite(
            `r_min = ${scat.rMinM.toFixed(2)} m (K=0)`,
            '#fecdd3',
            'rgba(136, 19, 55, 0.92)',
            'rgba(251, 113, 133, 0.7)',
            0.24,
          );
          rMinTag.position.set(sourceX + rMinVis, 1.88, 0);
          dynamicRoot.add(rMinTag);
        }

        // Incoming projectile sphere at current r
        const projX = sourceX + scat.rM * rScale;
        const projMesh = makeCompositeChargeSphere(
          0.18,
          p.scatProjQMicroC,
          `q=${p.scatProjQMicroC >= 0 ? '+' : ''}${p.scatProjQMicroC.toFixed(1)}μC · r=${scat.rM.toFixed(2)}m`,
        );
        projMesh.position.set(projX, 1.18, 0);
        dynamicRoot.add(projMesh);

        if (p.showTrajectoryTrail) {
          const startX = sourceX + scat.r0M * rScale;
          const tLen = Math.max(0.06, Math.abs(startX - projX));
          const trail = new THREE.Mesh(
            new THREE.CylinderGeometry(0.038, 0.038, tLen, 10),
            new THREE.MeshBasicMaterial({
              color: 0x10b981,
              transparent: true,
              opacity: 0.55,
            }),
          );
          trail.rotation.z = Math.PI / 2;
          trail.position.set((startX + projX) / 2, 1.18, 0);
          dynamicRoot.add(trail);
        }

        if (p.showVectors) {
          if (scat.speedCurrentMS > 0.15) {
            dynamicRoot.add(
              makeVectorArrow(
                new THREE.Vector3(projX, 1.18, 0.24),
                new THREE.Vector3(-1, 0, 0),
                0.24 + scat.speedCurrentMS * 0.11,
                0x10b981,
              ),
            );
          }
          if (Math.abs(scat.forceRadialMN) > 0.2) {
            dynamicRoot.add(
              makeVectorArrow(
                new THREE.Vector3(projX, 1.18, -0.24),
                new THREE.Vector3(Math.sign(scat.forceRadialMN), 0, 0),
                0.25 + Math.min(1.1, Math.abs(scat.forceRadialMN) * 0.05),
                0xf59e0b,
              ),
            );
          }
        }
      }

      // ================================================================
      // MODE 4: POTENTIAL LANDSCAPE U_E(x) = qV(x) & TURNING POINTS
      // ================================================================
      else {
        const trk = ev.track;
        const spanVis = 3.75;
        const xMap = (xm: number) => DECK_CX + (xm / 2.35) * (spanVis / 2);
        const energySpan = Math.max(
          8.0,
          Math.abs(trk.eTotalMJ),
          Math.abs(trk.uMinMJ),
          Math.abs(trk.uMaxMJ),
        );
        const yMap = (eMJ: number) => 1.24 + clamp93((eMJ / energySpan) * 0.92, -0.96, 1.05);

        // Sculpted 3D potential energy track U_E(x) as a smooth glowing tube
        const curvePts = trk.samples.map(s => new THREE.Vector3(xMap(s.xM), yMap(s.uMJ), 0));
        const spline = new THREE.CatmullRomCurve3(curvePts);
        const trackTube = new THREE.Mesh(
          new THREE.TubeGeometry(spline, 84, 0.052, 12, false),
          new THREE.MeshStandardMaterial({
            color: p.trackQMicroC >= 0 ? 0xf43f5e : 0x0ea5e9,
            emissive: p.trackQMicroC >= 0 ? 0xe11d48 : 0x0284c7,
            emissiveIntensity: 0.45,
            roughness: 0.28,
            metalness: 0.35,
          }),
        );
        dynamicRoot.add(trackTube);

        // Support struts anchoring track to deck
        for (let i = 0; i < trk.samples.length; i += 12) {
          const pt = trk.samples[i];
          const py = yMap(pt.uMJ);
          const strut = new THREE.Mesh(
            new THREE.CylinderGeometry(0.016, 0.02, Math.max(0.1, py), 8),
            new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.3 }),
          );
          strut.position.set(xMap(pt.xM), py / 2, 0);
          dynamicRoot.add(strut);
        }

        // Horizontal total-energy rail E_tot (amber)
        const eY = yMap(trk.eTotalMJ);
        const eRail = new THREE.Mesh(
          new THREE.CylinderGeometry(0.024, 0.024, spanVis + 0.2, 12),
          new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.62,
            roughness: 0.25,
          }),
        );
        eRail.rotation.z = Math.PI / 2;
        eRail.position.set(DECK_CX, eY, 0);
        dynamicRoot.add(eRail);

        const eBadge = makeLabelSprite(
          `E_tot = ${trk.eTotalMJ >= 0 ? '+' : ''}${trk.eTotalMJ.toFixed(1)} mJ`,
          '#fde68a',
          'rgba(5, 13, 30, 0.94)',
          'rgba(251, 191, 36, 0.6)',
          0.23,
        );
        eBadge.position.set(DECK_CX - spanVis * 0.34, eY + 0.28, 0.1);
        dynamicRoot.add(eBadge);

        // Highlight turning points where U_E(x) = E_tot
        trk.turningPointsXM.forEach(tx => {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.16, 0.026, 10, 24),
            new THREE.MeshStandardMaterial({
              color: 0xf43f5e,
              emissive: 0xf43f5e,
              emissiveIntensity: 0.75,
            }),
          );
          ring.position.set(xMap(tx), eY, 0);
          dynamicRoot.add(ring);
        });

        // Current charge on the track + live emerald K(x) = E_tot - U_E(x) vertical gap arrow
        const curX = xMap(trk.xM);
        const curU = yMap(trk.uCurrentMJ);
        const sphere = makeCompositeChargeSphere(
          0.16,
          p.trackQMicroC,
          trk.isCurrentForbidden
            ? 'FORBIDDEN (U_E > E_tot)'
            : `K=${trk.kCurrentMJ.toFixed(1)} mJ · v=${trk.speedCurrentMS.toFixed(1)} m/s`,
        );
        sphere.position.set(curX, curU, 0);
        dynamicRoot.add(sphere);

        if (!trk.isCurrentForbidden && eY - curU > 0.14) {
          dynamicRoot.add(
            makeVectorArrow(
              new THREE.Vector3(curX, curU + 0.08, 0.14),
              new THREE.Vector3(0, 1, 0),
              Math.max(0.14, eY - curU - 0.1),
              0x10b981,
              0.032,
            ),
          );
        }
      }

      // Signed 3D Energy Conservation Plinth on the right side (hidden in top-down 2D)
      if (p.showEnergyPlinth && !is2D) {
        const subtitle = p.mode === 'particle_race' ? 'LANE A (mJ)' : 'ENERGY (mJ)';
        buildEnergyPlinth(ev.activeKMJ, ev.activeUMJ, ev.activeETotalMJ, subtitle);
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
      pmrem?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      rebuildFnRef.current = null;
      updateCameraFnRef.current = null;
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full" />;
};

export default Energy93Viewport;
