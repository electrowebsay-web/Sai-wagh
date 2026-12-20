import * as THREE from 'three';
import { buildContextBuildings } from './contextBuildings';
import { buildSkyDome } from './skyDome';
import { TowerTextureSet } from './textures';
import { buildBroadleafForest, buildPalmTree, buildParkedCar } from './treesAndCars';

export type TowerLightingMode = 'day' | 'twilight' | 'night';

export interface TowerPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const TOWER_PRESETS: TowerPreset[] = [
  { id: 'hero', label: 'Hero', position: [0.0, 26.0, -76.0], target: [0.0, 28.0, 0.0] },
  { id: 'aerial', label: 'Aerial', position: [14.0, 74.0, 72.0], target: [0.0, 18.0, 2.0] },
  { id: 'podium', label: 'Podium', position: [4.5, 16.5, -24.0], target: [0.0, 8.2, 0.0] },
  { id: 'gate', label: 'Ground', position: [-22.0, 12.5, 48.0], target: [-2.0, 8.0, 8.0] },
  { id: 'side', label: 'Side', position: [56.0, 32.0, 26.0], target: [0.0, 25.0, 0.0] },
  { id: 'top', label: 'Top', position: [0.0, 112.0, 12.0], target: [0.0, 4.0, 0.0] },
];

export interface TwinTowersSceneController {
  root: THREE.Group;
  applyLighting: (mode: TowerLightingMode) => void;
  syncSkyToCamera: (cameraPos: THREE.Vector3) => void;
  setTreesVisible: (visible: boolean) => void;
  setContextVisible: (visible: boolean) => void;
  dispose: () => void;
}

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
 * Sculpted wheel-thrown terracotta flower pot profile using LatheGeometry
 * (tapered foot, rounded belly, flared rolled lip rim).
 */
function createFlowerPotGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.21, 0.04),
    new THREE.Vector2(0.26, 0.24),
    new THREE.Vector2(0.28, 0.42),
    new THREE.Vector2(0.32, 0.48),
    new THREE.Vector2(0.32, 0.56),
    new THREE.Vector2(0.25, 0.56),
    new THREE.Vector2(0.24, 0.47),
    new THREE.Vector2(0.0, 0.47),
  ];
  return new THREE.LatheGeometry(pts, 14);
}

/**
 * Multi-angle cupped flower bouquet card geometry rising naturally out of each pot.
 */
function createFlowerBouquetGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // 2 crossed vertical-tilted cards + 1 horizontal crown rosette so flowers look full from Hero & Aerial!
  const cards: Array<{ rx: number; ry: number; s: number; yOff: number }> = [
    { rx: -0.22, ry: 0.0, s: 0.78, yOff: 0.28 },
    { rx: -0.22, ry: Math.PI / 2, s: 0.78, yOff: 0.28 },
    { rx: -Math.PI / 2 + 0.08, ry: 0.4, s: 0.84, yOff: 0.44 },
  ];

  let offset = 0;
  const _p = new THREE.Vector3();
  const _n = new THREE.Vector3();
  const _m = new THREE.Matrix4();
  const _e = new THREE.Euler();

  for (const card of cards) {
    _e.set(card.rx, card.ry, 0, 'YXZ');
    _m.makeRotationFromEuler(_e);
    const hs = card.s / 2;
    const verts = [
      [-hs, -hs, 0],
      [hs, -hs, 0],
      [hs, hs, 0],
      [-hs, hs, 0],
    ];
    for (const [vx, vy, vz] of verts) {
      _p.set(vx, vy, vz).applyMatrix4(_m);
      positions.push(_p.x, _p.y + card.yOff, _p.z);
      _n.set(0, 0.88, 0.45).normalize();
      normals.push(_n.x, _n.y, _n.z);
    }
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3);
    offset += 4;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

export function buildTwinTowersScene(
  scene: THREE.Scene,
  textures: TowerTextureSet,
  isSoftwareGl: boolean,
): TwinTowersSceneController {
  const root = new THREE.Group();
  root.name = 'twin-towers-root';
  const rand = mulberry32(9021);

  // 3D GLSL Atmospheric Sky Dome
  const skyDome = buildSkyDome();
  root.add(skyDome.mesh);

  // Shared PBR architectural materials (true-scale unstretched brick per surface height!)
  const brickMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.brickColor,
    bumpMap: textures.brickBump,
    bumpScale: 0.12,
    roughness: 0.84,
    metalness: 0.02,
  });

  const brickPierTallMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.brickPierTallColor,
    bumpMap: textures.brickPierTallBump,
    bumpScale: 0.15,
    roughness: 0.82,
    metalness: 0.02,
  });

  const stiltBrickMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.stiltBrickColor,
    bumpMap: textures.stiltBrickBump,
    bumpScale: 0.14,
    roughness: 0.82,
    metalness: 0.02,
  });

  const stonePlinthMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.stonePlinthColor,
    bumpMap: textures.stonePlinthBump,
    bumpScale: 0.08,
    roughness: 0.72,
    metalness: 0.08,
  });

  const charcoalMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.charcoalColor,
    bumpMap: textures.charcoalBump,
    bumpScale: 0.1,
    roughness: 0.7,
    metalness: 0.16,
  });

  const slabLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.concreteLight,
    roughness: 0.76,
    metalness: 0.02,
  });

  const metalCapMat = new THREE.MeshStandardMaterial({
    color: 0x262930,
    roughness: 0.35,
    metalness: 0.82,
  });

  const jaaliMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.jaaliColor,
    emissive: new THREE.Color(0xffbe68),
    emissiveMap: textures.jaaliEmissive,
    emissiveIntensity: 1.9,
    roughness: 0.74,
    metalness: 0.05,
  });

  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.windowColor,
    emissive: new THREE.Color(0xffd28c),
    emissiveMap: textures.windowEmissive,
    emissiveIntensity: 1.5,
    roughness: 0.16,
    metalness: 0.68,
  });

  const windowDarkMat = new THREE.MeshStandardMaterial({
    color: 0x354250,
    roughness: 0.18,
    metalness: 0.78,
  });

  // Subtle glowing underside recessed balcony soffit strip (lit in Twilight & Night!)
  const soffitGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffd28e,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const glassRailMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2d8e8,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Rich kiln-fired ribbed terracotta flower pot & high-detail blooming flower petal materials
  const flowerPotMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.flowerPotColor,
    bumpMap: textures.flowerPotBump,
    bumpScale: 0.08,
    roughness: 0.74,
    metalness: 0.04,
  });

  const soilMat = new THREE.MeshStandardMaterial({
    color: 0x2c2017,
    roughness: 0.96,
  });

  const flowerPetalsMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.flowerPetalsCutout,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.62,
  });

  const potStemMat = new THREE.MeshStandardMaterial({
    color: 0x456b2e,
    map: textures.leafClusterCutout,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.78,
  });

  const woodSlatMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.woodSlat,
    roughness: 0.66,
    metalness: 0.04,
  });

  const poolMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.poolWater,
    emissive: new THREE.Color(0x28c6be),
    emissiveIntensity: 0.9,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });

  const gazeboStoneMat = new THREE.MeshStandardMaterial({
    color: 0xe6ded2,
    roughness: 0.72,
  });

  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff0d0,
    emissive: new THREE.Color(0xffc978),
    emissiveIntensity: 2.3,
    roughness: 0.35,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff4d6,
    emissive: new THREE.Color(0xffe0a6),
    emissiveIntensity: 1.6,
  });

  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xb82e2e,
    emissive: new THREE.Color(0xff4242),
    emissiveIntensity: 1.3,
  });

  const asphaltMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.asphaltColor,
    bumpMap: textures.asphaltBump,
    bumpScale: 0.06,
    roughness: 0.84,
    metalness: 0.06,
  });

  const grassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.grassColor,
    bumpMap: textures.grassBump,
    bumpScale: 0.09,
    roughness: 0.94,
  });

  const aoGroundMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });

  // Collect glow sprites, architectural uplight beams & warm ground pools
  // so Day mode cleanly hides them and Twilight/Night lights them up!
  const nightGlowGroup = new THREE.Group();
  nightGlowGroup.name = 'night-glow-halos';
  root.add(nightGlowGroup);

  const glowSpriteMat = new THREE.SpriteMaterial({
    map: textures.warmGlowSprite,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const uplightBeamMat = new THREE.MeshBasicMaterial({
    map: textures.uplightBeam,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const lightPoolMat = new THREE.MeshBasicMaterial({
    map: textures.groundLightPool,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const lightPoolGeo = new THREE.PlaneGeometry(1, 1);
  lightPoolGeo.rotateX(-Math.PI / 2);

  const beamGeo = new THREE.PlaneGeometry(1, 1);

  function addWarmGlow(x: number, y: number, z: number, scale: number) {
    const sp = new THREE.Sprite(glowSpriteMat);
    sp.position.set(x, y, z);
    sp.scale.set(scale, scale, 1);
    nightGlowGroup.add(sp);
  }

  function addUplightBeam(x: number, y: number, z: number, w: number, h: number, rotY = 0) {
    const m = new THREE.Mesh(beamGeo, uplightBeamMat);
    m.position.set(x, y + h / 2, z);
    m.scale.set(w, h, 1);
    m.rotation.y = rotY;
    nightGlowGroup.add(m);
  }

  function addGroundLightPool(x: number, y: number, z: number, scale: number) {
    const m = new THREE.Mesh(lightPoolGeo, lightPoolMat);
    m.position.set(x, y, z);
    m.scale.set(scale, 1, scale);
    nightGlowGroup.add(m);
  }

  // Batched 3D terracotta flower pots, dark soil, basal leaves & blooming flowers across ALL balconies!
  const potMatrices: THREE.Matrix4[] = [];
  const flowerEntries: Array<{ matrix: THREE.Matrix4; colorHex: number }> = [];
  const _dummy = new THREE.Object3D();

  const FLOWER_PALETTE = [
    0xe85d4a, // Coral red
    0xf2b134, // Marigold gold
    0xd94b86, // Bougainvillea magenta
    0xf27d60, // Warm salmon peach
    0x9b6ed9, // Lavender violet
    0xf7efe4, // Cream white
  ];

  function addPlanterFoliageRun(
    x: number,
    y: number,
    z: number,
    length: number,
    depth: number,
    alongX: boolean,
    bloomType: 'green' | 'coral' | 'gold',
  ) {
    // Space sculpted 3D flower pots naturally along each balcony planter box
    const steps = Math.max(2, Math.round(length / 1.15));
    for (let i = 0; i < steps; i++) {
      const t = steps === 1 ? 0 : i / (steps - 1) - 0.5;
      const ox = alongX ? t * (length - 0.65) : (rand() - 0.5) * depth * 0.22;
      const oz = alongX ? (rand() - 0.5) * depth * 0.22 : t * (length - 0.65);
      const s = 0.88 + rand() * 0.22;

      _dummy.position.set(x + ox, y + 0.16, z + oz);
      _dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      potMatrices.push(_dummy.matrix.clone());

      // Pick rich flower bouquet color matched to balcony theme with playful natural variation
      const baseColor =
        bloomType === 'coral'
          ? rand() > 0.35
            ? 0xe85d4a
            : 0xd94b86
          : bloomType === 'gold'
            ? rand() > 0.35
              ? 0xf2b134
              : 0xf27d60
            : FLOWER_PALETTE[Math.floor(rand() * FLOWER_PALETTE.length)];

      _dummy.position.set(x + ox, y + 0.16 + 0.44 * s, z + oz);
      _dummy.rotation.set((rand() - 0.5) * 0.12, rand() * Math.PI * 2, (rand() - 0.5) * 0.12);
      const fs = s * (0.95 + rand() * 0.25);
      _dummy.scale.set(fs, fs, fs);
      _dummy.updateMatrix();
      flowerEntries.push({ matrix: _dummy.matrix.clone(), colorHex: baseColor });
    }
  }

  const FLOORS = 20;
  const STILT_H = 3.6;
  const JAALI_H = 3.0;
  const BASE_Y = STILT_H + JAALI_H; // 6.6m podium deck height
  const FLOOR_H = 2.65;
  const TOTAL_RES_H = FLOORS * FLOOR_H; // 53.0m
  const TOWER_TOP_Y = BASE_Y + TOTAL_RES_H; // 59.6m
  const TOWER_W = 16.0;
  const TOWER_D = 16.0;

  function buildTower(cx: number, variant: 'A' | 'B'): THREE.Group {
    const t = new THREE.Group();
    t.name = variant === 'A' ? 'tower-a-west' : 'tower-b-east';
    t.position.set(cx, 0, 0);

    // Grounded soft AO contact shadow underneath the tower footprint
    const towerAo = new THREE.Mesh(new THREE.PlaneGeometry(TOWER_W + 7, TOWER_D + 7), aoGroundMat);
    towerAo.rotation.x = -Math.PI / 2;
    towerAo.position.y = 0.08;
    t.add(towerAo);

    const coreH = TOWER_TOP_Y - 0.05;
    const innerCore = new THREE.Mesh(
      new THREE.BoxGeometry(TOWER_W - 2.4, coreH - BASE_Y, TOWER_D - 2.4),
      charcoalMat,
    );
    innerCore.position.y = BASE_Y + (coreH - BASE_Y) / 2;
    innerCore.castShadow = true;
    innerCore.receiveShadow = true;
    t.add(innerCore);

    // Ground-floor Stilt Structural Piers with true-scale brick texture, carved granite plinth base, & capital collar!
    const pierX = [-7.35, -3.7, 0, 3.7, 7.35];
    const pierZ = [-7.35, -2.5, 2.5, 7.35];
    const plinthGeo = new THREE.BoxGeometry(1.26, 0.56, 1.26);
    const collarGeo = new THREE.BoxGeometry(1.18, 0.16, 1.18);
    const shaftGeo = new THREE.BoxGeometry(1.04, STILT_H - 0.72, 1.04);
    const capGeo = new THREE.BoxGeometry(1.24, 0.24, 1.24);
    for (const px of pierX) {
      for (const pz of pierZ) {
        if (Math.abs(px) < 6 && Math.abs(pz) < 6) continue;
        const pGroup = new THREE.Group();
        pGroup.position.set(px, 0, pz);

        const base = new THREE.Mesh(plinthGeo, stonePlinthMat);
        base.position.y = 0.28;
        base.castShadow = true;
        base.receiveShadow = true;
        pGroup.add(base);

        const lowCollar = new THREE.Mesh(collarGeo, metalCapMat);
        lowCollar.position.y = 0.6;
        pGroup.add(lowCollar);

        const shaft = new THREE.Mesh(shaftGeo, stiltBrickMat);
        shaft.position.y = 0.68 + (STILT_H - 0.72) / 2;
        shaft.castShadow = true;
        shaft.receiveShadow = true;
        pGroup.add(shaft);

        const cap = new THREE.Mesh(capGeo, stonePlinthMat);
        cap.position.y = STILT_H - 0.12;
        pGroup.add(cap);

        t.add(pGroup);
      }
    }

    const stiltCeiling = new THREE.Mesh(
      new THREE.BoxGeometry(TOWER_W + 0.1, 0.36, TOWER_D + 0.1),
      slabLightMat,
    );
    stiltCeiling.position.y = STILT_H;
    t.add(stiltCeiling);

    // Warm stilt bay ceiling halos + paved light pools underneath stilts
    for (const gx of [-5.2, 0, 5.2]) {
      for (const gz of [-5.6, 5.6]) {
        addWarmGlow(cx + gx, STILT_H - 0.45, gz, 5.8);
        addGroundLightPool(cx + gx, 0.09, gz, 8.2);
      }
    }

    // Level 1 Podium Band with signature backlit geometric JAALI screens
    const jaaliBody = new THREE.Mesh(
      new THREE.BoxGeometry(TOWER_W - 0.6, JAALI_H, TOWER_D - 0.6),
      brickMat,
    );
    jaaliBody.position.y = STILT_H + JAALI_H / 2;
    t.add(jaaliBody);

    for (const faceZ of [-TOWER_D / 2 + 0.25, TOWER_D / 2 - 0.25]) {
      for (const sx of [-5.0, 0, 5.0]) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(3.8, JAALI_H - 0.48, 0.16), jaaliMat);
        panel.position.set(sx, STILT_H + JAALI_H / 2, faceZ);
        t.add(panel);
      }
    }
    for (const faceX of [-TOWER_W / 2 + 0.25, TOWER_W / 2 - 0.25]) {
      for (const sz of [-4.6, 4.6]) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(0.16, JAALI_H - 0.48, 4.2), jaaliMat);
        panel.position.set(faceX, STILT_H + JAALI_H / 2, sz);
        t.add(panel);
      }
    }

    const transferSlab = new THREE.Mesh(
      new THREE.BoxGeometry(TOWER_W + 0.5, 0.42, TOWER_D + 0.5),
      slabLightMat,
    );
    transferSlab.position.y = BASE_Y;
    transferSlab.castShadow = true;
    transferSlab.receiveShadow = true;
    t.add(transferSlab);

    // Full-Height Vertical Architectural Fins & Brick Piers
    if (variant === 'A') {
      for (const faceZ of [-TOWER_D / 2 + 0.2, TOWER_D / 2 - 0.2]) {
        const signZ = faceZ > 0 ? 1 : -1;
        for (const fx of [-4.85, 4.85]) {
          const fin = new THREE.Mesh(
            new THREE.BoxGeometry(1.45, TOTAL_RES_H + 1.2, 1.35),
            charcoalMat,
          );
          fin.position.set(fx, BASE_Y + (TOTAL_RES_H + 1.2) / 2, faceZ + signZ * 0.28);
          fin.castShadow = true;
          fin.receiveShadow = true;
          t.add(fin);
        }
        for (const bx of [-7.55, 7.55]) {
          const brickPier = new THREE.Mesh(
            new THREE.BoxGeometry(0.95, TOTAL_RES_H + 0.8, 1.2),
            brickPierTallMat,
          );
          brickPier.position.set(bx, BASE_Y + (TOTAL_RES_H + 0.8) / 2, faceZ + signZ * 0.1);
          brickPier.castShadow = true;
          brickPier.receiveShadow = true;
          t.add(brickPier);

          // Architectural uplight cone beam washing softly upward along brick piers!
          addUplightBeam(cx + bx, BASE_Y + 0.4, faceZ + signZ * 0.82, 3.4, 16.0, 0);
        }
        for (const mx of [-1.6, 1.6]) {
          const mull = new THREE.Mesh(new THREE.BoxGeometry(0.58, TOTAL_RES_H, 0.8), brickPierTallMat);
          mull.position.set(mx, BASE_Y + TOTAL_RES_H / 2, faceZ - signZ * 0.25);
          t.add(mull);
        }
      }
    } else {
      for (const faceZ of [-TOWER_D / 2 + 0.15, TOWER_D / 2 - 0.15]) {
        const signZ = faceZ > 0 ? 1 : -1;
        for (const cxOff of [-1.7, 1.7]) {
          const spineFin = new THREE.Mesh(
            new THREE.BoxGeometry(1.25, TOTAL_RES_H + 1.4, 1.5),
            charcoalMat,
          );
          spineFin.position.set(cxOff, BASE_Y + (TOTAL_RES_H + 1.4) / 2, faceZ + signZ * 0.35);
          spineFin.castShadow = true;
          spineFin.receiveShadow = true;
          t.add(spineFin);
        }
        const recess = new THREE.Mesh(
          new THREE.BoxGeometry(2.1, TOTAL_RES_H + 0.8, 0.5),
          windowDarkMat,
        );
        recess.position.set(0, BASE_Y + (TOTAL_RES_H + 0.8) / 2, faceZ - signZ * 0.55);
        t.add(recess);

        for (const bx of [-7.35, -4.45, 4.45, 7.35]) {
          const brickPier = new THREE.Mesh(
            new THREE.BoxGeometry(1.1, TOTAL_RES_H + 0.8, 1.2),
            brickPierTallMat,
          );
          brickPier.position.set(bx, BASE_Y + (TOTAL_RES_H + 0.8) / 2, faceZ + signZ * 0.18);
          brickPier.castShadow = true;
          brickPier.receiveShadow = true;
          t.add(brickPier);

          if (Math.abs(bx) > 6) {
            addUplightBeam(cx + bx, BASE_Y + 0.4, faceZ + signZ * 0.9, 3.6, 17.5, 0);
          }
        }
      }
    }

    // Side elevation vertical piers & fins
    for (const faceX of [-TOWER_W / 2 + 0.18, TOWER_W / 2 - 0.18]) {
      const signX = faceX > 0 ? 1 : -1;
      for (const pz of [-5.2, 0, 5.2]) {
        const isDark = Math.abs(pz) < 1;
        const fin = new THREE.Mesh(
          new THREE.BoxGeometry(1.25, TOTAL_RES_H + 0.8, isDark ? 1.85 : 1.05),
          isDark ? charcoalMat : brickPierTallMat,
        );
        fin.position.set(faceX + signX * 0.18, BASE_Y + (TOTAL_RES_H + 0.8) / 2, pz);
        fin.castShadow = true;
        fin.receiveShadow = true;
        t.add(fin);
      }
    }

    // All 20 Residential Floors: windows, slab ledges, soffit glow, glass rails + metal cap, planters
    const winGeo = new THREE.PlaneGeometry(3.0, FLOOR_H - 0.48);
    const smallWinGeo = new THREE.PlaneGeometry(2.3, FLOOR_H - 0.48);
    const soffitGeo = new THREE.PlaneGeometry(7.6, 0.72);
    soffitGeo.rotateX(Math.PI / 2);

    for (let fl = 0; fl < FLOORS; fl++) {
      const fy = BASE_Y + fl * FLOOR_H;
      const slabY = fy + FLOOR_H - 0.16;

      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(TOWER_W + 0.25, 0.26, TOWER_D + 0.25),
        slabLightMat,
      );
      slab.position.y = slabY;
      slab.receiveShadow = true;
      t.add(slab);

      for (const faceDir of [-1, 1]) {
        const fz = faceDir * (TOWER_D / 2 - 1.15);
        const balZ = faceDir * (TOWER_D / 2 + 0.36);

        // Soft warm recessed ceiling soffit downlight glow beneath every balcony overhang
        const soffit = new THREE.Mesh(soffitGeo, soffitGlowMat);
        soffit.position.set(cx, slabY - 0.18, faceDir * (TOWER_D / 2 - 0.25));
        nightGlowGroup.add(soffit);

        if (variant === 'A') {
          for (const wx of [-3.2, 0, 3.2]) {
            const win = new THREE.Mesh(winGeo, fl % 5 === 3 && wx === 0 ? windowDarkMat : windowMat);
            win.position.set(wx, fy + FLOOR_H * 0.46, fz + faceDir * 0.05);
            if (faceDir < 0) win.rotation.y = Math.PI;
            t.add(win);
          }
          for (const wx of [-6.25, 6.25]) {
            const sw = new THREE.Mesh(
              smallWinGeo,
              (fl + (wx > 0 ? 1 : 0)) % 4 === 0 ? windowDarkMat : windowMat,
            );
            sw.position.set(wx, fy + FLOOR_H * 0.46, fz + faceDir * 0.05);
            if (faceDir < 0) sw.rotation.y = Math.PI;
            t.add(sw);
          }

          const bloom: 'green' | 'coral' | 'gold' =
            fl % 6 === 2 ? 'coral' : fl % 5 === 4 ? 'gold' : 'green';
          const rail = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.56, 0.08), glassRailMat);
          rail.position.set(0, fy + 0.72, balZ - faceDir * 0.12);
          t.add(rail);
          const railCap = new THREE.Mesh(new THREE.BoxGeometry(8.26, 0.07, 0.12), metalCapMat);
          railCap.position.set(0, fy + 1.0, balZ - faceDir * 0.12);
          t.add(railCap);

          const pBoxC = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.42, 0.62), slabLightMat);
          pBoxC.position.set(0, fy + 0.24, balZ + faceDir * 0.05);
          t.add(pBoxC);
          addPlanterFoliageRun(cx, fy + 0.24, balZ + faceDir * 0.18, 7.6, 0.52, true, bloom);

          for (const sx of [-6.2, 6.2]) {
            const sideBox = new THREE.Mesh(
              new THREE.BoxGeometry(2.6, 0.5, 0.85),
              fl % 2 === 0 ? brickMat : slabLightMat,
            );
            sideBox.position.set(sx, fy + 0.28, balZ + faceDir * 0.14);
            sideBox.castShadow = true;
            t.add(sideBox);
            addPlanterFoliageRun(cx + sx, fy + 0.28, balZ + faceDir * 0.24, 2.3, 0.55, true, bloom);
          }
        } else {
          for (const wx of [-5.85, -3.1, 3.1, 5.85]) {
            const sw = new THREE.Mesh(
              smallWinGeo,
              (fl + (wx > 0 ? 2 : 0)) % 5 === 0 ? windowDarkMat : windowMat,
            );
            sw.position.set(wx, fy + FLOOR_H * 0.46, fz + faceDir * 0.05);
            if (faceDir < 0) sw.rotation.y = Math.PI;
            t.add(sw);
          }
          if (fl % 2 === 0) {
            const slitLight = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 0.08), windowMat);
            slitLight.position.set(0, fy + 1.0, faceDir * (TOWER_D / 2 - 0.5));
            t.add(slitLight);
          }

          const bloom: 'green' | 'coral' | 'gold' =
            fl % 5 === 1 ? 'coral' : fl % 6 === 3 ? 'gold' : 'green';
          for (const side of [-1, 1]) {
            const bx = side * 5.85;
            const projBox = new THREE.Mesh(
              new THREE.BoxGeometry(2.9, 0.54, 0.92),
              fl % 2 === 0 ? brickMat : slabLightMat,
            );
            projBox.position.set(bx, fy + 0.3, balZ + faceDir * 0.18);
            projBox.castShadow = true;
            t.add(projBox);
            addPlanterFoliageRun(cx + bx, fy + 0.3, balZ + faceDir * 0.28, 2.6, 0.55, true, bloom);

            const innerPlanter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.4, 0.6), slabLightMat);
            innerPlanter.position.set(side * 3.1, fy + 0.24, balZ + faceDir * 0.05);
            t.add(innerPlanter);
            addPlanterFoliageRun(cx + side * 3.1, fy + 0.24, balZ + faceDir * 0.18, 2.1, 0.48, true, 'green');
          }
        }
      }

      for (const sideDir of [-1, 1]) {
        const fx = sideDir * (TOWER_W / 2 - 1.15);
        const balX = sideDir * (TOWER_W / 2 + 0.34);
        for (const wz of [-2.85, 2.85]) {
          const sw = new THREE.Mesh(
            smallWinGeo,
            (fl + (wz > 0 ? 1 : 0)) % 4 === 0 ? windowDarkMat : windowMat,
          );
          sw.position.set(fx + sideDir * 0.05, fy + FLOOR_H * 0.46, wz);
          sw.rotation.y = sideDir > 0 ? Math.PI / 2 : -Math.PI / 2;
          t.add(sw);

          const pSide = new THREE.Mesh(
            new THREE.BoxGeometry(0.76, 0.44, 3.2),
            fl % 2 === 0 ? brickMat : slabLightMat,
          );
          pSide.position.set(balX, fy + 0.24, wz);
          t.add(pSide);
          const sideBloom: 'green' | 'coral' | 'gold' = fl % 7 === 2 ? 'coral' : 'green';
          addPlanterFoliageRun(cx + balX + sideDir * 0.14, fy + 0.26, wz, 2.9, 0.48, false, sideBloom);
        }
      }

      if (fl % 4 === 0) {
        addWarmGlow(cx - 5.2, fy + 1.0, TOWER_D / 2 + 1.05, 5.4);
        addWarmGlow(cx + 5.2, fy + 1.0, TOWER_D / 2 + 1.05, 5.4);
        addWarmGlow(cx - 5.2, fy + 1.0, -TOWER_D / 2 - 1.05, 5.4);
        addWarmGlow(cx + 5.2, fy + 1.0, -TOWER_D / 2 - 1.05, 5.4);
      }
    }

    // Stepped Rooftop Terracotta Parapet Crown & Elevator Penthouse
    const parapetH = 2.6;
    const roofDeck = new THREE.Mesh(
      new THREE.BoxGeometry(TOWER_W - 0.8, 0.6, TOWER_D - 0.8),
      charcoalMat,
    );
    roofDeck.position.y = TOWER_TOP_Y + 0.25;
    roofDeck.receiveShadow = true;
    t.add(roofDeck);

    const pThick = 0.72;
    for (const pz of [-TOWER_D / 2 + 0.45, TOWER_D / 2 - 0.45]) {
      const pw = new THREE.Mesh(new THREE.BoxGeometry(TOWER_W, parapetH, pThick), brickMat);
      pw.position.set(0, TOWER_TOP_Y + parapetH / 2, pz);
      pw.castShadow = true;
      t.add(pw);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(TOWER_W + 0.2, 0.22, pThick + 0.16), slabLightMat);
      cap.position.set(0, TOWER_TOP_Y + parapetH + 0.1, pz);
      t.add(cap);
    }
    for (const px of [-TOWER_W / 2 + 0.45, TOWER_W / 2 - 0.45]) {
      const pw = new THREE.Mesh(new THREE.BoxGeometry(pThick, parapetH, TOWER_D), brickMat);
      pw.position.set(px, TOWER_TOP_Y + parapetH / 2, 0);
      pw.castShadow = true;
      t.add(pw);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(pThick + 0.16, 0.22, TOWER_D + 0.2), slabLightMat);
      cap.position.set(px, TOWER_TOP_Y + parapetH + 0.1, 0);
      t.add(cap);
    }

    const mechH = variant === 'B' ? 4.3 : 3.6;
    const mech = new THREE.Mesh(
      new THREE.BoxGeometry(variant === 'A' ? 7.8 : 6.2, mechH, variant === 'A' ? 5.6 : 6.8),
      variant === 'A' ? brickMat : charcoalMat,
    );
    mech.position.set(0, TOWER_TOP_Y + mechH / 2 + 0.2, variant === 'A' ? -1.4 : 0.8);
    mech.castShadow = true;
    t.add(mech);

    const mechCap = new THREE.Mesh(
      new THREE.BoxGeometry(variant === 'A' ? 8.2 : 6.6, 0.36, variant === 'A' ? 6.0 : 7.2),
      slabLightMat,
    );
    mechCap.position.set(0, TOWER_TOP_Y + mechH + 0.38, variant === 'A' ? -1.4 : 0.8);
    t.add(mechCap);

    return t;
  }

  const towerA = buildTower(-12.6, 'A');
  const towerB = buildTower(12.6, 'B');
  root.add(towerA);
  root.add(towerB);

  // Central Connecting Podium Deck: Swimming Pool, Loungers, Domed Gazebo & Drive-Through Base
  const podium = new THREE.Group();
  podium.name = 'central-podium';

  const podiumSlab = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.9, 15.2), slabLightMat);
  podiumSlab.position.set(0, BASE_Y - 0.3, 0);
  podiumSlab.castShadow = true;
  podiumSlab.receiveShadow = true;
  podium.add(podiumSlab);

  for (const pz of [-7.55, 7.55]) {
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.35, 0.45), brickMat);
    fascia.position.set(0, BASE_Y - 0.75, pz);
    podium.add(fascia);
    addPlanterFoliageRun(0, BASE_Y + 0.15, pz + (pz > 0 ? 0.25 : -0.25), 9.2, 0.45, true, 'green');
  }

  // Batch ALL sculpted 3D terracotta flower pots, dark soil discs, basal leaves & blooming flowers!
  if (potMatrices.length > 0) {
    const potGeo = createFlowerPotGeometry();
    const soilGeo = new THREE.CircleGeometry(0.24, 12);
    soilGeo.rotateX(-Math.PI / 2);
    soilGeo.translate(0, 0.48, 0);

    const potInst = new THREE.InstancedMesh(potGeo, flowerPotMat, potMatrices.length);
    const soilInst = new THREE.InstancedMesh(soilGeo, soilMat, potMatrices.length);
    const stemGeo = new THREE.PlaneGeometry(0.62, 0.62);
    stemGeo.rotateX(-Math.PI / 2);
    stemGeo.translate(0, 0.52, 0);
    const stemInst = new THREE.InstancedMesh(stemGeo, potStemMat, potMatrices.length);

    for (let i = 0; i < potMatrices.length; i++) {
      potInst.setMatrixAt(i, potMatrices[i]);
      soilInst.setMatrixAt(i, potMatrices[i]);
      stemInst.setMatrixAt(i, potMatrices[i]);
    }
    potInst.instanceMatrix.needsUpdate = true;
    potInst.computeBoundingSphere();
    soilInst.instanceMatrix.needsUpdate = true;
    soilInst.computeBoundingSphere();
    stemInst.instanceMatrix.needsUpdate = true;
    stemInst.computeBoundingSphere();
    root.add(potInst);
    root.add(soilInst);
    root.add(stemInst);
  }

  if (flowerEntries.length > 0) {
    const bouquetGeo = createFlowerBouquetGeometry();
    const flowerInst = new THREE.InstancedMesh(bouquetGeo, flowerPetalsMat, flowerEntries.length);
    const tmpCol = new THREE.Color();
    for (let i = 0; i < flowerEntries.length; i++) {
      flowerInst.setMatrixAt(i, flowerEntries[i].matrix);
      tmpCol.setHex(flowerEntries[i].colorHex);
      flowerInst.setColorAt(i, tmpCol);
    }
    flowerInst.instanceMatrix.needsUpdate = true;
    if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
    flowerInst.computeBoundingSphere();
    root.add(flowerInst);
  }

  const pLawn = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.16, 14.4), grassMat);
  pLawn.position.set(0, BASE_Y + 0.22, 0);
  pLawn.receiveShadow = true;
  podium.add(pLawn);

  // Turquoise Swimming Pool with crisp tiled coping & poolside loungers
  const poolBorder = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 7.2), slabLightMat);
  poolBorder.position.set(1.3, BASE_Y + 0.28, -2.6);
  poolBorder.receiveShadow = true;
  podium.add(poolBorder);

  const poolWater = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 6.4), poolMat);
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.set(1.3, BASE_Y + 0.44, -2.6);
  podium.add(poolWater);

  // 2 wooden poolside loungers beside pool edge
  for (const lz of [-4.2, -1.8]) {
    const lounger = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.28, 1.75), woodSlatMat);
    lounger.position.set(-2.35, BASE_Y + 0.44, lz);
    lounger.castShadow = true;
    podium.add(lounger);
  }

  const poolGlowLight = new THREE.PointLight(0x3adbd2, 22, 20, 1.4);
  poolGlowLight.position.set(1.3, BASE_Y + 1.5, -2.6);
  podium.add(poolGlowLight);

  // Sculpted White Circular Gazebo / Pavilion
  const gazebo = new THREE.Group();
  gazebo.position.set(-1.6, BASE_Y + 0.3, 3.2);
  const gBase = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.15, 0.38, 18), gazeboStoneMat);
  gBase.position.y = 0.19;
  gazebo.add(gBase);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.45, 10), gazeboStoneMat);
    col.position.set(Math.cos(a) * 1.6, 1.55, Math.sin(a) * 1.6);
    col.castShadow = true;
    gazebo.add(col);
  }
  const gRing = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 1.95, 0.32, 18), gazeboStoneMat);
  gRing.position.y = 2.85;
  gazebo.add(gRing);
  const gDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.85, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    gazeboStoneMat,
  );
  gDome.position.y = 2.95;
  gDome.scale.set(1, 0.78, 1);
  gDome.castShadow = true;
  gazebo.add(gDome);
  const gFinial = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 10), lampBulbMat);
  gFinial.position.y = 4.65;
  gazebo.add(gFinial);
  const gazeboLamp = new THREE.PointLight(0xffcb80, 24, 18, 1.5);
  gazeboLamp.position.set(0, 2.2, 0);
  gazebo.add(gazeboLamp);
  podium.add(gazebo);
  addWarmGlow(-1.6, BASE_Y + 2.2, 3.2, 5.8);

  for (const px of [-2.4, 2.4]) {
    for (const pz of [-6.2, 6.2]) {
      const colGroup = new THREE.Group();
      colGroup.position.set(px, 0, pz);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.56, 1.18), stonePlinthMat);
      base.position.y = 0.28;
      colGroup.add(base);
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.96, STILT_H - 0.72, 0.96), stiltBrickMat);
      shaft.position.y = 0.56 + (STILT_H - 0.72) / 2;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      colGroup.add(shaft);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 1.18), stonePlinthMat);
      cap.position.y = STILT_H - 0.11;
      colGroup.add(cap);
      podium.add(colGroup);
    }
  }
  root.add(podium);

  // Site Ground Plane, Paved Parking Courtyard, Entry Gatehouse & Park Lawn
  const siteGround = new THREE.Mesh(new THREE.PlaneGeometry(380, 380), grassMat);
  siteGround.rotation.x = -Math.PI / 2;
  siteGround.position.y = -0.05;
  siteGround.receiveShadow = true;
  root.add(siteGround);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(58, 0.14, 39), asphaltMat);
  apron.position.set(0, 0.0, 2.5);
  apron.receiveShadow = true;
  root.add(apron);

  // Crisp painted parking bay stripes on East & West courtyard rows
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xc8ccd2 });
  const bayLineGeo = new THREE.PlaneGeometry(4.4, 0.12);
  bayLineGeo.rotateX(-Math.PI / 2);
  for (const rowX of [-23.5, 23.5]) {
    for (let z = -12; z <= 16; z += 3.5) {
      const l = new THREE.Mesh(bayLineGeo, lineMat);
      l.position.set(rowX, 0.08, z);
      root.add(l);
    }
  }

  const entryRoad = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.14, 26), asphaltMat);
  entryRoad.position.set(-7.5, 0.0, 31.0);
  entryRoad.receiveShadow = true;
  root.add(entryRoad);

  const frontPark = new THREE.Mesh(new THREE.BoxGeometry(18.5, 0.24, 15.0), grassMat);
  frontPark.position.set(-20.5, 0.1, 25.5);
  frontPark.receiveShadow = true;
  root.add(frontPark);

  const woodDeck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.3, 4.4), woodSlatMat);
  woodDeck.position.set(-21.2, 0.16, 26.8);
  root.add(woodDeck);

  // Modern Terracotta & Wood-Slat Entry Gatehouse
  const gate = new THREE.Group();
  gate.name = 'entry-gatehouse';
  gate.position.set(-8.5, 0, 31.0);
  const gAo = new THREE.Mesh(new THREE.PlaneGeometry(18, 7.5), aoGroundMat);
  gAo.rotation.x = -Math.PI / 2;
  gAo.position.y = 0.08;
  gate.add(gAo);
  const gRoof = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.72, 4.6), woodSlatMat);
  gRoof.position.y = 4.25;
  gRoof.castShadow = true;
  gate.add(gRoof);
  for (const gx of [-6.8, -1.2, 6.8]) {
    const pg = new THREE.Group();
    pg.position.set(gx, 0, 0);
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.58, 2.6), stonePlinthMat);
    pBase.position.y = 0.29;
    pBase.castShadow = true;
    pBase.receiveShadow = true;
    pg.add(pBase);
    const pCollar = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 2.52), metalCapMat);
    pCollar.position.y = 0.62;
    pg.add(pCollar);
    const pShaft = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.24, 2.4), stiltBrickMat);
    pShaft.position.y = 0.69 + 1.62;
    pShaft.castShadow = true;
    pShaft.receiveShadow = true;
    pg.add(pShaft);
    const pCap = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.24, 2.58), stonePlinthMat);
    pCap.position.y = 4.02;
    pg.add(pCap);
    gate.add(pg);
  }
  const guardRoom = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.3, 2.8), stiltBrickMat);
  guardRoom.position.set(-4.0, 1.65, 0);
  gate.add(guardRoom);
  addWarmGlow(-8.5, 2.6, 31.0, 9.2);
  addGroundLightPool(-8.5, 0.09, 31.0, 13.5);
  root.add(gate);

  // Warm perimeter bollard & streetlamp lights + glowing ground pools
  const bollardPositions: Array<[number, number]> = [
    [-25, 19],
    [-16, 19],
    [-12, 25],
    [-2, 19],
    [8, 19],
    [18, 19],
    [26, 14],
    [26, 0],
    [26, -12],
    [-26, 14],
    [-26, 0],
    [-26, -12],
  ];
  for (const [bx, bz] of bollardPositions) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.4, 8), charcoalMat);
    post.position.set(bx, 1.7, bz);
    root.add(post);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), lampBulbMat);
    bulb.position.set(bx, 3.55, bz);
    root.add(bulb);
    addWarmGlow(bx, 3.4, bz, 6.0);
    addGroundLightPool(bx, 0.09, bz, 8.6);
  }

  // Compound perimeter wall enclosing the parking court
  const wallH = 1.65;
  for (const [wx, wz, ww, wd] of [
    [-29, 2.5, 0.45, 39],
    [29, 2.5, 0.45, 39],
    [0, -17, 58, 0.45],
    [13.5, 22, 31, 0.45],
  ] as Array<[number, number, number, number]>) {
    const cw = new THREE.Mesh(new THREE.BoxGeometry(ww, wallH, wd), slabLightMat);
    cw.position.set(wx, wallH / 2, wz);
    cw.receiveShadow = true;
    root.add(cw);
  }

  // Parked Cars under stilts & along perimeter driveways (16 clearcoat cars with AO shadows!)
  const carColors = [0xeaeaea, 0x2e3238, 0xbfc4ca, 0x4b5563, 0xd8dce0, 0x7c463c];
  const carSpecs: Array<[number, number, number]> = [
    [-16.2, 6.2, 0],
    [-12.6, 6.2, 0],
    [-9.0, 6.2, 0],
    [9.0, 6.2, 0],
    [12.6, 6.2, 0],
    [16.2, 6.2, 0],
    [-23.5, 11.5, Math.PI / 2],
    [-23.5, 4.5, Math.PI / 2],
    [-23.5, -2.5, Math.PI / 2],
    [-23.5, -9.5, Math.PI / 2],
    [23.5, 12.5, -Math.PI / 2],
    [23.5, 5.5, -Math.PI / 2],
    [23.5, -1.5, -Math.PI / 2],
    [23.5, -8.5, -Math.PI / 2],
    [-7.5, 36.5, Math.PI],
    [2.0, -13.0, Math.PI / 2],
  ];
  carSpecs.forEach(([x, z, yaw], i) => {
    root.add(
      buildParkedCar(
        x,
        0.06,
        z,
        yaw,
        carColors[i % carColors.length],
        headlightMat,
        taillightMat,
        textures,
      ),
    );
  });

  // Rich Alpha-Cutout Botanical Trees, Feathered Palms & Golden Flowering Accents
  const treesGroup = new THREE.Group();
  treesGroup.name = 'site-trees-and-palms';

  const treeCoords: Array<{ x: number; z: number; scale: number; warmAccent?: boolean }> = [];
  const curatedTrees: Array<[number, number, number, boolean?]> = [
    [-26, 29, 1.35, true],
    [-22, 33, 1.25],
    [-16, 30, 1.15, true],
    [-28, 22, 1.3],
    [-1, 25, 1.25],
    [6, 25, 1.35],
    [13, 25, 1.2, true],
    [20, 25, 1.3],
    [27, 25, 1.25, true],
    [32, 18, 1.4],
    [32, 8, 1.55],
    [32, -2, 1.35],
    [32, -12, 1.45],
    [-32, 16, 1.45],
    [-32, 6, 1.55],
    [-32, -4, 1.4],
    [-32, -14, 1.5],
    [-22, -21, 1.45],
    [-12, -22, 1.35],
    [0, -21, 1.3],
    [12, -22, 1.45],
    [22, -21, 1.4],
  ];
  for (const [x, z, s, w] of curatedTrees) {
    treeCoords.push({ x, z, scale: s, warmAccent: w });
  }

  // Lush surrounding woodland belt (clears entry road, rowhouses & rear arterial road!)
  for (let i = 0; i < 165; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 35 + rand() * 88;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    if (z > 20 && z < 46 && x > -15 && x < 0) continue;
    if (Math.abs(x) > 38 && Math.abs(x) < 60 && z > -20 && z < 39) continue;
    if (Math.abs(z + 33.5) < 8.5) continue;
    treeCoords.push({
      x,
      z,
      scale: 1.05 + rand() * 0.95,
      warmAccent: rand() > 0.85,
    });
  }

  treesGroup.add(buildBroadleafForest(treeCoords, textures));

  const palms: Array<[number, number, number, number]> = [
    [-4.5, 22.8, 9.2, 0.4],
    [1.8, 22.4, 8.6, 1.6],
    [7.2, 23.2, 9.8, 2.7],
    [2.5, 30.5, 11.2, 0.9],
    [28.5, 20.5, 10.6, 1.2],
    [-28.0, -18.5, 10.2, 2.1],
    [30.0, -17.5, 11.4, 0.5],
    [-16.0, -23.5, 9.6, 3.0],
    [15.0, -24.5, 10.8, 1.9],
    [-35.0, 26.0, 10.0, 0.7],
    [34.5, 27.5, 10.4, 2.5],
  ];
  for (const [px, pz, ph, pyaw] of palms) {
    treesGroup.add(buildPalmTree(px, pz, ph, pyaw, textures));
  }
  root.add(treesGroup);

  // Detailed Textured Surrounding Houses, Mid-Rise Apartments & Rear Arterial Road
  const context = buildContextBuildings(textures, {
    slabLightMat,
    woodSlatMat,
    glassRailMat,
    windowMat,
    asphaltMat,
    lampBulbMat,
    headlightMat,
    taillightMat,
  });
  root.add(context.group);

  // Balanced Physically-Motivated 3-Point Architectural Lighting Rig
  const hemi = new THREE.HemisphereLight(0x88a8d8, 0x3b352d, 0.62);
  hemi.position.set(0, 120, 0);
  root.add(hemi);

  const sun = new THREE.DirectionalLight(0xffe0ba, 1.35);
  sun.position.set(55, 86, 48);
  sun.castShadow = !isSoftwareGl;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -72;
  sun.shadow.camera.right = 72;
  sun.shadow.camera.top = 72;
  sun.shadow.camera.bottom = -72;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 230;
  sun.shadow.bias = -0.00055;
  sun.shadow.normalBias = 0.04;
  root.add(sun);

  const rim = new THREE.DirectionalLight(0x8ab4ec, 0.72);
  rim.position.set(-48, 52, -64);
  root.add(rim);

  function applyLighting(mode: TowerLightingMode) {
    skyDome.setMode(mode);
    context.applyLighting(mode);

    if (mode === 'day') {
      scene.background = new THREE.Color('#d8e4ee');
      scene.fog = new THREE.Fog(0xd8e4ee, 145, 360);
      scene.environmentIntensity = 0.62;
      hemi.color.setHex(0xd4e6f8);
      hemi.groundColor.setHex(0x6e785c);
      hemi.intensity = 0.78;
      sun.color.setHex(0xfff1d6);
      sun.intensity = 1.85;
      sun.position.set(62, 95, 58);
      rim.color.setHex(0xbad4ee);
      rim.intensity = 0.44;

      windowMat.emissiveIntensity = 0.0;
      jaaliMat.emissiveIntensity = 0.1;
      poolMat.emissiveIntensity = 0.14;
      lampBulbMat.emissiveIntensity = 0.1;
      headlightMat.emissiveIntensity = 0.1;
      taillightMat.emissiveIntensity = 0.1;
      poolGlowLight.intensity = 0;
      gazeboLamp.intensity = 0;
      aoGroundMat.opacity = 0.38;
      nightGlowGroup.visible = false;
    } else if (mode === 'night') {
      scene.background = new THREE.Color('#09111f');
      scene.fog = new THREE.Fog(0x0c1526, 125, 330);
      scene.environmentIntensity = 0.24;
      hemi.color.setHex(0x4b6e9e);
      hemi.groundColor.setHex(0x1f1914);
      hemi.intensity = 0.52;
      sun.color.setHex(0x89abd8);
      sun.intensity = 0.85;
      sun.position.set(-46, 78, -52);
      rim.color.setHex(0xffbe80);
      rim.intensity = 0.72;

      windowMat.emissiveIntensity = 2.0;
      jaaliMat.emissiveIntensity = 2.5;
      poolMat.emissiveIntensity = 1.45;
      lampBulbMat.emissiveIntensity = 2.8;
      headlightMat.emissiveIntensity = 2.2;
      taillightMat.emissiveIntensity = 1.8;
      poolGlowLight.intensity = 32;
      gazeboLamp.intensity = 34;
      glowSpriteMat.opacity = 0.62;
      uplightBeamMat.opacity = 0.42;
      lightPoolMat.opacity = 0.54;
      soffitGlowMat.opacity = 0.48;
      aoGroundMat.opacity = 0.68;
      nightGlowGroup.visible = true;
    } else {
      // Exact Twilight / Dusk signature mood matching the attached night render!
      scene.background = new THREE.Color('#273348');
      scene.fog = new THREE.Fog(0x3a4256, 130, 340);
      scene.environmentIntensity = 0.42;
      hemi.color.setHex(0x7c9bc6);
      hemi.groundColor.setHex(0x403126);
      hemi.intensity = 0.72;
      sun.color.setHex(0xffc394);
      sun.intensity = 1.38;
      sun.position.set(-64, 42, 48);
      rim.color.setHex(0x86abe2);
      rim.intensity = 0.88;

      windowMat.emissiveIntensity = 1.65;
      jaaliMat.emissiveIntensity = 2.1;
      poolMat.emissiveIntensity = 1.05;
      lampBulbMat.emissiveIntensity = 2.4;
      headlightMat.emissiveIntensity = 1.7;
      taillightMat.emissiveIntensity = 1.4;
      poolGlowLight.intensity = 24;
      gazeboLamp.intensity = 26;
      glowSpriteMat.opacity = 0.5;
      uplightBeamMat.opacity = 0.34;
      lightPoolMat.opacity = 0.42;
      soffitGlowMat.opacity = 0.4;
      aoGroundMat.opacity = 0.54;
      nightGlowGroup.visible = true;
    }
  }

  scene.add(root);
  applyLighting('twilight');

  return {
    root,
    applyLighting,
    syncSkyToCamera: (cameraPos: THREE.Vector3) => {
      skyDome.mesh.position.copy(cameraPos);
    },
    setTreesVisible: (v: boolean) => {
      treesGroup.visible = v;
    },
    setContextVisible: (v: boolean) => {
      context.group.visible = v;
    },
    dispose: () => {
      scene.remove(root);
      skyDome.dispose();
      const geos = new Set<THREE.BufferGeometry>();
      const mats = new Set<THREE.Material>();
      root.traverse((obj) => {
        if (obj === skyDome.mesh) return;
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          geos.add(obj.geometry);
          const m = obj.material;
          if (Array.isArray(m)) m.forEach((mat) => mats.add(mat));
          else if (m !== glowSpriteMat) mats.add(m);
        }
      });
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      glowSpriteMat.dispose();
    },
  };
}
