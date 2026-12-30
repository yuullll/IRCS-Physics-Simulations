'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  evalRhoProfileFactor,
  formatResistance,
  type Resistance113Params,
  type Resistance113Result,
} from '@/lib/physics/resistance-ohms-law-11-3';

export interface Resistance113ViewportProps {
  params: Resistance113Params;
  result: Resistance113Result;
  viewMode: '3d' | '2d';
  resetNonce: number;
}

interface DriftPath {
  start: THREE.Vector3;
  end: THREE.Vector3;
  radius: number;
  speed: number;
}

interface LatticeSite {
  basePos: THREE.Vector3;
  phaseOffset: number;
}

function createBenchGridTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#091529';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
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
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = 1.5;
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
  accentColor = '#38bdf8',
  bgHex = 'rgba(7, 17, 34, 0.93)',
  scaleH = 0.29,
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const fontSize = 28;
  const padX = 18;
  let width = 220;
  const height = 52;
  if (ctx) {
    ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
    width = Math.max(110, Math.ceil(ctx.measureText(text).width + padX * 2));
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
    ctx.fillStyle = '#f8fafc';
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
  sprite.scale.set(scaleH * (width / height), scaleH, 1);
  sprite.renderOrder = 25;
  return sprite;
}

function createDigitalReadoutTexture(
  title: string,
  valueText: string,
  accentHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 144;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#071427';
    ctx.fillRect(0, 0, 256, 144);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 7;
    ctx.strokeRect(6, 6, 244, 132);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 22px ui-sans-serif, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 128, 42);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 42px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(valueText, 128, 102);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Sprite) {
      if (obj.geometry) obj.geometry.dispose();
      const mat = obj.material;
      const disposeMat = (m: THREE.Material) => {
        if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose();
        m.dispose();
      };
      if (Array.isArray(mat)) mat.forEach(disposeMat);
      else if (mat) disposeMat(mat);
    }
  });
  while (group.children.length > 0) {
    group.remove(group.children[0]);
  }
}

function addTubeSegment(
  parent: THREE.Group,
  a: THREE.Vector3,
  b: THREE.Vector3,
  radius: number,
  mat: THREE.Material,
) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 0.001) return;
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 12), mat);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(mesh);
}

function buildTerminalClamp(x: number, polarity: '+' | '−', yCenter: number): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.48 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.32, metalness: 0.65 });
  const clampMat = new THREE.MeshStandardMaterial({
    color: polarity === '+' ? 0xf59e0b : 0xcbd5e1,
    roughness: 0.24,
    metalness: 0.85,
  });

  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 0.86), rimMat);
  foot.position.set(x, 0.06, 0);
  g.add(foot);

  const ped = new THREE.Mesh(new THREE.BoxGeometry(0.42, yCenter + 0.14, 0.68), baseMat);
  ped.position.set(x, (yCenter + 0.14) * 0.5, 0);
  g.add(ped);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.48, 22), clampMat);
  collar.rotation.z = Math.PI / 2;
  collar.position.set(x, yCenter, 0);
  g.add(collar);

  const lbl = createLabelSprite(
    polarity === '+' ? '+ V' : '0 V (−)',
    polarity === '+' ? '#fbbf24' : '#cbd5e1',
    'rgba(7, 17, 34, 0.92)',
    0.26,
  );
  lbl.position.set(x, yCenter + 0.88, 0);
  g.add(lbl);

  return g;
}

function buildMeterBox(title: string, value: string, accentHex: string): THREE.Group {
  const g = new THREE.Group();
  // Sleek benchtop casing with single angled LCD faceplate readable in both 3D & 2D
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.42, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x24344d, roughness: 0.4, metalness: 0.42 }),
  );
  body.position.y = 0.21;
  g.add(body);

  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.06, 0.62),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.5 }),
  );
  bezel.position.set(0, 0.46, 0.03);
  bezel.rotation.x = 0.42;
  g.add(bezel);

  const tex = createDigitalReadoutTexture(title, value, accentHex);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(1.12, 0.54),
    new THREE.MeshBasicMaterial({ map: tex }),
  );
  face.position.set(0, 0.505, 0.045);
  face.rotation.x = -Math.PI / 2 + 0.42;
  g.add(face);

  return g;
}

function rhoColorForFactor(norm01: number): THREE.Color {
  const t = Math.max(0, Math.min(1, norm01));
  // Cool sky-cyan (low ρ) -> warm amber -> glowing rose-magenta (high ρ)
  if (t < 0.5) {
    return new THREE.Color().lerpColors(new THREE.Color(0x0284c7), new THREE.Color(0xf59e0b), t * 2);
  }
  return new THREE.Color().lerpColors(new THREE.Color(0xf59e0b), new THREE.Color(0xe11d48), (t - 0.5) * 2);
}

export function Resistance113Viewport({
  params,
  result,
  viewMode,
  resetNonce,
}: Resistance113ViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<{
    params: Resistance113Params;
    result: Resistance113Result;
    viewMode: '3d' | '2d';
  }>({
    params,
    result,
    viewMode,
  });
  const rebuildRef = useRef<(() => void) | null>(null);
  const resetCamRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    stateRef.current = { params, result, viewMode };
    if (rebuildRef.current) rebuildRef.current();
  }, [params, result, viewMode]);

  useEffect(() => {
    if (resetCamRef.current) resetCamRef.current();
  }, [resetNonce, viewMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(rendererStr);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(container.clientWidth || 1200, container.clientHeight || 800);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0a0d14');
    scene.fog = new THREE.Fog('#0a0d14', 20, 38);

    if (!isSoftwareGl) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    }

    const width = container.clientWidth || 1200;
    const height = container.clientHeight || 800;
    const aspect = width / height;

    const perspCam = new THREE.PerspectiveCamera(38, aspect, 0.1, 80);
    const orthoHalfH = 4.65;
    const orthoCam = new THREE.OrthographicCamera(
      -orthoHalfH * aspect,
      orthoHalfH * aspect,
      orthoHalfH,
      -orthoHalfH,
      0.1,
      80,
    );

    // Slight positive X target bias to center apparatus cleanly between 300px left dock & 352px right panel
    const defaultTarget = new THREE.Vector3(0.28, 0.55, 0.0);
    const resetCamera = () => {
      perspCam.position.set(0.28, 5.4, 11.4);
      perspCam.lookAt(defaultTarget);
      orthoCam.position.set(0.28, 0.65, 14.0);
      orthoCam.lookAt(new THREE.Vector3(0.28, 0.65, 0));
      controls.target.copy(defaultTarget);
      controls.update();
    };

    const controls = new OrbitControls(perspCam, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 4.8;
    controls.maxDistance = 19;
    resetCamera();
    resetCamRef.current = resetCamera;

    // Studio Lighting
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.95);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff1db, 1.55);
    keyLight.position.set(5.5, 9.5, 6.5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.72);
    rimLight.position.set(-7, 5, -5);
    scene.add(rimLight);

    // Lab Bench Surface
    const benchTex = createBenchGridTexture();
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 0.24, 4.6),
      new THREE.MeshStandardMaterial({ map: benchTex, roughness: 0.62, metalness: 0.22 }),
    );
    bench.position.set(0, -0.12, 0);
    scene.add(bench);

    const benchEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(8.84, 0.26, 4.64)),
      new THREE.LineBasicMaterial({ color: 0x1e3a5f }),
    );
    benchEdges.position.set(0, -0.12, 0);
    scene.add(benchEdges);

    const apparatusGroup = new THREE.Group();
    scene.add(apparatusGroup);

    // InstancedMesh for animated conventional charge carriers
    const MAX_CARRIERS = 90;
    const carrierGeo = new THREE.SphereGeometry(0.068, 12, 12);
    const carrierMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    const carrierMesh = new THREE.InstancedMesh(carrierGeo, carrierMat, MAX_CARRIERS);
    carrierMesh.count = 0;
    scene.add(carrierMesh);

    // InstancedMesh for vibrating thermal atomic lattice ions (Mode 1)
    const MAX_LATTICE = 64;
    const latticeGeo = new THREE.SphereGeometry(0.062, 10, 10);
    const latticeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    });
    const latticeMesh = new THREE.InstancedMesh(latticeGeo, latticeMat, MAX_LATTICE);
    latticeMesh.count = 0;
    scene.add(latticeMesh);

    let driftPaths: DriftPath[] = [];
    let latticeSites: LatticeSite[] = [];
    let thermalVibAmp = 0.02;
    let frameNeeded = true;

    const rebuildScene = () => {
      disposeGroup(apparatusGroup);
      driftPaths = [];
      latticeSites = [];
      const { params: p, result: r } = stateRef.current;

      const wireMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.28,
        metalness: 0.72,
      });

      // ------------------------------------------------------------------
      // MODE 1: GEOMETRY & RESISTIVITY (R = ρℓ/A & T-DEPENDENCE)
      // ------------------------------------------------------------------
      if (p.mode === 'geometry_resistivity') {
        const gRes = r.geometry;
        const cylLen = 1.6 + ((p.lengthM - 0.2) / 2.8) * 3.8; // 1.6 to 5.4
        const cylRad = 0.22 + ((p.radiusMm - 0.3) / 2.2) * 0.52; // 0.22 to 0.74
        const yAxis = 1.15;

        // Left & right brass clamps at ±cylLen/2
        apparatusGroup.add(buildTerminalClamp(-cylLen * 0.5 - 0.18, '+', yAxis));
        apparatusGroup.add(buildTerminalClamp(cylLen * 0.5 + 0.18, '−', yAxis));

        // Translucent metallic cylinder so internal lattice & drifting charges are clearly visible
        const cylColor = new THREE.Color(gRes.material.colorHex);
        const cylMat = new THREE.MeshPhysicalMaterial({
          color: cylColor,
          roughness: 0.25,
          metalness: 0.55,
          transparent: true,
          opacity: p.showLatticeMotion ? 0.34 : 0.78,
          depthWrite: !p.showLatticeMotion,
        });
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(cylRad, cylRad, cylLen, 28), cylMat);
        cyl.rotation.z = Math.PI / 2;
        cyl.position.set(0, yAxis, 0);
        apparatusGroup.add(cyl);

        // Cross-section area ring A = πr² on right face
        const areaRing = new THREE.Mesh(
          new THREE.TorusGeometry(cylRad, 0.024, 10, 32),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
        );
        areaRing.rotation.y = Math.PI / 2;
        areaRing.position.set(cylLen * 0.5, yAxis, 0);
        apparatusGroup.add(areaRing);

        // Radiant copper heater coil beneath cylinder (glow scales with temperatureC!)
        const tempNorm = Math.max(0, Math.min(1, (p.temperatureC - 20) / 380));
        thermalVibAmp = 0.015 + tempNorm * 0.085;
        const heaterPts: THREE.Vector3[] = [];
        const coilLen = cylLen * 0.82;
        for (let i = 0; i <= 64; i++) {
          const u = i / 64;
          const x = -coilLen * 0.5 + u * coilLen;
          const z = Math.sin(u * Math.PI * 10) * 0.28;
          heaterPts.push(new THREE.Vector3(x, 0.14, z));
        }
        const heaterCoil = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(heaterPts), 64, 0.036, 8, false),
          new THREE.MeshStandardMaterial({
            color: new THREE.Color().lerpColors(new THREE.Color(0x475569), new THREE.Color(0xff5500), tempNorm),
            emissive: new THREE.Color(0xff4500),
            emissiveIntensity: tempNorm * 2.4,
            roughness: 0.3,
          }),
        );
        apparatusGroup.add(heaterCoil);

        // Length caliper bar along front
        const calZ = 1.05;
        const calMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
        addTubeSegment(
          apparatusGroup,
          new THREE.Vector3(-cylLen * 0.5, 0.12, calZ),
          new THREE.Vector3(cylLen * 0.5, 0.12, calZ),
          0.018,
          calMat,
        );
        const lenLbl = createLabelSprite(
          `ℓ = ${p.lengthM.toFixed(2)} m · A = ${gRes.areaMm2.toFixed(2)} mm²`,
          '#38bdf8',
          'rgba(7, 17, 34, 0.92)',
          0.27,
        );
        lenLbl.position.set(0, 0.42, calZ + 0.18);
        apparatusGroup.add(lenLbl);

        // Top Ohmmeter readout badge
        const rLbl = createLabelSprite(
          `R = ${formatResistance(gRes.resistanceOhm)}  (${gRes.material.name} @ ${p.temperatureC}°C)`,
          tempNorm > 0.45 ? '#fb923c' : '#fbbf24',
          'rgba(7, 17, 34, 0.93)',
          0.3,
        );
        rLbl.position.set(0, yAxis + cylRad + 0.56, 0);
        apparatusGroup.add(rLbl);

        // Populate lattice ion sites inside cylinder
        if (p.showLatticeMotion) {
          const cols = Math.min(8, Math.max(4, Math.round(cylLen * 1.45)));
          const rings = 4;
          for (let ix = 0; ix < cols; ix++) {
            const x = -cylLen * 0.42 + (ix / Math.max(1, cols - 1)) * (cylLen * 0.84);
            for (let ir = 0; ir < rings; ir++) {
              const ang = (ir / rings) * Math.PI * 2 + ix * 0.55;
              const rad = cylRad * 0.52;
              latticeSites.push({
                basePos: new THREE.Vector3(x, yAxis + Math.cos(ang) * rad, Math.sin(ang) * rad),
                phaseOffset: ix * 1.7 + ir * 2.3,
              });
            }
          }
          // Tint lattice ions warmer at high temperature
          latticeMat.color.lerpColors(new THREE.Color(0x38bdf8), new THREE.Color(0xfb7185), tempNorm);
          latticeMat.emissive.lerpColors(new THREE.Color(0x0284c7), new THREE.Color(0xe11d48), tempNorm);
        }

        // Drifting conventional charge carriers along cylinder axis
        const speedNorm = Math.min(2.6, Math.max(0.22, Math.log10(1 + gRes.currentA * 2) * 1.1));
        driftPaths.push({
          start: new THREE.Vector3(-cylLen * 0.48, yAxis, 0),
          end: new THREE.Vector3(cylLen * 0.48, yAxis, 0),
          radius: cylRad * 0.62,
          speed: speedNorm,
        });
      }

      // ------------------------------------------------------------------
      // MODE 2: NONUNIFORM RESISTIVITY INTEGRAL R = ∫ ρ(ℓ)dℓ / A
      // ------------------------------------------------------------------
      else if (p.mode === 'nonuniform_integral') {
        const ig = r.integral;
        const barLen = 5.0;
        const barRad = 0.46;
        const yAxis = 1.15;
        const nSlices = Math.max(4, Math.min(32, Math.round(p.sliceCountN)));
        const sliceW = barLen / nSlices;

        apparatusGroup.add(buildTerminalClamp(-barLen * 0.5 - 0.18, '+', yAxis));
        apparatusGroup.add(buildTerminalClamp(barLen * 0.5 + 0.18, '−', yAxis));

        const maxFactor = Math.max(1.2, evalRhoProfileFactor(p.profile, 1.0, p.gradientBeta));

        for (let i = 0; i < nSlices; i++) {
          const uMid = (i + 0.5) / nSlices;
          const factor = evalRhoProfileFactor(p.profile, uMid, p.gradientBeta);
          const colorNorm = maxFactor > 1.01 ? (factor - 1) / (maxFactor - 1) : 0.25;
          const col = rhoColorForFactor(colorNorm);

          const sliceMesh = new THREE.Mesh(
            new THREE.CylinderGeometry(barRad, barRad, sliceW * 0.92, 24),
            new THREE.MeshStandardMaterial({
              color: col,
              emissive: col,
              emissiveIntensity: 0.22,
              roughness: 0.32,
              metalness: 0.45,
            }),
          );
          sliceMesh.rotation.z = Math.PI / 2;
          sliceMesh.position.set(-barLen * 0.5 + (i + 0.5) * sliceW, yAxis, 0);
          apparatusGroup.add(sliceMesh);
        }

        // Highlighted differential slice ring dR at probeFrac
        const probeX = -barLen * 0.5 + p.probeFrac * barLen;
        const dRRing = new THREE.Mesh(
          new THREE.TorusGeometry(barRad + 0.09, 0.036, 12, 36),
          new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: 0xf59e0b,
            emissiveIntensity: 1.1,
          }),
        );
        dRRing.rotation.y = Math.PI / 2;
        dRRing.position.set(probeX, yAxis, 0);
        apparatusGroup.add(dRRing);

        const probeLbl = createLabelSprite(
          `dR(x=${(p.probeFrac * p.barLengthM).toFixed(2)}m) · ρ=${ig.rhoAtProbeMicroOhmM.toFixed(1)} μΩ·m`,
          '#fbbf24',
          'rgba(7, 17, 34, 0.94)',
          0.28,
        );
        probeLbl.position.set(probeX, yAxis + barRad + 0.62, 0);
        apparatusGroup.add(probeLbl);

        const totalLbl = createLabelSprite(
          `∫ ρ(x)dx / A = ${formatResistance(ig.exactResistanceOhm)}  (N=${nSlices} slices)`,
          '#38bdf8',
          'rgba(7, 17, 34, 0.93)',
          0.28,
        );
        totalLbl.position.set(0, 0.32, 1.15);
        apparatusGroup.add(totalLbl);

        driftPaths.push({
          start: new THREE.Vector3(-barLen * 0.48, yAxis + barRad + 0.16, 0),
          end: new THREE.Vector3(barLen * 0.48, yAxis + barRad + 0.16, 0),
          radius: 0.02,
          speed: 0.85,
        });
      }

      // ------------------------------------------------------------------
      // MODE 3: OHM'S LAW I = ΔV / R & OHMIC VS. NON-OHMIC SPECIMEN BENCH
      // ------------------------------------------------------------------
      else if (p.mode === 'ohms_law_iv') {
        const o = r.ohmsLaw;
        const yWire = 0.28;

        // Variable DC Power Supply on left (-2.65, z=-0.18)
        const psu = buildMeterBox('DC SUPPLY', `${p.deltaVV.toFixed(1)} V`, '#fbbf24');
        psu.position.set(-2.65, 0, -0.18);
        apparatusGroup.add(psu);

        // Series Ammeter top-left (-0.65, z=-1.28)
        const amm = buildMeterBox('AMMETER (A)', `${o.currentA.toFixed(2)} A`, '#38bdf8');
        amm.position.set(-0.65, 0, -1.28);
        apparatusGroup.add(amm);

        // Parallel Voltmeter front-right (1.75, z=1.35)
        const volt = buildMeterBox('VOLTMETER (V)', `${p.deltaVV.toFixed(1)} V`, '#34d399');
        volt.position.set(1.75, 0, 1.35);
        apparatusGroup.add(volt);

        // Specimen Under Test on right (1.75, z=-0.35)
        const specGroup = new THREE.Group();
        specGroup.position.set(1.75, 0.45, -0.35);
        const heatNorm = Math.min(1, o.powerW / 18);

        if (p.specimen === 'ohmic_resistor') {
          // Ceramic color-banded precision resistor + subtle warm glow ring
          const body = new THREE.Mesh(
            new THREE.CylinderGeometry(0.24, 0.24, 1.15, 22),
            new THREE.MeshStandardMaterial({
              color: 0xd6b98c,
              emissive: 0xf97316,
              emissiveIntensity: heatNorm * 0.45,
              roughness: 0.35,
            }),
          );
          body.rotation.z = Math.PI / 2;
          specGroup.add(body);
          [0xd97706, 0x0284c7, 0xef4444, 0xfbbf24].forEach((col, i) => {
            const band = new THREE.Mesh(
              new THREE.CylinderGeometry(0.25, 0.25, 0.08, 20),
              new THREE.MeshStandardMaterial({ color: col }),
            );
            band.rotation.z = Math.PI / 2;
            band.position.x = -0.36 + i * 0.24;
            specGroup.add(band);
          });
        } else if (p.specimen === 'tungsten_filament') {
          // Glowing incandescent glass bulb with radiant tungsten coil
          const glow = Math.min(1, Math.pow(o.powerW / 10, 0.55));
          const filCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.35, -0.1, 0),
            new THREE.Vector3(-0.15, 0.28, 0.08),
            new THREE.Vector3(0.0, 0.38, 0),
            new THREE.Vector3(0.15, 0.28, -0.08),
            new THREE.Vector3(0.35, -0.1, 0),
          ]);
          const fil = new THREE.Mesh(
            new THREE.TubeGeometry(filCurve, 22, 0.032, 8, false),
            new THREE.MeshStandardMaterial({
              color: 0xfffbeb,
              emissive: 0xffb703,
              emissiveIntensity: glow * 3.8,
            }),
          );
          specGroup.add(fil);

          const globe = new THREE.Mesh(
            new THREE.SphereGeometry(0.52, 24, 24),
            new THREE.MeshPhysicalMaterial({
              color: 0xfffbeb,
              emissive: 0xf59e0b,
              emissiveIntensity: glow * 0.55,
              transparent: true,
              opacity: 0.36,
              depthWrite: false,
            }),
          );
          globe.position.y = 0.16;
          specGroup.add(globe);
        } else {
          // Semiconductor Diode / NTC package with glowing forward-conduction ring
          const body = new THREE.Mesh(
            new THREE.CylinderGeometry(0.24, 0.24, 1.05, 20),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.5 }),
          );
          body.rotation.z = Math.PI / 2;
          specGroup.add(body);
          const cathodeBand = new THREE.Mesh(
            new THREE.CylinderGeometry(0.25, 0.25, 0.14, 20),
            new THREE.MeshStandardMaterial({
              color: 0x38bdf8,
              emissive: 0x38bdf8,
              emissiveIntensity: Math.min(1.6, o.currentA * 0.6),
            }),
          );
          cathodeBand.rotation.z = Math.PI / 2;
          cathodeBand.position.x = 0.34;
          specGroup.add(cathodeBand);
        }

        const specLbl = createLabelSprite(
          `${o.specimenLabel} · T ≈ ${o.estimatedTempC.toFixed(0)}°C`,
          o.isOhmic ? '#38bdf8' : '#fb923c',
          'rgba(7, 17, 34, 0.94)',
          0.27,
        );
        specLbl.position.set(0, 1.05, 0);
        specGroup.add(specLbl);
        apparatusGroup.add(specGroup);

        // Copper connecting loop wires (routed cleanly outside meter faceplates)
        const pts = [
          new THREE.Vector3(-2.65, yWire, -0.56),
          new THREE.Vector3(-2.65, yWire, -1.28),
          new THREE.Vector3(2.85, yWire, -1.28),
          new THREE.Vector3(2.85, yWire, -0.35),
          new THREE.Vector3(2.35, yWire, -0.35),
        ];
        const ptsRet = [
          new THREE.Vector3(1.15, yWire, -0.35),
          new THREE.Vector3(0.45, yWire, -0.35),
          new THREE.Vector3(0.45, yWire, 0.92),
          new THREE.Vector3(-2.65, yWire, 0.92),
          new THREE.Vector3(-2.65, yWire, 0.22),
        ];
        for (let i = 0; i < pts.length - 1; i++) addTubeSegment(apparatusGroup, pts[i], pts[i + 1], 0.038, wireMat);
        for (let i = 0; i < ptsRet.length - 1; i++) addTubeSegment(apparatusGroup, ptsRet[i], ptsRet[i + 1], 0.038, wireMat);

        // Parallel voltmeter leads
        const vMat = new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.4 });
        addTubeSegment(apparatusGroup, new THREE.Vector3(1.15, yWire, -0.35), new THREE.Vector3(1.15, yWire, 1.35), 0.024, vMat);
        addTubeSegment(apparatusGroup, new THREE.Vector3(2.35, yWire, -0.35), new THREE.Vector3(2.35, yWire, 1.35), 0.024, vMat);

        if (o.currentA > 0.01) {
          const spd = Math.min(2.8, Math.max(0.25, o.currentA * 0.65));
          driftPaths.push({ start: new THREE.Vector3(-2.65, yWire, -1.28), end: new THREE.Vector3(-1.32, yWire, -1.28), radius: 0.012, speed: spd });
          driftPaths.push({ start: new THREE.Vector3(0.02, yWire, -1.28), end: new THREE.Vector3(2.85, yWire, -1.28), radius: 0.012, speed: spd });
          driftPaths.push({ start: new THREE.Vector3(0.45, yWire, 0.92), end: new THREE.Vector3(-2.65, yWire, 0.92), radius: 0.012, speed: spd });
        }
      }

      // ------------------------------------------------------------------
      // MODE 4: UNKNOWN RESISTIVITY METER-BRIDGE LAB (Skill 3.A & 2.B)
      // ------------------------------------------------------------------
      else {
        const ul = r.unknownLab;
        const railLen = 5.4;
        const startX = -railLen * 0.5;
        const probeX = startX + (p.probeLengthM / 2.0) * railLen;
        const wireY = 0.72;

        // Calibrated Meterstick Rail (0.0 m to 2.0 m)
        const ruler = new THREE.Mesh(
          new THREE.BoxGeometry(railLen + 0.4, 0.16, 0.55),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.3 }),
        );
        ruler.position.set(0, 0.08, 0.25);
        apparatusGroup.add(ruler);

        // Tick marks every 0.4 m
        for (let k = 0; k <= 5; k++) {
          const tx = startX + (k / 5) * railLen;
          const tick = new THREE.Mesh(
            new THREE.BoxGeometry(0.03, 0.04, 0.24),
            new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
          );
          tick.position.set(tx, 0.18, 0.36);
          apparatusGroup.add(tick);
        }

        // Fixed anchor clamp at x = 0 m
        apparatusGroup.add(buildTerminalClamp(startX - 0.16, '+', wireY));

        // Unknown Cylindrical Alloy Wire stretched from 0 to 2.0 m
        const sampleCol = new THREE.Color(ul.sample.colorHex);
        const activeWireMat = new THREE.MeshStandardMaterial({
          color: sampleCol,
          emissive: sampleCol,
          emissiveIntensity: 0.45,
          roughness: 0.25,
          metalness: 0.75,
        });
        const inactiveWireMat = new THREE.MeshStandardMaterial({
          color: 0x475569,
          roughness: 0.55,
          metalness: 0.5,
        });

        addTubeSegment(
          apparatusGroup,
          new THREE.Vector3(startX, wireY, 0),
          new THREE.Vector3(probeX, wireY, 0),
          0.075,
          activeWireMat,
        );
        addTubeSegment(
          apparatusGroup,
          new THREE.Vector3(probeX, wireY, 0),
          new THREE.Vector3(startX + railLen, wireY, 0),
          0.068,
          inactiveWireMat,
        );

        // Movable Brass Sliding Contact Jockey at probeX
        const jockey = new THREE.Group();
        jockey.position.set(probeX, wireY, 0);
        const knife = new THREE.Mesh(
          new THREE.ConeGeometry(0.14, 0.42, 16),
          new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.88, roughness: 0.22 }),
        );
        knife.rotation.x = Math.PI;
        knife.position.y = 0.26;
        jockey.add(knife);
        const handle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.09, 0.48, 16),
          new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 }),
        );
        handle.position.y = 0.66;
        jockey.add(handle);
        const jLbl = createLabelSprite(
          `Probe ℓ = ${p.probeLengthM.toFixed(2)} m`,
          '#fbbf24',
          'rgba(7, 17, 34, 0.94)',
          0.27,
        );
        jLbl.position.set(0, 1.28, 0);
        jockey.add(jLbl);
        apparatusGroup.add(jockey);

        // Digital Ammeter & Ohmmeter Readouts on back bench
        const amm = buildMeterBox('AMMETER', `${ul.measuredCurrentA.toFixed(2)} A`, '#38bdf8');
        amm.position.set(-1.35, 0, -1.25);
        apparatusGroup.add(amm);

        const ohm = buildMeterBox('R = ΔV / I', formatResistance(ul.measuredResistanceOhm), '#34d399');
        ohm.position.set(1.35, 0, -1.25);
        apparatusGroup.add(ohm);

        // Active current beads along tested length [startX, probeX]
        driftPaths.push({
          start: new THREE.Vector3(startX + 0.05, wireY + 0.09, 0),
          end: new THREE.Vector3(probeX - 0.05, wireY + 0.09, 0),
          radius: 0.015,
          speed: Math.min(2.6, Math.max(0.3, ul.measuredCurrentA * 0.45)),
        });
      }

      frameNeeded = true;
    };

    rebuildRef.current = rebuildScene;
    rebuildScene();

    const onControlsChange = () => {
      frameNeeded = true;
    };
    controls.addEventListener('change', onControlsChange);

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || 1200;
      const h = container.clientHeight || 800;
      const asp = w / h;
      perspCam.aspect = asp;
      perspCam.updateProjectionMatrix();
      orthoCam.left = -orthoHalfH * asp;
      orthoCam.right = orthoHalfH * asp;
      orthoCam.top = orthoHalfH;
      orthoCam.bottom = -orthoHalfH;
      orthoCam.updateProjectionMatrix();
      renderer.setSize(w, h);
      frameNeeded = true;
    });
    resizeObserver.observe(container);

    let disposed = false;
    let rafId = 0;
    let phase = 0;
    let lastTime = performance.now();
    const dummy = new THREE.Object3D();
    const tmpPos = new THREE.Vector3();

    const updateParticles = (dt: number) => {
      const { params: p } = stateRef.current;
      if (p.isPlaying) {
        phase += dt;
      }

      // 1. Update vibrating lattice ions
      if (latticeSites.length > 0 && p.showLatticeMotion) {
        let lIdx = 0;
        for (const site of latticeSites) {
          if (lIdx >= MAX_LATTICE) break;
          const t = phase * 9.5 + site.phaseOffset;
          dummy.position.set(
            site.basePos.x + Math.sin(t * 1.13) * thermalVibAmp,
            site.basePos.y + Math.cos(t * 1.41) * thermalVibAmp,
            site.basePos.z + Math.sin(t * 0.87) * thermalVibAmp,
          );
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          latticeMesh.setMatrixAt(lIdx, dummy.matrix);
          lIdx++;
        }
        latticeMesh.count = lIdx;
        latticeMesh.instanceMatrix.needsUpdate = true;
      } else {
        latticeMesh.count = 0;
      }

      // 2. Update conventional current beads
      let cIdx = 0;
      if (p.showVectorField) {
        for (const path of driftPaths) {
          const count = Math.min(24, Math.max(5, Math.round(path.start.distanceTo(path.end) * 4.5)));
          for (let i = 0; i < count && cIdx < MAX_CARRIERS; i++) {
            const frac = (i / count + phase * path.speed * 0.25) % 1;
            tmpPos.lerpVectors(path.start, path.end, frac);
            const ang = i * 2.1;
            const rOff = path.radius * ((i % 3) / 3);
            dummy.position.set(
              tmpPos.x,
              tmpPos.y + Math.cos(ang) * rOff,
              tmpPos.z + Math.sin(ang) * rOff,
            );
            dummy.scale.setScalar(1);
            dummy.updateMatrix();
            carrierMesh.setMatrixAt(cIdx, dummy.matrix);
            cIdx++;
          }
        }
      }
      carrierMesh.count = cIdx;
      carrierMesh.instanceMatrix.needsUpdate = true;
    };

    const scheduleNext = (delayMs = 0) => {
      if (disposed) return;
      if (delayMs > 0) {
        window.setTimeout(() => {
          if (!disposed) rafId = requestAnimationFrame(animate);
        }, delayMs);
      } else {
        rafId = requestAnimationFrame(animate);
      }
    };

    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const { params: p, viewMode: vm } = stateRef.current;
      const animActive = p.isPlaying && (driftPaths.length > 0 || latticeSites.length > 0);
      if (animActive) {
        updateParticles(dt);
        frameNeeded = true;
      } else if (frameNeeded) {
        updateParticles(0);
      }

      if (vm === '3d') controls.update();

      if (frameNeeded) {
        frameNeeded = false;
        renderer.render(scene, vm === '3d' ? perspCam : orthoCam);
      }

      scheduleNext(isSoftwareGl ? 60 : 0);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      controls.removeEventListener('change', onControlsChange);
      unregisterSceneCamera();
      controls.dispose();
      resizeObserver.disconnect();
      disposeGroup(apparatusGroup);
      carrierGeo.dispose();
      carrierMat.dispose();
      latticeGeo.dispose();
      latticeMat.dispose();
      benchTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 w-full h-full bg-[var(--surface-canvas)] select-none"
      aria-label="Topic 11.3 Resistance, Resistivity, and Ohm's Law 3D Viewport"
    />
  );
}
