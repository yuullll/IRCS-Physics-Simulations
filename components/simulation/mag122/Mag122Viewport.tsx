'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  HALL_MATERIALS,
  PARTICLE_SPECIES,
  type Mag122ComputedState,
  type Mag122Params,
} from '@/lib/physics/mag-12-2';

export interface Mag122ViewportProps {
  params: Mag122Params;
  result: Mag122ComputedState;
  viewMode: '3d' | '2d';
  resetSimNonce: number;
}

function createLabelSprite(
  text: string,
  accentColor = '#38bdf8',
  bgHex = 'rgba(7, 17, 34, 0.94)',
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
    ctx.fillStyle = '#e0f2fe';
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
  const clamped = Math.min(2.3, Math.max(0.14, length));
  arrow.setLength(clamped, Math.min(0.24, clamped * 0.32), Math.min(0.14, clamped * 0.2));
}

interface MagAnimRig {
  // Mode 1: streaming speed pulses along +x & rotating RHR field rings
  speedRings: THREE.Mesh[];
  rhrRingGroup: THREE.Group | null;
  // Mode 2: orbiting particles A & B
  orbiterA: THREE.Mesh | null;
  orbiterB: THREE.Mesh | null;
  orbVelArrow: THREE.ArrowHelper | null;
  orbForceArrow: THREE.ArrowHelper | null;
  orbRadiusAVis: number;
  orbRadiusBVis: number;
  orbSenseA: number;
  orbSenseB: number;
  orbHelixStepA: number;
  orbHelixStepB: number;
  orbOmegaRatioB: number;
  // Mode 3: Velocity Selector flying projectile along trajectory
  selectorIon: THREE.Mesh | null;
  selectorPathPts: THREE.Vector3[];
  selectorFeArrow: THREE.ArrowHelper | null;
  selectorFbArrow: THREE.ArrowHelper | null;
  // Mode 4: Hall Effect drifting carriers
  hallCarriers: Array<{ mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number }>;
  hallCarrierDirX: number;
  hallDeflectBowY: number;
}

export function Mag122Viewport({
  params,
  result,
  viewMode,
  resetSimNonce,
}: Mag122ViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const paramsRef = useRef<Mag122Params>(params);
  const resultRef = useRef<Mag122ComputedState>(result);
  const dynamicGroupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const rigRef = useRef<MagAnimRig>({
    speedRings: [],
    rhrRingGroup: null,
    orbiterA: null,
    orbiterB: null,
    orbVelArrow: null,
    orbForceArrow: null,
    orbRadiusAVis: 1.5,
    orbRadiusBVis: 2.2,
    orbSenseA: 1,
    orbSenseB: 1,
    orbHelixStepA: 0,
    orbHelixStepB: 0,
    orbOmegaRatioB: 0.5,
    selectorIon: null,
    selectorPathPts: [],
    selectorFeArrow: null,
    selectorFbArrow: null,
    hallCarriers: [],
    hallCarrierDirX: -1,
    hallDeflectBowY: 0.14,
  });

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  const applyCamera = (mode: Mag122Params['mode'], vm: '3d' | '2d') => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;

    if (vm === '2d') {
      if (mode === 'crossed_eb_selector') {
        cam.position.set(0.7, 0.2, 10.6);
        ctrl.target.set(0.7, 0.2, 0);
      } else {
        cam.position.set(0, 0.2, 9.6);
        ctrl.target.set(0, 0.2, 0);
      }
    } else {
      if (mode === 'moving_charge_field') {
        cam.position.set(3.4, 2.8, 7.2);
        ctrl.target.set(0.4, 0.4, 0);
      } else if (mode === 'lorentz_orbit') {
        cam.position.set(2.5, 2.6, 8.6);
        ctrl.target.set(0, 0.2, 0);
      } else if (mode === 'crossed_eb_selector') {
        cam.position.set(1.8, 2.0, 9.4);
        ctrl.target.set(0.7, 0.2, 0);
      } else {
        cam.position.set(2.8, 2.6, 7.4);
        ctrl.target.set(0, 0.25, 0);
      }
    }
    ctrl.update();
  };

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060d1b);
    scene.fog = new THREE.FogExp2(0x060d1b, 0.018);

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      120,
    );
    camera.position.set(3.4, 2.8, 7.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.48;

    const controls = new OrbitControls(camera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(0.4, 0.4, 0);
    controls.maxDistance = 26;
    controls.minDistance = 3.2;
    controlsRef.current = controls;

    scene.add(new THREE.AmbientLight(0xdbeafe, 0.52));
    const keyLight = new THREE.DirectionalLight(0xf0f9ff, 1.38);
    keyLight.position.set(6, 10, 8);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.7);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);
    const warmLight = new THREE.PointLight(0xf59e0b, 0.42, 22);
    warmLight.position.set(4, 3, 5);
    scene.add(warmLight);

    const grid = new THREE.GridHelper(24, 24, 0x0284c7, 0x0c1d38);
    grid.position.y = -2.2;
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
    let simT = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      const p = paramsRef.current;
      const res = resultRef.current;
      const rig = rigRef.current;

      if (p.isPlaying) {
        simT += dt * p.simSpeed;
      }

      // Mode 1: Moving charge field streaming rings
      if (p.mode === 'moving_charge_field') {
        const speedNorm = 0.8 + (p.sourceSpeedKmS / 1000) * 2.2;
        for (let i = 0; i < rig.speedRings.length; i++) {
          const ring = rig.speedRings[i];
          const phase = ((simT * speedNorm + i / rig.speedRings.length) % 1 + 1) % 1;
          ring.position.x = -2.6 + phase * 5.2;
        }
        if (rig.rhrRingGroup) {
          const sign = p.sourceChargeMicroC >= 0 ? 1 : -1;
          rig.rhrRingGroup.rotation.x = simT * 0.9 * sign;
        }
      }

      // Mode 2: Cyclotron / Helical orbits A & B
      if (p.mode === 'lorentz_orbit' && rig.orbiterA) {
        const wVisA = 2.0;
        const isStraight = rig.orbSenseA === 0;
        if (isStraight) {
          const xPos = -2.8 + (((simT * 2.2) % 5.6) + 5.6) % 5.6;
          rig.orbiterA.position.set(xPos, 0, 0);
          setArrow(rig.orbVelArrow, rig.orbiterA.position, new THREE.Vector3(1, 0, 0), 1.1, p.showVectors);
          if (rig.orbForceArrow) rig.orbForceArrow.visible = false;
          if (rig.orbiterB) {
            rig.orbiterB.visible = p.showCompareParticle;
            rig.orbiterB.position.set(xPos, -0.55, 0);
          }
        } else {
          const sA = rig.orbSenseA;
          const rA = rig.orbRadiusAVis;
          // Start at (0, 0, 0) moving along +x; center at (0, sA * rA, 0)
          const angA = simT * wVisA;
          const xA = rA * Math.sin(angA);
          const yA = sA * rA * (1 - Math.cos(angA)) - sA * rA * 0.45;
          const zSpanA = rig.orbHelixStepA;
          const zA = zSpanA > 0.01 ? -2.2 + (((angA / (Math.PI * 2)) * zSpanA) % 4.4) : 0;
          rig.orbiterA.position.set(xA, yA, zA);

          const vDir = new THREE.Vector3(Math.cos(angA), sA * Math.sin(angA), zSpanA > 0.01 ? 0.35 : 0);
          const fDir = new THREE.Vector3(-Math.sin(angA), sA * Math.cos(angA), 0);
          setArrow(rig.orbVelArrow, rig.orbiterA.position, vDir, 1.05, p.showVectors);
          setArrow(rig.orbForceArrow, rig.orbiterA.position, fDir, 1.05, p.showVectors);

          if (rig.orbiterB) {
            rig.orbiterB.visible = p.showCompareParticle;
            const sB = rig.orbSenseB;
            const rB = rig.orbRadiusBVis;
            const angB = simT * wVisA * rig.orbOmegaRatioB;
            const xB = rB * Math.sin(angB);
            const yB = sB * rB * (1 - Math.cos(angB)) - sB * rB * 0.45;
            const zSpanB = rig.orbHelixStepB;
            const zB = zSpanB > 0.01 ? -2.2 + (((angB / (Math.PI * 2)) * zSpanB) % 4.4) : 0.08;
            rig.orbiterB.position.set(xB, yB, zB);
          }
        }
      }

      // Mode 3: Velocity Selector + Mass Spectrometer ion stream
      if (p.mode === 'crossed_eb_selector' && rig.selectorIon && rig.selectorPathPts.length >= 2) {
        const pts = rig.selectorPathPts;
        const u = ((simT * 0.55) % 1 + 1) % 1;
        const idxF = u * (pts.length - 1);
        const i0 = Math.min(Math.floor(idxF), pts.length - 2);
        const frac = idxF - i0;
        const pos = pts[i0].clone().lerp(pts[i0 + 1], frac);
        rig.selectorIon.position.copy(pos);

        const inSelector = pos.x <= 0.35;
        const feY = res.crossedEB.fElectricYN;
        const fbY = res.crossedEB.fMagneticYN;
        const fRef = Math.max(1e-18, Math.abs(feY), Math.abs(fbY));
        setArrow(
          rig.selectorFeArrow,
          pos,
          new THREE.Vector3(0, feY >= 0 ? 1 : -1, 0),
          (Math.abs(feY) / fRef) * 0.95,
          p.showVectors && inSelector,
        );
        setArrow(
          rig.selectorFbArrow,
          pos.clone().add(new THREE.Vector3(0, 0, 0.16)),
          new THREE.Vector3(0, fbY >= 0 ? 1 : -1, 0),
          (Math.abs(fbY) / fRef) * 0.95,
          p.showVectors && inSelector,
        );
      }

      // Mode 4: Hall Effect drifting carriers inside translucent slab
      if (p.mode === 'hall_effect' && rig.hallCarriers.length > 0) {
        const driftVisSpeed = 0.95 + (p.hallCurrentA / 10) * 1.4;
        const dirX = rig.hallCarrierDirX;
        for (const c of rig.hallCarriers) {
          let x = c.baseX + simT * driftVisSpeed * dirX;
          // Wrap cleanly within [-2.4, +2.4]
          x = ((((x + 2.4) % 4.8) + 4.8) % 4.8) - 2.4;
          const progress = dirX > 0 ? (x + 2.4) / 4.8 : (2.4 - x) / 4.8;
          const bow = Math.sin(progress * Math.PI) * rig.hallDeflectBowY;
          c.mesh.position.set(x, Math.min(0.88, c.baseY + bow), c.baseZ);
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
  }, []);

  useEffect(() => {
    applyCamera(params.mode, viewMode);
  }, [viewMode, params.mode, resetSimNonce]);

  // Extract primitive fields cleanly outside useEffect so exhaustive-deps stays 100% warning-free
  const mcBMagMicroT = result.movingCharge.bMagMicroT;
  const mcBMaxMicroT = result.movingCharge.bMaxAtR_MicroT;
  const mcBZ = result.movingCharge.bVecT.z;
  const mcDirLabel = result.movingCharge.directionLabel;

  const orbRadiusA = result.orbit.primary.radiusM;
  const orbRadiusB = result.orbit.secondary.radiusM;
  const orbPeriodA = result.orbit.primary.periodNs;
  const orbPeriodB = result.orbit.secondary.periodNs;
  const orbSenseA = result.orbit.primary.rotationSense;
  const orbSenseB = result.orbit.secondary.rotationSense;

  const selTrajectory = result.crossedEB.trajectory;
  const selVSelected = result.crossedEB.vSelectedMS;
  const selPasses = result.crossedEB.passesSlit;

  const hallBPerpT = result.hall.bPerpT;
  const hallDisplayV = result.hall.deltaVHallDisplay;
  const hallTopSign = result.hall.topFaceChargeSign;
  const hallEHallVm = result.hall.eHallVm;

  // Rebuild 3D Apparatus when structural parameters change
  useEffect(() => {
    const group = dynamicGroupRef.current;
    if (!group) return;
    disposeGroup(group);

    const rig: MagAnimRig = {
      speedRings: [],
      rhrRingGroup: null,
      orbiterA: null,
      orbiterB: null,
      orbVelArrow: null,
      orbForceArrow: null,
      orbRadiusAVis: 1.5,
      orbRadiusBVis: 2.2,
      orbSenseA: 1,
      orbSenseB: 1,
      orbHelixStepA: 0,
      orbHelixStepB: 0,
      orbOmegaRatioB: 0.5,
      selectorIon: null,
      selectorPathPts: [],
      selectorFeArrow: null,
      selectorFbArrow: null,
      hallCarriers: [],
      hallCarrierDirX: -1,
      hallDeflectBowY: 0.14,
    };
    rigRef.current = rig;

    // -----------------------------------------------------------------------
    // MODE 1: SINGLE MOVING CHARGE MAGNETIC FIELD (LO 12.2.A)
    // -----------------------------------------------------------------------
    if (params.mode === 'moving_charge_field') {
      const isPos = params.sourceChargeMicroC >= 0;
      const qColor = isPos ? 0xf43f5e : 0x38bdf8;

      // Velocity axis beam line (+x)
      const axisGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-3.0, 0, 0),
        new THREE.Vector3(3.2, 0, 0),
      ]);
      group.add(
        new THREE.Line(
          axisGeo,
          new THREE.LineDashedMaterial({ color: 0x38bdf8, dashSize: 0.16, gapSize: 0.1 }),
        ),
      );

      // Animated pulse rings moving along +x to show velocity motion
      for (let i = 0; i < 4; i++) {
        const pulse = new THREE.Mesh(
          new THREE.TorusGeometry(0.18, 0.015, 8, 24),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.4 }),
        );
        pulse.rotation.y = Math.PI / 2;
        pulse.position.set(-2.6 + i * 1.3, 0, 0);
        group.add(pulse);
        rig.speedRings.push(pulse);
      }

      // Source moving charge sphere at origin
      const chargeSphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 32, 24),
        new THREE.MeshStandardMaterial({
          color: qColor,
          emissive: qColor,
          emissiveIntensity: 0.45,
          metalness: 0.35,
          roughness: 0.22,
        }),
      );
      group.add(chargeSphere);

      const qLbl = createLabelSprite(
        `q = ${isPos ? '+' : ''}${params.sourceChargeMicroC.toFixed(1)} µC`,
        isPos ? '#fb7185' : '#38bdf8',
      );
      qLbl.position.set(0, -0.62, 0);
      group.add(qLbl);

      // Velocity arrow v along +x
      const vLen = 1.15 + (params.sourceSpeedKmS / 1000) * 1.15;
      const vArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0.32, 0, 0), vLen, 0x38bdf8, 0.28, 0.16);
      group.add(vArrow);
      const vLbl = createLabelSprite(`v = ${params.sourceSpeedKmS} km/s`, '#38bdf8', 'rgba(7,17,34,0.92)', 0.22);
      vLbl.position.set(0.32 + vLen + 0.55, 0.25, 0);
      group.add(vLbl);

      // Concentric 3D Right-Hand-Rule B-field rings encircling the velocity axis
      if (params.showRhrRings) {
        const ringGroup = new THREE.Group();
        const sign = isPos ? 1 : -1;
        for (const ringR of [0.95, 1.65, 2.35]) {
          const torus = new THREE.Mesh(
            new THREE.TorusGeometry(ringR, 0.022, 10, 48),
            new THREE.MeshBasicMaterial({
              color: isPos ? 0x34d399 : 0xf59e0b,
              transparent: true,
              opacity: 0.5,
            }),
          );
          torus.rotation.y = Math.PI / 2;
          ringGroup.add(torus);

          // 4 directional tangent cones around each circle showing RHR curl around +x
          for (let k = 0; k < 4; k++) {
            const a = (k * Math.PI) / 2;
            const cy = ringR * Math.cos(a);
            const cz = ringR * Math.sin(a);
            // For +q moving +x: at top (+y, z=0), v x rHat = (+x) x (+y) = +z!
            const cone = new THREE.Mesh(
              new THREE.ConeGeometry(0.075, 0.22, 10),
              new THREE.MeshBasicMaterial({ color: isPos ? 0x34d399 : 0xf59e0b }),
            );
            cone.position.set(0, cy, cz);
            // Tangent direction at angle a around +x: (0, -sin(a)*sign, cos(a)*sign)
            const tang = new THREE.Vector3(0, -Math.sin(a) * sign, Math.cos(a) * sign).normalize();
            cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tang);
            ringGroup.add(cone);
          }
        }
        group.add(ringGroup);
        rig.rhrRingGroup = ringGroup;
      }

      // Field Probe P at (rVis cos phi, rVis sin phi, 0)
      const phiRad = (params.probeAngleDeg * Math.PI) / 180;
      const rVis = 0.85 + ((params.probeDistM - 0.1) / 0.5) * 2.15;
      const probePos = new THREE.Vector3(rVis * Math.cos(phiRad), rVis * Math.sin(phiRad), 0);

      // Position vector r from charge to Probe P (amber)
      const rArrow = new THREE.ArrowHelper(
        probePos.clone().normalize(),
        new THREE.Vector3(0, 0, 0),
        Math.max(0.2, rVis - 0.18),
        0xfbbf24,
        0.24,
        0.14,
      );
      group.add(rArrow);

      // Angle arc φ between +x and r
      if (params.probeAngleDeg > 4 && params.probeAngleDeg < 176) {
        const arcPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 24; i++) {
          const a = (phiRad * i) / 24;
          arcPts.push(new THREE.Vector3(Math.cos(a) * 0.65, Math.sin(a) * 0.65, 0));
        }
        group.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(arcPts),
            new THREE.LineBasicMaterial({ color: 0xfde047 }),
          ),
        );
      }

      const probeMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.18, 1),
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xd97706,
          emissiveIntensity: 0.5,
          metalness: 0.6,
          roughness: 0.2,
        }),
      );
      probeMesh.position.copy(probePos);
      group.add(probeMesh);

      // Resulting B-field vector at Probe P (perpendicular along ±z!)
      const bNorm = mcBMagMicroT / Math.max(1e-6, mcBMaxMicroT);
      if (Math.abs(mcBZ) > 1e-13 && params.showVectors) {
        const bDir = new THREE.Vector3(0, 0, mcBZ > 0 ? 1 : -1);
        const bLen = 0.45 + bNorm * 1.45;
        const bArrow = new THREE.ArrowHelper(bDir, probePos, bLen, 0x34d399, 0.28, 0.16);
        group.add(bArrow);
      }

      const pLbl = createLabelSprite(
        `Probe P: B = ${mcBMagMicroT.toFixed(2)} µT (${mcDirLabel.split(' ')[0]})`,
        '#34d399',
        'rgba(7,17,34,0.95)',
        0.23,
      );
      pLbl.position.set(probePos.x, probePos.y + 0.52, mcBZ >= 0 ? 0.55 : -0.55);
      group.add(pLbl);
      return;
    }

    // -----------------------------------------------------------------------
    // MODE 2: LORENTZ FORCE F_B = q(v × B) & CYCLOTRON / HELICAL ORBITS
    // -----------------------------------------------------------------------
    if (params.mode === 'lorentz_orbit') {
      const bSignZ = params.bFieldDirection === 'into' ? -1 : 1;

      // Uniform 3D Magnetic Field Grid arrows along ±z
      if (params.showFieldGrid) {
        const bDir = new THREE.Vector3(0, 0, bSignZ);
        for (const gx of [-2.4, -0.8, 0.8, 2.4]) {
          for (const gy of [-1.4, 0, 1.4]) {
            const arrow = new THREE.ArrowHelper(
              bDir,
              new THREE.Vector3(gx, gy, -bSignZ * 0.45),
              0.9,
              0x38bdf8,
              0.2,
              0.12,
            );
            group.add(arrow);
          }
        }
      }

      const bLbl = createLabelSprite(
        `Uniform B = ${params.orbitFieldT.toFixed(2)} T (${params.bFieldDirection === 'into' ? '⊗ −z' : '⊙ +z'})`,
        '#38bdf8',
        'rgba(7,17,34,0.95)',
        0.23,
      );
      bLbl.position.set(0, 2.55, 0);
      group.add(bLbl);

      const spA = PARTICLE_SPECIES[params.particleA];
      const spB = PARTICLE_SPECIES[params.particleB];

      // Scale physical radii cleanly into visual viewport (cap extreme e-/p+ ratio cleanly with log/clamp)
      const scaleRadius = (rM: number | null, refRM: number | null): number => {
        if (rM === null) return 0;
        const base = refRM && refRM > 1e-9 ? refRM : rM;
        const ratio = rM / base;
        // Clamp visual ratio between 0.25 and 2.1 so both circles stay clearly visible
        const clampedRatio = Math.max(0.25, Math.min(2.1, ratio));
        return 1.18 * clampedRatio;
      };

      const rAVis = orbRadiusA !== null ? 1.18 : 0;
      const rBVis = scaleRadius(orbRadiusB, orbRadiusA);
      const sA = orbSenseA === 'Straight' ? 0 : orbSenseA === 'CCW' ? 1 : -1;
      const sB = orbSenseB === 'Straight' ? 0 : orbSenseB === 'CCW' ? 1 : -1;
      const pitchCos = Math.cos((params.orbitPitchDeg * Math.PI) / 180);
      const helixA = sA !== 0 ? pitchCos * 1.45 : 0;
      const helixB = sB !== 0 ? pitchCos * 1.45 : 0;

      rig.orbRadiusAVis = rAVis;
      rig.orbRadiusBVis = rBVis;
      rig.orbSenseA = sA;
      rig.orbSenseB = sB;
      rig.orbHelixStepA = helixA;
      rig.orbHelixStepB = helixB;
      rig.orbOmegaRatioB =
        orbPeriodA && orbPeriodB ? Math.max(0.2, Math.min(4.0, orbPeriodA / orbPeriodB)) : 1;

      const buildOrbitPath = (rVis: number, sense: number, helixStep: number, colorHex: string, zOff: number) => {
        const pts: THREE.Vector3[] = [];
        if (sense === 0) {
          pts.push(new THREE.Vector3(-2.8, zOff === 0 ? 0 : -0.55, 0));
          pts.push(new THREE.Vector3(2.8, zOff === 0 ? 0 : -0.55, 0));
        } else {
          const turns = helixStep > 0.01 ? 3 : 1;
          const totalSteps = turns * 72;
          for (let i = 0; i <= totalSteps; i++) {
            const ang = (i / 72) * Math.PI * 2;
            const x = rVis * Math.sin(ang);
            const y = sense * rVis * (1 - Math.cos(ang)) - sense * rVis * 0.45;
            const z = helixStep > 0.01 ? -2.2 + (i / totalSteps) * 4.4 : zOff;
            pts.push(new THREE.Vector3(x, y, z));
          }
        }
        group.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(pts),
            new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72 }),
          ),
        );
      };

      buildOrbitPath(rAVis, sA, helixA, spA.accentHex, 0);
      if (params.showCompareParticle) {
        buildOrbitPath(rBVis, sB, helixB, spB.accentHex, 0.08);
      }

      const orbA = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 24, 20),
        new THREE.MeshStandardMaterial({
          color: spA.accentHex,
          emissive: spA.accentHex,
          emissiveIntensity: 0.5,
          roughness: 0.22,
        }),
      );
      group.add(orbA);
      rig.orbiterA = orbA;

      const orbB = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 24, 20),
        new THREE.MeshStandardMaterial({
          color: spB.accentHex,
          emissive: spB.accentHex,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.85,
          roughness: 0.22,
        }),
      );
      orbB.visible = params.showCompareParticle;
      group.add(orbB);
      rig.orbiterB = orbB;

      rig.orbVelArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 1, 0x38bdf8);
      rig.orbForceArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, 0xfb7185);
      group.add(rig.orbVelArrow, rig.orbForceArrow);
      return;
    }

    // -----------------------------------------------------------------------
    // MODE 3: CROSSED E & B VELOCITY SELECTOR + MASS SPECTROMETER (EK 12.2.B.2)
    // -----------------------------------------------------------------------
    if (params.mode === 'crossed_eb_selector') {
      // Coordinate mapping: Selector x in [0, 0.24 m] -> visual [-3.0, +0.35] (scale ~14 units/m)
      const xScale = 14.0;
      const xOrigin = -3.0;
      const plateLen = 0.24 * xScale; // 3.36 world units
      const plateY = 0.06 * xScale;   // 0.84 world units

      // Top (+) and Bottom (−) charged plates creating downward E-field
      const topPlate = new THREE.Mesh(
        new THREE.BoxGeometry(plateLen, 0.1, 1.35),
        new THREE.MeshStandardMaterial({ color: 0xbe123c, emissive: 0x9f1239, emissiveIntensity: 0.35, metalness: 0.6, roughness: 0.3 }),
      );
      topPlate.position.set(xOrigin + plateLen * 0.5, plateY + 0.08, 0);
      group.add(topPlate);

      const botPlate = new THREE.Mesh(
        new THREE.BoxGeometry(plateLen, 0.1, 1.35),
        new THREE.MeshStandardMaterial({ color: 0x0369a1, emissive: 0x075985, emissiveIntensity: 0.35, metalness: 0.6, roughness: 0.3 }),
      );
      botPlate.position.set(xOrigin + plateLen * 0.5, -plateY - 0.08, 0);
      group.add(botPlate);

      // Slit collimator wall at x = xOrigin + plateLen
      const slitX = xOrigin + plateLen;
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
      for (const sgn of [-1, 1]) {
        const halfWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.65, 1.5), wallMat);
        halfWall.position.set(slitX + 0.07, sgn * 1.05, 0);
        group.add(halfWall);
      }

      // Downward E-field arrows inside selector
      if (params.showFieldGrid) {
        for (const ex of [-2.4, -1.6, -0.8, 0.0]) {
          group.add(
            new THREE.ArrowHelper(
              new THREE.Vector3(0, -1, 0),
              new THREE.Vector3(ex, plateY - 0.06, -0.35),
              plateY * 1.85,
              0x22d3ee,
              0.2,
              0.11,
            ),
          );
          // Crossed B into page (-z)
          group.add(
            new THREE.ArrowHelper(
              new THREE.Vector3(0, 0, -1),
              new THREE.Vector3(ex, 0, 0.45),
              0.75,
              0xfbbf24,
              0.18,
              0.1,
            ),
          );
        }
      }

      // Stage 2 Spectrometer chamber backdrop right of slit
      const specBox = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 3.8, 1.2),
        new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.07 }),
      );
      specBox.position.set(slitX + 1.8, 0, -0.2);
      group.add(specBox);

      const selLbl = createLabelSprite(
        `Stage 1: v_sel = E/B = ${(selVSelected / 1e5).toFixed(1)}×10⁵ m/s`,
        '#22d3ee',
        'rgba(7,17,34,0.95)',
        0.22,
      );
      selLbl.position.set(xOrigin + plateLen * 0.5, plateY + 0.55, 0);
      group.add(selLbl);

      const specLbl = createLabelSprite(
        selPasses ? `Stage 2: Pure B₂ = ${params.spectrometerB2T.toFixed(2)} T` : 'Blocked at Slit!',
        selPasses ? '#34d399' : '#fb7185',
        'rgba(7,17,34,0.95)',
        0.22,
      );
      specLbl.position.set(slitX + 1.65, 2.05, 0);
      group.add(specLbl);

      // Convert physical trajectory points into smooth 3D curve
      const pathPts = selTrajectory.map((pt) => {
        const vx = xOrigin + pt.xM * xScale;
        const vy = Math.max(-2.1, Math.min(2.1, pt.yM * xScale));
        return new THREE.Vector3(vx, vy, 0);
      });
      rig.selectorPathPts = pathPts;

      if (pathPts.length >= 2) {
        group.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(pathPts),
            new THREE.LineBasicMaterial({ color: selPasses ? 0x34d399 : 0xfb7185 }),
          ),
        );
      }

      const ionColor = params.selectorChargeSign > 0 ? 0xf43f5e : 0x38bdf8;
      const ion = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 22, 18),
        new THREE.MeshStandardMaterial({ color: ionColor, emissive: ionColor, emissiveIntensity: 0.55 }),
      );
      ion.position.set(xOrigin, 0, 0);
      group.add(ion);
      rig.selectorIon = ion;

      rig.selectorFeArrow = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), 1, 0x22d3ee);
      rig.selectorFbArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, 0xfb7185);
      group.add(rig.selectorFeArrow, rig.selectorFbArrow);
      return;
    }

    // -----------------------------------------------------------------------
    // MODE 4: HALL EFFECT IN A 3D CONDUCTOR SLAB (EK 12.2.B.3)
    // -----------------------------------------------------------------------
    const matSpec = HALL_MATERIALS[params.hallMaterial];
    const slabW = 1.15 + (params.hallWidthMm / 20) * 0.75; // height along y
    const slabT = 0.45 + (params.hallThicknessMm / 2.0) * 0.55; // thickness along z
    const slabL = 5.2;

    // Translucent metallic conductor ribbon
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(slabL, slabW, slabT),
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.16,
        roughness: 0.15,
        metalness: 0.3,
        side: THREE.DoubleSide,
      }),
    );
    group.add(slab);

    // Crisp glowing wireframe edges around slab
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(slabL, slabW, slabT)),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 }),
    );
    group.add(edges);

    // Tiltable External B-field arrows (angle θ_B relative to +x -> B = B(cos θ_B x̂ - sin θ_B ẑ))
    if (params.showFieldGrid && params.hallBFieldT > 0.02) {
      const angRad = (params.hallFieldAngleDeg * Math.PI) / 180;
      const bDir = new THREE.Vector3(Math.cos(angRad), 0, -Math.sin(angRad)).normalize();
      for (const bx of [-1.8, 0, 1.8]) {
        for (const by of [-0.45, 0.45]) {
          group.add(
            new THREE.ArrowHelper(
              bDir,
              new THREE.Vector3(bx - bDir.x * 0.55, by, -bDir.z * 0.55),
              1.1,
              0xfbbf24,
              0.22,
              0.12,
            ),
          );
        }
      }
    }

    // Conventional current I arrow above slab pointing rightward (+x)
    const iArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(-1.3, slabW * 0.5 + 0.55, 0),
      2.6,
      0x34d399,
      0.28,
      0.15,
    );
    group.add(iArrow);
    const iLbl = createLabelSprite(`Conventional I = ${params.hallCurrentA.toFixed(1)} A (+x)`, '#34d399', 'rgba(7,17,34,0.95)', 0.21);
    iLbl.position.set(0, slabW * 0.5 + 0.92, 0);
    group.add(iLbl);

    // Animated drifting charge carriers inside slab
    const carrierIsPos = matSpec.carrierSign > 0;
    const carrierColor = carrierIsPos ? 0xf43f5e : 0x22d3ee;
    const carrierGeo = new THREE.SphereGeometry(0.095, 16, 12);
    const carrierMat = new THREE.MeshStandardMaterial({
      color: carrierColor,
      emissive: carrierColor,
      emissiveIntensity: 0.55,
      roughness: 0.2,
    });
    rig.hallCarrierDirX = carrierIsPos ? 1 : -1;
    rig.hallDeflectBowY = Math.min(0.28, (hallBPerpT / 1.5) * 0.28);

    const carriers: Array<{ mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number }> = [];
    for (let ix = 0; ix < 6; ix++) {
      for (let iy = 0; iy < 3; iy++) {
        const bx = -2.0 + ix * 0.8;
        const by = (-0.55 + iy * 0.55) * (slabW * 0.55);
        const bz = ((ix + iy) % 2 === 0 ? 1 : -1) * (slabT * 0.22);
        const mesh = new THREE.Mesh(carrierGeo, carrierMat);
        mesh.position.set(bx, by, bz);
        group.add(mesh);
        carriers.push({ mesh, baseX: bx, baseY: by, baseZ: bz });
      }
    }
    rig.hallCarriers = carriers;

    // Accumulated Top & Bottom Surface Charge Markers + Internal Transverse Hall Electric Field E_H
    if (hallTopSign !== '0') {
      const topIsPos = hallTopSign === '+';
      const topColor = topIsPos ? 0xf43f5e : 0x22d3ee;
      const botColor = topIsPos ? 0x22d3ee : 0xf43f5e;
      for (const sx of [-1.8, -0.9, 0, 0.9, 1.8]) {
        const topDot = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 14, 12),
          new THREE.MeshBasicMaterial({ color: topColor }),
        );
        topDot.position.set(sx, slabW * 0.5 + 0.05, 0);
        group.add(topDot);

        const botDot = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 14, 12),
          new THREE.MeshBasicMaterial({ color: botColor }),
        );
        botDot.position.set(sx, -slabW * 0.5 - 0.05, 0);
        group.add(botDot);

        if (params.showVectors && Math.abs(hallEHallVm) > 1e-9) {
          const eDirY = hallEHallVm > 0 ? 1 : -1;
          group.add(
            new THREE.ArrowHelper(
              new THREE.Vector3(0, eDirY, 0),
              new THREE.Vector3(sx, -eDirY * slabW * 0.32, slabT * 0.52),
              slabW * 0.64,
              0xa78bfa,
              0.18,
              0.1,
            ),
          );
        }
      }
    }

    // 3D Hall Voltmeter leads & live reading badge
    const leadPtsTop = [
      new THREE.Vector3(0, slabW * 0.5, 0),
      new THREE.Vector3(0, slabW * 0.5 + 0.25, 0),
      new THREE.Vector3(3.25, slabW * 0.5 + 0.25, 0),
      new THREE.Vector3(3.25, 0.25, 0),
    ];
    const leadPtsBot = [
      new THREE.Vector3(0, -slabW * 0.5, 0),
      new THREE.Vector3(0, -slabW * 0.5 - 0.25, 0),
      new THREE.Vector3(3.25, -slabW * 0.5 - 0.25, 0),
      new THREE.Vector3(3.25, -0.25, 0),
    ];
    group.add(
      new THREE.Line(new THREE.BufferGeometry().setFromPoints(leadPtsTop), new THREE.LineBasicMaterial({ color: 0xf43f5e })),
      new THREE.Line(new THREE.BufferGeometry().setFromPoints(leadPtsBot), new THREE.LineBasicMaterial({ color: 0x38bdf8 })),
    );

    const vLbl = createLabelSprite(
      `Hall ΔV_H = ${hallDisplayV}`,
      hallTopSign === '−' ? '#22d3ee' : hallTopSign === '+' ? '#fb7185' : '#94a3b8',
      'rgba(7,17,34,0.96)',
      0.27,
    );
    vLbl.position.set(3.45, 0, 0.2);
    group.add(vLbl);

    const faceLbl = createLabelSprite(
      hallTopSign === '−' ? 'Top Edge: − (Electrons)' : hallTopSign === '+' ? 'Top Edge: + (Holes)' : 'No Deflection (B_⊥ = 0)',
      hallTopSign === '−' ? '#22d3ee' : hallTopSign === '+' ? '#fb7185' : '#94a3b8',
      'rgba(7,17,34,0.95)',
      0.21,
    );
    faceLbl.position.set(-1.6, -slabW * 0.5 - 0.62, 0);
    group.add(faceLbl);
  }, [
    params.mode,
    params.sourceChargeMicroC,
    params.sourceSpeedKmS,
    params.probeDistM,
    params.probeAngleDeg,
    params.particleA,
    params.particleB,
    params.showCompareParticle,
    params.orbitFieldT,
    params.orbitPitchDeg,
    params.bFieldDirection,
    params.selectorChargeSign,
    params.spectrometerB2T,
    params.hallMaterial,
    params.hallCurrentA,
    params.hallBFieldT,
    params.hallFieldAngleDeg,
    params.hallWidthMm,
    params.hallThicknessMm,
    params.showVectors,
    params.showFieldGrid,
    params.showRhrRings,
    mcBMagMicroT,
    mcBMaxMicroT,
    mcBZ,
    mcDirLabel,
    orbRadiusA,
    orbRadiusB,
    orbPeriodA,
    orbPeriodB,
    orbSenseA,
    orbSenseB,
    selTrajectory,
    selVSelected,
    selPasses,
    hallBPerpT,
    hallDisplayV,
    hallTopSign,
    hallEHallVm,
    resetSimNonce,
  ]);

  return (
    <div
      ref={containerRef}
      data-testid="mag122-viewport"
      className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      aria-label="Topic 12.2 Magnetism and Moving Charges 3D Viewport"
    />
  );
}
