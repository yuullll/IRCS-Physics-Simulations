'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  BEAM_LENGTH_M,
  WRENCH_LENGTH_M,
  degToRad,
  type Torque53Evaluation,
  type Torque53Mode,
  type Torque53Params,
} from '@/lib/physics/torque-5-3';

export interface Torque53ViewportProps {
  params: Torque53Params;
  evaluation: Torque53Evaluation;
  viewMode: '3d' | '2d';
  isPlaying: boolean;
}

function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugExt) {
      const info = String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '');
      if (/swiftshader|llvmpipe|software|warp|mesa/i.test(info)) return true;
    }
    const base = String(gl.getParameter(gl.RENDERER) || '');
    return /swiftshader|llvmpipe|software|mesa/i.test(base);
  } catch {
    return false;
  }
}

function createLabelSprite(
  text: string,
  colorHex: string,
  bgRgba = 'rgba(4, 16, 13, 0.88)',
  scaleX = 1.25,
  scaleY = 0.44,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 440;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Rounded badge
    const pad = 10;
    const r = 18;
    const w = canvas.width - pad * 2;
    const h = canvas.height - pad * 2;
    ctx.fillStyle = bgRgba;
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(pad + r, pad);
    ctx.lineTo(pad + w - r, pad);
    ctx.quadraticCurveTo(pad + w, pad, pad + w, pad + r);
    ctx.lineTo(pad + w, pad + h - r);
    ctx.quadraticCurveTo(pad + w, pad + h, pad + w - r, pad + h);
    ctx.lineTo(pad + r, pad + h);
    ctx.quadraticCurveTo(pad, pad + h, pad, pad + h - r);
    ctx.lineTo(pad, pad + r);
    ctx.quadraticCurveTo(pad, pad, pad + r, pad);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Auto-fit font size so text never clips
    let fontSize = 44;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    while (fontSize > 14) {
      ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      if (ctx.measureText(text).width <= w - 28) break;
      fontSize -= 2;
    }
    ctx.fillStyle = colorHex;
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);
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

function buildArrow3D(
  origin: THREE.Vector3,
  dirVec: THREE.Vector3,
  colorHex: number,
  shaftRadius = 0.045,
  headRadius = 0.125,
  headLength = 0.28,
): THREE.Group {
  const group = new THREE.Group();
  const len = dirVec.length();
  if (len < 0.03) return group;

  const unit = dirVec.clone().normalize();
  const effHeadLen = Math.min(headLength, len * 0.45);
  const shaftLen = Math.max(0.001, len - effHeadLen);

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.32,
    roughness: 0.3,
    metalness: 0.2,
  });

  const shaftGeo = new THREE.CylinderGeometry(shaftRadius, shaftRadius, shaftLen, 14);
  const shaft = new THREE.Mesh(shaftGeo, mat);
  shaft.position.y = shaftLen / 2;

  const headGeo = new THREE.ConeGeometry(headRadius, effHeadLen, 16);
  const head = new THREE.Mesh(headGeo, mat);
  head.position.y = shaftLen + effHeadLen / 2;

  const inner = new THREE.Group();
  inner.add(shaft, head);

  const up = new THREE.Vector3(0, 1, 0);
  if (unit.y < -0.9999) {
    inner.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);
  } else {
    inner.quaternion.setFromUnitVectors(up, unit);
  }

  group.position.copy(origin);
  group.add(inner);
  return group;
}

function buildDashedLine(
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  colorHex: number,
  dashSize = 0.14,
  gapSize = 0.09,
  opacity = 0.85,
): THREE.Line {
  const geo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
  const mat = new THREE.LineDashedMaterial({
    color: colorHex,
    dashSize,
    gapSize,
    transparent: true,
    opacity,
  });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  return line;
}

function buildSolidLine(
  points: THREE.Vector3[],
  colorHex: number,
  opacity = 0.95,
): THREE.Line {
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: opacity < 1,
    opacity,
  });
  return new THREE.Line(geo, mat);
}

function buildRightAngleSquare(
  corner: THREE.Vector3,
  uDir: THREE.Vector3,
  vDir: THREE.Vector3,
  size: number,
  colorHex: number,
): THREE.Line {
  const u = uDir.clone().normalize().multiplyScalar(size);
  const v = vDir.clone().normalize().multiplyScalar(size);
  const p1 = corner.clone().add(u);
  const p2 = corner.clone().add(u).add(v);
  const p3 = corner.clone().add(v);
  return buildSolidLine([p1, p2, p3], colorHex, 0.95);
}

function buildCurvedRotationArc(
  center: THREE.Vector3,
  radius: number,
  startAngle: number,
  sweepAngle: number,
  colorHex: number,
  zOffset = 0.28,
): THREE.Group {
  const group = new THREE.Group();
  if (Math.abs(sweepAngle) < 0.05) return group;

  const segments = 28;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const a = startAngle + sweepAngle * t;
    pts.push(
      new THREE.Vector3(
        center.x + Math.cos(a) * radius,
        center.y + Math.sin(a) * radius,
        center.z + zOffset,
      ),
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tubeGeo = new THREE.TubeGeometry(curve, 28, 0.032, 8, false);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.15,
  });
  group.add(new THREE.Mesh(tubeGeo, mat));

  // Arrowhead cone at the tip of the arc
  const endPt = pts[pts.length - 1];
  const prevPt = pts[pts.length - 2];
  const tangent = endPt.clone().sub(prevPt).normalize();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.22, 12), mat);
  cone.position.copy(endPt);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
  group.add(cone);

  return group;
}

function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Sprite) {
      obj.geometry?.dispose();
      const mat = obj.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => {
          if ('map' in m && m.map) (m.map as THREE.Texture).dispose();
          m.dispose();
        });
      } else if (mat) {
        if ('map' in mat && mat.map) (mat.map as THREE.Texture).dispose();
        mat.dispose();
      }
    }
  });
}

function createBrushedMetalBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      const shade = 112 + ((y * 17) % 34);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, 256, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

export function Torque53Viewport({
  params,
  evaluation,
  viewMode,
  isPlaying,
}: Torque53ViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<{
    params: Torque53Params;
    evaluation: Torque53Evaluation;
    viewMode: '3d' | '2d';
    isPlaying: boolean;
  }>({ params, evaluation, viewMode, isPlaying });

  const requestRedrawRef = useRef<(() => void) | null>(null);
  const lastModeRef = useRef<Torque53Mode>(params.mode);
  const lastViewModeRef = useRef<'3d' | '2d'>(viewMode);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040c0a');
    scene.fog = new THREE.FogExp2('#040c0a', 0.022);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    const isSoftwareGl = detectSoftwareWebGL(renderer);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Studio PBR environment reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    // Warm key + cool fill + emerald rim lighting
    const hemi = new THREE.HemisphereLight('#b6e8ff', '#071b16', 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff2db', 2.0);
    keyLight.position.set(6, 8, 9);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 25;
      keyLight.shadow.camera.left = -6;
      keyLight.shadow.camera.right = 6;
      keyLight.shadow.camera.top = 6;
      keyLight.shadow.camera.bottom = -6;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#34d399', 0.85);
    rimLight.position.set(-7, -3, 5);
    scene.add(rimLight);

    // Cameras
    const aspect = width / height;
    const perspCamera = new THREE.PerspectiveCamera(40, aspect, 0.1, 120);
    perspCamera.position.set(1.6, 0.75, 9.6);

    const frustumH = 7.4;
    const orthoCamera = new THREE.OrthographicCamera(
      (-frustumH * aspect) / 2,
      (frustumH * aspect) / 2,
      frustumH / 2,
      -frustumH / 2,
      0.1,
      100,
    );
    orthoCamera.position.set(1.45, 0.18, 10);
    orthoCamera.lookAt(1.45, 0.18, 0);

    const controls = new OrbitControls(perspCamera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3.5;
    controls.maxDistance = 20;
    controls.target.set(1.45, 0.15, 0);
    controls.update();

    // Subtle dark-lab reference backdrop grid
    const backGrid = new THREE.GridHelper(16, 32, '#115e4b', '#0a2921');
    backGrid.rotation.x = Math.PI / 2;
    backGrid.position.set(0, 0, -0.75);
    const gridMat = backGrid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.38;
    scene.add(backGrid);

    // Floor grid used only in 3D Cross Product mode
    const floorGrid = new THREE.GridHelper(12, 24, '#115e4b', '#0a2921');
    floorGrid.position.set(0, -1.8, 0);
    const floorGridMat = floorGrid.material as THREE.Material;
    floorGridMat.transparent = true;
    floorGridMat.opacity = 0.45;
    floorGrid.visible = false;
    scene.add(floorGrid);

    const metalBump = createBrushedMetalBumpTexture();

    // Dynamic scene container rebuilt cleanly on state change
    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);

    const setCameraForMode = (mode: Torque53Mode, vMode: '3d' | '2d') => {
      if (mode === 'cross_product_3d') {
        backGrid.visible = false;
        floorGrid.visible = true;
        if (vMode === '2d') {
          orthoCamera.position.set(0.55, 0.45, 11);
          orthoCamera.lookAt(0.55, 0.45, 0);
        } else {
          perspCamera.position.set(6.5, 4.4, 7.2);
          controls.target.set(0.35, 0.25, 0.15);
          controls.update();
        }
      } else if (mode === 'lever_arm') {
        backGrid.visible = true;
        floorGrid.visible = false;
        if (vMode === '2d') {
          orthoCamera.position.set(1.45, 0.2, 10);
          orthoCamera.lookAt(1.45, 0.2, 0);
        } else {
          perspCamera.position.set(1.65, 0.75, 9.6);
          controls.target.set(1.45, 0.18, 0);
          controls.update();
        }
      } else if (mode === 'force_diagram') {
        backGrid.visible = true;
        floorGrid.visible = false;
        if (vMode === '2d') {
          orthoCamera.position.set(0.1, 0.35, 11);
          orthoCamera.lookAt(0.1, 0.35, 0);
        } else {
          perspCamera.position.set(0.15, 0.55, 10.6);
          controls.target.set(0.1, 0.3, 0);
          controls.update();
        }
      } else {
        // balance_challenge
        backGrid.visible = true;
        floorGrid.visible = false;
        if (vMode === '2d') {
          orthoCamera.position.set(0.1, 0.0, 11);
          orthoCamera.lookAt(0.1, 0.0, 0);
        } else {
          perspCamera.position.set(0.15, 0.65, 9.6);
          controls.target.set(0.1, -0.1, 0);
          controls.update();
        }
      }
    };

    const buildLeverArmScene = (p: Torque53Params, ev: Torque53Evaluation) => {
      const la = ev.leverArm;
      const scaleM = 1.35; // 1 m -> 1.35 scene units
      const wrenchLenScene = WRENCH_LENGTH_M * scaleM;
      const rScene = la.radiusM * scaleM;
      const rotRad = degToRad(p.wrenchRotationDeg);

      // Rotated frame for wrench assembly
      const wrenchPivotGroup = new THREE.Group();
      wrenchPivotGroup.rotation.z = rotRad;
      dynamicGroup.add(wrenchPivotGroup);

      // 1) Multi-part Hex Bolt & Mounting Hub at Pivot O = (0,0,0)
      const flangeMat = new THREE.MeshStandardMaterial({
        color: '#1e293b',
        roughness: 0.65,
        metalness: 0.45,
      });
      const brassMat = new THREE.MeshStandardMaterial({
        color: '#d99b38',
        roughness: 0.28,
        metalness: 0.78,
        bumpMap: metalBump,
        bumpScale: 0.012,
      });
      const steelMat = new THREE.MeshStandardMaterial({
        color: '#94a3b8',
        roughness: 0.34,
        metalness: 0.72,
        bumpMap: metalBump,
        bumpScale: 0.015,
      });
      const gripMat = new THREE.MeshStandardMaterial({
        color: '#065f46',
        roughness: 0.78,
        metalness: 0.08,
      });

      const mountingPlate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.62, 0.16, 24),
        flangeMat,
      );
      mountingPlate.rotation.x = Math.PI / 2;
      mountingPlate.position.z = -0.22;
      dynamicGroup.add(mountingPlate);

      const washer = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.36, 0.08, 24),
        brassMat,
      );
      washer.rotation.x = Math.PI / 2;
      washer.position.z = -0.09;
      dynamicGroup.add(washer);

      const hexBolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.26, 6),
        steelMat,
      );
      hexBolt.rotation.x = Math.PI / 2;
      hexBolt.position.z = 0.06;
      hexBolt.castShadow = true;
      wrenchPivotGroup.add(hexBolt);

      const centerPin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.3, 16),
        brassMat,
      );
      centerPin.rotation.x = Math.PI / 2;
      centerPin.position.z = 0.07;
      wrenchPivotGroup.add(centerPin);

      // 2) Composite Machined Wrench Handle
      const socketRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.3, 0.085, 14, 24),
        steelMat,
      );
      socketRing.position.z = 0.0;
      wrenchPivotGroup.add(socketRing);

      const beamLen = wrenchLenScene - 0.22;
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(beamLen, 0.26, 0.12),
        steelMat,
      );
      beam.position.set(0.22 + beamLen / 2, 0, 0);
      beam.castShadow = true;
      wrenchPivotGroup.add(beam);

      // Recessed dark ruler groove on wrench face
      const groove = new THREE.Mesh(
        new THREE.BoxGeometry(beamLen - 0.45, 0.09, 0.02),
        flangeMat,
      );
      groove.position.set(0.22 + (beamLen - 0.35) / 2, 0, 0.065);
      wrenchPivotGroup.add(groove);

      // Ergonomic emerald grip sleeve on distal handle
      const grip = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.32, 0.17),
        gripMat,
      );
      grip.position.set(wrenchLenScene - 0.22, 0, 0);
      wrenchPivotGroup.add(grip);

      // Calibrated 0.5 m tick markers along the wrench
      const tickMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0' });
      for (let m = 0.5; m <= 2.01; m += 0.5) {
        const tick = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.16, 0.02), tickMat);
        tick.position.set(m * scaleM, 0, 0.08);
        wrenchPivotGroup.add(tick);
      }

      // Sliding Force Application Collar Clamp at r
      const clampMat = new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#f59e0b',
        emissiveIntensity: 0.25,
        roughness: 0.35,
        metalness: 0.55,
      });
      const clamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.38, 0.22),
        clampMat,
      );
      clamp.position.set(rScene, 0, 0);
      wrenchPivotGroup.add(clamp);

      // World-space coordinates for vectors (rotated by rotRad)
      const cosR = Math.cos(rotRad);
      const sinR = Math.sin(rotRad);
      const rot2 = (x: number, y: number, z = 0.16) =>
        new THREE.Vector3(x * cosR - y * sinR, x * sinR + y * cosR, z);

      const pivotPos = new THREE.Vector3(0, 0, 0.16);
      const appPos = rot2(rScene, 0, 0.16);

      // Position vector r (sky blue)
      const rVec = appPos.clone().sub(pivotPos);
      dynamicGroup.add(buildArrow3D(pivotPos, rVec, 0x38bdf8, 0.036, 0.1, 0.22));
      const rLabel = createLabelSprite(
        `r = ${la.radiusM.toFixed(2)} m`,
        '#38bdf8',
        'rgba(4,16,13,0.9)',
        1.0,
        0.33,
      );
      rLabel.position.copy(rot2(rScene * 0.52, -0.44, 0.26));
      dynamicGroup.add(rLabel);

      // Pivot O label
      const pivotLabel = createLabelSprite('Pivot O', '#fbbf24', 'rgba(4,16,13,0.9)', 0.8, 0.3);
      pivotLabel.position.set(-0.36, -0.56, 0.25);
      dynamicGroup.add(pivotLabel);

      // Applied Force F vector (emerald)
      const fScale = 0.03; // 50 N -> 1.5 units
      const fLen = Math.max(0.45, la.forceN * fScale);
      const totalAngleRad = rotRad + la.angleRad;
      const fDir = new THREE.Vector3(Math.cos(totalAngleRad), Math.sin(totalAngleRad), 0);
      const fVec = fDir.clone().multiplyScalar(fLen);

      dynamicGroup.add(buildArrow3D(appPos, fVec, 0x34d399, 0.048, 0.13, 0.28));
      const fTip = appPos.clone().add(fVec);
      const fLabel = createLabelSprite(
        `F = ${la.forceN.toFixed(0)} N`,
        '#34d399',
        'rgba(4,16,13,0.9)',
        0.96,
        0.33,
      );
      fLabel.position.copy(fTip.clone().add(fDir.clone().multiplyScalar(0.32)));
      dynamicGroup.add(fLabel);

      // Method 1: Force Components F_perp & F_parallel (EK 5.3.A.1)
      if (p.showForceComponents) {
        const fPerpLen = la.fPerpSignedN * fScale;
        const fParLen = la.fParallelSignedN * fScale;
        const rHat = new THREE.Vector3(cosR, sinR, 0);
        const tHat = new THREE.Vector3(-sinR, cosR, 0);

        const fPerpVec = tHat.clone().multiplyScalar(fPerpLen);
        const fParVec = rHat.clone().multiplyScalar(fParLen);

        if (Math.abs(fPerpLen) > 0.08) {
          dynamicGroup.add(buildArrow3D(appPos, fPerpVec, 0x10b981, 0.034, 0.1, 0.22));
          dynamicGroup.add(
            buildDashedLine(
              appPos.clone().add(fPerpVec),
              fTip,
              0x10b981,
              0.08,
              0.06,
              0.65,
            ),
          );
          const fpLabel = createLabelSprite(
            `F_⊥ = ${la.fPerpMagN.toFixed(1)} N`,
            '#10b981',
            'rgba(4,16,13,0.9)',
            1.02,
            0.32,
          );
          const fpMid = appPos.clone().add(fPerpVec.clone().multiplyScalar(0.58));
          fpMid.add(rHat.clone().multiplyScalar(fParLen >= 0 ? -0.62 : 0.62));
          fpLabel.position.copy(fpMid);
          dynamicGroup.add(fpLabel);
        }

        if (Math.abs(fParLen) > 0.08) {
          dynamicGroup.add(buildArrow3D(appPos, fParVec, 0x94a3b8, 0.028, 0.085, 0.18));
          dynamicGroup.add(
            buildDashedLine(
              appPos.clone().add(fParVec),
              fTip,
              0x94a3b8,
              0.08,
              0.06,
              0.55,
            ),
          );
        }
      }

      // Method 2: Line of Action & Perpendicular Lever Arm r_perp (EK 5.3.A.2)
      if (p.showLeverArm && la.forceN > 0.5) {
        // Dashed infinite line of action passing through appPos along fDir
        const loaBack = appPos.clone().add(fDir.clone().multiplyScalar(-3.4));
        const loaFwd = appPos.clone().add(fDir.clone().multiplyScalar(2.6));
        dynamicGroup.add(buildDashedLine(loaBack, loaFwd, 0xfbbf24, 0.13, 0.09, 0.72));

        // Lever arm vector from pivot (0,0) to exact footOfPerp
        const footWorld = rot2(la.footOfPerp.x * scaleM, la.footOfPerp.y * scaleM, 0.16);
        const leverVec = footWorld.clone().sub(pivotPos);

        if (leverVec.length() > 0.08) {
          // Solid glowing amber lever arm cylinder
          const laMat = new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.45,
            roughness: 0.3,
          });
          const laCyl = new THREE.Mesh(
            new THREE.CylinderGeometry(0.036, 0.036, leverVec.length(), 12),
            laMat,
          );
          laCyl.position.copy(pivotPos.clone().add(leverVec.clone().multiplyScalar(0.5)));
          laCyl.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            leverVec.clone().normalize(),
          );
          dynamicGroup.add(laCyl);

          // Right-angle square glyph at footWorld between -leverVec and fDir
          const toPivot = pivotPos.clone().sub(footWorld).normalize();
          const toApp = appPos.clone().sub(footWorld);
          const loaDirForSquare =
            toApp.length() > 0.05 ? toApp.clone().normalize() : fDir.clone();
          dynamicGroup.add(
            buildRightAngleSquare(footWorld, toPivot, loaDirForSquare, 0.19, 0xfbbf24),
          );

          const rPerpLabel = createLabelSprite(
            `r_⊥ = ${la.leverArmM.toFixed(2)} m`,
            '#fbbf24',
            'rgba(4,16,13,0.9)',
            1.02,
            0.32,
          );
          const midLever = pivotPos.clone().add(leverVec.clone().multiplyScalar(0.5));
          midLever.add(fDir.clone().multiplyScalar(-0.42));
          rPerpLabel.position.copy(midLever);
          dynamicGroup.add(rPerpLabel);
        }
      }

      // Angle arc theta between +r extension and F
      if (p.showAngleArc && Math.abs(la.angleDeg) > 2) {
        const extEnd = rot2(rScene + 0.85, 0, 0.16);
        dynamicGroup.add(buildDashedLine(appPos, extEnd, 0x38bdf8, 0.07, 0.06, 0.55));
        const arcR = 0.44;
        const pts: THREE.Vector3[] = [];
        const steps = 20;
        for (let i = 0; i <= steps; i++) {
          const a = rotRad + (la.angleRad * i) / steps;
          pts.push(
            new THREE.Vector3(
              appPos.x + Math.cos(a) * arcR,
              appPos.y + Math.sin(a) * arcR,
              0.19,
            ),
          );
        }
        dynamicGroup.add(buildSolidLine(pts, 0xe2e8f0, 0.9));
        const midA = rotRad + la.angleRad * 0.5;
        const thetaTag = createLabelSprite(
          `θ=${la.angleDeg.toFixed(0)}°`,
          '#e2e8f0',
          'rgba(4,16,13,0.88)',
          0.74,
          0.28,
        );
        thetaTag.position.set(
          appPos.x + Math.cos(midA) * (arcR + 0.34),
          appPos.y + Math.sin(midA) * (arcR + 0.34),
          0.25,
        );
        dynamicGroup.add(thetaTag);
      }

      // 3D Normal Torque Vector tau (+k_hat / -k_hat) & Curved Rotational Tendency Arc
      if (p.showTorqueNormal && !la.isZeroTorque) {
        const isCcw = la.torqueZNm > 0;
        const tauColor = isCcw ? 0xa78bfa : 0xfb7185;
        const tauHex = isCcw ? '#c4b5fd' : '#fda4af';

        // Curved CCW / CW arrow around pivot hub
        const arcSweep = isCcw ? Math.PI * 1.15 : -Math.PI * 1.15;
        dynamicGroup.add(
          buildCurvedRotationArc(
            new THREE.Vector3(0, 0, 0),
            0.66,
            isCcw ? 0.35 : -0.35,
            arcSweep,
            tauColor,
            0.22,
          ),
        );

        // 3D normal vector along +z (CCW, +k_hat out of plane) or -z (CW, -k_hat into plane)
        const tauLen = Math.min(2.0, 0.55 + la.torqueMagNm * 0.014);
        const tauVec = new THREE.Vector3(0, 0, isCcw ? tauLen : -tauLen);
        dynamicGroup.add(
          buildArrow3D(new THREE.Vector3(0, 0, 0.18), tauVec, tauColor, 0.052, 0.14, 0.3),
        );

        const tauTag = createLabelSprite(
          `τ = ${la.torqueZNm >= 0 ? '+' : ''}${la.torqueZNm.toFixed(1)} N·m (${isCcw ? '+k̂' : '-k̂'})`,
          tauHex,
          'rgba(4,16,13,0.92)',
          1.46,
          0.34,
        );
        tauTag.position.set(0.32, 1.12, isCcw ? tauLen * 0.55 : 0.35);
        dynamicGroup.add(tauTag);
      }
    };

    const buildForceDiagramScene = (p: Torque53Params, ev: Torque53Evaluation) => {
      const fd = ev.forceDiagram;
      const scaleM = 1.04; // 4.0 m -> 4.16 scene units (-2.08 .. +2.08)
      const xToScene = (xM: number) => (xM - BEAM_LENGTH_M / 2) * scaleM;
      const pivotX = xToScene(fd.pivotPositionM);

      const steelMat = new THREE.MeshStandardMaterial({
        color: '#94a3b8',
        roughness: 0.34,
        metalness: 0.72,
        bumpMap: metalBump,
        bumpScale: 0.015,
      });
      const darkSteelMat = new THREE.MeshStandardMaterial({
        color: '#1e293b',
        roughness: 0.65,
        metalness: 0.4,
      });
      const brassMat = new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        roughness: 0.28,
        metalness: 0.78,
      });

      // Composite Rigid I-Beam Bar (lowered slightly to y = -0.35 when FBD comparison is open)
      const beamY = p.showPointMassFbd ? -0.45 : 0;
      const barLen = BEAM_LENGTH_M * scaleM;
      const mainWeb = new THREE.Mesh(new THREE.BoxGeometry(barLen, 0.22, 0.16), steelMat);
      mainWeb.position.y = beamY;
      mainWeb.castShadow = true;
      dynamicGroup.add(mainWeb);

      const topFlange = new THREE.Mesh(new THREE.BoxGeometry(barLen, 0.055, 0.26), darkSteelMat);
      topFlange.position.y = beamY + 0.13;
      dynamicGroup.add(topFlange);

      const botFlange = new THREE.Mesh(new THREE.BoxGeometry(barLen, 0.055, 0.26), darkSteelMat);
      botFlange.position.y = beamY - 0.13;
      dynamicGroup.add(botFlange);

      // Meter tick marks 0..4 m
      for (let m = 0; m <= 4; m++) {
        const tx = xToScene(m);
        const tick = new THREE.Mesh(
          new THREE.BoxGeometry(0.025, 0.2, 0.04),
          new THREE.MeshBasicMaterial({ color: '#e2e8f0' }),
        );
        tick.position.set(tx, beamY, 0.1);
        dynamicGroup.add(tick);
        const mTag = createLabelSprite(`${m}m`, '#94a3b8', 'rgba(4,16,13,0.75)', 0.42, 0.22);
        mTag.position.set(tx, beamY - 0.36, 0.16);
        dynamicGroup.add(mTag);
      }

      // Movable Brass Fulcrum Pin & Collar at x_pivot
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.32), brassMat);
      collar.position.set(pivotX, beamY, 0);
      dynamicGroup.add(collar);

      const pivotPin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 0.44, 20),
        new THREE.MeshStandardMaterial({
          color: '#fef08a',
          emissive: '#f59e0b',
          emissiveIntensity: 0.35,
          roughness: 0.25,
          metalness: 0.65,
        }),
      );
      pivotPin.rotation.x = Math.PI / 2;
      pivotPin.position.set(pivotX, beamY, 0.06);
      dynamicGroup.add(pivotPin);

      const pivotTag = createLabelSprite(
        `Pivot O (${fd.pivotPositionM.toFixed(1)}m)`,
        '#fbbf24',
        'rgba(4,16,13,0.92)',
        1.18,
        0.31,
      );
      pivotTag.position.set(pivotX, beamY - 0.74, 0.22);
      dynamicGroup.add(pivotTag);

      // Draw each applied force strictly at its physical location on the rigid bar (EK 5.3.B.1.ii)
      const fScale = 0.024;
      fd.forces.forEach((f) => {
        if (f.magnitudeN < 0.5) return;
        const fxPos = xToScene(f.positionM);
        const appPt = new THREE.Vector3(fxPos, beamY, 0.16);
        const rad = degToRad(f.angleDeg);
        const fDir = new THREE.Vector3(Math.cos(rad), Math.sin(rad), 0);
        const fLen = Math.max(0.45, f.magnitudeN * fScale);
        const fVec = fDir.clone().multiplyScalar(fLen);
        const colorNum = new THREE.Color(f.color).getHex();

        // Application collar marker
        const nodeSphere = new THREE.Mesh(
          new THREE.SphereGeometry(0.08, 14, 14),
          new THREE.MeshStandardMaterial({
            color: colorNum,
            emissive: colorNum,
            emissiveIntensity: 0.45,
          }),
        );
        nodeSphere.position.copy(appPt);
        dynamicGroup.add(nodeSphere);

        // Force arrow
        dynamicGroup.add(buildArrow3D(appPt, fVec, colorNum, 0.042, 0.115, 0.24));

        // Perpendicular component F_perp if angled
        if (p.showForceComponents && Math.abs(f.fxN) > 1 && Math.abs(f.fyN) > 1) {
          const perpVec = new THREE.Vector3(0, f.fyN * fScale, 0);
          dynamicGroup.add(buildArrow3D(appPt, perpVec, 0x10b981, 0.025, 0.072, 0.15));
          dynamicGroup.add(
            buildDashedLine(
              appPt.clone().add(perpVec),
              appPt.clone().add(fVec),
              colorNum,
              0.07,
              0.05,
              0.55,
            ),
          );
        }

        // Displacement segment r_i along bar if showLeverArm
        if (p.showLeverArm && Math.abs(f.rSignedM) > 0.08) {
          dynamicGroup.add(
            buildDashedLine(
              new THREE.Vector3(pivotX, beamY + (f.fyN >= 0 ? 0.23 : -0.23), 0.14),
              new THREE.Vector3(fxPos, beamY + (f.fyN >= 0 ? 0.23 : -0.23), 0.14),
              colorNum,
              0.08,
              0.06,
              0.6,
            ),
          );
        }

        // Compact label near force tip
        const tipPos = appPt.clone().add(fVec);
        const lbl = createLabelSprite(
          `${f.label}: ${f.magnitudeN.toFixed(0)}N (τ=${f.torqueZNm >= 0 ? '+' : ''}${f.torqueZNm.toFixed(0)})`,
          f.color,
          'rgba(4,16,13,0.9)',
          1.22,
          0.3,
        );
        lbl.position.copy(tipPos.clone().add(fDir.clone().multiplyScalar(0.32)));
        dynamicGroup.add(lbl);
      });

      // Net Torque Indicator Arc around Pivot
      if (p.showTorqueNormal && !fd.isRotationalEquilibrium) {
        const isCcw = fd.netTorqueZNm > 0;
        const arcColor = isCcw ? 0xa78bfa : 0xfb7185;
        dynamicGroup.add(
          buildCurvedRotationArc(
            new THREE.Vector3(pivotX, beamY, 0),
            0.52,
            isCcw ? 0.4 : -0.4,
            isCcw ? Math.PI : -Math.PI,
            arcColor,
            0.24,
          ),
        );
      }

      // Optional Point-Mass FBD Comparison Overlay (proving EK 5.3.B.1.i–ii!)
      if (p.showPointMassFbd) {
        const fbdCenter = new THREE.Vector3(0, 1.38, 0.1);
        const frame = new THREE.Mesh(
          new THREE.PlaneGeometry(3.2, 1.3),
          new THREE.MeshBasicMaterial({
            color: '#061a15',
            transparent: true,
            opacity: 0.85,
            side: THREE.DoubleSide,
          }),
        );
        frame.position.set(fbdCenter.x, fbdCenter.y, -0.02);
        dynamicGroup.add(frame);

        // Border rectangle
        const hw = 1.6;
        const hh = 0.65;
        dynamicGroup.add(
          buildSolidLine(
            [
              new THREE.Vector3(-hw, fbdCenter.y - hh, 0.01),
              new THREE.Vector3(hw, fbdCenter.y - hh, 0.01),
              new THREE.Vector3(hw, fbdCenter.y + hh, 0.01),
              new THREE.Vector3(-hw, fbdCenter.y + hh, 0.01),
              new THREE.Vector3(-hw, fbdCenter.y - hh, 0.01),
            ],
            0x34d399,
            0.65,
          ),
        );

        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.1, 16, 16),
          new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 }),
        );
        dot.position.copy(fbdCenter);
        dynamicGroup.add(dot);

        // Collapse all forces onto the single point-mass dot!
        fd.forces.forEach((f) => {
          if (f.magnitudeN < 0.5) return;
          const rad = degToRad(f.angleDeg);
          const miniScale = 0.011;
          const vec = new THREE.Vector3(
            Math.cos(rad) * f.magnitudeN * miniScale,
            Math.sin(rad) * f.magnitudeN * miniScale,
            0,
          );
          const colorNum = new THREE.Color(f.color).getHex();
          dynamicGroup.add(buildArrow3D(fbdCenter, vec, colorNum, 0.024, 0.065, 0.14));
        });

        const fbdTitle = createLabelSprite(
          fd.isPureCouple
            ? 'Point-Mass FBD: ΣF = 0 (No r_i)'
            : `Point-Mass FBD: |ΣF|=${fd.netForceMagN.toFixed(0)}N`,
          '#fbbf24',
          'rgba(4,16,13,0.94)',
          2.15,
          0.31,
        );
        fbdTitle.position.set(0, fbdCenter.y + 0.84, 0.14);
        dynamicGroup.add(fbdTitle);
      }
    };

    const buildCrossProduct3DScene = (p: Torque53Params, ev: Torque53Evaluation) => {
      const c = ev.cross3D;
      const origin = new THREE.Vector3(0, 0, 0);

      // 3D Coordinate Axes (+x, +y, +z)
      const axisLen = 2.4;
      dynamicGroup.add(
        buildArrow3D(origin, new THREE.Vector3(axisLen, 0, 0), 0x475569, 0.018, 0.055, 0.14),
      );
      dynamicGroup.add(
        buildArrow3D(origin, new THREE.Vector3(0, axisLen, 0), 0x475569, 0.018, 0.055, 0.14),
      );
      dynamicGroup.add(
        buildArrow3D(origin, new THREE.Vector3(0, 0, axisLen), 0x475569, 0.018, 0.055, 0.14),
      );

      const xLbl = createLabelSprite('+x (î)', '#94a3b8', 'rgba(4,16,13,0.78)', 0.65, 0.25);
      xLbl.position.set(axisLen + 0.22, 0, 0);
      dynamicGroup.add(xLbl);

      const yLbl = createLabelSprite('+y (ĵ)', '#94a3b8', 'rgba(4,16,13,0.78)', 0.65, 0.25);
      yLbl.position.set(0.32, axisLen + 0.05, 0);
      dynamicGroup.add(yLbl);

      const zLbl = createLabelSprite('+z (k̂)', '#94a3b8', 'rgba(4,16,13,0.78)', 0.65, 0.25);
      zLbl.position.set(0, 0, axisLen + 0.22);
      dynamicGroup.add(zLbl);

      // Glowing Origin Pivot Sphere
      const pivotSphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 20, 20),
        new THREE.MeshStandardMaterial({
          color: '#fef08a',
          emissive: '#f59e0b',
          emissiveIntensity: 0.45,
          roughness: 0.25,
        }),
      );
      dynamicGroup.add(pivotSphere);

      const vA = new THREE.Vector3(c.vecA.x, c.vecA.y, c.vecA.z);
      const vB = new THREE.Vector3(c.vecB.x, c.vecB.y, c.vecB.z);
      const vCrossRaw = new THREE.Vector3(c.cross.x, c.cross.y, c.cross.z);

      // Scale cross vector cleanly so it never flies off-screen while preserving direction
      const crossDisplayLen =
        c.crossMag > 0.05 ? Math.min(2.85, 0.65 + c.crossMag * 0.34) : 0;
      const vCross =
        crossDisplayLen > 0
          ? vCrossRaw.clone().normalize().multiplyScalar(crossDisplayLen)
          : new THREE.Vector3();

      // Operand A (Sky Blue) and Operand B (Emerald)
      const colA = c.labelA === 'r' ? 0x38bdf8 : 0x34d399;
      const hexA = c.labelA === 'r' ? '#38bdf8' : '#34d399';
      const colB = c.labelB === 'F' ? 0x34d399 : 0x38bdf8;
      const hexB = c.labelB === 'F' ? '#34d399' : '#38bdf8';

      dynamicGroup.add(buildArrow3D(origin, vA, colA, 0.052, 0.14, 0.3));
      dynamicGroup.add(buildArrow3D(origin, vB, colB, 0.052, 0.14, 0.3));

      if (vA.length() > 0.1) {
        const lblA = createLabelSprite(c.labelA, hexA, 'rgba(4,16,13,0.9)', 0.6, 0.34);
        lblA.position.copy(vA.clone().add(vA.clone().normalize().multiplyScalar(0.32)));
        dynamicGroup.add(lblA);
      }
      if (vB.length() > 0.1) {
        const lblB = createLabelSprite(c.labelB, hexB, 'rgba(4,16,13,0.9)', 0.6, 0.34);
        lblB.position.copy(vB.clone().add(vB.clone().normalize().multiplyScalar(0.32)));
        dynamicGroup.add(lblB);
      }

      // Translucent Spanned Parallelogram Plane (Area = |A x B|)
      if (!c.isCollinear) {
        const vSum = vA.clone().add(vB);
        const positions = new Float32Array([
          0, 0, 0,
          vA.x, vA.y, vA.z,
          vSum.x, vSum.y, vSum.z,
          0, 0, 0,
          vSum.x, vSum.y, vSum.z,
          vB.x, vB.y, vB.z,
        ]);
        const planeGeo = new THREE.BufferGeometry();
        planeGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        planeGeo.computeVertexNormals();
        const planeMat = new THREE.MeshStandardMaterial({
          color: '#10b981',
          emissive: '#065f46',
          emissiveIntensity: 0.35,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
          roughness: 0.4,
        });
        dynamicGroup.add(new THREE.Mesh(planeGeo, planeMat));

        // Parallelogram dashed outer edges
        dynamicGroup.add(buildDashedLine(vA, vSum, 0x34d399, 0.1, 0.07, 0.6));
        dynamicGroup.add(buildDashedLine(vB, vSum, 0x38bdf8, 0.1, 0.07, 0.6));

        // Angle & Right-Hand Rule Curl Arc sweeping from A -> B inside their plane
        if (p.showAngleArc && vA.length() > 0.2 && vB.length() > 0.2) {
          const uA = vA.clone().normalize();
          const uN = vCrossRaw.clone().normalize();
          const uOrtho = uN.clone().cross(uA).normalize();
          const arcR = Math.min(0.95, Math.min(vA.length(), vB.length()) * 0.48);
          const pts: THREE.Vector3[] = [];
          const segs = 24;
          for (let i = 0; i <= segs; i++) {
            const ang = (c.thetaRad * i) / segs;
            pts.push(
              uA
                .clone()
                .multiplyScalar(Math.cos(ang) * arcR)
                .add(uOrtho.clone().multiplyScalar(Math.sin(ang) * arcR)),
            );
          }
          const curlCurve = new THREE.CatmullRomCurve3(pts);
          const curlMat = new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.5,
          });
          dynamicGroup.add(
            new THREE.Mesh(new THREE.TubeGeometry(curlCurve, 24, 0.028, 8, false), curlMat),
          );
          // Curl tip cone
          const tipP = pts[pts.length - 1];
          const prevP = pts[pts.length - 2];
          const tipCone = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 10), curlMat);
          tipCone.position.copy(tipP);
          tipCone.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            tipP.clone().sub(prevP).normalize(),
          );
          dynamicGroup.add(tipCone);
        }

        // Normal Torque Vector tau = A x B (Amber/Violet depending on swap)
        if (p.showTorqueNormal) {
          const tauCol = c.swapped ? 0xfb7185 : 0xf59e0b;
          const tauHex = c.swapped ? '#fda4af' : '#fbbf24';
          dynamicGroup.add(buildArrow3D(origin, vCross, tauCol, 0.06, 0.155, 0.34));

          // TWO 3D right-angle orthogonality markers proving tau ⊥ A and tau ⊥ B (EK 5.3.B.2.ii)
          dynamicGroup.add(buildRightAngleSquare(origin, vCross, vA, 0.28, 0xfbbf24));
          dynamicGroup.add(buildRightAngleSquare(origin, vCross, vB, 0.28, 0x34d399));

          const tauLbl = createLabelSprite(
            `${c.labelA}×${c.labelB} (${c.crossMag.toFixed(1)} N·m)`,
            tauHex,
            'rgba(4,16,13,0.92)',
            1.58,
            0.38,
          );
          tauLbl.position.copy(
            vCross.clone().add(vCross.clone().normalize().multiplyScalar(0.36)),
          );
          dynamicGroup.add(tauLbl);
        }
      }
    };

    const buildBalanceChallengeScene = (p: Torque53Params, ev: Torque53Evaluation) => {
      const b = ev.balance;
      const scaleM = 1.06;
      const xToLocal = (xM: number) => (xM - b.pivotM) * scaleM;
      const pivotWorldX = (b.pivotM - BEAM_LENGTH_M / 2) * scaleM;
      const fulcrumTopY = -0.18;

      const pedestalMat = new THREE.MeshStandardMaterial({
        color: '#1e293b',
        roughness: 0.65,
        metalness: 0.45,
      });
      const brassMat = new THREE.MeshStandardMaterial({
        color: b.isBalanced ? '#10b981' : '#f59e0b',
        emissive: b.isBalanced ? '#059669' : '#d97706',
        emissiveIntensity: 0.22,
        roughness: 0.3,
        metalness: 0.72,
      });
      const steelMat = new THREE.MeshStandardMaterial({
        color: '#94a3b8',
        roughness: 0.34,
        metalness: 0.72,
        bumpMap: metalBump,
        bumpScale: 0.015,
      });

      // Floor bench baseplate
      const bench = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.16, 1.3), pedestalMat);
      bench.position.set(0, -1.68, 0);
      bench.receiveShadow = true;
      dynamicGroup.add(bench);

      // Composite Knife-Edge Fulcrum Stand at pivotWorldX
      const standBase = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.18, 0.62), pedestalMat);
      standBase.position.set(pivotWorldX, -1.52, 0);
      dynamicGroup.add(standBase);

      const prismGeo = new THREE.CylinderGeometry(0.06, 0.38, 1.28, 3);
      const standPrism = new THREE.Mesh(prismGeo, brassMat);
      standPrism.position.set(pivotWorldX, -0.82, 0);
      standPrism.rotation.y = Math.PI / 6;
      dynamicGroup.add(standPrism);

      // Tilting Rigid Balance Beam pivoted at (pivotWorldX, fulcrumTopY, 0)
      const tiltRad = degToRad(b.tiltAngleDeg);
      const beamGroup = new THREE.Group();
      beamGroup.position.set(pivotWorldX, fulcrumTopY + 0.12, 0);
      beamGroup.rotation.z = tiltRad;
      dynamicGroup.add(beamGroup);

      const leftLocal = xToLocal(0);
      const rightLocal = xToLocal(BEAM_LENGTH_M);
      const midLocal = (leftLocal + rightLocal) / 2;

      const beamBar = new THREE.Mesh(
        new THREE.BoxGeometry(BEAM_LENGTH_M * scaleM, 0.2, 0.24),
        steelMat,
      );
      beamBar.position.set(midLocal, 0, 0);
      beamBar.castShadow = true;
      beamGroup.add(beamBar);

      // Center of Mass Reticle on beam
      const cmLocal = xToLocal(BEAM_LENGTH_M / 2);
      const cmRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.11, 0.025, 10, 20),
        new THREE.MeshStandardMaterial({ color: '#fbbf24', emissive: '#f59e0b', emissiveIntensity: 0.4 }),
      );
      cmRing.position.set(cmLocal, 0, 0.14);
      beamGroup.add(cmRing);

      // Hanging calibrated mass block m1 at load1PosM
      const load1Local = xToLocal(p.load1PosM);
      const clamp1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.28), pedestalMat);
      clamp1.position.set(load1Local, 0, 0);
      beamGroup.add(clamp1);

      // World position helper for any point along tilted beam
      const localToWorld = (lx: number, ly = 0, lz = 0.18) =>
        new THREE.Vector3(
          pivotWorldX + lx * Math.cos(tiltRad) - ly * Math.sin(tiltRad),
          fulcrumTopY + 0.12 + lx * Math.sin(tiltRad) + ly * Math.cos(tiltRad),
          lz,
        );

      if (p.load1MassKg > 0.1) {
        const hookTop = localToWorld(load1Local, -0.1, 0);
        const rodLen = 0.56;
        const rod = new THREE.Mesh(
          new THREE.CylinderGeometry(0.024, 0.024, rodLen, 10),
          steelMat,
        );
        rod.position.set(hookTop.x, hookTop.y - rodLen / 2, 0);
        dynamicGroup.add(rod);

        const blockH = 0.26 + Math.min(0.28, p.load1MassKg * 0.024);
        const weightBlock = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, blockH, 0.34),
          new THREE.MeshStandardMaterial({
            color: '#0284c7',
            roughness: 0.32,
            metalness: 0.55,
          }),
        );
        weightBlock.position.set(hookTop.x, hookTop.y - rodLen - blockH / 2, 0);
        dynamicGroup.add(weightBlock);
      }

      // Draw all 3 forces (M_beam g, m1 g, F_app) in world space
      const fScale = 0.02;
      b.forces.forEach((f) => {
        if (f.magnitudeN < 0.5) return;
        const lx = xToLocal(f.positionM);
        const appPt = localToWorld(lx, 0, 0.18);
        const rad = degToRad(f.angleDeg);
        const fDir = new THREE.Vector3(Math.cos(rad), Math.sin(rad), 0);
        const fLen = Math.max(0.42, Math.min(1.85, f.magnitudeN * fScale));
        const fVec = fDir.clone().multiplyScalar(fLen);
        const colorNum = new THREE.Color(f.color).getHex();

        dynamicGroup.add(buildArrow3D(appPt, fVec, colorNum, 0.042, 0.115, 0.24));
        const tip = appPt.clone().add(fVec);
        const lbl = createLabelSprite(
          `${f.label} (${f.magnitudeN.toFixed(0)}N)`,
          f.color,
          'rgba(4,16,13,0.9)',
          1.25,
          0.34,
        );
        lbl.position.copy(tip.clone().add(fDir.clone().multiplyScalar(0.36)));
        dynamicGroup.add(lbl);
      });

      // Status badge hovering above fulcrum
      const statusTag = createLabelSprite(
        b.isBalanced
          ? 'BALANCED (Στ ≈ 0)'
          : `Στ = ${b.netTorqueZNm >= 0 ? '+' : ''}${b.netTorqueZNm.toFixed(1)} N·m (${b.directionShort})`,
        b.isBalanced ? '#34d399' : '#fbbf24',
        'rgba(4,16,13,0.92)',
        2.15,
        0.4,
      );
      statusTag.position.set(0, 1.55, 0.22);
      dynamicGroup.add(statusTag);
    };

    const rebuildScene = () => {
      const { params: p, evaluation: ev, viewMode: vMode } = stateRef.current;

      // Clear previous dynamic meshes & dispose GPU memory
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

      if (p.mode === 'lever_arm') {
        buildLeverArmScene(p, ev);
      } else if (p.mode === 'force_diagram') {
        buildForceDiagramScene(p, ev);
      } else if (p.mode === 'cross_product_3d') {
        buildCrossProduct3DScene(p, ev);
      } else {
        buildBalanceChallengeScene(p, ev);
      }
    };

    // Initial framing & build
    setCameraForMode(stateRef.current.params.mode, stateRef.current.viewMode);
    rebuildScene();

    let sceneDirty = true;
    let frameNeeded = false;
    let inControlUpdate = false;
    let rafId: number | null = null;
    let timeoutId: number | null = null;
    let disposed = false;

    const renderOnly = () => {
      if (disposed) return;
      const { viewMode: vMode } = stateRef.current;
      const activeCam = vMode === '2d' ? orthoCamera : perspCamera;
      controls.enabled = vMode === '3d';
      renderer.render(scene, activeCam);
    };

    const runFrame = () => {
      if (disposed) return;
      const shouldRebuild = sceneDirty;
      sceneDirty = false;
      frameNeeded = false;

      if (shouldRebuild) {
        inControlUpdate = true;
        rebuildScene();
        inControlUpdate = false;
      }

      const { viewMode: vMode } = stateRef.current;
      controls.enabled = vMode === '3d';

      let dampingActive = false;
      if (vMode === '3d') {
        inControlUpdate = true;
        dampingActive = controls.update();
        inControlUpdate = false;
      }

      renderOnly();

      if (sceneDirty || frameNeeded || dampingActive) {
        scheduleFrame(false);
      }
    };

    const scheduleFrame = (markSceneDirty: boolean) => {
      if (disposed) return;
      if (markSceneDirty) sceneDirty = true;
      frameNeeded = true;
      if (rafId !== null || timeoutId !== null) return;
      if (isSoftwareGl) {
        timeoutId = window.setTimeout(() => {
          timeoutId = null;
          runFrame();
        }, 32);
      } else {
        rafId = window.requestAnimationFrame(() => {
          rafId = null;
          runFrame();
        });
      }
    };

    requestRedrawRef.current = () => scheduleFrame(true);

    const onControlChange = () => {
      if (disposed || inControlUpdate) return;
      scheduleFrame(false);
    };
    controls.addEventListener('change', onControlChange);

    // Initial paint (scene already built on line 1381)
    sceneDirty = false;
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
      ro.disconnect();
      controls.removeEventListener('change', onControlChange);
      unregisterSceneCamera();
      controls.dispose();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (timeoutId !== null) window.clearTimeout(timeoutId);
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

  // Safely sync latest React state into ref inside useEffect (never during render)
  useEffect(() => {
    stateRef.current = { params, evaluation, viewMode, isPlaying };
    requestRedrawRef.current?.();
  }, [params, evaluation, viewMode, isPlaying]);

  return (
    <div
      ref={mountRef}
      data-testid="torque53-viewport"
      className="w-full h-full relative"
    />
  );
}
