'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import type { Flux131Params, Flux131State, PlanarShapeId } from '@/lib/physics/flux-13-1';
import { MathText } from '@/components/simulation/unit13/MathText';
import { createOrbit2DSync, type Orbit2DSyncController } from '@/components/simulation/unit13/useOrbit2DSync';

export interface Flux131ViewportProps {
  params: Flux131Params;
  result: Flux131State;
  viewMode: '3d' | '2d';
  onViewModeChange?: (mode: '3d' | '2d') => void;
  resetSimNonce: number;
}

const CM_TO_WORLD = 0.22;

interface FlowBead {
  mesh: THREE.Mesh;
  axis: 'x' | 'y' | 'z';
  basePos: THREE.Vector3;
  dir: number;
  speed: number;
  span: number;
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
  shaftRadius = 0.036
): THREE.Group {
  const group = new THREE.Group();
  const safeLen = Math.max(0.08, length);
  const unit = dir.clone().normalize();
  const headLen = Math.min(safeLen * 0.34, shaftRadius * 7.0);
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
    new THREE.ConeGeometry(shaftRadius * 2.4, headLen, 12),
    mat
  );
  head.position.y = shaftLen + headLen * 0.5;
  group.add(head);

  group.position.copy(origin);
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
  return group;
}

function buildPlanarShape2D(shape: PlanarShapeId, w: number, h: number): THREE.Shape {
  const s = new THREE.Shape();
  if (shape === 'rectangle') {
    s.moveTo(-w * 0.5, -h * 0.5);
    s.lineTo(w * 0.5, -h * 0.5);
    s.lineTo(w * 0.5, h * 0.5);
    s.lineTo(-w * 0.5, h * 0.5);
    s.closePath();
  } else if (shape === 'triangle') {
    s.moveTo(-w * 0.5, -h * 0.5);
    s.lineTo(w * 0.5, -h * 0.5);
    s.lineTo(0, h * 0.5);
    s.closePath();
  } else if (shape === 'circle') {
    s.absarc(0, 0, w * 0.5, 0, Math.PI * 2, false);
  } else {
    // semicircle
    const r = w * 0.5;
    s.absarc(0, -r * 0.25, r, 0, Math.PI, false);
    s.closePath();
  }
  return s;
}

function createShapePlate(
  shape: PlanarShapeId,
  w: number,
  h: number,
  fillColor: number,
  rimColor: number,
  opacity = 0.42
): THREE.Group {
  const grp = new THREE.Group();
  const s2d = buildPlanarShape2D(shape, w, h);
  const geom = new THREE.ShapeGeometry(s2d, 40);
  const mat = new THREE.MeshPhysicalMaterial({
    color: fillColor,
    emissive: fillColor,
    emissiveIntensity: 0.28,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    roughness: 0.25,
    depthWrite: false,
  });
  grp.add(new THREE.Mesh(geom, mat));

  // Crisp glowing perimeter loop
  const pts2d = s2d.getPoints(48);
  const pts3d = pts2d.map((p) => new THREE.Vector3(p.x, p.y, 0));
  if (pts3d.length > 0) pts3d.push(pts3d[0].clone());
  const borderGeom = new THREE.BufferGeometry().setFromPoints(pts3d);
  const borderMat = new THREE.LineBasicMaterial({ color: rimColor });
  grp.add(new THREE.Line(borderGeom, borderMat));

  return grp;
}

export function Flux131Viewport({
  params,
  result,
  viewMode,
  onViewModeChange,
  resetSimNonce,
}: Flux131ViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const orbitSyncRef = useRef<Orbit2DSyncController | null>(null);
  const viewModeRef = useRef<'3d' | '2d'>(viewMode);
  const onViewModeChangeRef = useRef(onViewModeChange);
  const contentGroupRef = useRef<THREE.Group | null>(null);
  const beadsRef = useRef<FlowBead[]>([]);
  const isPlayingRef = useRef<boolean>(params.isPlaying);

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  useEffect(() => {
    onViewModeChangeRef.current = onViewModeChange;
  }, [onViewModeChange]);

  useEffect(() => {
    isPlayingRef.current = params.isPlaying;
  }, [params.isPlaying]);

  // Initialize Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0d14);
    sceneRef.current = scene;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 150);
    camera.position.set(5.4, 3.8, 9.8);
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
    controls.minDistance = 4.0;
    controls.maxDistance = 30;
    controlsRef.current = controls;
    orbitSyncRef.current = createOrbit2DSync(
      camera,
      controls,
      () => viewModeRef.current,
      () => onViewModeChangeRef.current?.('3d')
    );

    scene.add(new THREE.AmbientLight(0xcbe4ff, 0.78));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
    keyLight.position.set(8, 12, 10);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rimLight.position.set(-9, -6, -8);
    scene.add(rimLight);

    const grid = new THREE.GridHelper(18, 18, 0x1d4ed8, 0x0f2547);
    grid.position.y = -3.8;
    const gridMat = grid.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.34;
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
        for (const bead of beadsRef.current) {
          const half = bead.span * 0.5;
          if (bead.axis === 'x') {
            const raw = ((bead.basePos.x + half + simTime * bead.speed * bead.dir) % bead.span + bead.span) % bead.span;
            bead.mesh.position.set(raw - half, bead.basePos.y, bead.basePos.z);
          } else if (bead.axis === 'y') {
            const raw = ((bead.basePos.y + half + simTime * bead.speed * bead.dir) % bead.span + bead.span) % bead.span;
            bead.mesh.position.set(bead.basePos.x, raw - half, bead.basePos.z);
          } else {
            const raw = ((bead.basePos.z + half + simTime * bead.speed * bead.dir) % bead.span + bead.span) % bead.span;
            bead.mesh.position.set(bead.basePos.x, bead.basePos.y, raw - half);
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
      orbitSyncRef.current?.dispose();
      orbitSyncRef.current = null;
      unregisterSceneCamera();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Camera framing
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const sync = orbitSyncRef.current;
    if (!camera || !controls) return;
    if (sync?.consumeSkipReset(viewMode)) return;

    const applyPose = () => {
      controls.target.set(0, 0, 0);
      if (viewMode === '2d') {
        camera.position.set(0, 0, 12.6);
        camera.up.set(0, 1, 0);
      } else {
        if (params.mode === 'uniform_tilt') {
          camera.position.set(4.5, 3.6, 9.6);
        } else if (params.mode === 'nonuniform_integral') {
          camera.position.set(2.4, 5.2, 9.4);
        } else if (params.mode === 'closed_surface') {
          camera.position.set(5.2, 4.0, 9.2);
        } else {
          camera.position.set(0.0, 3.4, 11.4);
        }
        camera.up.set(0, 1, 0);
      }
      controls.update();
      if (viewMode === '2d') {
        sync?.mark2DPose();
      }
    };

    if (sync) {
      sync.runProgrammatic(applyPose);
    } else {
      applyPose();
    }
  }, [viewMode, params.mode, resetSimNonce]);

  // Rebuild physics geometry when params/result update
  useEffect(() => {
    const group = contentGroupRef.current;
    if (!group) return;
    disposeGroup(group);
    beadsRef.current = [];

    const beadGeom = new THREE.SphereGeometry(0.06, 8, 8);

    // =========================================================================
    // MODE 1: UNIFORM FIELD & TILTED ARBITRARY SHAPES
    // =========================================================================
    if (params.mode === 'uniform_tilt') {
      const u = result.uniform;
      const wW = params.shapeWidthCm * CM_TO_WORLD;
      const hW = params.shapeHeightCm * CM_TO_WORLD;
      const fillCol =
        u.signStatus === 'positive'
          ? 0x10b981
          : u.signStatus === 'negative'
          ? 0xf43f5e
          : 0x64748b;
      const rimCol =
        u.signStatus === 'positive'
          ? 0x6ee7b7
          : u.signStatus === 'negative'
          ? 0xfda4af
          : 0xcbd5e1;

      // Uniform magnetic field B along +x
      if (params.showFieldLines && params.uniformFieldMT > 0.5) {
        const arrowCount = Math.max(3, Math.min(5, Math.round(2 + params.uniformFieldMT / 35)));
        const span = 3.2;
        for (let iy = 0; iy < arrowCount; iy++) {
          for (let iz = 0; iz < 3; iz++) {
            const yy = -span * 0.5 + (iy / Math.max(1, arrowCount - 1)) * span;
            const zz = (iz - 1) * 1.45;
            // Line from x = -3.8 to +3.4
            const lineGeom = new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(-3.8, yy, zz),
              new THREE.Vector3(3.4, yy, zz),
            ]);
            group.add(
              new THREE.Line(
                lineGeom,
                new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.34 })
              )
            );
            group.add(
              createArrowMesh(
                new THREE.Vector3(3.15, yy, zz),
                new THREE.Vector3(1, 0, 0),
                0.42,
                0x38bdf8,
                0.024
              )
            );

            // Animated flux carrier bead
            const bead = new THREE.Mesh(
              beadGeom.clone(),
              new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
            );
            const x0 = -3.6 + ((iy * 1.3 + iz * 2.1) % 7.0);
            bead.position.set(x0, yy, zz);
            group.add(bead);
            beadsRef.current.push({
              mesh: bead,
              axis: 'x',
              basePos: new THREE.Vector3(x0, yy, zz),
              dir: 1,
              speed: 0.9 + params.uniformFieldMT * 0.025,
              span: 7.2,
            });
          }
        }
      }

      // Tilted surface plate:
      // Default ShapeGeometry lies in xy-plane with normal +z.
      // Rotate Y by +90° so default normal faces +x (θ = 0°), then rotate Z by +normalAngleDeg so normal = (cos θ, sin θ, 0)!
      const platePivot = new THREE.Group();
      const plate = createShapePlate(params.planarShape, wW, hW, fillCol, rimCol, 0.44);
      plate.rotation.y = Math.PI / 2;
      platePivot.add(plate);
      platePivot.rotation.z = (u.normalAngleDeg * Math.PI) / 180;
      group.add(platePivot);

      // Normal area vector A (golden arrow along (cos θ, sin θ, 0))
      if (params.showNormals) {
        const normalDir = new THREE.Vector3(u.normalVec.x, u.normalVec.y, 0);
        group.add(
          createArrowMesh(
            new THREE.Vector3(0, 0, 0),
            normalDir,
            2.1,
            0xfbbf24,
            0.052
          )
        );
        // Reference B unit vector from origin along +x to illustrate angle θ clearly
        group.add(
          createArrowMesh(
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(1, 0, 0),
            1.75,
            0x38bdf8,
            0.036
          )
        );

        // Angle θ arc in xy-plane from +x to A
        if (u.normalAngleDeg > 2) {
          const arcPts: THREE.Vector3[] = [];
          const steps = 28;
          const maxRad = (u.normalAngleDeg * Math.PI) / 180;
          for (let i = 0; i <= steps; i++) {
            const a = (i / steps) * maxRad;
            arcPts.push(new THREE.Vector3(0.95 * Math.cos(a), 0.95 * Math.sin(a), 0.04));
          }
          group.add(
            new THREE.Line(
              new THREE.BufferGeometry().setFromPoints(arcPts),
              new THREE.LineBasicMaterial({ color: 0xfde047 })
            )
          );
        }
      }

      // Effective projected cross-sectional shadow A_⊥ = A |cos θ| on plane x = +2.8
      if (params.showProjectedShadow) {
        const cosAbs = Math.abs(u.cosTheta);
        const shadowPlane = new THREE.Group();
        if (cosAbs > 0.02) {
          // Height along y compresses by |cos θ|, width along z stays wW!
          const projPlate = createShapePlate(
            params.planarShape,
            wW,
            hW * cosAbs,
            0x22d3ee,
            0x22d3ee,
            0.22
          );
          projPlate.rotation.y = Math.PI / 2;
          shadowPlane.add(projPlate);
        } else {
          // Edge-on projection line (zero area!)
          const lineG = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, -wW * 0.5),
            new THREE.Vector3(0, 0, wW * 0.5),
          ]);
          shadowPlane.add(new THREE.Line(lineG, new THREE.LineBasicMaterial({ color: 0x94a3b8 })));
        }
        shadowPlane.position.set(2.8, 0, 0);
        group.add(shadowPlane);
      }
    }

    // =========================================================================
    // MODE 2: NONUNIFORM SURFACE INTEGRAL Φ_B = ∫ B · dA
    // =========================================================================
    else if (params.mode === 'nonuniform_integral') {
      const ni = result.nonuniform;
      const isWire = params.nonuniformPreset === 'wire_rect';
      const xOffsetW = isWire ? -3.4 : -params.integralWidthCm * CM_TO_WORLD * 0.5;

      // Long straight current-carrying wire along y-axis at x = xOffsetW
      if (isWire) {
        const wireLen = 6.2;
        const wireMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, wireLen, 18),
          new THREE.MeshStandardMaterial({
            color: 0xf59e0b,
            emissive: 0x92400e,
            emissiveIntensity: 0.45,
            metalness: 0.65,
            roughness: 0.3,
          })
        );
        wireMesh.position.set(xOffsetW, 0, 0);
        group.add(wireMesh);

        if (Math.abs(params.wireCurrentA) > 0.1) {
          const dir = params.wireCurrentA >= 0 ? 1 : -1;
          for (let i = 0; i < 8; i++) {
            const y0 = -wireLen * 0.5 + (i / 8) * wireLen;
            const b = new THREE.Mesh(
              beadGeom.clone(),
              new THREE.MeshBasicMaterial({ color: dir > 0 ? 0x34d399 : 0xfda4af })
            );
            b.position.set(xOffsetW, y0, 0);
            group.add(b);
            beadsRef.current.push({
              mesh: b,
              axis: 'y',
              basePos: new THREE.Vector3(xOffsetW, y0, 0),
              dir,
              speed: 0.9 + Math.abs(params.wireCurrentA) * 0.08,
              span: wireLen,
            });
          }
        }
      }

      // Render N differential area strips dA_k + 3D Riemann flux height bars along +z
      const maxAbsB = Math.max(0.01, Math.abs(ni.bMinMT), Math.abs(ni.bMaxMT));
      const tiltRad = (params.integralTiltDeg * Math.PI) / 180;
      const loopGroup = new THREE.Group();

      for (const s of ni.strips) {
        const isSelected = s.index === ni.selectedStrip.index;
        const xW = xOffsetW + s.xCenterCm * CM_TO_WORLD;
        const dxW = Math.max(0.04, s.dxCm * CM_TO_WORLD * 0.92);
        const hW = Math.max(0.05, s.stripHeightCm * CM_TO_WORLD);
        const bNorm = s.bLocalMT / maxAbsB; // -1..+1
        const colorHex = isSelected
          ? 0xfbbf24
          : bNorm >= 0
          ? 0x0ea5e9
          : 0xf43f5e;

        // Flat differential area strip in xy-plane
        const stripMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(dxW, hW),
          new THREE.MeshPhysicalMaterial({
            color: colorHex,
            emissive: colorHex,
            emissiveIntensity: isSelected ? 0.65 : 0.18 + Math.abs(bNorm) * 0.35,
            transparent: true,
            opacity: isSelected ? 0.78 : 0.36 + Math.abs(bNorm) * 0.32,
            side: THREE.DoubleSide,
          })
        );
        // Align triangles bottom-flat at y = -integralHeightCm/2 * scale so taper looks crisp
        const yCenter =
          params.nonuniformPreset === 'linear_triangle'
            ? (-params.integralHeightCm * CM_TO_WORLD * 0.5) + hW * 0.5
            : 0;
        stripMesh.position.set(xW, yCenter, 0);
        loopGroup.add(stripMesh);

        // 3D Riemann flux-density prism protruding along ±z showing local B(x)
        const barDepth = Math.max(0.06, Math.abs(bNorm) * 1.9);
        const barSign = s.bLocalMT >= 0 ? 1 : -1;
        const barMesh = new THREE.Mesh(
          new THREE.BoxGeometry(dxW * 0.86, hW * 0.88, barDepth),
          new THREE.MeshPhysicalMaterial({
            color: isSelected ? 0xfde047 : barSign > 0 ? 0x38bdf8 : 0xfb7185,
            transparent: true,
            opacity: isSelected ? 0.45 : 0.18,
            roughness: 0.3,
            depthWrite: false,
          })
        );
        barMesh.position.set(xW, yCenter, barSign * barDepth * 0.5);
        loopGroup.add(barMesh);

        // Field arrow at selected strip and every few strips
        if (params.showFieldLines && (isSelected || s.index % Math.max(1, Math.floor(ni.strips.length / 6)) === 0)) {
          if (Math.abs(s.bLocalMT) > 1e-4) {
            loopGroup.add(
              createArrowMesh(
                new THREE.Vector3(xW, yCenter, 0),
                new THREE.Vector3(0, 0, barSign),
                Math.max(0.32, barDepth),
                isSelected ? 0xfde047 : 0x38bdf8,
                isSelected ? 0.042 : 0.025
              )
            );
          }
        }
      }

      // Tilt the loop plane around y-axis by integralTiltDeg (keeping wire vertical)
      if (!isWire) {
        loopGroup.rotation.y = tiltRad;
      } else {
        // Pivot around the inner edge x = xOffsetW + d
        const pivotX = xOffsetW + params.loopDistanceCm * CM_TO_WORLD;
        loopGroup.position.x = -pivotX;
        const wrapper = new THREE.Group();
        wrapper.position.x = pivotX;
        wrapper.rotation.y = tiltRad;
        wrapper.add(loopGroup);
        group.add(wrapper);
      }
      if (!isWire) group.add(loopGroup);
    }

    // =========================================================================
    // MODE 3: CLOSED 3D SURFACES & OUTWARD NORMALS
    // =========================================================================
    else if (params.mode === 'closed_surface') {
      const cl = result.closed;
      const Lw = params.closedScaleCm * CM_TO_WORLD;

      // Uniform piercing magnetic field along +x
      if (params.showFieldLines) {
        for (const yy of [-1.6, -0.55, 0.55, 1.6]) {
          for (const zz of [-1.2, 0, 1.2]) {
            const lg = new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(-3.8, yy, zz),
              new THREE.Vector3(3.8, yy, zz),
            ]);
            group.add(
              new THREE.Line(
                lg,
                new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28 })
              )
            );
            group.add(
              createArrowMesh(
                new THREE.Vector3(3.45, yy, zz),
                new THREE.Vector3(1, 0, 0),
                0.38,
                0x38bdf8,
                0.022
              )
            );
          }
        }
      }

      if (cl.shape === 'triangular_prism') {
        const alphaRad = (params.prismAngleDeg * Math.PI) / 180;
        const H = Lw;
        const D = Lw;
        const W = Math.min(4.2, H / Math.max(0.2, Math.tan(alphaRad)));
        const S = Math.hypot(W, H);
        const x0 = -W * 0.5;
        const y0 = -H * 0.5;

        // Back vertical face (entering -> rose)
        const backFace = new THREE.Mesh(
          new THREE.PlaneGeometry(D, H),
          new THREE.MeshPhysicalMaterial({
            color: 0xf43f5e,
            emissive: 0xbe123c,
            emissiveIntensity: 0.3,
            transparent: true,
            opacity: 0.45,
            side: THREE.DoubleSide,
          })
        );
        backFace.rotation.y = Math.PI / 2;
        backFace.position.set(x0, 0, 0);
        group.add(backFace);

        // Slanted hypotenuse face (exiting -> emerald)
        const slantFace = new THREE.Mesh(
          new THREE.PlaneGeometry(S, D),
          new THREE.MeshPhysicalMaterial({
            color: 0x10b981,
            emissive: 0x059669,
            emissiveIntensity: 0.3,
            transparent: true,
            opacity: 0.45,
            side: THREE.DoubleSide,
          })
        );
        slantFace.rotation.x = Math.PI / 2;
        slantFace.rotation.y = alphaRad;
        slantFace.position.set(0, 0, 0);
        group.add(slantFace);

        // Bottom base face (grazing -> slate)
        const bottomFace = new THREE.Mesh(
          new THREE.PlaneGeometry(W, D),
          new THREE.MeshPhysicalMaterial({
            color: 0x64748b,
            transparent: true,
            opacity: 0.28,
            side: THREE.DoubleSide,
          })
        );
        bottomFace.rotation.x = Math.PI / 2;
        bottomFace.position.set(0, y0, 0);
        group.add(bottomFace);

        // Front & rear triangle caps (grazing -> slate)
        const triShape = new THREE.Shape();
        triShape.moveTo(x0, y0);
        triShape.lineTo(x0 + W, y0);
        triShape.lineTo(x0, y0 + H);
        triShape.closePath();
        for (const zCap of [-D * 0.5, D * 0.5]) {
          const cap = new THREE.Mesh(
            new THREE.ShapeGeometry(triShape),
            new THREE.MeshPhysicalMaterial({
              color: 0x475569,
              transparent: true,
              opacity: 0.2,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          cap.position.z = zCap;
          group.add(cap);
        }

        // Outward face normals
        if (params.showNormals) {
          group.add(createArrowMesh(new THREE.Vector3(x0, 0, 0), new THREE.Vector3(-1, 0, 0), 1.3, 0xfb7185, 0.044));
          group.add(
            createArrowMesh(
              new THREE.Vector3(0, 0, 0),
              new THREE.Vector3(Math.sin(alphaRad), Math.cos(alphaRad), 0),
              1.35,
              0x34d399,
              0.044
            )
          );
          group.add(createArrowMesh(new THREE.Vector3(0, y0, 0), new THREE.Vector3(0, -1, 0), 0.95, 0x94a3b8, 0.032));
        }
      } else if (cl.shape === 'tilted_cube') {
        const cubeGroup = new THREE.Group();
        const half = Lw * 0.5;
        const faceRoleColor = (role: string) =>
          role === 'exiting' ? 0x10b981 : role === 'entering' ? 0xf43f5e : 0x64748b;

        const configs: { id: string; pos: THREE.Vector3; rot: THREE.Euler; nLocal: THREE.Vector3 }[] = [
          { id: 'px', pos: new THREE.Vector3(half, 0, 0), rot: new THREE.Euler(0, Math.PI / 2, 0), nLocal: new THREE.Vector3(1, 0, 0) },
          { id: 'nx', pos: new THREE.Vector3(-half, 0, 0), rot: new THREE.Euler(0, -Math.PI / 2, 0), nLocal: new THREE.Vector3(-1, 0, 0) },
          { id: 'py', pos: new THREE.Vector3(0, half, 0), rot: new THREE.Euler(-Math.PI / 2, 0, 0), nLocal: new THREE.Vector3(0, 1, 0) },
          { id: 'ny', pos: new THREE.Vector3(0, -half, 0), rot: new THREE.Euler(Math.PI / 2, 0, 0), nLocal: new THREE.Vector3(0, -1, 0) },
          { id: 'pz', pos: new THREE.Vector3(0, 0, half), rot: new THREE.Euler(0, 0, 0), nLocal: new THREE.Vector3(0, 0, 1) },
          { id: 'nz', pos: new THREE.Vector3(0, 0, -half), rot: new THREE.Euler(0, Math.PI, 0), nLocal: new THREE.Vector3(0, 0, -1) },
        ];

        for (const cfg of configs) {
          const faceData = cl.faces.find((f) => f.id === cfg.id);
          const col = faceRoleColor(faceData?.role ?? 'grazing');
          const plane = new THREE.Mesh(
            new THREE.PlaneGeometry(Lw, Lw),
            new THREE.MeshPhysicalMaterial({
              color: col,
              emissive: col,
              emissiveIntensity: 0.25,
              transparent: true,
              opacity: 0.36,
              side: THREE.DoubleSide,
              depthWrite: false,
            })
          );
          plane.position.copy(cfg.pos);
          plane.rotation.copy(cfg.rot);
          cubeGroup.add(plane);

          if (params.showNormals) {
            cubeGroup.add(createArrowMesh(cfg.pos, cfg.nLocal, 1.05, col, 0.036));
          }
        }

        // Crisp wireframe cube edges
        cubeGroup.add(
          new THREE.LineSegments(
            new THREE.EdgesGeometry(new THREE.BoxGeometry(Lw, Lw, Lw)),
            new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.65 })
          )
        );

        cubeGroup.rotation.order = 'YZX';
        cubeGroup.rotation.y = (params.cubeYawDeg * Math.PI) / 180;
        cubeGroup.rotation.z = (params.cubePitchDeg * Math.PI) / 180;
        group.add(cubeGroup);
      } else {
        // Hemisphere cap + flat base along +x
        const R = Lw * 0.72;
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(R, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.5),
          new THREE.MeshPhysicalMaterial({
            color: 0x10b981,
            emissive: 0x059669,
            emissiveIntensity: 0.28,
            transparent: true,
            opacity: 0.38,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        dome.rotation.z = -Math.PI / 2;
        group.add(dome);

        const base = new THREE.Mesh(
          new THREE.CircleGeometry(R, 40),
          new THREE.MeshPhysicalMaterial({
            color: 0xf43f5e,
            emissive: 0xbe123c,
            emissiveIntensity: 0.3,
            transparent: true,
            opacity: 0.45,
            side: THREE.DoubleSide,
          })
        );
        base.rotation.y = Math.PI / 2;
        group.add(base);

        if (params.showNormals) {
          group.add(createArrowMesh(new THREE.Vector3(0, 0, 0), new THREE.Vector3(-1, 0, 0), 1.3, 0xfb7185, 0.044));
          // Sample outward radial normals across curved dome
          const polarAngles = [0, 0.55, 1.05];
          for (const th of polarAngles) {
            const count = th === 0 ? 1 : 6;
            for (let k = 0; k < count; k++) {
              const phi = (k / count) * Math.PI * 2;
              const nx = Math.cos(th);
              const ny = Math.sin(th) * Math.cos(phi);
              const nz = Math.sin(th) * Math.sin(phi);
              const nVec = new THREE.Vector3(nx, ny, nz);
              group.add(createArrowMesh(nVec.clone().multiplyScalar(R), nVec, 0.85, 0x34d399, 0.028));
            }
          }
        }
      }
    }

    // =========================================================================
    // MODE 4: SIDE-BY-SIDE DUAL SCENARIO COMPARISON (SKILL 2.C)
    // =========================================================================
    else {
      const sides = [
        {
          xCenter: -2.6,
          shape: params.compShapeA,
          sizeW: params.compSizeACm * CM_TO_WORLD * 0.82,
          fieldMT: params.compFieldAMT,
          tiltDeg: params.compTiltADeg,
          flux: result.compare.fluxAMicroWb,
          accent: 0x38bdf8,
        },
        {
          xCenter: 2.6,
          shape: params.compShapeB,
          sizeW: params.compSizeBCm * CM_TO_WORLD * 0.82,
          fieldMT: params.compFieldBMT,
          tiltDeg: params.compTiltBDeg,
          flux: result.compare.fluxBMicroWb,
          accent: 0xf59e0b,
        },
      ];

      // Center vertical divider line
      group.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, -2.9, 0),
            new THREE.Vector3(0, 2.9, 0),
          ]),
          new THREE.LineBasicMaterial({ color: 0x334155 })
        )
      );

      for (const sd of sides) {
        const fillCol = sd.flux > 1e-3 ? 0x10b981 : sd.flux < -1e-3 ? 0xf43f5e : 0x64748b;

        // Vertical +y uniform magnetic field array in this zone
        if (params.showFieldLines) {
          const density = Math.max(3, Math.min(5, Math.round(2 + sd.fieldMT / 30)));
          for (let ix = 0; ix < density; ix++) {
            const xOff = sd.xCenter - 1.5 + (ix / (density - 1)) * 3.0;
            group.add(
              new THREE.Line(
                new THREE.BufferGeometry().setFromPoints([
                  new THREE.Vector3(xOff, -2.5, 0),
                  new THREE.Vector3(xOff, 2.5, 0),
                ]),
                new THREE.LineBasicMaterial({ color: sd.accent, transparent: true, opacity: 0.35 })
              )
            );
            group.add(
              createArrowMesh(
                new THREE.Vector3(xOff, 2.25, 0),
                new THREE.Vector3(0, 1, 0),
                0.38,
                sd.accent,
                0.022
              )
            );
          }
        }

        // Loop plate: default normal is +z; rotate X by -90° so θ=0° has normal +y (aligned with B = +y), then rotate Z by -tiltDeg!
        const pivot = new THREE.Group();
        pivot.position.set(sd.xCenter, 0.25, 0);
        const plate = createShapePlate(sd.shape, sd.sizeW, sd.sizeW, fillCol, sd.accent, 0.45);
        plate.rotation.x = -Math.PI / 2;
        pivot.add(plate);
        pivot.rotation.z = -(sd.tiltDeg * Math.PI) / 180;
        group.add(pivot);

        // Normal arrow A from loop center
        if (params.showNormals) {
          const rad = (sd.tiltDeg * Math.PI) / 180;
          group.add(
            createArrowMesh(
              new THREE.Vector3(sd.xCenter, 0.25, 0),
              new THREE.Vector3(Math.sin(rad), Math.cos(rad), 0),
              1.6,
              0xfbbf24,
              0.044
            )
          );
        }

        // Horizontal projected shadow A_⊥ on floor plane y = -2.2
        if (params.showProjectedShadow) {
          const cosAbs = Math.abs(Math.cos((sd.tiltDeg * Math.PI) / 180));
          if (cosAbs > 0.03) {
            const shadow = createShapePlate(sd.shape, sd.sizeW * cosAbs, sd.sizeW, sd.accent, sd.accent, 0.24);
            shadow.rotation.x = -Math.PI / 2;
            shadow.position.set(sd.xCenter, -2.2, 0);
            group.add(shadow);
          }
        }
      }
    }
  }, [params, result]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[var(--surface-canvas)]">
      <div ref={mountRef} className="w-full h-full" />

      {/* Top-Left Legend Overlay */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-3 rounded-xl bg-[var(--surface-elevated)]/85 border border-sky-500/25 px-3.5 py-2 text-[11px] text-slate-200 backdrop-blur-md shadow-lg">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400 shrink-0" />
          <MathText text="\vec{B} Field" />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
          <MathText text="Normal \vec{A}" />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shrink-0" />
          <MathText text="+Φ_B (Exiting)" />
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-400 shrink-0" />
          <MathText text="−Φ_B (Entering)" />
        </span>
        {params.mode === 'dual_compare' && (
          <span className="inline-flex items-center gap-1.5 text-cyan-200 font-medium pl-1 border-l border-white/10">
            Left: A · Right: B
          </span>
        )}
      </div>

      {/* Bottom-Left Camera Hint */}
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-[var(--surface-elevated)]/80 border border-white/10 px-2.5 py-1 text-[10px] text-slate-400 backdrop-blur-sm">
        {viewMode === '3d'
          ? '3D Orbit · Drag to rotate · Scroll to zoom · Right-drag to pan'
          : '2D View · Drag to orbit into 3D · Scroll to zoom'}
      </div>
    </div>
  );
}
