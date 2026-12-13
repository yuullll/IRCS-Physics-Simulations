'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {
  Inertia54Mode,
  Inertia54Params,
  Inertia54Result,
} from '@/lib/physics/rotational-inertia-5-4';

export interface Inertia54ViewportProps {
  params: Inertia54Params;
  result: Inertia54Result;
  viewMode: '3d' | '2d';
  resetSpinNonce: number;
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
      const v = 112 + ((y * 37) % 32);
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
  bgColor = 'rgba(4, 16, 13, 0.90)',
  scaleX = 1.85,
  scaleY = 0.44,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 440;
  canvas.height = 104;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = bgColor;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.5;

    const r = 18;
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

    let fontSize = 31;
    ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    while (ctx.measureText(text).width > w - 28 && fontSize > 14) {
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
  sprite.renderOrder = 20;
  return sprite;
}

function createDashedCircle(
  radius: number,
  color: number,
  y = 0.02,
  opacity = 0.6,
): THREE.Line {
  const segments = 72;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(theta) * radius, y, Math.sin(theta) * radius));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineDashedMaterial({
    color,
    dashSize: 0.14,
    gapSize: 0.08,
    transparent: true,
    opacity,
  });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  return line;
}

function createHollowRingMesh(
  innerR: number,
  outerR: number,
  height: number,
  material: THREE.Material,
  radialSegments = 56,
): THREE.Mesh {
  const safeInner = Math.max(0.015, Math.min(innerR, outerR - 0.015));
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, safeInner, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: radialSegments,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -height / 2, 0);
  return new THREE.Mesh(geo, material);
}

function createCurvedTorqueArrow(radius: number, y: number, color = 0xfbbf24): THREE.Group {
  const g = new THREE.Group();
  const arcSpan = Math.PI * 0.65;
  const curvePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * arcSpan;
    curvePts.push(new THREE.Vector3(Math.cos(a) * radius, y, -Math.sin(a) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(curvePts);
  const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.028, 10, false);
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.35,
  });
  g.add(new THREE.Mesh(tubeGeo, mat));

  const endPt = curvePts[curvePts.length - 1];
  const prevPt = curvePts[curvePts.length - 2];
  const dir = new THREE.Vector3().subVectors(endPt, prevPt).normalize();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 14), mat);
  cone.position.copy(endPt);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  g.add(cone);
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

export function Inertia54Viewport({
  params,
  result,
  viewMode,
  resetSpinNonce,
}: Inertia54ViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ params, result, viewMode });
  const requestRedrawRef = useRef<((rebuild?: boolean) => void) | null>(null);
  const resetSpinRef = useRef<(() => void) | null>(null);
  const lastGeomKeyRef = useRef<string>('');

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    const aspect = width / height;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });

    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererInfo = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software|mesa/i.test(rendererInfo);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040c0a');

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const metalBump = createBrushedMetalBump();

    // Studio 3-point lighting
    const keyLight = new THREE.DirectionalLight(0xeefcf6, 1.45);
    keyLight.position.set(5.5, 9.0, 6.0);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x6ee7b7, 0.55);
    fillLight.position.set(-6.0, 4.5, -4.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
    rimLight.position.set(0, 6.0, -7.0);
    scene.add(rimLight);

    const hemiLight = new THREE.HemisphereLight(0xd1fae5, 0x051410, 0.52);
    scene.add(hemiLight);

    // Subtle dark laboratory grid floor
    const grid = new THREE.GridHelper(16, 32, 0x10b981, 0x082a21);
    grid.position.y = -0.82;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.24;
    scene.add(grid);

    const perspCamera = new THREE.PerspectiveCamera(40, aspect, 0.1, 100);
    const frustumH = 7.4;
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
    controls.maxDistance = 18.0;
    controls.maxPolarAngle = Math.PI * 0.49;

    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);

    // Spin state maintained purely inside WebGL loop (no React 60Hz setState)
    const spinState = {
      discreteAngle: 0,
      discreteOmega: 0,
      rodAngle: 0,
      rodOmega: 0,
      hoopAngle: 0,
      hoopOmega: 0,
      diskAngle: 0,
      diskOmega: 0,
      annulusAngle: 0,
      annulusOmega: 0,
      parallelAngle: 0,
      parallelOmega: 0,
    };

    const spinTargets: {
      discrete?: THREE.Object3D;
      rod?: THREE.Object3D;
      hoop?: THREE.Object3D;
      disk?: THREE.Object3D;
      annulus?: THREE.Object3D;
      parallel?: THREE.Object3D;
    } = {};

    const resetSpin = () => {
      spinState.discreteAngle = 0;
      spinState.discreteOmega = 0;
      spinState.rodAngle = 0;
      spinState.rodOmega = 0;
      spinState.hoopAngle = 0;
      spinState.hoopOmega = 0;
      spinState.diskAngle = 0;
      spinState.diskOmega = 0;
      spinState.annulusAngle = 0;
      spinState.annulusOmega = 0;
      spinState.parallelAngle = 0;
      spinState.parallelOmega = 0;
      if (spinTargets.discrete) spinTargets.discrete.rotation.y = 0;
      if (spinTargets.rod) spinTargets.rod.rotation.y = 0;
      if (spinTargets.hoop) spinTargets.hoop.rotation.y = 0;
      if (spinTargets.disk) spinTargets.disk.rotation.y = 0;
      if (spinTargets.annulus) spinTargets.annulus.rotation.y = 0;
      if (spinTargets.parallel) spinTargets.parallel.rotation.y = 0;
    };
    resetSpinRef.current = resetSpin;

    const lastModeRef = { current: '' as Inertia54Mode | '' };
    const lastViewModeRef = { current: '' as '3d' | '2d' | '' };

    const setCameraForMode = (mode: Inertia54Mode, vMode: '3d' | '2d') => {
      if (vMode === '2d') {
        if (mode === 'coaxial_rings') {
          orthoCamera.position.set(0, 12.5, 0.001);
          orthoCamera.lookAt(0, 0, 0);
        } else {
          orthoCamera.position.set(0, 12.0, 0.001);
          orthoCamera.lookAt(0, 0, 0);
        }
        orthoCamera.updateProjectionMatrix();
        return;
      }

      if (mode === 'discrete_system') {
        perspCamera.position.set(0.0, 5.9, 9.1);
        controls.target.set(0, 0.1, 0);
      } else if (mode === 'rod_integral') {
        perspCamera.position.set(0.0, 3.8, 7.9);
        controls.target.set(0, 0.12, 0);
      } else if (mode === 'coaxial_rings') {
        perspCamera.position.set(0.0, 5.5, 9.7);
        controls.target.set(0, 0.05, 0);
      } else {
        perspCamera.position.set(0.0, 4.7, 8.6);
        controls.target.set(0, 0.0, 0);
      }
      controls.update();
    };

    const steelMat = () =>
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.78,
        roughness: 0.28,
        bumpMap: metalBump,
        bumpScale: 0.015,
      });

    const darkFrameMat = () =>
      new THREE.MeshStandardMaterial({
        color: 0x162925,
        metalness: 0.55,
        roughness: 0.48,
      });

    const brassMat = () =>
      new THREE.MeshStandardMaterial({
        color: 0xd9a13b,
        metalness: 0.82,
        roughness: 0.26,
        bumpMap: metalBump,
        bumpScale: 0.012,
      });

    const buildDiscreteScene = (p: Inertia54Params, res: Inertia54Result) => {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.52, 0.22, 64), darkFrameMat());
      base.position.y = -0.68;
      dynamicGroup.add(base);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(2.38, 0.038, 14, 64),
        brassMat(),
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = -0.57;
      dynamicGroup.add(rim);

      // Calibrated radial scale circles on turntable deck (0.5, 1.0, 1.5, 2.0 m)
      const rScale = 1.02;
      [0.5, 1.0, 1.5, 2.0].forEach((rm) => {
        dynamicGroup.add(createDashedCircle(rm * rScale, 0x34d399, -0.55, rm === 1.0 || rm === 2.0 ? 0.55 : 0.28));
      });

      // Central vertical spindle
      const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.25, 28), steelMat());
      spindle.position.y = 0.52;
      dynamicGroup.add(spindle);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.26, 32), brassMat());
      hub.position.y = 0.0;
      dynamicGroup.add(hub);

      // Curved torque indicator around spindle top
      dynamicGroup.add(createCurvedTorqueArrow(0.5, 1.32, 0xfbbf24));
      const tauLbl = createLabelSprite(
        `τ = ${p.appliedTorqueNm.toFixed(1)} N·m  |  α = ${res.discrete.angularAccelRadS2.toFixed(2)} rad/s²`,
        '#fde68a',
        'rgba(10, 18, 16, 0.92)',
        2.15,
        0.36,
      );
      tauLbl.position.set(0, 1.88, 0);
      dynamicGroup.add(tauLbl);

      // Rotating 3-arm rigid frame with sliding mass collars
      const rotor = new THREE.Group();
      rotor.rotation.y = spinState.discreteAngle;
      dynamicGroup.add(rotor);
      spinTargets.discrete = rotor;

      res.discrete.items.forEach((item) => {
        const theta = (item.angleDeg * Math.PI) / 180;
        const armLen = 2.06 * rScale;
        const arm = new THREE.Mesh(
          new THREE.BoxGeometry(armLen, 0.055, 0.09),
          new THREE.MeshStandardMaterial({
            color: 0x334155,
            metalness: 0.72,
            roughness: 0.32,
          }),
        );
        arm.position.set(Math.cos(theta) * (armLen / 2), 0.0, Math.sin(theta) * (armLen / 2));
        arm.rotation.y = -theta;
        rotor.add(arm);

        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 16), steelMat());
        cap.position.set(Math.cos(theta) * armLen, 0.0, Math.sin(theta) * armLen);
        rotor.add(cap);

        const distWorld = item.radiusM * rScale;
        const colColor = new THREE.Color(item.color);
        const massRad = 0.14 + Math.pow(item.massKg, 0.36) * 0.105;
        const massH = 0.22 + item.massKg * 0.05;

        const massMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(massRad, massRad * 1.05, massH, 32),
          new THREE.MeshStandardMaterial({
            color: colColor,
            metalness: 0.45,
            roughness: 0.26,
            emissive: colColor,
            emissiveIntensity: 0.16,
          }),
        );
        massMesh.position.set(Math.cos(theta) * distWorld, massH / 2 - 0.08, Math.sin(theta) * distWorld);
        rotor.add(massMesh);

        // Luminous top ring on each mass collar
        const collarRing = new THREE.Mesh(
          new THREE.TorusGeometry(massRad * 0.96, 0.02, 12, 32),
          new THREE.MeshStandardMaterial({
            color: colColor,
            emissive: colColor,
            emissiveIntensity: 0.7,
            roughness: 0.2,
          }),
        );
        collarRing.rotation.x = Math.PI / 2;
        collarRing.position.set(Math.cos(theta) * distWorld, massH - 0.07, Math.sin(theta) * distWorld);
        rotor.add(collarRing);

        // Orbit circle for this mass
        dynamicGroup.add(createDashedCircle(distWorld, colColor.getHex(), -0.52, 0.52));

        const lbl = createLabelSprite(
          `${item.label}: ${item.inertiaKgM2.toFixed(2)} kg·m²`,
          item.color,
          'rgba(4, 16, 13, 0.90)',
          1.45,
          0.32,
        );
        lbl.position.set(
          Math.cos(theta) * Math.min(distWorld, 1.9),
          massH + 0.36,
          Math.sin(theta) * Math.min(distWorld, 1.9),
        );
        rotor.add(lbl);
      });

      const axisLbl = createLabelSprite(
        `I_tot = ${res.discrete.totalInertiaKgM2.toFixed(2)} kg·m²`,
        '#6ee7b7',
        'rgba(4, 16, 13, 0.92)',
        1.72,
        0.35,
      );
      axisLbl.position.set(0, -0.35, 2.35);
      dynamicGroup.add(axisLbl);
    };

    const buildRodIntegralScene = (p: Inertia54Params, res: Inertia54Result) => {
      const rod = res.rod;
      const worldLen = 4.6;
      const toWorldX = (xM: number) => (xM / rod.lengthM - 0.5) * worldLen;
      const axisWorldX = toWorldX(rod.axisXM);
      const cmWorldX = toWorldX(rod.cmXM);

      // Laboratory rail base
      const base = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.16, 1.35), darkFrameMat());
      base.position.set(0, -0.74, 0);
      dynamicGroup.add(base);

      // Rotating group anchored directly at the chosen perpendicular pivot axis x0!
      const pivotGroup = new THREE.Group();
      pivotGroup.position.set(axisWorldX, 0.12, 0);
      pivotGroup.rotation.y = spinState.rodAngle;
      dynamicGroup.add(pivotGroup);
      spinTargets.rod = pivotGroup;

      // Vertical pivot axle at x0
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.35, 24), brassMat());
      axle.position.set(axisWorldX, 0.42, 0);
      dynamicGroup.add(axle);

      const axleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.16, 24), brassMat());
      axleCollar.position.set(axisWorldX, -0.58, 0);
      dynamicGroup.add(axleCollar);

      // Build N discrete differential rod slices dm = lambda(x) dx
      const sliceWorldW = worldLen / rod.slices.length;
      rod.slices.forEach((slice) => {
        const isActive = slice.index === rod.activeSlice.index;
        const localX = toWorldX(slice.xCenterM) - axisWorldX;
        const h = 0.26 + slice.normalizedDensity * 0.28;
        const depth = 0.26 + slice.normalizedDensity * 0.14;

        // Color interpolates from deep teal (low density) to bright emerald/amber (high density)
        const sliceCol = new THREE.Color().setHSL(
          0.46 - slice.normalizedDensity * 0.34,
          0.78,
          isActive ? 0.58 : 0.34 + slice.normalizedDensity * 0.16,
        );

        const seg = new THREE.Mesh(
          new THREE.BoxGeometry(Math.max(0.04, sliceWorldW - 0.024), h, depth),
          new THREE.MeshStandardMaterial({
            color: isActive ? 0xfbbf24 : sliceCol,
            emissive: isActive ? 0xf59e0b : sliceCol,
            emissiveIntensity: isActive ? 0.55 : 0.12,
            metalness: 0.38,
            roughness: 0.3,
          }),
        );
        seg.position.set(localX, isActive ? 0.08 : 0, 0);
        pivotGroup.add(seg);
      });

      // Center of mass diamond reticle on the rod
      const cmLocalX = cmWorldX - axisWorldX;
      const cmDiamond = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.75,
          roughness: 0.2,
        }),
      );
      cmDiamond.position.set(cmLocalX, -0.44, 0);
      pivotGroup.add(cmDiamond);

      const cmLbl = createLabelSprite(
        `CM: x=${rod.cmXM.toFixed(2)} m`,
        '#7dd3fc',
        'rgba(4, 16, 13, 0.90)',
        1.38,
        0.32,
      );
      cmLbl.position.set(cmLocalX, -0.82, 0.42);
      pivotGroup.add(cmLbl);

      // Active differential slice distance r bracket from axis x0 to slice x_i
      const activeLocalX = toWorldX(rod.activeSlice.xCenterM) - axisWorldX;
      const bracketLen = Math.abs(activeLocalX);
      if (bracketLen > 0.08) {
        const bar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.025, bracketLen, 12),
          new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.65,
          }),
        );
        bar.rotation.z = Math.PI / 2;
        bar.position.set(activeLocalX / 2, 0.66, 0);
        pivotGroup.add(bar);

        const rLbl = createLabelSprite(
          `r = ${rod.activeSlice.rFromAxisM.toFixed(2)} m  (dm=${rod.activeSlice.dmKg.toFixed(2)} kg)`,
          '#fde68a',
          'rgba(10, 18, 16, 0.92)',
          2.0,
          0.34,
        );
        rLbl.position.set(activeLocalX / 2, 1.0, 0);
        pivotGroup.add(rLbl);
      }

      const axisLbl = createLabelSprite(
        `Axis x₀ = ${rod.axisXM.toFixed(2)} m`,
        '#fcd34d',
        'rgba(10, 18, 16, 0.92)',
        1.48,
        0.32,
      );
      axisLbl.position.set(axisWorldX, 1.82, 0);
      dynamicGroup.add(axisLbl);

      const sumLbl = createLabelSprite(
        `∫r²dm = ${rod.exactInertiaKgM2.toFixed(3)}  |  Σ(N=${p.rodSlicesN}) = ${rod.riemannInertiaKgM2.toFixed(3)} kg·m²`,
        '#6ee7b7',
        'rgba(4, 16, 13, 0.92)',
        2.6,
        0.35,
      );
      sumLbl.position.set(0, -1.16, 0.95);
      dynamicGroup.add(sumLbl);
    };

    const buildCoaxialRingsScene = (p: Inertia54Params, res: Inertia54Result) => {
      const c = res.coaxial;
      const visualOuterR = 0.72;
      const ratioInner = c.outerRadiusM > 1e-6 ? c.innerRadiusM / c.outerRadiusM : 0;
      const visualInnerR = ratioInner * visualOuterR;

      // Optical bench spanning 3 side-by-side spindles comfortably inside the center viewport
      const bench = new THREE.Mesh(new THREE.BoxGeometry(5.35, 0.18, 2.0), darkFrameMat());
      bench.position.set(0, -0.72, 0);
      dynamicGroup.add(bench);

      const xPositions = { disk: -1.78, annulus: 0.0, hoop: 1.78 };

      // Helper for each vertical spindle
      Object.values(xPositions).forEach((xp) => {
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.55, 20), steelMat());
        sp.position.set(xp, 0.05, 0);
        dynamicGroup.add(sp);
      });

      // 1. Left: Solid Uniform Disk (1/2 M R^2)
      const diskGroup = new THREE.Group();
      diskGroup.position.set(xPositions.disk, 0.0, 0);
      diskGroup.rotation.y = spinState.diskAngle;
      dynamicGroup.add(diskGroup);
      spinTargets.disk = diskGroup;

      const diskBody = new THREE.Mesh(
        new THREE.CylinderGeometry(visualOuterR, visualOuterR, 0.24, 48),
        new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          metalness: 0.55,
          roughness: 0.3,
          bumpMap: metalBump,
          bumpScale: 0.012,
        }),
      );
      diskGroup.add(diskBody);

      // High-contrast index stripe so spin speed is unmistakable
      const diskStripe = new THREE.Mesh(
        new THREE.BoxGeometry(visualOuterR * 0.92, 0.03, 0.09),
        new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.55 }),
      );
      diskStripe.position.set(visualOuterR * 0.45, 0.135, 0);
      diskGroup.add(diskStripe);

      const diskLbl = createLabelSprite(
        `Disk: ${c.diskInertiaKgM2.toFixed(2)} (½MR²)`,
        '#7dd3fc',
        'rgba(4, 16, 13, 0.92)',
        1.52,
        0.34,
      );
      diskLbl.position.set(xPositions.disk, 1.24, 0);
      dynamicGroup.add(diskLbl);

      const diskAlphaLbl = createLabelSprite(
        `α = ${c.diskAlphaRadS2.toFixed(2)} (2×)`,
        '#bae6fd',
        'rgba(4, 16, 13, 0.88)',
        1.32,
        0.3,
      );
      diskAlphaLbl.position.set(xPositions.disk, -0.44, 1.15);
      dynamicGroup.add(diskAlphaLbl);

      // 2. Center: Custom Coaxial Annulus built from N concentric differential rings dm
      const annGroup = new THREE.Group();
      annGroup.position.set(xPositions.annulus, 0.0, 0);
      annGroup.rotation.y = spinState.annulusAngle;
      dynamicGroup.add(annGroup);
      spinTargets.annulus = annGroup;

      // Light spokes connecting spindle to inner rim when R1 > 0
      if (visualInnerR > 0.08) {
        for (let s = 0; s < 4; s++) {
          const ang = (s * Math.PI) / 2;
          const spk = new THREE.Mesh(
            new THREE.BoxGeometry(visualInnerR, 0.032, 0.032),
            steelMat(),
          );
          spk.position.set(Math.cos(ang) * (visualInnerR / 2), 0, Math.sin(ang) * (visualInnerR / 2));
          spk.rotation.y = -ang;
          annGroup.add(spk);
        }
      }

      const ringScale = c.outerRadiusM > 1e-6 ? visualOuterR / c.outerRadiusM : 1;
      c.slices.forEach((sl) => {
        const isActive = sl.index === c.activeSlice.index;
        const rIn = Math.max(0.055, sl.rInnerM * ringScale);
        const rOut = Math.max(rIn + 0.018, sl.rOuterM * ringScale - 0.006);
        const col = new THREE.Color().setHSL(
          0.44 - sl.normalizedDensity * 0.14,
          0.78,
          isActive ? 0.56 : 0.30 + sl.normalizedDensity * 0.16,
        );
        const ringMesh = createHollowRingMesh(
          rIn,
          rOut,
          isActive ? 0.32 : 0.24,
          new THREE.MeshStandardMaterial({
            color: isActive ? 0xfbbf24 : col,
            emissive: isActive ? 0xf59e0b : col,
            emissiveIntensity: isActive ? 0.55 : 0.12,
            metalness: 0.45,
            roughness: 0.28,
          }),
          42,
        );
        if (isActive) ringMesh.position.y = 0.04;
        annGroup.add(ringMesh);
      });

      const annStripe = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(0.14, visualOuterR - visualInnerR), 0.032, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xd1fae5, emissive: 0x34d399, emissiveIntensity: 0.6 }),
      );
      annStripe.position.set((visualInnerR + visualOuterR) / 2, 0.17, 0);
      annGroup.add(annStripe);

      const annLbl = createLabelSprite(
        `Annulus: ${c.annulusInertiaKgM2.toFixed(2)} (${c.shapeFactor.toFixed(2)}MR²)`,
        '#6ee7b7',
        'rgba(4, 16, 13, 0.92)',
        1.78,
        0.34,
      );
      annLbl.position.set(xPositions.annulus, 1.56, 0);
      dynamicGroup.add(annLbl);

      const annAlphaLbl = createLabelSprite(
        `α = ${c.annulusAlphaRadS2.toFixed(2)} rad/s²`,
        '#a7f3d0',
        'rgba(4, 16, 13, 0.88)',
        1.36,
        0.3,
      );
      annAlphaLbl.position.set(xPositions.annulus, -0.44, 1.15);
      dynamicGroup.add(annAlphaLbl);

      // 3. Right: Thin Hoop / Cylindrical Shell (M R^2)
      const hoopGroup = new THREE.Group();
      hoopGroup.position.set(xPositions.hoop, 0.0, 0);
      hoopGroup.rotation.y = spinState.hoopAngle;
      dynamicGroup.add(hoopGroup);
      spinTargets.hoop = hoopGroup;

      const hoopRim = createHollowRingMesh(
        visualOuterR * 0.84,
        visualOuterR,
        0.28,
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          metalness: 0.72,
          roughness: 0.24,
          bumpMap: metalBump,
          bumpScale: 0.012,
        }),
        56,
      );
      hoopGroup.add(hoopRim);

      for (let s = 0; s < 4; s++) {
        const ang = (s * Math.PI) / 2;
        const spk = new THREE.Mesh(
          new THREE.BoxGeometry(visualOuterR * 0.86, 0.026, 0.026),
          steelMat(),
        );
        spk.position.set(Math.cos(ang) * (visualOuterR * 0.43), 0, Math.sin(ang) * (visualOuterR * 0.43));
        spk.rotation.y = -ang;
        hoopGroup.add(spk);
      }

      const hoopStripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.04, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 0.7 }),
      );
      hoopStripe.position.set(visualOuterR * 0.92, 0.16, 0);
      hoopGroup.add(hoopStripe);

      const hoopLbl = createLabelSprite(
        `Hoop: ${c.hoopInertiaKgM2.toFixed(2)} (MR²)`,
        '#fde68a',
        'rgba(10, 18, 16, 0.92)',
        1.52,
        0.34,
      );
      hoopLbl.position.set(xPositions.hoop, 1.24, 0);
      dynamicGroup.add(hoopLbl);

      const hoopAlphaLbl = createLabelSprite(
        `α = ${c.hoopAlphaRadS2.toFixed(2)} (1×)`,
        '#fef3c7',
        'rgba(10, 18, 16, 0.88)',
        1.32,
        0.3,
      );
      hoopAlphaLbl.position.set(xPositions.hoop, -0.44, 1.15);
      dynamicGroup.add(hoopAlphaLbl);
    };

    const buildParallelAxisScene = (p: Inertia54Params, res: Inertia54Result) => {
      const pa = res.parallel;
      const dScale = 1.2;
      const offsetWorldX = pa.offsetDM * dScale;

      // Pedestal floor track showing d axis
      const track = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.12, 0.75), darkFrameMat());
      track.position.set(0, -0.78, 0);
      dynamicGroup.add(track);

      // Fixed parallel offset rotation spindle positioned at world x = offsetWorldX
      const offsetShaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.095, 2.3, 24),
        brassMat(),
      );
      offsetShaft.position.set(offsetWorldX, 0.42, 0);
      dynamicGroup.add(offsetShaft);

      // Rotating body group pivoted about the offset axis (offsetWorldX, 0.18, 0)
      const bodyPivot = new THREE.Group();
      bodyPivot.position.set(offsetWorldX, 0.18, 0);
      bodyPivot.rotation.y = spinState.parallelAngle;
      dynamicGroup.add(bodyPivot);
      spinTargets.parallel = bodyPivot;

      // Rigid body centered at local x = -offsetWorldX (so its CM sits at world x = 0 when angle = 0!)
      const cmLocalX = -offsetWorldX;
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        metalness: 0.48,
        roughness: 0.3,
        bumpMap: metalBump,
        bumpScale: 0.012,
      });

      if (pa.shape === 'rod') {
        const rodLenW = Math.min(3.8, Math.max(1.8, pa.dimM * 1.2));
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(rodLenW, 0.24, 0.28), bodyMat);
        mesh.position.set(cmLocalX, 0, 0);
        bodyPivot.add(mesh);
      } else if (pa.shape === 'disk') {
        const radW = Math.min(1.45, Math.max(0.65, pa.dimM * 0.52));
        const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radW, radW, 0.22, 48), bodyMat);
        mesh.position.set(cmLocalX, 0, 0);
        bodyPivot.add(mesh);
      } else if (pa.shape === 'hoop') {
        const radW = Math.min(1.45, Math.max(0.65, pa.dimM * 0.52));
        const mesh = createHollowRingMesh(radW * 0.82, radW, 0.24, bodyMat, 52);
        mesh.position.set(cmLocalX, 0, 0);
        bodyPivot.add(mesh);
      } else {
        const wW = Math.min(2.8, Math.max(1.3, pa.dimM * 1.0));
        const hW = wW * 0.6;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(wW, 0.18, hW), bodyMat);
        mesh.position.set(cmLocalX, 0, 0);
        bodyPivot.add(mesh);
      }

      // Glowing cyan CM axis pin riding with the rigid body
      const cmPin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 1.9, 20),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.65,
        }),
      );
      cmPin.position.set(cmLocalX, 0.22, 0);
      bodyPivot.add(cmPin);

      // Rigid clamp bar & glowing amber d-distance bridge between offset shaft (0) and CM (cmLocalX)
      const is2D = stateRef.current.viewMode === '2d';
      if (Math.abs(cmLocalX) > 0.06) {
        const bridge = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.032, Math.abs(cmLocalX), 14),
          new THREE.MeshStandardMaterial({
            color: 0xfbbf24,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.72,
          }),
        );
        bridge.rotation.z = Math.PI / 2;
        bridge.position.set(cmLocalX / 2, 0.62, 0);
        bodyPivot.add(bridge);

        // Sweep orbit circle of the CM around the offset axis
        dynamicGroup.add(createDashedCircle(Math.abs(cmLocalX), 0x38bdf8, -0.58, 0.45));
        const orbitCenterShift = dynamicGroup.children[dynamicGroup.children.length - 1];
        orbitCenterShift.position.x = offsetWorldX;

        const dLbl = createLabelSprite(
          `d = ${Math.abs(pa.offsetDM).toFixed(2)} m (+Md² = ${pa.shiftMd2KgM2.toFixed(2)})`,
          '#fde68a',
          'rgba(10, 18, 16, 0.92)',
          1.95,
          0.33,
        );
        dLbl.position.set(cmLocalX / 2, is2D ? 0.85 : 0.92, is2D ? 0.95 : 0.2);
        bodyPivot.add(dLbl);
      }

      const cmLbl = createLabelSprite(
        `CM Axis (I_cm = ${pa.icmKgM2.toFixed(2)})`,
        '#7dd3fc',
        'rgba(4, 16, 13, 0.92)',
        1.65,
        0.33,
      );
      cmLbl.position.set(
        cmLocalX + (pa.offsetDM >= 0 ? -0.55 : 0.55),
        is2D ? 1.25 : 1.38,
        is2D ? -1.15 : -0.35,
      );
      bodyPivot.add(cmLbl);

      const offsetLbl = createLabelSprite(
        pa.isAtMinimum
          ? `Axis at CM • MIN I = ${pa.iParallelKgM2.toFixed(2)} kg·m²`
          : `Parallel Axis I' = ${pa.iParallelKgM2.toFixed(2)} kg·m²`,
        pa.isAtMinimum ? '#6ee7b7' : '#fcd34d',
        'rgba(10, 18, 16, 0.92)',
        2.05,
        0.35,
      );
      offsetLbl.position.set(
        offsetWorldX + (pa.isAtMinimum ? 0 : pa.offsetDM > 0 ? 0.65 : -0.65),
        is2D ? 1.55 : 1.98,
        is2D ? -1.85 : 0.0,
      );
      dynamicGroup.add(offsetLbl);

      // Luminous 3D parabolic guide rail in front showing I'(d) = I_cm + Md^2 minimum at d = 0
      const parabolaPts: THREE.Vector3[] = [];
      const maxVal = pa.icmKgM2 + pa.massKg * 1.5 * 1.5;
      const mapY = (val: number) => -0.62 + (val / Math.max(1, maxVal)) * 1.05;
      for (let i = 0; i <= 32; i++) {
        const dVal = -1.5 + (i / 32) * 3.0;
        const iVal = pa.icmKgM2 + pa.massKg * dVal * dVal;
        parabolaPts.push(new THREE.Vector3(dVal * dScale, mapY(iVal), 1.65));
      }
      const pCurve = new THREE.CatmullRomCurve3(parabolaPts);
      const pTube = new THREE.Mesh(
        new THREE.TubeGeometry(pCurve, 32, 0.025, 8, false),
        new THREE.MeshStandardMaterial({
          color: 0x34d399,
          emissive: 0x10b981,
          emissiveIntensity: 0.65,
        }),
      );
      dynamicGroup.add(pTube);

      // Vertex minimum dot (CM) + active d orb on parabola
      const minOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.8 }),
      );
      minOrb.position.set(0, mapY(pa.icmKgM2), 1.65);
      dynamicGroup.add(minOrb);

      const curOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.105, 18, 18),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.85 }),
      );
      curOrb.position.set(offsetWorldX, mapY(pa.iParallelKgM2), 1.65);
      dynamicGroup.add(curOrb);
    };

    const rebuildScene = () => {
      const { params: p, result: res, viewMode: vMode } = stateRef.current;

      spinTargets.discrete = undefined;
      spinTargets.rod = undefined;
      spinTargets.hoop = undefined;
      spinTargets.disk = undefined;
      spinTargets.annulus = undefined;
      spinTargets.parallel = undefined;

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

      if (p.mode === 'discrete_system') {
        buildDiscreteScene(p, res);
      } else if (p.mode === 'rod_integral') {
        buildRodIntegralScene(p, res);
      } else if (p.mode === 'coaxial_rings') {
        buildCoaxialRingsScene(p, res);
      } else {
        buildParallelAxisScene(p, res);
      }
    };

    // Initial build & framing
    setCameraForMode(stateRef.current.params.mode, stateRef.current.viewMode);
    rebuildScene();

    // Reentrancy-safe async frame scheduler (zero OrbitControls recursion)
    let sceneDirty = false;
    let frameNeeded = false;
    let inControlUpdate = false;
    let rafId: number | null = null;
    let timeoutId: number | null = null;
    let lastTs: number | null = null;
    let disposed = false;

    const renderOnly = () => {
      if (disposed) return;
      const { viewMode: vMode } = stateRef.current;
      const activeCam = vMode === '2d' ? orthoCamera : perspCamera;
      controls.enabled = vMode === '3d';
      renderer.render(scene, activeCam);
    };

    const stepSpinPhysics = (dt: number) => {
      const { params: p, result: res } = stateRef.current;
      if (!p.isPlaying) return;

      const capOmega = 5.2;
      const speedScale = 0.55;

      if (p.mode === 'discrete_system' && spinTargets.discrete) {
        spinState.discreteOmega = Math.min(
          capOmega,
          spinState.discreteOmega + res.discrete.angularAccelRadS2 * dt * speedScale,
        );
        spinState.discreteAngle = (spinState.discreteAngle + spinState.discreteOmega * dt) % (Math.PI * 2);
        spinTargets.discrete.rotation.y = spinState.discreteAngle;
      } else if (p.mode === 'rod_integral' && spinTargets.rod) {
        spinState.rodOmega = Math.min(
          capOmega,
          spinState.rodOmega + res.rod.angularAccelRadS2 * dt * speedScale,
        );
        spinState.rodAngle = (spinState.rodAngle + spinState.rodOmega * dt) % (Math.PI * 2);
        spinTargets.rod.rotation.y = spinState.rodAngle;
      } else if (p.mode === 'coaxial_rings') {
        const c = res.coaxial;
        // Scale angular accelerations together so Disk clearly accelerates 2.0x faster than Hoop
        if (spinTargets.disk) {
          spinState.diskOmega = Math.min(capOmega * 1.4, spinState.diskOmega + c.diskAlphaRadS2 * dt * speedScale);
          spinState.diskAngle = (spinState.diskAngle + spinState.diskOmega * dt) % (Math.PI * 2);
          spinTargets.disk.rotation.y = spinState.diskAngle;
        }
        if (spinTargets.annulus) {
          spinState.annulusOmega = Math.min(
            capOmega * 1.4,
            spinState.annulusOmega + c.annulusAlphaRadS2 * dt * speedScale,
          );
          spinState.annulusAngle = (spinState.annulusAngle + spinState.annulusOmega * dt) % (Math.PI * 2);
          spinTargets.annulus.rotation.y = spinState.annulusAngle;
        }
        if (spinTargets.hoop) {
          spinState.hoopOmega = Math.min(capOmega * 1.4, spinState.hoopOmega + c.hoopAlphaRadS2 * dt * speedScale);
          spinState.hoopAngle = (spinState.hoopAngle + spinState.hoopOmega * dt) % (Math.PI * 2);
          spinTargets.hoop.rotation.y = spinState.hoopAngle;
        }
      } else if (p.mode === 'parallel_axis' && spinTargets.parallel) {
        spinState.parallelOmega = Math.min(
          capOmega,
          spinState.parallelOmega + res.parallel.alphaAtOffsetRadS2 * dt * speedScale,
        );
        spinState.parallelAngle = (spinState.parallelAngle + spinState.parallelOmega * dt) % (Math.PI * 2);
        spinTargets.parallel.rotation.y = spinState.parallelAngle;
      }
    };

    const runFrame = () => {
      if (disposed) return;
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
        stepSpinPhysics(dt);
      }

      let dampingActive = false;
      if (vMode === '3d') {
        inControlUpdate = true;
        dampingActive = controls.update();
        inControlUpdate = false;
      }

      renderOnly();

      if (sceneDirty || frameNeeded || dampingActive || p.isPlaying) {
        scheduleFrame(false);
      } else {
        lastTs = null;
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
        }, 80);
      } else {
        rafId = window.requestAnimationFrame(() => {
          rafId = null;
          runFrame();
        });
      }
    };

    requestRedrawRef.current = (rebuild = true) => scheduleFrame(rebuild);

    const onControlChange = () => {
      if (disposed || inControlUpdate) return;
      scheduleFrame(false);
    };
    controls.addEventListener('change', onControlChange);

    // Initial paint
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
      resetSpinRef.current = null;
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

  useEffect(() => {
    stateRef.current = { params, result, viewMode };
    const geomKey = JSON.stringify({
      viewMode,
      mode: params.mode,
      appliedTorqueNm: params.appliedTorqueNm,
      masses: params.masses,
      rodMassKg: params.rodMassKg,
      rodLengthM: params.rodLengthM,
      rodAxisFraction: params.rodAxisFraction,
      rodDensityProfile: params.rodDensityProfile,
      rodSlicesN: params.rodSlicesN,
      rodActiveSliceIndex: params.rodActiveSliceIndex,
      ringTotalMassKg: params.ringTotalMassKg,
      ringInnerRadiusM: params.ringInnerRadiusM,
      ringOuterRadiusM: params.ringOuterRadiusM,
      ringDensityExponent: params.ringDensityExponent,
      ringSlicesN: params.ringSlicesN,
      ringActiveSliceIndex: params.ringActiveSliceIndex,
      parallelShape: params.parallelShape,
      parallelMassKg: params.parallelMassKg,
      parallelDimM: params.parallelDimM,
      parallelOffsetDM: params.parallelOffsetDM,
    });
    const needsRebuild = geomKey !== lastGeomKeyRef.current;
    lastGeomKeyRef.current = geomKey;
    requestRedrawRef.current?.(needsRebuild);
  }, [params, result, viewMode]);

  useEffect(() => {
    if (resetSpinNonce > 0) {
      resetSpinRef.current?.();
      requestRedrawRef.current?.();
    }
  }, [resetSpinNonce]);

  return (
    <div
      ref={mountRef}
      data-testid="inertia54-viewport"
      className="w-full h-full relative"
    />
  );
}
