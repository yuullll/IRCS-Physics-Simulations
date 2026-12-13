'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  GRAVITY_MPS2,
  type RotDyn56Mode,
  type RotDyn56Params,
  type RotDyn56Result,
} from '@/lib/physics/rotational-dynamics-5-6';

export interface RotDyn56ViewportProps {
  params: RotDyn56Params;
  result: RotDyn56Result;
  viewMode: '3d' | '2d';
  resetSimNonce: number;
}

function createBrushedMetalBump(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const v = 112 + ((y * 37) % 30);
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
  bgColor = 'rgba(4, 16, 13, 0.93)',
  scaleX = 1.9,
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

    let fontSize = 34;
    ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    while (ctx.measureText(text).width > w - 30 && fontSize > 15) {
      fontSize -= 2;
      ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    }
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);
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
  sprite.scale.set(scaleX, scaleY, 1);
  sprite.renderOrder = 25;
  return sprite;
}

function createVectorArrow(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  colorHex: number,
  shaftRadius = 0.036,
): THREE.Group {
  const g = new THREE.Group();
  if (length < 0.08 || dir.lengthSq() < 1e-8) return g;
  const u = dir.clone().normalize();
  const headLen = Math.min(0.28, Math.max(0.14, length * 0.28));
  const shaftLen = Math.max(0.04, length - headLen);

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.2,
  });

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(shaftRadius, shaftRadius, shaftLen, 12),
    mat,
  );
  shaft.position.y = shaftLen / 2;
  g.add(shaft);

  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(shaftRadius * 2.5, headLen, 14),
    mat,
  );
  cone.position.y = shaftLen + headLen / 2;
  g.add(cone);

  g.position.copy(origin);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), u);
  return g;
}

function createCurvedXYArcArrow(
  center: THREE.Vector3,
  radius: number,
  ccw: boolean,
  colorHex: number,
  spanRad = Math.PI * 0.55,
  startAngle = Math.PI * 0.22,
): THREE.Group {
  const g = new THREE.Group();
  const segments = 24;
  const pts: THREE.Vector3[] = [];
  const dirSign = ccw ? 1 : -1;
  for (let i = 0; i <= segments; i++) {
    const a = startAngle + dirSign * (i / segments) * spanRad;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.032, 10, false);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.58,
    roughness: 0.25,
  });
  g.add(new THREE.Mesh(tubeGeo, mat));

  const endPt = pts[pts.length - 1];
  const prevPt = pts[pts.length - 2];
  const tangent = new THREE.Vector3().subVectors(endPt, prevPt).normalize();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.22, 12), mat);
  cone.position.copy(endPt);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
  g.add(cone);

  g.position.copy(center);
  return g;
}

function createDashedSegment(
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  colorHex: number,
  opacity = 0.8,
): THREE.Line {
  const geo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
  const mat = new THREE.LineDashedMaterial({
    color: colorHex,
    dashSize: 0.14,
    gapSize: 0.09,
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

export function RotDyn56Viewport({
  params,
  result,
  viewMode,
  resetSimNonce,
}: RotDyn56ViewportProps) {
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
    scene.background = new THREE.Color(0x040c0a);
    scene.fog = new THREE.FogExp2(0x040c0a, 0.024);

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

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const metalBump = createBrushedMetalBump();

    // Warm/cool studio laboratory lighting rig
    const hemi = new THREE.HemisphereLight(0xa7f3d0, 0x061411, 0.88);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.85);
    keyLight.position.set(6, 9, 8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 28;
      keyLight.shadow.camera.left = -7;
      keyLight.shadow.camera.right = 7;
      keyLight.shadow.camera.top = 7;
      keyLight.shadow.camera.bottom = -7;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.82);
    rimLight.position.set(-7, 4, -5);
    scene.add(rimLight);

    // Grounded lab grid plane
    const grid = new THREE.GridHelper(22, 22, 0x10b981, 0x09241e);
    grid.position.y = -2.42;
    scene.add(grid);

    const perspCamera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    const aspect = width / height;
    const frustumSize = 6.5;
    const orthoCamera = new THREE.OrthographicCamera(
      (-frustumSize * aspect) / 2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      60,
    );

    const controls = new OrbitControls(perspCamera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.5;
    controls.maxDistance = 17;
    controls.maxPolarAngle = Math.PI * 0.85;

    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);

    const simMotion = {
      rotorAngleZ: 0,
      rotorOmegaZ: stateRef.current.params.initialOmegaRadS,
      atwoodShiftY: 0,
      atwoodVelY: 0,
      atwoodPulleyAngleZ: 0,
      rollingDistS: 0,
      rollingVelS: 0,
      rollingAngleZ: 0,
      rollingOmegaZ: 0,
      ghostBlockDistS: 0,
      ghostBlockVelS: 0,
      rodAngleRad: (stateRef.current.params.releaseAngleDeg * Math.PI) / 180,
      rodOmegaRadS: 0,
      freeFallDropY: 0,
      freeFallVelY: 0,
      elapsedT: 0,
    };

    const animTargets: {
      rotor?: THREE.Object3D;
      atwoodPulley?: THREE.Object3D;
      atwoodBlock1?: THREE.Object3D;
      atwoodBlock2?: THREE.Object3D;
      atwoodString1?: THREE.Mesh;
      atwoodString2?: THREE.Mesh;
      atwoodBaseY1?: number;
      atwoodBaseY2?: number;
      atwoodPulleyY?: number;
      rollingWheel?: THREE.Object3D;
      rollingGhost?: THREE.Object3D;
      rollingRampTop?: THREE.Vector3;
      rollingDownDir?: THREE.Vector3;
      rollingNormalDir?: THREE.Vector3;
      rollingRadiusW?: number;
      rollingRampWorldLen?: number;
      pivotedRod?: THREE.Object3D;
      freeFallSphere?: THREE.Object3D;
      freeFallStartPos?: THREE.Vector3;
    } = {};

    const resetMotion = () => {
      const p = stateRef.current.params;
      simMotion.rotorAngleZ = 0;
      simMotion.rotorOmegaZ = p.initialOmegaRadS;
      simMotion.atwoodShiftY = 0;
      simMotion.atwoodVelY = 0;
      simMotion.atwoodPulleyAngleZ = 0;
      simMotion.rollingDistS = 0;
      simMotion.rollingVelS = 0;
      simMotion.rollingAngleZ = 0;
      simMotion.rollingOmegaZ = 0;
      simMotion.ghostBlockDistS = 0;
      simMotion.ghostBlockVelS = 0;
      simMotion.rodAngleRad = (p.releaseAngleDeg * Math.PI) / 180;
      simMotion.rodOmegaRadS = 0;
      simMotion.freeFallDropY = 0;
      simMotion.freeFallVelY = 0;
      simMotion.elapsedT = 0;
    };
    resetMotionRef.current = resetMotion;

    const lastModeRef = { current: '' as RotDyn56Mode | '' };
    const lastViewModeRef = { current: '' as '3d' | '2d' | '' };

    const setCameraForMode = (mode: RotDyn56Mode, vMode: '3d' | '2d') => {
      if (vMode === '2d') {
        orthoCamera.position.set(0, 0.15, 11.8);
        orthoCamera.lookAt(0, 0.15, 0);
        orthoCamera.updateProjectionMatrix();
        return;
      }
      if (mode === 'torque_inertia_lab') {
        perspCamera.position.set(0.35, 1.45, 9.8);
        controls.target.set(0, 0.15, 0);
      } else if (mode === 'massive_pulley_atwood') {
        perspCamera.position.set(0.2, 1.35, 10.2);
        controls.target.set(0, 0.05, 0);
      } else if (mode === 'rolling_incline') {
        perspCamera.position.set(0.35, 1.75, 9.9);
        controls.target.set(0, -0.05, 0);
      } else {
        perspCamera.position.set(0.25, 1.35, 9.8);
        controls.target.set(0.15, 0.1, 0);
      }
      controls.update();
    };

    const steelMat = () =>
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.72,
        roughness: 0.28,
        bumpMap: metalBump,
        bumpScale: 0.015,
      });

    const darkFrameMat = () =>
      new THREE.MeshStandardMaterial({
        color: 0x132622,
        metalness: 0.45,
        roughness: 0.56,
      });

    const brassMat = () =>
      new THREE.MeshStandardMaterial({
        color: 0xd9a13b,
        metalness: 0.82,
        roughness: 0.24,
        bumpMap: metalBump,
        bumpScale: 0.012,
      });

    const emeraldMetalMat = () =>
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        metalness: 0.48,
        roughness: 0.3,
        bumpMap: metalBump,
        bumpScale: 0.012,
      });

    // ── MODE 1: α = Στ / I LAB ────────────────────────────────────────────────
    const buildTorqueInertiaScene = (p: RotDyn56Params, res: RotDyn56Result) => {
      const t = res.torqueLab;
      const worldR = 1.0 + (p.rotorRadiusM - 0.5) * 0.65; // ~1.0 to 1.72

      // Grounded lab pedestal & bearing housing
      const baseFoot = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 1.4), darkFrameMat());
      baseFoot.position.set(0, -2.22, 0);
      dynamicGroup.add(baseFoot);

      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 2.25, 22), darkFrameMat());
      pillar.position.set(0, -1.1, -0.45);
      dynamicGroup.add(pillar);

      const axleHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.7, 24), brassMat());
      axleHousing.rotation.x = Math.PI / 2;
      axleHousing.position.set(0, 0.05, -0.2);
      dynamicGroup.add(axleHousing);

      const rotor = new THREE.Group();
      rotor.position.set(0, 0.05, 0.05);
      rotor.rotation.z = simMotion.rotorAngleZ;
      dynamicGroup.add(rotor);
      animTargets.rotor = rotor;

      if (p.rotorShape === 'solid_disk') {
        const disk = new THREE.Mesh(
          new THREE.CylinderGeometry(worldR, worldR, 0.22, 48),
          steelMat(),
        );
        disk.rotation.x = Math.PI / 2;
        rotor.add(disk);

        const rimRing = new THREE.Mesh(
          new THREE.TorusGeometry(worldR, 0.06, 14, 52),
          emeraldMetalMat(),
        );
        rotor.add(rimRing);

        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(worldR * 0.92, 0.12, 0.25),
          new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.45,
          }),
        );
        stripe.position.x = worldR * 0.46;
        rotor.add(stripe);
      } else if (p.rotorShape === 'thin_hoop') {
        const hoop = new THREE.Mesh(
          new THREE.TorusGeometry(worldR, 0.14, 18, 60),
          steelMat(),
        );
        rotor.add(hoop);

        for (let i = 0; i < 6; i++) {
          const spoke = new THREE.Mesh(
            new THREE.BoxGeometry(worldR * 1.9, i === 0 ? 0.11 : 0.06, 0.08),
            i === 0
              ? new THREE.MeshStandardMaterial({
                  color: 0xfbbf24,
                  emissive: 0xf59e0b,
                  emissiveIntensity: 0.45,
                })
              : darkFrameMat(),
          );
          spoke.rotation.z = (i * Math.PI) / 3;
          rotor.add(spoke);
        }
      } else if (p.rotorShape === 'thin_rod') {
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(worldR * 2.05, 0.22, 0.22),
          steelMat(),
        );
        rotor.add(bar);
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(worldR * 1.95, 0.06, 0.25),
          emeraldMetalMat(),
        );
        rail.position.y = 0.11;
        rotor.add(rail);
        [-1, 1].forEach((side) => {
          const endCap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 18), brassMat());
          endCap.position.x = side * worldR;
          rotor.add(endCap);
        });
      } else {
        // Adjustable sliding collars on graduated bar
        const rod = new THREE.Mesh(new THREE.BoxGeometry(worldR * 2.1, 0.14, 0.14), steelMat());
        rotor.add(rod);
        const offsetWorld = (p.collarOffsetM / Math.max(0.3, p.rotorRadiusM)) * worldR;
        [-1, 1].forEach((side) => {
          const collar = new THREE.Mesh(
            new THREE.CylinderGeometry(0.24, 0.24, 0.34, 22),
            new THREE.MeshStandardMaterial({
              color: 0x38bdf8,
              metalness: 0.55,
              roughness: 0.25,
            }),
          );
          collar.rotation.z = Math.PI / 2;
          collar.position.x = side * offsetWorld;
          rotor.add(collar);
        });
      }

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.3, 24), brassMat());
      hub.rotation.x = Math.PI / 2;
      rotor.add(hub);

      // Tangential applied drive force vector at r_app
      const rAppWorld = (p.appliedRadiusM / Math.max(0.3, p.rotorRadiusM)) * worldR;
      const clampedRApp = Math.min(worldR + 0.15, Math.max(0.35, rAppWorld));
      if (p.showForceVectors && Math.abs(p.appliedForceN) > 0.2) {
        const fDirY = p.appliedForceN >= 0 ? 1 : -1;
        const fLen = Math.max(0.45, Math.min(1.55, Math.abs(p.appliedForceN) * 0.045));
        dynamicGroup.add(
          createVectorArrow(
            new THREE.Vector3(clampedRApp, 0.05, 0.26),
            new THREE.Vector3(0, fDirY, 0),
            fLen,
            0x34d399,
            0.042,
          ),
        );
        dynamicGroup.add(
          createDashedSegment(
            new THREE.Vector3(0, 0.05, 0.25),
            new THREE.Vector3(clampedRApp, 0.05, 0.25),
            0x34d399,
            0.85,
          ),
        );

        const fLbl = createLabelSprite(
          `F=${p.appliedForceN.toFixed(0)}N (τ_app=${t.appliedTorqueNm >= 0 ? '+' : ''}${t.appliedTorqueNm.toFixed(1)})`,
          '#6ee7b7',
          'rgba(4, 16, 13, 0.92)',
          2.0,
          0.34,
        );
        fLbl.position.set(
          Math.min(1.55, clampedRApp + 0.2),
          0.05 + fDirY * (fLen + 0.28),
          0.32,
        );
        dynamicGroup.add(fLbl);
      }

      // Bearing friction brake pad & label if friction > 0
      if (p.frictionTorqueNm > 0.1) {
        const brake = new THREE.Mesh(
          new THREE.BoxGeometry(0.34, 0.24, 0.34),
          new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.4, metalness: 0.35 }),
        );
        brake.position.set(0, -worldR - 0.16, 0.05);
        dynamicGroup.add(brake);

        const bLbl = createLabelSprite(
          `Drag τ_f = ${t.effectiveFrictionTorqueNm.toFixed(1)} N·m`,
          '#fda4af',
          'rgba(4, 16, 13, 0.92)',
          1.78,
          0.32,
        );
        bLbl.position.set(-1.35, -1.65, 0.25);
        dynamicGroup.add(bLbl);
      }

      // Curved angular acceleration α arc (amber)
      if (p.showTorqueArcs && Math.abs(t.alphaRadS2) >= 0.05) {
        dynamicGroup.add(
          createCurvedXYArcArrow(
            new THREE.Vector3(0, 0.05, 0.26),
            worldR + 0.32,
            t.alphaRadS2 > 0,
            0xfbbf24,
            Math.PI * 0.48,
            Math.PI * 0.26,
          ),
        );
      }

      const banner = createLabelSprite(
        `α = Στ / I = ${t.netTorqueNm.toFixed(1)} / ${t.inertiaKgM2.toFixed(2)} = ${t.alphaRadS2 >= 0 ? '+' : ''}${t.alphaRadS2.toFixed(2)} rad/s²`,
        Math.abs(t.alphaRadS2) > 0.05 ? '#fde68a' : '#6ee7b7',
        'rgba(4, 16, 13, 0.94)',
        3.25,
        0.38,
      );
      banner.position.set(0, 2.22, 0.2);
      dynamicGroup.add(banner);
    };

    // ── MODE 2: MASSIVE PULLEY ATWOOD MACHINE (EK 5.6.A.3) ────────────────────
    const buildAtwoodScene = (p: RotDyn56Params, res: RotDyn56Result) => {
      const a = res.atwood;
      const pulleyY = 1.15;
      const pulleyR = 0.65 + (p.pulleyRadiusM - 0.25) * 0.55; // ~0.65 to 1.05

      // Overhead gantry mounting beam & pedestal
      const ceilingBeam = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 0.6), darkFrameMat());
      ceilingBeam.position.set(0, 2.38, -0.15);
      dynamicGroup.add(ceilingBeam);

      const hangerBracket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.25, 0.24), darkFrameMat());
      hangerBracket.position.set(0, 1.76, -0.22);
      dynamicGroup.add(hangerBracket);

      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.52, 20), brassMat());
      axle.rotation.x = Math.PI / 2;
      axle.position.set(0, pulleyY, 0);
      dynamicGroup.add(axle);

      // Composite pulley wheel
      const pulleyGroup = new THREE.Group();
      pulleyGroup.position.set(0, pulleyY, 0.04);
      pulleyGroup.rotation.z = simMotion.atwoodPulleyAngleZ;
      dynamicGroup.add(pulleyGroup);
      animTargets.atwoodPulley = pulleyGroup;

      if (p.pulleyShape === 'massless') {
        const ghostRing = new THREE.Mesh(
          new THREE.TorusGeometry(pulleyR, 0.05, 14, 48),
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.45,
            roughness: 0.3,
          }),
        );
        pulleyGroup.add(ghostRing);
      } else if (p.pulleyShape === 'thin_hoop') {
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(pulleyR, 0.12, 16, 52),
          steelMat(),
        );
        pulleyGroup.add(rim);
        for (let i = 0; i < 4; i++) {
          const sp = new THREE.Mesh(
            new THREE.BoxGeometry(pulleyR * 1.9, 0.06, 0.08),
            i === 0 ? brassMat() : darkFrameMat(),
          );
          sp.rotation.z = (i * Math.PI) / 4;
          pulleyGroup.add(sp);
        }
      } else {
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(pulleyR, pulleyR, 0.24, 44),
          p.pulleyShape === 'spoked_wheel' ? darkFrameMat() : steelMat(),
        );
        disc.rotation.x = Math.PI / 2;
        pulleyGroup.add(disc);

        const grooveRim = new THREE.Mesh(
          new THREE.TorusGeometry(pulleyR, 0.075, 14, 48),
          emeraldMetalMat(),
        );
        pulleyGroup.add(grooveRim);

        const indexMarker = new THREE.Mesh(
          new THREE.BoxGeometry(pulleyR * 0.9, 0.09, 0.28),
          brassMat(),
        );
        indexMarker.position.x = pulleyR * 0.45;
        pulleyGroup.add(indexMarker);
      }

      // Vertical strings & hanging blocks m1 (left) and m2 (right)
      const baseY1 = -0.65;
      const baseY2 = -0.65;
      const y1 = Math.max(-1.85, Math.min(0.25, baseY1 + simMotion.atwoodShiftY));
      const y2 = Math.max(-1.85, Math.min(0.25, baseY2 - simMotion.atwoodShiftY));
      animTargets.atwoodBaseY1 = baseY1;
      animTargets.atwoodBaseY2 = baseY2;
      animTargets.atwoodPulleyY = pulleyY;

      const s1Len = Math.max(0.2, pulleyY - y1);
      const s2Len = Math.max(0.2, pulleyY - y2);

      const stringMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.4,
        metalness: 0.3,
      });

      const string1 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 10), stringMat);
      string1.scale.y = s1Len;
      string1.position.set(-pulleyR, pulleyY - s1Len / 2, 0.04);
      dynamicGroup.add(string1);
      animTargets.atwoodString1 = string1;

      const string2 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 10), stringMat);
      string2.scale.y = s2Len;
      string2.position.set(pulleyR, pulleyY - s2Len / 2, 0.04);
      dynamicGroup.add(string2);
      animTargets.atwoodString2 = string2;

      const size1 = 0.36 + Math.pow(p.mass1Kg, 0.32) * 0.14;
      const size2 = 0.36 + Math.pow(p.mass2Kg, 0.32) * 0.14;

      // Block 1 (Left, Sky Blue)
      const block1Group = new THREE.Group();
      block1Group.position.set(-pulleyR, y1, 0.04);
      dynamicGroup.add(block1Group);
      animTargets.atwoodBlock1 = block1Group;

      const mesh1 = new THREE.Mesh(
        new THREE.BoxGeometry(size1, size1, size1),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.4, roughness: 0.3 }),
      );
      block1Group.add(mesh1);

      // Block 2 (Right, Rose)
      const block2Group = new THREE.Group();
      block2Group.position.set(pulleyR, y2, 0.04);
      dynamicGroup.add(block2Group);
      animTargets.atwoodBlock2 = block2Group;

      const mesh2 = new THREE.Mesh(
        new THREE.BoxGeometry(size2, size2, size2),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e, metalness: 0.4, roughness: 0.3 }),
      );
      block2Group.add(mesh2);

      // Independent FBD force vectors on blocks & pulley
      if (p.showForceVectors) {
        const t1Len = Math.max(0.4, Math.min(1.15, a.tension1N * 0.016));
        const t2Len = Math.max(0.4, Math.min(1.15, a.tension2N * 0.016));
        const w1Len = Math.max(0.35, Math.min(1.15, p.mass1Kg * GRAVITY_MPS2 * 0.016));
        const w2Len = Math.max(0.35, Math.min(1.15, p.mass2Kg * GRAVITY_MPS2 * 0.016));

        block1Group.add(
          createVectorArrow(new THREE.Vector3(0, size1 / 2, 0.24), new THREE.Vector3(0, 1, 0), t1Len, 0x34d399, 0.034),
        );
        block1Group.add(
          createVectorArrow(new THREE.Vector3(0, -size1 / 2, 0.24), new THREE.Vector3(0, -1, 0), w1Len, 0xfbbf24, 0.034),
        );
        block2Group.add(
          createVectorArrow(new THREE.Vector3(0, size2 / 2, 0.24), new THREE.Vector3(0, 1, 0), t2Len, 0x34d399, 0.034),
        );
        block2Group.add(
          createVectorArrow(new THREE.Vector3(0, -size2 / 2, 0.24), new THREE.Vector3(0, -1, 0), w2Len, 0xfbbf24, 0.034),
        );
      }

      // Torque arc on pulley showing CW/CCW acceleration
      if (p.showTorqueArcs && Math.abs(a.pulleyAlphaRadS2) > 0.05) {
        dynamicGroup.add(
          createCurvedXYArcArrow(
            new THREE.Vector3(0, pulleyY, 0.26),
            pulleyR + 0.26,
            a.pulleyAlphaRadS2 > 0,
            0xfbbf24,
            Math.PI * 0.45,
            Math.PI * 0.28,
          ),
        );
      }

      // Clean unclipped tension & mass labels
      const lbl1 = createLabelSprite(
        `m₁=${p.mass1Kg.toFixed(1)}kg  |  T₁=${a.tension1N.toFixed(1)}N`,
        '#7dd3fc',
        'rgba(4, 16, 13, 0.93)',
        1.95,
        0.34,
      );
      lbl1.position.set(-1.55, -1.9, 0.3);
      dynamicGroup.add(lbl1);

      const lbl2 = createLabelSprite(
        `m₂=${p.mass2Kg.toFixed(1)}kg  |  T₂=${a.tension2N.toFixed(1)}N`,
        '#fda4af',
        'rgba(4, 16, 13, 0.93)',
        1.95,
        0.34,
      );
      lbl2.position.set(1.55, -1.9, 0.3);
      dynamicGroup.add(lbl2);

      const topBanner = createLabelSprite(
        Math.abs(a.tensionDiffN) > 0.05
          ? `T₂ − T₁ = ${a.tensionDiffN >= 0 ? '+' : ''}${a.tensionDiffN.toFixed(1)} N  ⇒  a = ${a.linearAccelMps2.toFixed(2)} m/s²`
          : `T₁ = T₂ = ${a.tension1N.toFixed(1)} N  ⇒  a = ${a.linearAccelMps2.toFixed(2)} m/s²`,
        Math.abs(a.tensionDiffN) > 0.05 ? '#fde68a' : '#6ee7b7',
        'rgba(4, 16, 13, 0.94)',
        3.2,
        0.38,
      );
      topBanner.position.set(0, 2.15, 0.3);
      dynamicGroup.add(topBanner);
    };

    // ── MODE 3: ROLLING INCLINE RACE (EK 5.6.A.3) ─────────────────────────────
    const buildRollingInclineScene = (p: RotDyn56Params, res: RotDyn56Result) => {
      const r = res.rolling;
      const thetaRad = (p.inclineAngleDeg * Math.PI) / 180;
      const rampLen = 4.6;
      const wheelR = 0.36 + (p.rollingRadiusM - 0.2) * 0.45; // ~0.36 to 0.62

      const baseRightX = 2.05;
      const baseY = -1.65;
      const topX = baseRightX - rampLen * Math.cos(thetaRad);
      const topY = baseY + rampLen * Math.sin(thetaRad);

      const downDir = new THREE.Vector3(Math.cos(thetaRad), -Math.sin(thetaRad), 0);
      const normalDir = new THREE.Vector3(Math.sin(thetaRad), Math.cos(thetaRad), 0);

      // Laboratory bench floor
      const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.18, 2.2), darkFrameMat());
      floorSlab.position.set(0, baseY - 0.1, 0);
      dynamicGroup.add(floorSlab);

      // Inclined track plank
      const rampPlank = new THREE.Mesh(new THREE.BoxGeometry(rampLen, 0.16, 1.55), darkFrameMat());
      rampPlank.position.set((topX + baseRightX) / 2, (topY + baseY) / 2, 0);
      rampPlank.rotation.z = -thetaRad;
      dynamicGroup.add(rampPlank);

      const trackSurface = new THREE.Mesh(
        new THREE.BoxGeometry(rampLen, 0.03, 1.5),
        emeraldMetalMat(),
      );
      trackSurface.position
        .set((topX + baseRightX) / 2, (topY + baseY) / 2, 0)
        .addScaledVector(normalDir, 0.085);
      trackSurface.rotation.z = -thetaRad;
      dynamicGroup.add(trackSurface);

      // Support pillar under upper ramp end
      const hSupport = Math.max(0.2, topY - baseY);
      const supportCol = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, hSupport, 1.35),
        darkFrameMat(),
      );
      supportCol.position.set(topX + 0.12, baseY + hSupport / 2, 0);
      dynamicGroup.add(supportCol);

      // Rolling body positioned along ramp
      const startTop = new THREE.Vector3(topX, topY, 0)
        .addScaledVector(downDir, 0.55)
        .addScaledVector(normalDir, 0.1 + wheelR);

      animTargets.rollingRampTop = startTop.clone();
      animTargets.rollingDownDir = downDir.clone();
      animTargets.rollingNormalDir = normalDir.clone();
      animTargets.rollingRadiusW = wheelR;
      animTargets.rollingRampWorldLen = rampLen - 1.1;

      const wheelGroup = new THREE.Group();
      const sClamped = Math.min(rampLen - 1.1, simMotion.rollingDistS);
      wheelGroup.position
        .copy(startTop)
        .addScaledVector(downDir, sClamped)
        .add(new THREE.Vector3(0, 0, 0.28));
      wheelGroup.rotation.z = simMotion.rollingAngleZ;
      dynamicGroup.add(wheelGroup);
      animTargets.rollingWheel = wheelGroup;

      if (p.rollingShape === 'solid_sphere') {
        const sph = new THREE.Mesh(new THREE.SphereGeometry(wheelR, 32, 24), steelMat());
        wheelGroup.add(sph);
        const band = new THREE.Mesh(new THREE.TorusGeometry(wheelR + 0.01, 0.04, 12, 36), brassMat());
        wheelGroup.add(band);
      } else if (p.rollingShape === 'hollow_sphere') {
        const outer = new THREE.Mesh(
          new THREE.SphereGeometry(wheelR, 28, 20),
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            metalness: 0.45,
            roughness: 0.25,
            transparent: true,
            opacity: 0.72,
          }),
        );
        wheelGroup.add(outer);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(wheelR, 0.05, 12, 36), brassMat());
        wheelGroup.add(ring);
      } else if (p.rollingShape === 'thin_hoop') {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(wheelR, 0.09, 16, 48), steelMat());
        wheelGroup.add(hoop);
        const cross = new THREE.Mesh(new THREE.BoxGeometry(wheelR * 1.9, 0.05, 0.06), brassMat());
        wheelGroup.add(cross);
      } else {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(wheelR, wheelR, 0.42, 40), steelMat());
        cyl.rotation.x = Math.PI / 2;
        wheelGroup.add(cyl);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(wheelR * 1.85, 0.08, 0.45), brassMat());
        wheelGroup.add(stripe);
      }

      // Optional frictionless sliding ghost block in back lane (proves a_roll < g sin θ)
      if (p.showFbdDecomposition) {
        const ghostGroup = new THREE.Group();
        const ghostS = Math.min(rampLen - 1.1, simMotion.ghostBlockDistS);
        ghostGroup.position
          .copy(new THREE.Vector3(topX, topY, 0))
          .addScaledVector(downDir, 0.55 + ghostS)
          .addScaledVector(normalDir, 0.1 + 0.22)
          .add(new THREE.Vector3(0, 0, -0.4));
        ghostGroup.rotation.z = -thetaRad;
        dynamicGroup.add(ghostGroup);
        animTargets.rollingGhost = ghostGroup;

        const ghostBox = new THREE.Mesh(
          new THREE.BoxGeometry(0.44, 0.44, 0.42),
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.45,
            roughness: 0.35,
          }),
        );
        ghostGroup.add(ghostBox);
      }

      // Force arrows on rolling body (at current wheel pos)
      if (p.showForceVectors) {
        const contactPt = wheelGroup.position.clone().addScaledVector(normalDir, -wheelR);
        // Uphill static friction vector at contact point (creates CW torque!)
        const fLen = Math.max(0.38, Math.min(1.1, r.actualFrictionN * 0.032));
        dynamicGroup.add(
          createVectorArrow(
            contactPt.clone().add(new THREE.Vector3(0, 0, 0.26)),
            downDir.clone().negate(),
            fLen,
            0xf43f5e,
            0.036,
          ),
        );
        // Gravity parallel component at CM
        const gLen = Math.max(0.48, Math.min(1.3, r.gravityParallelN * 0.025));
        dynamicGroup.add(
          createVectorArrow(
            wheelGroup.position.clone().add(new THREE.Vector3(0, 0, 0.26)),
            downDir,
            gLen,
            0xfbbf24,
            0.036,
          ),
        );
        // Normal force at contact point
        dynamicGroup.add(
          createVectorArrow(
            contactPt.clone().add(new THREE.Vector3(0, 0, 0.26)),
            normalDir,
            0.85,
            0x34d399,
            0.032,
          ),
        );
      }

      const topBanner = createLabelSprite(
        r.isSlipping
          ? `SLIPPING! a_cm = ${r.linearAccelMps2.toFixed(2)} m/s²  (μ_s < ${r.minMuForNoSlip.toFixed(2)})`
          : `a_cm = g sin θ / (1 + ${r.shapeFactorC.toFixed(2)}) = ${r.linearAccelMps2.toFixed(2)} m/s²`,
        r.isSlipping ? '#fda4af' : '#6ee7b7',
        'rgba(4, 16, 13, 0.94)',
        3.2,
        0.38,
      );
      topBanner.position.set(0, 2.08, 0.25);
      dynamicGroup.add(topBanner);

      const footLbl = createLabelSprite(
        `f_s = ${r.actualFrictionN.toFixed(1)} N  |  Block (g sin θ) = ${r.blockFrictionlessAccelMps2.toFixed(2)} m/s²`,
        '#fde68a',
        'rgba(4, 16, 13, 0.92)',
        3.0,
        0.34,
      );
      footLbl.position.set(0, -2.05, 0.25);
      dynamicGroup.add(footLbl);
    };

    // ── MODE 4: PIVOTED FALLING ROD (EK 5.6.A.3) ──────────────────────────────
    const buildPivotedRodScene = (p: RotDyn56Params, res: RotDyn56Result) => {
      const rod = res.rod;
      const wallX = -1.65;
      const hingeY = 0.65;
      const rodWorldLen = 2.6 + (p.rodLengthM - 1.5) * 0.45; // ~2.6 to 3.45

      // Heavy mounting wall column & brass hinge pin
      const wallCol = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.2, 0.95), darkFrameMat());
      wallCol.position.set(wallX - 0.21, 0.05, 0);
      dynamicGroup.add(wallCol);

      const hingePin = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.46, 24), brassMat());
      hingePin.rotation.x = Math.PI / 2;
      hingePin.position.set(wallX, hingeY, 0);
      dynamicGroup.add(hingePin);

      // Horizontal reference dashed line
      dynamicGroup.add(
        createDashedSegment(
          new THREE.Vector3(wallX, hingeY, -0.15),
          new THREE.Vector3(wallX + rodWorldLen + 0.3, hingeY, -0.15),
          0x10b981,
          0.4,
        ),
      );

      // Pivoted rigid rod group
      const rodGroup = new THREE.Group();
      rodGroup.position.set(wallX, hingeY, 0);
      rodGroup.rotation.z = p.isPlaying
        ? simMotion.rodAngleRad
        : (p.releaseAngleDeg * Math.PI) / 180;
      dynamicGroup.add(rodGroup);
      animTargets.pivotedRod = rodGroup;

      const beamCore = new THREE.Mesh(
        new THREE.BoxGeometry(rodWorldLen, 0.18, 0.24),
        steelMat(),
      );
      beamCore.position.x = rodWorldLen / 2;
      rodGroup.add(beamCore);

      const beamTrim = new THREE.Mesh(
        new THREE.BoxGeometry(rodWorldLen, 0.045, 0.27),
        emeraldMetalMat(),
      );
      beamTrim.position.set(rodWorldLen / 2, 0.09, 0);
      rodGroup.add(beamTrim);

      // Center of mass pin on rod
      const cmPin = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.12, 0),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.65 }),
      );
      cmPin.position.set(rodWorldLen / 2, 0, 0.18);
      rodGroup.add(cmPin);

      // Optional added tip mass
      if (p.tipMassKg > 0.05) {
        const tipR = 0.16 + Math.pow(p.tipMassKg, 0.34) * 0.08;
        const tipSphere = new THREE.Mesh(
          new THREE.SphereGeometry(tipR, 22, 22),
          new THREE.MeshStandardMaterial({ color: 0xf43f5e, metalness: 0.5, roughness: 0.25 }),
        );
        tipSphere.position.set(rodWorldLen, 0, 0);
        rodGroup.add(tipSphere);
      }

      // Free-fall comparison sphere starting right next to rod tip (shows a_tip > g!)
      const initRad = (p.releaseAngleDeg * Math.PI) / 180;
      const tipStart = new THREE.Vector3(
        wallX + rodWorldLen * Math.cos(initRad),
        hingeY + rodWorldLen * Math.sin(initRad),
        0.34,
      );
      animTargets.freeFallStartPos = tipStart.clone();

      const freeFallSphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 20, 20),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.55,
        }),
      );
      freeFallSphere.position.set(tipStart.x, tipStart.y - simMotion.freeFallDropY, tipStart.z);
      dynamicGroup.add(freeFallSphere);
      animTargets.freeFallSphere = freeFallSphere;

      // Force vectors: Mg at CM, hinge reaction H = (Hx, Hy)
      if (p.showForceVectors) {
        const cmWorld = new THREE.Vector3(
          wallX + (rodWorldLen / 2) * Math.cos(rodGroup.rotation.z),
          hingeY + (rodWorldLen / 2) * Math.sin(rodGroup.rotation.z),
          0.26,
        );
        dynamicGroup.add(
          createVectorArrow(cmWorld, new THREE.Vector3(0, -1, 0), 1.0, 0xfbbf24, 0.036),
        );

        const hVec = new THREE.Vector3(rod.hingeReactionX_N, rod.hingeReactionY_N, 0);
        if (hVec.length() > 0.2) {
          dynamicGroup.add(
            createVectorArrow(
              new THREE.Vector3(wallX, hingeY, 0.28),
              hVec.normalize(),
              Math.max(0.45, Math.min(1.2, rod.hingeMagN * 0.03)),
              0xa78bfa,
              0.038,
            ),
          );
        }
      }

      if (p.showTorqueArcs && rod.alphaMagRadS2 > 0.05) {
        dynamicGroup.add(
          createCurvedXYArcArrow(
            new THREE.Vector3(wallX, hingeY, 0.26),
            0.78,
            false,
            0xf43f5e,
            Math.PI * 0.45,
            0.15,
          ),
        );
      }

      const topBanner = createLabelSprite(
        `α = ${rod.alphaMagRadS2.toFixed(2)} rad/s²  |  Tip a = ${rod.tipAccelInGs.toFixed(2)}g ${rod.exceedsFreeFallG ? '(> g!)' : ''}`,
        rod.exceedsFreeFallG ? '#fde68a' : '#6ee7b7',
        'rgba(4, 16, 13, 0.94)',
        3.25,
        0.38,
      );
      topBanner.position.set(0.15, 2.1, 0.25);
      dynamicGroup.add(topBanner);

      const hingeLbl = createLabelSprite(
        `Hinge H = (${rod.hingeReactionX_N.toFixed(1)}, ${rod.hingeReactionY_N.toFixed(1)}) N  |  Blue Ball = Free Fall (1.00g)`,
        '#ddd6fe',
        'rgba(4, 16, 13, 0.92)',
        3.2,
        0.34,
      );
      hingeLbl.position.set(0.15, -1.95, 0.25);
      dynamicGroup.add(hingeLbl);
    };

    const rebuildScene = () => {
      const { params: p, result: res, viewMode: vMode } = stateRef.current;

      animTargets.rotor = undefined;
      animTargets.atwoodPulley = undefined;
      animTargets.atwoodBlock1 = undefined;
      animTargets.atwoodBlock2 = undefined;
      animTargets.rollingWheel = undefined;
      animTargets.rollingGhost = undefined;
      animTargets.pivotedRod = undefined;
      animTargets.freeFallSphere = undefined;

      while (dynamicGroup.children.length > 0) {
        const child = dynamicGroup.children[0];
        dynamicGroup.remove(child);
        disposeObject3D(child);
      }

      if (lastModeRef.current !== p.mode || lastViewModeRef.current !== vMode) {
        setCameraForMode(p.mode, vMode);
        lastModeRef.current = p.mode;
        lastViewModeRef.current = vMode;
      }

      if (p.mode === 'torque_inertia_lab') {
        buildTorqueInertiaScene(p, res);
      } else if (p.mode === 'massive_pulley_atwood') {
        buildAtwoodScene(p, res);
      } else if (p.mode === 'rolling_incline') {
        buildRollingInclineScene(p, res);
      } else {
        buildPivotedRodScene(p, res);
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
      simMotion.elapsedT += dt;

      if (p.mode === 'torque_inertia_lab' && animTargets.rotor) {
        const alpha = res.torqueLab.alphaRadS2;
        simMotion.rotorOmegaZ = Math.max(-18, Math.min(18, simMotion.rotorOmegaZ + alpha * dt));
        simMotion.rotorAngleZ += simMotion.rotorOmegaZ * dt;
        animTargets.rotor.rotation.z = simMotion.rotorAngleZ;
      } else if (
        p.mode === 'massive_pulley_atwood' &&
        animTargets.atwoodPulley &&
        animTargets.atwoodBlock1 &&
        animTargets.atwoodBlock2 &&
        animTargets.atwoodString1 &&
        animTargets.atwoodString2
      ) {
        const aLin = res.atwood.linearAccelMps2 * 0.25;
        simMotion.atwoodVelY += aLin * dt;
        simMotion.atwoodShiftY += simMotion.atwoodVelY * dt;
        if (Math.abs(simMotion.atwoodShiftY) > 1.0) {
          simMotion.atwoodShiftY = 0;
          simMotion.atwoodVelY = 0;
        }
        simMotion.atwoodPulleyAngleZ += (res.atwood.pulleyAlphaRadS2 * 0.25) * dt;
        animTargets.atwoodPulley.rotation.z = simMotion.atwoodPulleyAngleZ;

        const baseY1 = animTargets.atwoodBaseY1 ?? -0.65;
        const baseY2 = animTargets.atwoodBaseY2 ?? -0.65;
        const pY = animTargets.atwoodPulleyY ?? 1.15;
        const y1 = baseY1 + simMotion.atwoodShiftY;
        const y2 = baseY2 - simMotion.atwoodShiftY;
        animTargets.atwoodBlock1.position.y = y1;
        animTargets.atwoodBlock2.position.y = y2;
        const s1 = Math.max(0.2, pY - y1);
        const s2 = Math.max(0.2, pY - y2);
        animTargets.atwoodString1.scale.y = s1;
        animTargets.atwoodString1.position.y = pY - s1 / 2;
        animTargets.atwoodString2.scale.y = s2;
        animTargets.atwoodString2.position.y = pY - s2 / 2;
      } else if (
        p.mode === 'rolling_incline' &&
        animTargets.rollingWheel &&
        animTargets.rollingRampTop &&
        animTargets.rollingDownDir
      ) {
        const maxS = animTargets.rollingRampWorldLen ?? 3.5;
        const scaleA = 0.35;
        simMotion.rollingVelS += res.rolling.linearAccelMps2 * scaleA * dt;
        simMotion.rollingDistS += simMotion.rollingVelS * dt;
        simMotion.rollingOmegaZ += res.rolling.alphaRadS2 * scaleA * dt;
        simMotion.rollingAngleZ -= simMotion.rollingOmegaZ * dt;

        simMotion.ghostBlockVelS += res.rolling.blockFrictionlessAccelMps2 * scaleA * dt;
        simMotion.ghostBlockDistS += simMotion.ghostBlockVelS * dt;

        if (simMotion.rollingDistS > maxS) {
          simMotion.rollingDistS = 0;
          simMotion.rollingVelS = 0;
          simMotion.rollingOmegaZ = 0;
          simMotion.ghostBlockDistS = 0;
          simMotion.ghostBlockVelS = 0;
        }
        animTargets.rollingWheel.position
          .copy(animTargets.rollingRampTop)
          .addScaledVector(animTargets.rollingDownDir, simMotion.rollingDistS)
          .add(new THREE.Vector3(0, 0, 0.28));
        animTargets.rollingWheel.rotation.z = simMotion.rollingAngleZ;

        if (animTargets.rollingGhost && animTargets.rollingNormalDir) {
          const gClamped = Math.min(maxS, simMotion.ghostBlockDistS);
          const wheelR = animTargets.rollingRadiusW ?? 0.45;
          animTargets.rollingGhost.position
            .copy(animTargets.rollingRampTop)
            .addScaledVector(animTargets.rollingNormalDir, 0.22 - wheelR)
            .addScaledVector(animTargets.rollingDownDir, gClamped)
            .add(new THREE.Vector3(0, 0, -0.4));
        }
      } else if (
        p.mode === 'pivoted_falling_rod' &&
        animTargets.pivotedRod &&
        animTargets.freeFallSphere &&
        animTargets.freeFallStartPos
      ) {
        // Real angle-dependent rotational dynamics α(θ) = -τ(θ)/I_H!
        const M = p.rodMassKg;
        const L = p.rodLengthM;
        const mTip = p.tipMassKg;
        const ih = (1 / 3) * M * L * L + mTip * L * L;
        const alphaInst =
          (-((M * GRAVITY_MPS2 * (L / 2) + mTip * GRAVITY_MPS2 * L) * Math.cos(simMotion.rodAngleRad))) /
          ih;
        const timeScale = 0.55;
        simMotion.rodOmegaRadS += alphaInst * dt * timeScale;
        simMotion.rodAngleRad += simMotion.rodOmegaRadS * dt * timeScale;

        simMotion.freeFallVelY += GRAVITY_MPS2 * dt * timeScale * 0.55;
        simMotion.freeFallDropY += simMotion.freeFallVelY * dt * timeScale;

        if (simMotion.rodAngleRad < -Math.PI * 0.48) {
          simMotion.rodAngleRad = (p.releaseAngleDeg * Math.PI) / 180;
          simMotion.rodOmegaRadS = 0;
          simMotion.freeFallDropY = 0;
          simMotion.freeFallVelY = 0;
        }
        animTargets.pivotedRod.rotation.z = simMotion.rodAngleRad;
        animTargets.freeFallSphere.position.y = Math.max(
          -2.1,
          animTargets.freeFallStartPos.y - simMotion.freeFallDropY,
        );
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

      // Consume pending dirty flags before drawing so a single static update renders once cleanly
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

      const keepAnimating = stateRef.current.params.isPlaying;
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
      data-testid="rotdyn56-viewport"
      className="w-full h-full relative"
    />
  );
}
