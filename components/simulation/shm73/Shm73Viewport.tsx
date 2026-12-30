'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  computeShm73Metrics,
  evaluateShm73AtTime,
  type Shm73Params,
} from '@/lib/physics/shm-7-3';

interface Shm73ViewportProps {
  params: Shm73Params;
  simTimeRef: React.MutableRefObject<number>;
  isPlaying: boolean;
  playbackSpeed: number;
  externalViewMode?: '3d' | '2d';
  onTimeTick?: (t: number) => void;
}

/**
 * Sleek floating canvas badge sprite.
 */
function createBadgeSprite(
  text: string,
  accentColor: string,
  width = 270,
  height = 50
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(4, 15, 13, 0.90)';
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2.4;
    const r = 10;
    ctx.beginPath();
    ctx.moveTo(r, 4);
    ctx.lineTo(width - r, 4);
    ctx.quadraticCurveTo(width - 4, 4, width - 4, r);
    ctx.lineTo(width - 4, height - r);
    ctx.quadraticCurveTo(width - 4, height - 4, width - r, height - 4);
    ctx.lineTo(r, height - 4);
    ctx.quadraticCurveTo(4, height - 4, 4, height - r);
    ctx.lineTo(4, r);
    ctx.quadraticCurveTo(4, 4, r, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ecfdf5';
    ctx.font = '700 20px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, width / 2, height / 2 + 1);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(width / 205, height / 205, 1);
  return sprite;
}

/**
 * Unit-length (0 -> 1 along +X) helical coil geometry stretched via mesh.scale.x with zero GC.
 */
function createUnitHelixGeometry(
  coils: number,
  coilRadius: number,
  wireRadius: number
): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const lead = 0.06;
  const totalSteps = coils * 10;
  pts.push(new THREE.Vector3(0, 0, 0));
  pts.push(new THREE.Vector3(lead, 0, 0));
  for (let i = 0; i <= totalSteps; i += 1) {
    const u = i / totalSteps;
    const x = lead + u * (1 - 2 * lead);
    const angle = u * coils * Math.PI * 2;
    pts.push(
      new THREE.Vector3(
        x,
        Math.sin(angle) * coilRadius,
        Math.cos(angle) * coilRadius
      )
    );
  }
  pts.push(new THREE.Vector3(1 - lead, 0, 0));
  pts.push(new THREE.Vector3(1, 0, 0));
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, coils * 7, wireRadius, 6, false);
}

/**
 * Composite precision oscillator carriage block.
 */
function createOscillatorBlock(
  primaryHex: number,
  accentHex: number,
  sizeScale = 1.0
): THREE.Group {
  const group = new THREE.Group();
  const w = 0.56 * sizeScale;
  const h = 0.44 * sizeScale;
  const d = 0.5 * sizeScale;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: primaryHex,
    metalness: 0.45,
    roughness: 0.28,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.72,
    roughness: 0.34,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.7,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
  body.position.y = h / 2 + 0.04;
  group.add(body);

  const sled = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.08, 0.06, d + 0.06),
    trimMat
  );
  sled.position.y = 0.03;
  group.add(sled);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, h + 0.04, d + 0.04),
    glowMat
  );
  stripe.position.y = h / 2 + 0.04;
  group.add(stripe);

  const hook = new THREE.Mesh(
    new THREE.TorusGeometry(0.065, 0.017, 8, 16),
    trimMat
  );
  hook.position.set(-w / 2 - 0.04, h * 0.48 + 0.04, 0);
  group.add(hook);

  group.userData.halfWidth = w / 2;
  group.userData.hookHeight = h * 0.48 + 0.04;
  group.userData.topY = h + 0.08;
  return group;
}

/**
 * Reusable horizontal 3D vector arrow (shaft + cone tip) updated with zero allocations.
 */
interface DynamicArrow1D {
  group: THREE.Group;
  shaft: THREE.Mesh;
  tip: THREE.Mesh;
}

function createDynamicArrow1D(colorHex: number): DynamicArrow1D {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.6,
    roughness: 0.28,
    metalness: 0.2,
  });

  // Unit-length shaft along +X starting at 0
  const shaftGeo = new THREE.CylinderGeometry(0.026, 0.026, 1, 10);
  shaftGeo.rotateZ(-Math.PI / 2);
  shaftGeo.translate(0.5, 0, 0);
  const shaft = new THREE.Mesh(shaftGeo, mat);
  group.add(shaft);

  // Cone pointing along +X
  const tipGeo = new THREE.ConeGeometry(0.075, 0.19, 12);
  tipGeo.rotateZ(-Math.PI / 2);
  const tip = new THREE.Mesh(tipGeo, mat);
  group.add(tip);

  return { group, shaft, tip };
}

function updateDynamicArrow1D(
  arrow: DynamicArrow1D | undefined,
  originX: number,
  originY: number,
  originZ: number,
  signedLength: number
) {
  if (!arrow) return;
  const mag = Math.abs(signedLength);
  if (mag < 0.06) {
    arrow.group.visible = false;
    return;
  }
  arrow.group.visible = true;
  arrow.group.position.set(originX, originY, originZ);
  const dir = signedLength >= 0 ? 1 : -1;
  arrow.group.rotation.y = dir >= 0 ? 0 : Math.PI;
  const shaftLen = Math.max(0.04, mag - 0.16);
  arrow.shaft.scale.set(shaftLen, 1, 1);
  arrow.tip.position.set(shaftLen + 0.08, 0, 0);
}

function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).geometry) {
      (child as THREE.Mesh).geometry.dispose();
    }
    const mat = (child as THREE.Mesh).material;
    if (mat) {
      const mats = Array.isArray(mat) ? mat : [mat];
      for (const m of mats) {
        const sm = m as THREE.SpriteMaterial;
        if (sm.map) sm.map.dispose();
        m.dispose();
      }
    }
  });
}

export default function Shm73Viewport({
  params,
  simTimeRef,
  isPlaying,
  playbackSpeed,
  externalViewMode = '3d',
  onTimeTick,
}: Shm73ViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const paramsRef = useRef(params);
  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(playbackSpeed);
  const onTimeTickRef = useRef(onTimeTick);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const sceneRootRef = useRef<THREE.Group | null>(null);
  const [sceneReady, setSceneReady] = useState(false);

  const rigHandlesRef = useRef<{
    // Mode 1 & 2 primary oscillator
    blockA?: THREE.Group;
    springA?: THREE.Mesh;
    anchorAX?: number;
    eqX?: number;
    arrowX?: DynamicArrow1D;
    arrowV?: DynamicArrow1D;
    arrowA?: DynamicArrow1D;
    // Mode 2 3D Phase-Space & ODE Slope Board dots
    phaseDot?: THREE.Mesh;
    phaseCenter?: THREE.Vector3;
    phaseRx?: number;
    phaseRy?: number;
    odeDot?: THREE.Mesh;
    odeCenter?: THREE.Vector3;
    odeHalfSpan?: number;
    // Mode 3 Comparator B
    blockB?: THREE.Group;
    springB?: THREE.Mesh;
    anchorBX?: number;
    arrowVA?: DynamicArrow1D;
    arrowAA?: DynamicArrow1D;
    arrowVB?: DynamicArrow1D;
    arrowAB?: DynamicArrow1D;
    // Mode 4 Driven Resonance Apparatus
    crankWheel?: THREE.Group;
    driverCollar?: THREE.Mesh;
    drivenSpring?: THREE.Mesh;
    drivenBlock?: THREE.Group;
    drivenArrowV?: DynamicArrow1D;
    resonanceHalo?: THREE.Mesh;
  }>({});

  // Sync live animation refs safely inside effect (React 19 strict rules)
  useEffect(() => {
    paramsRef.current = params;
    isPlayingRef.current = isPlaying;
    speedRef.current = playbackSpeed;
    onTimeTickRef.current = onTimeTick;
  }, [params, isPlaying, playbackSpeed, onTimeTick]);

  // Apply 3D / 2D camera framing cleanly per mode
  useEffect(() => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const mode = params.mode;

    if (externalViewMode === '2d') {
      if (mode === 'ode_phase_lab') {
        cam.position.set(0, 1.85, 11.4);
        ctrl.target.set(0, 1.55, 0);
      } else if (mode === 'amplitude_compare') {
        cam.position.set(0.1, 1.4, 11.2);
        ctrl.target.set(0.1, 0.9, 0);
      } else {
        cam.position.set(0.15, 1.5, 10.8);
        ctrl.target.set(0.15, 1.15, 0);
      }
      ctrl.enableRotate = false;
    } else {
      if (mode === 'kinematics_landmarks') {
        cam.position.set(0.5, 3.1, 10.6);
        ctrl.target.set(0.15, 0.95, 0);
      } else if (mode === 'ode_phase_lab') {
        cam.position.set(0.45, 2.75, 11.2);
        ctrl.target.set(0, 1.55, 0);
      } else if (mode === 'amplitude_compare') {
        cam.position.set(0.65, 3.9, 11.0);
        ctrl.target.set(0.05, 0.75, 0);
      } else {
        cam.position.set(0.45, 3.2, 11.2);
        ctrl.target.set(0.1, 1.05, 0);
      }
      ctrl.enableRotate = true;
    }
    ctrl.update();
  }, [externalViewMode, params.mode, sceneReady]);

  // Rebuild 3D apparatus whenever structural parameters change
  useEffect(() => {
    const root = sceneRootRef.current;
    if (!root) return;

    while (root.children.length > 0) {
      const child = root.children[0];
      root.remove(child);
      disposeObject3D(child);
    }
    rigHandlesRef.current = {};

    const metrics = computeShm73Metrics(params);
    const mode = params.mode;

    // Laboratory studio floor & calibrated grid
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 16),
      new THREE.MeshStandardMaterial({
        color: 0x05110f,
        roughness: 0.9,
        metalness: 0.12,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    root.add(floor);

    const gridColor =
      mode === 'resonance_driver' && metrics.isNearResonance
        ? 0xf59e0b
        : 0x10b981;
    const grid = new THREE.GridHelper(16, 32, gridColor, 0x0e2a24);
    grid.position.y = -0.01;
    root.add(grid);

    const railMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.72,
      roughness: 0.34,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.82,
      roughness: 0.24,
    });
    const springMat = new THREE.MeshStandardMaterial({
      color: 0xd1fae5,
      metalness: 0.85,
      roughness: 0.22,
    });

    // =====================================================================
    // MODE 1: Kinematics & Extrema Lab (Live x, v, a 3D Vectors + ±A Gates)
    // =====================================================================
    if (mode === 'kinematics_landmarks') {
      const eqX = 0.55;
      const anchorX = -3.15;
      const ampVisual = Math.min(1.65, params.amplitude * 1.45);

      const track = new THREE.Mesh(
        new THREE.BoxGeometry(7.2, 0.16, 0.95),
        railMat
      );
      track.position.set(0.25, 0.08, 0);
      root.add(track);

      const anchorWall = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 1.0, 0.98),
        steelMat
      );
      anchorWall.position.set(anchorX - 0.13, 0.5, 0);
      root.add(anchorWall);

      // Equilibrium x = 0 laser strip + vertical gateposts at -A and +A
      const eqStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.19, 1.05),
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x10b981,
          emissiveIntensity: 0.8,
        })
      );
      eqStrip.position.set(eqX, 0.09, 0);
      root.add(eqStrip);

      const gateMat = new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xf43f5e,
        emissiveIntensity: 0.45,
      });
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.045, 0.58, 0.06),
          gateMat
        );
        post.position.set(eqX + side * ampVisual, 0.35, -0.44);
        root.add(post);

        const gBadge = createBadgeSprite(
          side < 0 ? '−A (v=0, +a_max)' : '+A (v=0, −a_max)',
          '#f43f5e',
          240,
          44
        );
        gBadge.position.set(
          eqX + side * Math.max(ampVisual + 0.2, 1.45),
          0.98,
          -0.44
        );
        root.add(gBadge);
      }

      const eqBadge = createBadgeSprite('x = 0 (v_max, a=0)', '#10b981', 250, 44);
      eqBadge.position.set(eqX, -0.04, 0.92);
      root.add(eqBadge);

      // Mass carriage + helical spring
      const blockA = createOscillatorBlock(0x10b981, 0x34d399, 1.08);
      blockA.position.set(eqX, 0.16, 0);
      root.add(blockA);

      const springA = new THREE.Mesh(
        createUnitHelixGeometry(11, 0.12, 0.022),
        springMat
      );
      springA.position.set(
        anchorX,
        0.16 + (blockA.userData.hookHeight as number),
        0
      );
      root.add(springA);

      // Dynamic 3D vectors: x (emerald), v (sky), a (rose)
      const arrowX = createDynamicArrow1D(0x34d399);
      const arrowV = createDynamicArrow1D(0x38bdf8);
      const arrowA = createDynamicArrow1D(0xfb7185);
      root.add(arrowX.group, arrowV.group, arrowA.group);

      // Vector Legend Badges above track
      const legV = createBadgeSprite(
        `v (cyan) • v_max = ${metrics.vMaxA.toFixed(2)} m/s`,
        '#38bdf8',
        310,
        46
      );
      legV.position.set(-1.15, 1.85, -0.35);
      root.add(legV);

      const legA = createBadgeSprite(
        `a (rose) • a_max = ${metrics.aMaxA.toFixed(2)} m/s²`,
        '#fb7185',
        310,
        46
      );
      legA.position.set(1.75, 1.85, -0.35);
      root.add(legA);

      rigHandlesRef.current = {
        blockA,
        springA,
        anchorAX: anchorX,
        eqX,
        arrowX,
        arrowV,
        arrowA,
      };
    }

    // =====================================================================
    // MODE 2: Differential Equation (d²x/dt² = -ω²x) & Phase-Space Portrait
    // =====================================================================
    if (mode === 'ode_phase_lab') {
      const eqX = 0.45;
      const anchorX = -2.85;

      // Foreground horizontal oscillator track
      const track = new THREE.Mesh(
        new THREE.BoxGeometry(6.6, 0.14, 0.72),
        railMat
      );
      track.position.set(0.25, 0.07, 1.15);
      root.add(track);

      const anchorWall = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.76, 0.76),
        steelMat
      );
      anchorWall.position.set(anchorX - 0.11, 0.38, 1.15);
      root.add(anchorWall);

      const blockA = createOscillatorBlock(0x10b981, 0x34d399, 0.94);
      blockA.position.set(eqX, 0.14, 1.15);
      root.add(blockA);

      const springA = new THREE.Mesh(
        createUnitHelixGeometry(10, 0.1, 0.02),
        springMat
      );
      springA.position.set(
        anchorX,
        0.14 + (blockA.userData.hookHeight as number),
        1.15
      );
      root.add(springA);

      // BACK-LEFT BOARD: Phase-Space Ellipse (v vs. x)
      const phaseCenter = new THREE.Vector3(-1.85, 2.05, -0.85);
      const boardMat = new THREE.MeshStandardMaterial({
        color: 0x061916,
        roughness: 0.9,
        side: THREE.DoubleSide,
      });
      const phaseBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(2.9, 2.3),
        boardMat
      );
      phaseBoard.position.copy(phaseCenter);
      root.add(phaseBoard);

      const phaseBorder = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(phaseCenter.x - 1.45, phaseCenter.y - 1.15, phaseCenter.z + 0.02),
          new THREE.Vector3(phaseCenter.x + 1.45, phaseCenter.y - 1.15, phaseCenter.z + 0.02),
          new THREE.Vector3(phaseCenter.x + 1.45, phaseCenter.y + 1.15, phaseCenter.z + 0.02),
          new THREE.Vector3(phaseCenter.x - 1.45, phaseCenter.y + 1.15, phaseCenter.z + 0.02),
        ]),
        new THREE.LineBasicMaterial({ color: 0x0ea5e9 })
      );
      root.add(phaseBorder);

      const axisMat = new THREE.LineBasicMaterial({ color: 0x1e4d42 });
      root.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(phaseCenter.x - 1.3, phaseCenter.y, phaseCenter.z + 0.02),
            new THREE.Vector3(phaseCenter.x + 1.3, phaseCenter.y, phaseCenter.z + 0.02),
          ]),
          axisMat
        ),
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(phaseCenter.x, phaseCenter.y - 1.0, phaseCenter.z + 0.02),
            new THREE.Vector3(phaseCenter.x, phaseCenter.y + 1.0, phaseCenter.z + 0.02),
          ]),
          axisMat
        )
      );

      // Phase ellipse curve
      const phaseRx = Math.min(1.05, 0.35 + params.amplitude * 0.52);
      const phaseRy = Math.min(0.88, 0.25 + metrics.vMaxA * 0.14);
      const ellipsePts: THREE.Vector3[] = [];
      for (let i = 0; i <= 64; i += 1) {
        const th = (i / 64) * Math.PI * 2;
        ellipsePts.push(
          new THREE.Vector3(
            phaseCenter.x + Math.cos(th) * phaseRx,
            phaseCenter.y + Math.sin(th) * phaseRy,
            phaseCenter.z + 0.03
          )
        );
      }
      root.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(ellipsePts),
          new THREE.LineBasicMaterial({ color: 0x38bdf8 })
        )
      );

      const phaseDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 16, 16),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.9,
        })
      );
      phaseDot.position.set(phaseCenter.x + phaseRx, phaseCenter.y, phaseCenter.z + 0.06);
      root.add(phaseDot);

      const phaseBadge = createBadgeSprite(
        `Phase Ellipse: v vs. x (v_max=${metrics.vMaxA.toFixed(1)})`,
        '#38bdf8',
        340,
        46
      );
      phaseBadge.position.set(phaseCenter.x, phaseCenter.y - 1.32, phaseCenter.z + 0.1);
      root.add(phaseBadge);

      // BACK-RIGHT BOARD: ODE Line (a = -omega^2 * x)
      const odeCenter = new THREE.Vector3(1.85, 2.05, -0.85);
      const odeBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(2.9, 2.3),
        boardMat
      );
      odeBoard.position.copy(odeCenter);
      root.add(odeBoard);

      const odeBorder = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(odeCenter.x - 1.45, odeCenter.y - 1.15, odeCenter.z + 0.02),
          new THREE.Vector3(odeCenter.x + 1.45, odeCenter.y - 1.15, odeCenter.z + 0.02),
          new THREE.Vector3(odeCenter.x + 1.45, odeCenter.y + 1.15, odeCenter.z + 0.02),
          new THREE.Vector3(odeCenter.x - 1.45, odeCenter.y + 1.15, odeCenter.z + 0.02),
        ]),
        new THREE.LineBasicMaterial({ color: 0xf43f5e })
      );
      root.add(odeBorder);

      root.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(odeCenter.x - 1.3, odeCenter.y, odeCenter.z + 0.02),
            new THREE.Vector3(odeCenter.x + 1.3, odeCenter.y, odeCenter.z + 0.02),
          ]),
          axisMat
        ),
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(odeCenter.x, odeCenter.y - 1.0, odeCenter.z + 0.02),
            new THREE.Vector3(odeCenter.x, odeCenter.y + 1.0, odeCenter.z + 0.02),
          ]),
          axisMat
        )
      );

      // Straight negative-slope ODE line: slope reflects -omega^2
      const odeHalfSpan = 0.95;
      const slopeVis = Math.min(0.88, 0.25 + (metrics.omegaA / 6.5) * 0.65);
      root.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(
              odeCenter.x - odeHalfSpan,
              odeCenter.y + slopeVis,
              odeCenter.z + 0.03
            ),
            new THREE.Vector3(
              odeCenter.x + odeHalfSpan,
              odeCenter.y - slopeVis,
              odeCenter.z + 0.03
            ),
          ]),
          new THREE.LineBasicMaterial({ color: 0xfb7185 })
        )
      );

      const odeDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 16, 16),
        new THREE.MeshStandardMaterial({
          color: 0xfb7185,
          emissive: 0xf43f5e,
          emissiveIntensity: 0.9,
        })
      );
      odeDot.position.set(
        odeCenter.x + odeHalfSpan,
        odeCenter.y - slopeVis,
        odeCenter.z + 0.06
      );
      root.add(odeDot);

      const odeBadge = createBadgeSprite(
        `ODE: a = −ω²x (slope = ${metrics.odeSlope.toFixed(1)} s⁻²)`,
        '#fb7185',
        355,
        46
      );
      odeBadge.position.set(odeCenter.x, odeCenter.y - 1.32, odeCenter.z + 0.1);
      root.add(odeBadge);

      rigHandlesRef.current = {
        blockA,
        springA,
        anchorAX: anchorX,
        eqX,
        phaseDot,
        phaseCenter,
        phaseRx,
        phaseRy,
        odeDot,
        odeCenter,
        odeHalfSpan,
      };
    }

    // =====================================================================
    // MODE 3: Amplitude Invariance & Dual Scenario Comparator (A vs. B)
    // =====================================================================
    if (mode === 'amplitude_compare') {
      const anchorX = -3.05;
      const eqX = 0.4;

      const buildLane = (
        zPos: number,
        primaryHex: number,
        accentHex: number,
        badgeText: string,
        badgeHex: string
      ) => {
        const track = new THREE.Mesh(
          new THREE.BoxGeometry(7.0, 0.14, 0.78),
          railMat
        );
        track.position.set(0.25, 0.07, zPos);
        root.add(track);

        const wall = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.9, 0.8),
          steelMat
        );
        wall.position.set(anchorX - 0.12, 0.45, zPos);
        root.add(wall);

        const eqMark = new THREE.Mesh(
          new THREE.BoxGeometry(0.036, 0.16, 0.84),
          new THREE.MeshStandardMaterial({
            color: accentHex,
            emissive: accentHex,
            emissiveIntensity: 0.7,
          })
        );
        eqMark.position.set(eqX, 0.08, zPos);
        root.add(eqMark);

        const block = createOscillatorBlock(primaryHex, accentHex, 0.96);
        block.position.set(eqX, 0.14, zPos);
        root.add(block);

        const spring = new THREE.Mesh(
          createUnitHelixGeometry(11, 0.1, 0.02),
          springMat
        );
        spring.position.set(
          anchorX,
          0.14 + (block.userData.hookHeight as number),
          zPos
        );
        root.add(spring);

        const badge = createBadgeSprite(badgeText, badgeHex, 345, 48);
        badge.position.set(-0.95, 1.25, zPos);
        root.add(badge);

        const arrowV = createDynamicArrow1D(0x38bdf8);
        const arrowA = createDynamicArrow1D(0xfb7185);
        root.add(arrowV.group, arrowA.group);

        return { block, spring, arrowV, arrowA };
      };

      const laneA = buildLane(
        -0.95,
        0x10b981,
        0x34d399,
        `A: A=${params.amplitude.toFixed(2)}m • T=${metrics.periodA.toFixed(2)}s • v_max=${metrics.vMaxA.toFixed(1)}`,
        '#10b981'
      );
      const laneB = buildLane(
        0.95,
        0xf59e0b,
        0xfbbf24,
        `B: A=${metrics.amplitudeB.toFixed(2)}m • T=${metrics.periodB.toFixed(2)}s • v_max=${metrics.vMaxB.toFixed(1)}`,
        '#f59e0b'
      );

      rigHandlesRef.current = {
        blockA: laneA.block,
        springA: laneA.spring,
        anchorAX: anchorX,
        eqX,
        arrowVA: laneA.arrowV,
        arrowAA: laneA.arrowA,
        blockB: laneB.block,
        springB: laneB.spring,
        anchorBX: anchorX,
        arrowVB: laneB.arrowV,
        arrowAB: laneB.arrowA,
      };
    }

    // =====================================================================
    // MODE 4: Sinusoidal External Force & Resonance Driver (EK 7.3.A.4)
    // =====================================================================
    if (mode === 'resonance_driver') {
      const eqX = 1.05;
      const driverBaseX = -2.25;

      // Optical track
      const track = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 0.15, 0.92),
        railMat
      );
      track.position.set(0.35, 0.075, 0);
      root.add(track);

      // Motorized Sinusoidal Crank Wheel Housing on the left
      const motorBase = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 1.05, 0.95),
        steelMat
      );
      motorBase.position.set(-3.1, 0.525, 0);
      root.add(motorBase);

      const crankWheel = new THREE.Group();
      crankWheel.position.set(-2.95, 0.58, 0.52);
      const wheelDisk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.36, 0.09, 24),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0ea5e9,
          emissiveIntensity: 0.35,
          metalness: 0.6,
          roughness: 0.25,
        })
      );
      wheelDisk.rotation.x = Math.PI / 2;
      crankWheel.add(wheelDisk);

      const crankPin = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 14, 14),
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.8,
        })
      );
      crankPin.position.set(0.24, 0, 0.07);
      crankWheel.add(crankPin);
      root.add(crankWheel);

      // Reciprocating driver collar pushing/pulling left end of spring
      const driverCollar = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.62, 0.56),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.45,
          metalness: 0.5,
          roughness: 0.25,
        })
      );
      driverCollar.position.set(driverBaseX, 0.45, 0);
      root.add(driverCollar);

      // Steady-state amplitude envelope gates around equilibrium
      const clampedEnvVis = Math.min(1.85, metrics.steadyStateAmp * 1.45);
      const haloColor = metrics.isNearResonance ? 0xf59e0b : 0x10b981;
      const envMat = new THREE.MeshStandardMaterial({
        color: haloColor,
        emissive: haloColor,
        emissiveIntensity: metrics.isNearResonance ? 0.85 : 0.4,
      });
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 0.72, 0.08),
          envMat
        );
        post.position.set(eqX + side * clampedEnvVis, 0.45, -0.44);
        root.add(post);
      }

      // Resonance Halo Ring on floor around oscillator
      const resonanceHalo = new THREE.Mesh(
        new THREE.TorusGeometry(Math.max(0.75, clampedEnvVis + 0.35), 0.045, 10, 48),
        new THREE.MeshStandardMaterial({
          color: haloColor,
          emissive: haloColor,
          emissiveIntensity: metrics.isNearResonance ? 0.9 : 0.3,
        })
      );
      resonanceHalo.rotation.x = Math.PI / 2;
      resonanceHalo.position.set(eqX, 0.03, 0);
      root.add(resonanceHalo);

      // Driven mass block + coiled spring
      const drivenBlock = createOscillatorBlock(
        metrics.isNearResonance ? 0xf59e0b : 0x10b981,
        metrics.isNearResonance ? 0xfbbf24 : 0x34d399,
        1.05
      );
      drivenBlock.position.set(eqX, 0.15, 0);
      root.add(drivenBlock);

      const drivenSpring = new THREE.Mesh(
        createUnitHelixGeometry(11, 0.11, 0.021),
        springMat
      );
      drivenSpring.position.set(
        driverBaseX + 0.11,
        0.15 + (drivenBlock.userData.hookHeight as number),
        0
      );
      root.add(drivenSpring);

      const drivenArrowV = createDynamicArrow1D(0x38bdf8);
      root.add(drivenArrowV.group);

      const driverBadge = createBadgeSprite(
        `Driver: f_d = ${metrics.driveFreqHz.toFixed(2)} Hz`,
        '#38bdf8',
        280,
        46
      );
      driverBadge.position.set(-2.55, 1.38, 0);
      root.add(driverBadge);

      const resBadge = createBadgeSprite(
        metrics.isNearResonance
          ? `RESONANCE! Gain ${metrics.resonanceGain.toFixed(1)}×`
          : `Natural f₀ = ${metrics.naturalFreqHz.toFixed(2)} Hz • Gain ${metrics.resonanceGain.toFixed(1)}×`,
        metrics.isNearResonance ? '#f59e0b' : '#10b981',
        340,
        48
      );
      resBadge.position.set(eqX, 1.55, 0);
      root.add(resBadge);

      rigHandlesRef.current = {
        crankWheel,
        driverCollar,
        drivenSpring,
        drivenBlock,
        drivenArrowV,
        resonanceHalo,
        eqX,
      };
    }
  }, [params, sceneReady]);

  // Core Three.js renderer + animation loop lifecycle
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const gl =
        probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (gl) {
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        if (dbg) {
          const rName = String(
            gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || ''
          );
          isSoftwareGl =
            /SwiftShader|llvmpipe|Software|Mesa|ANGLE.*Google/i.test(rName);
        }
      }
    } catch {
      isSoftwareGl = false;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b0f0e');
    scene.fog = new THREE.Fog('#0b0f0e', 18, 34);

    const width = container.clientWidth || 1000;
    const height = container.clientHeight || 700;
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    camera.position.set(0.5, 3.1, 10.6);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    let pmrem: THREE.PMREMGenerator | null = null;
    let roomEnv: RoomEnvironment | null = null;
    let envTex: THREE.Texture | null = null;
    if (!isSoftwareGl) {
      pmrem = new THREE.PMREMGenerator(renderer);
      roomEnv = new RoomEnvironment();
      envTex = pmrem.fromScene(roomEnv, 0.04).texture;
      scene.environment = envTex;
    }

    const hemi = new THREE.HemisphereLight(
      0xbef2e6,
      0x051412,
      isSoftwareGl ? 1.25 : 0.85
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(
      0xfff4e0,
      isSoftwareGl ? 1.75 : 1.45
    );
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(0.15, 0.95, 0);
    controls.minDistance = 4.5;
    controls.maxDistance = 18;
    controls.update();
    controlsRef.current = controls;

    const sceneRoot = new THREE.Group();
    scene.add(sceneRoot);
    sceneRootRef.current = sceneRoot;
    setSceneReady(true);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 1000;
      const h = container.clientHeight || 700;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const scratchScale = new THREE.Vector3();
    let lastTs = performance.now();
    let lastHudEmit = 0;
    let disposed = false;
    let rafId = 0;
    let swTimerId: ReturnType<typeof setTimeout> | null = null;

    const updatePose = (tNow: number) => {
      const p = paramsRef.current;
      const metrics = computeShm73Metrics(p);
      const state = evaluateShm73AtTime(p, tNow);
      const h = rigHandlesRef.current;

      if (p.mode === 'kinematics_landmarks') {
        if (h.blockA && h.springA && h.anchorAX !== undefined && h.eqX !== undefined) {
          const ampScale = Math.min(1.65, p.amplitude * 1.45) / Math.max(0.05, p.amplitude);
          const bx = h.eqX + state.xA * ampScale;
          h.blockA.position.x = bx;
          const halfW = (h.blockA.userData.halfWidth as number) || 0.28;
          h.springA.scale.x = Math.max(0.25, bx - halfW - 0.04 - h.anchorAX);

          const vNorm = state.vA / Math.max(metrics.vMaxA, 1e-4);
          const aNorm = state.aA / Math.max(metrics.aMaxA, 1e-4);

          updateDynamicArrow1D(h.arrowX, h.eqX, 0.22, 0.56, state.xA * ampScale);
          updateDynamicArrow1D(h.arrowV, bx, 0.92, 0, vNorm * 1.35);
          updateDynamicArrow1D(h.arrowA, bx, 1.24, 0, aNorm * 1.35);
        }
      } else if (p.mode === 'ode_phase_lab') {
        if (h.blockA && h.springA && h.anchorAX !== undefined && h.eqX !== undefined) {
          const bx = h.eqX + state.xA * 1.25;
          h.blockA.position.x = bx;
          const halfW = (h.blockA.userData.halfWidth as number) || 0.28;
          h.springA.scale.x = Math.max(0.25, bx - halfW - 0.04 - h.anchorAX);
        }
        const xNorm = state.xA / Math.max(p.amplitude, 1e-4);
        const vNorm = state.vA / Math.max(metrics.vMaxA, 1e-4);
        const aNorm = state.aA / Math.max(metrics.aMaxA, 1e-4);

        if (h.phaseDot && h.phaseCenter && h.phaseRx && h.phaseRy) {
          h.phaseDot.position.set(
            h.phaseCenter.x + xNorm * h.phaseRx,
            h.phaseCenter.y + vNorm * h.phaseRy,
            h.phaseCenter.z + 0.06
          );
        }
        if (h.odeDot && h.odeCenter && h.odeHalfSpan) {
          const slopeVis = Math.min(0.88, 0.25 + (metrics.omegaA / 6.5) * 0.65);
          h.odeDot.position.set(
            h.odeCenter.x + xNorm * h.odeHalfSpan,
            h.odeCenter.y + aNorm * slopeVis,
            h.odeCenter.z + 0.06
          );
        }
      } else if (p.mode === 'amplitude_compare') {
        const ampScale = 1.05;
        if (h.blockA && h.springA && h.anchorAX !== undefined && h.eqX !== undefined) {
          const bxA = h.eqX + Math.max(-1.85, Math.min(1.85, state.xA * ampScale));
          h.blockA.position.x = bxA;
          const halfW = (h.blockA.userData.halfWidth as number) || 0.28;
          h.springA.scale.x = Math.max(0.25, bxA - halfW - 0.04 - h.anchorAX);

          const vRef = Math.max(metrics.vMaxA, metrics.vMaxB, 1e-4);
          const aRef = Math.max(metrics.aMaxA, metrics.aMaxB, 1e-4);
          updateDynamicArrow1D(h.arrowVA, bxA, 0.85, -0.95, (state.vA / vRef) * 1.45);
          updateDynamicArrow1D(h.arrowAA, bxA, 1.12, -0.95, (state.aA / aRef) * 1.45);
        }
        if (h.blockB && h.springB && h.anchorBX !== undefined && h.eqX !== undefined) {
          const bxB = h.eqX + Math.max(-1.85, Math.min(1.85, state.xB * ampScale));
          h.blockB.position.x = bxB;
          const halfW = (h.blockB.userData.halfWidth as number) || 0.28;
          h.springB.scale.x = Math.max(0.25, bxB - halfW - 0.04 - h.anchorBX);

          const vRef = Math.max(metrics.vMaxA, metrics.vMaxB, 1e-4);
          const aRef = Math.max(metrics.aMaxA, metrics.aMaxB, 1e-4);
          updateDynamicArrow1D(h.arrowVB, bxB, 0.85, 0.95, (state.vB / vRef) * 1.45);
          updateDynamicArrow1D(h.arrowAB, bxB, 1.12, 0.95, (state.aB / aRef) * 1.45);
        }
      } else if (p.mode === 'resonance_driver') {
        if (h.crankWheel) {
          h.crankWheel.rotation.z = -(metrics.driveOmega * tNow);
        }
        const driverPosX = -2.25 + state.driverX * 1.2;
        if (h.driverCollar) {
          h.driverCollar.position.x = driverPosX;
        }
        if (h.drivenBlock && h.drivenSpring && h.eqX !== undefined) {
          const clampedDisp = Math.max(-1.85, Math.min(1.85, state.drivenX * 1.45));
          const bx = h.eqX + clampedDisp;
          h.drivenBlock.position.x = bx;
          const springStart = driverPosX + 0.11;
          h.drivenSpring.position.x = springStart;
          const halfW = (h.drivenBlock.userData.halfWidth as number) || 0.28;
          h.drivenSpring.scale.x = Math.max(0.22, bx - halfW - 0.04 - springStart);

          const vMaxSteady = Math.max(
            0.5,
            metrics.steadyStateAmp * metrics.driveOmega
          );
          updateDynamicArrow1D(
            h.drivenArrowV,
            bx,
            0.95,
            0,
            (state.drivenV / vMaxSteady) * 1.35
          );
        }
        if (h.resonanceHalo) {
          scratchScale.setScalar(
            metrics.isNearResonance
              ? 1 + 0.03 * Math.sin(tNow * 6)
              : 1
          );
          h.resonanceHalo.scale.copy(scratchScale);
        }
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;

      if (isPlayingRef.current) {
        simTimeRef.current += dt * speedRef.current;
      }

      updatePose(simTimeRef.current);
      controls.update();
      renderer.render(scene, camera);

      if (now - lastHudEmit > 60 && onTimeTickRef.current) {
        lastHudEmit = now;
        onTimeTickRef.current(simTimeRef.current);
      }

      if (isSoftwareGl) {
        swTimerId = setTimeout(tick, 80);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (swTimerId) clearTimeout(swTimerId);
      window.removeEventListener('resize', handleResize);
      unregisterSceneCamera();
      controls.dispose();
      disposeObject3D(sceneRoot);
      if (envTex) envTex.dispose();
      if (roomEnv) roomEnv.dispose();
      if (pmrem) pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRootRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      setSceneReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden bg-[var(--surface-canvas)]"
      aria-label="Interactive 3D Representing and Analyzing SHM Laboratory"
    />
  );
}
