'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  formatSigned,
  type AngCons64Params,
  type AngCons64Result,
} from '@/lib/physics/ang-cons-6-4';

export interface AngCons64ViewportProps {
  params: AngCons64Params;
  result: AngCons64Result;
  viewMode: '3d' | '2d';
  resetSimNonce: number;
}

interface DynamicRig {
  mode: AngCons64Params['mode'];
  // Mode 1: Nonrigid skater
  skaterRotor: THREE.Group | null;
  skaterWeightL: THREE.Mesh | null;
  skaterWeightR: THREE.Mesh | null;
  skaterLArrow: THREE.Group | null;
  skaterParams: {
    r0: number;
    rf: number;
    iCore: number;
    mEach: number;
    l0: number;
    tauExt: number;
    morphDur: number;
  };
  // Mode 2: Clutch disks
  clutchDisk1: THREE.Group | null;
  clutchDisk2: THREE.Group | null;
  clutchSlipRing: THREE.Mesh | null;
  clutchParams: {
    w1: number;
    w2: number;
    wf: number;
    slipDur: number;
  };
  // Mode 3: Dart-Rod collision
  dartMesh: THREE.Group | null;
  rodGroup: THREE.Group | null;
  pinImpulseArrow: THREE.Group | null;
  dartParams: {
    support: AngCons64Params['rodSupport'];
    v0: number;
    vPost: number;
    omegaF: number;
    rodCmV: number;
    rodLen: number;
    impactD: number;
    elasticity: number;
  };
  // Mode 4: Turntable + Walker
  turntableDisk: THREE.Group | null;
  walkerOrbit: THREE.Group | null;
  turntableParams: {
    w0: number;
    wf: number;
    walkerGroundOmega: number;
    rampDur: number;
  };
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
  scaleH = 0.28,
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

function buildAxisArrow(
  length: number,
  colorHex: number,
  directionSign = 1,
): THREE.Group {
  const g = new THREE.Group();
  const absLen = Math.max(0.28, Math.min(2.6, Math.abs(length)));
  const shaftLen = Math.max(0.12, absLen - 0.24);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.7,
    roughness: 0.25,
    metalness: 0.35,
  });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, shaftLen, 14), mat);
  shaft.position.y = directionSign * (shaftLen / 2);
  g.add(shaft);

  const head = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 16), mat);
  head.position.y = directionSign * (shaftLen + 0.13);
  if (directionSign < 0) head.rotation.z = Math.PI;
  g.add(head);
  return g;
}

function buildStripedDisk(
  radius: number,
  height: number,
  baseHex: number,
  stripeHex: number,
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, height, 40),
    new THREE.MeshStandardMaterial({
      color: baseHex,
      roughness: 0.35,
      metalness: 0.52,
    }),
  );
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Radial spoke markers so rotation speed & direction are unmistakable
  const spokeMat = new THREE.MeshStandardMaterial({
    color: stripeHex,
    emissive: stripeHex,
    emissiveIntensity: 0.45,
    roughness: 0.28,
  });
  for (let k = 0; k < 4; k++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(radius * 1.92, height + 0.015, 0.07),
      spokeMat,
    );
    spoke.rotation.y = (k * Math.PI) / 4;
    g.add(spoke);
  }

  // Rim indicator notch
  const rimDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 14, 14),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.1,
    }),
  );
  rimDot.position.set(radius - 0.12, height / 2 + 0.04, 0);
  g.add(rimDot);

  return g;
}

function buildBarPedestal(
  parent: THREE.Group,
  pos: THREE.Vector3,
  value: number,
  maxRef: number,
  colorHex: number,
  accentStr: string,
  label: string,
  showLabels: boolean,
): void {
  const maxH = 2.15;
  const h = Math.max(0.08, Math.min(maxH, (Math.abs(value) / Math.max(1e-3, maxRef)) * maxH));
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, h, 0.32),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.5,
      roughness: 0.25,
      transparent: true,
      opacity: 0.9,
    }),
  );
  bar.position.set(pos.x, h / 2, pos.z);
  bar.castShadow = true;
  parent.add(bar);

  if (showLabels) {
    const lbl = createLabelSprite(label, accentStr, 'rgba(4, 16, 13, 0.94)', 0.22);
    lbl.position.set(pos.x, h + 0.26, pos.z);
    parent.add(lbl);
  }
}

function buildBoundaryCylinder(
  parent: THREE.Group,
  center: THREE.Vector3,
  radius: number,
  height: number,
  conserved: boolean,
): void {
  const colorHex = conserved ? 0x10b981 : 0xf43f5e;
  const dome = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, height, 36, 1, true),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.13,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  dome.position.copy(center);
  parent.add(dome);

  for (const dy of [-height / 2, height / 2]) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.028, 10, 44),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72 }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(center.x, center.y + dy, center.z);
    parent.add(ring);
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

export function AngCons64Viewport({
  params,
  result,
  viewMode,
  resetSimNonce,
}: AngCons64ViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const dynamicRootRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const clockPhaseRef = useRef<number>(0);
  const isPlayingRef = useRef<boolean>(params.isPlaying);
  const rigRef = useRef<DynamicRig>({
    mode: params.mode,
    skaterRotor: null,
    skaterWeightL: null,
    skaterWeightR: null,
    skaterLArrow: null,
    skaterParams: { r0: 1.5, rf: 0.5, iCore: 1, mEach: 2, l0: 20, tauExt: 0, morphDur: 2 },
    clutchDisk1: null,
    clutchDisk2: null,
    clutchSlipRing: null,
    clutchParams: { w1: 6, w2: 0, wf: 4, slipDur: 1.2 },
    dartMesh: null,
    rodGroup: null,
    pinImpulseArrow: null,
    dartParams: { support: 'pinned_end', v0: 10, vPost: 3, omegaF: 1.6, rodCmV: 1.6, rodLen: 2, impactD: 1.5, elasticity: 0 },
    turntableDisk: null,
    walkerOrbit: null,
    turntableParams: { w0: 0, wf: -1, walkerGroundOmega: 0.5, rampDur: 2 },
  });

  useEffect(() => {
    isPlayingRef.current = params.isPlaying;
  }, [params.isPlaying]);

  useEffect(() => {
    clockPhaseRef.current = 0;
  }, [resetSimNonce, params.mode]);

  // Initialize Three.js scene once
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
    camera.position.set(0, 4.9, 8.2);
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
    controls.minDistance = 4.2;
    controls.maxDistance = 17.5;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.target.set(0, 0.75, 0);
    controls.update();
    controlsRef.current = controls;

    const hemi = new THREE.HemisphereLight(0xa7f3d0, 0x05120e, 0.75);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xecfdf5, 1.35);
    keyLight.position.set(5, 9, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x10b981, 0.55);
    rimLight.position.set(-6, 5, -5);
    scene.add(rimLight);

    const floorTex = createMechanicsFloorTexture();
    const benchGeom = new THREE.BoxGeometry(11.6, 0.24, 6.8);
    const benchMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.68,
      metalness: 0.16,
    });
    const bench = new THREE.Mesh(benchGeom, benchMat);
    bench.position.set(0, -0.12, 0);
    bench.receiveShadow = true;
    scene.add(bench);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(11.72, 0.05, 6.92),
      new THREE.MeshStandardMaterial({
        color: 0x059669,
        emissive: 0x047857,
        emissiveIntensity: 0.35,
      }),
    );
    trim.position.set(0, -0.22, 0);
    scene.add(trim);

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
        clockPhaseRef.current += dt;
      }

      const t = clockPhaseRef.current;
      const rig = rigRef.current;

      // Mode 1: Nonrigid shape-change rotor smooth morph loop
      if (rig.mode === 'nonrigid_skater' && rig.skaterRotor && rig.skaterWeightL && rig.skaterWeightR) {
        const sp = rig.skaterParams;
        const holdPre = 1.0;
        const holdPost = 2.0;
        const cycle = holdPre + sp.morphDur + holdPost;
        const localT = t % cycle;
        const u = localT < holdPre ? 0 : localT < holdPre + sp.morphDur ? (localT - holdPre) / sp.morphDur : 1;
        const smoothU = u * u * (3 - 2 * u);

        const curR = sp.r0 + (sp.rf - sp.r0) * smoothU;
        const curI = sp.iCore + 2 * sp.mEach * curR * curR;
        const curL = sp.l0 + sp.tauExt * (sp.morphDur * smoothU);
        const curOmega = curL / Math.max(0.2, curI);

        const visualR = 0.45 + curR * 1.05;
        rig.skaterWeightL.position.x = -visualR;
        rig.skaterWeightR.position.x = visualR;
        if (isPlayingRef.current) {
          rig.skaterRotor.rotation.y += curOmega * dt * 0.65;
        }
        if (rig.skaterLArrow) {
          const scaleY = Math.max(0.2, Math.min(2.2, Math.abs(curL) / Math.max(4, Math.abs(sp.l0))));
          rig.skaterLArrow.scale.set(1, scaleY, 1);
        }
      }

      // Mode 2: Coaxial clutch drop & friction lock
      if (rig.mode === 'clutch_disks' && rig.clutchDisk1 && rig.clutchDisk2) {
        const cp = rig.clutchParams;
        const pre = 1.2;
        const post = 2.4;
        const cycle = pre + cp.slipDur + post;
        const localT = t % cycle;

        let w1Cur = cp.w1;
        let w2Cur = cp.w2;
        let disk2Y = 1.45;
        let slipGlow = 0;

        if (localT < pre) {
          disk2Y = 1.45 - 0.55 * (localT / pre);
        } else if (localT < pre + cp.slipDur) {
          const u = (localT - pre) / cp.slipDur;
          disk2Y = 0.74;
          w1Cur = cp.w1 + (cp.wf - cp.w1) * u;
          w2Cur = cp.w2 + (cp.wf - cp.w2) * u;
          slipGlow = Math.sin(u * Math.PI);
        } else {
          disk2Y = 0.74;
          w1Cur = cp.wf;
          w2Cur = cp.wf;
        }

        rig.clutchDisk2.position.y = disk2Y;
        if (isPlayingRef.current) {
          rig.clutchDisk1.rotation.y += w1Cur * dt * 0.7;
          rig.clutchDisk2.rotation.y += w2Cur * dt * 0.7;
        }
        if (rig.clutchSlipRing) {
          const mat = rig.clutchSlipRing.material as THREE.MeshBasicMaterial;
          mat.opacity = slipGlow * 0.85;
          rig.clutchSlipRing.scale.setScalar(1 + slipGlow * 0.14);
        }
      }

      // Mode 3: Dart–Rod collision loop
      if (rig.mode === 'dart_rod_collision' && rig.dartMesh && rig.rodGroup) {
        const dp = rig.dartParams;
        const preDur = 1.15;
        const postDur = 2.4;
        const cycle = preDur + postDur;
        const localT = t % cycle;
        const zImpact = -dp.rodLen / 2 + dp.impactD;

        if (localT < preDur) {
          const u = localT / preDur;
          rig.dartMesh.position.set(-3.4 + u * 3.4, 0.32, zImpact);
          rig.rodGroup.position.set(0, 0.32, dp.support === 'pinned_end' ? -dp.rodLen / 2 : 0);
          rig.rodGroup.rotation.y = 0;
          if (rig.pinImpulseArrow) rig.pinImpulseArrow.visible = false;
        } else {
          const postT = localT - preDur;
          const angle = dp.omegaF * postT * 0.65;
          if (dp.support === 'pinned_end') {
            rig.rodGroup.position.set(0, 0.32, -dp.rodLen / 2);
            rig.rodGroup.rotation.y = angle;
            if (dp.elasticity < 0.05) {
              // Stuck to rod at distance impactD from pivot O (0, -L/2)
              const px = Math.sin(angle) * dp.impactD;
              const pz = -dp.rodLen / 2 + Math.cos(angle) * dp.impactD;
              rig.dartMesh.position.set(px, 0.32, pz);
            } else {
              rig.dartMesh.position.set(dp.vPost * postT * 0.35, 0.32, zImpact);
            }
            if (rig.pinImpulseArrow) rig.pinImpulseArrow.visible = postT < 0.55;
          } else {
            // Free table: rod CM translates along +x while spinning around CM
            const rodX = dp.rodCmV * postT * 0.38;
            rig.rodGroup.position.set(rodX, 0.32, 0);
            rig.rodGroup.rotation.y = angle;
            if (dp.elasticity < 0.05) {
              const s = dp.impactD - dp.rodLen / 2;
              rig.dartMesh.position.set(rodX + Math.sin(angle) * s, 0.32, Math.cos(angle) * s);
            } else {
              rig.dartMesh.position.set(dp.vPost * postT * 0.38, 0.32, zImpact);
            }
            if (rig.pinImpulseArrow) rig.pinImpulseArrow.visible = false;
          }
        }
      }

      // Mode 4: Turntable + Walker Recoil
      if (rig.mode === 'system_boundary_torque' && rig.turntableDisk && rig.walkerOrbit) {
        const tp = rig.turntableParams;
        const holdPre = 0.8;
        const localT = t % (holdPre + tp.rampDur + 2.6);
        const u = localT < holdPre ? 0 : Math.min(1, (localT - holdPre) / tp.rampDur);
        const curDiskW = tp.w0 + (tp.wf - tp.w0) * u;
        const curWalkW = tp.w0 + (tp.walkerGroundOmega - tp.w0) * u;
        if (isPlayingRef.current) {
          rig.turntableDisk.rotation.y += curDiskW * dt * 0.85;
          rig.walkerOrbit.rotation.y += curWalkW * dt * 0.85;
        }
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

  // Camera 3D vs 2D top-down switching
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    if (viewMode === '2d') {
      camera.position.set(0, 10.6, 0.01);
      controls.target.set(0, 0.25, 0);
    } else {
      camera.position.set(0, 4.9, 8.2);
      controls.target.set(0, 0.75, 0);
    }
    controls.update();
  }, [viewMode, resetSimNonce]);

  // Rebuild 3D apparatus on param/result change
  useEffect(() => {
    const root = dynamicRootRef.current;
    if (!root) return;

    disposeTree(root);
    root.clear();

    const rig: DynamicRig = {
      mode: params.mode,
      skaterRotor: null,
      skaterWeightL: null,
      skaterWeightR: null,
      skaterLArrow: null,
      skaterParams: {
        r0: params.skaterRadiusInitM,
        rf: params.skaterRadiusFinalM,
        iCore: params.skaterCoreInertiaKgM2,
        mEach: params.skaterMassEachKg,
        l0: result.skater.lInitKgM2S,
        tauExt: params.skaterExtTorqueNm,
        morphDur: params.skaterMorphDurationS,
      },
      clutchDisk1: null,
      clutchDisk2: null,
      clutchSlipRing: null,
      clutchParams: {
        w1: params.clutchOmega1RadS,
        w2: params.clutchOmega2RadS,
        wf: result.clutch.omegaFinalRadS,
        slipDur: params.clutchSlipDurationS,
      },
      dartMesh: null,
      rodGroup: null,
      pinImpulseArrow: null,
      dartParams: {
        support: params.rodSupport,
        v0: params.dartSpeedMs,
        vPost: result.dartRod.dartPostSpeedMs,
        omegaF: result.dartRod.omegaFinalRadS,
        rodCmV: result.dartRod.rodCmSpeedMs,
        rodLen: params.rodLengthM,
        impactD: result.dartRod.impactDistM,
        elasticity: params.collisionElasticity,
      },
      turntableDisk: null,
      walkerOrbit: null,
      turntableParams: {
        w0: params.turntableOmegaInitRadS,
        wf: result.turntable.omegaFinalRadS,
        walkerGroundOmega: result.turntable.walkerGroundSpeedFinalMs / Math.max(0.5, params.turntableRadiusM),
        rampDur: params.turntableDurationS,
      },
    };

    // -----------------------------------------------------------------------
    // MODE 1: Nonrigid Shape-Change Rotor
    // -----------------------------------------------------------------------
    if (params.mode === 'nonrigid_skater') {
      const s = result.skater;
      const cx = -0.65;

      // Pedestal bearing base
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.82, 0.24, 32),
        new THREE.MeshStandardMaterial({ color: 0x0f241d, roughness: 0.45, metalness: 0.55 }),
      );
      pedestal.position.set(cx, 0.12, 0);
      pedestal.receiveShadow = true;
      root.add(pedestal);

      // Rotating assembly
      const rotor = new THREE.Group();
      rotor.position.set(cx, 0.72, 0);

      const coreHub = buildStripedDisk(0.62, 0.36, 0x065f46, 0x34d399);
      rotor.add(coreHub);

      // Horizontal steel rail bar
      const rail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 4.9, 14),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.22 }),
      );
      rail.rotation.z = Math.PI / 2;
      rotor.add(rail);

      // Two symmetric golden sliding masses
      const wRadius = 0.24 + Math.min(0.14, params.skaterMassEachKg * 0.024);
      const weightMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xb45309,
        emissiveIntensity: 0.35,
        metalness: 0.78,
        roughness: 0.24,
      });
      const weightL = new THREE.Mesh(new THREE.CylinderGeometry(wRadius, wRadius, 0.42, 24), weightMat);
      weightL.position.set(-(0.45 + params.skaterRadiusInitM * 1.05), 0, 0);
      weightL.castShadow = true;
      rotor.add(weightL);

      const weightR = new THREE.Mesh(new THREE.CylinderGeometry(wRadius, wRadius, 0.42, 24), weightMat);
      weightR.position.set(0.45 + params.skaterRadiusInitM * 1.05, 0, 0);
      weightR.castShadow = true;
      rotor.add(weightR);

      root.add(rotor);
      rig.skaterRotor = rotor;
      rig.skaterWeightL = weightL;
      rig.skaterWeightR = weightR;

      if (params.showLVector) {
        const lArrow = buildAxisArrow(1.5, 0x34d399, s.lFinalKgM2S >= 0 ? 1 : -1);
        lArrow.position.set(cx, 0.92, 0);
        root.add(lArrow);
        rig.skaterLArrow = lArrow;
      }

      if (params.showSystemBoundary) {
        buildBoundaryCylinder(root, new THREE.Vector3(cx, 0.95, 0), 2.55, 1.85, s.isIsolated);
      }

      if (params.showLabels) {
        const lbl = createLabelSprite(
          s.isIsolated
            ? `L = ${s.lInitKgM2S.toFixed(1)} kg·m²/s (CONSTANT!) · ω: ${s.omegaInitRadS.toFixed(1)} → ${s.omegaFinalRadS.toFixed(1)} rad/s`
            : `τ_ext = ${params.skaterExtTorqueNm} N·m · L: ${s.lInitKgM2S.toFixed(1)} → ${s.lFinalKgM2S.toFixed(1)} kg·m²/s`,
          s.isIsolated ? '#34d399' : '#fb7185',
        );
        lbl.position.set(cx, 2.55, 0);
        root.add(lbl);
      }

      // Live comparison bars on right bench: L vs ω vs K_rot
      buildBarPedestal(root, new THREE.Vector3(2.85, 0, -1.2), s.lFinalKgM2S, Math.max(25, Math.abs(s.lInitKgM2S) * 1.4), 0x10b981, '#34d399', `L_f: ${s.lFinalKgM2S.toFixed(1)}`, params.showLabels);
      buildBarPedestal(root, new THREE.Vector3(2.85, 0, 0.0), s.omegaFinalRadS, Math.max(12, Math.abs(s.omegaFinalRadS) * 1.2), 0x38bdf8, '#7dd3fc', `ω_f: ${s.omegaFinalRadS.toFixed(1)}`, params.showLabels);
      buildBarPedestal(root, new THREE.Vector3(2.85, 0, 1.2), s.kFinalJ, Math.max(80, s.kFinalJ * 1.15), 0xf59e0b, '#fbbf24', `K_f: ${s.kFinalJ.toFixed(0)}J`, params.showLabels);
    }

    // -----------------------------------------------------------------------
    // MODE 2: Coaxial Clutch Disks Drop
    // -----------------------------------------------------------------------
    if (params.mode === 'clutch_disks') {
      const c = result.clutch;
      const cx = -0.35;

      // Central vertical spindle
      const spindle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 2.6, 20),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.2 }),
      );
      spindle.position.set(cx, 1.3, 0);
      root.add(spindle);

      const r1 = 1.1 + Math.min(0.75, params.clutchI1KgM2 * 0.09);
      const r2 = 0.95 + Math.min(0.7, params.clutchI2KgM2 * 0.09);

      const disk1 = buildStripedDisk(r1, 0.34, 0x065f46, 0x34d399);
      disk1.position.set(cx, 0.36, 0);
      root.add(disk1);
      rig.clutchDisk1 = disk1;

      const disk2 = buildStripedDisk(r2, 0.34, 0xb45309, 0xfbbf24);
      disk2.position.set(cx, 1.45, 0);
      root.add(disk2);
      rig.clutchDisk2 = disk2;

      // Friction slip spark ring between disks
      const slipRing = new THREE.Mesh(
        new THREE.TorusGeometry(Math.min(r1, r2) * 0.88, 0.04, 12, 36),
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0 }),
      );
      slipRing.rotation.x = Math.PI / 2;
      slipRing.position.set(cx, 0.56, 0);
      root.add(slipRing);
      rig.clutchSlipRing = slipRing;

      if (params.showSystemBoundary) {
        if (params.clutchSelectedSystem === 'both_disks') {
          buildBoundaryCylinder(root, new THREE.Vector3(cx, 1.0, 0), Math.max(r1, r2) + 0.35, 1.95, true);
        } else if (params.clutchSelectedSystem === 'disk1_only') {
          buildBoundaryCylinder(root, new THREE.Vector3(cx, 0.36, 0), r1 + 0.25, 0.6, c.selectedIsConserved);
        } else {
          buildBoundaryCylinder(root, new THREE.Vector3(cx, 1.1, 0), r2 + 0.25, 0.95, c.selectedIsConserved);
        }
      }

      if (params.showLVector && Math.abs(c.lSysFinalKgM2S) > 0.1) {
        const lVec = buildAxisArrow(1.4, 0x34d399, c.lSysFinalKgM2S >= 0 ? 1 : -1);
        lVec.position.set(cx, 2.0, 0);
        root.add(lVec);
      }

      if (params.showLabels) {
        const topLbl = createLabelSprite(
          `J₂→₁ = ${formatSigned(c.impulseOn1Nms, 1)} N·m·s  ≡  −J₁→₂ (${formatSigned(c.impulseOn2Nms, 1)}) · ω_f = ${formatSigned(c.omegaFinalRadS, 2)} rad/s`,
          c.selectedIsConserved ? '#34d399' : '#fb7185',
        );
        topLbl.position.set(cx, 2.7, 0);
        root.add(topLbl);
      }

      const maxL = Math.max(12, Math.abs(c.l1InitKgM2S), Math.abs(c.l2InitKgM2S), Math.abs(c.lSysInitKgM2S));
      buildBarPedestal(root, new THREE.Vector3(2.9, 0, -1.2), c.l1FinalKgM2S, maxL, 0x10b981, '#34d399', `L₁,f: ${c.l1FinalKgM2S.toFixed(1)}`, params.showLabels);
      buildBarPedestal(root, new THREE.Vector3(2.9, 0, 0.0), c.l2FinalKgM2S, maxL, 0xf59e0b, '#fbbf24', `L₂,f: ${c.l2FinalKgM2S.toFixed(1)}`, params.showLabels);
      buildBarPedestal(root, new THREE.Vector3(2.9, 0, 1.2), c.lSysFinalKgM2S, maxL, 0x38bdf8, '#7dd3fc', `L_sys: ${c.lSysFinalKgM2S.toFixed(1)}`, params.showLabels);
    }

    // -----------------------------------------------------------------------
    // MODE 3: Dart–Rod Rotational Collision
    // -----------------------------------------------------------------------
    if (params.mode === 'dart_rod_collision') {
      const dr = result.dartRod;
      const rodLen = params.rodLengthM;

      // Dashed aim line at impact offset d
      const zImpact = -rodLen / 2 + dr.impactDistM;
      const aimGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-3.6, 0.32, zImpact),
        new THREE.Vector3(0, 0.32, zImpact),
      ]);
      const aimLine = new THREE.Line(
        aimGeo,
        new THREE.LineDashedMaterial({ color: 0xfbbf24, dashSize: 0.16, gapSize: 0.1 }),
      );
      aimLine.computeLineDistances();
      root.add(aimLine);

      // Rod Group (pivoted at local origin if pinned_end, else centered at CM)
      const rodGroup = new THREE.Group();
      const rodMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.18, rodLen),
        new THREE.MeshStandardMaterial({ color: 0x059669, emissive: 0x064e3b, emissiveIntensity: 0.3, roughness: 0.32, metalness: 0.55 }),
      );
      if (params.rodSupport === 'pinned_end') {
        rodMesh.position.z = rodLen / 2;
        rodGroup.position.set(0, 0.32, -rodLen / 2);

        // Glowing brass pivot hinge pin at O
        const pin = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.12, 0.52, 20),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xd97706, emissiveIntensity: 0.55, metalness: 0.85, roughness: 0.2 }),
        );
        pin.position.set(0, 0.26, -rodLen / 2);
        root.add(pin);

        // Sweet-spot percussion ring at d = 2/3 L
        const sweetMarker = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.21, 0.07),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.7 }),
        );
        sweetMarker.position.z = dr.percussionDistM;
        rodGroup.add(sweetMarker);

        // Pivot reaction impulse arrow J_pin (vanishes at d = 2/3 L!)
        if (Math.abs(dr.pivotLinearImpulseNs) > 0.08) {
          const pinArrow = buildAxisArrow(Math.min(1.6, Math.abs(dr.pivotLinearImpulseNs) * 0.22), 0xf43f5e, 1);
          pinArrow.rotation.z = dr.pivotLinearImpulseNs >= 0 ? -Math.PI / 2 : Math.PI / 2;
          pinArrow.position.set(0, 0.38, -rodLen / 2);
          root.add(pinArrow);
          rig.pinImpulseArrow = pinArrow;
        }
      } else {
        rodGroup.position.set(0, 0.32, 0);
      }
      rodMesh.castShadow = true;
      rodGroup.add(rodMesh);
      root.add(rodGroup);
      rig.rodGroup = rodGroup;

      // Dart projectile mesh
      const dartGroup = new THREE.Group();
      const dartBody = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.46, 16),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.65, metalness: 0.6, roughness: 0.25 }),
      );
      dartBody.rotation.z = -Math.PI / 2;
      dartGroup.add(dartBody);
      dartGroup.position.set(-3.4, 0.32, zImpact);
      root.add(dartGroup);
      rig.dartMesh = dartGroup;

      if (params.showLabels) {
        const topLbl = createLabelSprite(
          params.rodSupport === 'pinned_end'
            ? dr.isPercussionSweetSpot
              ? `CENTER OF PERCUSSION (d = ⅔L)! J_pin ≈ 0 · ω_f = ${dr.omegaFinalRadS.toFixed(2)} rad/s`
              : `Pinned Pivot O: L Conserved (${dr.lFinalAboutPivotKgM2S.toFixed(1)}) · J_pin = ${formatSigned(dr.pivotLinearImpulseNs, 2)} N·s`
            : `Free Table: BOTH p & L_cm Conserved! v_cm = ${dr.rodCmSpeedMs.toFixed(2)} m/s, ω_f = ${formatSigned(dr.omegaFinalRadS, 2)}`,
          params.rodSupport === 'free_table' || dr.isPercussionSweetSpot ? '#34d399' : '#fbbf24',
        );
        topLbl.position.set(0, 2.05, 0);
        root.add(topLbl);
      }
    }

    // -----------------------------------------------------------------------
    // MODE 4: Turntable + Walker Recoil & System Boundary Lab
    // -----------------------------------------------------------------------
    if (params.mode === 'system_boundary_torque') {
      const tt = result.turntable;
      const cx = -0.35;
      const rVis = 1.55 + (params.turntableRadiusM - 1.2) * 0.45;

      // Ground spindle base
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.62, 0.22, 24),
        new THREE.MeshStandardMaterial({ color: 0x0f241d, roughness: 0.5, metalness: 0.5 }),
      );
      base.position.set(cx, 0.11, 0);
      root.add(base);

      // Merry-go-round disk
      const disk = buildStripedDisk(rVis, 0.22, 0x065f46, 0x34d399);
      disk.position.set(cx, 0.34, 0);
      root.add(disk);
      rig.turntableDisk = disk;

      // Walker figure orbiting along rim
      const walkerOrbit = new THREE.Group();
      walkerOrbit.position.set(cx, 0.46, 0);

      const walkerBody = new THREE.Group();
      walkerBody.position.set(rVis - 0.2, 0, 0);
      const torso = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.16, 0.44, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45, roughness: 0.3 }),
      );
      torso.position.y = 0.42;
      torso.castShadow = true;
      walkerBody.add(torso);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 }),
      );
      head.position.y = 0.85;
      walkerBody.add(head);

      walkerOrbit.add(walkerBody);
      root.add(walkerOrbit);
      rig.walkerOrbit = walkerOrbit;

      // External ground brake caliper when τ_ext != 0
      if (!tt.isEnvironmentIsolated) {
        const brake = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.44, 0.48),
          new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.75 }),
        );
        brake.position.set(cx + rVis + 0.18, 0.34, 0);
        root.add(brake);
      }

      if (params.showSystemBoundary) {
        if (params.turntableBoundary === 'disk_and_walker') {
          buildBoundaryCylinder(root, new THREE.Vector3(cx, 0.88, 0), rVis + 0.24, 1.55, tt.selectedIsConserved);
        } else if (params.turntableBoundary === 'disk_only') {
          buildBoundaryCylinder(root, new THREE.Vector3(cx, 0.34, 0), rVis + 0.15, 0.38, tt.selectedIsConserved);
        } else {
          buildBoundaryCylinder(root, new THREE.Vector3(cx, 0.96, 0), rVis + 0.12, 0.9, tt.selectedIsConserved);
        }
      }

      if (params.showLVector && Math.abs(tt.lSysFinalKgM2S) > 0.5) {
        const lArrow = buildAxisArrow(1.4, tt.isEnvironmentIsolated ? 0x34d399 : 0xf43f5e, tt.lSysFinalKgM2S >= 0 ? 1 : -1);
        lArrow.position.set(cx, 0.6, 0);
        root.add(lArrow);
      }

      if (params.showLabels) {
        const topLbl = createLabelSprite(
          `Boundary: ${params.turntableBoundary.replace(/_/g, ' ')} · ΔL = ${formatSigned(tt.selectedDeltaLKgM2S, 1)} kg·m²/s · ω_disk = ${formatSigned(tt.omegaFinalRadS, 2)} rad/s`,
          tt.selectedIsConserved ? '#34d399' : '#fb7185',
        );
        topLbl.position.set(cx, 2.35, 0);
        root.add(topLbl);
      }
    }

    rigRef.current = rig;
  }, [params, result]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D Conservation of Angular Momentum Viewport"
    />
  );
}
