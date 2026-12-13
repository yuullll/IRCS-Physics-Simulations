'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { registerOrbitControlsCamera } from '@/lib/services/sceneBridge';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  type Mag123ComputedState,
  type Mag123Params,
} from '@/lib/physics/mag-12-3';

export interface Mag123ViewportProps {
  params: Mag123Params;
  result: Mag123ComputedState;
  viewMode: '3d' | '2d';
  resetSimNonce: number;
}

function createLabelSprite(
  text: string,
  accentColor = '#38bdf8',
  bgHex = 'rgba(7, 17, 34, 0.94)',
  scaleH = 0.24,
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

interface BeadTrack {
  mesh: THREE.Mesh;
  curve: THREE.Curve<THREE.Vector3>;
  offset: number;
  speedSign: number;
}

interface BiotSavartRig {
  beads: BeadTrack[];
  concentricGroup: THREE.Group | null;
}

export function Mag123Viewport({
  params,
  result,
  viewMode,
  resetSimNonce,
}: Mag123ViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const paramsRef = useRef<Mag123Params>(params);
  const dynamicGroupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  const rigRef = useRef<BiotSavartRig>({
    beads: [],
    concentricGroup: null,
  });

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);

  const applyCamera = (mode: Mag123Params['mode'], vm: '3d' | '2d') => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;

    if (vm === '2d') {
      cam.position.set(0, 0.3, 9.2);
      ctrl.target.set(0, 0.3, 0);
    } else if (mode === 'loop_axial_field') {
      cam.position.set(3.8, 2.4, 6.2);
      ctrl.target.set(0.3, 0.1, 0);
    } else if (mode === 'circular_arc_center') {
      cam.position.set(2.2, 2.5, 7.6);
      ctrl.target.set(0, 0.25, 0);
    } else {
      cam.position.set(2.6, 2.7, 7.6);
      ctrl.target.set(0, 0.35, 0);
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
    camera.position.set(2.6, 2.7, 7.6);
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
    controls.target.set(0, 0.35, 0);
    controls.maxDistance = 24;
    controls.minDistance = 3.0;
    controlsRef.current = controls;

    scene.add(new THREE.AmbientLight(0xdbeafe, 0.52));
    const keyLight = new THREE.DirectionalLight(0xf0f9ff, 1.38);
    keyLight.position.set(6, 10, 8);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.72);
    rimLight.position.set(-7, 5, -6);
    scene.add(rimLight);
    const warmLight = new THREE.PointLight(0xf59e0b, 0.45, 22);
    warmLight.position.set(4, 3, 5);
    scene.add(warmLight);

    const grid = new THREE.GridHelper(24, 24, 0x0284c7, 0x0c1d38);
    grid.position.y = -2.1;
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
      const rig = rigRef.current;

      if (p.isPlaying) {
        simT += dt * p.simSpeed;
      }

      // Animate streaming current beads along every copper wire path
      const rate = 0.22 + (p.currentA / 25) * 0.35;
      for (const b of rig.beads) {
        const u = ((b.offset + simT * rate * b.speedSign) % 1 + 1) % 1;
        const pos = b.curve.getPointAt(u);
        b.mesh.position.copy(pos);
      }

      if (rig.concentricGroup) {
        const dirSign = p.currentReversed ? -1 : 1;
        rig.concentricGroup.rotation.x = simT * 0.75 * dirSign;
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

  // Extract primitive fields cleanly outside useEffect for 0 ESLint warnings
  const stBExact = result.straight.bExactMicroT;
  const stSampleX = result.straight.samplePosM.x;
  const stSignedI = result.straight.signedCurrentA;

  const arcBNet = result.arc.bNetMicroT;
  const arcBInner = result.arc.bInnerArcMicroT;
  const arcBOuter = result.arc.bOuterArcMicroT;
  const arcSignedI = result.arc.signedCurrentA;

  const axBExact = result.axial.bExactAxialMicroT;
  const axSignedI = result.axial.signedCurrentA;

  const wfForceExact = result.wireForce.fNetExactN;
  const wfInteraction = result.wireForce.interactionType;

  // Rebuild 3D Wire & Field Apparatus when structural parameters change
  useEffect(() => {
    const group = dynamicGroupRef.current;
    if (!group) return;
    disposeGroup(group);

    const rig: BiotSavartRig = {
      beads: [],
      concentricGroup: null,
    };
    rigRef.current = rig;

    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x92400e,
      emissiveIntensity: 0.35,
      metalness: 0.82,
      roughness: 0.24,
    });
    const leadWireMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.7,
      roughness: 0.3,
    });
    const beadGeo = new THREE.SphereGeometry(0.085, 14, 12);
    const beadMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const addBeadStream = (curve: THREE.Curve<THREE.Vector3>, count: number, speedSign: number) => {
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(beadGeo, beadMat);
        group.add(mesh);
        rig.beads.push({ mesh, curve, offset: i / count, speedSign });
      }
    };

    // -----------------------------------------------------------------------
    // MODE 1: STRAIGHT WIRE PERPENDICULAR BISECTOR (EK 12.3.A.1–2)
    // -----------------------------------------------------------------------
    if (params.mode === 'straight_bisector') {
      const lenVis = 1.6 + (params.wireLengthM / 4.0) * 4.4;
      const halfVis = lenVis * 0.5;
      const aVis = 0.7 + (params.bisectorDistAM / 0.8) * 1.9;
      const signI = stSignedI >= 0 ? 1 : -1;

      const wireCurve = new THREE.LineCurve3(
        new THREE.Vector3(-halfVis, 0, 0),
        new THREE.Vector3(halfVis, 0, 0),
      );
      const wireMesh = new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 32, 0.075, 14, false), copperMat);
      group.add(wireMesh);
      addBeadStream(wireCurve, 9, signI);

      // Concentric tangential B-field circles centered on wire (EK 12.3.A.2!)
      if (params.showConcentricCircles) {
        const ringGroup = new THREE.Group();
        for (const rx of [-halfVis * 0.55, 0, halfVis * 0.55]) {
          for (const rad of [0.55, 1.05]) {
            const torus = new THREE.Mesh(
              new THREE.TorusGeometry(rad, 0.018, 8, 42),
              new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48 }),
            );
            torus.rotation.y = Math.PI / 2;
            torus.position.x = rx;
            ringGroup.add(torus);

            for (let k = 0; k < 4; k++) {
              const a = (k * Math.PI) / 2;
              const cone = new THREE.Mesh(
                new THREE.ConeGeometry(0.06, 0.18, 8),
                new THREE.MeshBasicMaterial({ color: 0x34d399 }),
              );
              cone.position.set(rx, rad * Math.cos(a), rad * Math.sin(a));
              const tang = new THREE.Vector3(0, -Math.sin(a) * signI, Math.cos(a) * signI).normalize();
              cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tang);
              ringGroup.add(cone);
            }
          }
        }
        group.add(ringGroup);
        rig.concentricGroup = ringGroup;
      }

      // Perpendicular bisector line to Probe P at (0, aVis, 0)
      const probePos = new THREE.Vector3(0, aVis, 0);
      group.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), probePos]),
          new THREE.LineDashedMaterial({ color: 0x475569, dashSize: 0.12, gapSize: 0.08 }),
        ),
      );

      const probeMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 1),
        new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x059669, emissiveIntensity: 0.55 }),
      );
      probeMesh.position.copy(probePos);
      group.add(probeMesh);

      // Highlighted dℓ element + r vector + purely tangential dB vector!
      if (params.showElementVectors) {
        const sampleVisX = (stSampleX / Math.max(0.1, params.wireLengthM)) * lenVis;
        const elemPos = new THREE.Vector3(sampleVisX, 0, 0);

        const sleeve = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.12, 0.28, 16),
          new THREE.MeshBasicMaterial({ color: 0xfef08a }),
        );
        sleeve.rotation.z = Math.PI / 2;
        sleeve.position.copy(elemPos);
        group.add(sleeve);

        // dℓ arrow along current
        group.add(new THREE.ArrowHelper(new THREE.Vector3(signI, 0, 0), elemPos, 0.65, 0xfef08a, 0.2, 0.12));

        // Position vector r from dℓ to Probe P
        const rDir = probePos.clone().sub(elemPos);
        group.add(
          new THREE.ArrowHelper(
            rDir.clone().normalize(),
            elemPos,
            Math.max(0.2, rDir.length() - 0.18),
            0x38bdf8,
            0.22,
            0.12,
          ),
        );

        // Resulting net B vector at Probe P along ±z (perpendicular to both wire & r!)
        const bDir = new THREE.Vector3(0, 0, stBExact >= 0 ? 1 : -1);
        group.add(new THREE.ArrowHelper(bDir, probePos, 1.45, 0x34d399, 0.28, 0.16));
      }

      const pLbl = createLabelSprite(
        `P (a=${params.bisectorDistAM.toFixed(2)}m): B = ${Math.abs(stBExact).toFixed(2)} µT (${stBExact >= 0 ? '⊙ +z' : '⊗ −z'})`,
        '#34d399',
      );
      pLbl.position.set(0, aVis + 0.52, stBExact >= 0 ? 0.55 : -0.55);
      group.add(pLbl);
      return;
    }

    // -----------------------------------------------------------------------
    // MODE 2: CIRCULAR LOOP & ARC SEGMENT CENTER (EK 12.3.A.3 & Boundary #3)
    // -----------------------------------------------------------------------
    if (params.mode === 'circular_arc_center') {
      const signI = arcSignedI >= 0 ? 1 : -1;
      const r1Vis = 0.85 + (params.arcRadius1M / 0.45) * 1.15;
      const r2Vis = Math.max(r1Vis + 0.65, 0.85 + (params.arcRadius2M / 0.65) * 1.9);
      const thetaRad = (params.arcAngleDeg * Math.PI) / 180;
      const startAng = Math.PI * 0.5 - thetaRad * 0.5;

      const buildArcPts = (r: number, segs: number, reverse = false) => {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= segs; i++) {
          const u = reverse ? 1 - i / segs : i / segs;
          const a = startAng + u * thetaRad;
          pts.push(new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), 0));
        }
        return pts;
      };

      // Inner / primary circular arc
      const arc1Pts = buildArcPts(r1Vis, 48, false);
      const arc1Curve = new THREE.CatmullRomCurve3(arc1Pts);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(arc1Curve, 64, 0.075, 14, false), copperMat));
      addBeadStream(arc1Curve, Math.max(4, Math.round(params.arcAngleDeg / 35)), signI);

      // Straight radial lead wires (if arc < 360°) showing dℓ || r̂ => zero contribution!
      if (params.arcAngleDeg < 355) {
        const aStart = startAng;
        const aEnd = startAng + thetaRad;
        if (params.arcGeometry === 'single_arc') {
          const leadOutLen = 1.15;
          for (const ang of [aStart, aEnd]) {
            const pIn = new THREE.Vector3(r1Vis * Math.cos(ang), r1Vis * Math.sin(ang), 0);
            const pOut = new THREE.Vector3((r1Vis + leadOutLen) * Math.cos(ang), (r1Vis + leadOutLen) * Math.sin(ang), 0);
            const lc = new THREE.LineCurve3(pIn, pOut);
            group.add(new THREE.Mesh(new THREE.TubeGeometry(lc, 8, 0.055, 10, false), leadWireMat));
            // Dashed radial ray aimed right through center O!
            group.add(
              new THREE.Line(
                new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), pIn]),
                new THREE.LineDashedMaterial({ color: 0x475569, dashSize: 0.1, gapSize: 0.08 }),
              ),
            );
          }
          const zeroLeadLbl = createLabelSprite('Radial Leads: dℓ ∥ r̂ ⇒ B = 0!', '#94a3b8', 'rgba(7,17,34,0.92)', 0.2);
          zeroLeadLbl.position.set(0, -1.55, 0);
          group.add(zeroLeadLbl);
        } else {
          // Concentric hairpin: outer arc R2 carrying opposite-sense return current + radial connectors
          const arc2Pts = buildArcPts(r2Vis, 48, false);
          const arc2Curve = new THREE.CatmullRomCurve3(arc2Pts);
          const outerMat = new THREE.MeshStandardMaterial({
            color: 0x0284c7,
            emissive: 0x0369a1,
            emissiveIntensity: 0.35,
            metalness: 0.78,
            roughness: 0.24,
          });
          group.add(new THREE.Mesh(new THREE.TubeGeometry(arc2Curve, 64, 0.072, 14, false), outerMat));
          addBeadStream(arc2Curve, Math.max(4, Math.round(params.arcAngleDeg / 35)), -signI);

          for (const ang of [aStart, aEnd]) {
            const p1 = new THREE.Vector3(r1Vis * Math.cos(ang), r1Vis * Math.sin(ang), 0);
            const p2 = new THREE.Vector3(r2Vis * Math.cos(ang), r2Vis * Math.sin(ang), 0);
            group.add(
              new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(p1, p2), 8, 0.06, 10, false), leadWireMat),
            );
          }
        }
      }

      // Center Point O probe & resultant B_net vector along ±z
      const centerMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 20, 16),
        new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x059669, emissiveIntensity: 0.6 }),
      );
      group.add(centerMesh);

      if (Math.abs(arcBNet) > 1e-6) {
        const bDir = new THREE.Vector3(0, 0, arcBNet > 0 ? 1 : -1);
        group.add(new THREE.ArrowHelper(bDir, new THREE.Vector3(0, 0, 0), 1.65, 0x34d399, 0.3, 0.16));
      }

      const cLbl = createLabelSprite(
        params.arcGeometry === 'concentric_hairpin'
          ? `O: B_net = ${Math.abs(arcBNet).toFixed(1)} µT (In ${Math.abs(arcBInner).toFixed(1)} − Out ${Math.abs(arcBOuter).toFixed(1)})`
          : `Center O: B = ${Math.abs(arcBNet).toFixed(2)} µT (${arcBNet >= 0 ? '⊙ +z' : '⊗ −z'})`,
        '#34d399',
      );
      cLbl.position.set(0, -0.58, 0.45);
      group.add(cLbl);
      return;
    }

    // -----------------------------------------------------------------------
    // MODE 3: CIRCULAR LOOP CENTRAL AXIS B_x(x) (Boundary Case #2)
    // -----------------------------------------------------------------------
    if (params.mode === 'loop_axial_field') {
      const rVis = 0.85 + (params.loopRadiusM / 0.5) * 1.15;
      const xVis = (params.axialPosXM / 1.0) * 2.85;
      const signI = axSignedI >= 0 ? 1 : -1;

      // Central x-axis guide line
      group.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-3.2, 0, 0),
            new THREE.Vector3(3.4, 0, 0),
          ]),
          new THREE.LineDashedMaterial({ color: 0x475569, dashSize: 0.14, gapSize: 0.08 }),
        ),
      );

      // Circular loop in yz-plane centered at origin
      const loopPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 64; i++) {
        const phi = (i / 64) * Math.PI * 2;
        loopPts.push(new THREE.Vector3(0, rVis * Math.cos(phi), rVis * Math.sin(phi)));
      }
      const loopCurve = new THREE.CatmullRomCurve3(loopPts, true);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(loopCurve, 72, 0.08 + params.loopTurnsN * 0.006, 14, true), copperMat));
      addBeadStream(loopCurve, 10, signI);

      // Axial Probe P at (xVis, 0, 0)
      const probePos = new THREE.Vector3(xVis, 0, 0);
      const probe = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 1),
        new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x059669, emissiveIntensity: 0.55 }),
      );
      probe.position.copy(probePos);
      group.add(probe);

      // Resultant axial magnetic field vector B_x along ±x
      const bSignX = axBExact >= 0 ? 1 : -1;
      const bArrowLen = 0.6 + Math.min(1.4, (Math.abs(axBExact) / 40) * 1.2);
      group.add(new THREE.ArrowHelper(new THREE.Vector3(bSignX, 0, 0), probePos, bArrowLen, 0x34d399, 0.28, 0.15));

      // Symmetry Twin Elements (top +y & bottom -y) showing dB_perp cancellation!
      if (params.showTwinCancellation) {
        const topPos = new THREE.Vector3(0, rVis, 0);
        const botPos = new THREE.Vector3(0, -rVis, 0);
        for (const [elPos, ySign] of [
          [topPos, 1],
          [botPos, -1],
        ] as const) {
          const twinDot = new THREE.Mesh(
            new THREE.SphereGeometry(0.13, 16, 12),
            new THREE.MeshBasicMaterial({ color: 0xfef08a }),
          );
          twinDot.position.copy(elPos);
          group.add(twinDot);

          // r vector from element to probe P
          group.add(
            new THREE.Line(
              new THREE.BufferGeometry().setFromPoints([elPos, probePos]),
              new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7 }),
            ),
          );

          // Tilted dB vector perpendicular to r in xy-plane:
          // r = (xVis, -ySign*rVis, 0) => dB direction = signI * (rVis, ySign*xVis, 0)
          const dbDir = new THREE.Vector3(rVis * signI, ySign * xVis * signI, 0).normalize();
          group.add(new THREE.ArrowHelper(dbDir, probePos, 1.15, 0xfbbf24, 0.22, 0.11));

          // Vertical canceling component dB_y (rose dashed!)
          const dbY = dbDir.y * 1.15;
          if (Math.abs(dbY) > 0.08) {
            group.add(
              new THREE.ArrowHelper(
                new THREE.Vector3(0, dbY > 0 ? 1 : -1, 0),
                probePos,
                Math.abs(dbY),
                0xfb7185,
                0.18,
                0.1,
              ),
            );
          }
        }
      }

      const axLbl = createLabelSprite(
        `x = ${params.axialPosXM.toFixed(2)} m · B_x = ${Math.abs(axBExact).toFixed(2)} µT`,
        '#34d399',
      );
      axLbl.position.set(xVis, 0.85, 0);
      group.add(axLbl);
      return;
    }

    // -----------------------------------------------------------------------
    // MODE 4: MAGNETIC FORCE ON WIRES F_B = ∫ I(dℓ × B) (LO 12.3.B)
    // -----------------------------------------------------------------------
    const signI = params.currentReversed ? -1 : 1;

    if (params.forceScenario === 'parallel_wires') {
      const sepVis = 0.7 + (params.parallelDistDM / 0.4) * 2.1;
      const wire1Y = sepVis * 0.5;
      const wire2Y = -sepVis * 0.5;
      const sign2 = params.parallelSameDir ? signI : -signI;

      const c1 = new THREE.LineCurve3(new THREE.Vector3(-2.8, wire1Y, 0), new THREE.Vector3(2.8, wire1Y, 0));
      const c2 = new THREE.LineCurve3(new THREE.Vector3(-2.8, wire2Y, 0), new THREE.Vector3(2.8, wire2Y, 0));
      group.add(
        new THREE.Mesh(new THREE.TubeGeometry(c1, 24, 0.075, 14, false), copperMat),
        new THREE.Mesh(new THREE.TubeGeometry(c2, 24, 0.075, 14, false), copperMat),
      );
      addBeadStream(c1, 7, signI);
      addBeadStream(c2, 7, sign2);

      // Equal-and-opposite force arrows (attract inward or repel outward)
      const attract = wfInteraction === 'attract';
      const f1DirY = attract ? -1 : 1;
      const f2DirY = attract ? 1 : -1;
      for (const fx of [-1.2, 0, 1.2]) {
        group.add(
          new THREE.ArrowHelper(new THREE.Vector3(0, f1DirY, 0), new THREE.Vector3(fx, wire1Y, 0), 0.85, 0xfb7185, 0.24, 0.13),
          new THREE.ArrowHelper(new THREE.Vector3(0, f2DirY, 0), new THREE.Vector3(fx, wire2Y, 0), 0.85, 0xfb7185, 0.24, 0.13),
        );
      }

      // Field ring around Wire 1 reaching Wire 2
      if (params.showConcentricCircles) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(sepVis, 0.02, 8, 48),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 }),
        );
        ring.rotation.y = Math.PI / 2;
        ring.position.set(0, wire1Y, 0);
        group.add(ring);
      }

      const lbl = createLabelSprite(
        `${attract ? 'ATTRACTIVE' : 'REPULSIVE'} · F/L = ${(result.wireForce.forcePerLengthNM * 1e4).toFixed(2)}×10⁻⁴ N/m`,
        attract ? '#34d399' : '#fb7185',
      );
      lbl.position.set(0, wire1Y + 1.15, 0);
      group.add(lbl);
      return;
    }

    // External uniform magnetic field B lattice (into page -z for semicircle; along +x or -z for straight)
    if (params.forceScenario === 'semicircle_in_b') {
      // Uniform B into page (-z)
      for (const gx of [-2.2, -1.1, 0, 1.1, 2.2]) {
        for (const gy of [-0.4, 0.7, 1.8]) {
          group.add(new THREE.ArrowHelper(new THREE.Vector3(0, 0, -1), new THREE.Vector3(gx, gy, 0.45), 0.8, 0x38bdf8, 0.18, 0.1));
        }
      }

      const rVis = 1.0 + (params.forceWireLengthM / 1.5) * 1.1;
      const archPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 48; i++) {
        // Left endpoint (-rVis, 0) over top arch to right endpoint (+rVis, 0)
        const a = Math.PI - (i / 48) * Math.PI;
        archPts.push(new THREE.Vector3(rVis * Math.cos(a), rVis * Math.sin(a), 0));
      }
      const archCurve = new THREE.CatmullRomCurve3(archPts);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(archCurve, 56, 0.08, 14, false), copperMat));
      addBeadStream(archCurve, 9, signI);

      // Dashed straight equivalent chord L_eff = 2R along x-axis!
      group.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-rVis, 0, 0), new THREE.Vector3(rVis, 0, 0)]),
          new THREE.LineDashedMaterial({ color: 0x34d399, dashSize: 0.14, gapSize: 0.08 }),
        ),
      );

      // Differential radial force arrows dF = I (dℓ × B) fanning outward (or inward) around semicircle!
      if (params.showElementVectors) {
        for (let k = 1; k <= 7; k++) {
          const a = Math.PI - (k / 8) * Math.PI;
          const pos = new THREE.Vector3(rVis * Math.cos(a), rVis * Math.sin(a), 0);
          // For +I going clockwise over top arch in B = -z: dF points radially OUTWARD (cos a, sin a, 0)!
          const dir = new THREE.Vector3(Math.cos(a) * signI, Math.sin(a) * signI, 0).normalize();
          group.add(new THREE.ArrowHelper(dir, pos, 0.65, 0xfb7185, 0.18, 0.1));
        }
      }

      // Giant resultant F_net = I(2R)B along ±y!
      group.add(
        new THREE.ArrowHelper(
          new THREE.Vector3(0, signI, 0),
          new THREE.Vector3(0, 0, 0.18),
          1.45,
          0x34d399,
          0.3,
          0.16,
        ),
      );

      const semiLbl = createLabelSprite(
        `F_net = I(2R)B = ${wfForceExact.toFixed(2)} N (Exact Straight-Chord Equiv!)`,
        '#34d399',
      );
      semiLbl.position.set(0, rVis + 1.05, 0);
      group.add(semiLbl);
      return;
    }

    // Straight wire tilted at angle θ relative to uniform B (along +x)
    for (const gy of [-1.2, 0, 1.2]) {
      for (const gz of [-0.8, 0.8]) {
        group.add(new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-2.4, gy, gz), 4.8, 0x38bdf8, 0.28, 0.14));
      }
    }
    const angRad = (params.wireAngleDeg * Math.PI) / 180;
    const halfW = 1.1 + (params.forceWireLengthM / 1.5) * 1.0;
    const pA = new THREE.Vector3(-halfW * Math.cos(angRad), -halfW * Math.sin(angRad), 0);
    const pB = new THREE.Vector3(halfW * Math.cos(angRad), halfW * Math.sin(angRad), 0);
    const sCurve = new THREE.LineCurve3(pA, pB);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(sCurve, 24, 0.08, 14, false), copperMat));
    addBeadStream(sCurve, 8, signI);

    if (wfForceExact > 1e-4) {
      // Wire in xy-plane, B along +x => dℓ × B points along -z (for +I & sin θ > 0)
      group.add(
        new THREE.ArrowHelper(
          new THREE.Vector3(0, 0, -signI),
          new THREE.Vector3(0, 0, 0),
          0.65 + Math.sin(angRad) * 1.15,
          0xfb7185,
          0.28,
          0.16,
        ),
      );
    }

    const stLbl = createLabelSprite(
      `F_B = I L B sin(${params.wireAngleDeg}°) = ${wfForceExact.toFixed(2)} N`,
      '#fb7185',
    );
    stLbl.position.set(0, 1.85, 0);
    group.add(stLbl);
  }, [
    params.mode,
    params.wireLengthM,
    params.bisectorDistAM,
    params.arcGeometry,
    params.arcRadius1M,
    params.arcRadius2M,
    params.arcAngleDeg,
    params.loopRadiusM,
    params.axialPosXM,
    params.loopTurnsN,
    params.forceScenario,
    params.wireAngleDeg,
    params.forceWireLengthM,
    params.parallelSameDir,
    params.parallelDistDM,
    params.currentReversed,
    params.showElementVectors,
    params.showConcentricCircles,
    params.showTwinCancellation,
    stBExact,
    stSampleX,
    stSignedI,
    arcBNet,
    arcBInner,
    arcBOuter,
    arcSignedI,
    axBExact,
    axSignedI,
    wfForceExact,
    wfInteraction,
    result.wireForce.forcePerLengthNM,
    resetSimNonce,
  ]);

  return (
    <div
      ref={containerRef}
      data-testid="mag123-viewport"
      className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      aria-label="Topic 12.3 Biot-Savart Law and Current-Carrying Wires 3D Viewport"
    />
  );
}
