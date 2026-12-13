'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  RotEq55Mode,
  RotEq55Params,
  RotEq55Result,
} from '@/lib/physics/rotational-equilibrium-5-5';

export interface RotEq55ViewportProps {
  params: RotEq55Params;
  result: RotEq55Result;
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
      const v = 112 + ((y * 41) % 30);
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
  bgColor = 'rgba(4, 16, 13, 0.92)',
  scaleX = 1.85,
  scaleY = 0.42,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const hPx = 96;
  const aspect = Math.max(1.5, scaleX / Math.max(0.15, scaleY));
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
    while (ctx.measureText(text).width > w - 30 && fontSize > 16) {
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
    emissiveIntensity: 0.48,
    roughness: 0.25,
    metalness: 0.35,
  });

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(shaftRadius, shaftRadius, shaftLen, 14),
    mat,
  );
  shaft.position.set(0, shaftLen / 2, 0);
  g.add(shaft);

  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(shaftRadius * 2.5, headLen, 16),
    mat,
  );
  cone.position.set(0, shaftLen + headLen / 2, 0);
  g.add(cone);

  g.position.copy(origin);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), u);
  return g;
}

function createDashedSegment(
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  colorHex: number,
  opacity = 0.78,
): THREE.Line {
  const geo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
  const mat = new THREE.LineDashedMaterial({
    color: colorHex,
    dashSize: 0.11,
    gapSize: 0.07,
    transparent: true,
    opacity,
  });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  return line;
}

function createCurvedXYArcArrow(
  center: THREE.Vector3,
  radius: number,
  isCcw: boolean,
  colorHex: number,
  arcSpan = Math.PI * 0.65,
  startAngle = Math.PI * 0.18,
): THREE.Group {
  const g = new THREE.Group();
  const pts: THREE.Vector3[] = [];
  const steps = 24;
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const a = isCcw ? startAngle + f * arcSpan : startAngle + arcSpan - f * arcSpan;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.6,
    roughness: 0.25,
    metalness: 0.3,
  });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.028, 10, false), mat));

  const endPt = pts[pts.length - 1];
  const prevPt = pts[pts.length - 2];
  const dir = new THREE.Vector3().subVectors(endPt, prevPt).normalize();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.21, 14), mat);
  cone.position.copy(endPt);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  g.add(cone);

  g.position.copy(center);
  return g;
}

function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => {
        const sm = m as THREE.MeshStandardMaterial;
        if (sm.map) sm.map.dispose();
        m.dispose();
      });
    } else if (mat) {
      const sm = mat as THREE.MeshStandardMaterial;
      if (sm.map) sm.map.dispose();
      mat.dispose();
    }
  });
}

export function RotEq55Viewport({
  params,
  result,
  viewMode,
  resetSimNonce,
}: RotEq55ViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ params, result, viewMode });
  const requestRedrawRef = useRef<((rebuild?: boolean) => void) | null>(null);
  const resetMotionRef = useRef<(() => void) | null>(null);
  const lastGeomKeyRef = useRef<string>('');

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    const aspect = width / height;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const gpu = String(probe.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER) || '');
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040c0a');
    scene.fog = new THREE.Fog('#040c0a', 18, 42);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const metalBump = createBrushedMetalBump();

    // Warm key + cool fill + rim + hemisphere lighting rig
    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.45);
    keyLight.position.set(5.5, 8.5, 7.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x6ee7b7, 0.58);
    fillLight.position.set(-6.0, 4.5, 5.0);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
    rimLight.position.set(0, 6.0, -7.5);
    scene.add(rimLight);

    const hemiLight = new THREE.HemisphereLight(0xd1fae5, 0x051410, 0.55);
    scene.add(hemiLight);

    // Subtle dark laboratory grid floor
    const grid = new THREE.GridHelper(18, 36, 0x10b981, 0x082a21);
    grid.position.y = -2.35;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.22;
    scene.add(grid);

    const perspCamera = new THREE.PerspectiveCamera(40, aspect, 0.1, 100);
    const frustumH = 6.8;
    const orthoCamera = new THREE.OrthographicCamera(
      (-frustumH * aspect) / 2,
      (frustumH * aspect) / 2,
      frustumH / 2,
      -frustumH / 2,
      0.1,
      100,
    );

    const controls = new OrbitControls(perspCamera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = true;
    controls.minDistance = 4.2;
    controls.maxDistance = 17.5;

    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);

    // Real-time kinematics state maintained strictly outside React state (zero 60Hz setState)
    const simMotion = {
      matrixPosX: 0,
      matrixPosY: 0,
      matrixVx: 0,
      matrixVy: 0,
      matrixAngleZ: 0,
      matrixOmegaZ: 0,
      flywheelAngleZ: 0,
      flywheelOmegaZ: stateRef.current.params.flywheelInitialOmega,
      beamTiltZ: 0,
      cantileverTiltZ: 0,
      elapsedT: 0,
    };

    const animTargets: {
      matrixRod?: THREE.Object3D;
      flywheelRotor?: THREE.Object3D;
      beamAssembly?: THREE.Object3D;
      cantileverStrut?: THREE.Object3D;
    } = {};

    const resetMotion = () => {
      const p = stateRef.current.params;
      simMotion.matrixPosX = 0;
      simMotion.matrixPosY = 0;
      simMotion.matrixVx = p.matrixInitialVx * 0.22;
      simMotion.matrixVy = 0;
      simMotion.matrixAngleZ = 0;
      simMotion.matrixOmegaZ = p.matrixInitialOmega;
      simMotion.flywheelAngleZ = 0;
      simMotion.flywheelOmegaZ = p.flywheelInitialOmega;
      simMotion.beamTiltZ = 0;
      simMotion.cantileverTiltZ = 0;
      simMotion.elapsedT = 0;
      if (animTargets.matrixRod) {
        animTargets.matrixRod.position.set(0, 0, 0);
        animTargets.matrixRod.rotation.z = 0;
      }
      if (animTargets.flywheelRotor) {
        animTargets.flywheelRotor.rotation.z = 0;
      }
      if (animTargets.beamAssembly) {
        animTargets.beamAssembly.rotation.z = 0;
      }
      if (animTargets.cantileverStrut) {
        animTargets.cantileverStrut.rotation.z = 0;
      }
    };
    resetMotionRef.current = resetMotion;

    const lastModeRef = { current: '' as RotEq55Mode | '' };
    const lastViewModeRef = { current: '' as '3d' | '2d' | '' };

    const setCameraForMode = (mode: RotEq55Mode, vMode: '3d' | '2d') => {
      if (vMode === '2d') {
        orthoCamera.position.set(0, 0.15, 11.5);
        orthoCamera.lookAt(0, 0.15, 0);
        orthoCamera.updateProjectionMatrix();
        return;
      }

      if (mode === 'equilibrium_matrix') {
        perspCamera.position.set(0.0, 1.35, 10.1);
        controls.target.set(0, 0.05, 0);
      } else if (mode === 'dynamic_spin') {
        perspCamera.position.set(0.25, 1.45, 9.8);
        controls.target.set(0, 0.15, 0);
      } else if (mode === 'static_beam') {
        perspCamera.position.set(0.0, 1.8, 9.4);
        controls.target.set(0, 0.05, 0);
      } else {
        perspCamera.position.set(0.4, 1.55, 9.5);
        controls.target.set(0.15, 0.2, 0);
      }
      controls.update();
    };

    const steelMat = () =>
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.78,
        roughness: 0.28,
        bumpMap: metalBump,
        bumpScale: 0.014,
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

    // ── MODE 1: 2x2 EQUILIBRIUM MATRIX (Air Table Free Rigid Rod) ────────────
    const buildEquilibriumMatrixScene = (p: RotEq55Params, res: RotEq55Result) => {
      const m = res.matrix;
      const rodWorldLen = 3.8;
      const meterToWorld = rodWorldLen / p.rodLengthM;

      // Vertical single-plane frictionless lab backdrop frame (xy-plane)
      const boardFrame = new THREE.Mesh(
        new THREE.BoxGeometry(5.65, 4.35, 0.14),
        darkFrameMat(),
      );
      boardFrame.position.set(0, 0.05, -0.52);
      dynamicGroup.add(boardFrame);

      const boardInner = new THREE.Mesh(
        new THREE.PlaneGeometry(5.38, 4.08),
        new THREE.MeshStandardMaterial({
          color: 0x061613,
          roughness: 0.85,
          metalness: 0.1,
        }),
      );
      boardInner.position.set(0, 0.05, -0.44);
      dynamicGroup.add(boardInner);

      // Calibrated crosshair axes on the air-table plane
      dynamicGroup.add(
        createDashedSegment(
          new THREE.Vector3(-2.9, 0.05, -0.42),
          new THREE.Vector3(2.9, 0.05, -0.42),
          0x10b981,
          0.32,
        ),
      );
      dynamicGroup.add(
        createDashedSegment(
          new THREE.Vector3(0, -1.95, -0.42),
          new THREE.Vector3(0, 2.05, -0.42),
          0x10b981,
          0.32,
        ),
      );

      // Movable & rotatable rigid rod assembly
      const rodGroup = new THREE.Group();
      rodGroup.position.set(simMotion.matrixPosX, simMotion.matrixPosY, 0);
      rodGroup.rotation.z = simMotion.matrixAngleZ;
      dynamicGroup.add(rodGroup);
      animTargets.matrixRod = rodGroup;

      // Composite rigid crossbar: primary anodized bar + metallic rails + beveled end caps + CM collar
      const barCore = new THREE.Mesh(
        new THREE.BoxGeometry(rodWorldLen, 0.24, 0.22),
        steelMat(),
      );
      rodGroup.add(barCore);

      const topRail = new THREE.Mesh(
        new THREE.BoxGeometry(rodWorldLen - 0.1, 0.04, 0.25),
        emeraldMetalMat(),
      );
      topRail.position.y = 0.12;
      rodGroup.add(topRail);

      [-1, 1].forEach((side) => {
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.15, 0.26, 20),
          brassMat(),
        );
        cap.rotation.x = Math.PI / 2;
        cap.position.set(side * (rodWorldLen / 2), 0, 0);
        rodGroup.add(cap);
      });

      // Center of mass diamond collar at r = 0
      const cmCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.19, 0.3, 24),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.55,
          metalness: 0.4,
          roughness: 0.25,
        }),
      );
      cmCollar.rotation.x = Math.PI / 2;
      rodGroup.add(cmCollar);

      // Force clamps & 3D vector arrows attached to exact application locations on the rod
      m.forces.forEach((f) => {
        const xW = f.rM * meterToWorld;
        const colHex = new THREE.Color(f.color).getHex();

        const clamp = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.34, 0.3),
          new THREE.MeshStandardMaterial({
            color: colHex,
            metalness: 0.55,
            roughness: 0.28,
          }),
        );
        clamp.position.set(xW, 0, 0);
        rodGroup.add(clamp);

        if (p.showForceVectors && f.magnitudeN > 0.5) {
          const rad = (f.angleDeg * Math.PI) / 180;
          const vecLen = Math.max(0.45, Math.min(1.65, f.magnitudeN * 0.032));
          const dir = new THREE.Vector3(Math.cos(rad), Math.sin(rad), 0);
          rodGroup.add(createVectorArrow(new THREE.Vector3(xW, 0, 0.16), dir, vecLen, colHex));

          const tip = new THREE.Vector3(xW, 0, 0.16).addScaledVector(dir, vecLen + 0.28);
          const fLbl = createLabelSprite(
            `${f.label}=${f.magnitudeN.toFixed(0)}N (τ=${f.torqueZNm >= 0 ? '+' : ''}${f.torqueZNm.toFixed(0)})`,
            f.color,
            'rgba(4, 16, 13, 0.90)',
            1.65,
            0.31,
          );
          fLbl.position.copy(tip);
          rodGroup.add(fLbl);
        }

        // Lever arm bracket from CM to application point
        if (p.showLeverArms && Math.abs(xW) > 0.14 && f.magnitudeN > 0.5) {
          rodGroup.add(
            createDashedSegment(
              new THREE.Vector3(0, -0.34, 0.12),
              new THREE.Vector3(xW, -0.34, 0.12),
              0xfbbf24,
              0.72,
            ),
          );
        }
      });

      // Curved net-torque arc around CM when Στ ≠ 0
      if (p.showTorqueArcs && !m.isRotationalEq) {
        const isCcw = m.netTorqueZNm > 0;
        rodGroup.add(
          createCurvedXYArcArrow(
            new THREE.Vector3(0, 0, 0.22),
            0.64,
            isCcw,
            0xfbbf24,
            Math.PI * 0.72,
            isCcw ? Math.PI * 0.15 : Math.PI * 0.12,
          ),
        );
      }

      // Net force vector at CM when ΣF ≠ 0
      if (p.showForceVectors && !m.isTranslationalEq) {
        const fDir = new THREE.Vector3(m.netFxN, m.netFyN, 0).normalize();
        const fLen = Math.max(0.55, Math.min(1.35, m.netForceMagN * 0.025));
        rodGroup.add(createVectorArrow(new THREE.Vector3(0, 0, 0.24), fDir, fLen, 0xfbbf24, 0.044));
      }

      // Optional Point-Mass FBD comparison pad in lower-right corner (EK 5.5.A.1.i)
      if (p.showPointMassFbd) {
        const fbdGroup = new THREE.Group();
        fbdGroup.position.set(1.65, -1.25, 0.12);
        dynamicGroup.add(fbdGroup);

        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(1.36, 1.02, 0.06),
          new THREE.MeshStandardMaterial({
            color: 0x071a16,
            metalness: 0.2,
            roughness: 0.75,
          }),
        );
        fbdGroup.add(pad);

        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 18, 18),
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0284c7,
            emissiveIntensity: 0.75,
          }),
        );
        dot.position.z = 0.06;
        fbdGroup.add(dot);

        m.forces.forEach((f, idx) => {
          if (f.magnitudeN > 0.5) {
            const rad = (f.angleDeg * Math.PI) / 180;
            const len = Math.max(0.24, Math.min(0.45, f.magnitudeN * 0.011));
            const offset = idx === 0 ? -0.05 : 0.05;
            fbdGroup.add(
              createVectorArrow(
                new THREE.Vector3(offset, 0, 0.08),
                new THREE.Vector3(Math.cos(rad), Math.sin(rad), 0),
                len,
                new THREE.Color(f.color).getHex(),
                0.022,
              ),
            );
          }
        });

        const fbdLbl = createLabelSprite(
          `Point-Mass FBD: |ΣF|=${m.netForceMagN.toFixed(0)}N`,
          '#7dd3fc',
          'rgba(4, 16, 13, 0.92)',
          1.72,
          0.3,
        );
        fbdLbl.position.set(0, -0.68, 0.14);
        fbdGroup.add(fbdLbl);
      }

      // Top status callout banner directly on frame
      const statusCol =
        m.quadrant === 'both'
          ? '#6ee7b7'
          : m.quadrant === 'rotational_only'
          ? '#7dd3fc'
          : m.quadrant === 'translational_only'
          ? '#fde68a'
          : '#fda4af';
      const topLbl = createLabelSprite(
        m.quadrantLabel,
        statusCol,
        'rgba(4, 16, 13, 0.94)',
        2.95,
        0.38,
      );
      topLbl.position.set(0, 1.98, 0.15);
      dynamicGroup.add(topLbl);
    };

    // ── MODE 2: DYNAMIC SPIN (Flywheel & Newton's 1st Law in Rotational Form) ──
    const buildDynamicSpinScene = (p: RotEq55Params, res: RotEq55Result) => {
      const s = res.spin;
      const wheelMaxR = 1.68;
      const rScale = wheelMaxR / 1.6;

      // Pedestal stand anchored to laboratory floor
      const baseFoot = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 1.5), darkFrameMat());
      baseFoot.position.set(0, -2.22, 0);
      dynamicGroup.add(baseFoot);

      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.25, 24), darkFrameMat());
      pillar.position.set(0, -1.1, -0.45);
      dynamicGroup.add(pillar);

      const axleHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.72, 28), brassMat());
      axleHousing.rotation.x = Math.PI / 2;
      axleHousing.position.set(0, 0.05, -0.22);
      dynamicGroup.add(axleHousing);

      // Rotating flywheel rotor group (rotates in xy-plane about z-axis!)
      const rotor = new THREE.Group();
      rotor.position.set(0, 0.05, 0.05);
      rotor.rotation.z = simMotion.flywheelAngleZ;
      dynamicGroup.add(rotor);
      animTargets.flywheelRotor = rotor;

      // Outer steel flywheel rim
      const outerRim = new THREE.Mesh(
        new THREE.TorusGeometry(wheelMaxR, 0.13, 18, 64),
        steelMat(),
      );
      rotor.add(outerRim);

      // Inner calibrated radius ring at r = 1.0 m
      const midRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.0 * rScale, 0.045, 14, 52),
        emeraldMetalMat(),
      );
      rotor.add(midRing);

      // 6 radial spokes + 1 bold amber index spoke so constant vs changing ω is unmistakable
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3;
        const isIndex = i === 0;
        const spoke = new THREE.Mesh(
          new THREE.BoxGeometry(wheelMaxR * 1.92, isIndex ? 0.13 : 0.08, isIndex ? 0.14 : 0.09),
          isIndex
            ? new THREE.MeshStandardMaterial({
                color: 0xfbbf24,
                emissive: 0xf59e0b,
                emissiveIntensity: 0.45,
                metalness: 0.5,
                roughness: 0.25,
              })
            : steelMat(),
        );
        spoke.rotation.z = ang;
        rotor.add(spoke);
      }

      // Luminous rim tracker bead on the index spoke
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 18, 18),
        new THREE.MeshStandardMaterial({
          color: 0xfde68a,
          emissive: 0xfbbf24,
          emissiveIntensity: 0.75,
        }),
      );
      bead.position.set(wheelMaxR, 0, 0.12);
      rotor.add(bead);

      const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.28, 28), brassMat());
      hubCap.rotation.x = Math.PI / 2;
      rotor.add(hubCap);

      // Applied external tangential forces (stationary laboratory mounts pushing rim/spoke)
      const r1W = p.ccwRadiusM * rScale;
      const r2W = p.cwRadiusM * rScale;

      // CCW force applied at (+r1, 0) pointing UP (+y) => +r1 * F_ccw (CCW)
      if (p.showForceVectors && p.ccwForceN > 0.2) {
        const len1 = Math.max(0.45, Math.min(1.55, p.ccwForceN * 0.036));
        dynamicGroup.add(
          createVectorArrow(
            new THREE.Vector3(r1W, 0.05, 0.25),
            new THREE.Vector3(0, 1, 0),
            len1,
            0x34d399,
            0.04,
          ),
        );
        const l1 = createLabelSprite(
          `F_CCW=${p.ccwForceN.toFixed(0)}N (τ=+${s.tauCcwNm.toFixed(1)})`,
          '#6ee7b7',
          'rgba(4, 16, 13, 0.92)',
          1.85,
          0.34,
        );
        l1.position.set(Math.min(1.55, r1W + 0.25), 0.05 + len1 + 0.24, 0.32);
        dynamicGroup.add(l1);
      }

      // CW force applied at (-r2, 0) pointing UP (+y) => -r2 * F_cw (CW)
      if (p.showForceVectors && p.cwForceN > 0.2) {
        const len2 = Math.max(0.45, Math.min(1.55, p.cwForceN * 0.036));
        dynamicGroup.add(
          createVectorArrow(
            new THREE.Vector3(-r2W, 0.05, 0.25),
            new THREE.Vector3(0, 1, 0),
            len2,
            0xfb7185,
            0.04,
          ),
        );
        const l2 = createLabelSprite(
          `F_CW=${p.cwForceN.toFixed(0)}N (τ=${s.tauCwNm.toFixed(1)})`,
          '#fda4af',
          'rgba(4, 16, 13, 0.92)',
          1.85,
          0.34,
        );
        l2.position.set(Math.max(-1.55, -r2W - 0.25), 0.05 + len2 + 0.24, 0.32);
        dynamicGroup.add(l2);
      }

      // Lever arm radius lines r1 & r2
      if (p.showLeverArms) {
        dynamicGroup.add(
          createDashedSegment(
            new THREE.Vector3(0, 0.05, 0.24),
            new THREE.Vector3(r1W, 0.05, 0.24),
            0x34d399,
            0.85,
          ),
        );
        dynamicGroup.add(
          createDashedSegment(
            new THREE.Vector3(0, 0.05, 0.24),
            new THREE.Vector3(-r2W, 0.05, 0.24),
            0xfb7185,
            0.85,
          ),
        );
      }

      // Bearing friction brake pad when bearingDragNm > 0
      if (p.bearingDragNm > 0.1) {
        const brakePad = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.24, 0.36),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.35 }),
        );
        brakePad.position.set(0, -wheelMaxR - 0.16, 0.05);
        dynamicGroup.add(brakePad);
      }

      // Curved arc showing ω direction (sky blue) and α direction (amber if unbalanced)
      if (p.showTorqueArcs) {
        if (Math.abs(p.flywheelInitialOmega) > 0.05) {
          dynamicGroup.add(
            createCurvedXYArcArrow(
              new THREE.Vector3(0, 0.05, 0.26),
              wheelMaxR + 0.34,
              p.flywheelInitialOmega > 0,
              0x38bdf8,
              Math.PI * 0.42,
              Math.PI * 0.28,
            ),
          );
        }
        if (!s.isRotationalEq) {
          dynamicGroup.add(
            createCurvedXYArcArrow(
              new THREE.Vector3(0, 0.05, 0.26),
              wheelMaxR + 0.52,
              s.netTorqueNm > 0,
              0xfbbf24,
              Math.PI * 0.46,
              -Math.PI * 0.72,
            ),
          );
        }
      }

      const regimeLbl = createLabelSprite(
        s.isRotationalEq
          ? `Στ = 0 N·m  ⇒  ω = ${p.flywheelInitialOmega.toFixed(1)} rad/s (CONSTANT)`
          : `Στ = ${s.netTorqueNm >= 0 ? '+' : ''}${s.netTorqueNm.toFixed(1)} N·m  ⇒  α = ${s.alphaRadS2 >= 0 ? '+' : ''}${s.alphaRadS2.toFixed(2)} rad/s²`,
        s.isRotationalEq ? '#6ee7b7' : '#fde68a',
        'rgba(4, 16, 13, 0.94)',
        3.15,
        0.38,
      );
      regimeLbl.position.set(0, 2.24, 0.2);
      dynamicGroup.add(regimeLbl);
    };

    // ── MODE 3: STATIC BEAM & DUAL SUPPORTS ──────────────────────────────────
    const buildStaticBeamScene = (p: RotEq55Params, res: RotEq55Result) => {
      const b = res.beam;
      const beamWorldLen = 4.6;
      const toWorldX = (xM: number) => (xM / p.beamLengthM - 0.5) * beamWorldLen;

      const xAW = toWorldX(b.supportAM);
      const xBW = toWorldX(b.supportBM);
      const xCmW = toWorldX(p.beamLengthM / 2);
      const xLoadW = toWorldX(p.loadPosM);
      const xPivotW = toWorldX(b.chosenPivotM);

      // Laboratory bench floor slab
      const bench = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.2, 1.8), darkFrameMat());
      bench.position.set(0, -1.62, 0);
      dynamicGroup.add(bench);

      // Two calibrated triangular load-cell support pedestals at xA and xB
      [
        { xW: xAW, label: `F_N,A = ${b.normalAN.toFixed(1)} N`, col: '#34d399', hex: 0x34d399, fN: b.normalAN },
        { xW: xBW, label: `F_N,B = ${b.normalBN.toFixed(1)} N`, col: '#38bdf8', hex: 0x38bdf8, fN: b.normalBN },
      ].forEach((sup) => {
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.65), darkFrameMat());
        base.position.set(sup.xW, -1.44, 0);
        dynamicGroup.add(base);

        const prism = new THREE.Mesh(
          new THREE.ConeGeometry(0.24, 1.18, 4),
          new THREE.MeshStandardMaterial({
            color: sup.hex,
            metalness: 0.55,
            roughness: 0.3,
          }),
        );
        prism.rotation.y = Math.PI / 4;
        prism.position.set(sup.xW, -0.78, 0);
        dynamicGroup.add(prism);

        if (p.showForceVectors && sup.fN > 0.5) {
          const vLen = Math.max(0.35, Math.min(1.45, sup.fN * 0.0085));
          dynamicGroup.add(
            createVectorArrow(
              new THREE.Vector3(sup.xW, -0.18, 0.26),
              new THREE.Vector3(0, 1, 0),
              vLen,
              sup.hex,
              0.038,
            ),
          );
        }

        const sLbl = createLabelSprite(sup.label, sup.col, 'rgba(4, 16, 13, 0.92)', 1.52, 0.31);
        sLbl.position.set(sup.xW, -1.96, 0.35);
        dynamicGroup.add(sLbl);
      });

      // Pivot anchor for the beam assembly (tilts about B or A if tipping!)
      const fulcrumWorldX =
        b.tippingDirection === 'cw_over_B'
          ? xBW
          : b.tippingDirection === 'ccw_over_A'
          ? xAW
          : 0;
      const beamAssembly = new THREE.Group();
      beamAssembly.position.set(fulcrumWorldX, -0.04, 0);
      const targetTilt =
        b.tippingDirection === 'cw_over_B'
          ? -0.22
          : b.tippingDirection === 'ccw_over_A'
          ? 0.22
          : 0;
      beamAssembly.rotation.z = p.isPlaying ? simMotion.beamTiltZ : targetTilt;
      dynamicGroup.add(beamAssembly);
      animTargets.beamAssembly = beamAssembly;

      const localShift = -fulcrumWorldX;

      // Rigid horizontal bridge beam (multi-part I-beam look)
      const beamWeb = new THREE.Mesh(
        new THREE.BoxGeometry(beamWorldLen, 0.2, 0.34),
        steelMat(),
      );
      beamWeb.position.set(localShift, 0, 0);
      beamAssembly.add(beamWeb);

      const beamFlangeTop = new THREE.Mesh(
        new THREE.BoxGeometry(beamWorldLen + 0.04, 0.05, 0.42),
        emeraldMetalMat(),
      );
      beamFlangeTop.position.set(localShift, 0.11, 0);
      beamAssembly.add(beamFlangeTop);

      // Beam CM weight arrow & marker
      const cmPin = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.7 }),
      );
      cmPin.position.set(xCmW + localShift, 0, 0.22);
      beamAssembly.add(cmPin);

      if (p.showForceVectors) {
        const wLen = Math.max(0.35, Math.min(1.25, b.beamWeightN * 0.0085));
        beamAssembly.add(
          createVectorArrow(
            new THREE.Vector3(xCmW + localShift, -0.1, 0.22),
            new THREE.Vector3(0, -1, 0),
            wLen,
            0xfbbf24,
            0.036,
          ),
        );
      }

      // Movable cargo load block sitting on top of the beam
      const loadSize = 0.28 + Math.pow(p.loadMassKg, 0.34) * 0.14;
      const loadMesh = new THREE.Mesh(
        new THREE.BoxGeometry(loadSize, loadSize, loadSize),
        new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          metalness: 0.42,
          roughness: 0.3,
        }),
      );
      loadMesh.position.set(xLoadW + localShift, 0.135 + loadSize / 2, 0);
      beamAssembly.add(loadMesh);

      if (p.showForceVectors && b.loadWeightN > 0.5) {
        const lLen = Math.max(0.4, Math.min(1.45, b.loadWeightN * 0.0085));
        beamAssembly.add(
          createVectorArrow(
            new THREE.Vector3(xLoadW + localShift, 0.02, 0.26),
            new THREE.Vector3(0, -1, 0),
            lLen,
            0xfb7185,
            0.038,
          ),
        );
        const loadLbl = createLabelSprite(
          `m_load g = ${b.loadWeightN.toFixed(0)} N`,
          '#fda4af',
          'rgba(4, 16, 13, 0.92)',
          1.5,
          0.3,
        );
        loadLbl.position.set(xLoadW + localShift, 0.36 + loadSize, 0.25);
        beamAssembly.add(loadLbl);
      }

      // Chosen Reference Pivot Pin (glowing amber ring showing Στ = 0 holds about ANY pivot!)
      const pivotPin = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.038, 14, 32),
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.8,
        }),
      );
      pivotPin.position.set(xPivotW, -0.04, 0.28);
      dynamicGroup.add(pivotPin);

      const pivLbl = createLabelSprite(
        b.isTipping
          ? `TIPPING! Στ = ${b.tippingTorqueNm.toFixed(1)} N·m`
          : `Ref. Pivot x=${b.chosenPivotM.toFixed(1)} m  |  Στ = ${b.netTorqueAboutPivotNm.toFixed(1)} N·m`,
        b.isTipping ? '#fda4af' : '#fde68a',
        'rgba(4, 16, 13, 0.94)',
        2.65,
        0.36,
      );
      pivLbl.position.set(0, 1.82, 0.25);
      dynamicGroup.add(pivLbl);
    };

    // ── MODE 4: WALL & CABLE CANTILEVER STRUT ────────────────────────────────
    const buildCantileverScene = (p: RotEq55Params, res: RotEq55Result) => {
      const c = res.cantilever;
      const strutWorldLen = 3.9;
      const toStrutX = (xM: number) => (xM / p.strutLengthM) * strutWorldLen;
      const wallX = -1.9;
      const hingeY = -0.35;

      // Vertical masonry/steel structural wall pillar at left
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 4.4, 1.35),
        darkFrameMat(),
      );
      wall.position.set(wallX - 0.23, 0.45, 0);
      dynamicGroup.add(wall);

      const wallTrim = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 4.4, 1.38),
        steelMat(),
      );
      wallTrim.position.set(wallX, 0.45, 0);
      dynamicGroup.add(wallTrim);

      // Bolted brass hinge pin at (wallX, hingeY, 0)
      const hingeMount = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 24), brassMat());
      hingeMount.rotation.x = Math.PI / 2;
      hingeMount.position.set(wallX, hingeY, 0);
      dynamicGroup.add(hingeMount);

      // Strut assembly pivoted directly about the wall hinge!
      const strutGroup = new THREE.Group();
      strutGroup.position.set(wallX, hingeY, 0);
      const staticSag = c.isRotationalEq
        ? 0
        : Math.max(-0.26, Math.min(0.26, c.netTorqueHingeNm * 0.0012));
      strutGroup.rotation.z = p.isPlaying ? simMotion.cantileverTiltZ : staticSag;
      dynamicGroup.add(strutGroup);
      animTargets.cantileverStrut = strutGroup;

      const strutBeam = new THREE.Mesh(
        new THREE.BoxGeometry(strutWorldLen, 0.18, 0.26),
        steelMat(),
      );
      strutBeam.position.set(strutWorldLen / 2, 0, 0);
      strutGroup.add(strutBeam);

      const strutStrip = new THREE.Mesh(
        new THREE.BoxGeometry(strutWorldLen, 0.04, 0.28),
        emeraldMetalMat(),
      );
      strutStrip.position.set(strutWorldLen / 2, 0.09, 0);
      strutGroup.add(strutStrip);

      // Hanging sign mass at xSign
      const signX = toStrutX(p.signPosM);
      const hanger = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.56, 10),
        steelMat(),
      );
      hanger.position.set(signX, -0.34, 0);
      strutGroup.add(hanger);

      const signBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 0.44, 0.26),
        new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          metalness: 0.35,
          roughness: 0.35,
        }),
      );
      signBox.position.set(signX, -0.74, 0);
      strutGroup.add(signBox);

      // Angled guy-wire cable from strut attach point to wall anchor
      const cableAttachX = toStrutX(p.cableAttachM);
      const thetaRad = (p.cableAngleDeg * Math.PI) / 180;
      const wallAnchorDy = cableAttachX * Math.tan(thetaRad);
      const clampedWallAnchorY = Math.min(2.45, hingeY + wallAnchorDy);

      const attachWorld = new THREE.Vector3(
        wallX + cableAttachX * Math.cos(strutGroup.rotation.z),
        hingeY + cableAttachX * Math.sin(strutGroup.rotation.z),
        0,
      );
      const anchorWorld = new THREE.Vector3(wallX, clampedWallAnchorY, 0);

      const anchorRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 12, 24), brassMat());
      anchorRing.position.copy(anchorWorld);
      dynamicGroup.add(anchorRing);

      const cableDir = new THREE.Vector3().subVectors(anchorWorld, attachWorld);
      const cableLen = cableDir.length();
      const cableMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.026, cableLen, 12),
        new THREE.MeshStandardMaterial({
          color: 0x34d399,
          emissive: 0x10b981,
          emissiveIntensity: 0.38,
          metalness: 0.6,
          roughness: 0.25,
        }),
      );
      cableMesh.position.copy(attachWorld).addScaledVector(cableDir, 0.5);
      cableMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cableDir.clone().normalize());
      dynamicGroup.add(cableMesh);

      // Tension vector arrow along cable
      if (p.showForceVectors) {
        const tLen = Math.max(0.55, Math.min(1.55, c.activeTensionN * 0.0042));
        dynamicGroup.add(
          createVectorArrow(
            attachWorld.clone().add(new THREE.Vector3(0, 0, 0.2)),
            cableDir.clone().normalize(),
            tLen,
            0x34d399,
            0.04,
          ),
        );

        // Strut weight arrow at CM
        const cmLen = Math.max(0.4, Math.min(1.1, c.strutWeightN * 0.005));
        strutGroup.add(
          createVectorArrow(
            new THREE.Vector3(strutWorldLen / 2, -0.1, 0.2),
            new THREE.Vector3(0, -1, 0),
            cmLen,
            0xfbbf24,
            0.036,
          ),
        );

        // Sign weight arrow
        const sLen = Math.max(0.45, Math.min(1.3, c.signWeightN * 0.005));
        strutGroup.add(
          createVectorArrow(
            new THREE.Vector3(signX, -0.96, 0.2),
            new THREE.Vector3(0, -1, 0),
            sLen,
            0xfb7185,
            0.038,
          ),
        );

        // Hinge reaction vector H = (Hx, Hy)
        const hVec = new THREE.Vector3(c.hingeHxN, c.hingeHyN, 0);
        const hLen = Math.max(0.45, Math.min(1.4, c.hingeMagN * 0.0042));
        dynamicGroup.add(
          createVectorArrow(
            new THREE.Vector3(wallX, hingeY, 0.24),
            hVec.normalize(),
            hLen,
            0xa78bfa,
            0.038,
          ),
        );
      }

      // Perpendicular lever arm r_perp from wall hinge to cable line of action
      if (p.showLeverArms) {
        const u = cableDir.clone().normalize();
        const hingeToAttach = new THREE.Vector3().subVectors(attachWorld, new THREE.Vector3(wallX, hingeY, 0));
        const proj = hingeToAttach.dot(u);
        const footPt = attachWorld.clone().addScaledVector(u, -proj);
        footPt.z = 0.16;
        dynamicGroup.add(
          createDashedSegment(new THREE.Vector3(wallX, hingeY, 0.16), footPt, 0xfbbf24, 0.88),
        );
      }

      const tLbl = createLabelSprite(
        `T = ${c.activeTensionN.toFixed(0)} N (T_eq = ${c.equilibriumTensionN.toFixed(0)} N)  |  r_⊥ = ${c.leverArmCableM.toFixed(2)} m`,
        c.isRotationalEq ? '#6ee7b7' : '#fde68a',
        'rgba(4, 16, 13, 0.94)',
        3.0,
        0.36,
      );
      tLbl.position.set(0.2, 2.02, 0.25);
      dynamicGroup.add(tLbl);

      const hLbl = createLabelSprite(
        `Hinge H = (${c.hingeHxN.toFixed(0)}, ${c.hingeHyN.toFixed(0)}) N`,
        '#ddd6fe',
        'rgba(4, 16, 13, 0.90)',
        1.8,
        0.31,
      );
      hLbl.position.set(wallX + 0.65, hingeY - 0.72, 0.25);
      dynamicGroup.add(hLbl);
    };

    const rebuildScene = () => {
      const { params: p, result: res, viewMode: vMode } = stateRef.current;

      animTargets.matrixRod = undefined;
      animTargets.flywheelRotor = undefined;
      animTargets.beamAssembly = undefined;
      animTargets.cantileverStrut = undefined;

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

      if (p.mode === 'equilibrium_matrix') {
        buildEquilibriumMatrixScene(p, res);
      } else if (p.mode === 'dynamic_spin') {
        buildDynamicSpinScene(p, res);
      } else if (p.mode === 'static_beam') {
        buildStaticBeamScene(p, res);
      } else {
        buildCantileverScene(p, res);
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

      if (p.mode === 'equilibrium_matrix' && animTargets.matrixRod) {
        const m = res.matrix;
        const accelScale = 0.085;
        simMotion.matrixVx += m.accelCmXMps2 * dt * accelScale;
        simMotion.matrixVy += m.accelCmYMps2 * dt * accelScale;
        simMotion.matrixPosX += simMotion.matrixVx * dt;
        simMotion.matrixPosY += simMotion.matrixVy * dt;

        // Soft periodic wrap inside air table so motion stays continuously observable
        if (Math.abs(simMotion.matrixPosX) > 1.35 || Math.abs(simMotion.matrixPosY) > 1.15) {
          simMotion.matrixPosX = 0;
          simMotion.matrixPosY = 0;
          simMotion.matrixVx = p.matrixInitialVx * 0.22;
          simMotion.matrixVy = 0;
        }

        const alphaScale = 0.28;
        simMotion.matrixOmegaZ = Math.max(
          -5.5,
          Math.min(5.5, simMotion.matrixOmegaZ + m.alphaRadS2 * dt * alphaScale),
        );
        simMotion.matrixAngleZ = (simMotion.matrixAngleZ + simMotion.matrixOmegaZ * dt) % (Math.PI * 2);

        animTargets.matrixRod.position.set(simMotion.matrixPosX, simMotion.matrixPosY, 0);
        animTargets.matrixRod.rotation.z = simMotion.matrixAngleZ;
      } else if (p.mode === 'dynamic_spin' && animTargets.flywheelRotor) {
        const s = res.spin;
        const alphaScale = 0.42;
        simMotion.flywheelOmegaZ = Math.max(
          -7.5,
          Math.min(7.5, simMotion.flywheelOmegaZ + s.alphaRadS2 * dt * alphaScale),
        );
        simMotion.flywheelAngleZ =
          (simMotion.flywheelAngleZ + simMotion.flywheelOmegaZ * dt) % (Math.PI * 2);
        animTargets.flywheelRotor.rotation.z = simMotion.flywheelAngleZ;
      } else if (p.mode === 'static_beam' && animTargets.beamAssembly) {
        const b = res.beam;
        const target =
          b.tippingDirection === 'cw_over_B'
            ? -0.34
            : b.tippingDirection === 'ccw_over_A'
            ? 0.34
            : 0;
        simMotion.beamTiltZ = THREE.MathUtils.damp(simMotion.beamTiltZ, target, 4.5, dt);
        animTargets.beamAssembly.rotation.z = simMotion.beamTiltZ;
      } else if (p.mode === 'cantilever_cable' && animTargets.cantileverStrut) {
        const c = res.cantilever;
        const target = c.isRotationalEq
          ? 0
          : Math.max(-0.34, Math.min(0.34, c.netTorqueHingeNm * 0.0018));
        simMotion.cantileverTiltZ = THREE.MathUtils.damp(simMotion.cantileverTiltZ, target, 4.5, dt);
        animTargets.cantileverStrut.rotation.z = simMotion.cantileverTiltZ;
      }
    };

    const renderOnly = () => {
      if (disposed) return;
      const { viewMode: vMode } = stateRef.current;
      const activeCam = vMode === '2d' ? orthoCamera : perspCamera;
      controls.enabled = vMode === '3d';
      renderer.render(scene, activeCam);
    };

    const runFrame = () => {
      if (disposed) return;
      frameId = null;
      const now = performance.now();
      const dt = lastTs === null ? 0.016 : Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      const shouldRebuild = sceneDirty;
      sceneDirty = false;
      frameNeeded = false;

      if (shouldRebuild) {
        inControlUpdate = true;
        rebuildScene();
        inControlUpdate = false;
      }

      const { params: p, viewMode: vMode } = stateRef.current;
      controls.enabled = vMode === '3d';

      if (p.isPlaying) {
        stepMotion(dt);
      }

      let dampingActive = false;
      if (vMode === '3d') {
        inControlUpdate = true;
        dampingActive = controls.update();
        inControlUpdate = false;
      }

      renderOnly();

      if (sceneDirty || frameNeeded || dampingActive || p.isPlaying) {
        if (isSoftwareGl) {
          afterDraw(runFrame);
        } else {
          isTimeout = false;
          frameId = window.requestAnimationFrame(runFrame);
        }
      } else {
        lastTs = null;
      }
    };

    const scheduleFrame = (markSceneDirty: boolean) => {
      if (disposed) return;
      if (markSceneDirty) sceneDirty = true;
      frameNeeded = true;
      if (frameId !== null) return;
      isTimeout = false;
      frameId = window.requestAnimationFrame(runFrame);
    };

    requestRedrawRef.current = (rebuild = true) => scheduleFrame(rebuild);

    const onControlChange = () => {
      if (disposed || inControlUpdate) return;
      scheduleFrame(false);
    };
    controls.addEventListener('change', onControlChange);

    renderOnly();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      const asp = w / h;
      perspCamera.aspect = asp;
      perspCamera.updateProjectionMatrix();
      orthoCamera.left = (-frustumH * asp) / 2;
      orthoCamera.right = (frustumH * asp) / 2;
      orthoCamera.top = frustumH / 2;
      orthoCamera.bottom = -frustumH / 2;
      orthoCamera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderOnly();
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    return () => {
      disposed = true;
      requestRedrawRef.current = null;
      resetMotionRef.current = null;
      ro.disconnect();
      controls.removeEventListener('change', onControlChange);
      unregisterSceneCamera();
      controls.dispose();
      if (frameId !== null) {
        if (isTimeout) window.clearTimeout(frameId);
        else window.cancelAnimationFrame(frameId);
      }
      disposeObject3D(dynamicGroup);
      metalBump.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    stateRef.current = { params, result, viewMode };
    const geomKey = JSON.stringify({
      viewMode,
      mode: params.mode,
      rodMassKg: params.rodMassKg,
      rodLengthM: params.rodLengthM,
      matrixForces: params.matrixForces,
      showPointMassFbd: params.showPointMassFbd,
      flywheelInertiaKgM2: params.flywheelInertiaKgM2,
      flywheelInitialOmega: params.flywheelInitialOmega,
      ccwForceN: params.ccwForceN,
      ccwRadiusM: params.ccwRadiusM,
      cwForceN: params.cwForceN,
      cwRadiusM: params.cwRadiusM,
      bearingDragNm: params.bearingDragNm,
      beamLengthM: params.beamLengthM,
      beamMassKg: params.beamMassKg,
      supportAM: params.supportAM,
      supportBM: params.supportBM,
      loadMassKg: params.loadMassKg,
      loadPosM: params.loadPosM,
      chosenPivotM: params.chosenPivotM,
      strutLengthM: params.strutLengthM,
      strutMassKg: params.strutMassKg,
      signMassKg: params.signMassKg,
      signPosM: params.signPosM,
      cableAttachM: params.cableAttachM,
      cableAngleDeg: params.cableAngleDeg,
      manualTensionMode: params.manualTensionMode,
      manualTensionN: params.manualTensionN,
      showForceVectors: params.showForceVectors,
      showLeverArms: params.showLeverArms,
      showTorqueArcs: params.showTorqueArcs,
    });
    const needsRebuild = geomKey !== lastGeomKeyRef.current;
    lastGeomKeyRef.current = geomKey;
    requestRedrawRef.current?.(needsRebuild);
  }, [params, result, viewMode]);

  useEffect(() => {
    if (resetSimNonce > 0) {
      resetMotionRef.current?.();
      requestRedrawRef.current?.(true);
    }
  }, [resetSimNonce]);

  return (
    <div
      ref={mountRef}
      data-testid="roteq55-viewport"
      className="w-full h-full relative"
    />
  );
}
