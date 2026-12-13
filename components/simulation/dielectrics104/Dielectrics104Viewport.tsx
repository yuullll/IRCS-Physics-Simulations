'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  DIELECTRIC_MATERIALS,
  Dielectrics104Config,
  Dielectrics104Metrics,
  getMysterySample,
} from '@/lib/physics/dielectrics-10-4';

interface Dielectrics104ViewportProps {
  config: Dielectrics104Config;
  metrics: Dielectrics104Metrics;
  viewMode: '3d' | '2d';
  isPlaying: boolean;
  animPhase: number;
}

function createBrushedMetalBump(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y++) {
    const v = 112 + ((y * 37) % 32);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 128, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(2, 6, 23, 0.58)');
  grad.addColorStop(0.65, 'rgba(2, 6, 23, 0.22)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function makeLabelSprite(
  text: string,
  accentColor: string,
  subtext?: string
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const mainFont = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  const subFont = '600 20px "IBM Plex Mono", ui-monospace, monospace';

  ctx.font = mainFont;
  const mainW = ctx.measureText(text).width;
  let subW = 0;
  if (subtext) {
    ctx.font = subFont;
    subW = ctx.measureText(subtext).width;
  }

  const padX = 24;
  const w = Math.max(120, Math.ceil(Math.max(mainW, subW) + padX * 2));
  const h = subtext ? 78 : 50;
  canvas.width = w;
  canvas.height = h;

  const r = 12;
  ctx.fillStyle = 'rgba(7, 16, 34, 0.90)';
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(w - r, 0);
  ctx.quadraticCurveTo(w, 0, w, r);
  ctx.lineTo(w, h - r);
  ctx.quadraticCurveTo(w, h, w - r, h);
  ctx.lineTo(r, h);
  ctx.quadraticCurveTo(0, h, 0, h - r);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.font = mainFont;
  ctx.fillText(text, w / 2, subtext ? 26 : h / 2 + 1);

  if (subtext) {
    ctx.fillStyle = accentColor;
    ctx.font = subFont;
    ctx.fillText(subtext, w / 2, 55);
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
  const scale = 0.0062;
  sprite.scale.set(w * scale, h * scale, 1);
  sprite.renderOrder = 30;
  return sprite;
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => m?.dispose());
    } else if (obj instanceof THREE.Line) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => m?.dispose());
    } else if (obj instanceof THREE.Sprite) {
      obj.material.map?.dispose();
      obj.material.dispose();
    }
  });
}

function createArrow3D(
  length: number,
  colorHex: number,
  shaftRadius = 0.028,
  headRadius = 0.075,
  headLen = 0.2
): THREE.Group {
  const g = new THREE.Group();
  const clampedLen = Math.max(0.24, length);
  const sLen = Math.max(0.06, clampedLen - headLen);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.32,
    roughness: 0.35,
    metalness: 0.2,
  });

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(shaftRadius, shaftRadius, sLen, 12),
    mat
  );
  shaft.position.y = -sLen / 2;
  g.add(shaft);

  const head = new THREE.Mesh(
    new THREE.ConeGeometry(headRadius, headLen, 14),
    mat
  );
  head.rotation.x = Math.PI; // points downward (-Y) by default
  head.position.y = -sLen - headLen / 2;
  g.add(head);

  return g;
}

export const Dielectrics104Viewport: React.FC<Dielectrics104ViewportProps> = ({
  config,
  metrics,
  viewMode,
  isPlaying,
  animPhase,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ config, metrics, viewMode, isPlaying, animPhase });
  const rebuildRef = useRef<(() => void) | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const applyCameraModeRef = useRef<((mode: '3d' | '2d') => void) | null>(null);

  useEffect(() => {
    stateRef.current = { config, metrics, viewMode, isPlaying, animPhase };
  }, [config, metrics, viewMode, isPlaying, animPhase]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 1200;
    const height = container.clientHeight || 760;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL))
      : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|Mesa/i.test(rendererStr);

    renderer.setSize(width, height);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x071022);
    scene.fog = new THREE.FogExp2(0x071022, 0.022);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    // Warm/cool 3-point studio lighting
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0b1326, 0.92);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff3e0, 1.85);
    keyLight.position.set(5.5, 8.5, 6.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 24;
      keyLight.shadow.camera.left = -5.5;
      keyLight.shadow.camera.right = 5.5;
      keyLight.shadow.camera.top = 5.5;
      keyLight.shadow.camera.bottom = -5.5;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.78);
    rimLight.position.set(-6.0, 4.2, -5.0);
    scene.add(rimLight);

    // Cameras (generous horizontal clearance for full slab withdrawal at f = 0%)
    const aspect = width / height;
    const perspCamera = new THREE.PerspectiveCamera(38, aspect, 0.1, 80);
    perspCamera.position.set(0.1, 2.35, 11.35);

    const frustum = 8.2;
    const orthoCamera = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      0.1,
      60
    );
    orthoCamera.position.set(0.1, 0.05, 12.0);

    let activeCamera: THREE.Camera =
      stateRef.current.viewMode === '2d' ? orthoCamera : perspCamera;

    const controls = new OrbitControls(perspCamera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.target.set(0.1, -0.05, 0);
    controls.minDistance = 5.2;
    controls.maxDistance = 17.0;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.update();

    // Optical bench base & subtle floor grid (static)
    const staticGroup = new THREE.Group();
    const benchY = -2.28;
    const benchMat = new THREE.MeshStandardMaterial({
      color: 0x0d1a33,
      roughness: 0.72,
      metalness: 0.18,
    });
    const bench = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.16, 4.8), benchMat);
    bench.position.set(0.15, benchY - 0.08, 0);
    bench.receiveShadow = !isSoftwareGl;
    staticGroup.add(bench);

    const benchRimMat = new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      roughness: 0.4,
      metalness: 0.65,
    });
    const benchTrim = new THREE.Mesh(
      new THREE.BoxGeometry(9.32, 0.045, 4.92),
      benchRimMat
    );
    benchTrim.position.set(0.15, benchY - 0.15, 0);
    staticGroup.add(benchTrim);

    const grid = new THREE.GridHelper(18, 28, 0x1e3a5f, 0x10213d);
    grid.position.set(0.15, benchY + 0.006, 0);
    staticGroup.add(grid);

    // Contact shadows beneath capacitor & instrument
    const shadowTex = createContactShadowTexture();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    const capShadow = new THREE.Mesh(new THREE.CircleGeometry(1.75, 28), shadowMat);
    capShadow.rotation.x = -Math.PI / 2;
    capShadow.position.set(-0.62, benchY + 0.015, 0);
    staticGroup.add(capShadow);

    const instShadow = new THREE.Mesh(new THREE.CircleGeometry(0.95, 24), shadowMat);
    instShadow.rotation.x = -Math.PI / 2;
    instShadow.position.set(1.76, benchY + 0.015, 0);
    staticGroup.add(instShadow);

    scene.add(staticGroup);

    const metalBump = createBrushedMetalBump();
    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);

    // Coalesced render scheduling with software-GL afterDraw pacing
    let renderScheduled = false;
    let rafId = 0;
    let timeoutId = 0;
    let disposed = false;

    const drawNow = () => {
      if (disposed) return;
      if (controls.enableDamping && activeCamera === perspCamera) {
        controls.update();
      }
      renderer.render(scene, activeCamera);
    };

    const requestRender = () => {
      if (disposed || renderScheduled) return;
      renderScheduled = true;
      rafId = requestAnimationFrame(() => {
        renderScheduled = false;
        drawNow();
        if (isSoftwareGl && stateRef.current.isPlaying) {
          let polls = 0;
          const finishCheck = () => {
            if (disposed) return;
            polls++;
            if (polls < 40 && !stateRef.current.isPlaying) return;
          };
          timeoutId = window.setTimeout(finishCheck, 24);
        }
      });
    };
    requestRenderRef.current = requestRender;

    controls.addEventListener('change', requestRender);

    const applyCameraMode = (mode: '3d' | '2d') => {
      if (mode === '2d') {
        activeCamera = orthoCamera;
        orthoCamera.position.set(0.1, 0.05, 12.0);
        orthoCamera.lookAt(0.1, -0.05, 0);
        controls.enabled = false;
      } else {
        activeCamera = perspCamera;
        perspCamera.position.set(0.1, 2.35, 11.35);
        controls.target.set(0.1, -0.05, 0);
        controls.enabled = true;
        controls.update();
      }
      requestRender();
    };
    applyCameraModeRef.current = applyCameraMode;

    // Build dynamic capacitor + dielectric + dipole + vector scene
    const rebuildScene = () => {
      if (disposed) return;
      while (dynamicGroup.children.length > 0) {
        const child = dynamicGroup.children[0];
        dynamicGroup.remove(child);
        disposeObjectTree(child);
      }

      const { config: cfg, metrics: m, animPhase: phase } = stateRef.current;

      // Layout constants (centered with clearance for slab withdrawal on left and meter on right)
      const capX = -0.34;
      const instX = 1.92;
      const areaScale = Math.sqrt(cfg.areaCm2 / 200);
      const plateW = THREE.MathUtils.clamp(2.35 * (0.78 + 0.22 * areaScale), 1.95, 2.6);
      const plateD = THREE.MathUtils.clamp(1.48 * (0.78 + 0.22 * areaScale), 1.2, 1.72);
      const plateH = 0.14;
      const gapY = THREE.MathUtils.mapLinear(cfg.separationMm, 2.0, 10.0, 1.32, 2.22);
      const topPlateY = gapY / 2 + plateH / 2;
      const botPlateY = -gapY / 2 - plateH / 2;

      const isConductor =
        cfg.mode === 'dipole_polarization' && cfg.slabKind === 'conductor';
      const isBattery =
        (cfg.mode === 'isolated_vs_battery' || cfg.mode === 'partial_slab') &&
        cfg.connectionMode === 'battery';
      const isLab = cfg.mode === 'unknown_kappa_lab';

      // Material palette for dielectric slab
      const matchedPreset = DIELECTRIC_MATERIALS.find(
        (p) => Math.abs(p.kappa - cfg.kappa) < 0.26
      );
      const slabColorHex = isConductor
        ? '#94a3b8'
        : isLab
          ? getMysterySample(cfg.labSampleId).tintHex
          : matchedPreset?.tintHex ?? '#60a5fa';

      // 1. Ceramic insulating support stand under bottom plate
      const standMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.6,
        metalness: 0.25,
      });
      const baseFoot = new THREE.Mesh(
        new THREE.BoxGeometry(plateW * 0.72, 0.12, plateD * 0.68),
        standMat
      );
      baseFoot.position.set(capX, benchY + 0.07, 0);
      dynamicGroup.add(baseFoot);

      const postH = Math.max(0.25, botPlateY - plateH / 2 - (benchY + 0.13));
      const postMat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        roughness: 0.38,
        metalness: 0.45,
      });
      for (const sx of [-plateW * 0.26, plateW * 0.26]) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.065, 0.085, postH, 16),
          postMat
        );
        post.position.set(capX + sx, benchY + 0.13 + postH / 2, 0);
        dynamicGroup.add(post);
      }

      // 2. Parallel metallic plates (+Q top, -Q bottom) with beveled rims
      const topPlateMat = new THREE.MeshStandardMaterial({
        color: 0xc26d7e,
        metalness: 0.76,
        roughness: 0.26,
        bumpMap: metalBump,
        bumpScale: 0.015,
      });
      const botPlateMat = new THREE.MeshStandardMaterial({
        color: 0x3b8ca8,
        metalness: 0.76,
        roughness: 0.26,
        bumpMap: metalBump,
        bumpScale: 0.015,
      });
      const plateEdgeMat = new THREE.MeshStandardMaterial({
        color: 0xdbeafe,
        metalness: 0.85,
        roughness: 0.2,
      });

      const topPlate = new THREE.Mesh(
        new THREE.BoxGeometry(plateW, plateH, plateD),
        topPlateMat
      );
      topPlate.position.set(capX, topPlateY, 0);
      topPlate.castShadow = !isSoftwareGl;
      dynamicGroup.add(topPlate);

      const topTrim = new THREE.Mesh(
        new THREE.BoxGeometry(plateW + 0.04, 0.032, plateD + 0.04),
        plateEdgeMat
      );
      topTrim.position.set(capX, topPlateY + plateH / 2 + 0.012, 0);
      dynamicGroup.add(topTrim);

      const botPlate = new THREE.Mesh(
        new THREE.BoxGeometry(plateW, plateH, plateD),
        botPlateMat
      );
      botPlate.position.set(capX, botPlateY, 0);
      botPlate.castShadow = !isSoftwareGl;
      dynamicGroup.add(botPlate);

      const botTrim = new THREE.Mesh(
        new THREE.BoxGeometry(plateW + 0.04, 0.032, plateD + 0.04),
        plateEdgeMat
      );
      botTrim.position.set(capX, botPlateY - plateH / 2 - 0.012, 0);
      dynamicGroup.add(botTrim);

      // Plate free-charge beads (+Q rose on top underside, -Q cyan on bottom upperside)
      // Count scales visibly with ratioQ (so battery mode visibly adds charges!)
      const chargeCols = Math.min(11, Math.max(4, Math.round(4 + m.ratioQ * 1.4)));
      const posMat = new THREE.MeshStandardMaterial({
        color: 0xfb7185,
        emissive: 0xe11d48,
        emissiveIntensity: 0.45,
        roughness: 0.25,
      });
      const negMat = new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x0891b2,
        emissiveIntensity: 0.45,
        roughness: 0.25,
      });
      const chargeGeo = new THREE.SphereGeometry(0.046, 10, 10);

      for (let i = 0; i < chargeCols; i++) {
        const u = chargeCols === 1 ? 0 : i / (chargeCols - 1) - 0.5;
        const cx = capX + u * (plateW - 0.34);
        for (const cz of [-plateD * 0.28, plateD * 0.28]) {
          const pOrb = new THREE.Mesh(chargeGeo, posMat);
          pOrb.position.set(cx, topPlateY - plateH / 2 - 0.032, cz);
          dynamicGroup.add(pOrb);

          const nOrb = new THREE.Mesh(chargeGeo, negMat);
          nOrb.position.set(cx, botPlateY + plateH / 2 + 0.032, cz);
          dynamicGroup.add(nOrb);
        }
      }

      // Plate labels (cleanly above top plate & below bottom plate)
      const topLabel = makeLabelSprite(
        `+Q = +${m.Q_nC.toFixed(2)} nC`,
        '#fb7185'
      );
      topLabel.position.set(capX, topPlateY + 0.42, 0);
      dynamicGroup.add(topLabel);

      const botLabel = makeLabelSprite(
        `−Q = −${m.Q_nC.toFixed(2)} nC`,
        '#22d3ee'
      );
      botLabel.position.set(capX, botPlateY - 0.36, 0);
      dynamicGroup.add(botLabel);

      // 3. Dielectric / Conductor Slab (slides smoothly from left into gap!)
      const f = m.insertionFraction;
      const slabH = isConductor ? gapY * m.conductorThicknessFraction : gapY - 0.14;
      const slabW = plateW - 0.08;
      const slabD = plateD - 0.1;
      // When f = 1 -> centered at capX; when f = 0 -> right edge flush with left edge of plates
      const slabCenterX = capX - (1 - f) * slabW;

      const showSlab = isConductor || m.effectiveKappa > 1.001 || isLab;
      if (showSlab) {
        const slabGroup = new THREE.Group();
        slabGroup.position.set(slabCenterX, 0, 0);

        if (isConductor) {
          const condMat = new THREE.MeshStandardMaterial({
            color: 0x94a3b8,
            metalness: 0.88,
            roughness: 0.22,
            bumpMap: metalBump,
            bumpScale: 0.02,
          });
          const condBody = new THREE.Mesh(
            new THREE.BoxGeometry(slabW, slabH, slabD),
            condMat
          );
          slabGroup.add(condBody);

          // Free surface induced charges: - on top face, + on bottom face
          if (cfg.showBoundCharges && f > 0.05) {
            const boundGeo = new THREE.SphereGeometry(0.052, 10, 10);
            for (let i = 0; i < 6; i++) {
              const bx = (i / 5 - 0.5) * (slabW - 0.4);
              const topE = new THREE.Mesh(boundGeo, negMat);
              topE.position.set(bx, slabH / 2 + 0.03, slabD / 2 - 0.12);
              slabGroup.add(topE);

              const botP = new THREE.Mesh(boundGeo, posMat);
              botP.position.set(bx, -slabH / 2 - 0.03, slabD / 2 - 0.12);
              slabGroup.add(botP);
            }
          }

          const condTag = makeLabelSprite(
            'CONDUCTOR: E_in = 0',
            '#fbbf24',
            'Free e⁻ cancel E₀'
          );
          condTag.scale.multiplyScalar(0.84);
          condTag.position.set(0, 0, slabD / 2 + 0.2);
          slabGroup.add(condTag);
        } else {
          // Translucent dielectric slab
          const slabColor = new THREE.Color(slabColorHex);
          const slabMat = new THREE.MeshStandardMaterial({
            color: slabColor,
            emissive: slabColor,
            emissiveIntensity: 0.12,
            transparent: true,
            opacity: 0.34,
            roughness: 0.18,
            metalness: 0.08,
            depthWrite: false,
          });
          const slabBody = new THREE.Mesh(
            new THREE.BoxGeometry(slabW, slabH, slabD),
            slabMat
          );
          slabGroup.add(slabBody);

          // Crisp wireframe bevel border
          const edgeGeo = new THREE.EdgesGeometry(
            new THREE.BoxGeometry(slabW, slabH, slabD)
          );
          const edgeLines = new THREE.LineSegments(
            edgeGeo,
            new THREE.LineBasicMaterial({
              color: slabColorHex,
              transparent: true,
              opacity: 0.85,
            })
          );
          slabGroup.add(edgeLines);

          // Insulated push-handle on left edge of slab
          const handleMat = new THREE.MeshStandardMaterial({
            color: 0x475569,
            roughness: 0.45,
            metalness: 0.55,
          });
          const handleRod = new THREE.Mesh(
            new THREE.CylinderGeometry(0.045, 0.045, 0.42, 12),
            handleMat
          );
          handleRod.rotation.z = Math.PI / 2;
          handleRod.position.set(-slabW / 2 - 0.21, 0, 0);
          slabGroup.add(handleRod);

          const handleKnob = new THREE.Mesh(
            new THREE.CylinderGeometry(0.11, 0.11, 0.09, 16),
            new THREE.MeshStandardMaterial({
              color: slabColor,
              roughness: 0.35,
              metalness: 0.3,
            })
          );
          handleKnob.rotation.z = Math.PI / 2;
          handleKnob.position.set(-slabW / 2 - 0.42, 0, 0);
          slabGroup.add(handleKnob);

          // Composite 3D molecular dipoles inside the dielectric slab (10.4.A.1)
          if (cfg.showDipoles) {
            const cols = 5;
            const rows = 3;
            const bondGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8);
            const lobeGeo = new THREE.SphereGeometry(0.044, 10, 10);
            const bondMat = new THREE.MeshStandardMaterial({
              color: 0xe2e8f0,
              roughness: 0.35,
              metalness: 0.2,
            });

            const plateLeft = capX - plateW / 2;
            const alignStrength = m.dipoleAlignmentFactor;

            for (let r = 0; r < rows; r++) {
              for (let c = 0; c < cols; c++) {
                const lx = (c / (cols - 1) - 0.5) * (slabW - 0.48);
                const ly = (r / (rows - 1) - 0.5) * (slabH - 0.34);
                const worldX = slabCenterX + lx;
                const insideField = worldX >= plateLeft - 0.05;

                // Deterministic thermal seed angle per molecule
                const seedAngle =
                  Math.sin(r * 17.3 + c * 31.7) * Math.PI * 0.85;
                const thermalWiggle =
                  Math.sin(phase * Math.PI * 2 + r * 1.9 + c * 2.3) *
                  (1 - alignStrength * 0.78) *
                  0.18;

                // When inside the external field, dipoles align vertically (- up, + down)
                const effectiveAlign = insideField ? alignStrength : 0.04;
                const tiltZ =
                  seedAngle * (1 - effectiveAlign) + thermalWiggle;

                const dipole = new THREE.Group();
                dipole.position.set(lx, ly, 0.14);
                dipole.rotation.z = tiltZ;

                const bond = new THREE.Mesh(bondGeo, bondMat);
                dipole.add(bond);

                // Negative end (- cyan) points UP toward +Q top plate when aligned (tiltZ = 0)
                const negEnd = new THREE.Mesh(lobeGeo, negMat);
                negEnd.position.y = 0.078;
                dipole.add(negEnd);

                // Positive end (+ rose) points DOWN toward -Q bottom plate when aligned
                const posEnd = new THREE.Mesh(lobeGeo, posMat);
                posEnd.position.y = -0.078;
                dipole.add(posEnd);

                slabGroup.add(dipole);
              }
            }
          }

          // Bound surface charge layers (-σ_b on top of slab, +σ_b on bottom)
          if (cfg.showBoundCharges && m.effectiveKappa > 1.05 && f > 0.08) {
            const boundGeo = new THREE.SphereGeometry(0.036, 8, 8);
            const boundTopMat = new THREE.MeshStandardMaterial({
              color: 0x38bdf8,
              emissive: 0x0284c7,
              emissiveIntensity: 0.55,
              roughness: 0.25,
            });
            const boundBotMat = new THREE.MeshStandardMaterial({
              color: 0xf472b6,
              emissive: 0xdb2777,
              emissiveIntensity: 0.55,
              roughness: 0.25,
            });

            const plateLeft = capX - plateW / 2;
            for (let i = 0; i < 6; i++) {
              const bx = (i / 5 - 0.5) * (slabW - 0.36);
              if (slabCenterX + bx < plateLeft) continue;

              const topBound = new THREE.Mesh(boundGeo, boundTopMat);
              topBound.position.set(bx, slabH / 2 - 0.015, slabD / 2 - 0.04);
              slabGroup.add(topBound);

              const botBound = new THREE.Mesh(boundGeo, boundBotMat);
              botBound.position.set(bx, -slabH / 2 + 0.015, slabD / 2 - 0.04);
              slabGroup.add(botBound);
            }

            if (f >= 0.45) {
              const boundTagTop = makeLabelSprite('−σ_b (bound)', '#38bdf8');
              boundTagTop.scale.multiplyScalar(0.76);
              boundTagTop.position.set(
                -slabW * 0.24,
                slabH / 2 + 0.04,
                slabD / 2 + 0.16
              );
              slabGroup.add(boundTagTop);
            }
          }
        }

        dynamicGroup.add(slabGroup);
      }

      // 4. Electric Field Vectors: E₀ (downward blue), E_ind (upward amber), E_net (downward emerald)
      if (cfg.showFieldVectors) {
        const arrowSpan = gapY - 0.32;
        const e0Len = Math.min(arrowSpan, 1.0);

        // External / Free-charge downward field E₀ on left side of capacitor
        const e0Arrow = createArrow3D(e0Len, 0x38bdf8, 0.024, 0.066, 0.17);
        e0Arrow.position.set(capX - plateW * 0.44, e0Len / 2, plateD / 2 + 0.18);
        dynamicGroup.add(e0Arrow);

        const e0Tag = makeLabelSprite(
          isBattery ? 'E_free ↓' : 'E₀ ↓',
          '#38bdf8'
        );
        e0Tag.scale.multiplyScalar(0.78);
        e0Tag.position.set(capX - plateW * 0.68, -0.05, plateD / 2 + 0.24);
        dynamicGroup.add(e0Tag);

        // Opposing induced polarization field E_ind pointing UPWARD (10.4.A.3)
        if (m.E_induced_VPerM > 1 && f > 0.1) {
          const indRatio = Math.min(
            1,
            m.E_induced_VPerM / Math.max(1, m.E_freeSlab_VPerM)
          );
          const indLen = Math.max(0.28, e0Len * indRatio);
          const indArrow = createArrow3D(indLen, 0xf59e0b, 0.026, 0.07, 0.17);
          indArrow.rotation.z = Math.PI;
          indArrow.position.set(capX + plateW * 0.16, -indLen / 2, plateD / 2 + 0.18);
          dynamicGroup.add(indArrow);

          const indTag = makeLabelSprite('E_ind ↑', '#f59e0b');
          indTag.scale.multiplyScalar(0.78);
          indTag.position.set(
            capX + plateW * 0.24,
            isConductor ? topPlateY - 0.3 : slabH / 2 + 0.04,
            plateD / 2 + 0.26
          );
          dynamicGroup.add(indTag);
        }

        // Net interior electric field E_net (downward emerald)
        if (!isConductor) {
          const netRatio = THREE.MathUtils.clamp(
            m.E_net_VPerM / Math.max(1, m.E0_VPerM),
            0.16,
            1.0
          );
          const netLen = Math.max(0.26, e0Len * netRatio);
          const netArrow = createArrow3D(netLen, 0x34d399, 0.028, 0.075, 0.18);
          netArrow.position.set(capX + plateW * 0.43, netLen / 2, plateD / 2 + 0.18);
          dynamicGroup.add(netArrow);

          const netText = isBattery
            ? `E_net = E₀`
            : `E_net = ${m.E_net_kVPerM.toFixed(2)} kV/m`;
          const netTag = makeLabelSprite(netText, '#34d399');
          netTag.scale.multiplyScalar(0.78);
          netTag.position.set(
            capX + plateW * 0.48,
            -slabH / 2 - 0.02,
            plateD / 2 + 0.28
          );
          dynamicGroup.add(netTag);
        }
      }

      // 5. Pull-in electrostatic force vector in Partial Insertion mode
      if (
        cfg.mode === 'partial_slab' &&
        m.pullForce_uN > 0.001 &&
        f > 0.04 &&
        f < 0.96
      ) {
        const forceLen = THREE.MathUtils.clamp(
          0.52 + Math.log10(1 + m.pullForce_uN * 2) * 0.32,
          0.52,
          1.12
        );
        const fArrow = createArrow3D(forceLen, 0xe879f9, 0.03, 0.08, 0.18);
        fArrow.rotation.z = Math.PI / 2;
        const slabRightEdge = slabCenterX + slabW / 2;
        fArrow.position.set(slabRightEdge - forceLen * 0.45, -0.04, slabD / 2 + 0.26);
        dynamicGroup.add(fArrow);

        const fTag = makeLabelSprite(
          `F_pull = ${m.pullForce_uN.toFixed(2)} μN →`,
          '#e879f9'
        );
        fTag.scale.multiplyScalar(0.8);
        fTag.position.set(slabRightEdge - 0.12, -0.34, slabD / 2 + 0.32);
        dynamicGroup.add(fTag);
      }

      // 6. Right-side Circuit Module (Battery, Open Switch, or Lab Instrument)
      const instGroup = new THREE.Group();
      instGroup.position.set(instX, 0, 0);

      const housingMat = new THREE.MeshStandardMaterial({
        color: isBattery ? 0x1e293b : isLab ? 0x172554 : 0x162238,
        roughness: 0.45,
        metalness: 0.42,
      });
      const housingH = 1.48;
      const housingY = benchY + 0.16 + housingH / 2;
      const housing = new THREE.Mesh(
        new THREE.BoxGeometry(1.02, housingH, 0.92),
        housingMat
      );
      housing.position.y = housingY;
      instGroup.add(housing);

      // Front metallic bezel screen
      const screenColor = isBattery ? 0x059669 : isLab ? 0x0284c7 : 0x475569;
      const screen = new THREE.Mesh(
        new THREE.BoxGeometry(0.78, 0.56, 0.04),
        new THREE.MeshStandardMaterial({
          color: 0x091326,
          emissive: screenColor,
          emissiveIntensity: 0.35,
          roughness: 0.2,
        })
      );
      screen.position.set(0, housingY + 0.14, 0.465);
      instGroup.add(screen);

      // Terminals
      const termTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 0.14, 14),
        posMat
      );
      termTop.position.set(-0.24, housingY + housingH / 2 + 0.07, 0);
      instGroup.add(termTop);

      const termBot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 0.14, 14),
        negMat
      );
      termBot.position.set(0.24, housingY + housingH / 2 + 0.07, 0);
      instGroup.add(termBot);

      // Instrument Sprite Badge
      const instMainText = isLab
        ? cfg.labMethod === 'capacitance_slope'
          ? `C = ${m.C_pF.toFixed(1)} pF`
          : `ΔV = ${m.V_V.toFixed(2)} V`
        : isBattery
          ? `ΔV = ${m.V_V.toFixed(1)} V`
          : `ΔV = ${m.V_V.toFixed(2)} V`;
      const instSubText = isLab
        ? cfg.labMethod === 'capacitance_slope'
          ? 'LCR Meter'
          : 'Electrometer (Q const)'
        : isBattery
          ? 'BATTERY CLOSED'
          : 'ISOLATED (Q const)';
      const instAccent = isBattery ? '#34d399' : isLab ? '#38bdf8' : '#fbbf24';
      const instBadge = makeLabelSprite(instMainText, instAccent, instSubText);
      instBadge.scale.multiplyScalar(0.84);
      instBadge.position.set(0, housingY + housingH / 2 + 0.72, 0);
      instGroup.add(instBadge);

      dynamicGroup.add(instGroup);

      // 7. Connecting Copper Leads + Knife Switch between Capacitor and Instrument
      const wireMat = new THREE.MeshStandardMaterial({
        color: isBattery || isLab ? 0x38bdf8 : 0x64748b,
        metalness: 0.7,
        roughness: 0.3,
      });

      const addTubeWire = (pts: THREE.Vector3[]) => {
        const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.08);
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 24, 0.024, 8, false),
          wireMat
        );
        dynamicGroup.add(tube);
      };

      const plateRightX = capX + plateW / 2;
      const switchMidX = (plateRightX + (instX - 0.24)) / 2;

      // Bottom return wire (always routed cleanly)
      addTubeWire([
        new THREE.Vector3(plateRightX, botPlateY, 0),
        new THREE.Vector3(switchMidX + 0.18, botPlateY, 0),
        new THREE.Vector3(instX + 0.24, botPlateY, 0),
        new THREE.Vector3(instX + 0.24, housingY + housingH / 2 + 0.12, 0),
      ]);

      // Top wire (with visual open/closed switch!)
      if (isBattery || isLab) {
        addTubeWire([
          new THREE.Vector3(plateRightX, topPlateY, 0),
          new THREE.Vector3(instX - 0.24, topPlateY, 0),
          new THREE.Vector3(instX - 0.24, housingY + housingH / 2 + 0.12, 0),
        ]);

        // Charge flow pulses along top wire when battery supplies extra charge ΔQ
        if (isBattery && m.deltaQ_nC > 0.01) {
          const pulseGeo = new THREE.SphereGeometry(0.044, 8, 8);
          const pulseMat = new THREE.MeshStandardMaterial({
            color: 0x34d399,
            emissive: 0x10b981,
            emissiveIntensity: 0.8,
          });
          for (let p = 0; p < 3; p++) {
            const u = (phase + p / 3) % 1;
            const px = THREE.MathUtils.lerp(instX - 0.24, plateRightX, u);
            const dot = new THREE.Mesh(pulseGeo, pulseMat);
            dot.position.set(px, topPlateY, 0.03);
            dynamicGroup.add(dot);
          }
        }
      } else {
        // Open switch blade clearly indicating isolated capacitor (Q = const)
        addTubeWire([
          new THREE.Vector3(plateRightX, topPlateY, 0),
          new THREE.Vector3(switchMidX - 0.16, topPlateY, 0),
        ]);
        addTubeWire([
          new THREE.Vector3(switchMidX + 0.18, topPlateY, 0),
          new THREE.Vector3(instX - 0.24, topPlateY, 0),
          new THREE.Vector3(instX - 0.24, housingY + housingH / 2 + 0.12, 0),
        ]);
        const blade = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.022, 0.42, 8),
          new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            emissive: 0xd97706,
            emissiveIntensity: 0.35,
          })
        );
        blade.position.set(switchMidX - 0.04, topPlateY + 0.15, 0);
        blade.rotation.z = -0.78;
        dynamicGroup.add(blade);
      }

      // 8. Bottom dielectric status badge cleanly separated below −Q
      if (showSlab && !isConductor) {
        const slabBadgeText = isLab
          ? `${getMysterySample(cfg.labSampleId).label.split(' ')[0]} ${getMysterySample(cfg.labSampleId).label.split(' ')[1]} · κ = ?`
          : `κ = ${m.effectiveKappa.toFixed(1)} · ε = ${m.effectiveKappa.toFixed(1)}ε₀`;
        const slabBadge = makeLabelSprite(
          slabBadgeText,
          slabColorHex,
          f < 0.999 ? `Inserted ${Math.round(f * 100)}%` : undefined
        );
        slabBadge.scale.multiplyScalar(0.86);
        slabBadge.position.set(
          THREE.MathUtils.clamp(slabCenterX, -1.85, 0.4),
          botPlateY - 0.82,
          0.35
        );
        dynamicGroup.add(slabBadge);
      }

      requestRender();
    };

    rebuildRef.current = rebuildScene;
    rebuildScene();
    applyCameraMode(stateRef.current.viewMode);

    if (!isSoftwareGl) {
      renderer.compile(scene, activeCamera);
    }

    const handleResize = () => {
      if (disposed || !container) return;
      const w = container.clientWidth || 1200;
      const h = container.clientHeight || 760;
      const asp = w / h;
      perspCamera.aspect = asp;
      perspCamera.updateProjectionMatrix();

      orthoCamera.left = (-frustum * asp) / 2;
      orthoCamera.right = (frustum * asp) / 2;
      orthoCamera.top = frustum / 2;
      orthoCamera.bottom = -frustum / 2;
      orthoCamera.updateProjectionMatrix();

      renderer.setSize(w, h);
      requestRender();
    };

    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timeoutId);
      resizeObs.disconnect();
      controls.removeEventListener('change', requestRender);
      unregisterSceneCamera();
      controls.dispose();
      disposeObjectTree(dynamicGroup);
      disposeObjectTree(staticGroup);
      metalBump.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    rebuildRef.current?.();
  }, [config, metrics, animPhase]);

  useEffect(() => {
    applyCameraModeRef.current?.(viewMode);
  }, [viewMode]);

  return (
    <div
      ref={mountRef}
      data-testid="dielectrics104-canvas"
      data-mode={config.mode}
      data-view={viewMode}
      data-kappa={metrics.effectiveKappa.toFixed(2)}
      data-insertion={Math.round(metrics.insertionFraction * 100)}
      className="absolute inset-0 w-full h-full"
    />
  );
};

export default Dielectrics104Viewport;
