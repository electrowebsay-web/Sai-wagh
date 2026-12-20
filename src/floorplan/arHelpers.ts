import * as THREE from 'three';

export const SQM_TO_SQFT = 10.7639104;
export const M_TO_FT = 3.2808399;

export type ArSubMode = 'tabletop' | 'walk';

export interface ArFootprintMetrics {
  /** Native plan area in sq ft before scaling */
  nativeSqFt: number;
  /** Target area requested by the user in sq ft */
  targetSqFt: number;
  /** Linear scale multiplier so scaled area == targetSqFt */
  scaleFactor: number;
  /** Scaled real-world width & depth in feet */
  widthFt: number;
  depthFt: number;
  /** Scaled real-world width & depth in meters */
  widthM: number;
  depthM: number;
}

export function computeArFootprint(
  nativeWidthM: number,
  nativeDepthM: number,
  targetSqFt: number,
): ArFootprintMetrics {
  const safeW = Math.max(1, nativeWidthM);
  const safeD = Math.max(1, nativeDepthM);
  const safeTarget = Math.max(100, Math.min(10000, targetSqFt));
  const nativeSqFt = safeW * safeD * SQM_TO_SQFT;
  const scaleFactor = Math.sqrt(safeTarget / nativeSqFt);
  const widthM = safeW * scaleFactor;
  const depthM = safeD * scaleFactor;
  return {
    nativeSqFt,
    targetSqFt: safeTarget,
    scaleFactor,
    widthM,
    depthM,
    widthFt: widthM * M_TO_FT,
    depthFt: depthM * M_TO_FT,
  };
}

/**
 * Creates a crisp 3D AR boundary frame (corner L-brackets + subtle perimeter lines)
 * that frames the active floor plan's exact footprint on the real-world ground plane.
 */
export function buildArBoundaryGroup(width: number, depth: number): THREE.Group {
  const g = new THREE.Group();
  g.name = 'ar-boundary-frame';

  const pad = 0.36;
  const hw = width / 2 + pad;
  const hd = depth / 2 + pad;
  const y = -0.42;

  const goldMat = new THREE.MeshBasicMaterial({
    color: 0xe6be72,
    transparent: true,
    opacity: 0.92,
  });

  const lineMat = new THREE.LineBasicMaterial({
    color: 0xf4dca8,
    transparent: true,
    opacity: 0.72,
  });

  // Outer perimeter line loop
  const pts = [
    new THREE.Vector3(-hw, y, -hd),
    new THREE.Vector3(hw, y, -hd),
    new THREE.Vector3(hw, y, hd),
    new THREE.Vector3(-hw, y, hd),
    new THREE.Vector3(-hw, y, -hd),
  ];
  const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
  g.add(new THREE.Line(lineGeo, lineMat));

  // Corner L-brackets for crisp AR floor-lock feel
  const arm = Math.min(width, depth) * 0.14;
  const thick = 0.1;
  const corners: Array<[number, number, number, number]> = [
    [-hw, -hd, 1, 1],
    [hw, -hd, -1, 1],
    [hw, hd, -1, -1],
    [-hw, hd, 1, -1],
  ];
  for (const [cx, cz, sx, sz] of corners) {
    const barX = new THREE.Mesh(new THREE.BoxGeometry(arm, 0.035, thick), goldMat);
    barX.position.set(cx + (sx * arm) / 2, y + 0.01, cz);
    g.add(barX);

    const barZ = new THREE.Mesh(new THREE.BoxGeometry(thick, 0.035, arm), goldMat);
    barZ.position.set(cx, y + 0.01, cz + (sz * arm) / 2);
    g.add(barZ);
  }

  // Subtle center placement ring underneath slab
  const ringGeo = new THREE.RingGeometry(Math.min(width, depth) * 0.09, Math.min(width, depth) * 0.1, 48);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xe6be72,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = y - 0.01;
  g.add(ring);

  return g;
}

export function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Line || child instanceof THREE.LineSegments) {
      child.geometry.dispose();
      const mat = child.material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat.dispose();
    }
  });
}
