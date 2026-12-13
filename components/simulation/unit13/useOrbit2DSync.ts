import * as THREE from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export interface Orbit2DSyncController {
  /** Wrap any programmatic camera positioning so it does not trigger auto-switch to 3D. */
  runProgrammatic: (fn: () => void) => void;
  /** Record the current camera view direction as the canonical 2D plane normal. */
  mark2DPose: () => void;
  /**
   * Call at the top of the camera-framing effect.
   * Returns true if `nextViewMode === '3d'` was triggered by user drag-rotation from 2D,
   * meaning we should NOT snap/reset the camera back to the default 3D pose.
   */
  consumeSkipReset: (nextViewMode: '3d' | '2d') => boolean;
  /** Remove event listeners on unmount. */
  dispose: () => void;
}

const ROTATION_THRESHOLD_RAD = 0.045; // ~2.6° polar/azimuthal orbit deviation triggers 2D -> 3D

/**
 * Synchronizes a Three.js OrbitControls camera with an external 2D/3D toggle button.
 * - While in 2D mode, zooming (dolly) and panning preserve the view direction (angle = 0),
 *   keeping the toggle in 2D.
 * - As soon as the user drags to rotate out of the 2D plane, it automatically switches
 *   the external toggle to '3d' WITHOUT snapping or interrupting the user's orbit drag.
 */
export function createOrbit2DSync(
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  getViewMode: () => '3d' | '2d',
  onAutoSwitchTo3D: () => void
): Orbit2DSyncController {
  let isProgrammatic = false;
  let autoSwitchedTo3D = false;
  let refDir2D: THREE.Vector3 | null = null;
  const tmpDir = new THREE.Vector3();

  const captureDir = (out: THREE.Vector3): THREE.Vector3 | null => {
    out.copy(camera.position).sub(controls.target);
    if (out.lengthSq() < 1e-10) return null;
    return out.normalize();
  };

  const handleControlsChange = () => {
    if (isProgrammatic) return;
    if (getViewMode() !== '2d') return;
    if (!refDir2D) {
      const captured = captureDir(new THREE.Vector3());
      if (captured) refDir2D = captured;
      return;
    }

    const cur = captureDir(tmpDir);
    if (!cur) return;

    const angleRad = cur.angleTo(refDir2D);
    if (angleRad > ROTATION_THRESHOLD_RAD) {
      autoSwitchedTo3D = true;
      refDir2D = null;
      onAutoSwitchTo3D();
    }
  };

  controls.addEventListener('change', handleControlsChange);

  return {
    runProgrammatic(fn: () => void) {
      isProgrammatic = true;
      try {
        fn();
      } finally {
        isProgrammatic = false;
      }
    },
    mark2DPose() {
      autoSwitchedTo3D = false;
      refDir2D = captureDir(new THREE.Vector3());
    },
    consumeSkipReset(nextViewMode: '3d' | '2d'): boolean {
      if (nextViewMode === '3d' && autoSwitchedTo3D) {
        autoSwitchedTo3D = false;
        return true;
      }
      autoSwitchedTo3D = false;
      return false;
    },
    dispose() {
      controls.removeEventListener('change', handleControlsChange);
    },
  };
}
