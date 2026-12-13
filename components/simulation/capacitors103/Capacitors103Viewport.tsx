'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Capacitors103Evaluation,
  Capacitors103Params,
} from '@/lib/physics/capacitors-10-3';

interface Capacitors103ViewportProps {
  params: Capacitors103Params;
  evaluation: Capacitors103Evaluation;
  viewMode: '3d' | '2d';
  flowPhase: number;
}

const DECK_Y = -0.04;

function makeLabelSprite(
  text: string,
  textColor = '#e2e8f0',
  bgColor = 'rgba(7, 15, 31, 0.92)',
  borderColor = 'rgba(56, 189, 248, 0.5)',
  worldHeight = 0.24,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const font = '700 28px "JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
  ctx.font = font;
  const textWidth = Math.ceil(ctx.measureText(text).width);
  const padX = 22;
  const w = Math.max(120, textWidth + padX * 2);
  const h = 56;
  canvas.width = w;
  canvas.height = h;

  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const r = 14;
  ctx.fillStyle = bgColor;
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

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.fillText(text, w / 2, h / 2 + 1);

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
  sprite.scale.set((w / h) * worldHeight, worldHeight, 1);
  sprite.renderOrder = 25;
  return sprite;
}

function makeArrow3D(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  colorHex: number,
  shaftRadius = 0.022,
): THREE.Group {
  const group = new THREE.Group();
  const safeLen = Math.max(0.14, length);
  const headLen = Math.min(0.24, safeLen * 0.34);
  const shaftLen = Math.max(0.05, safeLen - headLen);

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.35,
    roughness: 0.32,
    metalness: 0.25,
  });

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(shaftRadius, shaftRadius, shaftLen, 10),
    mat,
  );
  shaft.position.y = shaftLen / 2;
  group.add(shaft);

  const head = new THREE.Mesh(
    new THREE.ConeGeometry(shaftRadius * 2.5, headLen, 12),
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

/** Composite ribbed ceramic insulating post */
function makeInsulatingPost(x: number, topY: number, z = 0, radius = 0.06): THREE.Group {
  const g = new THREE.Group();
  const totalH = Math.max(0.25, topY - DECK_Y);

  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.55 });
  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.68, metalness: 0.08 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.85 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(radius * 2.1, radius * 2.5, 0.06, 18), baseMat);
  base.position.y = 0.03;
  g.add(base);

  const rodH = Math.max(0.12, totalH - 0.12);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.15, rodH, 14), ceramicMat);
  rod.position.y = 0.06 + rodH / 2;
  g.add(rod);

  const ribs = Math.max(2, Math.min(4, Math.floor(rodH / 0.18)));
  for (let i = 0; i < ribs; i++) {
    const ry = 0.12 + ((i + 0.5) / ribs) * Math.max(0.08, rodH - 0.12);
    const rib = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.4, 0.016, 8, 16), ceramicMat);
    rib.rotation.x = Math.PI / 2;
    rib.position.y = ry;
    g.add(rib);
  }

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.35, radius * 1.1, 0.055, 14), brassMat);
  cap.position.y = totalH - 0.028;
  g.add(cap);

  g.position.set(x, DECK_Y, z);
  return g;
}

/** Charge carrier bead (+ rose or − sky blue) */
function makeChargeBead(isPositive: boolean, radius = 0.045): THREE.Group {
  const g = new THREE.Group();
  const colorHex = isPositive ? 0xf43f5e : 0x38bdf8;
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 12, 12),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.18,
    }),
  );
  g.add(sphere);

  const glyphMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const barH = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.15, radius * 0.28, radius * 0.28), glyphMat);
  barH.position.z = radius * 0.88;
  g.add(barH);

  if (isPositive) {
    const barV = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.28, radius * 1.15, radius * 0.28), glyphMat);
    barV.position.z = radius * 0.88;
    g.add(barV);
  }
  return g;
}

/** Composite 3D DC Battery Pack + Knife Switch */
function makeBatteryPack(x: number, z: number, voltageV: number, connected: boolean): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: connected ? 0x0f2744 : 0x1e293b,
    roughness: 0.42,
    metalness: 0.35,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: connected ? 0x38bdf8 : 0x64748b,
    emissive: connected ? 0x0284c7 : 0x000000,
    emissiveIntensity: connected ? 0.35 : 0,
    roughness: 0.35,
    metalness: 0.6,
  });
  const posTermMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.3, metalness: 0.7 });
  const negTermMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3, metalness: 0.7 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.86, 0.48), bodyMat);
  body.position.y = 0.43;
  g.add(body);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.52), trimMat);
  cap.position.y = 0.88;
  g.add(cap);

  // Positive & Negative top terminals
  const posPost = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.14, 14), posTermMat);
  posPost.position.set(-0.14, 0.98, 0);
  g.add(posPost);

  const negPost = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.14, 14), negTermMat);
  negPost.position.set(0.14, 0.98, 0);
  g.add(negPost);

  // Switch indicator bar on side
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.3, 0.045),
    new THREE.MeshStandardMaterial({
      color: connected ? 0x10b981 : 0xf59e0b,
      emissive: connected ? 0x059669 : 0xb45309,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.75,
    }),
  );
  blade.position.set(-0.34, 0.68, 0);
  blade.rotation.z = connected ? 0 : 0.75;
  g.add(blade);

  const label = makeLabelSprite(
    connected ? `ΔV = ${voltageV.toFixed(1)} V` : 'ISOLATED (Q)',
    connected ? '#7dd3fc' : '#fcd34d',
    'rgba(7, 15, 31, 0.94)',
    connected ? 'rgba(56, 189, 248, 0.7)' : 'rgba(245, 158, 11, 0.7)',
    0.19,
  );
  label.position.set(0, 1.32, 0);
  g.add(label);

  g.position.set(x, DECK_Y, z);
  return g;
}

function makeWireTube(
  points: THREE.Vector3[],
  colorHex: number,
  radius = 0.028,
  active = true,
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, 24, radius, 8, false);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: active ? 0.35 : 0.08,
    roughness: 0.32,
    metalness: 0.65,
  });
  return new THREE.Mesh(geo, mat);
}

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse(child => {
    if ((child as THREE.Mesh).geometry) {
      (child as THREE.Mesh).geometry.dispose();
    }
    const mat = (child as THREE.Mesh).material;
    if (mat) {
      const arr = Array.isArray(mat) ? mat : [mat];
      arr.forEach(m => {
        if ((m as THREE.SpriteMaterial).map) {
          (m as THREE.SpriteMaterial).map?.dispose();
        }
        m.dispose();
      });
    }
  });
}

export const Capacitors103Viewport: React.FC<Capacitors103ViewportProps> = ({
  params,
  evaluation,
  viewMode,
  flowPhase,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const dynamicGroupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const isSoftwareGlRef = useRef<boolean>(false);

  // Mount Three.js renderer ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();
    isSoftwareGlRef.current = isSoftwareGl;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040914);
    scene.fog = new THREE.FogExp2(0x040914, 0.024);
    sceneRef.current = scene;

    const w = container.clientWidth || 1000;
    const h = container.clientHeight || 720;
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
    camera.position.set(0.3, 2.25, 8.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(w, h);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Warm key + cool hemisphere + rim light
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.55);
    keyLight.position.set(5.5, 8.5, 6.0);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.62);
    rimLight.position.set(-5.5, 4.0, -5.0);
    scene.add(rimLight);

    // Laboratory Bench Platform
    const benchGroup = new THREE.Group();
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(7.8, 0.14, 3.8),
      new THREE.MeshStandardMaterial({
        color: 0x0c162b,
        roughness: 0.74,
        metalness: 0.18,
      }),
    );
    deck.position.set(0, DECK_Y - 0.07, 0);
    deck.receiveShadow = true;
    benchGroup.add(deck);

    const rimTrim = new THREE.Mesh(
      new THREE.BoxGeometry(7.92, 0.04, 3.92),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.32,
        roughness: 0.35,
        metalness: 0.65,
      }),
    );
    rimTrim.position.set(0, DECK_Y - 0.14, 0);
    benchGroup.add(rimTrim);

    const grid = new THREE.GridHelper(7.4, 16, 0x1e3a5f, 0x132440);
    grid.position.set(0, DECK_Y + 0.004, 0);
    benchGroup.add(grid);
    scene.add(benchGroup);

    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);
    dynamicGroupRef.current = dynamicGroup;

    const controls = new OrbitControls(camera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.target.set(0, 1.32, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxDistance = 16;
    controls.minDistance = 4.2;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();
    controlsRef.current = controls;

    // On-demand coalesced rendering with software-WebGL afterDraw pacing
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let unmounted = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      if (!sync) {
        frameId = window.setTimeout(cb, 24);
        return;
      }
      let polls = 0;
      const poll = () => {
        if (unmounted) {
          gl.deleteSync(sync);
          return;
        }
        polls += 1;
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED && polls < 40) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 24);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (unmounted) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame(() => {
        if (unmounted) return;
        renderDirty = false;
        if (controls.enableDamping) {
          controls.update();
        }
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !unmounted) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };
    requestRenderRef.current = requestRender;

    controls.addEventListener('change', requestRender);

    const ro = new ResizeObserver(() => {
      if (!container || unmounted) return;
      const nw = container.clientWidth || 1000;
      const nh = container.clientHeight || 720;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestRender();
    });
    ro.observe(container);

    requestRender();

    return () => {
      unmounted = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('change', requestRender);
      unregisterSceneCamera();
      controls.dispose();
      disposeObject3D(dynamicGroup);
      disposeObject3D(benchGroup);
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Camera framing when viewMode or mode changes
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    if (viewMode === '2d') {
      camera.position.set(0.15, 1.38, 10.6);
      controls.target.set(0.15, 1.32, 0);
      controls.enableRotate = false;
    } else {
      controls.enableRotate = true;
      if (params.mode === 'particle_deflection') {
        camera.position.set(0.2, 2.08, 9.7);
        controls.target.set(0.08, 1.38, 0);
      } else if (params.mode === 'geometries_boundary') {
        camera.position.set(1.45, 2.42, 8.7);
        controls.target.set(0.08, 1.42, 0);
      } else if (params.mode === 'energy_work') {
        camera.position.set(0.35, 2.35, 9.8);
        controls.target.set(0.1, 1.32, 0);
      } else {
        camera.position.set(0.45, 2.35, 9.5);
        controls.target.set(0.18, 1.3, 0);
      }
    }
    controls.update();
    requestRenderRef.current();
  }, [viewMode, params.mode]);

  // Rebuild dynamic 3D capacitor apparatus on state updates
  useEffect(() => {
    const group = dynamicGroupRef.current;
    if (!group) return;

    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      disposeObject3D(child);
    }

    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xd99b66,
      roughness: 0.26,
      metalness: 0.88,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.24,
      metalness: 0.86,
    });
    const trimPosMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.5,
    });
    const trimNegMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.5,
    });

    // =========================================================================
    // MODE 1: PARALLEL-PLATE CAPACITOR LAB (10.3.A.1–3)
    // =========================================================================
    if (params.mode === 'parallel_plate') {
      const res = evaluation.parallel;
      const capX = -0.58;
      const plateSide = 1.5 + ((params.areaCm2 - 200) / 2300) * 0.85; // 1.50 .. 2.35
      const plateDepth = 1.15 + ((params.areaCm2 - 200) / 2300) * 0.55;
      const plateThick = 0.09;
      const gapVisual = 0.42 + ((params.separationMm - 0.5) / 4.5) * 1.1; // 0.42 .. 1.52
      const botY = 0.78;
      const topY = botY + gapVisual;

      // Insulating support posts for bottom plate & side guide rail for top plate
      group.add(makeInsulatingPost(capX - plateSide * 0.32, botY - plateThick / 2, 0.3, 0.055));
      group.add(makeInsulatingPost(capX + plateSide * 0.32, botY - plateThick / 2, -0.3, 0.055));

      // Vertical micrometer guide pillar holding adjustable top plate
      const railX = capX - plateSide / 2 - 0.28;
      const railMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.7 });
      const railPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.75, 14), railMat);
      railPost.position.set(railX, DECK_Y + 1.375, 0);
      group.add(railPost);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.14), railMat);
      arm.position.set(railX + 0.16, topY, 0);
      group.add(arm);

      // Bottom plate (-Q)
      const botPlate = new THREE.Mesh(
        new THREE.BoxGeometry(plateSide, plateThick, plateDepth),
        steelMat,
      );
      botPlate.position.set(capX, botY, 0);
      group.add(botPlate);
      const botTrim = new THREE.Mesh(
        new THREE.BoxGeometry(plateSide + 0.03, 0.028, plateDepth + 0.03),
        trimNegMat,
      );
      botTrim.position.set(capX, botY - plateThick / 2 - 0.01, 0);
      group.add(botTrim);

      // Top plate (+Q)
      const topPlate = new THREE.Mesh(
        new THREE.BoxGeometry(plateSide, plateThick, plateDepth),
        copperMat,
      );
      topPlate.position.set(capX, topY, 0);
      group.add(topPlate);
      const topTrim = new THREE.Mesh(
        new THREE.BoxGeometry(plateSide + 0.03, 0.028, plateDepth + 0.03),
        trimPosMat,
      );
      topTrim.position.set(capX, topY + plateThick / 2 + 0.01, 0);
      group.add(topTrim);

      // Dielectric slab when κ > 1.05
      if (params.dielectricKappa > 1.05) {
        const slabH = Math.max(0.14, gapVisual - plateThick - 0.05);
        const slabMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0369a1,
          emissiveIntensity: 0.18,
          transparent: true,
          opacity: 0.28 + Math.min(0.28, (params.dielectricKappa - 1) * 0.06),
          roughness: 0.2,
          metalness: 0.05,
          depthWrite: false,
        });
        const slab = new THREE.Mesh(
          new THREE.BoxGeometry(plateSide * 0.94, slabH, plateDepth * 0.9),
          slabMat,
        );
        slab.position.set(capX, (botY + topY) / 2, 0);
        slab.renderOrder = 8;
        group.add(slab);

        const slabBadge = makeLabelSprite(
          `DIELECTRIC κ = ${params.dielectricKappa.toFixed(1)}`,
          '#7dd3fc',
          'rgba(6, 22, 42, 0.9)',
          'rgba(56, 189, 248, 0.6)',
          0.18,
        );
        slabBadge.position.set(capX, (botY + topY) / 2, plateDepth * 0.64);
        group.add(slabBadge);
      }

      // Surface charge markers (+Q on inner bottom face of top plate, -Q on inner top face of bottom plate)
      if (params.showChargeMarkers) {
        const cols = Math.max(3, Math.min(7, Math.round(3 + res.chargeNc / 4.5)));
        for (let i = 0; i < cols; i++) {
          const fx = (i / (cols - 1) - 0.5) * (plateSide * 0.8);
          const posBead = makeChargeBead(true, 0.048);
          posBead.position.set(capX + fx, topY - plateThick / 2 - 0.035, plateDepth * 0.44);
          group.add(posBead);

          const negBead = makeChargeBead(false, 0.048);
          negBead.position.set(capX + fx, botY + plateThick / 2 + 0.035, plateDepth * 0.44);
          group.add(negBead);
        }
      }

      // Uniform Electric Field Arrows between plates (10.3.A.3)
      if (params.showFieldArrows) {
        const arrowCount = Math.max(3, Math.min(6, Math.round(plateSide * 2.1)));
        const arrowLen = Math.max(0.22, gapVisual - plateThick - 0.16);
        const startY = topY - plateThick / 2 - 0.08;
        const fieldColor = res.electricFieldKvPerM > 8 ? 0xf59e0b : 0x38bdf8;
        for (let i = 0; i < arrowCount; i++) {
          const fx = (i / (arrowCount - 1) - 0.5) * (plateSide * 0.72);
          group.add(
            makeArrow3D(
              new THREE.Vector3(capX + fx, startY, 0),
              new THREE.Vector3(0, -1, 0),
              arrowLen,
              fieldColor,
              0.02,
            ),
          );
        }

        // Edge fringing arcs (10.3.A.3: constant except near plate edges)
        if (params.showFringing) {
          [-1, 1].forEach(side => {
            const edgeX = capX + side * (plateSide / 2 + 0.03);
            const bulgeX = edgeX + side * (0.24 + gapVisual * 0.18);
            const pts = [
              new THREE.Vector3(edgeX, topY - 0.04, 0),
              new THREE.Vector3(bulgeX, (topY + botY) / 2, 0),
              new THREE.Vector3(edgeX, botY + 0.04, 0),
            ];
            const fringeMesh = makeWireTube(pts, 0x94a3b8, 0.012, false);
            group.add(fringeMesh);
          });
        }
      }

      // Optional Gaussian Pillbox (10.3.A.3.i)
      if (params.showGaussianPillbox) {
        const pillH = Math.min(0.68, gapVisual * 0.65 + 0.25);
        const pill = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, pillH, 24),
          new THREE.MeshStandardMaterial({
            color: 0x10b981,
            emissive: 0x059669,
            emissiveIntensity: 0.3,
            transparent: true,
            opacity: 0.28,
            roughness: 0.2,
            depthWrite: false,
          }),
        );
        pill.position.set(capX, topY - pillH * 0.22, 0);
        pill.renderOrder = 12;
        group.add(pill);

        const pillRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.32, 0.014, 8, 28),
          new THREE.MeshBasicMaterial({ color: 0x34d399 }),
        );
        pillRing.rotation.x = Math.PI / 2;
        pillRing.position.set(capX, topY - pillH * 0.72, 0);
        group.add(pillRing);

        const pillLabel = makeLabelSprite(
          'GAUSSIAN PILLBOX: E = σ / (κ ε₀)',
          '#6ee7b7',
          'rgba(4, 24, 20, 0.94)',
          'rgba(16, 185, 129, 0.7)',
          0.19,
        );
        pillLabel.position.set(capX, topY + 0.56, 0.2);
        group.add(pillLabel);
      }

      // Battery pack & wiring on right side (compactly framed inside clear central stage)
      const battX = 1.68;
      const connected = params.constraint === 'battery_const_v';
      group.add(makeBatteryPack(battX, 0, res.voltageV, connected));

      // Top & bottom connecting leads
      const plateRightX = capX + plateSide / 2;
      const topWireEndX = connected ? battX - 0.14 : battX - 0.54;
      group.add(
        makeWireTube(
          [
            new THREE.Vector3(plateRightX, topY, 0),
            new THREE.Vector3((plateRightX + topWireEndX) / 2, topY + 0.18, 0),
            new THREE.Vector3(topWireEndX, connected ? 1.02 : topY - 0.12, 0),
          ],
          0xf43f5e,
          0.024,
          connected,
        ),
      );
      group.add(
        makeWireTube(
          [
            new THREE.Vector3(plateRightX, botY, 0),
            new THREE.Vector3((plateRightX + battX) / 2, botY - 0.14, 0),
            new THREE.Vector3(battX + 0.14, connected ? 1.02 : botY - 0.14, 0),
          ],
          0x38bdf8,
          0.024,
          connected,
        ),
      );

      // Floating Top + Bottom Readout Badges
      const topBadge = makeLabelSprite(
        `+Q = +${res.chargeNc.toFixed(2)} nC · ΔV = ${res.voltageV.toFixed(1)} V`,
        '#fda4af',
        'rgba(18, 8, 22, 0.92)',
        'rgba(244, 63, 94, 0.65)',
        0.21,
      );
      topBadge.position.set(capX, topY + (params.showGaussianPillbox ? 0.9 : 0.44), 0);
      group.add(topBadge);

      const deckBadge = makeLabelSprite(
        `C = ${res.capacitancePf.toFixed(0)} pF · E = ${res.electricFieldKvPerM.toFixed(1)} kV/m · U = ${res.energyNj.toFixed(1)} nJ`,
        '#6ee7b7',
        'rgba(5, 18, 28, 0.94)',
        'rgba(16, 185, 129, 0.6)',
        0.21,
      );
      deckBadge.position.set(0.15, DECK_Y + 0.24, 1.35);
      group.add(deckBadge);
    }

    // =========================================================================
    // MODE 2: CHARGED PARTICLE DEFLECTION PROJECTILE (10.3.A.3.iii)
    // =========================================================================
    else if (params.mode === 'particle_deflection') {
      const res = evaluation.deflection;
      const plateLenW = 2.15 + ((res.lengthCm - 6) / 10) * 1.05; // 2.15 .. 3.20
      const gapW = 1.0 + ((res.separationCm - 2) / 6) * 0.9; // 1.00 .. 1.90
      const centerY = 1.52;
      const topY = centerY + gapW / 2;
      const botY = centerY - gapW / 2;
      const startX = -plateLenW / 2;
      const endX = plateLenW / 2;

      // Bottom & Top Deflector Plates
      const botPlate = new THREE.Mesh(new THREE.BoxGeometry(plateLenW, 0.08, 1.2), steelMat);
      botPlate.position.set(0, botY - 0.04, 0);
      group.add(botPlate);
      const botTrim = new THREE.Mesh(new THREE.BoxGeometry(plateLenW + 0.03, 0.025, 1.24), trimNegMat);
      botTrim.position.set(0, botY - 0.085, 0);
      group.add(botTrim);

      const topPlate = new THREE.Mesh(new THREE.BoxGeometry(plateLenW, 0.08, 1.2), copperMat);
      topPlate.position.set(0, topY + 0.04, 0);
      group.add(topPlate);
      const topTrim = new THREE.Mesh(new THREE.BoxGeometry(plateLenW + 0.03, 0.025, 1.24), trimPosMat);
      topTrim.position.set(0, topY + 0.085, 0);
      group.add(topTrim);

      group.add(makeInsulatingPost(-plateLenW * 0.34, botY - 0.08, 0.3, 0.05));
      group.add(makeInsulatingPost(plateLenW * 0.34, botY - 0.08, -0.3, 0.05));

      // Particle Injector Gun on the Left
      const gunX = startX - 0.68;
      const gunBarrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.13, 0.5, 16),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.8 }),
      );
      gunBarrel.rotation.z = Math.PI / 2;
      gunBarrel.position.set(gunX, centerY, 0);
      group.add(gunBarrel);
      group.add(makeInsulatingPost(gunX, centerY - 0.12, 0, 0.05));

      // Phosphor Detector Screen on the Right
      const screenX = endX + 0.64;
      const screenFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, gapW + 0.5, 1.24),
        new THREE.MeshStandardMaterial({
          color: 0x0f2a24,
          emissive: 0x064e3b,
          emissiveIntensity: 0.35,
          roughness: 0.4,
          metalness: 0.3,
        }),
      );
      screenFrame.position.set(screenX, centerY, 0);
      group.add(screenFrame);
      group.add(makeInsulatingPost(screenX, centerY - (gapW + 0.5) / 2, 0, 0.05));

      // Uniform downward E arrows inside deflector
      if (params.showFieldArrows) {
        for (let i = 0; i < 5; i++) {
          const fx = startX + ((i + 0.5) / 5) * plateLenW;
          group.add(
            makeArrow3D(
              new THREE.Vector3(fx, topY - 0.06, -0.25),
              new THREE.Vector3(0, -1, 0),
              gapW - 0.12,
              0x38bdf8,
              0.016,
            ),
          );
        }
      }

      // Map cm coordinates to 3D world coordinates
      const mapX = (xCm: number) => startX + (xCm / res.lengthCm) * plateLenW;
      const mapY = (yCm: number) => centerY + (yCm / res.separationCm) * gapW;

      // Dotted center axis (zero deflection reference)
      const axisPts = [
        new THREE.Vector3(gunX + 0.32, centerY, 0.02),
        new THREE.Vector3(screenX - 0.06, centerY, 0.02),
      ];
      group.add(makeWireTube(axisPts, 0x334155, 0.01, false));

      // Glowing parabolic trajectory tube
      const trajColor =
        res.particleId === 'electron' ? 0x38bdf8 : res.particleId === 'proton' ? 0xf43f5e : 0xf59e0b;
      const worldPts: THREE.Vector3[] = [new THREE.Vector3(gunX + 0.32, centerY, 0.05)];
      for (const pt of res.trajectory) {
        worldPts.push(new THREE.Vector3(mapX(pt.xCm), mapY(pt.yCm), 0.05));
      }
      // If it exited cleanly, extrapolate straight tangent line to detector screen
      if (!res.hitPlate) {
        const last = res.trajectory[res.trajectory.length - 1];
        const slopeWorld =
          ((Math.tan((res.exitAngleDeg * Math.PI) / 180) * res.lengthCm) / res.separationCm) *
          (gapW / plateLenW);
        const dxScreen = screenX - 0.06 - mapX(last.xCm);
        const screenHitY = Math.max(
          centerY - (gapW + 0.45) / 2,
          Math.min(centerY + (gapW + 0.45) / 2, mapY(last.yCm) + slopeWorld * dxScreen),
        );
        worldPts.push(new THREE.Vector3(screenX - 0.06, screenHitY, 0.05));

        const spot = new THREE.Mesh(
          new THREE.SphereGeometry(0.075, 16, 16),
          new THREE.MeshBasicMaterial({ color: 0x34d399 }),
        );
        spot.position.set(screenX - 0.06, screenHitY, 0.05);
        group.add(spot);
      }
      group.add(makeWireTube(worldPts, trajColor, 0.026, true));

      // Live Particle Sphere + Velocity & Force Arrows at current progress
      const px = mapX(res.currentXCm);
      const py = mapY(res.currentYCm);
      const particleMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 20, 20),
        new THREE.MeshStandardMaterial({
          color: trajColor,
          emissive: trajColor,
          emissiveIntensity: 0.75,
          roughness: 0.2,
          metalness: 0.25,
        }),
      );
      particleMesh.position.set(px, py, 0.05);
      group.add(particleMesh);

      // Force arrow F_E = qE (constant vertical direction)
      const fDirY = res.chargeSign < 0 ? 1 : -1;
      group.add(
        makeArrow3D(
          new THREE.Vector3(px, py, 0.05),
          new THREE.Vector3(0, fDirY, 0),
          0.52,
          0xf59e0b,
          0.022,
        ),
      );

      // Labels
      const topPlateLbl = makeLabelSprite(
        `+ Plate (+${(res.voltageV / 2).toFixed(0)} V) · E = ${res.eFieldKvPerM.toFixed(1)} kV/m ↓`,
        '#fda4af',
        'rgba(18, 8, 22, 0.92)',
        'rgba(244, 63, 94, 0.65)',
        0.2,
      );
      topPlateLbl.position.set(0, topY + 0.44, 0);
      group.add(topPlateLbl);

      const statusLbl = makeLabelSprite(
        res.hitPlate
          ? `${res.particleName} STRIKES PLATE at x = ${res.hitXCm?.toFixed(1)} cm`
          : `${res.particleName}: Δy = ${res.deflectionAtExitCm >= 0 ? '+' : ''}${res.deflectionAtExitCm.toFixed(2)} cm · θ = ${res.exitAngleDeg.toFixed(1)}°`,
        res.hitPlate ? '#fcd34d' : '#6ee7b7',
        'rgba(5, 18, 28, 0.94)',
        res.hitPlate ? 'rgba(245, 158, 11, 0.75)' : 'rgba(16, 185, 129, 0.65)',
        0.21,
      );
      statusLbl.position.set(0, DECK_Y + 0.24, 1.35);
      group.add(statusLbl);
    }

    // =========================================================================
    // MODE 3: STORED ENERGY U_C = ½QΔV & MECHANICAL PLATE PULL (10.3.A.4–5)
    // =========================================================================
    else if (params.mode === 'energy_work') {
      const res = evaluation.energy;
      const isCharging = res.subMode === 'charging_integral';
      const capX = -0.14;
      const plateW = 1.82;
      const plateD = 1.35;
      const botY = 0.76;
      const gapVisual = isCharging ? 0.95 : 0.5 * res.pullFactor; // 0.50 .. 1.50
      const topY = botY + gapVisual;

      group.add(makeInsulatingPost(capX - 0.58, botY - 0.045, 0.25, 0.052));
      group.add(makeInsulatingPost(capX + 0.58, botY - 0.045, -0.25, 0.052));

      const botPlate = new THREE.Mesh(new THREE.BoxGeometry(plateW, 0.09, plateD), steelMat);
      botPlate.position.set(capX, botY, 0);
      group.add(botPlate);
      const topPlate = new THREE.Mesh(new THREE.BoxGeometry(plateW, 0.09, plateD), copperMat);
      topPlate.position.set(capX, topY, 0);
      group.add(topPlate);

      // Glowing field-energy volume inside the gap (brightness proportional to energy density)
      const energyRatio = isCharging
        ? res.chargeFrac * res.chargeFrac
        : res.pulledEnergyMicroJ / Math.max(0.1, res.baseEnergyMicroJ * 2.5);
      const glowVol = new THREE.Mesh(
        new THREE.BoxGeometry(plateW * 0.92, Math.max(0.12, gapVisual - 0.12), plateD * 0.88),
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xd97706,
          emissiveIntensity: 0.25 + Math.min(0.65, energyRatio * 0.7),
          transparent: true,
          opacity: 0.12 + Math.min(0.32, energyRatio * 0.3),
          depthWrite: false,
        }),
      );
      glowVol.position.set(capX, (botY + topY) / 2, 0);
      glowVol.renderOrder = 6;
      group.add(glowVol);

      // Surface charges
      const qFracVis = isCharging ? res.chargeFrac : res.pulledChargeNc / Math.max(1, res.baseChargeNc);
      const beadCount = Math.max(1, Math.min(7, Math.round(qFracVis * 6)));
      if (qFracVis > 0.05) {
        for (let i = 0; i < beadCount; i++) {
          const fx = beadCount === 1 ? 0 : (i / (beadCount - 1) - 0.5) * (plateW * 0.76);
          const posB = makeChargeBead(true, 0.048);
          posB.position.set(capX + fx, topY - 0.08, plateD * 0.44);
          group.add(posB);
          const negB = makeChargeBead(false, 0.048);
          negB.position.set(capX + fx, botY + 0.08, plateD * 0.44);
          group.add(negB);
        }
      }

      if (isCharging) {
        // Battery wired on right with animated charge transfer pulse along wire
        const battX = 1.66;
        group.add(makeBatteryPack(battX, 0, res.baseVoltageV, true));
        const topWirePts = [
          new THREE.Vector3(battX - 0.14, 1.02, 0),
          new THREE.Vector3(1.12, topY + 0.22, 0),
          new THREE.Vector3(capX + plateW / 2, topY, 0),
        ];
        const curveTop = new THREE.CatmullRomCurve3(topWirePts);
        group.add(makeWireTube(topWirePts, 0xf43f5e, 0.024, true));
        group.add(
          makeWireTube(
            [
              new THREE.Vector3(battX + 0.14, 1.02, 0),
              new THREE.Vector3(1.18, botY - 0.16, 0),
              new THREE.Vector3(capX + plateW / 2, botY, 0),
            ],
            0x38bdf8,
            0.024,
            true,
          ),
        );

        // Moving incremental dq pulse when charging < 100%
        if (res.chargeFrac > 0.01 && res.chargeFrac < 0.995) {
          const p = curveTop.getPoint(flowPhase);
          const pulse = new THREE.Mesh(
            new THREE.SphereGeometry(0.08, 14, 14),
            new THREE.MeshBasicMaterial({ color: 0xfde047 }),
          );
          pulse.position.copy(p);
          group.add(pulse);
        }

        // 3D Energy Bar Column on Left (framed cleanly inside central stage)
        const barX = -1.72;
        const maxBarH = 1.75;
        const fillH = Math.max(0.04, res.chargeFrac * res.chargeFrac * maxBarH);
        const frameBar = new THREE.Mesh(
          new THREE.BoxGeometry(0.3, maxBarH, 0.2),
          new THREE.MeshStandardMaterial({
            color: 0x1e293b,
            transparent: true,
            opacity: 0.45,
            roughness: 0.5,
          }),
        );
        frameBar.position.set(barX, DECK_Y + maxBarH / 2 + 0.04, 0);
        group.add(frameBar);

        const fillBar = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, fillH, 0.16),
          new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0xd97706,
            emissiveIntensity: 0.55,
            roughness: 0.25,
          }),
        );
        fillBar.position.set(barX, DECK_Y + fillH / 2 + 0.04, 0);
        group.add(fillBar);

        const barLbl = makeLabelSprite(
          `U_C = ${res.currentStoredEnergyMicroJ.toFixed(2)} μJ`,
          '#fde68a',
          'rgba(22, 16, 4, 0.92)',
          'rgba(245, 158, 11, 0.7)',
          0.18,
        );
        barLbl.position.set(barX + 0.12, DECK_Y + maxBarH + 0.32, 0);
        group.add(barLbl);
      } else {
        // Plate Pull Mechanical Work mode: handle + upward F_ext arrow + downward F_plate arrow
        const handleRod = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.045, 0.45, 14),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.75 }),
        );
        handleRod.position.set(capX, topY + 0.26, 0);
        group.add(handleRod);

        // External upward pull arrow F_ext
        group.add(
          makeArrow3D(
            new THREE.Vector3(capX, topY + 0.42, 0),
            new THREE.Vector3(0, 1, 0),
            0.55 + (res.pullFactor - 1) * 0.15,
            0x10b981,
            0.03,
          ),
        );
        // Opposing electrostatic attraction arrow F_plate pulling top plate down
        group.add(
          makeArrow3D(
            new THREE.Vector3(capX + 0.48, topY - 0.06, 0.3),
            new THREE.Vector3(0, -1, 0),
            Math.max(0.26, 0.55 * res.plateForceNormalized),
            0xf43f5e,
            0.025,
          ),
        );

        const pullLbl = makeLabelSprite(
          `F_ext PULL (d = ${res.pullFactor.toFixed(1)} d₀) · W_ext = +${res.externalMechanicalWorkMicroJ.toFixed(2)} μJ`,
          '#6ee7b7',
          'rgba(4, 24, 18, 0.94)',
          'rgba(16, 185, 129, 0.75)',
          0.2,
        );
        pullLbl.position.set(capX, topY + 1.24, 0);
        group.add(pullLbl);

        const battX = 1.66;
        const connected = res.constraint === 'battery_const_v';
        group.add(makeBatteryPack(battX, 0, res.baseVoltageV, connected));
        if (connected) {
          group.add(
            makeWireTube(
              [
                new THREE.Vector3(capX + plateW / 2, topY, 0),
                new THREE.Vector3(1.12, topY + 0.12, 0),
                new THREE.Vector3(battX - 0.14, 1.02, 0),
              ],
              0xf43f5e,
              0.024,
              true,
            ),
          );
          group.add(
            makeWireTube(
              [
                new THREE.Vector3(capX + plateW / 2, botY, 0),
                new THREE.Vector3(1.18, botY - 0.14, 0),
                new THREE.Vector3(battX + 0.14, 1.02, 0),
              ],
              0x38bdf8,
              0.024,
              true,
            ),
          );
        }
      }

      const deckBadge = makeLabelSprite(
        isCharging
          ? `U_C = ∫(q/C)dq = ½QΔV = ${res.currentStoredEnergyMicroJ.toFixed(2)} μJ`
          : `ΔU_C = ${res.deltaEnergyMicroJ >= 0 ? '+' : ''}${res.deltaEnergyMicroJ.toFixed(2)} μJ · W_ext = +${res.externalMechanicalWorkMicroJ.toFixed(2)} μJ · W_batt = ${res.batteryWorkMicroJ.toFixed(2)} μJ`,
        '#fde68a',
        'rgba(14, 16, 30, 0.94)',
        'rgba(245, 158, 11, 0.65)',
        0.2,
      );
      deckBadge.position.set(0.1, DECK_Y + 0.24, 1.35);
      group.add(deckBadge);
    }

    // =========================================================================
    // MODE 4: BOUNDARY STATEMENT — 3 CAPACITOR GEOMETRIES
    // =========================================================================
    else {
      const res = evaluation.geometry;
      const centerY = 1.56;
      const aNorm = 0.26 + ((res.innerRadiusMm - 4) / 14) * 0.28; // 0.26 .. 0.54
      const bNorm = Math.max(aNorm + 0.34, 0.72 + ((res.outerRadiusMm - 12) / 28) * 0.68); // 0.72 .. 1.40

      if (res.geometryId === 'parallel') {
        const gap = Math.max(0.45, (bNorm - aNorm) * 1.15);
        const topY = centerY + gap / 2;
        const botY = centerY - gap / 2;
        const pW = 2.6;
        const pD = 1.6;
        group.add(makeInsulatingPost(-0.8, botY - 0.05, 0.25, 0.055));
        group.add(makeInsulatingPost(0.8, botY - 0.05, -0.25, 0.055));

        const topP = new THREE.Mesh(new THREE.BoxGeometry(pW, 0.09, pD), copperMat);
        topP.position.set(0, topY, 0);
        group.add(topP);
        const botP = new THREE.Mesh(new THREE.BoxGeometry(pW, 0.09, pD), steelMat);
        botP.position.set(0, botY, 0);
        group.add(botP);

        if (res.kappa > 1.05) {
          const slab = new THREE.Mesh(
            new THREE.BoxGeometry(pW * 0.94, gap - 0.14, pD * 0.92),
            new THREE.MeshStandardMaterial({
              color: 0x38bdf8,
              transparent: true,
              opacity: 0.28,
              depthWrite: false,
            }),
          );
          slab.position.set(0, centerY, 0);
          group.add(slab);
        }

        for (let i = 0; i < 5; i++) {
          const fx = (i / 4 - 0.5) * 1.9;
          group.add(
            makeArrow3D(
              new THREE.Vector3(fx, topY - 0.08, 0),
              new THREE.Vector3(0, -1, 0),
              gap - 0.18,
              0xf59e0b,
              0.02,
            ),
          );
        }
      } else if (res.geometryId === 'cylindrical') {
        // Cutaway Coaxial Cylindrical Capacitor aligned along X axis
        const cylLen = 2.1 + ((res.lengthCm - 5) / 35) * 1.1; // 2.1 .. 3.2
        group.add(makeInsulatingPost(-cylLen * 0.34, centerY - bNorm, 0, 0.058));
        group.add(makeInsulatingPost(cylLen * 0.34, centerY - bNorm, 0, 0.058));

        // Inner solid copper core (radius a)
        const innerCore = new THREE.Mesh(
          new THREE.CylinderGeometry(aNorm, aNorm, cylLen + 0.35, 24),
          copperMat,
        );
        innerCore.rotation.z = Math.PI / 2;
        innerCore.position.set(0, centerY, 0);
        group.add(innerCore);

        // Cutaway outer cylindrical shell (open arc facing +Z camera)
        const outerShellGeo = new THREE.CylinderGeometry(
          bNorm,
          bNorm,
          cylLen,
          28,
          1,
          true,
          Math.PI * 0.38,
          Math.PI * 1.24,
        );
        const outerShellMat = new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          roughness: 0.28,
          metalness: 0.82,
          side: THREE.DoubleSide,
        });
        const outerShell = new THREE.Mesh(outerShellGeo, outerShellMat);
        outerShell.rotation.z = Math.PI / 2;
        outerShell.position.set(0, centerY, 0);
        group.add(outerShell);

        // End rings aligned with cutaway outer wall arc
        const ringMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.35,
          roughness: 0.35,
          metalness: 0.5,
          side: THREE.DoubleSide,
        });
        [-cylLen / 2, cylLen / 2].forEach(ex => {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(bNorm * 0.93, bNorm * 1.04, 28, 1, -Math.PI * 0.62, Math.PI * 1.24),
            ringMat,
          );
          ring.rotation.y = Math.PI / 2;
          ring.position.set(ex, centerY, 0);
          group.add(ring);
        });

        // Translucent dielectric sleeve if κ > 1.05
        if (res.kappa > 1.05) {
          const sleeve = new THREE.Mesh(
            new THREE.CylinderGeometry(bNorm * 0.94, bNorm * 0.94, cylLen * 0.94, 30, 1, true, Math.PI * 0.38, Math.PI * 1.24),
            new THREE.MeshStandardMaterial({
              color: 0x38bdf8,
              transparent: true,
              opacity: 0.24,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          );
          sleeve.rotation.z = Math.PI / 2;
          sleeve.position.set(0, centerY, 0);
          group.add(sleeve);
        }

        // Radial 1/r electric field arrows emanating from inner core across open front cutaway
        const xSlices = [-cylLen * 0.3, 0, cylLen * 0.3];
        const angles = [-0.55, 0, 0.55, Math.PI * 0.5, -Math.PI * 0.5];
        const radLen = Math.max(0.22, bNorm - aNorm - 0.12);
        for (const sx of xSlices) {
          for (const ang of angles) {
            const dy = Math.sin(ang);
            const dz = Math.cos(ang);
            if (dz < -0.15) continue;
            const orig = new THREE.Vector3(sx, centerY + dy * (aNorm + 0.04), dz * (aNorm + 0.04));
            group.add(makeArrow3D(orig, new THREE.Vector3(0, dy, dz), radLen, 0xf59e0b, 0.017));
          }
          // + charge markers on inner core front
          const pBead = makeChargeBead(true, 0.044);
          pBead.position.set(sx, centerY, aNorm + 0.035);
          group.add(pBead);
        }
      } else {
        // Cutaway Concentric Spherical Capacitor
        group.add(makeInsulatingPost(0, centerY - bNorm, 0, 0.065));

        const innerSphere = new THREE.Mesh(new THREE.SphereGeometry(aNorm, 32, 24), copperMat);
        innerSphere.position.set(0, centerY, 0);
        group.add(innerSphere);

        // Back-hemisphere cutaway outer conducting shell
        const outerSphereGeo = new THREE.SphereGeometry(
          bNorm,
          36,
          24,
          Math.PI,
          Math.PI,
          0,
          Math.PI,
        );
        const outerSphere = new THREE.Mesh(
          outerSphereGeo,
          new THREE.MeshStandardMaterial({
            color: 0x94a3b8,
            roughness: 0.26,
            metalness: 0.84,
            side: THREE.DoubleSide,
          }),
        );
        outerSphere.position.set(0, centerY, 0);
        group.add(outerSphere);

        // Cutaway circular rim showing metal shell wall
        const cutRing = new THREE.Mesh(
          new THREE.TorusGeometry(bNorm, 0.042, 12, 48),
          trimNegMat,
        );
        cutRing.position.set(0, centerY, 0);
        group.add(cutRing);

        if (res.kappa > 1.05) {
          const diSphere = new THREE.Mesh(
            new THREE.SphereGeometry(bNorm * 0.94, 28, 20, Math.PI, Math.PI),
            new THREE.MeshStandardMaterial({
              color: 0x38bdf8,
              transparent: true,
              opacity: 0.24,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          );
          diSphere.position.set(0, centerY, 0);
          group.add(diSphere);
        }

        // Radial 1/r² electric field arrows in XY cutaway plane
        const radLen = Math.max(0.22, bNorm - aNorm - 0.14);
        for (let i = 0; i < 10; i++) {
          const theta = (i / 10) * Math.PI * 2;
          const dx = Math.cos(theta);
          const dy = Math.sin(theta);
          const orig = new THREE.Vector3(dx * (aNorm + 0.04), centerY + dy * (aNorm + 0.04), 0.02);
          group.add(makeArrow3D(orig, new THREE.Vector3(dx, dy, 0), radLen, 0xf59e0b, 0.019));

          if (i % 2 === 0) {
            const pB = makeChargeBead(true, 0.042);
            pB.position.set(dx * (aNorm + 0.03), centerY + dy * (aNorm + 0.03), 0.08);
            group.add(pB);
            const nB = makeChargeBead(false, 0.042);
            nB.position.set(dx * (bNorm - 0.03), centerY + dy * (bNorm - 0.03), 0.08);
            group.add(nB);
          }
        }
      }

      const geomTopLbl = makeLabelSprite(
        `${res.geometryName} · ${res.formulaSymbolic}`,
        '#7dd3fc',
        'rgba(7, 15, 31, 0.94)',
        'rgba(56, 189, 248, 0.65)',
        0.21,
      );
      geomTopLbl.position.set(0, centerY + bNorm + 0.44, 0);
      group.add(geomTopLbl);

      const geomDeckLbl = makeLabelSprite(
        `C = ${res.capacitancePf.toFixed(1)} pF · E(a) = ${res.eInnerKvPerM.toFixed(1)} kV/m · E(b) = ${res.eOuterKvPerM.toFixed(1)} kV/m`,
        '#fde68a',
        'rgba(14, 16, 30, 0.94)',
        'rgba(245, 158, 11, 0.65)',
        0.2,
      );
      geomDeckLbl.position.set(0, DECK_Y + 0.24, 1.35);
      group.add(geomDeckLbl);
    }

    requestRenderRef.current();
  }, [params, evaluation, flowPhase]);

  return (
    <div
      ref={mountRef}
      data-testid="capacitors103-viewport"
      className="w-full h-full cursor-grab active:cursor-grabbing"
    />
  );
};

export default Capacitors103Viewport;
