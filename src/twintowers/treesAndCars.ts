import * as THREE from 'three';
import { TowerTextureSet } from './textures';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Creates a merged 3-plane crossed & slightly domed botanical leaf card geometry
 * so alpha-cutout foliage crowns look lush, volumetric, and leaf-patterned from
 * every viewing angle (aerial top-down AND ground/eye level!).
 */
function createLeafCardClusterGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const planes = [
    { rx: 0.28, ry: 0.0, rz: 0.0 },
    { rx: -0.22, ry: Math.PI / 3, rz: 0.14 },
    { rx: 0.18, ry: (Math.PI * 2) / 3, rz: -0.18 },
    // Horizontal cupped canopy cap so aerial top-down view shows crisp layered leaf rosettes!
    { rx: -Math.PI / 2 + 0.18, ry: 0.4, rz: 0.0 },
  ];

  let vOffset = 0;
  const _p = new THREE.Vector3();
  const _n = new THREE.Vector3();
  const _e = new THREE.Euler();
  const _m = new THREE.Matrix4();
  const _nm = new THREE.Matrix3();

  for (const pl of planes) {
    const segs = 2;
    const size = 2.6;
    const half = size / 2;
    _e.set(pl.rx, pl.ry, pl.rz, 'YXZ');
    _m.makeRotationFromEuler(_e);
    _nm.getNormalMatrix(_m);

    for (let iy = 0; iy <= segs; iy++) {
      for (let ix = 0; ix <= segs; ix++) {
        const u = ix / segs;
        const v = iy / segs;
        const lx = u * size - half;
        const ly = v * size - half;
        // Subtle outward dome curvature for realistic sunlit normal shading
        const distSq = (lx * lx + ly * ly) / (half * half);
        const lz = (1.0 - distSq * 0.55) * 0.34;

        _p.set(lx, ly, lz).applyMatrix4(_m);
        positions.push(_p.x, _p.y, _p.z);

        // Blend geometric normal toward upward hemisphere so trees catch soft overhead sky light naturally
        _n.set(lx * 0.28, ly * 0.28, 1.0).normalize().applyMatrix3(_nm).normalize();
        _n.lerp(new THREE.Vector3(0, 1, 0), 0.35).normalize();
        normals.push(_n.x, _n.y, _n.z);

        uvs.push(u, v);
      }
    }

    const row = segs + 1;
    for (let iy = 0; iy < segs; iy++) {
      for (let ix = 0; ix < segs; ix++) {
        const a = vOffset + iy * row + ix;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }
    vOffset += row * row;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Builds dense, photorealistic textured broadleaf trees & golden flowering accent trees
 * with branching boughs, crisp alpha-cutout leaf-cluster rosettes, and soft ground AO shadows.
 */
export function buildBroadleafForest(
  positions: Array<{ x: number; z: number; scale: number; warmAccent?: boolean }>,
  textures: TowerTextureSet,
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'broadleaf-forest';
  const count = positions.length;
  if (count === 0) return g;

  const rand = mulberry32(7711);

  const barkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.barkColor,
    bumpMap: textures.barkBump,
    bumpScale: 0.14,
    roughness: 0.94,
    metalness: 0.0,
  });

  // White base color multiplies cleanly with per-instance leaf hues!
  const leafCardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.leafClusterCutout,
    bumpMap: textures.leafClusterBump,
    bumpScale: 0.12,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.76,
    metalness: 0.0,
  });

  const aoMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });

  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.34, 3.2, 8);
  const boughGeo = new THREE.CylinderGeometry(0.06, 0.13, 2.2, 6);
  const leafGeo = createLeafCardClusterGeometry();
  const aoGeo = new THREE.PlaneGeometry(7.2, 7.2);
  aoGeo.rotateX(-Math.PI / 2);

  const trunks = new THREE.InstancedMesh(trunkGeo, barkMat, count);
  trunks.castShadow = true;
  trunks.receiveShadow = true;

  const boughsPerTree = 3;
  const boughs = new THREE.InstancedMesh(boughGeo, barkMat, count * boughsPerTree);

  const clustersPerTree = 7;
  const crowns = new THREE.InstancedMesh(leafGeo, leafCardMat, count * clustersPerTree);
  crowns.castShadow = true;
  crowns.receiveShadow = true;

  const aoDiscs = new THREE.InstancedMesh(aoGeo, aoMat, count);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  // Natural Mediterranean/tropical canopy palette matching both attached photos
  const greens = [0x587a3d, 0x4b6a35, 0x6d8e48, 0x3f5b2e, 0x7e994f, 0x637d3e];
  const warms = [0xd4a038, 0xc98a36, 0xdfa948, 0xc27038];

  let bIdx = 0;
  let cIdx = 0;

  for (let i = 0; i < count; i++) {
    const p = positions[i];
    const s = p.scale * (0.88 + rand() * 0.28);

    // Grounded tapered trunk
    dummy.position.set(p.x, 1.52 * s, p.z);
    dummy.rotation.set((rand() - 0.5) * 0.08, rand() * Math.PI * 2, (rand() - 0.5) * 0.08);
    dummy.scale.set(s, s * (0.94 + rand() * 0.22), s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    // Soft ambient occlusion ground patch under each tree canopy
    dummy.position.set(p.x, 0.04, p.z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(s, 1, s);
    dummy.updateMatrix();
    aoDiscs.setMatrixAt(i, dummy.matrix);

    // Angled primary woody boughs radiating upward inside the canopy
    for (let b = 0; b < boughsPerTree; b++) {
      const ang = (b / boughsPerTree) * Math.PI * 2 + rand() * 0.6;
      dummy.position.set(
        p.x + Math.cos(ang) * 0.45 * s,
        3.05 * s,
        p.z + Math.sin(ang) * 0.45 * s,
      );
      dummy.rotation.set(0.55 + rand() * 0.2, ang, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      boughs.setMatrixAt(bIdx++, dummy.matrix);
    }

    // 7 layered overlapping botanical leaf-spray clusters per tree (organic uneven crown!)
    const offsets: Array<[number, number, number, number]> = [
      [0.0, 4.3, 0.0, 1.15],
      [1.25, 3.65, 0.55, 0.92],
      [-1.18, 3.72, -0.58, 0.96],
      [0.45, 3.8, -1.2, 0.88],
      [-0.52, 3.7, 1.15, 0.88],
      [0.65, 4.9, 0.45, 0.84],
      [-0.45, 5.05, -0.42, 0.82],
    ];

    for (let k = 0; k < clustersPerTree; k++) {
      const [ox, oy, oz, cs] = offsets[k];
      dummy.position.set(
        p.x + (ox + (rand() - 0.5) * 0.45) * s,
        (oy + (rand() - 0.5) * 0.36) * s,
        p.z + (oz + (rand() - 0.5) * 0.45) * s,
      );
      dummy.rotation.set((rand() - 0.5) * 0.45, rand() * Math.PI * 2, (rand() - 0.5) * 0.45);
      const rs = cs * s * (0.9 + rand() * 0.24);
      dummy.scale.set(rs * 1.12, rs * 0.84, rs * 1.12);
      dummy.updateMatrix();
      crowns.setMatrixAt(cIdx, dummy.matrix);

      if (p.warmAccent) {
        color.setHex(warms[Math.floor(rand() * warms.length)]);
      } else {
        color.setHex(greens[Math.floor(rand() * greens.length)]);
      }
      // Subtle sun-dappled canopy gradient: lower inner leaves darker, crown apex warmer/brighter
      const lightShift = k >= 5 ? 0.09 : k === 0 ? 0.02 : -0.04;
      color.offsetHSL((rand() - 0.5) * 0.02, 0.02, lightShift);
      crowns.setColorAt(cIdx, color);
      cIdx++;
    }
  }

  trunks.instanceMatrix.needsUpdate = true;
  trunks.computeBoundingSphere();
  boughs.instanceMatrix.needsUpdate = true;
  boughs.computeBoundingSphere();
  crowns.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  crowns.computeBoundingSphere();
  aoDiscs.instanceMatrix.needsUpdate = true;
  aoDiscs.computeBoundingSphere();

  g.add(aoDiscs);
  g.add(trunks);
  g.add(boughs);
  g.add(crowns);
  return g;
}

/**
 * Builds articulated tropical palm trees with ringed curved trunks, coconut clusters,
 * and 12 feathered alpha-cutout radiating fronds in two graceful arching tiers!
 */
export function buildPalmTree(
  x: number,
  z: number,
  height: number,
  yaw: number,
  textures: TowerTextureSet,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = yaw;

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x907a64,
    map: textures.barkColor,
    bumpMap: textures.barkBump,
    bumpScale: 0.16,
    roughness: 0.94,
  });

  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x769448,
    map: textures.palmFrondCutout,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.72,
  });

  const nutMat = new THREE.MeshStandardMaterial({
    color: 0x5c462c,
    roughness: 0.85,
  });

  // Slightly curved trunk using TubeGeometry
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.32, height * 0.42, 0.16),
    new THREE.Vector3(0.18, height, -0.08),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 14, 0.2, 8, false);
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Soft ground AO shadow
  const ao = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 5.2),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    }),
  );
  ao.rotation.x = -Math.PI / 2;
  ao.position.set(0.15, 0.04, 0);
  g.add(ao);

  // Crown base + small cluster of coconuts
  const crown = new THREE.Group();
  crown.position.set(0.18, height, -0.08);
  const nutGeo = new THREE.SphereGeometry(0.18, 7, 6);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const nut = new THREE.Mesh(nutGeo, nutMat);
    nut.position.set(Math.cos(a) * 0.22, -0.15, Math.sin(a) * 0.22);
    crown.add(nut);
  }

  // Curved V-folded feathered palm frond geometry (base at y=0, arches outward & droops at tip!)
  const frondGeo = new THREE.PlaneGeometry(1.75, 4.1, 2, 7);
  const pos = frondGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const fx = pos.getX(i);
    const fy = pos.getY(i) + 2.05; // 0..4.1 along rachis
    const t = fy / 4.1;
    // Outward sweep + graceful drooping arch
    pos.setZ(i, -Math.pow(t, 1.55) * 1.95 - Math.abs(fx) * 0.22);
    pos.setY(i, fy * 0.9);
  }
  frondGeo.computeVertexNormals();

  // Outer mature drooping tier (7 fronds)
  const outerCount = 7;
  for (let i = 0; i < outerCount; i++) {
    const f = new THREE.Mesh(frondGeo, frondMat);
    f.rotation.order = 'YXZ';
    f.rotation.y = (i / outerCount) * Math.PI * 2;
    f.rotation.x = 1.05 + (i % 2) * 0.14;
    f.castShadow = true;
    crown.add(f);
  }

  // Inner ascending young frond tier (5 fronds)
  const innerCount = 5;
  for (let i = 0; i < innerCount; i++) {
    const f = new THREE.Mesh(frondGeo, frondMat);
    f.scale.set(0.84, 0.86, 0.84);
    f.rotation.order = 'YXZ';
    f.rotation.y = ((i + 0.5) / innerCount) * Math.PI * 2;
    f.rotation.x = 0.56 + (i % 2) * 0.12;
    f.castShadow = true;
    crown.add(f);
  }

  g.add(crown);
  return g;
}

/**
 * Builds a high-detail contoured parked car with beveled ExtrudeGeometry silhouette,
 * metallic clearcoat paint, textured radial alloy wheel rims, front grille & license plate,
 * side mirrors, tinted reflective glass, LED headlights/taillight bar, and soft AO contact shadow.
 */
export function buildParkedCar(
  x: number,
  y: number,
  z: number,
  yaw: number,
  bodyColor: number,
  headlightMat: THREE.MeshStandardMaterial,
  taillightMat: THREE.MeshStandardMaterial,
  textures: TowerTextureSet,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    roughness: 0.22,
    metalness: 0.68,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x162230,
    roughness: 0.06,
    metalness: 0.85,
    clearcoat: 1.0,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x16181c,
    roughness: 0.9,
  });
  const rimFaceMat = new THREE.MeshStandardMaterial({
    map: textures.carAlloyWheel,
    roughness: 0.28,
    metalness: 0.72,
  });
  const grilleMat = new THREE.MeshStandardMaterial({
    map: textures.carGrille,
    roughness: 0.42,
    metalness: 0.55,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x22262c,
    roughness: 0.5,
    metalness: 0.6,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee6,
    roughness: 0.16,
    metalness: 0.92,
  });

  // Grounded soft ambient occlusion shadow right underneath car
  const ao = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 5.3),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    }),
  );
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.03;
  g.add(ao);

  // Sculpted side-profile body extruded along X with smooth hood, windshield, roof & trunk deck
  const profile = new THREE.Shape();
  profile.moveTo(-2.05, 0.28);
  profile.lineTo(2.08, 0.28); // undercarriage
  profile.lineTo(2.12, 0.58); // front bumper
  profile.lineTo(1.98, 0.82); // nose
  profile.lineTo(0.95, 0.9); // hood
  profile.lineTo(0.32, 1.42); // raked front windshield
  profile.lineTo(-1.05, 1.42); // curved roof
  profile.lineTo(-1.68, 0.96); // rear hatch/window slope
  profile.lineTo(-2.08, 0.92); // trunk lip
  profile.lineTo(-2.12, 0.46); // rear bumper
  profile.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 1.62,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.07,
    bevelSegments: 2,
  });
  // Align profile (+X forward) onto local +Z forward and center along X
  bodyGeo.translate(0, 0, -0.81);
  bodyGeo.rotateY(-Math.PI / 2);

  const body = new THREE.Mesh(bodyGeo, paintMat);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Tinted wrap-around windshield, rear window & side greenhouse glass
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.72), glassMat);
  windshield.position.set(0, 1.18, 0.67);
  windshield.rotation.x = -0.86;
  g.add(windshield);

  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.68), glassMat);
  rearGlass.position.set(0, 1.19, -1.4);
  rearGlass.rotation.x = 0.96;
  rearGlass.rotation.y = Math.PI;
  g.add(rearGlass);

  for (const sx of [-1, 1]) {
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 1.92), glassMat);
    sideGlass.position.set(sx * 0.87, 1.15, -0.36);
    g.add(sideGlass);
    // B-pillar black divider
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.38, 0.1), trimMat);
    bPillar.position.set(sx * 0.875, 1.15, -0.28);
    g.add(bPillar);
    // Chrome lower window trim strip
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 2.05), chromeMat);
    belt.position.set(sx * 0.9, 0.96, -0.36);
    g.add(belt);
    // Sculpted side mirror
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.12), paintMat);
    mirror.position.set(sx * 0.96, 0.96, 0.56);
    g.add(mirror);
    // Subtle dark rocker panel skirt along bottom edge
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 2.0), trimMat);
    skirt.position.set(sx * 0.88, 0.3, 0.0);
    g.add(skirt);
  }

  // Crisp textured front grille + chrome strip + license plate
  const grille = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.44), grilleMat);
  grille.position.set(0, 0.54, 2.2);
  g.add(grille);

  // Rear dark diffuser trim + chrome license plate frame
  const rearDiff = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.18, 0.06), trimMat);
  rearDiff.position.set(0, 0.42, -2.18);
  g.add(rearDiff);
  const rearPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.12),
    new THREE.MeshBasicMaterial({ color: 0xe8eaed }),
  );
  rearPlate.position.set(0, 0.64, -2.19);
  rearPlate.rotation.y = Math.PI;
  g.add(rearPlate);

  // Multi-element LED headlight bars & full-width taillight bar
  for (const hx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.08), headlightMat);
    hl.position.set(hx, 0.72, 2.13);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.11, 0.07), taillightMat);
    tl.position.set(hx, 0.79, -2.14);
    g.add(tl);
  }
  const tailStrip = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.05), taillightMat);
  tailStrip.position.set(0, 0.79, -2.15);
  g.add(tailStrip);

  // 4 detailed wheels with rubber tire treads & textured 10-spoke alloy rims on both sides!
  const tireGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const capGeo = new THREE.CircleGeometry(0.32, 18);

  for (const [wx, wz] of [
    [-0.86, 1.28],
    [0.86, 1.28],
    [-0.86, -1.26],
    [0.86, -1.26],
  ]) {
    const w = new THREE.Mesh(tireGeo, tireMat);
    w.position.set(wx, 0.33, wz);
    w.castShadow = true;
    g.add(w);

    const outerFace = new THREE.Mesh(capGeo, rimFaceMat);
    outerFace.position.set(wx + (wx > 0 ? 0.125 : -0.125), 0.33, wz);
    outerFace.rotation.y = wx > 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(outerFace);
  }

  return g;
}
