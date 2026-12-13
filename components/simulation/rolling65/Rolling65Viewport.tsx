'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ROLLING_SHAPES,
  type Rolling65Params,
  type Rolling65Result,
  type RollingShapeId,
} from '@/lib/physics/rolling-6-5';

export interface Rolling65ViewportProps {
  params: Rolling65Params;
  result: Rolling65Result;
  viewMode: '3d' | '2d';
  resetSimNonce: number;
}

interface RollingAnimRig {
  mode: Rolling65Params['mode'];
  // Mode 1: Pure rolling
  pureWheel: THREE.Group | null;
  pureVecGroup: THREE.Group | null;
  pureRadiusVis: number;
  pureSpeedVis: number;
  // Mode 2: Incline race
  racerAMesh: THREE.Group | null;
  racerBMesh: THREE.Group | null;
  raceRampLenVis: number;
  raceThetaRad: number;
  raceRadiusVis: number;
  raceTMax: number;
  raceA: { a: number; alpha: number; tEnd: number; isBlock: boolean };
  raceB: { a: number; alpha: number; tEnd: number; isBlock: boolean };
  // Mode 3: Bowling ball slip
  slipBall: THREE.Group | null;
  slipFrictionArrow: THREE.Group | null;
  slipContactArrow: THREE.Group | null;
  slipParams: {
    v0: number;
    w0: number;
    aCm: number;
    alpha: number;
    tRoll: number;
    vFinal: number;
    rPhys: number;
    rVis: number;
  };
  // Mode 4: Mystery photogate ramp
  mysteryMesh: THREE.Group | null;
  mysteryThetaRad: number;
  mysteryRampLenVis: number;
  mysteryRadiusVis: number;
  mysteryVFinal: number;
}

function createMechanicsFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#05120e';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.12)';
    ctx.lineWidth = 1;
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
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.24)';
    ctx.lineWidth = 1.6;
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
  tex.repeat.set(3, 2);
  return tex;
}

function createLabelSprite(
  text: string,
  accentColor = '#34d399',
  bgHex = 'rgba(4, 16, 13, 0.94)',
  scaleH = 0.27,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const fontSize = 26;
  const padX = 18;
  let width = 220;
  const height = 52;
  if (ctx) {
    ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
    width = Math.max(106, Math.ceil(ctx.measureText(text).width + padX * 2));
  }
  canvas.width = width;
  canvas.height = height;
  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    const r = 11;
    ctx.beginPath();
    ctx.moveTo(r, 2);
    ctx.lineTo(width - r, 2);
    ctx.quadraticCurveTo(width - 2, 2, width - 2, r);
    ctx.lineTo(width - 2, height - r);
    ctx.quadraticCurveTo(width - 2, height - 2, width - r, height - 2);
    ctx.lineTo(r, height - 2);
    ctx.quadraticCurveTo(2, height - 2, 2, height - r);
    ctx.lineTo(2, r);
    ctx.quadraticCurveTo(2, 2, r, 2);
    ctx.closePath();
    ctx.fillStyle = bgHex;
    ctx.fill();
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = '#ecfdf5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, width / 2, height / 2 + 1);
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
  sprite.scale.set((width / height) * scaleH, scaleH, 1);
  sprite.renderOrder = 25;
  return sprite;
}

function buildHorizontalArrow(length: number, colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const sign = length >= 0 ? 1 : -1;
  const absLen = Math.max(0.24, Math.min(2.2, Math.abs(length)));
  const shaftLen = Math.max(0.1, absLen - 0.22);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.72,
    roughness: 0.25,
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, shaftLen, 12), mat);
  shaft.rotation.z = -Math.PI / 2;
  shaft.position.x = sign * (shaftLen / 2);
  g.add(shaft);

  const head = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.22, 14), mat);
  head.rotation.z = sign > 0 ? -Math.PI / 2 : Math.PI / 2;
  head.position.x = sign * (shaftLen + 0.11);
  g.add(head);
  return g;
}

function buildRollingBodyMesh(
  shapeId: RollingShapeId,
  radius: number,
  mysteryOpaque = false,
): THREE.Group {
  const g = new THREE.Group();
  const spec = ROLLING_SHAPES[shapeId];

  if (mysteryOpaque) {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, radius * 1.1, 32),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.65 }),
    );
    body.rotation.x = Math.PI / 2;
    body.castShadow = true;
    g.add(body);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(radius * 1.9, 0.07, radius * 1.14),
      new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 0.7 }),
    );
    g.add(stripe);
    return g;
  }

  if (shapeId === 'sliding_block') {
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(radius * 1.8, radius * 1.4, radius * 1.2),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.6 }),
    );
    block.position.y = -radius * 0.3;
    block.castShadow = true;
    g.add(block);
    return g;
  }

  if (shapeId === 'solid_sphere' || shapeId === 'hollow_sphere') {
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 32, 24),
      new THREE.MeshStandardMaterial({
        color: spec.colorHex,
        roughness: 0.26,
        metalness: 0.45,
        transparent: shapeId === 'hollow_sphere',
        opacity: shapeId === 'hollow_sphere' ? 0.68 : 1.0,
      }),
    );
    sphere.castShadow = true;
    g.add(sphere);

    const band = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 1.005, 0.028, 10, 36),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.65 }),
    );
    g.add(band);

    const crossBand = band.clone();
    crossBand.rotation.y = Math.PI / 2;
    g.add(crossBand);
  } else if (shapeId === 'thin_hoop') {
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(radius - 0.07, 0.075, 16, 40),
      new THREE.MeshStandardMaterial({
        color: spec.colorHex,
        emissive: 0xb45309,
        emissiveIntensity: 0.28,
        roughness: 0.28,
        metalness: 0.72,
      }),
    );
    hoop.castShadow = true;
    g.add(hoop);

    // Thin massless spokes purely to visualize angle Δθ
    const spokeMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.3 });
    for (let k = 0; k < 2; k++) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, (radius - 0.08) * 2, 8), spokeMat);
      sp.rotation.z = (k * Math.PI) / 2;
      g.add(sp);
    }
  } else {
    // solid_cylinder
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, radius * 0.72, 36),
      new THREE.MeshStandardMaterial({ color: spec.colorHex, roughness: 0.32, metalness: 0.55 }),
    );
    cyl.rotation.x = Math.PI / 2;
    cyl.castShadow = true;
    g.add(cyl);

    const spokeMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.4 });
    for (let k = 0; k < 3; k++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(radius * 1.9, 0.055, radius * 0.76), spokeMat);
      sp.rotation.z = (k * Math.PI) / 3;
      g.add(sp);
    }
  }

  // Rim marker beacon at bottom/top to trace cycloid motion visually
  const marker = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 14, 14),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.5 }),
  );
  marker.position.set(0, -radius + 0.03, radius * 0.38);
  g.add(marker);

  return g;
}

function buildEnergyBar(
  parent: THREE.Group,
  pos: THREE.Vector3,
  valJ: number,
  maxJ: number,
  colorHex: number,
  accentStr: string,
  label: string,
  showLabels: boolean,
): void {
  const maxH = 2.0;
  const h = Math.max(0.08, Math.min(maxH, (valJ / Math.max(1e-3, maxJ)) * maxH));
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, h, 0.32),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.48,
      roughness: 0.28,
      transparent: true,
      opacity: 0.9,
    }),
  );
  mesh.position.set(pos.x, h / 2, pos.z);
  mesh.castShadow = true;
  parent.add(mesh);

  if (showLabels) {
    const lbl = createLabelSprite(label, accentStr, 'rgba(4, 16, 13, 0.94)', 0.21);
    lbl.position.set(pos.x, h + 0.26, pos.z);
    parent.add(lbl);
  }
}

function disposeTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
      obj.geometry?.dispose();
      const mat = obj.material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else if (mat) mat.dispose();
    } else if (obj instanceof THREE.Sprite) {
      obj.material.map?.dispose();
      obj.material.dispose();
    }
  });
}

export function Rolling65Viewport({
  params,
  result,
  viewMode,
  resetSimNonce,
}: Rolling65ViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const dynamicRootRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const clockRef = useRef<number>(0);
  const isPlayingRef = useRef<boolean>(params.isPlaying);
  const rigRef = useRef<RollingAnimRig>({
    mode: params.mode,
    pureWheel: null,
    pureVecGroup: null,
    pureRadiusVis: 0.72,
    pureSpeedVis: 1.5,
    racerAMesh: null,
    racerBMesh: null,
    raceRampLenVis: 6.2,
    raceThetaRad: 0.44,
    raceRadiusVis: 0.42,
    raceTMax: 2.0,
    raceA: { a: 3, alpha: 6, tEnd: 1.5, isBlock: false },
    raceB: { a: 2, alpha: 4, tEnd: 1.8, isBlock: false },
    slipBall: null,
    slipFrictionArrow: null,
    slipContactArrow: null,
    slipParams: { v0: 7, w0: 0, aCm: -2, alpha: 20, tRoll: 1, vFinal: 5, rPhys: 0.25, rVis: 0.55 },
    mysteryMesh: null,
    mysteryThetaRad: 0.35,
    mysteryRampLenVis: 6.0,
    mysteryRadiusVis: 0.44,
    mysteryVFinal: 4.5,
  });

  useEffect(() => {
    isPlayingRef.current = params.isPlaying;
  }, [params.isPlaying]);

  useEffect(() => {
    clockRef.current = 0;
  }, [resetSimNonce, params.mode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#040c0a');

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100,
    );
    camera.position.set(0, 4.1, 9.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 4.5;
    controls.maxDistance = 18.5;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 1.05, 0);
    controls.update();
    controlsRef.current = controls;

    scene.add(new THREE.HemisphereLight(0xa7f3d0, 0x05120e, 0.78));
    const keyLight = new THREE.DirectionalLight(0xecfdf5, 1.35);
    keyLight.position.set(5, 10, 7);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -8;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x10b981, 0.55);
    rimLight.position.set(-6, 5, -5);
    scene.add(rimLight);

    const floorTex = createMechanicsFloorTexture();
    const benchGeom = new THREE.BoxGeometry(12.2, 0.24, 6.8);
    const benchMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.68, metalness: 0.16 });
    const bench = new THREE.Mesh(benchGeom, benchMat);
    bench.position.set(0, -0.12, 0);
    bench.receiveShadow = true;
    scene.add(bench);

    const dynamicRoot = new THREE.Group();
    scene.add(dynamicRoot);
    dynamicRootRef.current = dynamicRoot;

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (isPlayingRef.current) {
        clockRef.current += dt;
      }

      const t = clockRef.current;
      const rig = rigRef.current;

      // Mode 1: Pure rolling along horizontal ruler x ∈ [-3.8, +3.8]
      if (rig.mode === 'pure_rolling_kinematics' && rig.pureWheel) {
        const span = 7.6;
        const dist = (t * rig.pureSpeedVis) % span;
        const x = -3.8 + dist;
        rig.pureWheel.position.x = x;
        // Clockwise spin (-z rotation) for motion in +x: Δx = r Δθ!
        rig.pureWheel.rotation.z = -dist / rig.pureRadiusVis;
        if (rig.pureVecGroup) {
          rig.pureVecGroup.position.x = x;
        }
      }

      // Mode 2: Side-by-side incline rolling race
      if (rig.mode === 'incline_race_energy' && rig.racerAMesh && rig.racerBMesh) {
        const holdPre = 0.55;
        const holdPost = 1.4;
        const cycle = holdPre + rig.raceTMax + holdPost;
        const localT = t % cycle;
        const runT = Math.max(0, localT - holdPre);

        const placeRacer = (
          mesh: THREE.Group,
          rInfo: { a: number; alpha: number; tEnd: number; isBlock: boolean },
          laneZ: number,
        ) => {
          const clampedT = Math.min(runT, rInfo.tEnd);
          const frac = Math.min(1, (clampedT / Math.max(0.05, rInfo.tEnd)) ** 2);
          const s = frac * rig.raceRampLenVis;
          const cosT = Math.cos(rig.raceThetaRad);
          const sinT = Math.sin(rig.raceThetaRad);
          const topX = -3.2;
          const topY = 0.1 + rig.raceRampLenVis * sinT;
          const cx = topX + s * cosT + rig.raceRadiusVis * sinT;
          const cy = topY - s * sinT + rig.raceRadiusVis * cosT;
          mesh.position.set(cx, cy, laneZ);
          if (!rInfo.isBlock) {
            const rotAngle = 0.5 * rInfo.alpha * clampedT * clampedT;
            mesh.rotation.z = -rotAngle;
          } else {
            mesh.rotation.z = -rig.raceThetaRad;
          }
        };

        placeRacer(rig.racerAMesh, rig.raceA, 0.95);
        placeRacer(rig.racerBMesh, rig.raceB, -0.95);
      }

      // Mode 3: Bowling ball slipping -> pure rolling transition
      if (rig.mode === 'bowling_ball_slip' && rig.slipBall) {
        const sp = rig.slipParams;
        const postDur = 1.6;
        const cycle = Math.max(1.2, sp.tRoll) + postDur;
        const localT = t % cycle;
        const scaleX = 0.65;

        let xPhys: number;
        let theta: number;
        let slippingNow = false;
        if (localT < sp.tRoll) {
          slippingNow = true;
          xPhys = sp.v0 * localT + 0.5 * sp.aCm * localT * localT;
          theta = sp.w0 * localT + 0.5 * sp.alpha * localT * localT;
        } else {
          const dtPost = localT - sp.tRoll;
          const xAtRoll = sp.v0 * sp.tRoll + 0.5 * sp.aCm * sp.tRoll * sp.tRoll;
          const thAtRoll = sp.w0 * sp.tRoll + 0.5 * sp.alpha * sp.tRoll * sp.tRoll;
          xPhys = xAtRoll + sp.vFinal * dtPost;
          theta = thAtRoll + (sp.vFinal / sp.rPhys) * dtPost;
        }

        const xVis = Math.max(-4.4, Math.min(4.4, -3.5 + xPhys * scaleX));
        rig.slipBall.position.x = xVis;
        rig.slipBall.rotation.z = -theta;

        if (rig.slipFrictionArrow) {
          rig.slipFrictionArrow.visible = slippingNow;
          rig.slipFrictionArrow.position.x = xVis;
        }
        if (rig.slipContactArrow) {
          rig.slipContactArrow.visible = slippingNow;
          rig.slipContactArrow.position.x = xVis;
          const fracRem = sp.tRoll > 1e-4 ? Math.max(0.08, 1 - localT / sp.tRoll) : 0;
          rig.slipContactArrow.scale.set(fracRem, 1, 1);
        }
      }

      // Mode 4: Mystery photogate specimen roll
      if (rig.mode === 'unknown_shape_lab' && rig.mysteryMesh) {
        const dur = 1.9;
        const cycle = dur + 1.1;
        const localT = t % cycle;
        const u = Math.min(1, localT / dur);
        const s = u * u * rig.mysteryRampLenVis;
        const cosT = Math.cos(rig.mysteryThetaRad);
        const sinT = Math.sin(rig.mysteryThetaRad);
        const topX = -3.1;
        const topY = 0.1 + rig.mysteryRampLenVis * sinT;
        rig.mysteryMesh.position.set(
          topX + s * cosT + rig.mysteryRadiusVis * sinT,
          topY - s * sinT + rig.mysteryRadiusVis * cosT,
          0,
        );
        rig.mysteryMesh.rotation.z = -s / rig.mysteryRadiusVis;
      }

      controls.update();
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      unregisterSceneCamera();
      controls.dispose();
      if (dynamicRootRef.current) disposeTree(dynamicRootRef.current);
      floorTex.dispose();
      benchGeom.dispose();
      benchMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Switch 3D vs 2D side-elevation view cleanly (for rolling, 2D side-on view is clearest!)
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    if (viewMode === '2d') {
      camera.position.set(0, 1.45, 11.4);
      controls.target.set(0, 1.15, 0);
    } else {
      camera.position.set(0.4, 4.1, 9.2);
      controls.target.set(0, 1.05, 0);
    }
    controls.update();
  }, [viewMode, resetSimNonce]);

  // Rebuild dynamic apparatus when params/result change
  useEffect(() => {
    const root = dynamicRootRef.current;
    if (!root) return;

    disposeTree(root);
    root.clear();

    const rig: RollingAnimRig = {
      mode: params.mode,
      pureWheel: null,
      pureVecGroup: null,
      pureRadiusVis: 0.52 + params.pureRadiusM * 0.42,
      pureSpeedVis: 0.8 + params.pureVCmMs * 0.26,
      racerAMesh: null,
      racerBMesh: null,
      raceRampLenVis: 6.2,
      raceThetaRad: (params.rampAngleDeg * Math.PI) / 180,
      raceRadiusVis: 0.34 + params.rampRadiusM * 0.25,
      raceTMax: Math.max(result.race.racerA.timeToBottomS, result.race.racerB.timeToBottomS),
      raceA: {
        a: result.race.racerA.aCmMs2,
        alpha: result.race.racerA.alphaRadS2,
        tEnd: result.race.racerA.timeToBottomS,
        isBlock: params.raceShapeA === 'sliding_block',
      },
      raceB: {
        a: result.race.racerB.aCmMs2,
        alpha: result.race.racerB.alphaRadS2,
        tEnd: result.race.racerB.timeToBottomS,
        isBlock: params.raceShapeB === 'sliding_block',
      },
      slipBall: null,
      slipFrictionArrow: null,
      slipContactArrow: null,
      slipParams: {
        v0: result.slip.v0Ms,
        w0: params.slipOmega0RadS,
        aCm: result.slip.aCmSlipMs2,
        alpha: result.slip.alphaSlipRadS2,
        tRoll: result.slip.tRollS,
        vFinal: result.slip.vFinalMs,
        rPhys: params.slipRadiusM,
        rVis: 0.56,
      },
      mysteryMesh: null,
      mysteryThetaRad: (params.mysteryAngleDeg * Math.PI) / 180,
      mysteryRampLenVis: 6.0,
      mysteryRadiusVis: 0.44,
      mysteryVFinal: result.unknownLab.currentVFinalMs,
    };

    // -----------------------------------------------------------------------
    // MODE 1: Pure Rolling Kinematics & Velocity Superposition
    // -----------------------------------------------------------------------
    if (params.mode === 'pure_rolling_kinematics') {
      const p = result.pure;
      const rVis = rig.pureRadiusVis;

      // Emerald ruler rail
      const track = new THREE.Mesh(
        new THREE.BoxGeometry(8.8, 0.14, 1.3),
        new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.5, metalness: 0.25 }),
      );
      track.position.set(0, 0.07, 0);
      track.receiveShadow = true;
      root.add(track);

      // Cycloid trail curve: x(θ) = r(θ - sin θ), y(θ) = r(1 - cos θ)
      if (params.showCycloidTrail) {
        const cycPts: THREE.Vector3[] = [];
        for (let k = 0; k <= 120; k++) {
          const dist = (k / 120) * 7.6;
          const th = dist / rVis;
          const cx = -3.8 + dist - rVis * Math.sin(th);
          const cy = 0.14 + rVis * (1 - Math.cos(th));
          cycPts.push(new THREE.Vector3(cx, cy, rVis * 0.38));
        }
        const cycLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(cycPts),
          new THREE.LineBasicMaterial({ color: 0xfacc15 }),
        );
        root.add(cycLine);
      }

      const wheel = buildRollingBodyMesh(params.pureShape, rVis);
      wheel.position.set(-3.8, 0.14 + rVis, 0);
      root.add(wheel);
      rig.pureWheel = wheel;

      if (params.showVelocityVectors) {
        const vecGroup = new THREE.Group();
        vecGroup.position.set(-3.8, 0.14 + rVis, rVis * 0.55);

        // Top: 2 v_cm (amber, 2x length)
        const topArrow = buildHorizontalArrow(1.5, 0xfbbf24);
        topArrow.position.set(0, rVis, 0);
        vecGroup.add(topArrow);

        // Center: v_cm (sky, 1x length)
        const cmArrow = buildHorizontalArrow(0.82, 0x38bdf8);
        cmArrow.position.set(0, 0, 0);
        vecGroup.add(cmArrow);

        // Bottom contact point: v_contact = 0 glowing emerald pin!
        const zeroDot = new THREE.Mesh(
          new THREE.SphereGeometry(0.1, 16, 16),
          new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 1.5 }),
        );
        zeroDot.position.set(0, -rVis, 0);
        vecGroup.add(zeroDot);

        if (params.showLabels) {
          const tL = createLabelSprite(`v_top = 2v_cm = ${p.vTopMs.toFixed(1)} m/s`, '#fbbf24', 'rgba(4,16,13,0.92)', 0.21);
          tL.position.set(0.8, rVis + 0.3, 0);
          vecGroup.add(tL);
          const bL = createLabelSprite('v_contact = v_cm − rω = 0 (No Slip!)', '#34d399', 'rgba(4,16,13,0.92)', 0.2);
          bL.position.set(0, -rVis - 0.26, 0.35);
          vecGroup.add(bL);
        }

        root.add(vecGroup);
        rig.pureVecGroup = vecGroup;
      }

      if (params.showEnergyBars) {
        const maxE = Math.max(25, p.kTotJ * 1.15);
        buildEnergyBar(root, new THREE.Vector3(-1.4, 0, -2.0), p.kTransJ, maxE, 0x38bdf8, '#7dd3fc', `K_trans: ${p.kTransJ.toFixed(1)}J`, params.showLabels);
        buildEnergyBar(root, new THREE.Vector3(0.0, 0, -2.0), p.kRotJ, maxE, 0xf59e0b, '#fbbf24', `K_rot: ${p.kRotJ.toFixed(1)}J`, params.showLabels);
        buildEnergyBar(root, new THREE.Vector3(1.4, 0, -2.0), p.kTotJ, maxE, 0x10b981, '#34d399', `K_tot: ${p.kTotJ.toFixed(1)}J`, params.showLabels);
      }
    }

    // -----------------------------------------------------------------------
    // MODE 2: Side-by-Side Incline Rolling Race
    // -----------------------------------------------------------------------
    if (params.mode === 'incline_race_energy') {
      const rc = result.race;
      const len = rig.raceRampLenVis;
      const th = rig.raceThetaRad;
      const cosT = Math.cos(th);
      const sinT = Math.sin(th);
      const topX = -3.2;
      const topY = 0.1 + len * sinT;

      // Tilted ramp deck
      const rampDeck = new THREE.Mesh(
        new THREE.BoxGeometry(len + 0.4, 0.16, 3.2),
        new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.48, metalness: 0.22 }),
      );
      rampDeck.position.set(topX + (len / 2) * cosT, topY - (len / 2) * sinT - 0.08 * cosT, 0);
      rampDeck.rotation.z = -th;
      rampDeck.receiveShadow = true;
      root.add(rampDeck);

      // Support pillar under top edge
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, Math.max(0.2, topY), 3.0),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 }),
      );
      pillar.position.set(topX, topY / 2, 0);
      root.add(pillar);

      const racerA = buildRollingBodyMesh(params.raceShapeA, rig.raceRadiusVis);
      const racerB = buildRollingBodyMesh(params.raceShapeB, rig.raceRadiusVis);
      root.add(racerA);
      root.add(racerB);
      rig.racerAMesh = racerA;
      rig.racerBMesh = racerB;

      if (params.showLabels) {
        const lA = createLabelSprite(
          `Lane A: ${rc.racerA.shape.shortLabel} (${rc.racerA.aCmMs2.toFixed(2)} m/s²${rc.racerA.isSlipping ? ' · SLIP!' : ''})`,
          rc.racerA.isSlipping ? '#fb7185' : rc.racerA.shape.accentCss,
          'rgba(4,16,13,0.94)',
          0.23,
        );
        lA.position.set(0.3, topY + 0.65, 1.35);
        root.add(lA);

        const lB = createLabelSprite(
          `Lane B: ${rc.racerB.shape.shortLabel} (${rc.racerB.aCmMs2.toFixed(2)} m/s²${rc.racerB.isSlipping ? ' · SLIP!' : ''})`,
          rc.racerB.isSlipping ? '#fb7185' : rc.racerB.shape.accentCss,
          'rgba(4,16,13,0.94)',
          0.23,
        );
        lB.position.set(0.3, topY + 0.65, -1.35);
        root.add(lB);
      }
    }

    // -----------------------------------------------------------------------
    // MODE 3: Bowling Ball Slipping -> Pure Rolling Transition
    // -----------------------------------------------------------------------
    if (params.mode === 'bowling_ball_slip') {
      const sl = result.slip;
      const slipLenVis = Math.max(0.2, Math.min(6.4, Math.abs(sl.xSlipM) * 0.65));

      // Orange-red kinetic slipping zone
      const slipZone = new THREE.Mesh(
        new THREE.BoxGeometry(slipLenVis, 0.14, 1.6),
        new THREE.MeshStandardMaterial({
          color: 0x7c2d12,
          emissive: 0xea580c,
          emissiveIntensity: sl.tRollS > 0 ? 0.35 : 0.05,
          roughness: 0.5,
        }),
      );
      slipZone.position.set(-3.5 + slipLenVis / 2, 0.07, 0);
      slipZone.receiveShadow = true;
      root.add(slipZone);

      // Emerald pure-rolling zone past x_slip
      const pureLen = Math.max(1.2, 8.2 - slipLenVis);
      const pureZone = new THREE.Mesh(
        new THREE.BoxGeometry(pureLen, 0.14, 1.6),
        new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.45 }),
      );
      pureZone.position.set(-3.5 + slipLenVis + pureLen / 2, 0.07, 0);
      pureZone.receiveShadow = true;
      root.add(pureZone);

      const ball = buildRollingBodyMesh(
        params.slipShape === 'sliding_block' ? 'solid_sphere' : params.slipShape,
        0.56,
      );
      ball.position.set(-3.5, 0.14 + 0.56, 0);
      root.add(ball);
      rig.slipBall = ball;

      // Kinetic friction force arrow at contact point
      if (sl.frictionDirection !== 0) {
        const fArrow = buildHorizontalArrow(sl.frictionDirection * 1.15, 0xf43f5e);
        fArrow.position.set(-3.5, 0.24, 0.68);
        root.add(fArrow);
        rig.slipFrictionArrow = fArrow;

        const cArrow = buildHorizontalArrow(sl.vSlipInitMs >= 0 ? 0.95 : -0.95, 0xfbbf24);
        cArrow.position.set(-3.5, 0.18, -0.68);
        root.add(cArrow);
        rig.slipContactArrow = cArrow;
      }

      if (params.showLabels) {
        const topLbl = createLabelSprite(
          sl.regime === 'instant_pure_rolling'
            ? 'v₀ = rω₀: Instant Pure Rolling (f_k = 0, ΔE = 0)'
            : `Slip Zone (${sl.tRollS.toFixed(2)}s) → Pure Rolling v_f = ${sl.vFinalMs.toFixed(2)} m/s · Heat Lost = ${sl.energyDissipatedJ.toFixed(1)} J`,
          sl.regime === 'instant_pure_rolling' ? '#34d399' : '#fb923c',
          'rgba(4,16,13,0.95)',
          0.24,
        );
        topLbl.position.set(0, 2.35, 0);
        root.add(topLbl);
      }
    }

    // -----------------------------------------------------------------------
    // MODE 4: Unknown Shape Procedure Lab (Skill 3.A)
    // -----------------------------------------------------------------------
    if (params.mode === 'unknown_shape_lab') {
      const ul = result.unknownLab;
      const len = rig.mysteryRampLenVis;
      const th = rig.mysteryThetaRad;
      const cosT = Math.cos(th);
      const sinT = Math.sin(th);
      const topX = -3.1;
      const topY = 0.1 + len * sinT;

      const ramp = new THREE.Mesh(
        new THREE.BoxGeometry(len + 0.4, 0.16, 1.8),
        new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.48 }),
      );
      ramp.position.set(topX + (len / 2) * cosT, topY - (len / 2) * sinT - 0.08 * cosT, 0);
      ramp.rotation.z = -th;
      root.add(ramp);

      // Photogate arch at bottom of ramp
      const gateX = topX + len * cosT;
      const gateMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.65 });
      for (const gz of [-0.75, 0.75]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.25, 0.1), gateMat);
        post.position.set(gateX, 0.65, gz);
        root.add(post);
      }
      const laser = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, 1.5, 8),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
      );
      laser.rotation.x = Math.PI / 2;
      laser.position.set(gateX, 0.48, 0);
      root.add(laser);

      const specimen = buildRollingBodyMesh('solid_cylinder', rig.mysteryRadiusVis, true);
      root.add(specimen);
      rig.mysteryMesh = specimen;

      if (params.showLabels) {
        const lbl = createLabelSprite(
          `${ul.specimen.label} · h = ${params.mysteryHeightM.toFixed(1)} m → Photogate v_f = ${ul.currentVFinalMs.toFixed(2)} m/s`,
          '#38bdf8',
          'rgba(4,16,13,0.95)',
          0.24,
        );
        lbl.position.set(0.2, topY + 0.75, 0);
        root.add(lbl);
      }
    }

    rigRef.current = rig;
  }, [params, result]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D Rolling Motion Laboratory Viewport"
    />
  );
}
