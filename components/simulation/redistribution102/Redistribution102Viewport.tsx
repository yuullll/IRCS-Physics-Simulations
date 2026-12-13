'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Redistribution102Evaluation,
  Redistribution102Params,
  clamp102,
} from '@/lib/physics/redistribution-10-2';

interface Redistribution102ViewportProps {
  params: Redistribution102Params;
  evaluation: Redistribution102Evaluation;
  viewMode: '3d' | '2d';
  flowPhase: number; // 0..1 phase for animated electron pulses along wires
}

const DECK_Y = 0;
const DECK_CX = -0.18;
const CENTER_Y = 1.62;

/** Procedurally brushed dark-slate laboratory bench texture */
function makeBrushedDeckTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0c172b';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
    for (let y = 0; y < 512; y += 4) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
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

/** Dynamic text-measured canvas sprite (never clips or truncates!) */
function makeLabelSprite(
  text: string,
  textColor = '#e2e8f0',
  bgColor = 'rgba(7, 17, 36, 0.94)',
  borderColor = 'rgba(56, 189, 248, 0.5)',
  worldHeight = 0.22,
): THREE.Sprite {
  const font = '700 28px "JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace';
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  let textW = 240;
  if (mctx) {
    mctx.font = font;
    textW = Math.ceil(mctx.measureText(text).width);
  }
  const padX = 28;
  const canvasW = Math.max(96, textW + padX * 2);
  const canvasH = 56;

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const r = 13;
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(2, 2, canvasW - 4, canvasH - 4, r);
    ctx.fill();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.font = font;
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvasW / 2, canvasH / 2 + 1);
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
  sprite.scale.set((canvasW / canvasH) * worldHeight, worldHeight, 1);
  sprite.renderOrder = 30;
  return sprite;
}

/** Crisp 3D vector arrow */
function makeVectorArrow(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  colorHex: number,
  shaftRadius = 0.022,
): THREE.Group {
  const group = new THREE.Group();
  const safeLen = Math.max(0.14, length);
  const headLen = Math.min(0.19, safeLen * 0.36);
  const shaftLen = Math.max(0.05, safeLen - headLen);

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.42,
    roughness: 0.3,
    metalness: 0.25,
  });

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(shaftRadius, shaftRadius, shaftLen, 10),
    mat,
  );
  shaft.position.y = shaftLen / 2;
  group.add(shaft);

  const head = new THREE.Mesh(
    new THREE.ConeGeometry(shaftRadius * 2.55, headLen, 12),
    mat,
  );
  head.position.y = shaftLen + headLen / 2;
  group.add(head);

  group.position.copy(origin);
  const unitDir = dir.clone().normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), unitDir);
  group.quaternion.copy(quat);
  return group;
}

/** Composite ribbed ceramic insulating stand (base + pedestal + ceramic ribs + brass ferrule) */
function makeInsulatingStand(x: number, topY: number, z = 0, baseRadius = 0.24): THREE.Group {
  const g = new THREE.Group();
  const totalH = Math.max(0.32, topY - DECK_Y);

  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.52, metalness: 0.55 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.68, metalness: 0.08 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.26, metalness: 0.85 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(baseRadius * 0.82, baseRadius, 0.08, 22), baseMat);
  base.position.y = 0.04;
  g.add(base);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.06, 16), baseMat);
  collar.position.y = 0.1;
  g.add(collar);

  const rodH = Math.max(0.14, totalH - 0.18);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, rodH, 14), ceramicMat);
  rod.position.y = 0.12 + rodH / 2;
  g.add(rod);

  const ribCount = Math.max(2, Math.min(4, Math.floor(rodH / 0.16)));
  for (let i = 0; i < ribCount; i++) {
    const ry = 0.2 + ((i + 0.5) / ribCount) * Math.max(0.1, rodH - 0.16);
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.02, 8, 18), ceramicMat);
    rib.rotation.x = Math.PI / 2;
    rib.position.y = ry;
    g.add(rib);
  }

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.068, 0.075, 16), brassMat);
  cap.position.y = totalH - 0.03;
  g.add(cap);

  g.position.set(x, DECK_Y, z);
  return g;
}

/** Composite 3D Earth Ground Pedestal (copper stake + 3-bar IEC ground symbol + V=0 plate) */
function makeEarthGroundPedestal(x: number, z = 0, active = false): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: active ? 0x064e3b : 0x0f172a,
    roughness: 0.45,
    metalness: 0.45,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: active ? 0x10b981 : 0x34d399,
    emissive: 0x059669,
    emissiveIntensity: active ? 0.65 : 0.25,
    roughness: 0.28,
    metalness: 0.72,
  });

  // Ground pad flush on bench
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.07, 24), baseMat);
  pad.position.y = 0.035;
  g.add(pad);

  // Brass binding post on top of ground pad
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.065, 0.18, 14),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.85 }),
  );
  post.position.y = 0.15;
  g.add(post);

  // 3-bar IEC ground symbol standing upright on front of pedestal
  const widths = [0.36, 0.24, 0.12];
  widths.forEach((w, idx) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.036, 0.045), copperMat);
    bar.position.set(0, 0.26 - idx * 0.075, 0.28);
    g.add(bar);
  });
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.16, 0.045), copperMat);
  stem.position.set(0, 0.35, 0.28);
  g.add(stem);

  const badge = makeLabelSprite(
    'EARTH GROUND (V = 0.0 kV)',
    '#6ee7b7',
    'rgba(5, 22, 20, 0.94)',
    active ? 'rgba(16, 185, 129, 0.85)' : 'rgba(16, 185, 129, 0.45)',
    0.195,
  );
  badge.position.set(0, -0.06, 0.65);
  g.add(badge);

  g.position.set(x, DECK_Y, z);
  return g;
}

/** Charge carrier bead (+ rose or − sky blue) */
function makeChargeBead(isPositive: boolean, radius = 0.055): THREE.Group {
  const g = new THREE.Group();
  const colorHex = isPositive ? 0xf43f5e : 0x38bdf8;
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 14, 14),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.62,
      roughness: 0.22,
      metalness: 0.15,
    }),
  );
  g.add(sphere);

  const glyphMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.15, radius * 0.24, radius * 0.2), glyphMat);
  hBar.position.z = radius * 0.92;
  g.add(hBar);
  if (isPositive) {
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.24, radius * 1.15, radius * 0.2), glyphMat);
    vBar.position.z = radius * 0.92;
    g.add(vBar);
  }
  return g;
}

/** Animated glowing electron pulse moving along a 3D CatmullRomCurve3 */
function addElectronPulsesAlongCurve(
  parent: THREE.Group,
  curve: THREE.CatmullRomCurve3,
  direction: 1 | -1,
  phase: number,
  count = 5,
) {
  const mat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.95,
    roughness: 0.15,
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.4,
  });
  for (let i = 0; i < count; i++) {
    const rawT = (i / count + phase) % 1;
    const t = direction === 1 ? rawT : 1 - rawT;
    const pos = curve.getPoint(clamp102(t, 0.04, 0.96));
    const pulse = new THREE.Group();
    pulse.add(new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), mat));
    pulse.add(new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 10), haloMat));
    pulse.position.copy(pos);
    parent.add(pulse);
  }
}

/** Vertical potential thermometer bar positioned cleanly behind/beside a sphere */
function makePotentialBar(x: number, yBase: number, z: number, vKV: number, maxRefKV = 220): THREE.Group {
  const g = new THREE.Group();
  const trackH = 1.15;
  const track = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, trackH, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6, metalness: 0.3 }),
  );
  track.position.y = trackH / 2;
  g.add(track);

  // Zero reference tick at midpoint
  const zeroTick = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.016, 0.055),
    new THREE.MeshBasicMaterial({ color: 0x94a3b8 }),
  );
  zeroTick.position.y = trackH / 2;
  g.add(zeroTick);

  const norm = clamp102(vKV / Math.max(25, maxRefKV), -1, 1);
  const fillH = Math.max(0.02, Math.abs(norm) * (trackH * 0.46));
  const fillColor = vKV > 0.5 ? 0xf59e0b : vKV < -0.5 ? 0x38bdf8 : 0x10b981;
  const fill = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, fillH, 0.052),
    new THREE.MeshStandardMaterial({
      color: fillColor,
      emissive: fillColor,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    }),
  );
  fill.position.y = trackH / 2 + (norm >= 0 ? fillH / 2 : -fillH / 2);
  g.add(fill);

  g.position.set(x, yBase, z);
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

export const Redistribution102Viewport: React.FC<Redistribution102ViewportProps> = ({
  params,
  evaluation,
  viewMode,
  flowPhase,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const paramsRef = useRef<Redistribution102Params>(params);
  const evalRef = useRef<Redistribution102Evaluation>(evaluation);
  const viewModeRef = useRef<'3d' | '2d'>(viewMode);
  const flowPhaseRef = useRef<number>(flowPhase);
  const rebuildFnRef = useRef<(() => void) | null>(null);
  const updateCameraFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    paramsRef.current = params;
    evalRef.current = evaluation;
    viewModeRef.current = viewMode;
    flowPhaseRef.current = flowPhase;
    rebuildFnRef.current?.();
  }, [params, evaluation, viewMode, flowPhase]);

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
    scene.fog = new THREE.FogExp2(0x040914, 0.018);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
    camera.position.set(DECK_CX, 3.15, 10.9);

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

    // 3-point warm/cool studio lighting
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
    controls.minDistance = 4.4;
    controls.maxDistance = 18.0;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(DECK_CX, 1.42, 0);

    // Persistent laboratory optical deck
    const deckGroup = new THREE.Group();
    const deckTex = makeBrushedDeckTexture();
    const deckPlate = new THREE.Mesh(
      new THREE.BoxGeometry(6.0, 0.16, 3.2),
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
      new THREE.BoxGeometry(6.12, 0.06, 3.32),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.36,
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
        camera.position.set(DECK_CX, CENTER_Y - 0.04, 10.6);
        controls.target.set(DECK_CX, CENTER_Y - 0.04, 0);
      } else if (mode === 'sequential_spheres') {
        camera.position.set(DECK_CX, 3.25, 11.4);
        controls.target.set(DECK_CX, 1.42, 0);
      } else if (mode === 'concentric_grounding') {
        camera.position.set(DECK_CX, 2.75, 10.1);
        controls.target.set(DECK_CX, 1.46, 0);
      } else {
        camera.position.set(DECK_CX, 3.1, 10.85);
        controls.target.set(DECK_CX, 1.42, 0);
      }
      controls.update();
      requestRender();
    };

    const rebuildScene = () => {
      while (dynamicRoot.children.length > 0) {
        const child = dynamicRoot.children[0];
        dynamicRoot.remove(child);
        disposeObjectTree(child);
      }

      const p = paramsRef.current;
      const ev = evalRef.current;
      const phase = flowPhaseRef.current;

      const metalMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.22,
        metalness: 0.86,
        side: THREE.DoubleSide,
      });

      const darkCutMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.72,
        metalness: 0.28,
        side: THREE.DoubleSide,
      });

      const brassWireMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.36,
        roughness: 0.26,
        metalness: 0.82,
      });

      const groundWireMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.42,
        roughness: 0.28,
        metalness: 0.75,
      });

      // ================================================================
      // MODE 1: TWO-CONDUCTOR CONTACT & EQUIPOTENTIAL (10.2.A.1)
      // ================================================================
      if (p.mode === 'contact_equipotential') {
        const c = ev.contact;
        const x1 = DECK_CX - 1.52;
        const x2 = DECK_CX + 1.42;
        const r1Vis = clamp102(c.r1M * 0.92, 0.28, 0.86);
        const r2Vis = clamp102(c.r2M * 0.92, 0.28, 0.86);

        dynamicRoot.add(makeInsulatingStand(x1, CENTER_Y - r1Vis + 0.03, 0, 0.22));
        dynamicRoot.add(makeInsulatingStand(x2, CENTER_Y - r2Vis + 0.03, 0, 0.24));

        // Conducting spheres
        const s1 = new THREE.Mesh(new THREE.SphereGeometry(r1Vis, 32, 24), metalMat);
        s1.position.set(x1, CENTER_Y, 0);
        dynamicRoot.add(s1);

        const s2 = new THREE.Mesh(new THREE.SphereGeometry(r2Vis, 32, 24), metalMat);
        s2.position.set(x2, CENTER_Y, 0);
        dynamicRoot.add(s2);

        // Connecting brass bridge + animated knife switch in middle
        const switchClosed = c.progressFrac > 0.02;
        const bridgeLeft = new THREE.Vector3(x1 + r1Vis - 0.02, CENTER_Y, 0);
        const bridgeMid = new THREE.Vector3((x1 + x2) / 2, CENTER_Y + 0.36, 0);
        const bridgeRight = new THREE.Vector3(x2 - r2Vis + 0.02, CENTER_Y, 0);

        if (switchClosed) {
          const bridgeCurve = new THREE.CatmullRomCurve3([bridgeLeft, bridgeMid, bridgeRight]);
          const wire = new THREE.Mesh(new THREE.TubeGeometry(bridgeCurve, 32, 0.028, 10, false), brassWireMat);
          dynamicRoot.add(wire);

          // Animated electron flow pulses while charge is transferring (or subtle equilibrium hint)
          if (p.showElectronFlow && c.electronFlowDirection !== 'none' && c.progressFrac < 0.995) {
            const dir: 1 | -1 = c.electronFlowDirection === '1_to_2' ? 1 : -1;
            addElectronPulsesAlongCurve(dynamicRoot, bridgeCurve, dir, phase, 5);
            const flowBadge = makeLabelSprite(
              c.electronFlowDirection === '2_to_1'
                ? 'e⁻ flow: Sphere 2 → Sphere 1 (low V → high V)'
                : 'e⁻ flow: Sphere 1 → Sphere 2 (low V → high V)',
              '#7dd3fc',
              'rgba(7, 19, 42, 0.94)',
              'rgba(56, 189, 248, 0.65)',
              0.2,
            );
            flowBadge.position.set((x1 + x2) / 2, CENTER_Y + 0.72, 0.15);
            dynamicRoot.add(flowBadge);
          }
        } else {
          // Open switch gap with lifted brass blade
          const leftStub = new THREE.CatmullRomCurve3([
            bridgeLeft,
            new THREE.Vector3((x1 + x2) / 2 - 0.32, CENTER_Y + 0.28, 0),
          ]);
          const rightStub = new THREE.CatmullRomCurve3([
            new THREE.Vector3((x1 + x2) / 2 + 0.32, CENTER_Y + 0.28, 0),
            bridgeRight,
          ]);
          dynamicRoot.add(new THREE.Mesh(new THREE.TubeGeometry(leftStub, 12, 0.026, 8, false), brassWireMat));
          dynamicRoot.add(new THREE.Mesh(new THREE.TubeGeometry(rightStub, 12, 0.026, 8, false), brassWireMat));

          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.04), brassWireMat);
          blade.position.set((x1 + x2) / 2 - 0.08, CENTER_Y + 0.56, 0);
          blade.rotation.z = 0.65;
          dynamicRoot.add(blade);
        }

        // Surface charge beads & optional field lines on both spheres
        const sphereSpecs = [
          { x: x1, r: r1Vis, q: c.q1CurrentMicroC, v: c.v1CurrentKV, e: (8.988 * Math.abs(c.q1CurrentMicroC)) / (c.r1M * c.r1M), tag: 'S₁' },
          { x: x2, r: r2Vis, q: c.q2CurrentMicroC, v: c.v2CurrentKV, e: (8.988 * Math.abs(c.q2CurrentMicroC)) / (c.r2M * c.r2M), tag: 'S₂' },
        ];

        const maxVRef = Math.max(80, Math.abs(c.v1InitKV), Math.abs(c.v2InitKV), Math.abs(c.vFinalKV) * 1.25);

        sphereSpecs.forEach((sp, idx) => {
          if (Math.abs(sp.q) > 0.12) {
            const nBeads = clamp102(Math.round(Math.abs(sp.q) * 1.8), 4, 14);
            for (let i = 0; i < nBeads; i++) {
              const ang = (i / nBeads) * Math.PI * 2;
              const bead = makeChargeBead(sp.q >= 0, 0.052);
              bead.position.set(sp.x + Math.cos(ang) * (sp.r + 0.045), CENTER_Y + Math.sin(ang) * (sp.r + 0.045), 0.14);
              dynamicRoot.add(bead);
            }
          }

          if (p.showFieldLines && Math.abs(sp.q) > 0.25) {
            const len = clamp102(0.24 + sp.e * 0.0022, 0.26, 0.68);
            for (let i = 0; i < 6; i++) {
              const ang = (i / 6) * Math.PI * 2 + 0.35;
              if (Math.abs(ang - (3 * Math.PI) / 2) < 0.55) continue;
              const dir = new THREE.Vector3(Math.cos(ang), Math.sin(ang), 0);
              const start = new THREE.Vector3(sp.x + dir.x * (sp.r + 0.08), CENTER_Y + dir.y * (sp.r + 0.08), -0.05);
              const origin = sp.q >= 0 ? start : start.clone().addScaledVector(dir, len);
              const aDir = sp.q >= 0 ? dir : dir.clone().negate();
              dynamicRoot.add(makeVectorArrow(origin, aDir, len, 0x38bdf8, 0.017));
            }
          }

          // Potential thermometer bar beside outer flank of each sphere
          if (p.showPotentialBars) {
            const barX = idx === 0 ? sp.x - sp.r - 0.36 : sp.x + sp.r + 0.36;
            dynamicRoot.add(makePotentialBar(barX, CENTER_Y - 0.58, -0.1, sp.v, maxVRef));
          }

          // Top sphere readout sprite well clear of arrows
          const badge = makeLabelSprite(
            `${sp.tag}: Q=${sp.q >= 0 ? '+' : ''}${sp.q.toFixed(1)}μC · V=${sp.v >= 0 ? '+' : ''}${sp.v.toFixed(0)}kV`,
            '#f8fafc',
            'rgba(7, 19, 42, 0.94)',
            sp.q >= 0 ? 'rgba(244, 63, 94, 0.6)' : 'rgba(56, 189, 248, 0.6)',
            0.22,
          );
          badge.position.set(sp.x, CENTER_Y + Math.max(r1Vis, r2Vis) + 0.92, 0.12);
          dynamicRoot.add(badge);
        });

        // Coulomb Mechanical Interaction Arrows (Attraction vs. Repulsion!)
        if (p.showForceArrows && Math.abs(c.forceCurrentN) > 1e-6) {
          const isRepel = c.forceCurrentN > 0;
          const fColor = isRepel ? 0x10b981 : 0xf43f5e;
          const fLen = clamp102(0.42 + Math.abs(c.forceCurrentN) * 18, 0.44, 0.9);
          const arrowY = CENTER_Y - 0.02;
          // Force on Sphere 1: left if repel, right if attract
          const dir1 = new THREE.Vector3(isRepel ? -1 : 1, 0, 0);
          const orig1 = new THREE.Vector3(x1 + (isRepel ? -(r1Vis + 0.14) : r1Vis + 0.14), arrowY, 0.25);
          dynamicRoot.add(makeVectorArrow(orig1, dir1, fLen, fColor, 0.028));
          // Force on Sphere 2: right if repel, left if attract
          const dir2 = new THREE.Vector3(isRepel ? 1 : -1, 0, 0);
          const orig2 = new THREE.Vector3(x2 + (isRepel ? r2Vis + 0.14 : -(r2Vis + 0.14)), arrowY, 0.25);
          dynamicRoot.add(makeVectorArrow(orig2, dir2, fLen, fColor, 0.028));
        }

        // Bottom deck summary badge
        const statusText =
          c.progressFrac >= 0.99
            ? `Equipotential V₁ = V₂ = ${c.vFinalKV >= 0 ? '+' : ''}${c.vFinalKV.toFixed(1)} kV · Force: ${c.interactionFinal.toUpperCase()} (${Math.abs(c.forceFinalN * 1000).toFixed(1)} mN)`
            : c.progressFrac <= 0.02
              ? `Switch OPEN · Before Contact: ${c.interactionInit.toUpperCase()} (${Math.abs(c.forceInitN * 1000).toFixed(1)} mN)`
              : `Redistributing ${(c.progressFrac * 100).toFixed(0)}% · ΔV = ${Math.abs(c.v1CurrentKV - c.v2CurrentKV).toFixed(1)} kV`;
        const bottomBadge = makeLabelSprite(
          statusText,
          c.progressFrac >= 0.99 ? '#6ee7b7' : '#fde68a',
          'rgba(5, 13, 30, 0.94)',
          c.progressFrac >= 0.99 ? 'rgba(16, 185, 129, 0.6)' : 'rgba(251, 191, 36, 0.6)',
          0.21,
        );
        bottomBadge.position.set(DECK_CX, 0.34, 0.92);
        dynamicRoot.add(bottomBadge);
      }

      // ================================================================
      // MODE 2: 3-SPHERE SEQUENTIAL CONTACT CHAIN (10.2.A.1 & 2.C)
      // ================================================================
      else if (p.mode === 'sequential_spheres') {
        const seq = ev.sequential;
        const cur = seq.current;
        const xs = [DECK_CX - 1.92, DECK_CX, DECK_CX + 1.92];
        const radii = [
          clamp102(seq.rA * 0.92, 0.28, 0.68),
          clamp102(seq.rB * 0.92, 0.28, 0.68),
          clamp102(seq.rC * 0.92, 0.28, 0.68),
        ];
        const charges = [cur.qA, cur.qB, cur.qC];
        const volts = [cur.vA, cur.vB, cur.vC];
        const names = ['A', 'B', 'C'];
        const maxVRef = Math.max(80, ...seq.history.flatMap(h => [Math.abs(h.vA), Math.abs(h.vB), Math.abs(h.vC)]));

        for (let i = 0; i < 3; i++) {
          dynamicRoot.add(makeInsulatingStand(xs[i], CENTER_Y - radii[i] + 0.03, 0, 0.2));
          const sp = new THREE.Mesh(new THREE.SphereGeometry(radii[i], 30, 22), metalMat);
          sp.position.set(xs[i], CENTER_Y, 0);
          dynamicRoot.add(sp);

          if (Math.abs(charges[i]) > 0.12) {
            const nBeads = clamp102(Math.round(Math.abs(charges[i]) * 1.4), 4, 12);
            for (let k = 0; k < nBeads; k++) {
              const ang = (k / nBeads) * Math.PI * 2;
              const bead = makeChargeBead(charges[i] >= 0, 0.048);
              bead.position.set(
                xs[i] + Math.cos(ang) * (radii[i] + 0.04),
                CENTER_Y + Math.sin(ang) * (radii[i] + 0.04),
                0.14,
              );
              dynamicRoot.add(bead);
            }
          }

          if (p.showPotentialBars) {
            dynamicRoot.add(makePotentialBar(xs[i], CENTER_Y - 0.55, -0.58, volts[i], maxVRef));
          }

          const badge = makeLabelSprite(
            `${names[i]}: ${charges[i] >= 0 ? '+' : ''}${charges[i].toFixed(1)}μC · ${volts[i].toFixed(0)}kV`,
            '#f8fafc',
            'rgba(7, 19, 42, 0.94)',
            charges[i] > 0.05
              ? 'rgba(244, 63, 94, 0.6)'
              : charges[i] < -0.05
                ? 'rgba(56, 189, 248, 0.6)'
                : 'rgba(148, 163, 184, 0.45)',
            0.2,
          );
          badge.position.set(xs[i], CENTER_Y + Math.max(...radii) + 0.62, 0.1);
          dynamicRoot.add(badge);
        }

        // Active pairwise contact bridge (AB, BC, or high arch AC!)
        if (cur.contactPair !== 'none') {
          let i1 = 0;
          let i2 = 1;
          let archH = 0.46;
          if (cur.contactPair === 'BC') {
            i1 = 1;
            i2 = 2;
          } else if (cur.contactPair === 'AC') {
            i1 = 0;
            i2 = 2;
            archH = 1.18;
          }
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(xs[i1], CENTER_Y + radii[i1] * 0.35, 0.08),
            new THREE.Vector3((xs[i1] + xs[i2]) / 2, CENTER_Y + archH, 0.2),
            new THREE.Vector3(xs[i2], CENTER_Y + radii[i2] * 0.35, 0.08),
          ]);
          dynamicRoot.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.028, 10, false), brassWireMat));
          if (p.showElectronFlow) {
            addElectronPulsesAlongCurve(dynamicRoot, curve, -1, phase, 5);
          }
        }

        const stepBadge = makeLabelSprite(
          `Step ${cur.stepIndex}: ${cur.label} · ΣQ = ${seq.totalChargeConservedMicroC >= 0 ? '+' : ''}${seq.totalChargeConservedMicroC.toFixed(1)} μC conserved`,
          '#6ee7b7',
          'rgba(5, 13, 30, 0.94)',
          'rgba(16, 185, 129, 0.6)',
          0.21,
        );
        stepBadge.position.set(DECK_CX, 0.34, 0.92);
        dynamicRoot.add(stepBadge);
      }

      // ================================================================
      // MODE 3: GROUNDING & CHARGING BY INDUCTION (10.2.A.2 & 10.2.A.3)
      // ================================================================
      else if (p.mode === 'grounding_induction') {
        const ind = ev.induction;
        const cx = DECK_CX + 0.15;
        const visR = clamp102(ind.conductorRM * 1.05, 0.38, 0.86);

        // Central insulated conducting sphere
        dynamicRoot.add(makeInsulatingStand(cx, CENTER_Y - visR + 0.03, 0, 0.25));
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(visR, 36, 24), metalMat);
        sphere.position.set(cx, CENTER_Y, 0);
        dynamicRoot.add(sphere);

        // External Inducing Charged Source on the left (present in Stages 1–3 of Charging by Induction)
        if (ind.subMode === 'charging_by_induction') {
          const srcX = ind.sourcePresent
            ? cx - clamp102(ind.distanceM * 1.08, visR + 0.85, 2.35)
            : cx - 3.6;
          if (ind.sourcePresent) {
            const isPosExt = ind.sourceQMicroC >= 0;
            const rodColor = isPosExt ? 0xf43f5e : 0x38bdf8;
            // Insulated handle + charged ebonite/glass rod head
            const handle = new THREE.Mesh(
              new THREE.CylinderGeometry(0.06, 0.06, 0.95, 14),
              new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7, metalness: 0.2 }),
            );
            handle.position.set(srcX, CENTER_Y - 0.9, 0);
            dynamicRoot.add(handle);

            const tip = new THREE.Mesh(
              new THREE.CapsuleGeometry(0.16, 0.72, 12, 18),
              new THREE.MeshStandardMaterial({
                color: rodColor,
                emissive: rodColor,
                emissiveIntensity: 0.45,
                roughness: 0.28,
                metalness: 0.25,
              }),
            );
            tip.position.set(srcX, CENTER_Y, 0);
            dynamicRoot.add(tip);

            for (const dy of [-0.32, 0, 0.32]) {
              const b = makeChargeBead(isPosExt, 0.055);
              b.position.set(srcX, CENTER_Y + dy, 0.18);
              dynamicRoot.add(b);
            }

            const srcBadge = makeLabelSprite(
              `Inducing Q_ext = ${ind.sourceQMicroC >= 0 ? '+' : ''}${ind.sourceQMicroC.toFixed(1)} μC`,
              '#f8fafc',
              isPosExt ? 'rgba(136, 19, 55, 0.92)' : 'rgba(7, 89, 133, 0.92)',
              isPosExt ? 'rgba(251, 113, 133, 0.65)' : 'rgba(56, 189, 248, 0.65)',
              0.2,
            );
            srcBadge.position.set(srcX, CENTER_Y + 0.88, 0.1);
            dynamicRoot.add(srcBadge);

            // External field arrows pointing from rod toward/away from sphere
            if (p.showFieldLines && Math.abs(ind.sourceQMicroC) > 0.2) {
              const span = Math.max(0.35, cx - visR - 0.16 - (srcX + 0.24));
              for (const yOff of [-0.36, 0, 0.36]) {
                const startX = isPosExt ? srcX + 0.24 : srcX + 0.24 + span;
                dynamicRoot.add(
                  makeVectorArrow(
                    new THREE.Vector3(startX, CENTER_Y + yOff, -0.02),
                    new THREE.Vector3(isPosExt ? 1 : -1, 0, 0),
                    span,
                    0x38bdf8,
                    0.018,
                  ),
                );
              }
            }
          }
        }

        // Surface charges on conductor (polarized vs grounded vs uniformly distributed!)
        const drawSideBeads = (side: 'left' | 'right' | 'uniform', isPos: boolean, n = 6) => {
          for (let i = 0; i < n; i++) {
            let ang = 0;
            if (side === 'left') {
              const frac = (i / Math.max(1, n - 1)) * 2 - 1;
              ang = Math.PI + frac * 0.92;
            } else if (side === 'right') {
              const frac = (i / Math.max(1, n - 1)) * 2 - 1;
              ang = frac * 0.92;
            } else {
              ang = (i / n) * Math.PI * 2;
            }
            const bead = makeChargeBead(isPos, 0.056);
            bead.position.set(cx + Math.cos(ang) * (visR + 0.04), CENTER_Y + Math.sin(ang) * (visR + 0.04), 0.14);
            dynamicRoot.add(bead);
          }
        };

        if (ind.subMode === 'isolated_grounding') {
          if (Math.abs(ind.conductorNetQMicroC) > 0.1) {
            drawSideBeads('uniform', ind.conductorNetQMicroC > 0, 10);
          }
        } else {
          if (ind.stage === 1) {
            if (ind.nearFaceChargeSign !== '0') drawSideBeads('left', ind.nearFaceChargeSign === '+', 6);
            if (ind.farFaceChargeSign !== '0') drawSideBeads('right', ind.farFaceChargeSign === '+', 6);
          } else if (ind.stage === 2 || ind.stage === 3) {
            if (ind.nearFaceChargeSign !== '0') drawSideBeads('left', ind.nearFaceChargeSign === '+', 7);
          } else if (ind.stage === 4 && !ind.wrongOrder && Math.abs(ind.conductorNetQMicroC) > 0.05) {
            drawSideBeads('uniform', ind.conductorNetQMicroC > 0, 10);
          }
        }

        // Earth Ground Pedestal + Switch Bus on right side
        const gndX = cx + visR + 1.15;
        dynamicRoot.add(makeEarthGroundPedestal(gndX, 0, ind.groundSwitchClosed));

        const gndCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(cx + visR, CENTER_Y, 0),
          new THREE.Vector3(gndX, CENTER_Y, 0),
          new THREE.Vector3(gndX, DECK_Y + 0.22, 0),
        ]);

        if (ind.groundSwitchClosed) {
          dynamicRoot.add(new THREE.Mesh(new THREE.TubeGeometry(gndCurve, 32, 0.028, 10, false), groundWireMat));
          if (p.showElectronFlow && ind.electronFlowGround !== 'none') {
            // curve goes sphere -> ground; from_ground means direction = -1 (up into sphere!)
            const dir: 1 | -1 = ind.electronFlowGround === 'to_ground' ? 1 : -1;
            addElectronPulsesAlongCurve(dynamicRoot, gndCurve, dir, phase, 5);
          }
          const swBadge = makeLabelSprite(
            ind.electronFlowGround === 'from_ground'
              ? 'Switch CLOSED · e⁻ rise from Earth'
              : ind.electronFlowGround === 'to_ground'
                ? 'Switch CLOSED · e⁻ drain to Earth'
                : 'Switch CLOSED · V = V_Earth = 0',
            '#6ee7b7',
            'rgba(5, 22, 20, 0.94)',
            'rgba(16, 185, 129, 0.7)',
            0.19,
          );
          swBadge.position.set(gndX - 0.05, CENTER_Y + 0.36, 0.14);
          dynamicRoot.add(swBadge);
        } else {
          // Open ground switch gap with raised blade
          const upperStub = new THREE.CatmullRomCurve3([
            new THREE.Vector3(cx + visR, CENTER_Y, 0),
            new THREE.Vector3(cx + visR + 0.42, CENTER_Y, 0),
          ]);
          const lowerStub = new THREE.CatmullRomCurve3([
            new THREE.Vector3(gndX, CENTER_Y - 0.18, 0),
            new THREE.Vector3(gndX, DECK_Y + 0.22, 0),
          ]);
          dynamicRoot.add(new THREE.Mesh(new THREE.TubeGeometry(upperStub, 10, 0.024, 8, false), groundWireMat));
          dynamicRoot.add(new THREE.Mesh(new THREE.TubeGeometry(lowerStub, 12, 0.024, 8, false), groundWireMat));

          const openBlade = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.036, 0.036), brassWireMat);
          openBlade.position.set(cx + visR + 0.65, CENTER_Y + 0.22, 0);
          openBlade.rotation.z = 0.62;
          dynamicRoot.add(openBlade);

          const swBadge = makeLabelSprite(
            'Ground Switch OPEN (Isolated)',
            '#fde68a',
            'rgba(15, 23, 42, 0.92)',
            'rgba(251, 191, 36, 0.55)',
            0.19,
          );
          swBadge.position.set(gndX - 0.1, CENTER_Y + 0.5, 0.14);
          dynamicRoot.add(swBadge);
        }

        // Conductor top live badge
        const condBadge = makeLabelSprite(
          `Conductor: Q = ${ind.conductorNetQMicroC >= 0 ? '+' : ''}${ind.conductorNetQMicroC.toFixed(2)} μC · V = ${ind.vConductorTotalKV >= 0 ? '+' : ''}${ind.vConductorTotalKV.toFixed(1)} kV`,
          ind.wrongOrder ? '#fda4af' : '#f8fafc',
          ind.wrongOrder ? 'rgba(136, 19, 55, 0.94)' : 'rgba(7, 19, 42, 0.94)',
          ind.wrongOrder ? 'rgba(244, 63, 94, 0.75)' : 'rgba(56, 189, 248, 0.55)',
          0.22,
        );
        condBadge.position.set(cx, CENTER_Y + visR + 0.72, 0.12);
        dynamicRoot.add(condBadge);

        // Stage callout on deck
        const stageBadge = makeLabelSprite(
          ind.stageTitle,
          ind.wrongOrder ? '#fda4af' : '#6ee7b7',
          'rgba(5, 13, 30, 0.94)',
          ind.wrongOrder ? 'rgba(244, 63, 94, 0.7)' : 'rgba(16, 185, 129, 0.6)',
          0.205,
        );
        stageBadge.position.set(DECK_CX, 0.34, 0.92);
        dynamicRoot.add(stageBadge);
      }

      // ================================================================
      // MODE 4: CONCENTRIC SHELL & GROUNDING SWITCHES (10.2.A.1–3)
      // ================================================================
      else {
        const conc = ev.concentric;
        const cx = DECK_CX - 0.35;
        const aVis = clamp102(conc.innerRM * 0.98, 0.25, 0.52);
        const bInnerVis = clamp102(conc.outerRM * 0.98, 0.78, 1.06);
        const bOuterVis = bInnerVis + 0.14;

        dynamicRoot.add(makeInsulatingStand(cx, CENTER_Y - bOuterVis + 0.04, 0, 0.28));

        // Cutaway Outer Conducting Shell
        const outerBack = new THREE.Mesh(
          new THREE.SphereGeometry(bOuterVis, 38, 24, Math.PI, Math.PI),
          metalMat,
        );
        outerBack.position.set(cx, CENTER_Y, 0);
        dynamicRoot.add(outerBack);

        // Cutaway metallic wall annulus
        const annulus = new THREE.Mesh(new THREE.RingGeometry(bInnerVis, bOuterVis, 48), darkCutMat);
        annulus.position.set(cx, CENTER_Y, 0.01);
        dynamicRoot.add(annulus);

        const cavityBg = new THREE.Mesh(
          new THREE.CircleGeometry(bInnerVis - 0.008, 44),
          new THREE.MeshBasicMaterial({ color: 0x050b18 }),
        );
        cavityBg.position.set(cx, CENTER_Y, -0.02);
        dynamicRoot.add(cavityBg);

        // Rim rings on inner & outer shell walls
        const innerWallRing = new THREE.Mesh(
          new THREE.TorusGeometry(bInnerVis, 0.022, 10, 48),
          new THREE.MeshStandardMaterial({
            color: Math.abs(conc.qShellInnerWallMicroC) < 0.05 ? 0x64748b : conc.qShellInnerWallMicroC > 0 ? 0xf43f5e : 0x38bdf8,
            emissive: Math.abs(conc.qShellInnerWallMicroC) < 0.05 ? 0x000000 : conc.qShellInnerWallMicroC > 0 ? 0xe11d48 : 0x0284c7,
            emissiveIntensity: 0.45,
          }),
        );
        innerWallRing.position.set(cx, CENTER_Y, 0.015);
        dynamicRoot.add(innerWallRing);

        const outerWallRing = new THREE.Mesh(
          new THREE.TorusGeometry(bOuterVis, 0.026, 10, 48),
          new THREE.MeshStandardMaterial({
            color: Math.abs(conc.qShellOuterWallMicroC) < 0.05 ? 0x64748b : conc.qShellOuterWallMicroC > 0 ? 0xf43f5e : 0x38bdf8,
            emissive: Math.abs(conc.qShellOuterWallMicroC) < 0.05 ? 0x000000 : conc.qShellOuterWallMicroC > 0 ? 0xe11d48 : 0x0284c7,
            emissiveIntensity: 0.45,
          }),
        );
        outerWallRing.position.set(cx, CENTER_Y, 0.015);
        dynamicRoot.add(outerWallRing);

        // Inner conducting sphere (radius a)
        const innerSphere = new THREE.Mesh(new THREE.SphereGeometry(aVis, 30, 22), metalMat);
        innerSphere.position.set(cx, CENTER_Y, 0.06);
        dynamicRoot.add(innerSphere);

        // Charge beads on inner sphere, inner wall, and outer wall
        const addRingCharges = (rRing: number, qVal: number, zOff: number, size: number) => {
          if (Math.abs(qVal) < 0.08) return;
          const n = clamp102(Math.round(Math.abs(qVal) * 1.8), 6, 14);
          for (let i = 0; i < n; i++) {
            const ang = (i / n) * Math.PI * 2;
            const b = makeChargeBead(qVal > 0, size);
            b.position.set(cx + Math.cos(ang) * rRing, CENTER_Y + Math.sin(ang) * rRing, zOff);
            dynamicRoot.add(b);
          }
        };
        addRingCharges(aVis + 0.04, conc.qInnerFinalMicroC, 0.14, 0.044);
        addRingCharges(bInnerVis - 0.04, conc.qShellInnerWallMicroC, 0.09, 0.046);
        addRingCharges(bOuterVis + 0.05, conc.qShellOuterWallMicroC, 0.09, 0.052);

        // Radial field arrows in cavity gap (a < r < b) when q_a ≠ 0
        if (p.showFieldLines && Math.abs(conc.qInnerFinalMicroC) > 0.12) {
          const isPos = conc.qInnerFinalMicroC > 0;
          const gapLen = Math.max(0.18, bInnerVis - aVis - 0.18);
          for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2 + 0.39;
            const dir = new THREE.Vector3(Math.cos(ang), Math.sin(ang), 0);
            const start = new THREE.Vector3(cx + dir.x * (aVis + 0.09), CENTER_Y + dir.y * (aVis + 0.09), 0.05);
            const orig = isPos ? start : start.clone().addScaledVector(dir, gapLen);
            dynamicRoot.add(makeVectorArrow(orig, isPos ? dir : dir.clone().negate(), gapLen, 0xf59e0b, 0.015));
          }
        }

        // Switch topology visuals + Earth Ground Pedestal on right
        const gndX = cx + bOuterVis + 1.15;
        const isGrounded = conc.switchState === 'ground_outer' || conc.switchState === 'ground_inner';
        dynamicRoot.add(makeEarthGroundPedestal(gndX, 0, isGrounded));

        if (conc.switchState === 'wire_inner_outer') {
          const innerWireCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(cx + aVis, CENTER_Y, 0.1),
            new THREE.Vector3(cx + (aVis + bInnerVis) * 0.5, CENTER_Y + 0.14, 0.14),
            new THREE.Vector3(cx + bInnerVis, CENTER_Y, 0.1),
          ]);
          dynamicRoot.add(new THREE.Mesh(new THREE.TubeGeometry(innerWireCurve, 20, 0.028, 10, false), brassWireMat));
          if (p.showElectronFlow) {
            addElectronPulsesAlongCurve(dynamicRoot, innerWireCurve, 1, phase, 4);
          }
        } else if (conc.switchState === 'ground_outer') {
          const gCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(cx + bOuterVis, CENTER_Y, 0.05),
            new THREE.Vector3(gndX, CENTER_Y, 0.05),
            new THREE.Vector3(gndX, DECK_Y + 0.22, 0.05),
          ]);
          dynamicRoot.add(new THREE.Mesh(new THREE.TubeGeometry(gCurve, 28, 0.028, 10, false), groundWireMat));
          if (p.showElectronFlow && Math.abs(conc.chargeFromGroundMicroC) > 0.08) {
            const dir: 1 | -1 = conc.chargeFromGroundMicroC < 0 ? -1 : 1;
            addElectronPulsesAlongCurve(dynamicRoot, gCurve, dir, phase, 5);
          }
        } else if (conc.switchState === 'ground_inner') {
          // Insulated thin feedthrough wire from inner sphere out through small hole to ground!
          const gCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(cx + aVis, CENTER_Y, 0.12),
            new THREE.Vector3(cx + bOuterVis + 0.18, CENTER_Y, 0.12),
            new THREE.Vector3(gndX, CENTER_Y, 0.12),
            new THREE.Vector3(gndX, DECK_Y + 0.22, 0.05),
          ]);
          dynamicRoot.add(new THREE.Mesh(new THREE.TubeGeometry(gCurve, 36, 0.024, 10, false), groundWireMat));
          // Ceramic insulating bushing sleeve where wire passes through shell wall
          const bushing = new THREE.Mesh(
            new THREE.CylinderGeometry(0.065, 0.065, 0.22, 14),
            new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 }),
          );
          bushing.rotation.z = Math.PI / 2;
          bushing.position.set(cx + (bInnerVis + bOuterVis) / 2, CENTER_Y, 0.12);
          dynamicRoot.add(bushing);

          if (p.showElectronFlow && Math.abs(conc.chargeFromGroundMicroC) > 0.08) {
            const dir: 1 | -1 = conc.chargeFromGroundMicroC < 0 ? -1 : 1;
            addElectronPulsesAlongCurve(dynamicRoot, gCurve, dir, phase, 5);
          }
        }

        // Top summary badge
        const topBadge = makeLabelSprite(
          `q_a=${conc.qInnerFinalMicroC >= 0 ? '+' : ''}${conc.qInnerFinalMicroC.toFixed(2)}μC · q_in=${conc.qShellInnerWallMicroC >= 0 ? '+' : ''}${conc.qShellInnerWallMicroC.toFixed(2)}μC · q_out=${conc.qShellOuterWallMicroC >= 0 ? '+' : ''}${conc.qShellOuterWallMicroC.toFixed(2)}μC`,
          '#f8fafc',
          'rgba(7, 19, 42, 0.94)',
          'rgba(56, 189, 248, 0.55)',
          0.21,
        );
        topBadge.position.set(DECK_CX, CENTER_Y + bOuterVis + 0.58, 0.12);
        dynamicRoot.add(topBadge);

        const potBadge = makeLabelSprite(
          `V_inner = ${conc.vInnerKV >= 0 ? '+' : ''}${conc.vInnerKV.toFixed(1)} kV · V_outer = ${conc.vOuterKV >= 0 ? '+' : ''}${conc.vOuterKV.toFixed(1)} kV`,
          '#6ee7b7',
          'rgba(5, 13, 30, 0.94)',
          'rgba(16, 185, 129, 0.6)',
          0.2,
        );
        potBadge.position.set(cx, 0.34, 0.92);
        dynamicRoot.add(potBadge);
      }

      requestRender();
    };

    rebuildFnRef.current = rebuildScene;
    updateCameraFnRef.current = applyCameraPreset;

    applyCameraPreset();
    rebuildScene();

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
      disposeObjectTree(dynamicRoot);
      disposeObjectTree(deckGroup);
      deckTex.dispose();
      unregisterSceneCamera();
      controls.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} data-testid="redistribution102-viewport" className="w-full h-full" />;
};

export default Redistribution102Viewport;
