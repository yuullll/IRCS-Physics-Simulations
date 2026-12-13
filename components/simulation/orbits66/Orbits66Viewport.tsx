'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  solveKeplerEccentricAnomaly,
  type Orbits66Params,
  type Orbits66Result,
} from '@/lib/physics/orbits-6-6';

export interface Orbits66ViewportProps {
  params: Orbits66Params;
  result: Orbits66Result;
  viewMode: '3d' | '2d';
  resetSimNonce: number;
}

interface OrbitAnimRig {
  mode: Orbits66Params['mode'];
  planetMesh: THREE.Mesh | null;
  satellite: THREE.Group | null;
  velArrow: THREE.ArrowHelper | null;
  gravArrow: THREE.ArrowHelper | null;
  areaSweepMesh: THREE.Mesh | null;
  // Scaled visual orbital parameters (1 R_body = 0.85 world units)
  rVisCirc: number;
  ellipAVis: number;
  ellipBVis: number;
  ellipE: number;
  escapeR0Vis: number;
  escapePVis: number;
  escapeE: number;
  escapeIsBound: boolean;
  escapeSubCirc: boolean;
  transferR1Vis: number;
  transferR2Vis: number;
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

function buildSatelliteMesh(): THREE.Group {
  const g = new THREE.Group();
  // Golden thermal-foil spacecraft bus
  const bus = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.22, 0.26),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
      metalness: 0.82,
      roughness: 0.22,
    }),
  );
  g.add(bus);

  // Twin photovoltaic solar wings
  const panelMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.5,
    metalness: 0.55,
    roughness: 0.25,
  });
  for (const sx of [-0.42, 0.42]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.2), panelMat);
    wing.position.x = sx;
    g.add(wing);
  }

  // Parabolic dish on top
  const dish = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.08, 16),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.2 }),
  );
  dish.position.y = 0.16;
  dish.rotation.x = Math.PI;
  g.add(dish);

  return g;
}

function addOrbitRing(
  parent: THREE.Group,
  pts: THREE.Vector3[],
  colorHex: number,
  dashed = false,
): void {
  const geom = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = dashed
    ? new THREE.LineDashedMaterial({ color: colorHex, dashSize: 0.18, gapSize: 0.1 })
    : new THREE.LineBasicMaterial({ color: colorHex });
  const line = new THREE.Line(geom, mat);
  if (dashed) line.computeLineDistances();
  parent.add(line);
}

function buildSignedEnergyBar(
  parent: THREE.Group,
  posX: number,
  posZ: number,
  valGJ: number,
  maxAbsGJ: number,
  colorHex: number,
  accentStr: string,
  label: string,
  showLabels: boolean,
): void {
  const maxH = 1.85;
  const h = Math.max(0.08, Math.min(maxH, (Math.abs(valGJ) / Math.max(1e-3, maxAbsGJ)) * maxH));
  const sign = valGJ >= 0 ? 1 : -1;

  // Zero-energy reference plate
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.04, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x334155 }),
  );
  plate.position.set(posX, 0, posZ);
  parent.add(plate);

  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, h, 0.28),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.9,
    }),
  );
  bar.position.set(posX, sign * (h / 2), posZ);
  parent.add(bar);

  if (showLabels) {
    const lbl = createLabelSprite(label, accentStr, 'rgba(4, 16, 13, 0.94)', 0.2);
    lbl.position.set(posX, sign > 0 ? h + 0.28 : -h - 0.28, posZ);
    parent.add(lbl);
  }
}

function disposeTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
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

export function Orbits66Viewport({
  params,
  result,
  viewMode,
  resetSimNonce,
}: Orbits66ViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const dynamicRootRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const clockRef = useRef<number>(0);
  const isPlayingRef = useRef<boolean>(params.isPlaying);

  const rigRef = useRef<OrbitAnimRig>({
    mode: params.mode,
    planetMesh: null,
    satellite: null,
    velArrow: null,
    gravArrow: null,
    areaSweepMesh: null,
    rVisCirc: 2.2,
    ellipAVis: 3.0,
    ellipBVis: 2.6,
    ellipE: 0.5,
    escapeR0Vis: 1.6,
    escapePVis: 3.2,
    escapeE: 1.0,
    escapeIsBound: false,
    escapeSubCirc: false,
    transferR1Vis: 1.6,
    transferR2Vis: 3.8,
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
    scene.background = new THREE.Color('#030a09');

    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      140,
    );
    camera.position.set(0, 6.8, 8.8);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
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
    controls.maxDistance = 24.0;
    controls.target.set(0, 0, 0);
    controls.update();
    controlsRef.current = controls;

    scene.add(new THREE.HemisphereLight(0xa7f3d0, 0x05120e, 0.85));
    const sunLight = new THREE.DirectionalLight(0xffffff, 1.55);
    sunLight.position.set(8, 10, 8);
    scene.add(sunLight);

    // Subtle deep-space starfield
    const starPositions = new Float32Array(360 * 3);
    for (let i = 0; i < 360; i++) {
      const r = 24 + (i % 19) * 1.6;
      const th = i * 2.39996;
      const ph = Math.acos(1 - (2 * (i + 0.5)) / 360);
      starPositions[i * 3] = r * Math.sin(ph) * Math.cos(th);
      starPositions[i * 3 + 1] = r * Math.cos(ph);
      starPositions[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xa7f3d0, size: 0.14, transparent: true, opacity: 0.65 });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Subtle polar reference grid on orbital plane y = 0
    const polar = new THREE.PolarGridHelper(5.8, 12, 6, 48, 0x10b981, 0x064e3b);
    polar.position.y = -0.02;
    scene.add(polar);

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
    const pos = new THREE.Vector3();
    const velDir = new THREE.Vector3();
    const gravDir = new THREE.Vector3();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (isPlayingRef.current) {
        clockRef.current += dt;
      }

      const t = clockRef.current;
      const rig = rigRef.current;

      if (rig.planetMesh && isPlayingRef.current) {
        rig.planetMesh.rotation.y += dt * 0.25;
      }

      if (rig.satellite) {
        let speedScale = 1.0;

        if (rig.mode === 'circular_orbit_energy') {
          const omega = 1.6 / Math.pow(rig.rVisCirc, 1.35);
          const ang = t * omega;
          pos.set(rig.rVisCirc * Math.cos(ang), 0, rig.rVisCirc * Math.sin(ang));
          velDir.set(-Math.sin(ang), 0, Math.cos(ang)).normalize();
          speedScale = 1.25;
        } else if (rig.mode === 'elliptical_conservation') {
          const M = t * 0.85;
          const E = solveKeplerEccentricAnomaly(M, rig.ellipE);
          const x = rig.ellipAVis * (Math.cos(E) - rig.ellipE);
          const z = rig.ellipBVis * Math.sin(E);
          pos.set(x, 0, z);
          const dx = -rig.ellipAVis * Math.sin(E);
          const dz = rig.ellipBVis * Math.cos(E);
          velDir.set(dx, 0, dz).normalize();
          const rCur = Math.max(0.5, pos.length());
          speedScale = Math.min(2.2, Math.max(0.55, (rig.ellipAVis / rCur) * 0.95));

          // Update equal-area Kepler swept wedge behind satellite
          if (rig.areaSweepMesh) {
            const sweepSpan = 0.55; // fixed ΔM = fixed Δt -> strictly EQUAL AREA everywhere!
            const verts: number[] = [];
            const steps = 16;
            for (let k = 0; k < steps; k++) {
              const E1 = solveKeplerEccentricAnomaly(M - (k / steps) * sweepSpan, rig.ellipE);
              const E2 = solveKeplerEccentricAnomaly(M - ((k + 1) / steps) * sweepSpan, rig.ellipE);
              verts.push(
                0, 0.01, 0,
                rig.ellipAVis * (Math.cos(E1) - rig.ellipE), 0.01, rig.ellipBVis * Math.sin(E1),
                rig.ellipAVis * (Math.cos(E2) - rig.ellipE), 0.01, rig.ellipBVis * Math.sin(E2),
              );
            }
            const g = rig.areaSweepMesh.geometry as THREE.BufferGeometry;
            g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
            g.computeVertexNormals();
          }
        } else if (rig.mode === 'escape_trajectory') {
          if (rig.escapeIsBound) {
            // Bound orbit launched from (+r0, 0) in +z
            const e = rig.escapeE;
            const p = rig.escapePVis;
            const nu = (t * 1.15) % (2 * Math.PI);
            const denom = rig.escapeSubCirc ? 1 - e * Math.cos(nu) : 1 + e * Math.cos(nu);
            const r = p / Math.max(0.15, denom);
            pos.set(r * Math.cos(nu), 0, r * Math.sin(nu));
            const nu2 = nu + 0.04;
            const r2 = p / Math.max(0.15, rig.escapeSubCirc ? 1 - e * Math.cos(nu2) : 1 + e * Math.cos(nu2));
            velDir.set(r2 * Math.cos(nu2) - pos.x, 0, r2 * Math.sin(nu2) - pos.z).normalize();
            speedScale = Math.min(2.1, Math.max(0.65, 2.2 / Math.max(0.8, r)));
          } else {
            // Parabolic (e=1) or hyperbolic (e>1) open escape arc
            const e = rig.escapeE;
            const p = rig.escapePVis;
            const nuMax = Math.acos(-1 / Math.max(1.0, e)) * 0.78;
            const u = (t * 0.32) % 1;
            const nu = u * nuMax;
            const r = Math.min(8.5, p / Math.max(0.12, 1 + e * Math.cos(nu)));
            pos.set(r * Math.cos(nu), 0, r * Math.sin(nu));
            const nu2 = Math.min(nuMax, nu + 0.03);
            const r2 = Math.min(8.8, p / Math.max(0.12, 1 + e * Math.cos(nu2)));
            velDir.set(r2 * Math.cos(nu2) - pos.x, 0, r2 * Math.sin(nu2) - pos.z).normalize();
            speedScale = Math.min(2.2, Math.max(0.6, 2.5 / Math.max(0.8, r)));
          }
        } else {
          // Hohmann Transfer cycle: Orbit 1 (2.0s) -> Transfer half-ellipse (2.6s) -> Orbit 2 (2.4s)
          const cycle = 7.0;
          const lt = t % cycle;
          const r1 = rig.transferR1Vis;
          const r2 = rig.transferR2Vis;
          if (lt < 2.0) {
            const ang = (lt / 2.0) * 2 * Math.PI;
            pos.set(r1 * Math.cos(ang), 0, r1 * Math.sin(ang));
            velDir.set(-Math.sin(ang), 0, Math.cos(ang)).normalize();
            speedScale = 1.45;
          } else if (lt < 4.6) {
            const u = (lt - 2.0) / 2.6;
            const aT = 0.5 * (r1 + r2);
            const eT = (r2 - r1) / (r2 + r1);
            const bT = aT * Math.sqrt(1 - eT * eT);
            const E = solveKeplerEccentricAnomaly(u * Math.PI, eT);
            pos.set(aT * (Math.cos(E) - eT), 0, bT * Math.sin(E));
            velDir.set(-aT * Math.sin(E), 0, bT * Math.cos(E)).normalize();
            speedScale = Math.min(1.9, Math.max(0.75, aT / Math.max(0.8, pos.length())));
          } else {
            const ang = Math.PI + ((lt - 4.6) / 2.4) * 2 * Math.PI;
            pos.set(r2 * Math.cos(ang), 0, r2 * Math.sin(ang));
            velDir.set(-Math.sin(ang), 0, Math.cos(ang)).normalize();
            speedScale = 0.9;
          }
        }

        rig.satellite.position.copy(pos);
        rig.satellite.rotation.y = Math.atan2(velDir.x, velDir.z);

        if (rig.velArrow) {
          rig.velArrow.position.copy(pos);
          rig.velArrow.setDirection(velDir);
          rig.velArrow.setLength(speedScale, 0.22, 0.12);
        }
        if (rig.gravArrow) {
          gravDir.copy(pos).negate().normalize();
          const fLen = Math.min(1.6, Math.max(0.42, 2.4 / Math.max(0.9, pos.lengthSq() * 0.45)));
          rig.gravArrow.position.copy(pos);
          rig.gravArrow.setDirection(gravDir);
          rig.gravArrow.setLength(fLen, 0.2, 0.11);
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
      starGeo.dispose();
      starMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Switch 3D angled vs 2D strict top-down orbital plane view
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    if (viewMode === '2d') {
      camera.position.set(0, 12.8, 0.01);
      controls.target.set(0, 0, 0);
    } else {
      camera.position.set(0, 6.8, 8.8);
      controls.target.set(0, 0, 0);
    }
    controls.update();
  }, [viewMode, resetSimNonce]);

  // Rebuild central body, orbit curves, energy bars, and satellite on param change
  useEffect(() => {
    const root = dynamicRootRef.current;
    if (!root) return;

    disposeTree(root);
    root.clear();

    const body = result.circular.body;
    const scaleR = 0.85;

    // Central planet at focal origin (0, 0, 0)
    const planetMesh = new THREE.Mesh(
      new THREE.SphereGeometry(scaleR, 36, 28),
      new THREE.MeshStandardMaterial({
        color: body.surfaceColorHex,
        roughness: 0.42,
        metalness: 0.18,
      }),
    );
    root.add(planetMesh);

    // Glowing translucent atmosphere shell
    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(scaleR * 1.1, 32, 24),
      new THREE.MeshBasicMaterial({
        color: body.atmosphereHex,
        transparent: true,
        opacity: 0.22,
        side: THREE.BackSide,
      }),
    );
    root.add(atmo);

    const satellite = buildSatelliteMesh();
    root.add(satellite);

    let velArrow: THREE.ArrowHelper | null = null;
    let gravArrow: THREE.ArrowHelper | null = null;
    if (params.showVectors) {
      velArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(), 1.2, 0x38bdf8, 0.22, 0.12);
      gravArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 1.0, 0xf43f5e, 0.2, 0.11);
      root.add(velArrow);
      root.add(gravArrow);
    }

    let areaSweepMesh: THREE.Mesh | null = null;

    const rVisCirc = Math.max(1.25, params.circRadiusInR0 * scaleR);
    const ellipRPeriVis = Math.max(1.2, params.ellipPeriapsisInR0 * scaleR);
    const ellipE = params.ellipEccentricity;
    const ellipAVis = Math.min(4.8, ellipRPeriVis / Math.max(0.25, 1 - ellipE));
    const ellipBVis = ellipAVis * Math.sqrt(Math.max(0.05, 1 - ellipE * ellipE));

    const escR0Vis = Math.max(1.2, params.launchRadiusInR0 * scaleR);
    const escRatio = params.launchSpeedRatioToCirc;
    const escPVis = escR0Vis * escRatio * escRatio;
    const escE = result.escape.eccentricity;

    const trR1Vis = Math.max(1.2, params.transferR1InR0 * scaleR);
    const trR2Vis = Math.max(trR1Vis + 0.5, params.transferR2InR0 * scaleR);

    if (params.mode === 'circular_orbit_energy') {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 80; k++) {
        const a = (k / 80) * 2 * Math.PI;
        pts.push(new THREE.Vector3(rVisCirc * Math.cos(a), 0, rVisCirc * Math.sin(a)));
      }
      addOrbitRing(root, pts, 0x34d399);

      if (params.showEnergyBars) {
        const c = result.circular;
        const maxE = Math.max(5, Math.abs(c.uGJ) * 1.1);
        buildSignedEnergyBar(root, 4.6, -1.1, c.kGJ, maxE, 0x38bdf8, '#7dd3fc', `K: +${c.kGJ.toFixed(1)} GJ`, params.showLabels);
        buildSignedEnergyBar(root, 4.6, 0.0, c.eTotalGJ, maxE, 0x10b981, '#34d399', `E: ${c.eTotalGJ.toFixed(1)} GJ`, params.showLabels);
        buildSignedEnergyBar(root, 4.6, 1.1, c.uGJ, maxE, 0xf43f5e, '#fb7185', `U: ${c.uGJ.toFixed(1)} GJ`, params.showLabels);
      }

      if (params.showLabels) {
        const lbl = createLabelSprite(
          `${body.name} Circular Orbit · v = ${result.circular.speedKmS.toFixed(2)} km/s · K = −½U`,
          '#34d399',
        );
        lbl.position.set(0, 2.25, 0);
        root.add(lbl);
      }
    } else if (params.mode === 'elliptical_conservation') {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 96; k++) {
        const E = (k / 96) * 2 * Math.PI;
        pts.push(new THREE.Vector3(ellipAVis * (Math.cos(E) - ellipE), 0, ellipBVis * Math.sin(E)));
      }
      addOrbitRing(root, pts, 0xfbbf24);

      if (params.showAreaSweep) {
        areaSweepMesh = new THREE.Mesh(
          new THREE.BufferGeometry(),
          new THREE.MeshBasicMaterial({
            color: 0x10b981,
            transparent: true,
            opacity: 0.34,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
        );
        root.add(areaSweepMesh);
      }

      if (params.showLabels) {
        const el = result.elliptical;
        const pLbl = createLabelSprite(`Periapsis · v_p = ${el.vPeriKmS.toFixed(2)} km/s`, '#fbbf24', 'rgba(4,16,13,0.92)', 0.22);
        pLbl.position.set(ellipAVis * (1 - ellipE) + 0.4, 0.55, 0);
        root.add(pLbl);
        const aLbl = createLabelSprite(`Apoapsis · v_a = ${el.vApoKmS.toFixed(2)} km/s`, '#7dd3fc', 'rgba(4,16,13,0.92)', 0.22);
        aLbl.position.set(-ellipAVis * (1 + ellipE) - 0.3, 0.55, 0);
        root.add(aLbl);
      }
    } else if (params.mode === 'escape_trajectory') {
      const es = result.escape;
      const pts: THREE.Vector3[] = [];
      if (es.isBound) {
        const sub = es.conicType === 'sub_circular_ellipse';
        for (let k = 0; k <= 96; k++) {
          const nu = (k / 96) * 2 * Math.PI;
          const r = escPVis / Math.max(0.15, sub ? 1 - escE * Math.cos(nu) : 1 + escE * Math.cos(nu));
          pts.push(new THREE.Vector3(r * Math.cos(nu), 0, r * Math.sin(nu)));
        }
        addOrbitRing(root, pts, 0x34d399);
      } else {
        const nuMax = Math.acos(-1 / Math.max(1.0, escE)) * 0.8;
        for (let k = -40; k <= 40; k++) {
          const nu = (k / 40) * nuMax;
          const r = Math.min(8.5, escPVis / Math.max(0.12, 1 + escE * Math.cos(nu)));
          pts.push(new THREE.Vector3(r * Math.cos(nu), 0, r * Math.sin(nu)));
        }
        addOrbitRing(root, pts, es.isExactEscape ? 0xfacc15 : 0x38bdf8);
      }

      if (params.showLabels) {
        const lbl = createLabelSprite(
          es.isExactEscape
            ? `EXACT ESCAPE (v₀ = √2 v_c, E_total = 0, v_∞ = 0!)`
            : es.isBound
              ? `Bound Orbit (E = ${es.eTotalGJ.toFixed(1)} GJ < 0)`
              : `Hyperbolic Escape (E = +${es.eTotalGJ.toFixed(1)} GJ > 0, v_∞ = ${es.vInfinityKmS.toFixed(2)} km/s)`,
          es.isExactEscape ? '#fde047' : es.isBound ? '#34d399' : '#38bdf8',
        );
        lbl.position.set(0, 2.35, 0);
        root.add(lbl);
      }
    } else {
      // Hohmann Transfer
      const pts1: THREE.Vector3[] = [];
      const pts2: THREE.Vector3[] = [];
      const ptsT: THREE.Vector3[] = [];
      const aT = 0.5 * (trR1Vis + trR2Vis);
      const eT = (trR2Vis - trR1Vis) / (trR2Vis + trR1Vis);
      const bT = aT * Math.sqrt(1 - eT * eT);
      for (let k = 0; k <= 72; k++) {
        const ang = (k / 72) * 2 * Math.PI;
        pts1.push(new THREE.Vector3(trR1Vis * Math.cos(ang), 0, trR1Vis * Math.sin(ang)));
        pts2.push(new THREE.Vector3(trR2Vis * Math.cos(ang), 0, trR2Vis * Math.sin(ang)));
      }
      for (let k = 0; k <= 48; k++) {
        const E = (k / 48) * Math.PI;
        ptsT.push(new THREE.Vector3(aT * (Math.cos(E) - eT), 0, bT * Math.sin(E)));
      }
      addOrbitRing(root, pts1, 0x38bdf8);
      addOrbitRing(root, pts2, 0x34d399);
      addOrbitRing(root, ptsT, 0xfbbf24, true);

      if (params.showLabels) {
        const tr = result.transfer;
        const b1 = createLabelSprite(`Burn 1: +${tr.deltaV1KmS.toFixed(2)} km/s`, '#fbbf24', 'rgba(4,16,13,0.92)', 0.21);
        b1.position.set(trR1Vis + 0.5, 0.55, 0);
        root.add(b1);
        const b2 = createLabelSprite(`Burn 2: +${tr.deltaV2KmS.toFixed(2)} km/s → v₂=${tr.vCirc2KmS.toFixed(2)}`, '#34d399', 'rgba(4,16,13,0.92)', 0.21);
        b2.position.set(-trR2Vis - 0.3, 0.55, 0);
        root.add(b2);
      }
    }

    rigRef.current = {
      mode: params.mode,
      planetMesh,
      satellite,
      velArrow,
      gravArrow,
      areaSweepMesh,
      rVisCirc,
      ellipAVis,
      ellipBVis,
      ellipE,
      escapeR0Vis: escR0Vis,
      escapePVis: escPVis,
      escapeE: escE,
      escapeIsBound: result.escape.isBound,
      escapeSubCirc: result.escape.conicType === 'sub_circular_ellipse',
      transferR1Vis: trR1Vis,
      transferR2Vis: trR2Vis,
    };
  }, [params, result]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D Orbiting Satellites Viewport"
    />
  );
}
