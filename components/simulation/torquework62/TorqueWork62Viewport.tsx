'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  cleanZero,
  evaluateAreaScheduleTorque,
  evaluateVariableTorqueAt,
  type CurvePoint,
  type TorqueWork62Mode,
  type TorqueWork62Params,
  type TorqueWork62Result,
} from '@/lib/physics/torque-work-6-2';

export interface TorqueWork62ViewportProps {
  params: TorqueWork62Params;
  result: TorqueWork62Result;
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
  bgColor = 'rgba(4, 16, 13, 0.94)',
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
  sprite.renderOrder = 25;
  return sprite;
}

function createVectorArrow(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  colorHex: number,
  shaftRadius = 0.035,
): THREE.Group {
  const g = new THREE.Group();
  if (length < 0.08 || dir.lengthSq() < 1e-8) return g;
  const u = dir.clone().normalize();
  const headLen = Math.min(0.27, Math.max(0.14, length * 0.28));
  const shaftLen = Math.max(0.04, length - headLen);

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.48,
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
  tubeRadius = 0.032,
): THREE.Group {
  const g = new THREE.Group();
  const clampedSpan = Math.max(0.15, Math.min(Math.PI * 1.85, Math.abs(spanRad)));
  const segments = 28;
  const pts: THREE.Vector3[] = [];
  const dirSign = ccw ? 1 : -1;
  for (let i = 0; i <= segments; i++) {
    const a = startAngle + dirSign * (i / segments) * clampedSpan;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tubeGeo = new THREE.TubeGeometry(curve, 28, tubeRadius, 10, false);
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
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(tubeRadius * 2.7, tubeRadius * 6.5, 12),
    mat,
  );
  cone.position.copy(endPt);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
  g.add(cone);

  g.position.copy(center);
  return g;
}

function createPedestalStand(
  centerX: number,
  hubY: number,
  accentHex: number,
  metalBump: THREE.CanvasTexture,
): THREE.Group {
  const stand = new THREE.Group();

  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x0d1c19,
    roughness: 0.45,
    metalness: 0.55,
    bumpMap: metalBump,
    bumpScale: 0.012,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.35,
    roughness: 0.3,
    metalness: 0.4,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x2a3b38,
    roughness: 0.35,
    metalness: 0.78,
    bumpMap: metalBump,
    bumpScale: 0.015,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a441,
    roughness: 0.28,
    metalness: 0.85,
  });

  // Grounded base plinth sitting flush on y = -2.4
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.24, 1.05), plinthMat);
  base.position.set(centerX, -2.28, -0.35);
  stand.add(base);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.045, 0.06), trimMat);
  trim.position.set(centerX, -2.18, 0.18);
  stand.add(trim);

  const colH = hubY - -2.16 + 0.12;
  const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, colH, 0.28), steelMat);
  col.position.set(centerX, -2.16 + colH / 2, -0.45);
  stand.add(col);

  const housing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.26, 0.36, 20),
    steelMat,
  );
  housing.rotation.x = Math.PI / 2;
  housing.position.set(centerX, hubY, -0.32);
  stand.add(housing);

  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.88, 18), brassMat);
  axle.rotation.x = Math.PI / 2;
  axle.position.set(centerX, hubY, -0.02);
  stand.add(axle);

  return stand;
}

function buildFlywheelRotor(
  visR: number,
  accentHex: number,
  metalBump: THREE.CanvasTexture,
  options?: {
    withTorsionalSpring?: boolean;
    withCrankWeight?: boolean;
    withSteppedRims?: boolean;
  },
): THREE.Group {
  const rotor = new THREE.Group();

  const bodyMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1b3531,
    roughness: 0.35,
    metalness: 0.72,
    bumpMap: metalBump,
    bumpScale: 0.015,
  });
  const rimSteelMat = new THREE.MeshStandardMaterial({
    color: 0x3b5c55,
    roughness: 0.24,
    metalness: 0.86,
    bumpMap: metalBump,
    bumpScale: 0.01,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.38,
    roughness: 0.28,
    metalness: 0.45,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe6b450,
    roughness: 0.24,
    metalness: 0.88,
  });

  // Main machined flywheel plate
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(visR, visR, 0.2, 48), bodyMetalMat);
  disk.rotation.x = Math.PI / 2;
  rotor.add(disk);

  // Outer chamfered steel rim
  const flange = new THREE.Mesh(new THREE.TorusGeometry(visR, 0.06, 14, 48), rimSteelMat);
  rotor.add(flange);

  // Calibration grooves & radial spokes for crisp angular-displacement reading
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(visR * 1.88, i === 0 ? 0.068 : 0.044, 0.032),
      i === 0 ? accentMat : rimSteelMat,
    );
    spoke.rotation.z = (i * Math.PI) / 6;
    spoke.position.z = 0.112;
    rotor.add(spoke);
  }

  // Reference angle indicator pin at θ = 0 (+X on local rotor)
  const refPin = new THREE.Mesh(
    new THREE.SphereGeometry(0.105, 16, 16),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    }),
  );
  refPin.position.set(visR * 0.94, 0, 0.14);
  rotor.add(refPin);

  if (options?.withSteppedRims) {
    // Mid brake rotor ring (r2 = 0.72 R)
    const midDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(visR * 0.72, visR * 0.72, 0.34, 40),
      new THREE.MeshStandardMaterial({
        color: 0x263f3b,
        roughness: 0.3,
        metalness: 0.8,
        bumpMap: metalBump,
        bumpScale: 0.012,
      }),
    );
    midDrum.rotation.x = Math.PI / 2;
    midDrum.position.z = 0.08;
    rotor.add(midDrum);

    const midRim = new THREE.Mesh(
      new THREE.TorusGeometry(visR * 0.72, 0.036, 12, 40),
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xf43f5e,
        emissiveIntensity: 0.32,
        roughness: 0.3,
      }),
    );
    midRim.position.z = 0.24;
    rotor.add(midRim);

    // Inner cable drum (r3 = 0.45 R)
    const innerDrum = new THREE.Mesh(
      new THREE.CylinderGeometry(visR * 0.45, visR * 0.45, 0.48, 32),
      brassMat,
    );
    innerDrum.rotation.x = Math.PI / 2;
    innerDrum.position.z = 0.14;
    rotor.add(innerDrum);

    const innerRim = new THREE.Mesh(
      new THREE.TorusGeometry(visR * 0.45, 0.028, 12, 32),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.42,
      }),
    );
    innerRim.position.z = 0.38;
    rotor.add(innerRim);
  }

  if (options?.withTorsionalSpring) {
    // Procedural 3D Archimedean brass spiral spring coiled around hub
    const spiralPts: THREE.Vector3[] = [];
    const turns = 3.2;
    const totalPts = 96;
    for (let i = 0; i <= totalPts; i++) {
      const f = i / totalPts;
      const a = f * turns * Math.PI * 2;
      const r = 0.2 + f * (visR * 0.54);
      spiralPts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0.22));
    }
    const spiralCurve = new THREE.CatmullRomCurve3(spiralPts);
    const spiralMesh = new THREE.Mesh(
      new THREE.TubeGeometry(spiralCurve, 96, 0.03, 10, false),
      brassMat,
    );
    rotor.add(spiralMesh);
  }

  if (options?.withCrankWeight) {
    // Eccentric brass bob on outer rim illustrating sinusoidal gravity/crank torque τ = τ_max sin(θ)
    const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 24), brassMat);
    bob.rotation.x = Math.PI / 2;
    bob.position.set(visR * 0.86, 0, 0.16);
    rotor.add(bob);
  }

  // Central hub clamp
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.3, 20), rimSteelMat);
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  return rotor;
}

function buildSignedBarColumn(
  x: number,
  zeroY: number,
  z: number,
  signedHeight: number,
  posColorHex: number,
  negColorHex: number,
  label: string,
  labelColorCss: string,
  labelScaleX = 1.05,
  labelExtraY = 0,
): THREE.Group {
  const g = new THREE.Group();
  const isNeg = signedHeight < -0.02;
  const h = Math.max(0.05, Math.abs(signedHeight));
  const colHex = isNeg ? negColorHex : posColorHex;

  // Zero-reference shelf pad
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.06, 0.38),
    new THREE.MeshStandardMaterial({ color: 0x10221e, roughness: 0.45, metalness: 0.6 }),
  );
  pad.position.set(x, zeroY, z);
  g.add(pad);

  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, h, 0.26),
    new THREE.MeshStandardMaterial({
      color: colHex,
      emissive: colHex,
      emissiveIntensity: 0.42,
      roughness: 0.26,
      metalness: 0.3,
    }),
  );
  bar.position.set(x, isNeg ? zeroY - 0.03 - h / 2 : zeroY + 0.03 + h / 2, z);
  g.add(bar);

  const sprite = createLabelSprite(label, labelColorCss, 'rgba(4, 16, 13, 0.96)', labelScaleX, 0.24);
  sprite.position.set(
    x,
    isNeg ? zeroY - 0.24 - h - labelExtraY : zeroY + 0.26 + h + labelExtraY,
    z + 0.14,
  );
  g.add(sprite);

  return g;
}

function build3DAreaRibbon(
  centerX: number,
  baseY: number,
  z: number,
  width: number,
  maxHalfHeight: number,
  curve: CurvePoint[],
  xMin: number,
  xMax: number,
  maxAbsTau: number,
  titleText: string,
  titleColor: string,
): THREE.Group {
  const g = new THREE.Group();
  const frameW = width + 0.24;
  const frameH = maxHalfHeight * 2 + 0.28;

  // Obsidian-emerald scientific backing plate (unlit so it never washes out to mid-grey)
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(frameW, frameH, 0.05),
    new THREE.MeshBasicMaterial({ color: 0x051410 }),
  );
  plate.position.set(centerX, baseY, z - 0.05);
  g.add(plate);

  // Crisp emerald perimeter frame
  const hw = frameW / 2;
  const hh = frameH / 2;
  const borderGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(centerX - hw, baseY - hh, z - 0.01),
    new THREE.Vector3(centerX + hw, baseY - hh, z - 0.01),
    new THREE.Vector3(centerX + hw, baseY + hh, z - 0.01),
    new THREE.Vector3(centerX - hw, baseY + hh, z - 0.01),
  ]);
  g.add(
    new THREE.LineLoop(
      borderGeo,
      new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.55 }),
    ),
  );

  // Subtle horizontal guide lines at +50% and -50%
  for (const frac of [-0.5, 0.5]) {
    const gy = baseY + frac * maxHalfHeight;
    const guideGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(centerX - width / 2, gy, z - 0.005),
      new THREE.Vector3(centerX + width / 2, gy, z - 0.005),
    ]);
    g.add(
      new THREE.Line(
        guideGeo,
        new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.16 }),
      ),
    );
  }

  // Zero τ horizontal reference bar
  const zeroBar = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.024, 0.03),
    new THREE.MeshBasicMaterial({ color: 0x6ee7b7 }),
  );
  zeroBar.position.set(centerX, baseY, z);
  g.add(zeroBar);

  // Vertical extruded signed-area bars along curve
  const spanX = Math.max(0.1, xMax - xMin);
  const sampleCount = Math.min(28, Math.max(8, curve.length - 1));
  const barW = (width / sampleCount) * 0.84;
  const posMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  const negMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xf43f5e,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });

  for (let i = 0; i < sampleCount; i++) {
    const idx = Math.min(
      curve.length - 1,
      Math.floor(((i + 0.5) / sampleCount) * curve.length),
    );
    const pt = curve[idx];
    const fracX = (pt.theta - xMin) / spanX;
    const bx = centerX - width / 2 + Math.max(0.02, Math.min(0.98, fracX)) * width;
    const h = (Math.abs(pt.tau) / Math.max(1, maxAbsTau)) * maxHalfHeight;
    if (h < 0.02) continue;
    const isPos = pt.tau >= 0;
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(barW, h, 0.07),
      isPos ? posMat : negMat,
    );
    bar.position.set(bx, isPos ? baseY + h / 2 : baseY - h / 2, z + 0.02);
    g.add(bar);
  }

  const label = createLabelSprite(titleText, titleColor, 'rgba(4,16,13,0.96)', 1.9, 0.27);
  label.position.set(centerX, baseY + maxHalfHeight + 0.32, z + 0.1);
  g.add(label);

  return g;
}

function buildAngularSweepSector(
  radius: number,
  signedAngleRad: number,
  colorHex: number,
): THREE.Mesh | null {
  const absAngle = Math.abs(signedAngleRad);
  if (absAngle < 0.04) return null;
  const clamped = Math.min(Math.PI * 2, absAngle);
  const start = signedAngleRad >= 0 ? 0 : -clamped;
  const geo = new THREE.CircleGeometry(radius, 40, start, clamped);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  return new THREE.Mesh(geo, mat);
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

export function TorqueWork62Viewport({
  params,
  result,
  viewMode,
  resetSimNonce,
}: TorqueWork62ViewportProps) {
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
    scene.fog = new THREE.FogExp2(0x040c0a, 0.021);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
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

    // Studio laboratory lighting rig
    const hemi = new THREE.HemisphereLight(0xa7f3d0, 0x061411, 0.94);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.9);
    keyLight.position.set(6, 9, 8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rimLight.position.set(-7, 4, -5);
    scene.add(rimLight);

    const grid = new THREE.GridHelper(22, 22, 0x10b981, 0x09241e);
    grid.position.y = -2.42;
    scene.add(grid);

    const perspCamera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    const aspect = width / height;
    let frustumSize = 6.8;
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
      phase: 0.25, // 0..1 sweep progress along angular displacement
      angle1: 0.35,
      angle2: 0.2,
      angle3: 0.3,
      angleA: 0.2,
      angleB: 0.2,
    };

    const animTargets: {
      rotor1?: THREE.Object3D;
      rotor2?: THREE.Object3D;
      rotor3?: THREE.Object3D;
      rotorA?: THREE.Object3D;
      rotorB?: THREE.Object3D;
    } = {};

    let lastBuiltMode: TorqueWork62Mode | null = null;
    let disposed = false;
    let frameId: number | null = null;
    let isTimeout = false;
    let lastTs: number | null = null;
    let sceneDirty = true;
    let frameNeeded = true;
    let inControlUpdate = false;

    const afterDraw = (fn: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext();
      if (gl && 'fenceSync' in gl) {
        const gl2 = gl as WebGL2RenderingContext;
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl2.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl2.deleteSync(sync);
            return;
          }
          if (!sync || gl2.clientWaitSync(sync, 0, 0) !== gl2.TIMEOUT_EXPIRED) {
            if (sync) gl2.deleteSync(sync);
            isTimeout = true;
            frameId = window.setTimeout(fn, 80);
            return;
          }
          isTimeout = true;
          frameId = window.setTimeout(poll, 16);
        };
        isTimeout = true;
        frameId = window.setTimeout(poll, 16);
      } else {
        isTimeout = true;
        frameId = window.setTimeout(fn, 85);
      }
    };

    const applyCameraForMode = (mode: TorqueWork62Mode) => {
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      const asp = w / h;

      // Center slightly right in world space (+X lookAt) so the assembly sits centered
      // inside the unobstructed gap between the 300px left dock and 356px right panel.
      if (mode === 'area_graph_lab') {
        frustumSize = 8.4;
        perspCamera.position.set(0.28, 1.15, 11.2);
        controls.target.set(0.28, 0.1, 0.0);
        orthoCamera.position.set(0.28, 0.1, 12.0);
        orthoCamera.lookAt(0.28, 0.1, 0.0);
      } else if (mode === 'collection_torques') {
        frustumSize = 8.2;
        perspCamera.position.set(0.35, 1.2, 10.9);
        controls.target.set(0.3, -0.05, 0.0);
        orthoCamera.position.set(0.3, -0.05, 12.0);
        orthoCamera.lookAt(0.3, -0.05, 0.0);
      } else if (mode === 'variable_integral') {
        frustumSize = 8.1;
        perspCamera.position.set(0.35, 1.15, 10.8);
        controls.target.set(0.3, -0.05, 0.0);
        orthoCamera.position.set(0.3, -0.05, 12.0);
        orthoCamera.lookAt(0.3, -0.05, 0.0);
      } else {
        frustumSize = 7.9;
        perspCamera.position.set(0.35, 1.15, 10.5);
        controls.target.set(0.28, -0.05, 0.0);
        orthoCamera.position.set(0.28, -0.05, 12.0);
        orthoCamera.lookAt(0.28, -0.05, 0.0);
      }

      orthoCamera.left = (-frustumSize * asp) / 2;
      orthoCamera.right = (frustumSize * asp) / 2;
      orthoCamera.top = frustumSize / 2;
      orthoCamera.bottom = -frustumSize / 2;
      orthoCamera.updateProjectionMatrix();
      controls.update();
    };

    resetMotionRef.current = () => {
      simMotion.phase = 0.0;
      simMotion.angle1 = 0.0;
      simMotion.angle2 = stateRef.current.params.varTheta1Rad;
      simMotion.angle3 = 0.0;
      simMotion.angleA = 0.0;
      simMotion.angleB = 0.0;
    };

    const rebuildScene = () => {
      const { params: p, result: res } = stateRef.current;

      if (lastBuiltMode !== p.mode) {
        applyCameraForMode(p.mode);
        lastBuiltMode = p.mode;
      }

      while (dynamicGroup.children.length > 0) {
        const child = dynamicGroup.children[0];
        dynamicGroup.remove(child);
        disposeObject3D(child);
      }
      animTargets.rotor1 = undefined;
      animTargets.rotor2 = undefined;
      animTargets.rotor3 = undefined;
      animTargets.rotorA = undefined;
      animTargets.rotorB = undefined;

      // ================= MODE 1: ENERGY TRANSFER LAB =================
      if (p.mode === 'energy_transfer') {
        const e = res.energyTransfer;
        const rotorX = -1.2;
        const hubY = -0.15;
        const visR = 1.08;

        const accentHex =
          e.energyFlow === 'into'
            ? 0x10b981
            : e.energyFlow === 'out'
            ? 0xf43f5e
            : 0x38bdf8;

        dynamicGroup.add(createPedestalStand(rotorX, hubY, accentHex, metalBump));

        const rotor = buildFlywheelRotor(visR, accentHex, metalBump);
        rotor.position.set(rotorX, hubY, 0.14);
        rotor.rotation.z = simMotion.angle1;
        dynamicGroup.add(rotor);
        animTargets.rotor1 = rotor;

        // Swept Δθ sector fan behind front spokes
        if (p.showAngleSector && !e.isLockedZeroDisplacement) {
          const sector = buildAngularSweepSector(visR + 0.18, e.deltaThetaRad, accentHex);
          if (sector) {
            sector.position.set(rotorX, hubY, 0.03);
            dynamicGroup.add(sector);
          }
        }

        // Locked mechanical rim clamp when Δθ = 0
        if (e.isLockedZeroDisplacement) {
          const clampMat = new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0xf59e0b,
            emissiveIntensity: 0.38,
            roughness: 0.3,
            metalness: 0.7,
          });
          const jawTop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.36), clampMat);
          jawTop.position.set(rotorX, hubY + visR + 0.04, 0.14);
          dynamicGroup.add(jawTop);

          const lockLabel = createLabelSprite(
            'LOCKED RIM (Δθ = 0 ⇒ W = 0 J)',
            '#fcd34d',
            'rgba(4,16,13,0.95)',
            2.65,
            0.33,
          );
          lockLabel.position.set(rotorX, hubY + visR + 0.56, 0.45);
          dynamicGroup.add(lockLabel);
        }

        // Applied tangential Force & curved Torque arc
        if (p.showTorqueVectors && Math.abs(e.torqueNm) > 0.05) {
          const tauDir = e.torqueNm > 0 ? 1 : -1;
          const tauColor = e.energyFlow === 'out' ? 0xf43f5e : 0xf59e0b;
          const fLen = Math.min(1.45, 0.4 + Math.abs(e.torqueNm) * 0.055);
          dynamicGroup.add(
            createVectorArrow(
              new THREE.Vector3(rotorX + visR, hubY, 0.25),
              new THREE.Vector3(0, tauDir, 0),
              fLen,
              tauColor,
              0.038,
            ),
          );
          dynamicGroup.add(
            createCurvedXYArcArrow(
              new THREE.Vector3(rotorX, hubY, 0.32),
              visR + 0.32,
              e.torqueNm > 0,
              tauColor,
              Math.PI * 0.52,
              Math.PI * 0.24,
            ),
          );
        }

        // Live 3D Energy Transfer Columns (K_i, W, K_f) on right side
        if (p.showEnergyColumns) {
          const zeroY = -1.08;
          const maxRef = Math.max(40, e.kInitJ, e.kFinalJ, Math.abs(e.workJ)) * 1.18;
          const maxH = 1.55;

          const bench = new THREE.Mesh(
            new THREE.BoxGeometry(2.05, 0.11, 0.64),
            new THREE.MeshStandardMaterial({ color: 0x0a1916, roughness: 0.5, metalness: 0.55 }),
          );
          bench.position.set(1.38, zeroY - 0.055, -0.15);
          dynamicGroup.add(bench);

          dynamicGroup.add(
            buildSignedBarColumn(
              0.74,
              zeroY,
              -0.15,
              (e.kInitJ / maxRef) * maxH,
              0x38bdf8,
              0x38bdf8,
              `K_i ${e.kInitJ.toFixed(0)}J`,
              '#7dd3fc',
              0.92,
              0,
            ),
          );
          dynamicGroup.add(
            buildSignedBarColumn(
              1.38,
              zeroY,
              -0.15,
              (e.workJ / maxRef) * maxH,
              0x10b981,
              0xf43f5e,
              `W ${e.workJ >= 0 ? '+' : ''}${e.workJ.toFixed(0)}J`,
              e.workJ >= 0 ? '#6ee7b7' : '#fda4af',
              0.96,
              0.24,
            ),
          );
          dynamicGroup.add(
            buildSignedBarColumn(
              2.02,
              zeroY,
              -0.15,
              (e.kFinalJ / maxRef) * maxH,
              0xf59e0b,
              0xf59e0b,
              `K_f ${e.kFinalJ.toFixed(0)}J`,
              '#fcd34d',
              0.92,
              0,
            ),
          );
        }
        return;
      }

      // ================= MODE 2: VARIABLE τ(θ) INTEGRAL LAB =================
      if (p.mode === 'variable_integral') {
        const v = res.variableIntegral;
        const rotorX = -1.42;
        const hubY = -0.2;
        const visR = 1.02;
        const accentHex = v.exactWorkJ >= 0 ? 0x10b981 : 0xf43f5e;

        dynamicGroup.add(createPedestalStand(rotorX, hubY, accentHex, metalBump));

        const rotor = buildFlywheelRotor(visR, accentHex, metalBump, {
          withTorsionalSpring: p.varProfile === 'torsional_spring',
          withCrankWeight: p.varProfile === 'sinusoidal',
        });
        rotor.position.set(rotorX, hubY, 0.14);
        rotor.rotation.z = simMotion.angle2;
        dynamicGroup.add(rotor);
        animTargets.rotor2 = rotor;

        if (p.showAngleSector) {
          const sector = buildAngularSweepSector(visR + 0.16, v.deltaThetaRad, accentHex);
          if (sector) {
            sector.position.set(rotorX, hubY, 0.03);
            dynamicGroup.add(sector);
          }
        }

        // Instantaneous torque arrow at midpoint of active integration interval
        if (p.showTorqueVectors) {
          const midTheta = 0.5 * (v.theta1Rad + v.theta2Rad);
          const tauMid = evaluateVariableTorqueAt(p, midTheta);
          if (Math.abs(tauMid) > 0.08) {
            const colHex = tauMid >= 0 ? 0x10b981 : 0xf43f5e;
            dynamicGroup.add(
              createCurvedXYArcArrow(
                new THREE.Vector3(rotorX, hubY, 0.34),
                visR + 0.28,
                tauMid > 0,
                colHex,
                Math.PI * 0.48,
                Math.PI * 0.26,
              ),
            );
          }
        }

        // 3D Floating Signed-Area Ribbon Panel on right
        const xMin = v.curve[0]?.theta ?? 0;
        const xMax = v.curve[v.curve.length - 1]?.theta ?? 6;
        const maxAbsTau = Math.max(8, ...v.curve.map((pt) => Math.abs(pt.tau)));
        dynamicGroup.add(
          build3DAreaRibbon(
            1.02,
            0.0,
            -0.2,
            2.38,
            0.96,
            v.curve,
            xMin,
            xMax,
            maxAbsTau,
            `∫ τ(θ) dθ = ${v.exactWorkJ >= 0 ? '+' : ''}${v.exactWorkJ.toFixed(1)} J`,
            v.exactWorkJ >= 0 ? '#6ee7b7' : '#fda4af',
          ),
        );
        return;
      }

      // ================= MODE 3: COLLECTION OF TORQUES LAB =================
      if (p.mode === 'collection_torques') {
        const c = res.collection;
        const rotorX = -1.45;
        const hubY = -0.15;
        const visR = 1.06;

        dynamicGroup.add(createPedestalStand(rotorX, hubY, 0x10b981, metalBump));

        const rotor = buildFlywheelRotor(visR, 0x10b981, metalBump, {
          withSteppedRims: true,
        });
        rotor.position.set(rotorX, hubY, 0.12);
        rotor.rotation.z = simMotion.angle3;
        dynamicGroup.add(rotor);
        animTargets.rotor3 = rotor;

        // Mounted brake caliper housing on left of mid-rim
        const caliper = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.42, 0.36),
          new THREE.MeshStandardMaterial({
            color: 0x9f1239,
            emissive: 0x9f1239,
            emissiveIntensity: 0.28,
            roughness: 0.35,
            metalness: 0.65,
          }),
        );
        caliper.position.set(rotorX - visR * 0.76, hubY, 0.24);
        dynamicGroup.add(caliper);

        // 3 distinct torque force vectors
        if (p.showTorqueVectors) {
          const [t1, t2, t3] = c.components;
          if (Math.abs(t1.torqueNm) > 0.05) {
            const len = Math.min(1.25, 0.35 + Math.abs(t1.torqueNm) * 0.05);
            dynamicGroup.add(
              createVectorArrow(
                new THREE.Vector3(rotorX + visR, hubY, 0.24),
                new THREE.Vector3(0, t1.torqueNm > 0 ? 1 : -1, 0),
                len,
                0x10b981,
                0.036,
              ),
            );
          }
          if (Math.abs(t2.torqueNm) > 0.05) {
            const len = Math.min(1.15, 0.32 + Math.abs(t2.torqueNm) * 0.045);
            // At left edge (-x), upward (+y) is CW (-τ) and downward (-y) is CCW (+τ)
            dynamicGroup.add(
              createVectorArrow(
                new THREE.Vector3(rotorX - visR * 0.74, hubY, 0.34),
                new THREE.Vector3(0, t2.torqueNm > 0 ? -1 : 1, 0),
                len,
                0xf43f5e,
                0.034,
              ),
            );
          }
          if (Math.abs(t3.torqueNm) > 0.05) {
            const len = Math.min(1.05, 0.3 + Math.abs(t3.torqueNm) * 0.045);
            // At top edge (+y), left (-x) is CCW (+τ), right (+x) is CW (-τ)
            dynamicGroup.add(
              createVectorArrow(
                new THREE.Vector3(rotorX, hubY + visR * 0.45, 0.46),
                new THREE.Vector3(t3.torqueNm > 0 ? -1 : 1, 0, 0),
                len,
                0x38bdf8,
                0.032,
              ),
            );
          }

          if (Math.abs(c.netTorqueNm) > 0.05) {
            dynamicGroup.add(
              createCurvedXYArcArrow(
                new THREE.Vector3(rotorX, hubY, 0.48),
                visR + 0.3,
                c.netTorqueNm > 0,
                0xf59e0b,
                Math.PI * 0.52,
                Math.PI * 0.24,
              ),
            );
          } else {
            const balLabel = createLabelSprite(
              'Στ = 0  ⇒  W_net = 0 J (Steady ω)',
              '#6ee7b7',
              'rgba(4,16,13,0.95)',
              2.85,
              0.33,
            );
            balLabel.position.set(rotorX, hubY + visR + 0.52, 0.5);
            dynamicGroup.add(balLabel);
          }
        }

        // 4 Signed Work Bar Columns (W1, W2, W3, W_net) on right
        if (p.showEnergyColumns) {
          const zeroY = -0.3;
          const maxW = Math.max(
            30,
            ...c.components.map((k) => Math.abs(k.workJ)),
            Math.abs(c.sumIndividualWorksJ),
          ) * 1.2;
          const maxH = 1.32;

          const shelf = new THREE.Mesh(
            new THREE.BoxGeometry(2.38, 0.09, 0.58),
            new THREE.MeshStandardMaterial({ color: 0x0a1916, roughness: 0.5, metalness: 0.55 }),
          );
          shelf.position.set(1.29, zeroY, -0.15);
          dynamicGroup.add(shelf);

          const cols = [
            { x: 0.42, w: c.components[0].workJ, lbl: `W₁ ${c.components[0].workJ.toFixed(0)}J`, css: '#6ee7b7', pos: 0x10b981, extraY: 0 },
            { x: 1.00, w: c.components[1].workJ, lbl: `W₂ ${c.components[1].workJ.toFixed(0)}J`, css: '#fda4af', pos: 0xf43f5e, extraY: 0.24 },
            { x: 1.58, w: c.components[2].workJ, lbl: `W₃ ${c.components[2].workJ.toFixed(0)}J`, css: '#7dd3fc', pos: 0x38bdf8, extraY: 0 },
            { x: 2.16, w: c.sumIndividualWorksJ, lbl: `ΣW ${c.sumIndividualWorksJ.toFixed(0)}J`, css: '#fcd34d', pos: 0xf59e0b, extraY: 0.24 },
          ];
          cols.forEach((col) => {
            dynamicGroup.add(
              buildSignedBarColumn(
                col.x,
                zeroY,
                -0.15,
                (col.w / maxW) * maxH,
                col.pos,
                0xf43f5e,
                col.lbl,
                col.css,
                0.86,
                col.extraY,
              ),
            );
          });
        }
        return;
      }

      // ================= MODE 4: SIGNED AREA GRAPH COMPARISON LAB =================
      const a = res.areaLab;
      const leftX = -1.32;
      const rightX = 1.32;
      const hubY = -0.78;
      const visR = 0.78;

      dynamicGroup.add(createPedestalStand(leftX, hubY, 0x38bdf8, metalBump));
      dynamicGroup.add(createPedestalStand(rightX, hubY, 0xf59e0b, metalBump));

      const rotorA = buildFlywheelRotor(visR, 0x38bdf8, metalBump);
      rotorA.position.set(leftX, hubY, 0.14);
      rotorA.rotation.z = simMotion.angleA;
      dynamicGroup.add(rotorA);
      animTargets.rotorA = rotorA;

      const rotorB = buildFlywheelRotor(visR, 0xf59e0b, metalBump);
      rotorB.position.set(rightX, hubY, 0.14);
      rotorB.rotation.z = simMotion.angleB;
      dynamicGroup.add(rotorB);
      animTargets.rotorB = rotorB;

      const maxAbsTau = Math.max(
        10,
        ...a.trialA.curve.map((pt) => Math.abs(pt.tau)),
        ...a.trialB.curve.map((pt) => Math.abs(pt.tau)),
      );

      dynamicGroup.add(
        build3DAreaRibbon(
          leftX,
          1.08,
          -0.25,
          2.05,
          0.7,
          a.trialA.curve,
          0,
          a.thetaEndRad,
          maxAbsTau,
          `TRIAL A: W = ${a.trialA.workExactJ >= 0 ? '+' : ''}${a.trialA.workExactJ.toFixed(1)} J`,
          '#7dd3fc',
        ),
      );
      dynamicGroup.add(
        build3DAreaRibbon(
          rightX,
          1.08,
          -0.25,
          2.05,
          0.7,
          a.trialB.curve,
          0,
          a.thetaEndRad,
          maxAbsTau,
          `TRIAL B: W = ${a.trialB.workExactJ >= 0 ? '+' : ''}${a.trialB.workExactJ.toFixed(1)} J`,
          '#fcd34d',
        ),
      );
    };

    const stepMotion = (dt: number) => {
      const { params: p, result: res } = stateRef.current;

      if (p.mode === 'energy_transfer' && animTargets.rotor1) {
        const e = res.energyTransfer;
        if (e.isLockedZeroDisplacement) {
          animTargets.rotor1.rotation.z = 0;
        } else {
          // Smooth cyclic sweep from 0 to Δθ with speed reflecting acceleration/deceleration
          simMotion.phase = (simMotion.phase + dt * 0.24) % 1.0;
          const speedRatio =
            Math.max(0.25, e.omegaFinalMagRadS) / Math.max(0.25, Math.abs(e.omegaInitRadS) + 0.6);
          const eased =
            speedRatio > 1.1
              ? Math.pow(simMotion.phase, 1.35)
              : speedRatio < 0.85
              ? 1 - Math.pow(1 - simMotion.phase, 1.35)
              : simMotion.phase;
          simMotion.angle1 = eased * e.deltaThetaRad;
          animTargets.rotor1.rotation.z = simMotion.angle1;
        }
      } else if (p.mode === 'variable_integral' && animTargets.rotor2) {
        const v = res.variableIntegral;
        simMotion.phase = (simMotion.phase + dt * 0.22) % 1.0;
        simMotion.angle2 = v.theta1Rad + simMotion.phase * v.deltaThetaRad;
        animTargets.rotor2.rotation.z = simMotion.angle2;
      } else if (p.mode === 'collection_torques' && animTargets.rotor3) {
        const c = res.collection;
        const spinSpeed =
          Math.abs(c.deltaThetaRad) < 0.02
            ? 0
            : (c.deltaThetaRad >= 0 ? 1 : -1) *
              Math.max(0.8, 0.5 * (Math.abs(c.omegaInitRadS) + c.omegaFinalMagRadS)) *
              0.55;
        simMotion.angle3 += spinSpeed * dt;
        animTargets.rotor3.rotation.z = simMotion.angle3;
      } else if (p.mode === 'area_graph_lab') {
        const a = res.areaLab;
        simMotion.phase = (simMotion.phase + dt * 0.22) % 1.0;
        const curTh = simMotion.phase * a.thetaEndRad;
        const tauA = evaluateAreaScheduleTorque(
          p.areaScheduleA,
          curTh,
          a.thetaEndRad,
          p.areaPeakTauNm,
          p.areaCustomSeg1Nm,
          p.areaCustomSeg2Nm,
        );
        const tauB = evaluateAreaScheduleTorque(
          p.areaScheduleB,
          curTh,
          a.thetaEndRad,
          p.areaPeakTauNm,
          p.areaCustomSeg1Nm,
          p.areaCustomSeg2Nm,
        );
        const wA = Math.max(0.4, 0.5 * (p.areaOmegaInitRadS + a.trialA.omegaFinalMagRadS)) + tauA * 0.04;
        const wB = Math.max(0.4, 0.5 * (p.areaOmegaInitRadS + a.trialB.omegaFinalMagRadS)) + tauB * 0.04;
        simMotion.angleA += cleanZero(wA, 0.01) * dt * 0.55;
        simMotion.angleB += cleanZero(wB, 0.01) * dt * 0.55;
        if (animTargets.rotorA) animTargets.rotorA.rotation.z = simMotion.angleA;
        if (animTargets.rotorB) animTargets.rotorB.rotation.z = simMotion.angleB;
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
      data-testid="torquework62-viewport"
      className="w-full h-full relative"
    />
  );
}
