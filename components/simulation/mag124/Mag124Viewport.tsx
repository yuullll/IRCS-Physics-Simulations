'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import type { Mag124Params, Mag124State } from '@/lib/physics/mag-12-4';

export interface Mag124ViewportProps {
  params: Mag124Params;
  result: Mag124State;
  viewMode: '3d' | '2d';
  resetSimNonce: number;
}

const CM_TO_WORLD = 0.28;

interface CurrentBead {
  mesh: THREE.Mesh;
  axis: 'z' | 'x' | 'helix';
  basePos: THREE.Vector3;
  dir: number;
  speed: number;
  span: number;
  phase: number;
  helixRadius?: number;
  helixLength?: number;
  helixTurns?: number;
}

interface EFieldPulseArrow {
  group: THREE.Group;
  baseScale: number;
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material.dispose();
      }
    }
  });
  while (group.children.length > 0) {
    group.remove(group.children[0]);
  }
}

function createArrowMesh(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  color: number,
  shaftRadius = 0.038
): THREE.Group {
  const group = new THREE.Group();
  const safeLen = Math.max(0.08, length);
  const unit = dir.clone().normalize();
  const headLen = Math.min(safeLen * 0.34, shaftRadius * 7.2);
  const shaftLen = Math.max(0.02, safeLen - headLen);

  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.35,
    roughness: 0.35,
    metalness: 0.2,
  });

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(shaftRadius, shaftRadius, shaftLen, 10),
    mat
  );
  shaft.position.y = shaftLen * 0.5;
  group.add(shaft);

  const head = new THREE.Mesh(
    new THREE.ConeGeometry(shaftRadius * 2.45, headLen, 12),
    mat
  );
  head.position.y = shaftLen + headLen * 0.5;
  group.add(head);

  group.position.copy(origin);
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
  return group;
}

function createLoopLine(points: THREE.Vector3[], color: number, opacity = 0.95): THREE.Line {
  const geom = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  return new THREE.Line(geom, mat);
}

export function Mag124Viewport({
  params,
  result,
  viewMode,
  resetSimNonce,
}: Mag124ViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const contentGroupRef = useRef<THREE.Group | null>(null);

  const beadsRef = useRef<CurrentBead[]>([]);
  const pulseArrowsRef = useRef<EFieldPulseArrow[]>([]);
  const loopTracerRef = useRef<{
    mesh: THREE.Mesh;
    path: THREE.Vector3[];
  } | null>(null);
  const isPlayingRef = useRef<boolean>(params.isPlaying);
  const maxwellStateRef = useRef(params.maxwellState);
  const maxwellRateRef = useRef(params.maxwellRateLevel);

  useEffect(() => {
    isPlayingRef.current = params.isPlaying;
    maxwellStateRef.current = params.maxwellState;
    maxwellRateRef.current = params.maxwellRateLevel;
  }, [params.isPlaying, params.maxwellState, params.maxwellRateLevel]);

  // Initialize Three.js WebGL stage once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0d14);
    sceneRef.current = scene;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 150);
    camera.position.set(5.4, 4.2, 9.6);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    const unregisterSceneCamera = registerOrbitControlsCamera(controls);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.2;
    controls.maxDistance = 30;
    controlsRef.current = controls;

    // E&M lighting rig
    scene.add(new THREE.AmbientLight(0xcbe4ff, 0.72));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.05);
    keyLight.position.set(9, 12, 10);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rimLight.position.set(-10, -5, -8);
    scene.add(rimLight);

    // Subtle polar / planar lab reference grid in xy plane (behind z = -4.2)
    const grid = new THREE.GridHelper(18, 18, 0x1d4ed8, 0x0f2547);
    grid.position.y = -4.2;
    const gridMat = grid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.35;
    scene.add(grid);

    const contentGroup = new THREE.Group();
    scene.add(contentGroup);
    contentGroupRef.current = contentGroup;

    let rafId = 0;
    let simTime = 0;
    let lastTs = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (isPlayingRef.current) {
        simTime += dt;

        // Animate streaming current beads
        for (const bead of beadsRef.current) {
          if (bead.axis === 'z') {
            const half = bead.span * 0.5;
            const raw = ((bead.basePos.z + half + simTime * bead.speed * bead.dir) % bead.span + bead.span) % bead.span;
            bead.mesh.position.set(bead.basePos.x, bead.basePos.y, raw - half);
          } else if (bead.axis === 'x') {
            const half = bead.span * 0.5;
            const raw = ((bead.basePos.x + half + simTime * bead.speed * bead.dir) % bead.span + bead.span) % bead.span;
            bead.mesh.position.set(raw - half, bead.basePos.y, bead.basePos.z);
          } else if (bead.axis === 'helix' && bead.helixRadius && bead.helixLength && bead.helixTurns) {
            const t = ((bead.phase + simTime * bead.speed * bead.dir * 0.14) % 1 + 1) % 1;
            const angle = t * bead.helixTurns * Math.PI * 2;
            const hx = (t - 0.5) * bead.helixLength;
            const hy = bead.helixRadius * Math.cos(angle);
            const hz = bead.helixRadius * Math.sin(angle);
            bead.mesh.position.set(hx, hy, hz);
          }
        }

        // Animate Amperian loop traversal probe
        if (loopTracerRef.current && loopTracerRef.current.path.length > 2) {
          const pts = loopTracerRef.current.path;
          const total = pts.length - 1;
          const u = ((simTime * 0.22) % 1) * total;
          const idx = Math.floor(u);
          const frac = u - idx;
          const p0 = pts[idx];
          const p1 = pts[Math.min(total, idx + 1)];
          loopTracerRef.current.mesh.position.lerpVectors(p0, p1, frac);
        }

        // Animate Maxwell E-field arrows pulsing when charging/discharging
        if (pulseArrowsRef.current.length > 0) {
          const st = maxwellStateRef.current;
          const rate = maxwellRateRef.current;
          for (const pa of pulseArrowsRef.current) {
            if (st === 'steady') {
              pa.group.scale.set(1, 1, 1);
            } else {
              const wave =
                st === 'charging'
                  ? 0.45 + 0.65 * ((simTime * (0.32 + rate * 0.08)) % 1)
                  : 1.1 - 0.65 * ((simTime * (0.32 + rate * 0.08)) % 1);
              pa.group.scale.set(1, Math.max(0.25, wave * pa.baseScale), 1);
            }
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    const resizeObserver = new ResizeObserver(() => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 320);
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      if (contentGroupRef.current) disposeGroup(contentGroupRef.current);
      unregisterSceneCamera();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Camera framing on viewMode / mode / reset changes
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    controls.target.set(0, 0, 0);
    if (viewMode === '2d') {
      if (params.mode === 'maxwell_addition') {
        camera.position.set(0, 0, 12.2);
      } else {
        camera.position.set(0, 0, 13.5);
      }
      camera.up.set(0, 1, 0);
    } else {
      if (params.mode === 'wire_cylinder') {
        camera.position.set(4.8, 3.6, 10.6);
      } else if (params.mode === 'solenoid_slab') {
        camera.position.set(3.4, 3.8, 10.8);
      } else if (params.mode === 'superposition') {
        camera.position.set(3.8, 4.2, 11.4);
      } else {
        camera.position.set(4.6, 3.8, 9.8);
      }
      camera.up.set(0, 1, 0);
    }
    controls.update();
  }, [viewMode, params.mode, resetSimNonce]);

  // Rebuild 3D physics geometry when parameters or results update
  useEffect(() => {
    const group = contentGroupRef.current;
    if (!group) return;
    disposeGroup(group);
    beadsRef.current = [];
    pulseArrowsRef.current = [];
    loopTracerRef.current = null;

    const beadGeom = new THREE.SphereGeometry(0.075, 10, 10);

    // =========================================================================
    // MODE 1: LONG STRAIGHT WIRE & CYLINDRICAL CONDUCTORS
    // =========================================================================
    if (params.mode === 'wire_cylinder') {
      const wc = result.wireCylinder;
      const zLen = 6.2;
      const rOuterW = Math.max(0.25, params.cylinderRadiusCm * CM_TO_WORLD);
      const currSign = params.currentA >= 0 ? 1 : -1;
      const hasCurrent = Math.abs(params.currentA) > 0.05;
      const currSpeed = 0.7 + Math.abs(params.currentA) * 0.14;

      if (wc.geometry === 'thin_wire') {
        const wireMat = new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xb45309,
          emissiveIntensity: 0.45,
          metalness: 0.65,
          roughness: 0.3,
        });
        const wire = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, zLen, 20),
          wireMat
        );
        wire.rotation.x = Math.PI / 2;
        group.add(wire);

        if (hasCurrent) {
          const beadMat = new THREE.MeshBasicMaterial({ color: currSign > 0 ? 0x6ee7b7 : 0xfda4af });
          for (let i = 0; i < 8; i++) {
            const z0 = -zLen * 0.5 + (i / 8) * zLen;
            const b = new THREE.Mesh(beadGeom.clone(), beadMat.clone());
            b.position.set(0, 0, z0);
            group.add(b);
            beadsRef.current.push({
              mesh: b,
              axis: 'z',
              basePos: new THREE.Vector3(0, 0, z0),
              dir: currSign,
              speed: currSpeed,
              span: zLen,
              phase: i / 8,
            });
          }
        }
      } else if (wc.geometry === 'solid_uniform' || wc.geometry === 'solid_nonuniform') {
        const cylMat = new THREE.MeshPhysicalMaterial({
          color: wc.geometry === 'solid_uniform' ? 0xd97706 : 0xea580c,
          emissive: 0x7c2d12,
          emissiveIntensity: 0.25,
          transparent: true,
          opacity: 0.36,
          roughness: 0.25,
          metalness: 0.35,
          depthWrite: false,
        });
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(rOuterW, rOuterW, zLen, 36, 1, false),
          cylMat
        );
        cyl.rotation.x = Math.PI / 2;
        group.add(cyl);

        // Crisp front/back end-rim circles
        for (const zCap of [-zLen * 0.5, zLen * 0.5]) {
          const rimPts: THREE.Vector3[] = [];
          for (let i = 0; i <= 64; i++) {
            const a = (i / 64) * Math.PI * 2;
            rimPts.push(new THREE.Vector3(rOuterW * Math.cos(a), rOuterW * Math.sin(a), zCap));
          }
          group.add(createLoopLine(rimPts, 0xfbbf24, 0.78));
        }

        // For nonuniform J(r) = α r, show faint concentric gradient rings indicating denser current near rim
        if (wc.geometry === 'solid_nonuniform') {
          for (const frac of [0.35, 0.65, 0.92]) {
            const ringPts: THREE.Vector3[] = [];
            for (let i = 0; i <= 48; i++) {
              const a = (i / 48) * Math.PI * 2;
              ringPts.push(new THREE.Vector3(rOuterW * frac * Math.cos(a), rOuterW * frac * Math.sin(a), 0));
            }
            group.add(createLoopLine(ringPts, 0xf97316, 0.2 + frac * 0.5));
          }
        }

        // Internal current streamlines + animated beads
        if (hasCurrent) {
          const rings =
            wc.geometry === 'solid_uniform'
              ? [
                  { frac: 0.0, count: 1 },
                  { frac: 0.45, count: 6 },
                  { frac: 0.82, count: 10 },
                ]
              : [
                  { frac: 0.45, count: 4 },
                  { frac: 0.75, count: 8 },
                  { frac: 0.92, count: 14 },
                ];
          const beadColor = currSign > 0 ? 0x34d399 : 0xfb7185;
          for (const ring of rings) {
            for (let k = 0; k < ring.count; k++) {
              const ang = (k / ring.count) * Math.PI * 2;
              const bx = rOuterW * ring.frac * Math.cos(ang);
              const by = rOuterW * ring.frac * Math.sin(ang);
              const z0 = ((k * 0.73 + ring.frac * 2.1) % 1 - 0.5) * zLen;
              const b = new THREE.Mesh(
                beadGeom.clone(),
                new THREE.MeshBasicMaterial({ color: beadColor })
              );
              b.scale.setScalar(wc.geometry === 'solid_nonuniform' ? 0.6 + ring.frac * 0.55 : 0.85);
              b.position.set(bx, by, z0);
              group.add(b);
              beadsRef.current.push({
                mesh: b,
                axis: 'z',
                basePos: new THREE.Vector3(bx, by, z0),
                dir: currSign,
                speed: currSpeed,
                span: zLen,
                phase: k / ring.count,
              });
            }
          }
        }
      } else {
        // Coaxial cable: inner core (0..R1), insulating gap, outer cylindrical return shell (R2..R3)
        const r1W = wc.coaxR1Cm * CM_TO_WORLD;
        const r2W = wc.coaxR2Cm * CM_TO_WORLD;
        const r3W = wc.coaxR3Cm * CM_TO_WORLD;

        const core = new THREE.Mesh(
          new THREE.CylinderGeometry(r1W, r1W, zLen, 28),
          new THREE.MeshPhysicalMaterial({
            color: 0xf59e0b,
            emissive: 0x92400e,
            emissiveIntensity: 0.35,
            transparent: true,
            opacity: 0.58,
            roughness: 0.3,
          })
        );
        core.rotation.x = Math.PI / 2;
        group.add(core);

        // Outer hollow return shell (extruded annulus ring along z)
        const annulusShape = new THREE.Shape();
        annulusShape.absarc(0, 0, r3W, 0, Math.PI * 2, false);
        const hole = new THREE.Path();
        hole.absarc(0, 0, r2W, 0, Math.PI * 2, true);
        annulusShape.holes.push(hole);
        const shellGeom = new THREE.ExtrudeGeometry(annulusShape, {
          depth: zLen,
          bevelEnabled: false,
          curveSegments: 40,
        });
        shellGeom.translate(0, 0, -zLen * 0.5);
        const shellMat = new THREE.MeshPhysicalMaterial({
          color: 0x38bdf8,
          emissive: 0x0c4a6e,
          emissiveIntensity: 0.25,
          transparent: true,
          opacity: 0.32,
          roughness: 0.3,
          depthWrite: false,
        });
        group.add(new THREE.Mesh(shellGeom, shellMat));

        if (hasCurrent) {
          // Core beads
          for (let i = 0; i < 6; i++) {
            const ang = (i / 6) * Math.PI * 2;
            const bx = r1W * 0.55 * Math.cos(ang);
            const by = r1W * 0.55 * Math.sin(ang);
            const z0 = ((i / 6) - 0.5) * zLen;
            const b = new THREE.Mesh(
              beadGeom.clone(),
              new THREE.MeshBasicMaterial({ color: currSign > 0 ? 0x34d399 : 0xfb7185 })
            );
            b.position.set(bx, by, z0);
            group.add(b);
            beadsRef.current.push({
              mesh: b,
              axis: 'z',
              basePos: new THREE.Vector3(bx, by, z0),
              dir: currSign,
              speed: currSpeed,
              span: zLen,
              phase: i / 6,
            });
          }

          // Outer shell return beads
          const outerI = params.coaxReturnRatio * params.currentA;
          if (Math.abs(outerI) > 0.05) {
            const outDir = outerI >= 0 ? 1 : -1;
            const rMid = (r2W + r3W) * 0.5;
            for (let i = 0; i < 12; i++) {
              const ang = (i / 12) * Math.PI * 2;
              const bx = rMid * Math.cos(ang);
              const by = rMid * Math.sin(ang);
              const z0 = ((i / 12) - 0.5) * zLen;
              const b = new THREE.Mesh(
                beadGeom.clone(),
                new THREE.MeshBasicMaterial({ color: outDir > 0 ? 0x34d399 : 0xfb7185 })
              );
              b.position.set(bx, by, z0);
              group.add(b);
              beadsRef.current.push({
                mesh: b,
                axis: 'z',
                basePos: new THREE.Vector3(bx, by, z0),
                dir: outDir,
                speed: 0.7 + Math.abs(outerI) * 0.14,
                span: zLen,
                phase: i / 12,
              });
            }
          }
        }
      }

      // Background concentric magnetic field lines in xy-plane
      if (params.showFieldVectors && hasCurrent) {
        const ringRadiiCm = [2.2, 4.5, 7.2, 10.5, 13.8];
        for (const rc of ringRadiiCm) {
          const rw = rc * CM_TO_WORLD;
          const pts: THREE.Vector3[] = [];
          for (let i = 0; i <= 64; i++) {
            const a = (i / 64) * Math.PI * 2;
            pts.push(new THREE.Vector3(rw * Math.cos(a), rw * Math.sin(a), 0));
          }
          group.add(createLoopLine(pts, 0x38bdf8, 0.22));
        }
      }

      // Glowing Amperian Loop path (thick tube + animated probe bead)
      const pathPts: THREE.Vector3[] = [];
      const loopR = params.loopRadiusCm * CM_TO_WORLD;
      if (wc.loopShape === 'square') {
        const a = loopR;
        const corners = [
          new THREE.Vector3(-a, -a, 0.04),
          new THREE.Vector3(a, -a, 0.04),
          new THREE.Vector3(a, a, 0.04),
          new THREE.Vector3(-a, a, 0.04),
          new THREE.Vector3(-a, -a, 0.04),
        ];
        for (let c = 0; c < 4; c++) {
          for (let s = 0; s < 16; s++) {
            pathPts.push(new THREE.Vector3().lerpVectors(corners[c], corners[c + 1], s / 16));
          }
        }
        pathPts.push(corners[0].clone());
      } else {
        const cxW =
          wc.loopShape === 'shifted'
            ? 0.45 * loopR
            : wc.loopShape === 'outside'
            ? 1.45 * loopR
            : 0;
        const radW = wc.loopShape === 'outside' ? 0.55 * loopR : loopR;
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          pathPts.push(new THREE.Vector3(cxW + radW * Math.cos(a), radW * Math.sin(a), 0.04));
        }
      }

      const loopCurve = new THREE.CatmullRomCurve3(pathPts, true);
      const loopTube = new THREE.Mesh(
        new THREE.TubeGeometry(loopCurve, 96, 0.048, 10, true),
        new THREE.MeshStandardMaterial({
          color: wc.isSymmetricPath ? 0x22d3ee : 0xfbbf24,
          emissive: wc.isSymmetricPath ? 0x0891b2 : 0xd97706,
          emissiveIntensity: 0.75,
          roughness: 0.2,
        })
      );
      group.add(loopTube);

      // Animated Amperian traversal marker
      const tracer = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 14, 14),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      tracer.position.copy(pathPts[0]);
      group.add(tracer);
      loopTracerRef.current = { mesh: tracer, path: pathPts };

      // Local B⃗ and dℓ̂ sample arrows around Amperian loop
      if (params.showLoopSamples) {
        const maxB = Math.max(10, wc.bMaxAlongLoopMicroT);
        for (let i = 0; i < wc.loopSamples.length; i += 2) {
          const smp = wc.loopSamples[i];
          const origin = new THREE.Vector3(smp.xCm * CM_TO_WORLD, smp.yCm * CM_TO_WORLD, 0.08);
          // Tangent dℓ̂ arrow (yellow)
          group.add(
            createArrowMesh(
              origin,
              new THREE.Vector3(smp.dlHatX, smp.dlHatY, 0),
              0.52,
              0xfde047,
              0.024
            )
          );
          // Local B⃗ arrow (sky cyan)
          const bMag = Math.hypot(smp.bMicroTX, smp.bMicroTY);
          if (bMag > 0.2) {
            const len = 0.28 + Math.min(1.05, (bMag / maxB) * 0.95);
            group.add(
              createArrowMesh(
                origin,
                new THREE.Vector3(smp.bMicroTX, smp.bMicroTY, 0),
                len,
                0x38bdf8,
                0.032
              )
            );
          }
        }
      }
    }

    // =========================================================================
    // MODE 2: LONG IDEAL SOLENOID & INFINITE CONDUCTIVE SLAB
    // =========================================================================
    else if (params.mode === 'solenoid_slab') {
      const ss = result.solenoidSlab;

      if (ss.geometry === 'solenoid') {
        const rSolW = params.solenoidRadiusCm * CM_TO_WORLD;
        const solLenW = 8.4;
        const turns = Math.max(10, Math.min(26, Math.round(params.solenoidTurnDensity / 90)));

        // 3D copper helical solenoid winding along x-axis
        const helixPts: THREE.Vector3[] = [];
        const samples = turns * 24;
        for (let i = 0; i <= samples; i++) {
          const t = i / samples;
          const x = (t - 0.5) * solLenW;
          const ang = t * turns * Math.PI * 2;
          helixPts.push(new THREE.Vector3(x, rSolW * Math.cos(ang), rSolW * Math.sin(ang)));
        }
        const helixCurve = new THREE.CatmullRomCurve3(helixPts);
        const helixMesh = new THREE.Mesh(
          new THREE.TubeGeometry(helixCurve, samples, 0.055, 8, false),
          new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0x92400e,
            emissiveIntensity: 0.35,
            metalness: 0.7,
            roughness: 0.3,
          })
        );
        group.add(helixMesh);

        // Translucent core volume indicating uniform interior field
        const coreGlow = new THREE.Mesh(
          new THREE.CylinderGeometry(rSolW * 0.94, rSolW * 0.94, solLenW, 32),
          new THREE.MeshBasicMaterial({
            color: 0x0ea5e9,
            transparent: true,
            opacity: 0.11,
            depthWrite: false,
          })
        );
        coreGlow.rotation.z = Math.PI / 2;
        group.add(coreGlow);

        // Animated helical current beads
        if (Math.abs(params.solenoidCurrentA) > 0.05) {
          const dir = params.solenoidCurrentA >= 0 ? 1 : -1;
          for (let i = 0; i < 14; i++) {
            const b = new THREE.Mesh(
              beadGeom.clone(),
              new THREE.MeshBasicMaterial({ color: dir > 0 ? 0x6ee7b7 : 0xfda4af })
            );
            group.add(b);
            beadsRef.current.push({
              mesh: b,
              axis: 'helix',
              basePos: new THREE.Vector3(),
              dir,
              speed: 0.8 + Math.abs(params.solenoidCurrentA) * 0.12,
              span: solLenW,
              phase: i / 14,
              helixRadius: rSolW,
              helixLength: solLenW,
              helixTurns: turns,
            });
          }
        }

        // Uniform interior axial magnetic field vectors
        if (params.showFieldVectors && Math.abs(ss.bInsideMicroT) > 0.1) {
          const bDir = ss.bInsideMicroT >= 0 ? 1 : -1;
          const arrowLen = Math.min(1.65, 0.55 + Math.abs(ss.bInsideMicroT) / 14000);
          for (const xPos of [-3.0, -1.0, 1.0, 3.0]) {
            for (const [yy, zz] of [
              [0, 0],
              [rSolW * 0.48, 0],
              [-rSolW * 0.48, 0],
              [0, rSolW * 0.48],
              [0, -rSolW * 0.48],
            ]) {
              group.add(
                createArrowMesh(
                  new THREE.Vector3(xPos - bDir * arrowLen * 0.45, yy, zz),
                  new THREE.Vector3(bDir, 0, 0),
                  arrowLen,
                  0x38bdf8,
                  0.032
                )
              );
            }
          }
        }

        // Rectangular Amperian loop in xy-plane: x ∈ [-w/2, +w/2], y ∈ [0, y_top]
        const halfW = params.rectLoopWidthCm * 0.5 * CM_TO_WORLD;
        const yTopW = params.rectLoopTopCm * CM_TO_WORLD;
        const rectCorners = [
          new THREE.Vector3(-halfW, 0, 0.04),
          new THREE.Vector3(halfW, 0, 0.04),
          new THREE.Vector3(halfW, yTopW, 0.04),
          new THREE.Vector3(-halfW, yTopW, 0.04),
          new THREE.Vector3(-halfW, 0, 0.04),
        ];

        const legColors = [0x22d3ee, 0x94a3b8, ss.topLegOutside ? 0x64748b : 0xf472b6, 0x94a3b8];
        for (let leg = 0; leg < 4; leg++) {
          const p0 = rectCorners[leg];
          const p1 = rectCorners[leg + 1];
          const legCurve = new THREE.LineCurve3(p0, p1);
          const legMesh = new THREE.Mesh(
            new THREE.TubeGeometry(legCurve, 8, 0.052, 8, false),
            new THREE.MeshStandardMaterial({
              color: legColors[leg],
              emissive: legColors[leg],
              emissiveIntensity: leg === 0 ? 0.75 : 0.35,
            })
          );
          group.add(legMesh);

          // Direction arrow on each leg
          const mid = new THREE.Vector3().lerpVectors(p0, p1, 0.5);
          const dirV = new THREE.Vector3().subVectors(p1, p0);
          group.add(createArrowMesh(mid, dirV, 0.48, 0xfde047, 0.028));
        }

        // Highlight enclosed piercing wires along top coil boundary y = rSolW
        if (ss.topLegOutside) {
          const dotCount = Math.max(3, Math.min(12, Math.round(turns * (params.rectLoopWidthCm * CM_TO_WORLD / solLenW))));
          for (let i = 0; i < dotCount; i++) {
            const frac = dotCount === 1 ? 0.5 : i / (dotCount - 1);
            const wx = -halfW * 0.88 + frac * (halfW * 1.76);
            const dot = new THREE.Mesh(
              new THREE.SphereGeometry(0.11, 12, 12),
              new THREE.MeshBasicMaterial({ color: 0x34d399 })
            );
            dot.position.set(wx, rSolW, 0.04);
            group.add(dot);
          }
        }

        // Tracer around rectangular loop
        const rectPath: THREE.Vector3[] = [];
        for (let leg = 0; leg < 4; leg++) {
          for (let s = 0; s < 16; s++) {
            rectPath.push(new THREE.Vector3().lerpVectors(rectCorners[leg], rectCorners[leg + 1], s / 16));
          }
        }
        rectPath.push(rectCorners[0].clone());
        const tracer = new THREE.Mesh(
          new THREE.SphereGeometry(0.13, 12, 12),
          new THREE.MeshBasicMaterial({ color: 0xfef08a })
        );
        tracer.position.copy(rectPath[0]);
        group.add(tracer);
        loopTracerRef.current = { mesh: tracer, path: rectPath };
      } else {
        // Infinite Conductive Slab: [-d, +d] along y, wide in x and z, current density J along +z
        const dW = params.slabHalfThicknessCm * CM_TO_WORLD;
        const slabW = 9.2;
        const slabZ = 5.4;

        const slabMesh = new THREE.Mesh(
          new THREE.BoxGeometry(slabW, 2 * dW, slabZ),
          new THREE.MeshPhysicalMaterial({
            color: 0xd97706,
            emissive: 0x78350f,
            emissiveIntensity: 0.25,
            transparent: true,
            opacity: 0.34,
            roughness: 0.3,
            depthWrite: false,
          })
        );
        group.add(slabMesh);

        // Midplane dashed/faint sheet at y = 0 (where B = 0)
        const midLine = createLoopLine(
          [new THREE.Vector3(-slabW * 0.5, 0, 0), new THREE.Vector3(slabW * 0.5, 0, 0)],
          0x94a3b8,
          0.55
        );
        group.add(midLine);

        // Streaming current beads along ±z inside slab
        const jVal = params.slabCurrentDensityKA;
        if (Math.abs(jVal) > 0.05) {
          const jDir = jVal >= 0 ? 1 : -1;
          const beadCol = jDir > 0 ? 0x34d399 : 0xfb7185;
          for (let ix = -3; ix <= 3; ix++) {
            for (const iyFrac of [-0.6, 0, 0.6]) {
              const bx = ix * 1.15;
              const by = iyFrac * dW;
              const z0 = (((ix * 0.31 + iyFrac * 0.77) % 1 + 1) % 1 - 0.5) * slabZ;
              const b = new THREE.Mesh(
                beadGeom.clone(),
                new THREE.MeshBasicMaterial({ color: beadCol })
              );
              b.position.set(bx, by, z0);
              group.add(b);
              beadsRef.current.push({
                mesh: b,
                axis: 'z',
                basePos: new THREE.Vector3(bx, by, z0),
                dir: jDir,
                speed: 0.8 + Math.abs(jVal) * 0.12,
                span: slabZ,
                phase: 0,
              });
            }
          }
        }

        // Horizontal B⃗ vectors above (-x) and below (+x) midplane
        if (params.showFieldVectors && Math.abs(jVal) > 0.05) {
          const jSign = jVal >= 0 ? 1 : -1;
          const ySamplesCm = [-8.5, -5.5, -params.slabHalfThicknessCm * 0.5, params.slabHalfThicknessCm * 0.5, 5.5, 8.5];
          for (const yc of ySamplesCm) {
            const frac = Math.min(1, Math.abs(yc) / Math.max(0.5, params.slabHalfThicknessCm));
            const arrowLen = 0.35 + frac * 0.95;
            const bDirX = yc > 0 ? -jSign : jSign;
            for (const xPos of [-3.0, 0, 3.0]) {
              group.add(
                createArrowMesh(
                  new THREE.Vector3(xPos - bDirX * arrowLen * 0.45, yc * CM_TO_WORLD, 0.12),
                  new THREE.Vector3(bDirX, 0, 0),
                  arrowLen,
                  0x38bdf8,
                  0.032
                )
              );
            }
          }
        }

        // Symmetric rectangular Amperian loop spanning [-w/2, +w/2] × [-y_loop, +y_loop]
        const halfW = params.rectLoopWidthCm * 0.5 * CM_TO_WORLD;
        const yLoopW = params.rectLoopTopCm * CM_TO_WORLD;
        const corners = [
          new THREE.Vector3(-halfW, -yLoopW, 0.08),
          new THREE.Vector3(halfW, -yLoopW, 0.08),
          new THREE.Vector3(halfW, yLoopW, 0.08),
          new THREE.Vector3(-halfW, yLoopW, 0.08),
          new THREE.Vector3(-halfW, -yLoopW, 0.08),
        ];

        for (let leg = 0; leg < 4; leg++) {
          const p0 = corners[leg];
          const p1 = corners[leg + 1];
          const active = leg === 0 || leg === 2;
          const col = active ? 0x22d3ee : 0x94a3b8;
          group.add(
            new THREE.Mesh(
              new THREE.TubeGeometry(new THREE.LineCurve3(p0, p1), 8, 0.052, 8, false),
              new THREE.MeshStandardMaterial({
                color: col,
                emissive: col,
                emissiveIntensity: active ? 0.7 : 0.25,
              })
            )
          );
          const mid = new THREE.Vector3().lerpVectors(p0, p1, 0.5);
          group.add(createArrowMesh(mid, new THREE.Vector3().subVectors(p1, p0), 0.48, 0xfde047, 0.026));
        }

        const rectPath: THREE.Vector3[] = [];
        for (let leg = 0; leg < 4; leg++) {
          for (let s = 0; s < 16; s++) {
            rectPath.push(new THREE.Vector3().lerpVectors(corners[leg], corners[leg + 1], s / 16));
          }
        }
        rectPath.push(corners[0].clone());
        const tracer = new THREE.Mesh(
          new THREE.SphereGeometry(0.13, 12, 12),
          new THREE.MeshBasicMaterial({ color: 0xfef08a })
        );
        tracer.position.copy(rectPath[0]);
        group.add(tracer);
        loopTracerRef.current = { mesh: tracer, path: rectPath };
      }
    }

    // =========================================================================
    // MODE 3: MULTI-CONDUCTOR SUPERPOSITION (EK 12.4.A.3)
    // =========================================================================
    else if (params.mode === 'superposition') {
      const sup = result.superposition;

      if (sup.preset === 'wire_solenoid') {
        const rSolW = 1.65;
        const solLenW = 8.0;
        const turns = 14;
        const helixPts: THREE.Vector3[] = [];
        for (let i = 0; i <= turns * 20; i++) {
          const t = i / (turns * 20);
          const ang = t * turns * Math.PI * 2;
          helixPts.push(new THREE.Vector3((t - 0.5) * solLenW, rSolW * Math.cos(ang), rSolW * Math.sin(ang)));
        }
        group.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), turns * 20, 0.045, 8, false),
            new THREE.MeshStandardMaterial({
              color: 0xf59e0b,
              emissive: 0x92400e,
              emissiveIntensity: 0.3,
              transparent: true,
              opacity: 0.72,
            })
          )
        );

        // Central axial straight wire along x-axis
        const centerWire = new THREE.Mesh(
          new THREE.CylinderGeometry(0.095, 0.095, solLenW + 1.4, 18),
          new THREE.MeshStandardMaterial({
            color: 0x34d399,
            emissive: 0x059669,
            emissiveIntensity: 0.45,
          })
        );
        centerWire.rotation.z = Math.PI / 2;
        group.add(centerWire);

        if (Math.abs(params.wire2CurrentA) > 0.05) {
          const wDir = params.wire2CurrentA >= 0 ? 1 : -1;
          for (let i = 0; i < 8; i++) {
            const x0 = -4.2 + (i / 8) * 8.4;
            const b = new THREE.Mesh(
              beadGeom.clone(),
              new THREE.MeshBasicMaterial({ color: 0xa7f3d0 })
            );
            b.position.set(x0, 0, 0);
            group.add(b);
            beadsRef.current.push({
              mesh: b,
              axis: 'x',
              basePos: new THREE.Vector3(x0, 0, 0),
              dir: wDir,
              speed: 1.0 + Math.abs(params.wire2CurrentA) * 0.14,
              span: 8.4,
              phase: i / 8,
            });
          }
        }

        // Probe inside solenoid at (0, rProbeW, 0) showing orthogonal B_sol (x) + B_wire (z) = B_net
        const rProbeW = Math.min(rSolW * 0.85, Math.max(0.45, sup.probeYCm * 0.14));
        const probePos = new THREE.Vector3(0, rProbeW, 0);
        const probeMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 14, 14),
          new THREE.MeshBasicMaterial({ color: 0xfef08a })
        );
        probeMesh.position.copy(probePos);
        group.add(probeMesh);

        const maxComp = Math.max(
          10,
          Math.abs(sup.wireSolenoidAxialMicroT),
          Math.abs(sup.wireSolenoidAzimuthalMicroT)
        );
        const scale = 2.0 / maxComp;
        const bSolLen = Math.abs(sup.wireSolenoidAxialMicroT) * scale;
        const bWireLen = Math.abs(sup.wireSolenoidAzimuthalMicroT) * scale;

        if (bSolLen > 0.08) {
          group.add(
            createArrowMesh(
              probePos,
              new THREE.Vector3(Math.sign(sup.wireSolenoidAxialMicroT), 0, 0),
              bSolLen,
              0x38bdf8,
              0.036
            )
          );
        }
        if (bWireLen > 0.08) {
          group.add(
            createArrowMesh(
              probePos,
              new THREE.Vector3(0, 0, Math.sign(sup.wireSolenoidAzimuthalMicroT)),
              bWireLen,
              0xc084fc,
              0.036
            )
          );
        }
        const netVec = new THREE.Vector3(
          sup.wireSolenoidAxialMicroT * scale,
          0,
          sup.wireSolenoidAzimuthalMicroT * scale
        );
        if (netVec.length() > 0.08) {
          group.add(createArrowMesh(probePos, netVec, netVec.length(), 0x34d399, 0.048));
        }

        // Azimuthal Amperian loop in yz-plane at x = 0
        const yzPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 64; i++) {
          const a = (i / 64) * Math.PI * 2;
          yzPts.push(new THREE.Vector3(0, rProbeW * Math.cos(a), rProbeW * Math.sin(a)));
        }
        group.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(yzPts, true), 64, 0.038, 8, true),
            new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.7 })
          )
        );
      } else {
        // 2-wire or 3-wire parallel conductors along z-axis
        const zLen = 5.6;
        const wireColors = [0x34d399, 0xfb7185, 0xfbbf24];

        sup.conductors.forEach((c, idx) => {
          const wx = c.xCm * CM_TO_WORLD;
          const wy = c.yCm * CM_TO_WORLD;
          const col = wireColors[idx % wireColors.length];
          const wire = new THREE.Mesh(
            new THREE.CylinderGeometry(0.11, 0.11, zLen, 18),
            new THREE.MeshStandardMaterial({
              color: col,
              emissive: col,
              emissiveIntensity: c.isEnclosed ? 0.55 : 0.2,
              metalness: 0.45,
              roughness: 0.3,
            })
          );
          wire.rotation.x = Math.PI / 2;
          wire.position.set(wx, wy, 0);
          group.add(wire);

          // Highlight collar ring at z = 0 if enclosed inside the Amperian loop
          if (c.isEnclosed) {
            const collar = new THREE.Mesh(
              new THREE.TorusGeometry(0.24, 0.032, 10, 28),
              new THREE.MeshBasicMaterial({ color: 0x22d3ee })
            );
            collar.position.set(wx, wy, 0.06);
            group.add(collar);
          }

          if (Math.abs(c.currentA) > 0.05) {
            const dir = c.currentA >= 0 ? 1 : -1;
            for (let k = 0; k < 6; k++) {
              const z0 = -zLen * 0.5 + (k / 6) * zLen;
              const b = new THREE.Mesh(
                beadGeom.clone(),
                new THREE.MeshBasicMaterial({ color: dir > 0 ? 0x6ee7b7 : 0xfda4af })
              );
              b.position.set(wx, wy, z0);
              group.add(b);
              beadsRef.current.push({
                mesh: b,
                axis: 'z',
                basePos: new THREE.Vector3(wx, wy, z0),
                dir,
                speed: 0.8 + Math.abs(c.currentA) * 0.14,
                span: zLen,
                phase: k / 6,
              });
            }
          }
        });

        // Circular Amperian loop centered at (supLoopCenterXCm, 0)
        const loopCxW = params.supLoopCenterXCm * CM_TO_WORLD;
        const loopRW = params.supLoopRadiusCm * CM_TO_WORLD;
        const loopPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          loopPts.push(new THREE.Vector3(loopCxW + loopRW * Math.cos(a), loopRW * Math.sin(a), 0.05));
        }
        group.add(
          new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loopPts, true), 72, 0.044, 10, true),
            new THREE.MeshStandardMaterial({
              color: 0x22d3ee,
              emissive: 0x0891b2,
              emissiveIntensity: 0.75,
            })
          )
        );

        const tracer = new THREE.Mesh(
          new THREE.SphereGeometry(0.13, 12, 12),
          new THREE.MeshBasicMaterial({ color: 0xfef08a })
        );
        tracer.position.copy(loopPts[0]);
        group.add(tracer);
        loopTracerRef.current = { mesh: tracer, path: loopPts };

        if (params.showLoopSamples) {
          const maxLoopB = Math.max(10, sup.bMaxAlongLoopMicroT);
          for (let i = 0; i < sup.loopSamples.length; i += 2) {
            const smp = sup.loopSamples[i];
            const bMag = Math.hypot(smp.bMicroTX, smp.bMicroTY);
            if (bMag > 0.3) {
              const len = 0.25 + Math.min(0.95, (bMag / maxLoopB) * 0.88);
              group.add(
                createArrowMesh(
                  new THREE.Vector3(smp.xCm * CM_TO_WORLD, smp.yCm * CM_TO_WORLD, 0.08),
                  new THREE.Vector3(smp.bMicroTX, smp.bMicroTY, 0),
                  len,
                  0x38bdf8,
                  0.026
                )
              );
            }
          }
        }

        // Field Probe at (probeXCm, probeYCm) with individual B_k + bright resultant B_net
        const pxW = params.probeXCm * CM_TO_WORLD;
        const pyW = params.probeYCm * CM_TO_WORLD;
        const probeOrigin = new THREE.Vector3(pxW, pyW, 0.14);
        const probeSphere = new THREE.Mesh(
          new THREE.SphereGeometry(0.15, 14, 14),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        probeSphere.position.copy(probeOrigin);
        group.add(probeSphere);

        const maxProbeB = Math.max(
          15,
          sup.bNetMagMicroT,
          ...sup.conductors.map((c) => Math.hypot(c.bContribMicroT.x, c.bContribMicroT.y))
        );
        const vecScale = 1.9 / maxProbeB;

        sup.conductors.forEach((c, idx) => {
          const mag = Math.hypot(c.bContribMicroT.x, c.bContribMicroT.y);
          if (mag > 0.2) {
            group.add(
              createArrowMesh(
                probeOrigin,
                new THREE.Vector3(c.bContribMicroT.x, c.bContribMicroT.y, 0),
                Math.max(0.24, mag * vecScale),
                wireColors[idx % wireColors.length],
                0.028
              )
            );
          }
        });

        if (sup.bNetMagMicroT > 0.2) {
          group.add(
            createArrowMesh(
              new THREE.Vector3(pxW, pyW, 0.22),
              new THREE.Vector3(sup.bNetMicroT.x, sup.bNetMicroT.y, 0),
              Math.max(0.32, sup.bNetMagMicroT * vecScale),
              0x38bdf8,
              0.048
            )
          );
        }
      }
    }

    // =========================================================================
    // MODE 4: AMPÈRE–MAXWELL LAW & CHANGING ELECTRIC FIELD (EK 12.4.A.4)
    // =========================================================================
    else {
      const mx = result.maxwell;
      const plateRW = mx.plateRadiusCm * CM_TO_WORLD; // 1.68
      const halfGap = 1.15;
      const loopX = -2.25;
      const loopRW = params.maxwellLoopRadiusCm * CM_TO_WORLD;

      // Feed wires left & right of capacitor plates
      const wireMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0x92400e,
        emissiveIntensity: 0.35,
        metalness: 0.65,
        roughness: 0.3,
      });
      for (const [xStart, xEnd] of [
        [-4.8, -halfGap],
        [halfGap, 4.8],
      ]) {
        const len = xEnd - xStart;
        const wMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, len, 18), wireMat);
        wMesh.rotation.z = Math.PI / 2;
        wMesh.position.set((xStart + xEnd) * 0.5, 0, 0);
        group.add(wMesh);
      }

      // Parallel circular capacitor plates
      const leftPlate = new THREE.Mesh(
        new THREE.CylinderGeometry(plateRW, plateRW, 0.14, 40),
        new THREE.MeshStandardMaterial({
          color: mx.state === 'discharging' ? 0x38bdf8 : 0xf43f5e,
          emissive: mx.state === 'discharging' ? 0x0284c7 : 0xbe123c,
          emissiveIntensity: 0.35,
          metalness: 0.4,
          roughness: 0.3,
        })
      );
      leftPlate.rotation.z = Math.PI / 2;
      leftPlate.position.set(-halfGap, 0, 0);
      group.add(leftPlate);

      const rightPlate = new THREE.Mesh(
        new THREE.CylinderGeometry(plateRW, plateRW, 0.14, 40),
        new THREE.MeshStandardMaterial({
          color: mx.state === 'discharging' ? 0xf43f5e : 0x38bdf8,
          emissive: mx.state === 'discharging' ? 0xbe123c : 0x0284c7,
          emissiveIntensity: 0.35,
          metalness: 0.4,
          roughness: 0.3,
        })
      );
      rightPlate.rotation.z = Math.PI / 2;
      rightPlate.position.set(halfGap, 0, 0);
      group.add(rightPlate);

      // Conduction current beads on feed wires when charging / discharging
      if (mx.state !== 'steady') {
        const dir = mx.state === 'charging' ? 1 : -1;
        const speed = 0.8 + params.maxwellRateLevel * 0.32;
        for (const baseX of [-4.2, -3.2, -2.2, 2.2, 3.2, 4.2]) {
          const b = new THREE.Mesh(
            beadGeom.clone(),
            new THREE.MeshBasicMaterial({ color: dir > 0 ? 0x34d399 : 0xfda4af })
          );
          b.position.set(baseX, 0, 0);
          group.add(b);
          beadsRef.current.push({
            mesh: b,
            axis: 'x',
            basePos: new THREE.Vector3(baseX, 0, 0),
            dir,
            speed,
            span: 9.2,
            phase: 0,
          });
        }
      }

      // Uniform electric field arrows E⃗(t) inside capacitor gap (pulsing when changing!)
      const eGridCoords = [
        [0, 0],
        [0.75, 0],
        [-0.75, 0],
        [0, 0.75],
        [0, -0.75],
        [0.52, 0.52],
        [-0.52, 0.52],
        [0.52, -0.52],
        [-0.52, -0.52],
      ];
      for (const [ey, ez] of eGridCoords) {
        const arrow = createArrowMesh(
          new THREE.Vector3(-halfGap + 0.22, ey, ez),
          new THREE.Vector3(1, 0, 0),
          halfGap * 2 - 0.44,
          0xfbbf24,
          0.028
        );
        group.add(arrow);
        pulseArrowsRef.current.push({ group: arrow, baseScale: 1.0 });
      }

      // Shared circular Amperian loop rim at x = loopX in the yz-plane
      const rimPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        rimPts.push(new THREE.Vector3(loopX, loopRW * Math.cos(a), loopRW * Math.sin(a)));
      }
      group.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 64, 0.048, 10, true),
          new THREE.MeshStandardMaterial({
            color: 0x22d3ee,
            emissive: 0x0891b2,
            emissiveIntensity: 0.75,
          })
        )
      );

      // Surface S₁ (flat disk cutting feed wire) OR Surface S₂ (bulging dome passing through capacitor gap!)
      if (mx.surface === 'flat_wire') {
        const disk = new THREE.Mesh(
          new THREE.CircleGeometry(loopRW, 48),
          new THREE.MeshPhysicalMaterial({
            color: 0x10b981,
            emissive: 0x059669,
            emissiveIntensity: 0.25,
            transparent: true,
            opacity: 0.28,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        disk.rotation.y = Math.PI / 2;
        disk.position.set(loopX, 0, 0);
        group.add(disk);
      } else {
        // Bulging bag surface anchored on rim at x = loopX, bulging into the gap x = 0!
        const lathePts: THREE.Vector2[] = [];
        const steps = 24;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps; // 0 at rim (x = loopX), 1 at dome apex inside gap (x = 0.05)
          const rVal = Math.max(0.001, loopRW * Math.cos(u * Math.PI * 0.5));
          const xVal = loopX + (0.05 - loopX) * Math.sin(u * Math.PI * 0.5);
          lathePts.push(new THREE.Vector2(rVal, xVal));
        }
        const bagGeom = new THREE.LatheGeometry(lathePts, 48);
        bagGeom.rotateZ(-Math.PI / 2); // Lathe revolves around Y; rotate so axis aligns with +X
        const bagMat = new THREE.MeshPhysicalMaterial({
          color: 0xa855f7,
          emissive: 0x7e22ce,
          emissiveIntensity: 0.25,
          transparent: true,
          opacity: 0.26,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        group.add(new THREE.Mesh(bagGeom, bagMat));
      }

      // Induced circular magnetic field rings around BOTH the wire AND inside the capacitor gap!
      if (mx.state !== 'steady' && params.showFieldVectors) {
        const bDirSign = mx.state === 'charging' ? 1 : -1;
        for (const xRing of [loopX, 0]) {
          const rRing = xRing === 0 ? Math.min(loopRW, plateRW * 1.15) : loopRW;
          const bPts: THREE.Vector3[] = [];
          for (let i = 0; i <= 48; i++) {
            const a = (i / 48) * Math.PI * 2;
            bPts.push(new THREE.Vector3(xRing, rRing * Math.cos(a), rRing * Math.sin(a)));
          }
          group.add(createLoopLine(bPts, 0x38bdf8, xRing === 0 ? 0.9 : 0.55));

          // Tangential B arrows on ring (RHR around +x: tangent at (0, R cos a, R sin a) is (0, -sin a, cos a) * bDirSign)
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            const orig = new THREE.Vector3(xRing, rRing * Math.cos(a), rRing * Math.sin(a));
            const tang = new THREE.Vector3(0, -Math.sin(a) * bDirSign, Math.cos(a) * bDirSign);
            group.add(createArrowMesh(orig, tang, 0.52, 0x38bdf8, 0.032));
          }
        }
      }
    }
  }, [params, result]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)]">
      <div ref={mountRef} className="w-full h-full" />

      {/* Top-Left Legend Overlay */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2 rounded-xl bg-[var(--surface-elevated)]/85 border border-sky-500/25 px-3 py-1.5 text-[11px] text-slate-200 backdrop-blur-md">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
          Conductor / Wire
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
          Amperian Loop
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
          B⃗ Field
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          +I (⊙) / Net
        </span>
        {params.mode === 'maxwell_addition' && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-400" />
            Surface S₂ (dΦ_E/dt)
          </span>
        )}
      </div>

      {/* Bottom-Left Camera Hint */}
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-[var(--surface-elevated)]/80 border border-white/10 px-2.5 py-1 text-[10px] font-mono text-slate-400">
        {viewMode === '3d'
          ? '3D Orbit: Drag to rotate · Scroll to zoom · Right-drag to pan'
          : '2D Cross-Section View · Scroll to zoom · Right-drag to pan'}
      </div>
    </div>
  );
}
