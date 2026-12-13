'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  evaluateShm75AtTime,
  type Shm75ComputedState,
  type Shm75Params,
} from '@/lib/physics/shm-7-5';

export interface Shm75ViewportProps {
  params: Shm75Params;
  result: Shm75ComputedState;
  viewMode: '3d' | '2d';
  resetSimNonce: number;
  simTimeRef: React.MutableRefObject<number>;
}

function createLabelSprite(
  text: string,
  accentColor = '#34d399',
  bgHex = 'rgba(4, 16, 13, 0.94)',
  scaleH = 0.25,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const fontSize = 26;
  const padX = 18;
  let width = 200;
  const height = 52;
  if (ctx) {
    ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
    width = Math.max(92, Math.ceil(ctx.measureText(text).width + padX * 2));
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

function disposeGroup(group: THREE.Group): void {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      obj.geometry.dispose();
      const mat = obj.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => m.dispose());
      } else if (mat) {
        mat.dispose();
      }
    } else if (obj instanceof THREE.Sprite) {
      if (obj.material.map) obj.material.map.dispose();
      obj.material.dispose();
    }
  });
  group.clear();
}

function setArrow(
  arrow: THREE.ArrowHelper | null,
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  visible: boolean,
): void {
  if (!arrow) return;
  if (!visible || length < 0.04 || dir.lengthSq() < 1e-8) {
    arrow.visible = false;
    return;
  }
  arrow.visible = true;
  arrow.position.copy(origin);
  arrow.setDirection(dir.clone().normalize());
  const clamped = Math.min(2.2, Math.max(0.14, length));
  arrow.setLength(clamped, Math.min(0.24, clamped * 0.32), Math.min(0.14, clamped * 0.2));
}

interface PendulumRig {
  // Primary physical pendulum pivot
  mainPivot: THREE.Group | null;
  // Equivalent simple pendulum pivot (Mode 1) or Simple pendulum race partner (Mode 2)
  partnerPivot: THREE.Group | null;
  // Small-angle SHM ghost pivot
  ghostPivot: THREE.Group | null;
  // Torsion rotor group & twist indicator segments
  torsionRotorGroup: THREE.Group | null;
  torsionWireTwist: THREE.Mesh | null;
  torsionTorqueArrow: THREE.ArrowHelper | null;
  // Center-of-mass local Y offset below pivot (positive distance d_vis)
  cmDistVis: number;
  pivotWorldPos: THREE.Vector3;
  // Live vectors for Mode 1
  gravityArrow: THREE.ArrowHelper | null;
  restoringTangArrow: THREE.ArrowHelper | null;
  leverArmLine: THREE.Line | null;
}

export function Shm75Viewport({
  params,
  result,
  viewMode,
  resetSimNonce,
  simTimeRef,
}: Shm75ViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const paramsRef = useRef<Shm75Params>(params);
  const resultRef = useRef<Shm75ComputedState>(result);
  const dynamicGroupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const rigRef = useRef<PendulumRig>({
    mainPivot: null,
    partnerPivot: null,
    ghostPivot: null,
    torsionRotorGroup: null,
    torsionWireTwist: null,
    torsionTorqueArrow: null,
    cmDistVis: 1.0,
    pivotWorldPos: new THREE.Vector3(0, 2.75, 0),
    gravityArrow: null,
    restoringTangArrow: null,
    leverArmLine: null,
  });

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  const applyCamera = (mode: Shm75Params['mode'], vm: '3d' | '2d', expProto: Shm75Params['experimentProtocol']) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;

    const isTorsionView =
      mode === 'torsion_pendulum' ||
      (mode === 'experimental_lab' && expProto === 'measure_k_torsion');

    if (isTorsionView) {
      if (vm === '2d') {
        // Top-down horizontal plane view for torsion oscillations!
        cam.position.set(0, 7.6, 0.01);
        ctrl.target.set(0, 0.6, 0);
      } else {
        cam.position.set(3.4, 3.8, 5.4);
        ctrl.target.set(0, 0.9, 0);
      }
    } else if (vm === '2d') {
      cam.position.set(0, 1.3, 9.2);
      ctrl.target.set(0, 1.15, 0);
    } else if (mode === 'simple_vs_physical') {
      cam.position.set(1.6, 2.1, 9.2);
      ctrl.target.set(0, 1.25, 0);
    } else {
      cam.position.set(2.3, 2.2, 8.2);
      ctrl.target.set(0, 1.2, 0);
    }
    ctrl.update();
  };

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030a09);
    scene.fog = new THREE.FogExp2(0x030a09, 0.02);

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      120,
    );
    camera.position.set(2.3, 2.2, 8.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.48;

    const controls = new OrbitControls(camera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 1.2, 0);
    controls.maxDistance = 24;
    controls.minDistance = 3.2;
    controlsRef.current = controls;

    scene.add(new THREE.AmbientLight(0xd1fae5, 0.5));
    const keyLight = new THREE.DirectionalLight(0xecfdf5, 1.38);
    keyLight.position.set(6, 10, 8);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x34d399, 0.65);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);
    const warmLight = new THREE.PointLight(0xf59e0b, 0.42, 22);
    warmLight.position.set(4, 3, 5);
    scene.add(warmLight);

    const grid = new THREE.GridHelper(24, 24, 0x10b981, 0x0b2921);
    grid.position.y = -1.2;
    scene.add(grid);

    const dynamicGroup = new THREE.Group();
    scene.add(dynamicGroup);
    dynamicGroupRef.current = dynamicGroup;

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(container.clientHeight, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    let lastTs = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      const p = paramsRef.current;
      const res = resultRef.current;
      const rig = rigRef.current;

      if (p.isPlaying) {
        simTimeRef.current += dt * p.simSpeed;
      }

      const inst = evaluateShm75AtTime(p, res, simTimeRef.current);
      const isTorsion =
        p.mode === 'torsion_pendulum' ||
        (p.mode === 'experimental_lab' && p.experimentProtocol === 'measure_k_torsion');

      if (isTorsion) {
        if (rig.torsionRotorGroup) {
          rig.torsionRotorGroup.rotation.y = inst.thetaExactRad;
        }
        if (rig.torsionWireTwist) {
          rig.torsionWireTwist.rotation.y = inst.thetaExactRad * 0.5;
        }
        if (rig.torsionTorqueArrow) {
          const rArrow = 1.45;
          const th = inst.thetaExactRad;
          // Place tangential restoring torque arrow at the rotor's radial pointer tip
          const tip = new THREE.Vector3(Math.sin(th) * rArrow, 0.65, Math.cos(th) * rArrow);
          // Positive rotation around Y turns +Z toward +X, so +tangent is (cos th, 0, -sin th)
          const tangSign = inst.torqueNM >= 0 ? 1 : -1;
          const tangDir = new THREE.Vector3(Math.cos(th) * tangSign, 0, -Math.sin(th) * tangSign);
          setArrow(
            rig.torsionTorqueArrow,
            tip,
            tangDir,
            Math.abs(inst.torqueNM) * 0.55,
            p.showTorqueVectors && Math.abs(inst.torqueNM) > 0.04,
          );
        }
      } else {
        // Gravity pendulum modes (Mode 1, Mode 2, Mode 4 simple/physical)
        if (rig.mainPivot) {
          rig.mainPivot.rotation.z = inst.thetaExactRad;
        }
        if (rig.partnerPivot) {
          if (p.mode === 'simple_vs_physical') {
            rig.partnerPivot.rotation.z = inst.compareThetaRad;
          } else {
            rig.partnerPivot.visible = p.showEquivalentSimple;
            rig.partnerPivot.rotation.z = inst.thetaExactRad;
          }
        }
        if (rig.ghostPivot) {
          rig.ghostPivot.visible = p.showSmallAngleGhost;
          rig.ghostPivot.rotation.z = inst.thetaShmRad;
        }

        // Update Gravity F_g, Lever Arm d sin(theta), and Restoring Tangential Force at CM
        if (rig.gravityArrow || rig.restoringTangArrow || rig.leverArmLine) {
          const th = inst.thetaExactRad;
          const pv = rig.pivotWorldPos;
          const cmWorld = new THREE.Vector3(
            pv.x + Math.sin(th) * rig.cmDistVis,
            pv.y - Math.cos(th) * rig.cmDistVis,
            pv.z + 0.16,
          );
          setArrow(
            rig.gravityArrow,
            cmWorld,
            new THREE.Vector3(0, -1, 0),
            1.15,
            p.showTorqueVectors,
          );

          // Restoring tangential force component: -mg sin(theta) along tangent (cos th, sin th, 0)
          const fTangSign = -Math.sin(th) >= 0 ? 1 : -1;
          const tangDir = new THREE.Vector3(Math.cos(th) * fTangSign, Math.sin(th) * fTangSign, 0);
          setArrow(
            rig.restoringTangArrow,
            cmWorld,
            tangDir,
            Math.abs(Math.sin(th)) * 1.45,
            p.showTorqueVectors && Math.abs(Math.sin(th)) > 0.03,
          );

          if (rig.leverArmLine) {
            rig.leverArmLine.visible = p.showTorqueVectors && Math.abs(Math.sin(th)) > 0.03;
            const posAttr = rig.leverArmLine.geometry.attributes.position as THREE.BufferAttribute;
            posAttr.setXYZ(0, pv.x, cmWorld.y, pv.z + 0.14);
            posAttr.setXYZ(1, cmWorld.x, cmWorld.y, pv.z + 0.14);
            posAttr.needsUpdate = true;
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      disposeGroup(dynamicGroup);
      unregisterSceneCamera();
      controls.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [simTimeRef]);

  useEffect(() => {
    applyCamera(params.mode, viewMode, params.experimentProtocol);
  }, [viewMode, params.mode, params.experimentProtocol, resetSimNonce]);

  // Rebuild 3D Apparatus whenever structural mode / body / pivot changes
  useEffect(() => {
    const group = dynamicGroupRef.current;
    if (!group) return;
    disposeGroup(group);

    const rig: PendulumRig = {
      mainPivot: null,
      partnerPivot: null,
      ghostPivot: null,
      torsionRotorGroup: null,
      torsionWireTwist: null,
      torsionTorqueArrow: null,
      cmDistVis: 1.0,
      pivotWorldPos: new THREE.Vector3(0, 2.75, 0),
      gravityArrow: null,
      restoringTangArrow: null,
      leverArmLine: null,
    };
    rigRef.current = rig;

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x13382e, metalness: 0.62, roughness: 0.34 });
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.34,
      metalness: 0.42,
      roughness: 0.24,
    });
    const ghostMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.38,
      transparent: true,
      opacity: 0.32,
      roughness: 0.2,
    });
    const pinMat = new THREE.MeshStandardMaterial({ color: 0xecfdf5, metalness: 0.88, roughness: 0.16 });
    const cmMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.55,
      metalness: 0.4,
      roughness: 0.2,
    });

    const isTorsion =
      params.mode === 'torsion_pendulum' ||
      (params.mode === 'experimental_lab' && params.experimentProtocol === 'measure_k_torsion');

    // -----------------------------------------------------------------------
    // TORSION PENDULUM RIG (Mode 3 & Mode 4 Torsion Protocol — EK 7.5.A.4)
    // -----------------------------------------------------------------------
    if (isTorsion) {
      // Overhead steel frame & clamp
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 0.45), frameMat);
      topBar.position.set(0, 3.05, 0);
      group.add(topBar);
      for (const sx of [-1.5, 1.5]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.25, 14), frameMat);
        leg.position.set(sx, 0.92, -0.5);
        group.add(leg);
      }

      // Vertical torsion suspension wire
      const wireLen = 2.35;
      const wire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, wireLen, 16),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.15 }),
      );
      wire.position.set(0, 3.0 - wireLen * 0.5, 0);
      group.add(wire);

      // Visual helical twist stripe wrapping around wire
      const twistPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 48; i++) {
        const u = i / 48;
        const ang = u * Math.PI * 8;
        twistPts.push(new THREE.Vector3(Math.cos(ang) * 0.055, 2.95 - u * (wireLen - 0.1), Math.sin(ang) * 0.055));
      }
      const twistTube = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(twistPts), 64, 0.014, 6, false),
        new THREE.MeshBasicMaterial({ color: 0x34d399 }),
      );
      group.add(twistTube);
      rig.torsionWireTwist = twistTube;

      // Calibrated horizontal protractor dial beneath rotor
      const dialRing = new THREE.Mesh(
        new THREE.RingGeometry(1.52, 1.65, 64),
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.45, side: THREE.DoubleSide }),
      );
      dialRing.rotation.x = -Math.PI / 2;
      dialRing.position.set(0, 0.52, 0);
      group.add(dialRing);

      // Equilibrium 0° reference line on dial (+Z forward)
      group.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0.53, 0),
            new THREE.Vector3(0, 0.53, 1.85),
          ]),
          new THREE.LineDashedMaterial({ color: 0x34d399, dashSize: 0.12, gapSize: 0.08 }),
        ),
      );

      const zeroLbl = createLabelSprite('Δθ = 0° (τ = 0)', '#34d399', 'rgba(4,16,13,0.95)', 0.22);
      zeroLbl.position.set(0, 0.55, 2.15);
      group.add(zeroLbl);

      // Rotating horizontal rotor group (centered at CM on wire axis!)
      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(0, 0.65, 0);
      const rVis = 0.8 + (params.rotorRadiusM / 0.8) * 0.65;

      if (params.torsionRotor === 'solid_disk') {
        const disk = new THREE.Mesh(new THREE.CylinderGeometry(rVis, rVis, 0.16, 48), bodyMat);
        rotorGroup.add(disk);
      } else if (params.torsionRotor === 'thin_hoop') {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(rVis, 0.085, 16, 48), bodyMat);
        hoop.rotation.x = Math.PI / 2;
        rotorGroup.add(hoop);
        // Light cross-spokes to attach wire to CM
        for (const rotY of [0, Math.PI / 2]) {
          const spoke = new THREE.Mesh(new THREE.BoxGeometry(rVis * 2, 0.04, 0.04), pinMat);
          spoke.rotation.y = rotY;
          rotorGroup.add(spoke);
        }
      } else {
        // Uniform horizontal bar of length 2*rVis
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, rVis * 2.1), bodyMat);
        rotorGroup.add(bar);
      }

      // Bright radial pointer stripe along +Z on top of rotor to make Δθ crystal clear
      const pointer = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.03, rVis * 0.96),
        new THREE.MeshBasicMaterial({ color: 0xfef08a }),
      );
      pointer.position.set(0, 0.1, rVis * 0.48);
      rotorGroup.add(pointer);

      // Optional symmetric rim masses (+2 m_add r^2)
      if (params.addedRimMassKg > 0.05) {
        const rAddVis = params.addedRimRadiusFrac * rVis;
        const mRadius = 0.12 + (params.addedRimMassKg / 2.0) * 0.09;
        for (const sgn of [-1, 1]) {
          const weight = new THREE.Mesh(new THREE.CylinderGeometry(mRadius, mRadius, 0.28, 20), cmMat);
          weight.position.set(sgn * rAddVis, 0.16, 0);
          rotorGroup.add(weight);
        }
      }

      group.add(rotorGroup);
      rig.torsionRotorGroup = rotorGroup;

      const wireLbl = createLabelSprite(
        `Torsion Wire (k = ${params.torsionConstantK.toFixed(1)} N·m/rad)`,
        '#38bdf8',
        'rgba(4,16,13,0.95)',
        0.23,
      );
      wireLbl.position.set(1.55, 2.05, 0);
      group.add(wireLbl);

      rig.torsionTorqueArrow = new THREE.ArrowHelper(
        new THREE.Vector3(-1, 0, 0),
        new THREE.Vector3(0, 0.65, 1.45),
        1,
        0xfb7185,
      );
      group.add(rig.torsionTorqueArrow);
      return;
    }

    // -----------------------------------------------------------------------
    // MODE 2: SIDE-BY-SIDE SIMPLE VS PHYSICAL PENDULUM RACE
    // -----------------------------------------------------------------------
    if (params.mode === 'simple_vs_physical') {
      const pivotY = 3.0;
      const lenVis = 1.65 + (params.compareLengthM / 2.4) * 1.4;

      const gantry = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.16, 0.45), frameMat);
      gantry.position.set(0, pivotY + 0.08, 0);
      group.add(gantry);

      // Left: Simple Pendulum (point mass at distance ℓ)
      const simplePivot = new THREE.Group();
      simplePivot.position.set(-1.65, pivotY, 0);
      const sPin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.45, 16), pinMat);
      sPin.rotation.x = Math.PI / 2;
      simplePivot.add(sPin);
      const stringMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, lenVis, 10),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }),
      );
      stringMesh.position.y = -lenVis * 0.5;
      simplePivot.add(stringMesh);
      const bob = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 24, 20),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.42,
          metalness: 0.55,
          roughness: 0.2,
        }),
      );
      bob.position.y = -lenVis;
      simplePivot.add(bob);
      group.add(simplePivot);
      rig.partnerPivot = simplePivot;

      const leftLbl = createLabelSprite(
        `Simple (ℓ = ${params.compareLengthM.toFixed(1)}m · T = ${result.compare.simplePeriodShmSec.toFixed(2)}s)`,
        '#38bdf8',
        'rgba(4,16,13,0.95)',
        0.22,
      );
      leftLbl.position.set(-1.65, pivotY + 0.52, 0);
      group.add(leftLbl);

      // Right: Physical Pendulum of identical total span L = ℓ
      const physPivot = new THREE.Group();
      physPivot.position.set(1.65, pivotY, 0);
      const pPin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.45, 16), pinMat);
      pPin.rotation.x = Math.PI / 2;
      physPivot.add(pPin);

      if (params.compareBody === 'end_rod') {
        const rod = new THREE.Mesh(new THREE.BoxGeometry(0.18, lenVis, 0.14), bodyMat);
        rod.position.y = -lenVis * 0.5;
        physPivot.add(rod);
        const cmDot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 14), cmMat);
        cmDot.position.set(0, -lenVis * 0.5, 0.1);
        physPivot.add(cmDot);
      } else if (params.compareBody === 'rim_hoop') {
        const rVis = lenVis * 0.5;
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(rVis, 0.075, 16, 48), bodyMat);
        hoop.position.y = -rVis;
        physPivot.add(hoop);
        const cmDot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 14), cmMat);
        cmDot.position.set(0, -rVis, 0.05);
        physPivot.add(cmDot);
      } else {
        const rVis = lenVis * 0.5;
        const disk = new THREE.Mesh(new THREE.CylinderGeometry(rVis, rVis, 0.12, 42), bodyMat);
        disk.rotation.x = Math.PI / 2;
        disk.position.y = -rVis;
        physPivot.add(disk);
        const cmDot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 14), cmMat);
        cmDot.position.set(0, -rVis, 0.09);
        physPivot.add(cmDot);
      }
      group.add(physPivot);
      rig.mainPivot = physPivot;

      const rightLbl = createLabelSprite(
        `${result.compare.physicalLabel.split(' ')[0]} (ℓ_eq=${result.compare.physicalEqLengthM.toFixed(2)}m · T=${result.compare.physicalPeriodShmSec.toFixed(2)}s)`,
        '#34d399',
        'rgba(4,16,13,0.95)',
        0.22,
      );
      rightLbl.position.set(1.65, pivotY + 0.52, 0);
      group.add(rightLbl);

      // Dashed vertical plumb lines under both pivots
      for (const px of [-1.65, 1.65]) {
        const plumb = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(px, pivotY, -0.15),
            new THREE.Vector3(px, pivotY - lenVis - 0.35, -0.15),
          ]),
          new THREE.LineDashedMaterial({ color: 0x334155, dashSize: 0.12, gapSize: 0.1 }),
        );
        plumb.computeLineDistances();
        group.add(plumb);
      }
      return;
    }

    // -----------------------------------------------------------------------
    // MODE 1 (Physical Pendulum Lab) & MODE 4 (Gravity Experiment Lab)
    // -----------------------------------------------------------------------
    const pivotY = 2.75;
    const visPerMeter = 1.65;
    const dVis = result.physical.pivotDistDM * visPerMeter;
    rig.cmDistVis = dVis;
    rig.pivotWorldPos.set(0, pivotY, 0);

    // Overhead gantry bar
    const gantry = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 0.45), frameMat);
    gantry.position.set(0, pivotY + 0.14, -0.2);
    group.add(gantry);

    // Fixed Pivot Pin (glowing white-emerald axle)
    const pivotPin = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.65, 18), pinMat);
    pivotPin.rotation.x = Math.PI / 2;
    pivotPin.position.set(0, pivotY, 0);
    group.add(pivotPin);

    // Equilibrium plumb line
    const plumb = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, pivotY, -0.15),
        new THREE.Vector3(0, pivotY - 3.6, -0.15),
      ]),
      new THREE.LineDashedMaterial({ color: 0x34d399, dashSize: 0.12, gapSize: 0.1 }),
    );
    plumb.computeLineDistances();
    group.add(plumb);

    // Main Rigid Body Group oscillating about fixed pivot (0, pivotY, 0)
    const mainPivot = new THREE.Group();
    mainPivot.position.set(0, pivotY, 0);

    if (params.mode === 'experimental_lab' && params.experimentProtocol === 'measure_g_simple') {
      // Simple pendulum visualization for Measure g experiment
      const sLen = 2.4;
      rig.cmDistVis = sLen;
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, sLen, 10), pinMat);
      rod.position.y = -sLen * 0.5;
      mainPivot.add(rod);
      const bob = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 20), bodyMat);
      bob.position.y = -sLen;
      mainPivot.add(bob);
    } else if (params.bodyShape === 'uniform_rod') {
      const rodLenVis = params.bodySizeM * visPerMeter;
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.2, rodLenVis, 0.14), bodyMat);
      // Center of mass is at y = -dVis below the pivot!
      rod.position.y = -dVis;
      mainPivot.add(rod);
    } else if (params.bodyShape === 'solid_disk') {
      const rVis = result.physical.maxPivotM * visPerMeter;
      const disk = new THREE.Mesh(new THREE.CylinderGeometry(rVis, rVis, 0.14, 48), bodyMat);
      disk.rotation.x = Math.PI / 2;
      disk.position.y = -dVis;
      mainPivot.add(disk);
    } else if (params.bodyShape === 'thin_hoop') {
      const rVis = result.physical.maxPivotM * visPerMeter;
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(rVis, 0.075, 16, 48), bodyMat);
      hoop.position.y = -dVis;
      mainPivot.add(hoop);
      // Mount strut connecting pivot pin to rim if d < R
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.05, rVis * 2, 0.04), pinMat);
      strut.position.y = -dVis;
      mainPivot.add(strut);
    } else {
      const rVis = result.physical.maxPivotM * visPerMeter;
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(rVis, 32, 24), bodyMat);
      sphere.position.y = -dVis;
      mainPivot.add(sphere);
    }

    // Center of Mass Marker (glowing amber sphere at y = -dVis)
    if (params.showCenterOfMass) {
      const cmDot = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 16), cmMat);
      cmDot.position.set(0, -dVis, 0.14);
      mainPivot.add(cmDot);
    }

    group.add(mainPivot);
    rig.mainPivot = mainPivot;

    // Translucent Equivalent Simple Pendulum (length ℓ_eq = I/(md)) swinging in lockstep right behind (-0.55 Z)
    const eqLenVis = Math.min(3.8, result.physical.eqSimpleLengthM * visPerMeter);
    const eqPivot = new THREE.Group();
    eqPivot.position.set(0, pivotY, -0.55);
    const eqCord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, eqLenVis, 8), ghostMat);
    eqCord.position.y = -eqLenVis * 0.5;
    eqPivot.add(eqCord);
    const eqBob = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), ghostMat);
    eqBob.position.y = -eqLenVis;
    eqPivot.add(eqBob);
    group.add(eqPivot);
    rig.partnerPivot = eqPivot;

    // Small-angle SHM Ghost Rod right behind (-0.95 Z) to visualize large-angle lag
    const ghostPivot = new THREE.Group();
    ghostPivot.position.set(0, pivotY, -0.95);
    const gRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, Math.min(3.5, eqLenVis), 8),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.35 }),
    );
    gRod.position.y = -Math.min(3.5, eqLenVis) * 0.5;
    ghostPivot.add(gRod);
    group.add(ghostPivot);
    rig.ghostPivot = ghostPivot;

    // Labels
    const pivotLbl = createLabelSprite(
      `Pivot (d = ${result.physical.pivotDistDM.toFixed(2)} m · ℓ_eq = ${result.physical.eqSimpleLengthM.toFixed(2)} m)`,
      '#34d399',
      'rgba(4,16,13,0.95)',
      0.22,
    );
    pivotLbl.position.set(0, pivotY + 0.55, 0);
    group.add(pivotLbl);

    // Live Force & Lever Arm Overlays (Gravity F_g, Tangential Restoring Force, Lever Arm d sinθ)
    rig.gravityArrow = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), 1, 0xfbbf24);
    rig.restoringTangArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 1, 0xfb7185);
    const leverGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    rig.leverArmLine = new THREE.Line(
      leverGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8 }),
    );
    group.add(rig.gravityArrow, rig.restoringTangArrow, rig.leverArmLine);
  }, [
    params.mode,
    params.bodyShape,
    params.bodySizeM,
    params.pivotFracOfMax,
    params.compareLengthM,
    params.compareBody,
    params.torsionRotor,
    params.torsionConstantK,
    params.rotorRadiusM,
    params.addedRimMassKg,
    params.addedRimRadiusFrac,
    params.experimentProtocol,
    params.showCenterOfMass,
    result.physical.pivotDistDM,
    result.physical.eqSimpleLengthM,
    result.physical.maxPivotM,
    result.compare.physicalLabel,
    result.compare.physicalEqLengthM,
    result.compare.physicalPeriodShmSec,
    result.compare.simplePeriodShmSec,
    resetSimNonce,
  ]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      aria-label="Topic 7.5 Simple and Physical Pendulums 3D Viewport"
    />
  );
}
