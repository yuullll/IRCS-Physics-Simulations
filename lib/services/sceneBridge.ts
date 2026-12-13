'use client';

import { useEffect, useRef } from 'react';
import type { PhysicsSimulationMode } from '@/lib/catalog/physics-catalog';
import type { CameraState, SceneSnapshot } from '@/lib/types/lab';

interface SceneBridgeHandler {
  mode: PhysicsSimulationMode;
  capture: () => Record<string, unknown>;
  restore: (state: Record<string, unknown>) => void;
}

interface ActiveCameraAdapter {
  get: () => CameraState | undefined;
  set: (cam: CameraState) => void;
}

interface PendingSceneRestore {
  mode: PhysicsSimulationMode;
  workbenchState?: Record<string, unknown>;
  camera?: CameraState;
  createdAt: number;
}

interface OrbitControlsLike {
  object?: {
    position?: {
      x: number;
      y: number;
      z: number;
      set: (x: number, y: number, z: number) => unknown;
    };
  };
  target?: {
    x: number;
    y: number;
    z: number;
    set: (x: number, y: number, z: number) => unknown;
  };
  update?: () => unknown;
}

const PENDING_TTL_MS = 20_000;

let activeHandler: SceneBridgeHandler | null = null;
let activeCamera: ActiveCameraAdapter | null = null;
let pendingRestore: PendingSceneRestore | null = null;
let pendingFullSnapshot: { snapshot: SceneSnapshot; createdAt: number } | null = null;

/**
 * Queues a full SceneSnapshot across Next.js page transitions (e.g. from /SavedScenes/<code>
 * or Home/Unit pages into /[...slug]/page.tsx) so viewMode, fieldData/circuitData, workbenchState,
 * and camera all survive a full SimulationCockpit remount.
 */
export function queueFullNavigationRestore(snapshot: SceneSnapshot): void {
  const cloned = JSON.parse(JSON.stringify(snapshot)) as SceneSnapshot;
  pendingFullSnapshot = { snapshot: cloned, createdAt: Date.now() };
  queueOrApplySceneRestore(cloned);
}

/**
 * Consumes a pending cross-route full snapshot if it matches the currently active simulation mode.
 */
export function consumeFullNavigationRestore(mode: PhysicsSimulationMode): SceneSnapshot | null {
  if (!pendingFullSnapshot) return null;
  if (Date.now() - pendingFullSnapshot.createdAt > PENDING_TTL_MS) {
    pendingFullSnapshot = null;
    return null;
  }
  if (pendingFullSnapshot.snapshot.mode !== mode) return null;
  const snap = pendingFullSnapshot.snapshot;
  pendingFullSnapshot = null;
  return snap;
}

function isValidCameraState(cam: unknown): cam is CameraState {
  if (!cam || typeof cam !== 'object') return false;
  const c = cam as Record<string, unknown>;
  return (
    typeof c.x === 'number' &&
    Number.isFinite(c.x) &&
    typeof c.y === 'number' &&
    Number.isFinite(c.y) &&
    typeof c.z === 'number' &&
    Number.isFinite(c.z) &&
    typeof c.targetX === 'number' &&
    Number.isFinite(c.targetX) &&
    typeof c.targetY === 'number' &&
    Number.isFinite(c.targetY) &&
    typeof c.targetZ === 'number' &&
    Number.isFinite(c.targetZ)
  );
}

function clearStalePending(): void {
  if (pendingRestore && Date.now() - pendingRestore.createdAt > PENDING_TTL_MS) {
    pendingRestore = null;
  }
}

function applyCameraDelayed(adapter: ActiveCameraAdapter, cam: CameraState): void {
  if (typeof window === 'undefined') {
    adapter.set(cam);
    return;
  }
  // Apply after two animation frames so initial viewMode/default camera effects settle first
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      if (activeCamera === adapter) {
        try {
          adapter.set(cam);
        } catch {
          // Ignore disposed Three.js camera edge cases
        }
      }
    });
  });
}

/**
 * Registers the currently active simulation workbench's state capture/restore handlers.
 * If a scene restore was queued for this simulation mode before the dynamic chunk mounted,
 * it is applied immediately.
 */
export function registerSceneStateBridge(
  mode: PhysicsSimulationMode,
  capture: () => Record<string, unknown>,
  restore: (state: Record<string, unknown>) => void
): () => void {
  clearStalePending();
  const handler: SceneBridgeHandler = { mode, capture, restore };
  activeHandler = handler;

  if (pendingRestore && pendingRestore.mode === mode && pendingRestore.workbenchState) {
    const stateToApply = pendingRestore.workbenchState;
    pendingRestore.workbenchState = undefined;
    if (!pendingRestore.camera) {
      pendingRestore = null;
    }
    try {
      restore(stateToApply);
    } catch {
      // Ignore malformed legacy state payloads
    }
  }

  return () => {
    if (activeHandler === handler) {
      activeHandler = null;
    }
  };
}

/**
 * Registers a Three.js OrbitControls instance so saved scenes capture and restore exact 3D camera framing.
 */
export function registerOrbitControlsCamera(controls: OrbitControlsLike): () => void {
  clearStalePending();
  const adapter: ActiveCameraAdapter = {
    get: () => {
      const pos = controls?.object?.position;
      const tgt = controls?.target;
      if (!pos || !tgt) return undefined;
      return {
        x: Number(pos.x.toFixed(4)),
        y: Number(pos.y.toFixed(4)),
        z: Number(pos.z.toFixed(4)),
        targetX: Number(tgt.x.toFixed(4)),
        targetY: Number(tgt.y.toFixed(4)),
        targetZ: Number(tgt.z.toFixed(4)),
      };
    },
    set: (cam: CameraState) => {
      if (!isValidCameraState(cam)) return;
      controls?.object?.position?.set(cam.x, cam.y, cam.z);
      controls?.target?.set(cam.targetX, cam.targetY, cam.targetZ);
      controls?.update?.();
    },
  };

  activeCamera = adapter;

  if (pendingRestore && pendingRestore.camera) {
    const camToApply = pendingRestore.camera;
    pendingRestore.camera = undefined;
    if (!pendingRestore.workbenchState) {
      pendingRestore = null;
    }
    applyCameraDelayed(adapter, camToApply);
  }

  return () => {
    if (activeCamera === adapter) {
      activeCamera = null;
    }
  };
}

/**
 * Captures the active simulation's workbench state and camera state (if registered).
 */
export function captureRegisteredSceneState(mode: PhysicsSimulationMode): {
  workbenchState?: Record<string, unknown>;
  camera?: CameraState;
} {
  let workbenchState: Record<string, unknown> | undefined;
  let camera: CameraState | undefined;

  if (activeHandler && activeHandler.mode === mode) {
    try {
      const captured = activeHandler.capture();
      if (captured && typeof captured === 'object') {
        // Deep-clone plain JSON data so subsequent React state mutations never alias snapshots
        workbenchState = JSON.parse(JSON.stringify(captured)) as Record<string, unknown>;
      }
    } catch {
      workbenchState = undefined;
    }
  }

  if (activeCamera) {
    try {
      const cam = activeCamera.get();
      if (isValidCameraState(cam)) {
        camera = cam;
      }
    } catch {
      camera = undefined;
    }
  }

  return { workbenchState, camera };
}

/**
 * Immediately restores a snapshot if the matching workbench is already mounted,
 * or queues it so the dynamically imported workbench applies it upon mount.
 */
export function queueOrApplySceneRestore(snapshot: SceneSnapshot): void {
  const mode = snapshot.mode;
  const ws =
    snapshot.workbenchState && typeof snapshot.workbenchState === 'object'
      ? (JSON.parse(JSON.stringify(snapshot.workbenchState)) as Record<string, unknown>)
      : undefined;
  const cam = isValidCameraState(snapshot.camera) ? { ...snapshot.camera } : undefined;

  if (activeHandler && activeHandler.mode === mode) {
    if (ws) {
      try {
        activeHandler.restore(ws);
      } catch {
        // Ignore malformed payloads
      }
    }
    if (cam && activeCamera) {
      applyCameraDelayed(activeCamera, cam);
    } else if (cam) {
      pendingRestore = { mode, camera: cam, createdAt: Date.now() };
    }
    return;
  }

  if (ws || cam) {
    pendingRestore = {
      mode,
      workbenchState: ws,
      camera: cam,
      createdAt: Date.now(),
    };
  }
}

/**
 * React hook for simulation workbenches to participate in universal Saved Scene & Shared Link
 * state capture and restoration with zero re-registration churn.
 */
export function useSceneSnapshotBridge(
  mode: PhysicsSimulationMode,
  captureFn: () => Record<string, unknown>,
  restoreFn: (state: Record<string, unknown>) => void
): void {
  const captureRef = useRef(captureFn);
  const restoreRef = useRef(restoreFn);

  useEffect(() => {
    captureRef.current = captureFn;
    restoreRef.current = restoreFn;
  });

  useEffect(() => {
    return registerSceneStateBridge(
      mode,
      () => captureRef.current(),
      state => restoreRef.current(state)
    );
  }, [mode]);
}
