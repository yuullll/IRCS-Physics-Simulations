'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  type Current111Mode,
  type Current111Params,
  type Current111Result,
} from '@/lib/physics/electric-current-11-1';

export interface Current111ViewportProps {
  params: Current111Params;
  result: Current111Result;
  viewMode: '3d' | '2d';
  resetSimNonce: number;
}

const _dummy = new THREE.Object3D();

function createBrushedMetalBump(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const v = 114 + ((y * 41) % 28);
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
  bgColor = 'rgba(7, 17, 34, 0.94)',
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

    let fontSize = 36;
    ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    const maxW = canvas.width - 36;
    while (ctx.measureText(text).width > maxW && fontSize > 18) {
      fontSize -= 2;
      ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    }
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleX, scaleY, 1);
  sprite.renderOrder = 10;
  return sprite;
}

function createVectorArrow(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  colorHex: number,
  shaftRadius = 0.036,
): THREE.Group {
  const group = new THREE.Group();
  const safeLen = Math.max(0.18, length);
  const headLen = Math.min(0.28, safeLen * 0.34);
  const shaftLen = Math.max(0.05, safeLen - headLen);

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.32,
    roughness: 0.3,
    metalness: 0.2,
  });

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(shaftRadius, shaftRadius, shaftLen, 12),
    mat,
  );
  shaft.position.y = shaftLen / 2;
  group.add(shaft);

  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(shaftRadius * 2.5, headLen, 14),
    mat,
  );
  cone.position.y = shaftLen + headLen / 2;
  group.add(cone);

  const n = dir.clone().normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
  group.quaternion.copy(quat);
  group.position.copy(origin);
  return group;
}

function createDashedSegment(
  a: THREE.Vector3,
  b: THREE.Vector3,
  colorHex: number,
  opacity = 0.78,
): THREE.Line {
  const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
  const mat = new THREE.LineDashedMaterial({
    color: colorHex,
    dashSize: 0.14,
    gapSize: 0.08,
    transparent: true,
    opacity,
  });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  return line;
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

interface CarrierParticle {
  x: number;
  y: number;
  z: number;
  phaseX: number;
  phaseY: number;
  phaseZ: number;
  freq: number;
}

export function Current111Viewport({
  params,
  result,
  viewMode,
  resetSimNonce,
}: Current111ViewportProps) {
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
    scene.background = new THREE.Color(0x060d1b);
    scene.fog = new THREE.FogExp2(0x060d1b, 0.022);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Studio environment map via RoomEnvironment (mandatory on every device)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const aspect = width / height;
    const perspCamera = new THREE.PerspectiveCamera(40, aspect, 0.1, 120);
    const frustumSize = 8.4;
    const orthoCamera = new THREE.OrthographicCamera(
      (-frustumSize * aspect) / 2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      100,
    );
    orthoCamera.position.set(0, 0.15, 12);
    orthoCamera.lookAt(0, 0.15, 0);

    const controls = new OrbitControls(perspCamera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxDistance = 24;
    controls.minDistance = 4.5;

    // Warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0b1628, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.85);
    keyLight.position.set(6, 9, 8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.95);
    rimLight.position.set(-7, 4, -6);
    scene.add(rimLight);

    // Subtle grounded laboratory reference grid
    const floorGrid = new THREE.GridHelper(18, 22, 0x1e3a5f, 0x0e1f3a);
    floorGrid.position.y = -2.35;
    scene.add(floorGrid);

    const metalBump = createBrushedMetalBump();
    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);

    const copperMat = (hex = 0xd97706) =>
      new THREE.MeshStandardMaterial({
        color: hex,
        metalness: 0.78,
        roughness: 0.28,
        bumpMap: metalBump,
        bumpScale: 0.015,
      });

    const steelMat = () =>
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.72,
        roughness: 0.25,
        bumpMap: metalBump,
        bumpScale: 0.012,
      });

    const housingMat = () =>
      new THREE.MeshStandardMaterial({
        color: 0x0f1f3a,
        metalness: 0.45,
        roughness: 0.58,
      });

    // Persistent deterministic carrier seeds for Mode 1, Mode 2, Mode 4
    const makeSeeds = (count: number, halfX: number, maxR: number): CarrierParticle[] => {
      const arr: CarrierParticle[] = [];
      for (let i = 0; i < count; i++) {
        const s1 = Math.sin(i * 12.9898) * 43758.5453;
        const s2 = Math.sin(i * 78.233) * 19341.123;
        const s3 = Math.sin(i * 39.425) * 28411.71;
        const fx = s1 - Math.floor(s1);
        const fr = Math.sqrt(s2 - Math.floor(s2)) * maxR;
        const fang = (s3 - Math.floor(s3)) * Math.PI * 2;
        arr.push({
          x: (fx * 2 - 1) * halfX,
          y: Math.cos(fang) * fr,
          z: Math.sin(fang) * fr,
          phaseX: i * 1.37,
          phaseY: i * 2.11,
          phaseZ: i * 1.73,
          freq: 4.5 + (i % 5) * 0.9,
        });
      }
      return arr;
    };

    const simState = {
      time: 0,
      driftCarriers: makeSeeds(40, 2.35, 0.72),
      pulseOffsets: Array.from({ length: 18 }, (_, i) => (i / 18) * 4.4 - 2.2),
      juncOffsets1: Array.from({ length: 10 }, (_, i) => i / 10),
      juncOffsets2: Array.from({ length: 10 }, (_, i) => i / 10),
      juncOffsetsOut: Array.from({ length: 14 }, (_, i) => i / 14),
      stepOffsets: Array.from({ length: 28 }, (_, i) => (i / 28) * 4.6 - 2.3),
    };

    const animRefs: {
      driftInst?: THREE.InstancedMesh;
      driftHalfX?: number;
      driftMaxR?: number;
      pulseInst?: THREE.InstancedMesh;
      juncInst1?: THREE.InstancedMesh;
      juncInst2?: THREE.InstancedMesh;
      juncInstOut?: THREE.InstancedMesh;
      juncStart1?: THREE.Vector3;
      juncStart2?: THREE.Vector3;
      juncCenter?: THREE.Vector3;
      juncEndOut?: THREE.Vector3;
      stepInst?: THREE.InstancedMesh;
      stepR1W?: number;
      stepR2W?: number;
    } = {};

    const resetMotion = () => {
      simState.time = 0;
      simState.driftCarriers = makeSeeds(40, 2.35, 0.72);
    };
    resetMotionRef.current = resetMotion;

    let lastMode: Current111Mode | null = null;
    let lastView: '3d' | '2d' | null = null;

    const setCameraForMode = (mode: Current111Mode, vMode: '3d' | '2d') => {
      if (vMode === '2d') {
        orthoCamera.position.set(0, 0.1, 12);
        orthoCamera.lookAt(0, 0.1, 0);
        return;
      }
      if (mode === 'nonuniform_density') {
        perspCamera.position.set(3.2, 2.1, 9.5);
        controls.target.set(0.15, 0.05, 0);
      } else if (mode === 'charge_rate_dqdt') {
        perspCamera.position.set(0.25, 1.35, 11.2);
        controls.target.set(0.2, 0.05, 0);
      } else if (mode === 'scalar_junction_step') {
        perspCamera.position.set(0.15, 1.1, 10.4);
        controls.target.set(0.15, 0.0, 0);
      } else {
        perspCamera.position.set(0.35, 1.3, 11.3);
        controls.target.set(0.2, 0.05, 0);
      }
      controls.update();
    };

    // ---------------- MODE 1: MICROSCOPIC DRIFT & E = ρJ ----------------
    const buildMicroscopicDriftScene = (p: Current111Params, res: Current111Result) => {
      const d = res.drift;
      const wireLenW = 4.9;
      const wireRadiusW = 0.58 + ((p.wireRadiusMm - 0.5) / 2.5) * 0.42;
      const matColorHex = parseInt(d.material.colorHex.replace('#', ''), 16);

      // Pedestal stands supporting wire ends
      [-wireLenW / 2 - 0.25, wireLenW / 2 + 0.25].forEach((xPos) => {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.18, 2.2, 16),
          housingMat(),
        );
        post.position.set(xPos, -1.25, 0);
        dynamicGroup.add(post);

        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 0.95), housingMat());
        foot.position.set(xPos, -2.27, 0);
        dynamicGroup.add(foot);
      });

      // Terminal collars (+ coral/amber, - cyan; gray when emf = 0)
      const leftIsPos = p.emfV > 0.02;
      const rightIsPos = p.emfV < -0.02;
      const leftCol = d.isZeroCurrent ? 0x475569 : leftIsPos ? 0xf97316 : 0x38bdf8;
      const rightCol = d.isZeroCurrent ? 0x475569 : rightIsPos ? 0xf97316 : 0x38bdf8;

      const leftCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(wireRadiusW + 0.14, wireRadiusW + 0.14, 0.42, 32),
        copperMat(leftCol),
      );
      leftCollar.rotation.z = Math.PI / 2;
      leftCollar.position.set(-wireLenW / 2 - 0.18, 0, 0);
      dynamicGroup.add(leftCollar);

      const rightCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(wireRadiusW + 0.14, wireRadiusW + 0.14, 0.42, 32),
        copperMat(rightCol),
      );
      rightCollar.rotation.z = Math.PI / 2;
      rightCollar.position.set(wireLenW / 2 + 0.18, 0, 0);
      dynamicGroup.add(rightCollar);

      // Translucent conductor cylinder wall (no expensive transmission pass on software WebGL)
      const wireWall = new THREE.Mesh(
        new THREE.CylinderGeometry(wireRadiusW, wireRadiusW, wireLenW, 36, 1, true),
        new THREE.MeshStandardMaterial({
          color: matColorHex,
          metalness: 0.4,
          roughness: 0.25,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      wireWall.rotation.z = Math.PI / 2;
      wireWall.renderOrder = 3;
      dynamicGroup.add(wireWall);

      // End accent rings along wire
      [-wireLenW / 2, wireLenW / 2].forEach((xPos) => {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(wireRadiusW, 0.032, 12, 40),
          copperMat(matColorHex),
        );
        ring.rotation.y = Math.PI / 2;
        ring.position.x = xPos;
        dynamicGroup.add(ring);
      });

      // Glowing cross-sectional measurement plane A at x = 0
      const crossDisk = new THREE.Mesh(
        new THREE.CircleGeometry(wireRadiusW, 36),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      crossDisk.rotation.y = Math.PI / 2;
      crossDisk.renderOrder = 2;
      dynamicGroup.add(crossDisk);

      const crossRing = new THREE.Mesh(
        new THREE.TorusGeometry(wireRadiusW + 0.015, 0.025, 12, 42),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.75,
        }),
      );
      crossRing.rotation.y = Math.PI / 2;
      dynamicGroup.add(crossRing);

      // Positive fixed lattice ions (InstancedMesh)
      const ionGeo = new THREE.SphereGeometry(0.085, 12, 12);
      const ionMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        metalness: 0.5,
        roughness: 0.35,
        transparent: true,
        opacity: 0.52,
      });
      const ionPositions: Array<[number, number, number]> = [];
      for (let ix = -2; ix <= 2; ix++) {
        for (let iy = -1; iy <= 1; iy++) {
          for (let iz = -1; iz <= 1; iz++) {
            const ry = iy * wireRadiusW * 0.46;
            const rz = iz * wireRadiusW * 0.46;
            if (Math.hypot(ry, rz) < wireRadiusW * 0.76) {
              ionPositions.push([ix * 0.92, ry, rz]);
            }
          }
        }
      }
      const ionInst = new THREE.InstancedMesh(ionGeo, ionMat, ionPositions.length);
      ionPositions.forEach((pos, idx) => {
        _dummy.position.set(pos[0], pos[1], pos[2]);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        ionInst.setMatrixAt(idx, _dummy.matrix);
      });
      ionInst.instanceMatrix.needsUpdate = true;
      dynamicGroup.add(ionInst);

      // Mobile charge carriers (InstancedMesh)
      const isElectron = p.carrierSign === 'electrons';
      const carrierGeo = new THREE.SphereGeometry(0.072, 12, 12);
      const carrierMat = new THREE.MeshStandardMaterial({
        color: isElectron ? 0x38bdf8 : 0xfbbf24,
        emissive: isElectron ? 0x0284c7 : 0xd97706,
        emissiveIntensity: 0.65,
        roughness: 0.2,
      });
      const driftInst = new THREE.InstancedMesh(
        carrierGeo,
        carrierMat,
        simState.driftCarriers.length,
      );
      driftInst.frustumCulled = false;
      const halfX = wireLenW / 2 - 0.14;
      const maxR = wireRadiusW * 0.76;
      simState.driftCarriers.forEach((c, idx) => {
        const clampedR = Math.min(maxR, Math.hypot(c.y, c.z));
        const ang = Math.atan2(c.z, c.y);
        _dummy.position.set(
          Math.max(-halfX, Math.min(halfX, c.x)),
          Math.cos(ang) * clampedR,
          Math.sin(ang) * clampedR,
        );
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        driftInst.setMatrixAt(idx, _dummy.matrix);
      });
      driftInst.instanceMatrix.needsUpdate = true;
      dynamicGroup.add(driftInst);
      animRefs.driftInst = driftInst;
      animRefs.driftHalfX = halfX;
      animRefs.driftMaxR = maxR;

      // Electric field vector arrows inside / below wire
      if (p.showFieldVectors && !d.isZeroCurrent) {
        const dirSign = d.electricFieldVPerM >= 0 ? 1 : -1;
        [-1.3, 0.0, 1.3].forEach((xOff) => {
          dynamicGroup.add(
            createVectorArrow(
              new THREE.Vector3(xOff - dirSign * 0.45, -wireRadiusW - 0.36, 0.12),
              new THREE.Vector3(dirSign, 0, 0),
              0.92,
              0xf97316,
              0.032,
            ),
          );
        });
      }

      // Conventional Current I vs Carrier Drift v_d arrows above wire
      if (p.showConventionalArrows && !d.isZeroCurrent) {
        const convDir = d.currentA >= 0 ? 1 : -1;
        const vdDir = d.driftVelocityMps >= 0 ? 1 : -1;

        dynamicGroup.add(
          createVectorArrow(
            new THREE.Vector3(-convDir * 0.75, wireRadiusW + 0.44, 0.12),
            new THREE.Vector3(convDir, 0, 0),
            1.5,
            0xfbbf24,
            0.044,
          ),
        );
        const convLbl = createLabelSprite(
          `Conventional I & J (${convDir > 0 ? '+x' : '−x'})`,
          '#fde68a',
          'rgba(7, 17, 34, 0.94)',
          2.25,
          0.32,
        );
        convLbl.position.set(0, wireRadiusW + 0.78, 0.2);
        dynamicGroup.add(convLbl);

        dynamicGroup.add(
          createVectorArrow(
            new THREE.Vector3(-vdDir * 0.65, wireRadiusW + 0.14, 0.12),
            new THREE.Vector3(vdDir, 0, 0),
            1.3,
            isElectron ? 0x38bdf8 : 0x34d399,
            0.034,
          ),
        );
      }

      // Polarity badges at left/right terminals
      const lBadge = createLabelSprite(
        d.isZeroCurrent ? '0 V' : leftIsPos ? `+${Math.abs(p.emfV).toFixed(1)} V (+)` : '0 V (−)',
        d.isZeroCurrent ? '#94a3b8' : leftIsPos ? '#fdba74' : '#7dd3fc',
        'rgba(7, 17, 34, 0.94)',
        1.25,
        0.3,
      );
      lBadge.position.set(-2.3, -wireRadiusW - 0.85, 0.25);
      dynamicGroup.add(lBadge);

      const rBadge = createLabelSprite(
        d.isZeroCurrent ? '0 V' : rightIsPos ? `+${Math.abs(p.emfV).toFixed(1)} V (+)` : '0 V (−)',
        d.isZeroCurrent ? '#94a3b8' : rightIsPos ? '#fdba74' : '#7dd3fc',
        'rgba(7, 17, 34, 0.94)',
        1.25,
        0.3,
      );
      rBadge.position.set(2.3, -wireRadiusW - 0.85, 0.25);
      dynamicGroup.add(rBadge);

      // Top summary banner
      const topText = d.isZeroCurrent
        ? `ℰ = 0 V ⇒ I = 0 A, v_d = 0 (Thermal v_th ≈ 1.15×10⁵ m/s!)`
        : `${d.material.label}: E = ${Math.abs(d.electricFieldVPerM).toFixed(2)} V/m | J = ${Math.abs(d.currentDensityMAm2).toFixed(1)} MA/m² | I = ${d.currentA >= 0 ? '+' : ''}${d.currentA.toFixed(1)} A`;
      const topBanner = createLabelSprite(
        topText,
        d.isZeroCurrent ? '#7dd3fc' : '#fde68a',
        'rgba(7, 17, 34, 0.94)',
        4.3,
        0.38,
      );
      topBanner.position.set(0, 2.38, 0.2);
      dynamicGroup.add(topBanner);

      // Bottom summary banner
      const botText = d.isZeroCurrent
        ? `EK 11.1.A.1.iii: Zero net drift — random thermal motion continues`
        : isElectron
          ? `e⁻ drift v_d (${d.driftSpeedMmPerS.toFixed(2)} mm/s) opposes Conventional I`
          : `Positive carrier drift v_d (${d.driftSpeedMmPerS.toFixed(2)} mm/s) aligns with I`;
      const botBanner = createLabelSprite(
        botText,
        isElectron ? '#7dd3fc' : '#a7f3d0',
        'rgba(7, 17, 34, 0.94)',
        3.9,
        0.34,
      );
      botBanner.position.set(0, -2.02, 0.25);
      dynamicGroup.add(botBanner);
    };

    // ---------------- MODE 2: CHARGE FLOW RATE I = dq/dt ----------------
    const buildChargeRateScene = (p: Current111Params, res: Current111Result) => {
      const c = res.chargeRate;
      const wireLenW = 3.8;
      const wireR = 0.54;

      // Conduit cylinder centered left so Coulomb accumulator fits with generous margin
      const cx = -0.88;
      const tube = new THREE.Mesh(
        new THREE.CylinderGeometry(wireR, wireR, wireLenW, 32, 1, true),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          metalness: 0.35,
          roughness: 0.22,
          transparent: true,
          opacity: 0.2,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      tube.rotation.z = Math.PI / 2;
      tube.position.set(cx, 0.05, 0);
      dynamicGroup.add(tube);

      // End flanges
      [-wireLenW / 2, wireLenW / 2].forEach((dx) => {
        const flange = new THREE.Mesh(
          new THREE.CylinderGeometry(wireR + 0.1, wireR + 0.1, 0.24, 28),
          steelMat(),
        );
        flange.rotation.z = Math.PI / 2;
        flange.position.set(cx + dx, 0.05, 0);
        dynamicGroup.add(flange);
      });

      // Glowing Ammeter Cross-Section Flux Gate A at cx
      const gateRing = new THREE.Mesh(
        new THREE.TorusGeometry(wireR + 0.14, 0.06, 16, 48),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.8,
          roughness: 0.2,
        }),
      );
      gateRing.rotation.y = Math.PI / 2;
      gateRing.position.set(cx, 0.05, 0);
      dynamicGroup.add(gateRing);

      const gateDisc = new THREE.Mesh(
        new THREE.CircleGeometry(wireR + 0.06, 36),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      gateDisc.rotation.y = Math.PI / 2;
      gateDisc.position.set(cx, 0.05, 0);
      dynamicGroup.add(gateDisc);

      const gateStand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.16, 1.75, 16),
        housingMat(),
      );
      gateStand.position.set(cx, -1.42, 0);
      dynamicGroup.add(gateStand);

      // Charge pulses moving through cross-section gate
      const pulseGeo = new THREE.SphereGeometry(0.11, 14, 14);
      const pulseCol = c.iAtProbeA >= 0 ? 0xfbbf24 : 0xf43f5e;
      const pulseMat = new THREE.MeshStandardMaterial({
        color: pulseCol,
        emissive: pulseCol,
        emissiveIntensity: 0.6,
        roughness: 0.2,
      });
      const pulseInst = new THREE.InstancedMesh(pulseGeo, pulseMat, simState.pulseOffsets.length);
      pulseInst.frustumCulled = false;
      simState.pulseOffsets.forEach((ox, idx) => {
        const clampedOx = Math.max(-1.85, Math.min(1.85, ox));
        const yOff = ((idx % 3) - 1) * 0.22;
        const zOff = (Math.floor(idx / 3) % 2 === 0 ? 1 : -1) * 0.14;
        _dummy.position.set(cx + clampedOx, 0.05 + yOff, zOff);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        pulseInst.setMatrixAt(idx, _dummy.matrix);
      });
      pulseInst.instanceMatrix.needsUpdate = true;
      dynamicGroup.add(pulseInst);
      animRefs.pulseInst = pulseInst;

      // Instantaneous flow arrow above gate
      if (Math.abs(c.iAtProbeA) > 0.08) {
        const dir = c.iAtProbeA >= 0 ? 1 : -1;
        const len = Math.max(0.55, Math.min(1.8, Math.abs(c.iAtProbeA) * 0.2));
        dynamicGroup.add(
          createVectorArrow(
            new THREE.Vector3(cx - (dir * len) / 2, 1.05, 0.1),
            new THREE.Vector3(dir, 0, 0),
            len,
            pulseCol,
            0.046,
          ),
        );
      }

      // Coulomb Accumulator Column on the right showing cumulative q(t)
      const accX = 1.92;
      const maxColH = 2.5;
      const qMaxRef = Math.max(4, Math.abs(c.totalCharge6sC), Math.abs(c.qAtProbeC) * 1.15);
      const fillFrac = Math.max(0.04, Math.min(1, Math.abs(c.qAtProbeC) / qMaxRef));

      const glassVessel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.46, maxColH, 28, 1, true),
        new THREE.MeshStandardMaterial({
          color: 0x93c5fd,
          transparent: true,
          opacity: 0.22,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      glassVessel.position.set(accX, -0.35, 0);
      dynamicGroup.add(glassVessel);

      const vesselBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.54, 0.58, 0.2, 28),
        housingMat(),
      );
      vesselBase.position.set(accX, -1.68, 0);
      dynamicGroup.add(vesselBase);

      const chargeCol = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.4, maxColH * fillFrac, 24),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.55,
          roughness: 0.25,
        }),
      );
      chargeCol.position.set(accX, -1.58 + (maxColH * fillFrac) / 2, 0);
      dynamicGroup.add(chargeCol);

      const accLbl = createLabelSprite(
        `q(${c.probeTimeS.toFixed(1)}s) = ${c.qAtProbeC.toFixed(2)} C`,
        '#7dd3fc',
        'rgba(7, 17, 34, 0.94)',
        1.64,
        0.3,
      );
      accLbl.position.set(accX, 1.25, 0.2);
      dynamicGroup.add(accLbl);

      const topBanner = createLabelSprite(
        `I(${c.probeTimeS.toFixed(1)} s) = dq/dt = ${c.iAtProbeA >= 0 ? '+' : ''}${c.iAtProbeA.toFixed(2)} A`,
        '#fde68a',
        'rgba(7, 17, 34, 0.94)',
        3.5,
        0.38,
      );
      topBanner.position.set(0, 2.32, 0.2);
      dynamicGroup.add(topBanner);

      const botBanner = createLabelSprite(
        `${c.formulaQ}  |  ${c.formulaI}`,
        '#bae6fd',
        'rgba(7, 17, 34, 0.94)',
        4.1,
        0.34,
      );
      botBanner.position.set(0, -2.02, 0.25);
      dynamicGroup.add(botBanner);
    };

    // ---------------- MODE 3: NONUNIFORM CURRENT DENSITY ∫ J(r)·dA ----------------
    const buildNonuniformDensityScene = (p: Current111Params, res: Current111Result) => {
      const den = res.density;
      const outerR = 1.48;
      const cylLen = 2.6;

      const wireGroup = new THREE.Group();
      wireGroup.position.set(-0.3, 0.0, 0);
      dynamicGroup.add(wireGroup);

      // Outer translucent cylindrical conductor barrel aligned along +X
      const outerBarrel = new THREE.Mesh(
        new THREE.CylinderGeometry(outerR, outerR, cylLen, 42, 1, true),
        new THREE.MeshStandardMaterial({
          color: 0xd97706,
          metalness: 0.65,
          roughness: 0.3,
          transparent: true,
          opacity: 0.25,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      outerBarrel.rotation.z = Math.PI / 2;
      wireGroup.add(outerBarrel);

      // Hollow inner bore visual if hollow_shell
      if (p.densityProfile === 'hollow_shell') {
        const innerR = outerR * p.innerRadiusFrac;
        const innerBarrel = new THREE.Mesh(
          new THREE.CylinderGeometry(innerR, innerR, cylLen + 0.04, 32, 1, true),
          new THREE.MeshStandardMaterial({
            color: 0x0f172a,
            metalness: 0.3,
            roughness: 0.7,
            side: THREE.DoubleSide,
          }),
        );
        innerBarrel.rotation.z = Math.PI / 2;
        wireGroup.add(innerBarrel);
      }

      // Concentric color-mapped cross-section rings at front face x = +cylLen/2
      const faceX = cylLen / 2;
      const ringCount = 8;
      for (let i = 0; i < ringCount; i++) {
        const u0 = i / ringCount;
        const u1 = (i + 1) / ringCount;
        const uMid = (u0 + u1) / 2;

        let jNorm = 1;
        if (p.densityProfile === 'linear_skin') jNorm = uMid;
        else if (p.densityProfile === 'parabolic_core') jNorm = Math.max(0, 1 - uMid * uMid);
        else if (p.densityProfile === 'quadratic_edge') jNorm = uMid * uMid;
        else if (p.densityProfile === 'hollow_shell') jNorm = uMid >= p.innerRadiusFrac ? 1 : 0;

        const ringColor = new THREE.Color().setHSL(0.56 - jNorm * 0.44, 0.85, 0.2 + jNorm * 0.42);
        const ringGeo = new THREE.RingGeometry(
          Math.max(0.01, u0 * outerR),
          u1 * outerR,
          40,
        );
        const ringMesh = new THREE.Mesh(
          ringGeo,
          new THREE.MeshBasicMaterial({
            color: ringColor,
            transparent: true,
            opacity: jNorm > 0.01 ? 0.55 + jNorm * 0.35 : 0.14,
            side: THREE.DoubleSide,
          }),
        );
        ringMesh.rotation.y = Math.PI / 2;
        ringMesh.position.x = faceX;
        wireGroup.add(ringMesh);

        // 3D J(r) vector arrows protruding from ring
        if (p.showFieldVectors && jNorm > 0.05) {
          const arrowCount = i === 0 ? 1 : i < 4 ? 4 : 6;
          const arrowLen = 0.25 + jNorm * 1.45;
          for (let a = 0; a < arrowCount; a++) {
            const ang = (a / arrowCount) * Math.PI * 2 + i * 0.35;
            const rr = i === 0 ? 0 : uMid * outerR;
            wireGroup.add(
              createVectorArrow(
                new THREE.Vector3(faceX, Math.cos(ang) * rr, Math.sin(ang) * rr),
                new THREE.Vector3(1, 0, 0),
                arrowLen,
                ringColor.getHex(),
                0.026,
              ),
            );
          }
        }
      }

      // Highlighted differential integration ring dA = 2πr dr at probeRadiusFrac
      const rProbeW = p.probeRadiusFrac * outerR;
      const probeRing = new THREE.Mesh(
        new THREE.TorusGeometry(rProbeW, 0.042, 14, 52),
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.85,
        }),
      );
      probeRing.rotation.y = Math.PI / 2;
      probeRing.position.x = faceX + 0.03;
      wireGroup.add(probeRing);

      // Tilted cross-section plane visual when planeTiltDeg > 0
      const phiRad = (p.planeTiltDeg * Math.PI) / 180;
      if (p.planeTiltDeg > 1) {
        const tiltPlane = new THREE.Mesh(
          new THREE.CircleGeometry(outerR / Math.max(0.45, Math.cos(phiRad)), 42),
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.16,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        tiltPlane.rotation.y = Math.PI / 2;
        tiltPlane.rotation.z = phiRad;
        tiltPlane.position.x = faceX + 0.06;
        wireGroup.add(tiltPlane);

        // Area normal vector dA
        const nDir = new THREE.Vector3(Math.cos(phiRad), Math.sin(phiRad), 0);
        wireGroup.add(
          createVectorArrow(
            new THREE.Vector3(faceX + 0.06, 0, 0),
            nDir,
            1.4,
            0x38bdf8,
            0.036,
          ),
        );
      }

      // Central axis dashed guide
      wireGroup.add(
        createDashedSegment(
          new THREE.Vector3(-cylLen / 2 - 0.5, 0, 0),
          new THREE.Vector3(faceX + 1.9, 0, 0),
          0x94a3b8,
          0.6,
        ),
      );

      const topBanner = createLabelSprite(
        `${den.formulaJ}  ⇒  I_tot = ${den.totalCurrentA.toFixed(2)} A`,
        '#fde68a',
        'rgba(7, 17, 34, 0.94)',
        3.9,
        0.38,
      );
      topBanner.position.set(0, 2.34, 0.2);
      dynamicGroup.add(topBanner);

      const botBanner = createLabelSprite(
        `Ring r = ${den.probeRadiusMm.toFixed(2)} mm: J = ${den.jAtProbeMAm2.toFixed(2)} MA/m² | I_enc(r) = ${den.enclosedCurrentAtProbeA.toFixed(2)} A`,
        '#7dd3fc',
        'rgba(7, 17, 34, 0.94)',
        4.3,
        0.34,
      );
      botBanner.position.set(0, -2.02, 0.25);
      dynamicGroup.add(botBanner);
    };

    // ---------------- MODE 4: SCALAR JUNCTION & SERIES STEP WIRE ----------------
    const buildScalarJunctionStepScene = (p: Current111Params, res: Current111Result) => {
      const js = res.junctionStep;

      if (p.mode4SubView === 'scalar_junction') {
        const halfAngleRad = ((js.angleDeg / 2) * Math.PI) / 180;
        const armLen = 2.55;
        const center = new THREE.Vector3(0.1, 0, 0);
        const start1 = new THREE.Vector3(
          center.x - Math.cos(halfAngleRad) * armLen,
          center.y + Math.sin(halfAngleRad) * armLen,
          0,
        );
        const start2 = new THREE.Vector3(
          center.x - Math.cos(halfAngleRad) * armLen,
          center.y - Math.sin(halfAngleRad) * armLen,
          0,
        );
        const endOut = new THREE.Vector3(center.x + 2.55, 0, 0);

        const makeWireSeg = (a: THREE.Vector3, b: THREE.Vector3, radius: number, hex: number) => {
          const delta = new THREE.Vector3().subVectors(b, a);
          const len = delta.length();
          const mesh = new THREE.Mesh(
            new THREE.CylinderGeometry(radius, radius, len, 24),
            new THREE.MeshStandardMaterial({
              color: hex,
              metalness: 0.45,
              roughness: 0.3,
              transparent: true,
              opacity: 0.34,
            }),
          );
          mesh.position.copy(a).addScaledVector(delta, 0.5);
          mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.clone().normalize());
          return mesh;
        };

        dynamicGroup.add(makeWireSeg(start1, center, 0.24, 0x38bdf8));
        dynamicGroup.add(makeWireSeg(start2, center, 0.24, 0xfbbf24));
        dynamicGroup.add(makeWireSeg(center, endOut, 0.3, 0x34d399));

        // Central copper junction node
        const node = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 24), copperMat(0xe2e8f0));
        node.position.copy(center);
        dynamicGroup.add(node);

        // Angle arc θ between incoming wires
        const arcPts: THREE.Vector3[] = [];
        for (let k = 0; k <= 24; k++) {
          const a = Math.PI - halfAngleRad + (k / 24) * (2 * halfAngleRad);
          arcPts.push(new THREE.Vector3(center.x + Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0.05));
        }
        const arcLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(arcPts),
          new THREE.LineBasicMaterial({ color: 0x94a3b8 }),
        );
        dynamicGroup.add(arcLine);

        // Animated carrier beads along Branch 1, Branch 2, and Outgoing branch
        const beadGeo = new THREE.SphereGeometry(0.085, 12, 12);
        const makeBeadInst = (count: number, hex: number) => {
          const inst = new THREE.InstancedMesh(
            beadGeo,
            new THREE.MeshStandardMaterial({
              color: hex,
              emissive: hex,
              emissiveIntensity: 0.65,
            }),
            count,
          );
          inst.frustumCulled = false;
          return inst;
        };

        const inst1 = makeBeadInst(simState.juncOffsets1.length, 0x38bdf8);
        const inst2 = makeBeadInst(simState.juncOffsets2.length, 0xfbbf24);
        const instOut = makeBeadInst(simState.juncOffsetsOut.length, 0x34d399);

        simState.juncOffsets1.forEach((u, i) => {
          _dummy.position.lerpVectors(start1, center, u);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          inst1.setMatrixAt(i, _dummy.matrix);
        });
        simState.juncOffsets2.forEach((u, i) => {
          _dummy.position.lerpVectors(start2, center, u);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          inst2.setMatrixAt(i, _dummy.matrix);
        });
        simState.juncOffsetsOut.forEach((u, i) => {
          _dummy.position.lerpVectors(center, endOut, u);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          instOut.setMatrixAt(i, _dummy.matrix);
        });
        inst1.instanceMatrix.needsUpdate = true;
        inst2.instanceMatrix.needsUpdate = true;
        instOut.instanceMatrix.needsUpdate = true;

        dynamicGroup.add(inst1, inst2, instOut);
        animRefs.juncInst1 = inst1;
        animRefs.juncInst2 = inst2;
        animRefs.juncInstOut = instOut;
        animRefs.juncStart1 = start1;
        animRefs.juncStart2 = start2;
        animRefs.juncCenter = center;
        animRefs.juncEndOut = endOut;

        // Labels for I1, I2, θ, and I_out
        const l1 = createLabelSprite(`I₁ = ${js.i1A.toFixed(1)} A`, '#7dd3fc', 'rgba(7,17,34,0.94)', 1.45, 0.3);
        l1.position.set(Math.max(-2.35, start1.x + 0.4), Math.min(1.82, start1.y + 0.32), 0.25);
        dynamicGroup.add(l1);

        const l2 = createLabelSprite(`I₂ = ${js.i2A.toFixed(1)} A`, '#fde68a', 'rgba(7,17,34,0.94)', 1.45, 0.3);
        l2.position.set(Math.max(-2.35, start2.x + 0.4), Math.max(-1.62, start2.y - 0.32), 0.25);
        dynamicGroup.add(l2);

        const lTh = createLabelSprite(`θ = ${js.angleDeg.toFixed(0)}°`, '#cbd5e1', 'rgba(7,17,34,0.94)', 1.15, 0.28);
        lTh.position.set(center.x - 1.38, 0, 0.25);
        dynamicGroup.add(lTh);

        const lOut = createLabelSprite(
          `I_out = ${js.scalarSumA.toFixed(1)} A`,
          '#6ee7b7',
          'rgba(7,17,34,0.94)',
          1.75,
          0.34,
        );
        lOut.position.set(1.72, 0.65, 0.25);
        dynamicGroup.add(lOut);

        const topBanner = createLabelSprite(
          `Scalar Sum: I_out = I₁ + I₂ = ${js.scalarSumA.toFixed(1)} A  (Independent of θ!)`,
          '#6ee7b7',
          'rgba(7, 17, 34, 0.94)',
          4.2,
          0.38,
        );
        topBanner.position.set(0, 2.34, 0.2);
        dynamicGroup.add(topBanner);

        const botBanner = createLabelSprite(
          `Wrong Vector Sum at ${js.angleDeg.toFixed(0)}° would give ${js.wrongVectorSumA.toFixed(2)} A (Violates Charge Conservation)`,
          '#fda4af',
          'rgba(7, 17, 34, 0.94)',
          4.45,
          0.34,
        );
        botBanner.position.set(0, -2.02, 0.25);
        dynamicGroup.add(botBanner);
      } else {
        // Series Step Wire (R1 -> R2 with steady current I1 = I2)
        const r1W = 0.28 + ((p.stepRadius1Mm - 0.5) / 2.5) * 0.62;
        const r2W = 0.28 + ((p.stepRadius2Mm - 0.5) / 2.5) * 0.62;

        const seg1 = new THREE.Mesh(
          new THREE.CylinderGeometry(r1W, r1W, 2.2, 32, 1, true),
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            metalness: 0.45,
            roughness: 0.25,
            transparent: true,
            opacity: 0.24,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        seg1.rotation.z = Math.PI / 2;
        seg1.position.set(-1.3, 0, 0);
        dynamicGroup.add(seg1);

        const seg2 = new THREE.Mesh(
          new THREE.CylinderGeometry(r2W, r2W, 2.2, 32, 1, true),
          new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            metalness: 0.45,
            roughness: 0.25,
            transparent: true,
            opacity: 0.26,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        seg2.rotation.z = Math.PI / 2;
        seg2.position.set(1.3, 0, 0);
        dynamicGroup.add(seg2);

        // Conical brass transition collar between R1 (left, +Y after rotZ=+π/2) and R2 (right, -Y)
        const reducer = new THREE.Mesh(
          new THREE.CylinderGeometry(r1W + 0.04, r2W + 0.04, 0.42, 32),
          copperMat(0xd97706),
        );
        reducer.rotation.z = Math.PI / 2;
        reducer.position.set(0, 0, 0);
        dynamicGroup.add(reducer);

        // Animated carriers that change speed by (R1/R2)^2 across x = 0!
        const beadGeo = new THREE.SphereGeometry(0.075, 12, 12);
        const stepInst = new THREE.InstancedMesh(
          beadGeo,
          new THREE.MeshStandardMaterial({
            color: 0x7dd3fc,
            emissive: 0x0284c7,
            emissiveIntensity: 0.7,
          }),
          simState.stepOffsets.length,
        );
        stepInst.frustumCulled = false;
        simState.stepOffsets.forEach((xVal, i) => {
          const maxR = xVal < 0 ? r1W * 0.72 : r2W * 0.72;
          const ang = i * 2.39996;
          const rad = ((i % 5) / 5) * maxR;
          _dummy.position.set(xVal, Math.cos(ang) * rad, Math.sin(ang) * rad);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          stepInst.setMatrixAt(i, _dummy.matrix);
        });
        stepInst.instanceMatrix.needsUpdate = true;
        dynamicGroup.add(stepInst);
        animRefs.stepInst = stepInst;
        animRefs.stepR1W = r1W;
        animRefs.stepR2W = r2W;

        // Drift velocity arrows in Section 1 vs Section 2
        if (p.showConventionalArrows) {
          const len1 = Math.max(0.45, Math.min(1.5, 0.85));
          const len2 = Math.max(0.35, Math.min(1.8, 0.85 * Math.sqrt(js.vdRatioVd2ToVd1)));
          dynamicGroup.add(
            createVectorArrow(
              new THREE.Vector3(-1.3 - len1 / 2, r1W + 0.34, 0.1),
              new THREE.Vector3(1, 0, 0),
              len1,
              0x38bdf8,
              0.036,
            ),
          );
          dynamicGroup.add(
            createVectorArrow(
              new THREE.Vector3(1.3 - len2 / 2, Math.max(r1W, r2W) + 0.34, 0.1),
              new THREE.Vector3(1, 0, 0),
              len2,
              0xfbbf24,
              0.042,
            ),
          );
        }

        const l1 = createLabelSprite(
          `R₁=${p.stepRadius1Mm.toFixed(1)}mm | J₁=${js.j1MAm2.toFixed(2)}`,
          '#7dd3fc',
          'rgba(7,17,34,0.94)',
          1.95,
          0.32,
        );
        l1.position.set(-1.35, -1.35, 0.2);
        dynamicGroup.add(l1);

        const l2 = createLabelSprite(
          `R₂=${p.stepRadius2Mm.toFixed(1)}mm | J₂=${js.j2MAm2.toFixed(2)}`,
          '#fde68a',
          'rgba(7,17,34,0.94)',
          1.95,
          0.32,
        );
        l2.position.set(1.35, -1.35, 0.2);
        dynamicGroup.add(l2);

        const topBanner = createLabelSprite(
          `Series Continuity: I₁ = I₂ = ${js.seriesCurrentA.toFixed(1)} A  ⇒  v_d2 / v_d1 = (R₁/R₂)² = ${js.vdRatioVd2ToVd1.toFixed(2)}×`,
          '#fde68a',
          'rgba(7, 17, 34, 0.94)',
          4.4,
          0.38,
        );
        topBanner.position.set(0, 2.34, 0.2);
        dynamicGroup.add(topBanner);

        const botBanner = createLabelSprite(
          `E₂ / E₁ = J₂ / J₁ = ${js.jRatioJ2ToJ1.toFixed(2)}×  (Narrower section needs stronger field E)`,
          '#bae6fd',
          'rgba(7, 17, 34, 0.94)',
          4.2,
          0.34,
        );
        botBanner.position.set(0, -2.02, 0.25);
        dynamicGroup.add(botBanner);
      }
    };

    const rebuildScene = () => {
      const { params: p, result: res, viewMode: vMode } = stateRef.current;

      animRefs.driftInst = undefined;
      animRefs.pulseInst = undefined;
      animRefs.juncInst1 = undefined;
      animRefs.juncInst2 = undefined;
      animRefs.juncInstOut = undefined;
      animRefs.stepInst = undefined;

      while (dynamicGroup.children.length > 0) {
        const child = dynamicGroup.children[0];
        dynamicGroup.remove(child);
        disposeObject3D(child);
      }

      if (lastMode !== p.mode || lastView !== vMode) {
        setCameraForMode(p.mode, vMode);
        lastMode = p.mode;
        lastView = vMode;
      }

      if (p.mode === 'microscopic_drift') {
        buildMicroscopicDriftScene(p, res);
      } else if (p.mode === 'charge_rate_dqdt') {
        buildChargeRateScene(p, res);
      } else if (p.mode === 'nonuniform_density') {
        buildNonuniformDensityScene(p, res);
      } else {
        buildScalarJunctionStepScene(p, res);
      }
    };

    setCameraForMode(stateRef.current.params.mode, stateRef.current.viewMode);
    rebuildScene();

    let sceneDirty = false;
    let frameNeeded = false;
    let inControlUpdate = false;
    let frameId: number | null = null;
    let isTimeout = false;
    let lastTs: number | null = null;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (st === gl.UNSIGNALED) {
            isTimeout = true;
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            isTimeout = true;
            frameId = window.setTimeout(cb, 80);
          }
        };
        isTimeout = true;
        frameId = window.setTimeout(poll, 5);
      } else {
        isTimeout = true;
        frameId = window.setTimeout(cb, 80);
      }
    };

    const stepMotion = (dt: number) => {
      const { params: p, result: res } = stateRef.current;
      if (!p.isPlaying) return;
      simState.time += dt;

      if (p.mode === 'microscopic_drift' && animRefs.driftInst) {
        const d = res.drift;
        const halfX = animRefs.driftHalfX ?? 2.3;
        const maxR = animRefs.driftMaxR ?? 0.6;
        // Visually scaled drift velocity (0 when emf = 0, directional when emf != 0)
        const driftVisualSpeed = d.isZeroCurrent
          ? 0
          : Math.sign(d.driftVelocityMps) * Math.min(2.6, 0.45 + Math.log10(1 + d.driftSpeedMmPerS * 12) * 1.15);
        const thermalAmp = p.showThermalTrails ? 0.14 : 0.05;

        simState.driftCarriers.forEach((c, idx) => {
          c.x += driftVisualSpeed * dt;
          if (c.x > halfX) c.x -= halfX * 2;
          if (c.x < -halfX) c.x += halfX * 2;

          // Random-looking rapid thermal agitation around lattice (always active, even at I = 0!)
          const tx = Math.sin(simState.time * c.freq + c.phaseX) * thermalAmp;
          const ty = Math.cos(simState.time * (c.freq * 1.13) + c.phaseY) * thermalAmp;
          const tz = Math.sin(simState.time * (c.freq * 0.91) + c.phaseZ) * thermalAmp;

          let ny = c.y + ty;
          let nz = c.z + tz;
          const rNow = Math.hypot(ny, nz);
          if (rNow > maxR) {
            ny = (ny / rNow) * maxR;
            nz = (nz / rNow) * maxR;
          }
          _dummy.position.set(Math.max(-halfX, Math.min(halfX, c.x + tx)), ny, nz);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          animRefs.driftInst!.setMatrixAt(idx, _dummy.matrix);
        });
        animRefs.driftInst.instanceMatrix.needsUpdate = true;
      } else if (p.mode === 'charge_rate_dqdt' && animRefs.pulseInst) {
        const speed = Math.max(-3.6, Math.min(3.6, res.chargeRate.iAtProbeA * 0.35));
        const cx = -0.88;
        simState.pulseOffsets.forEach((ox, idx) => {
          let nx = ox + speed * dt;
          if (nx > 1.9) nx -= 3.8;
          if (nx < -1.9) nx += 3.8;
          simState.pulseOffsets[idx] = nx;
          const yOff = ((idx % 3) - 1) * 0.22;
          const zOff = (Math.floor(idx / 3) % 2 === 0 ? 1 : -1) * 0.14;
          _dummy.position.set(cx + nx, 0.05 + yOff, zOff);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          animRefs.pulseInst!.setMatrixAt(idx, _dummy.matrix);
        });
        animRefs.pulseInst.instanceMatrix.needsUpdate = true;
      } else if (p.mode === 'scalar_junction_step') {
        if (
          p.mode4SubView === 'scalar_junction' &&
          animRefs.juncInst1 &&
          animRefs.juncInst2 &&
          animRefs.juncInstOut &&
          animRefs.juncStart1 &&
          animRefs.juncStart2 &&
          animRefs.juncCenter &&
          animRefs.juncEndOut
        ) {
          const js = res.junctionStep;
          const s1 = 0.18 + js.i1A * 0.06;
          const s2 = 0.18 + js.i2A * 0.06;
          const sOut = 0.18 + js.scalarSumA * 0.055;

          simState.juncOffsets1.forEach((u, i) => {
            const nu = (u + s1 * dt) % 1;
            simState.juncOffsets1[i] = nu;
            _dummy.position.lerpVectors(animRefs.juncStart1!, animRefs.juncCenter!, nu);
            _dummy.scale.set(1, 1, 1);
            _dummy.updateMatrix();
            animRefs.juncInst1!.setMatrixAt(i, _dummy.matrix);
          });
          simState.juncOffsets2.forEach((u, i) => {
            const nu = (u + s2 * dt) % 1;
            simState.juncOffsets2[i] = nu;
            _dummy.position.lerpVectors(animRefs.juncStart2!, animRefs.juncCenter!, nu);
            _dummy.scale.set(1, 1, 1);
            _dummy.updateMatrix();
            animRefs.juncInst2!.setMatrixAt(i, _dummy.matrix);
          });
          simState.juncOffsetsOut.forEach((u, i) => {
            const nu = (u + sOut * dt) % 1;
            simState.juncOffsetsOut[i] = nu;
            _dummy.position.lerpVectors(animRefs.juncCenter!, animRefs.juncEndOut!, nu);
            _dummy.scale.set(1, 1, 1);
            _dummy.updateMatrix();
            animRefs.juncInstOut!.setMatrixAt(i, _dummy.matrix);
          });
          animRefs.juncInst1.instanceMatrix.needsUpdate = true;
          animRefs.juncInst2.instanceMatrix.needsUpdate = true;
          animRefs.juncInstOut.instanceMatrix.needsUpdate = true;
        } else if (p.mode4SubView === 'series_step' && animRefs.stepInst) {
          const js = res.junctionStep;
          const r1W = animRefs.stepR1W ?? 0.65;
          const r2W = animRefs.stepR2W ?? 0.35;
          const v1 = 0.65;
          const v2 = Math.max(0.25, Math.min(3.8, v1 * js.vdRatioVd2ToVd1));

          simState.stepOffsets.forEach((xVal, i) => {
            const vLocal = xVal < 0 ? v1 : v2;
            let nx = xVal + vLocal * dt;
            if (nx > 2.3) nx -= 4.6;
            simState.stepOffsets[i] = nx;
            const maxR = nx < 0 ? r1W * 0.72 : r2W * 0.72;
            const ang = i * 2.39996;
            const rad = ((i % 5) / 5) * maxR;
            _dummy.position.set(nx, Math.cos(ang) * rad, Math.sin(ang) * rad);
            _dummy.scale.set(1, 1, 1);
            _dummy.updateMatrix();
            animRefs.stepInst!.setMatrixAt(i, _dummy.matrix);
          });
          animRefs.stepInst.instanceMatrix.needsUpdate = true;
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

      const keepAnimating =
        stateRef.current.params.isPlaying && stateRef.current.params.mode !== 'nonuniform_density';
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
      data-testid="current111-viewport"
      className="w-full h-full relative"
    />
  );
}
