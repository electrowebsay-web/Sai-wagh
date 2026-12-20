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
  { id: 'hero', label: 'Hero', position: [0.0, 30.0, -92.0], target: [0.0, 33.5, 0.0] },
  { id: 'aerial', label: 'Aerial', position: [15.0, 88.0, 82.0], target: [0.0, 22.0, 2.0] },
  { id: 'roof', label: 'Roof', position: [0.0, 82.0, 36.0], target: [0.0, 64.5, -1.0] },
  { id: 'podium', label: 'Podium', position: [4.5, 19.5, -28.0], target: [0.0, 10.5, 0.0] },
  { id: 'gate', label: 'Ground', position: [-22.0, 12.5, 48.0], target: [-2.0, 9.0, 8.0] },
  { id: 'side', label: 'Side', position: [62.0, 36.0, 28.0], target: [0.0, 29.0, 0.0] },
  { id: 'top', label: 'Top', position: [0.0, 126.0, 16.0], target: [0.0, 8.0, 0.0] },
];

export interface HoveredFloorInfo {
  tower: 'A' | 'B';
  towerName: string;
  floor: number;
  totalFloors: number;
  unitCode: string;
  planId: 'courtyard' | 'loft';
}

export interface TwinTowersSceneController {
  root: THREE.Group;
  floorHitMeshes: THREE.Mesh[];
  setHoveredFloor: (info: HoveredFloorInfo | null) => boolean;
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

  // Exact floor-by-floor structure verified against both reference elevations:
  //   Ground Stilt Parking (G) + Podium Level 1 Parking (P1) + Backlit Jaali Mezzanine (J)
  //   Tower A (West, Wide-Balcony):  G + P1 + J + 21 residential floors (64.00m residential top)
  //   Tower B (East, Central-Notch): G + P1 + J + 22 residential floors (66.65m residential top, +1 floor!)
  const STILT_G_H = 2.85;
  const STILT_P1_H = 2.65;
  const JAALI_H = 2.85;
  const P1_FLOOR_Y = STILT_G_H;
  const JAALI_BASE_Y = STILT_G_H + STILT_P1_H; // 5.50m
  const BASE_Y = JAALI_BASE_Y + JAALI_H; // 8.35m residential transfer datum
  const PODIUM_DECK_Y = JAALI_BASE_Y + 1.85; // 7.35m swimming pool & lawn deck
  const FLOOR_H = 2.65;
  const FLOORS_A = 21;
  const FLOORS_B = 22;
  const TOWER_W = 17.4;
  const TOWER_D = 16.4;
  const TOWER_X_OFF = 13.4;

  // Interactive per-floor hover hit proxies & shared translucent RED highlight wrap
  const floorHitMeshes: THREE.Mesh[] = [];
  const floorHitMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false,
  });
  const floorHitGeo = new THREE.BoxGeometry(TOWER_W + 1.4, FLOOR_H - 0.04, TOWER_D + 1.4);

  const highlightGeo = new THREE.BoxGeometry(TOWER_W + 1.56, FLOOR_H - 0.02, TOWER_D + 1.56);
  const highlightMat = new THREE.MeshStandardMaterial({
    color: 0xff2838,
    emissive: new THREE.Color(0xff1a2b),
    emissiveIntensity: 0.9,
    roughness: 0.25,
    metalness: 0.0,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const highlightEdgeGeo = new THREE.EdgesGeometry(highlightGeo);
  const highlightEdgeMat = new THREE.LineBasicMaterial({
    color: 0xff7078,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  });
  const floorHighlightGroup = new THREE.Group();
  floorHighlightGroup.name = 'hovered-floor-highlight';
  floorHighlightGroup.visible = false;
  const highlightMesh = new THREE.Mesh(highlightGeo, highlightMat);
  highlightMesh.renderOrder = 25;
  const highlightLines = new THREE.LineSegments(highlightEdgeGeo, highlightEdgeMat);
  highlightLines.renderOrder = 26;
  floorHighlightGroup.add(highlightMesh);
  floorHighlightGroup.add(highlightLines);
  root.add(floorHighlightGroup);

  let activeHoverKey: string | null = null;
  function setHoveredFloor(info: HoveredFloorInfo | null): boolean {
    const nextKey = info ? `${info.tower}-${info.floor}` : null;
    if (nextKey === activeHoverKey) return false;
    activeHoverKey = nextKey;
    if (!info) {
      floorHighlightGroup.visible = false;
      return true;
    }
    const cx = info.tower === 'A' ? -TOWER_X_OFF : TOWER_X_OFF;
    const fy = BASE_Y + (info.floor - 1) * FLOOR_H + FLOOR_H / 2;
    floorHighlightGroup.position.set(cx, fy, 0);
    floorHighlightGroup.visible = true;
    return true;
  }

  const carColors = [0xeaeaea, 0x2e3238, 0xbfc4ca, 0x4b5563, 0xd8dce0, 0x7c463c];

  // Shared helper for crisp stepped roof membrane deck with notched corner recesses
  function createSteppedDeckGeo(w: number, d: number, notchW: number, notchD: number): THREE.ExtrudeGeometry {
    const hw = w / 2;
    const hd = d / 2;
    const s = new THREE.Shape();
    s.moveTo(-hw + notchW, -hd);
    s.lineTo(hw - notchW, -hd);
    s.lineTo(hw - notchW, -hd + notchD);
    s.lineTo(hw, -hd + notchD);
    s.lineTo(hw, hd - notchD);
    s.lineTo(hw - notchW, hd - notchD);
    s.lineTo(hw - notchW, hd);
    s.lineTo(-hw + notchW, hd);
    s.lineTo(-hw + notchW, hd - notchD);
    s.lineTo(-hw, hd - notchD);
    s.lineTo(-hw, -hd + notchD);
    s.lineTo(-hw + notchW, -hd + notchD);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    return g;
  }

  // Helper for walled hollow parapet rectangle (creates real recessed inner terrace/well!)
  function addWalledParapet(
    parent: THREE.Group,
    cx: number,
    yBase: number,
    cz: number,
    w: number,
    d: number,
    h: number,
    thick: number,
    wallMat: THREE.Material,
    copingMat: THREE.Material,
    innerDeckMat?: THREE.Material,
  ) {
    for (const pz of [-d / 2 + thick / 2, d / 2 - thick / 2]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, thick), wallMat);
      wall.position.set(cx, yBase + h / 2, cz + pz);
      wall.castShadow = true;
      wall.receiveShadow = true;
      parent.add(wall);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.2, thick + 0.12), copingMat);
      cap.position.set(cx, yBase + h + 0.08, cz + pz);
      parent.add(cap);
    }
    for (const px of [-w / 2 + thick / 2, w / 2 - thick / 2]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(thick, h, d - thick * 2), wallMat);
      wall.position.set(cx + px, yBase + h / 2, cz);
      wall.castShadow = true;
      wall.receiveShadow = true;
      parent.add(wall);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(thick + 0.12, 0.2, d - thick * 2 + 0.14), copingMat);
      cap.position.set(cx + px, yBase + h + 0.08, cz);
      parent.add(cap);
    }
    if (innerDeckMat) {
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(Math.max(0.4, w - thick * 1.8), 0.3, Math.max(0.4, d - thick * 1.8)),
        innerDeckMat,
      );
      floor.position.set(cx, yBase + h * 0.45, cz);
      floor.receiveShadow = true;
      parent.add(floor);
    }
  }

  // Deep rooftop crown for Tower A (West, Wide-Balcony, 21 residential floors):
  // Stepped corner terrace wings + hollow wide horizontal terracotta brick penthouse core
  // + front lower stepped brick wing & corner pilasters + proud fluted charcoal fin caps.
  function buildTowerACrown(t: THREE.Group, topY: number) {
    const parapetH = 2.05;
    const deckGeo = createSteppedDeckGeo(TOWER_W - 0.3, TOWER_D - 0.3, 1.55, 2.05);
    const deck = new THREE.Mesh(deckGeo, charcoalMat);
    deck.position.y = topY;
    deck.receiveShadow = true;
    t.add(deck);

    // Front (South) & Back (North) recessed horizontal brick parapet walls with concrete coping
    for (const zSign of [-1, 1]) {
      const pz = zSign * (TOWER_D / 2 - 0.55);
      const pw = new THREE.Mesh(new THREE.BoxGeometry(TOWER_W - 2.6, parapetH, 0.65), brickMat);
      pw.position.set(0, topY + parapetH / 2 + 0.1, pz);
      pw.castShadow = true;
      pw.receiveShadow = true;
      t.add(pw);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(TOWER_W - 2.4, 0.22, 0.8), slabLightMat);
      cap.position.set(0, topY + parapetH + 0.2, pz);
      t.add(cap);

      // Stepped corner cheek parapet returns flanking the corner terrace notches
      for (const xSign of [-1, 1]) {
        const cornerBlock = new THREE.Mesh(new THREE.BoxGeometry(1.75, parapetH - 0.2, 2.2), charcoalMat);
        cornerBlock.position.set(xSign * (TOWER_W / 2 - 1.05), topY + (parapetH - 0.2) / 2 + 0.1, zSign * (TOWER_D / 2 - 1.35));
        cornerBlock.castShadow = true;
        t.add(cornerBlock);
        const cornerCap = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.2, 2.34), slabLightMat);
        cornerCap.position.set(xSign * (TOWER_W / 2 - 1.05), topY + parapetH + 0.0, zSign * (TOWER_D / 2 - 1.35));
        t.add(cornerCap);
      }
    }

    // East & West stepped side parapets
    for (const xSign of [-1, 1]) {
      const px = xSign * (TOWER_W / 2 - 0.45);
      const midLen = TOWER_D - 4.4;
      const sideW = new THREE.Mesh(new THREE.BoxGeometry(0.65, parapetH - 0.15, midLen), charcoalMat);
      sideW.position.set(px, topY + (parapetH - 0.15) / 2 + 0.1, 0);
      sideW.castShadow = true;
      t.add(sideW);
      const sideCap = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.2, midLen + 0.18), slabLightMat);
      sideCap.position.set(px, topY + parapetH + 0.02, 0);
      t.add(sideCap);
    }

    // Signature wide horizontal terracotta brick U-walled penthouse core (hollow recessed well!)
    addWalledParapet(t, 0, topY + 0.45, -1.6, 10.6, 5.2, 3.65, 0.68, brickMat, slabLightMat, charcoalMat);

    // Lower stepped front terracotta fascia apron in front of the penthouse core
    const apronWall = new THREE.Mesh(new THREE.BoxGeometry(13.2, 2.25, 2.1), brickMat);
    apronWall.position.set(0, topY + 1.55, 1.55);
    apronWall.castShadow = true;
    apronWall.receiveShadow = true;
    t.add(apronWall);
    const apronCap = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.22, 2.26), slabLightMat);
    apronCap.position.set(0, topY + 2.72, 1.55);
    t.add(apronCap);

    // Small raised concrete corner pilasters / vent shafts flanking the stepped brick crown
    for (const px of [-5.8, 5.8]) {
      for (const pz of [-4.6, 0.6]) {
        const pilaster = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.9, 1.05), slabLightMat);
        pilaster.position.set(px, topY + 1.65, pz);
        pilaster.castShadow = true;
        t.add(pilaster);
      }
    }

    // Dark recessed louvered mechanical enclosure on South-West corner of roof deck
    const swMech = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.85, 2.3), metalCapMat);
    swMech.position.set(-6.15, topY + 1.35, 5.5);
    swMech.castShadow = true;
    t.add(swMech);
  }

  // Deep rooftop crown for Tower B (East, Central-Notch, 22 residential floors):
  // Split front/back brick parapet + Z-stepped charcoal corner terraces
  // + full-depth cruciform / T-shaped North-South terracotta spine core with flanking concrete lift wings.
  function buildTowerBCrown(t: THREE.Group, topY: number) {
    const parapetH = 2.05;
    const deckGeo = createSteppedDeckGeo(TOWER_W - 0.2, TOWER_D - 0.2, 1.95, 2.45);
    const deck = new THREE.Mesh(deckGeo, charcoalMat);
    deck.position.y = topY;
    deck.receiveShadow = true;
    t.add(deck);

    // Split front & back terracotta brick parapets leaving the central vertical notch wide open!
    const halfSpanW = (TOWER_W - 2.3) / 2 - 1.35;
    for (const zSign of [-1, 1]) {
      const pz = zSign * (TOWER_D / 2 - 0.55);
      for (const xSign of [-1, 1]) {
        const pw = new THREE.Mesh(new THREE.BoxGeometry(halfSpanW, parapetH, 0.68), brickMat);
        pw.position.set(xSign * (1.2 + halfSpanW / 2), topY + parapetH / 2 + 0.1, pz);
        pw.castShadow = true;
        pw.receiveShadow = true;
        t.add(pw);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(halfSpanW + 0.16, 0.22, 0.82), slabLightMat);
        cap.position.set(xSign * (1.2 + halfSpanW / 2), topY + parapetH + 0.2, pz);
        t.add(cap);

        // Stepped Z-profile corner wing block (inset at corners)
        const wing = new THREE.Mesh(new THREE.BoxGeometry(1.9, parapetH + 0.35, 2.35), charcoalMat);
        wing.position.set(xSign * (TOWER_W / 2 - 1.15), topY + (parapetH + 0.35) / 2 + 0.08, zSign * (TOWER_D / 2 - 2.15));
        wing.castShadow = true;
        t.add(wing);
        const wCap = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.2, 2.48), slabLightMat);
        wCap.position.set(xSign * (TOWER_W / 2 - 1.15), topY + parapetH + 0.5, zSign * (TOWER_D / 2 - 2.15));
        t.add(wCap);
      }
    }

    // Outer stepped charcoal side parapets running along middle depth
    for (const xSign of [-1, 1]) {
      const px = xSign * (TOWER_W / 2 - 0.45);
      const midLen = TOWER_D - 5.2;
      const sideW = new THREE.Mesh(new THREE.BoxGeometry(0.68, parapetH + 0.2, midLen), charcoalMat);
      sideW.position.set(px, topY + (parapetH + 0.2) / 2 + 0.1, 0);
      sideW.castShadow = true;
      t.add(sideW);
      const sideCap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.2, midLen + 0.2), slabLightMat);
      sideCap.position.set(px, topY + parapetH + 0.38, 0);
      t.add(sideCap);

      // Small roof exhaust hatches / service vents on flat grey side decks
      const hatch = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.65, 1.45), metalCapMat);
      hatch.position.set(xSign * 5.25, topY + 0.85, 2.2);
      hatch.castShadow = true;
      t.add(hatch);
    }

    // SIGNATURE full-depth North-South terracotta spine core with hollow concrete trench channel
    addWalledParapet(
      t,
      0,
      topY + 0.45,
      0,
      2.9,
      TOWER_D - 0.9,
      3.55,
      0.56,
      charcoalMat,
      slabLightMat,
      charcoalMat,
    );
    // Prominent warm terracotta brick front & back head-walls rising proudly above central notch
    for (const zSign of [-1, 1]) {
      const headWall = new THREE.Mesh(new THREE.BoxGeometry(2.96, 3.85, 1.65), brickMat);
      headWall.position.set(0, topY + 2.35, zSign * (TOWER_D / 2 - 1.35));
      headWall.castShadow = true;
      t.add(headWall);
      const headCap = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.22, 1.78), slabLightMat);
      headCap.position.set(0, topY + 4.32, zSign * (TOWER_D / 2 - 1.35));
      t.add(headCap);
    }

    // Flanking perpendicular East-West lift-machine / water-tank rooms forming the exact cruciform T-shape!
    const westCore = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.25, 4.4), charcoalMat);
    westCore.position.set(-2.95, topY + 2.1, -0.8);
    westCore.castShadow = true;
    t.add(westCore);
    const westCap = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.24, 4.58), slabLightMat);
    westCap.position.set(-2.95, topY + 3.82, -0.8);
    t.add(westCap);

    const eastCore = new THREE.Mesh(new THREE.BoxGeometry(2.75, 2.75, 4.1), slabLightMat);
    eastCore.position.set(2.7, topY + 1.85, -0.8);
    eastCore.castShadow = true;
    t.add(eastCore);
    const eastCap = new THREE.Mesh(new THREE.BoxGeometry(2.92, 0.22, 4.28), charcoalMat);
    eastCap.position.set(2.7, topY + 3.3, -0.8);
    t.add(eastCap);
  }

  function buildTower(cx: number, variant: 'A' | 'B'): THREE.Group {
    const t = new THREE.Group();
    t.name = variant === 'A' ? 'tower-a-west' : 'tower-b-east';
    t.position.set(cx, 0, 0);

    const floors = variant === 'A' ? FLOORS_A : FLOORS_B;
    const totalResH = floors * FLOOR_H;
    const towerTopY = BASE_Y + totalResH;

    // Grounded soft AO contact shadow underneath the tower footprint
    const towerAo = new THREE.Mesh(new THREE.PlaneGeometry(TOWER_W + 7.5, TOWER_D + 7.5), aoGroundMat);
    towerAo.rotation.x = -Math.PI / 2;
    towerAo.position.y = 0.08;
    t.add(towerAo);

    const coreH = towerTopY - 0.05;
    const innerCore = new THREE.Mesh(
      new THREE.BoxGeometry(TOWER_W - 2.3, coreH - BASE_Y, TOWER_D - 2.3),
      charcoalMat,
    );
    innerCore.position.y = BASE_Y + (coreH - BASE_Y) / 2;
    innerCore.castShadow = true;
    innerCore.receiveShadow = true;
    t.add(innerCore);

    // Double-Deck Stilt Structural Piers (G + P1 parking decks!) with true-scale brick & granite bases
    const pierX = [-8.0, -4.0, 0, 4.0, 8.0];
    const pierZ = [-7.45, -2.5, 2.5, 7.45];
    const plinthGeo = new THREE.BoxGeometry(1.24, 0.52, 1.24);
    const collarGeo = new THREE.BoxGeometry(1.14, 0.14, 1.14);
    const gShaftGeo = new THREE.BoxGeometry(1.0, STILT_G_H - 0.66, 1.0);
    const p1ShaftGeo = new THREE.BoxGeometry(0.96, STILT_P1_H - 0.18, 0.96);
    const capGeo = new THREE.BoxGeometry(1.2, 0.2, 1.2);
    for (const px of pierX) {
      for (const pz of pierZ) {
        if (Math.abs(px) < 6 && Math.abs(pz) < 6) continue;
        const pGroup = new THREE.Group();
        pGroup.position.set(px, 0, pz);

        // Ground (G) pier with granite plinth & dark metal reveal collar
        const base = new THREE.Mesh(plinthGeo, stonePlinthMat);
        base.position.y = 0.26;
        base.castShadow = true;
        base.receiveShadow = true;
        pGroup.add(base);

        const lowCollar = new THREE.Mesh(collarGeo, metalCapMat);
        lowCollar.position.y = 0.56;
        pGroup.add(lowCollar);

        const gShaft = new THREE.Mesh(gShaftGeo, stiltBrickMat);
        gShaft.position.y = 0.63 + (STILT_G_H - 0.66) / 2;
        gShaft.castShadow = true;
        gShaft.receiveShadow = true;
        pGroup.add(gShaft);

        // P1 Upper parking deck pier
        const p1Shaft = new THREE.Mesh(p1ShaftGeo, slabLightMat);
        p1Shaft.position.y = P1_FLOOR_Y + 0.18 + (STILT_P1_H - 0.18) / 2;
        p1Shaft.castShadow = true;
        p1Shaft.receiveShadow = true;
        pGroup.add(p1Shaft);

        const cap = new THREE.Mesh(capGeo, stonePlinthMat);
        cap.position.y = JAALI_BASE_Y - 0.1;
        pGroup.add(cap);

        t.add(pGroup);
      }
    }

    // P1 Parking Floor Slab + Signature Warm Terracotta Brick Fascia Beam (matching _crop_twilight_bases!)
    const p1Slab = new THREE.Mesh(
      new THREE.BoxGeometry(TOWER_W + 0.2, 0.34, TOWER_D + 0.2),
      slabLightMat,
    );
    p1Slab.position.y = P1_FLOOR_Y + 0.08;
    p1Slab.receiveShadow = true;
    t.add(p1Slab);

    for (const zSign of [-1, 1]) {
      const fBeam = new THREE.Mesh(new THREE.BoxGeometry(TOWER_W + 0.28, 0.62, 0.42), brickMat);
      fBeam.position.set(0, P1_FLOOR_Y + 0.3, zSign * (TOWER_D / 2 - 0.04));
      t.add(fBeam);
    }
    for (const xSign of [-1, 1]) {
      const sBeam = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, TOWER_D + 0.2), brickMat);
      sBeam.position.set(xSign * (TOWER_W / 2 - 0.04), P1_FLOOR_Y + 0.3, 0);
      t.add(sBeam);
    }

    // Inner recessed P1 garage core wall (keeps openings realistically deep with visible parked cars!)
    const p1Core = new THREE.Mesh(
      new THREE.BoxGeometry(TOWER_W - 6.8, STILT_P1_H - 0.2, TOWER_D - 6.8),
      charcoalMat,
    );
    p1Core.position.y = P1_FLOOR_Y + STILT_P1_H / 2;
    t.add(p1Core);

    // Park REAL contoured cars INSIDE the visible P1 upper parking deck on both faces!
    const p1CarSlots: Array<[number, number, number]> =
      variant === 'A'
        ? [
            [-6.0, 5.1, 0],
            [-2.0, 5.1, 0],
            [2.0, 5.1, 0],
            [6.0, -5.1, Math.PI],
            [2.0, -5.1, Math.PI],
            [-2.0, -5.1, Math.PI],
          ]
        : [
            [-6.0, 5.1, 0],
            [6.0, 5.1, 0],
            [-6.0, -5.1, Math.PI],
            [6.0, -5.1, Math.PI],
          ];
    p1CarSlots.forEach(([px, pz, yaw], idx) => {
      t.add(
        buildParkedCar(
          px,
          P1_FLOOR_Y + 0.26,
          pz,
          yaw,
          carColors[(idx + (variant === 'A' ? 0 : 2)) % carColors.length],
          headlightMat,
          taillightMat,
          textures,
        ),
      );
    });

    const p1Ceiling = new THREE.Mesh(
      new THREE.BoxGeometry(TOWER_W + 0.14, 0.34, TOWER_D + 0.14),
      slabLightMat,
    );
    p1Ceiling.position.y = JAALI_BASE_Y;
    t.add(p1Ceiling);

    // Warm stilt bay ceiling halos + paved light pools underneath G & P1 decks
    for (const gx of [-5.8, 0, 5.8]) {
      for (const gz of [-5.8, 5.8]) {
        addWarmGlow(cx + gx, STILT_G_H - 0.35, gz, 5.6);
        addWarmGlow(cx + gx, JAALI_BASE_Y - 0.35, gz, 5.2);
        addGroundLightPool(cx + gx, 0.09, gz, 8.4);
      }
    }

    // Level 2 Podium Amenities Band with signature backlit geometric JAALI screens
    const jaaliBody = new THREE.Mesh(
      new THREE.BoxGeometry(TOWER_W - 0.5, JAALI_H, TOWER_D - 0.5),
      brickMat,
    );
    jaaliBody.position.y = JAALI_BASE_Y + JAALI_H / 2;
    t.add(jaaliBody);

    const jaaliPanelX = variant === 'A' ? [-6.0, -2.0, 2.0, 6.0] : [-6.3, -3.2, 3.2, 6.3];
    const jaaliW = variant === 'A' ? 3.2 : 2.55;
    for (const faceZ of [-TOWER_D / 2 + 0.22, TOWER_D / 2 - 0.22]) {
      for (const sx of jaaliPanelX) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(jaaliW, JAALI_H - 0.52, 0.16), jaaliMat);
        panel.position.set(sx, JAALI_BASE_Y + JAALI_H / 2, faceZ);
        t.add(panel);
      }
    }
    for (const faceX of [-TOWER_W / 2 + 0.22, TOWER_W / 2 - 0.22]) {
      for (const sz of [-4.6, 4.6]) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(0.16, JAALI_H - 0.52, 4.2), jaaliMat);
        panel.position.set(faceX, JAALI_BASE_Y + JAALI_H / 2, sz);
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

    // Full-Height Vertical Architectural Fins, Brick Piers & Core Columns
    if (variant === 'A') {
      // Tower A (West, Wide-Balcony): 2 proud fluted charcoal fins rising +1.1m ABOVE brick parapet,
      // + signature light-cream central vertical column splitting the double-wide center balcony!
      for (const faceZ of [-TOWER_D / 2 + 0.18, TOWER_D / 2 - 0.18]) {
        const signZ = faceZ > 0 ? 1 : -1;
        for (const fx of [-5.15, 5.15]) {
          const finH = totalResH + 2.85;
          const fin = new THREE.Mesh(
            new THREE.BoxGeometry(1.5, finH, 1.4),
            charcoalMat,
          );
          fin.position.set(fx, BASE_Y + finH / 2 - 0.35, faceZ + signZ * 0.3);
          fin.castShadow = true;
          fin.receiveShadow = true;
          t.add(fin);
          const finTopCap = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.2, 1.48), metalCapMat);
          finTopCap.position.set(fx, BASE_Y + finH - 0.25, faceZ + signZ * 0.3);
          t.add(finTopCap);
        }
        // Signature crisp light-cream central vertical column running full height!
        const centerCol = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, totalResH + 0.4, 0.92),
          slabLightMat,
        );
        centerCol.position.set(0, BASE_Y + totalResH / 2, faceZ + signZ * 0.05);
        centerCol.castShadow = true;
        t.add(centerCol);

        // Outer terracotta corner piers
        for (const bx of [-8.18, 8.18]) {
          const brickPier = new THREE.Mesh(
            new THREE.BoxGeometry(1.0, totalResH + 0.9, 1.25),
            brickPierTallMat,
          );
          brickPier.position.set(bx, BASE_Y + (totalResH + 0.9) / 2, faceZ + signZ * 0.1);
          brickPier.castShadow = true;
          brickPier.receiveShadow = true;
          t.add(brickPier);

          addUplightBeam(cx + bx, BASE_Y + 0.4, faceZ + signZ * 0.85, 3.6, 17.5, 0);
        }
        // Slender inner brick mullions framing the wide balcony bay
        for (const mx of [-2.45, 2.45]) {
          const mull = new THREE.Mesh(new THREE.BoxGeometry(0.54, totalResH, 0.78), brickPierTallMat);
          mull.position.set(mx, BASE_Y + totalResH / 2, faceZ - signZ * 0.25);
          t.add(mull);
        }
      }
    } else {
      // Tower B (East, Central-Notch): Exact 9-part facade rhythm matching _left_22.jpg:
      // [Outer Wing] -> [Charcoal Fluted Fin] -> [Inner Bay] -> [Brick Pier] -> [DEEP DARK NOTCH]
      for (const faceZ of [-TOWER_D / 2 + 0.14, TOWER_D / 2 - 0.14]) {
        const signZ = faceZ > 0 ? 1 : -1;

        // Deep dark recessed central corridor shaft running from Ground (G) past roof parapet!
        const shaftH = towerTopY - STILT_G_H + 1.8;
        const recess = new THREE.Mesh(
          new THREE.BoxGeometry(2.15, shaftH, 0.85),
          windowDarkMat,
        );
        recess.position.set(0, STILT_G_H + shaftH / 2, faceZ - signZ * 0.62);
        t.add(recess);

        // Two dark charcoal inner cheek walls framing the central notch
        for (const nx of [-1.2, 1.2]) {
          const cheek = new THREE.Mesh(
            new THREE.BoxGeometry(0.45, shaftH + 0.4, 1.55),
            charcoalMat,
          );
          cheek.position.set(nx, STILT_G_H + shaftH / 2, faceZ + signZ * 0.15);
          cheek.castShadow = true;
          t.add(cheek);
        }

        // Tall slim terracotta brick piers flanking the central notch
        for (const bx of [-1.82, 1.82, -8.12, 8.12]) {
          const pierW = Math.abs(bx) > 5 ? 1.05 : 0.72;
          const brickPier = new THREE.Mesh(
            new THREE.BoxGeometry(pierW, totalResH + 1.0, 1.2),
            brickPierTallMat,
          );
          brickPier.position.set(bx, BASE_Y + (totalResH + 1.0) / 2, faceZ + signZ * 0.18);
          brickPier.castShadow = true;
          brickPier.receiveShadow = true;
          t.add(brickPier);

          if (Math.abs(bx) > 5) {
            addUplightBeam(cx + bx, BASE_Y + 0.4, faceZ + signZ * 0.92, 3.8, 19.0, 0);
          }
        }

        // Proud tall fluted charcoal structural fins separating inner bays from outer wing balconies!
        for (const fx of [-5.1, 5.1]) {
          const finH = totalResH + 2.5;
          const outerFin = new THREE.Mesh(
            new THREE.BoxGeometry(1.38, finH, 1.48),
            charcoalMat,
          );
          outerFin.position.set(fx, BASE_Y + finH / 2 - 0.25, faceZ + signZ * 0.34);
          outerFin.castShadow = true;
          outerFin.receiveShadow = true;
          t.add(outerFin);
        }
      }
    }

    // Side elevation vertical piers & fins
    for (const faceX of [-TOWER_W / 2 + 0.18, TOWER_W / 2 - 0.18]) {
      const signX = faceX > 0 ? 1 : -1;
      for (const pz of [-5.2, 0, 5.2]) {
        const isDark = Math.abs(pz) < 1;
        const fin = new THREE.Mesh(
          new THREE.BoxGeometry(1.25, totalResH + 0.9, isDark ? 1.9 : 1.05),
          isDark ? charcoalMat : brickPierTallMat,
        );
        fin.position.set(faceX + signX * 0.18, BASE_Y + (totalResH + 0.9) / 2, pz);
        fin.castShadow = true;
        fin.receiveShadow = true;
        t.add(fin);
      }
    }

    // Residential Floors (21 on Tower A, 22 on Tower B): slabs, windows, soffit glow, clean glass rails
    const winGeo = new THREE.PlaneGeometry(2.85, FLOOR_H - 0.48);
    const smallWinGeo = new THREE.PlaneGeometry(2.25, FLOOR_H - 0.48);
    const soffitGeo = new THREE.PlaneGeometry(variant === 'A' ? 8.6 : 2.9, 0.72);
    soffitGeo.rotateX(Math.PI / 2);

    for (let fl = 0; fl < floors; fl++) {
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

        if (variant === 'A') {
          const soffit = new THREE.Mesh(soffitGeo, soffitGlowMat);
          soffit.position.set(cx, slabY - 0.18, faceDir * (TOWER_D / 2 - 0.25));
          nightGlowGroup.add(soffit);

          // Wide center dual-bay + left/right inner & outer windows
          for (const wx of [-3.55, -1.22, 1.22, 3.55]) {
            const win = new THREE.Mesh(
              smallWinGeo,
              (fl + Math.round(wx)) % 5 === 0 ? windowDarkMat : windowMat,
            );
            win.position.set(wx, fy + FLOOR_H * 0.46, fz + faceDir * 0.05);
            if (faceDir < 0) win.rotation.y = Math.PI;
            t.add(win);
          }
          for (const wx of [-6.8, 6.8]) {
            const sw = new THREE.Mesh(
              smallWinGeo,
              (fl + (wx > 0 ? 1 : 0)) % 4 === 0 ? windowDarkMat : windowMat,
            );
            sw.position.set(wx, fy + FLOOR_H * 0.46, fz + faceDir * 0.05);
            if (faceDir < 0) sw.rotation.y = Math.PI;
            t.add(sw);
          }

          // Clean dark-capped glass balustrade across the wide central sky balcony
          const rail = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.56, 0.08), glassRailMat);
          rail.position.set(0, fy + 0.72, balZ - faceDir * 0.12);
          t.add(rail);
          const railCap = new THREE.Mesh(new THREE.BoxGeometry(8.76, 0.07, 0.12), metalCapMat);
          railCap.position.set(0, fy + 1.0, balZ - faceDir * 0.12);
          t.add(railCap);

          // Alternating clean concrete/brick ledge aprons (zero flower pots!)
          const pBoxC = new THREE.Mesh(
            new THREE.BoxGeometry(8.6, 0.42, 0.62),
            fl % 3 === 0 ? brickMat : slabLightMat,
          );
          pBoxC.position.set(0, fy + 0.24, balZ + faceDir * 0.05);
          t.add(pBoxC);

          for (const sx of [-6.8, 6.8]) {
            const sideBox = new THREE.Mesh(
              new THREE.BoxGeometry(2.7, 0.5, 0.88),
              fl % 2 === 0 ? brickMat : slabLightMat,
            );
            sideBox.position.set(sx, fy + 0.28, balZ + faceDir * 0.16);
            sideBox.castShadow = true;
            t.add(sideBox);
          }
        } else {
          // Tower B: Outer & Inner windows flanking central dark corridor notch
          for (const wx of [-6.65, -3.45, 3.45, 6.65]) {
            const sw = new THREE.Mesh(
              winGeo,
              (fl + (wx > 0 ? 2 : 0)) % 5 === 0 ? windowDarkMat : windowMat,
            );
            sw.position.set(wx, fy + FLOOR_H * 0.46, fz + faceDir * 0.05);
            if (faceDir < 0) sw.rotation.y = Math.PI;
            t.add(sw);
          }

          // Warm-lit horizontal corridor window slit on EVERY residential floor inside the central notch!
          const slitLight = new THREE.Mesh(
            new THREE.BoxGeometry(1.18, 0.72, 0.08),
            fl === floors - 1 ? windowDarkMat : windowMat,
          );
          slitLight.position.set(0, fy + FLOOR_H * 0.48, faceDir * (TOWER_D / 2 - 0.18));
          t.add(slitLight);

          // Recessed warm soffit glow under each outer wing balcony
          for (const side of [-1, 1]) {
            const wingSoffit = new THREE.Mesh(soffitGeo, soffitGlowMat);
            wingSoffit.position.set(cx + side * 6.65, slabY - 0.18, faceDir * (TOWER_D / 2 - 0.18));
            nightGlowGroup.add(wingSoffit);

            const projBox = new THREE.Mesh(
              new THREE.BoxGeometry(2.95, 0.54, 0.94),
              fl % 2 === 0 ? brickMat : slabLightMat,
            );
            projBox.position.set(side * 6.65, fy + 0.3, balZ + faceDir * 0.18);
            projBox.castShadow = true;
            t.add(projBox);

            const innerRail = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.56, 0.08), glassRailMat);
            innerRail.position.set(side * 3.45, fy + 0.72, balZ - faceDir * 0.12);
            t.add(innerRail);
            const innerCap = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.07, 0.12), metalCapMat);
            innerCap.position.set(side * 3.45, fy + 1.0, balZ - faceDir * 0.12);
            t.add(innerCap);
            const innerLedge = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.4, 0.6), slabLightMat);
            innerLedge.position.set(side * 3.45, fy + 0.24, balZ + faceDir * 0.05);
            t.add(innerLedge);
          }
        }
      }

      // Side elevations with clean alternating slab projections
      for (const sideDir of [-1, 1]) {
        const fx = sideDir * (TOWER_W / 2 - 1.15);
        const balX = sideDir * (TOWER_W / 2 + 0.34);
        for (const wz of [-2.95, 2.95]) {
          const sw = new THREE.Mesh(
            smallWinGeo,
            (fl + (wz > 0 ? 1 : 0)) % 4 === 0 ? windowDarkMat : windowMat,
          );
          sw.position.set(fx + sideDir * 0.05, fy + FLOOR_H * 0.46, wz);
          sw.rotation.y = sideDir > 0 ? Math.PI / 2 : -Math.PI / 2;
          t.add(sw);

          const pSide = new THREE.Mesh(
            new THREE.BoxGeometry(0.76, 0.44, 3.25),
            fl % 2 === 0 ? brickMat : slabLightMat,
          );
          pSide.position.set(balX, fy + 0.24, wz);
          t.add(pSide);
        }
      }

      if (fl % 4 === 0) {
        addWarmGlow(cx - 5.6, fy + 1.0, TOWER_D / 2 + 1.05, 5.4);
        addWarmGlow(cx + 5.6, fy + 1.0, TOWER_D / 2 + 1.05, 5.4);
        addWarmGlow(cx - 5.6, fy + 1.0, -TOWER_D / 2 - 1.05, 5.4);
        addWarmGlow(cx + 5.6, fy + 1.0, -TOWER_D / 2 - 1.05, 5.4);
      }

      // Register invisible raycast hit proxy wrapping this entire residential floor band
      const floorNum = fl + 1;
      const hitMesh = new THREE.Mesh(floorHitGeo, floorHitMat);
      hitMesh.position.set(0, fy + FLOOR_H / 2, 0);
      hitMesh.userData.floorInfo = {
        tower: variant,
        towerName: variant === 'A' ? 'West Tower' : 'East Tower',
        floor: floorNum,
        totalFloors: floors,
        unitCode: `${variant}-${floorNum}01`,
        planId: variant === 'A' ? 'courtyard' : 'loft',
      } satisfies HoveredFloorInfo;
      t.add(hitMesh);
      floorHitMeshes.push(hitMesh);
    }

    // Build each tower's unique, deeply articulated upper stepped crown & rooftop core!
    if (variant === 'A') {
      buildTowerACrown(t, towerTopY);
    } else {
      buildTowerBCrown(t, towerTopY);
    }

    return t;
  }

  const towerA = buildTower(-TOWER_X_OFF, 'A');
  const towerB = buildTower(TOWER_X_OFF, 'B');
  root.add(towerA);
  root.add(towerB);

  // Central Connecting Podium Deck (aligned with Jaali level, sitting over G + P1 drive-through)
  const podium = new THREE.Group();
  podium.name = 'central-podium';

  const podiumSlab = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.9, 15.6), slabLightMat);
  podiumSlab.position.set(0, PODIUM_DECK_Y - 0.35, 0);
  podiumSlab.castShadow = true;
  podiumSlab.receiveShadow = true;
  podium.add(podiumSlab);

  for (const pz of [-7.65, 7.65]) {
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.35, 0.45), brickMat);
    fascia.position.set(0, P1_FLOOR_Y + 0.65, pz);
    podium.add(fascia);
    const upperBand = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.72, 0.48), charcoalMat);
    upperBand.position.set(0, PODIUM_DECK_Y - 0.45, pz);
    podium.add(upperBand);
  }

  const pLawn = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.16, 14.8), grassMat);
  pLawn.position.set(0, PODIUM_DECK_Y + 0.16, 0);
  pLawn.receiveShadow = true;
  podium.add(pLawn);

  // Turquoise Swimming Pool with crisp tiled coping & poolside loungers
  const poolBorder = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 7.2), slabLightMat);
  poolBorder.position.set(1.3, PODIUM_DECK_Y + 0.22, -2.6);
  poolBorder.receiveShadow = true;
  podium.add(poolBorder);

  const poolWater = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 6.4), poolMat);
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.set(1.3, PODIUM_DECK_Y + 0.38, -2.6);
  podium.add(poolWater);

  // 2 wooden poolside loungers beside pool edge
  for (const lz of [-4.2, -1.8]) {
    const lounger = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.28, 1.75), woodSlatMat);
    lounger.position.set(-2.35, PODIUM_DECK_Y + 0.38, lz);
    lounger.castShadow = true;
    podium.add(lounger);
  }

  const poolGlowLight = new THREE.PointLight(0x3adbd2, 22, 20, 1.4);
  poolGlowLight.position.set(1.3, PODIUM_DECK_Y + 1.5, -2.6);
  podium.add(poolGlowLight);

  // Sculpted White Circular Gazebo / Pavilion
  const gazebo = new THREE.Group();
  gazebo.position.set(-1.6, PODIUM_DECK_Y + 0.24, 3.2);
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
  addWarmGlow(-1.6, PODIUM_DECK_Y + 2.2, 3.2, 5.8);

  for (const px of [-2.4, 2.4]) {
    for (const pz of [-6.4, 6.4]) {
      const colGroup = new THREE.Group();
      colGroup.position.set(px, 0, pz);
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.52, 1.16), stonePlinthMat);
      base.position.y = 0.26;
      colGroup.add(base);
      const shaftH = PODIUM_DECK_Y - 0.94;
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.94, shaftH, 0.94), stiltBrickMat);
      shaft.position.y = 0.52 + shaftH / 2;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      colGroup.add(shaft);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 1.18), stonePlinthMat);
      cap.position.y = PODIUM_DECK_Y - 0.52;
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

  const apron = new THREE.Mesh(new THREE.BoxGeometry(62, 0.14, 39), asphaltMat);
  apron.position.set(0, 0.0, 2.5);
  apron.receiveShadow = true;
  root.add(apron);

  // Crisp painted parking bay stripes on East & West courtyard rows
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xc8ccd2 });
  const bayLineGeo = new THREE.PlaneGeometry(4.4, 0.12);
  bayLineGeo.rotateX(-Math.PI / 2);
  for (const rowX of [-26.2, 26.2]) {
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
    [-26.5, 19],
    [-16.5, 19],
    [-12, 25],
    [-2, 19],
    [8, 19],
    [18.5, 19],
    [28.5, 14],
    [28.5, 0],
    [28.5, -12],
    [-28.5, 14],
    [-28.5, 0],
    [-28.5, -12],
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
    [-31, 2.5, 0.45, 39],
    [31, 2.5, 0.45, 39],
    [0, -17, 62, 0.45],
    [14.5, 22, 33, 0.45],
  ] as Array<[number, number, number, number]>) {
    const cw = new THREE.Mesh(new THREE.BoxGeometry(ww, wallH, wd), slabLightMat);
    cw.position.set(wx, wallH / 2, wz);
    cw.receiveShadow = true;
    root.add(cw);
  }

  // Parked Cars under Ground stilts (centered cleanly between structural piers!) & perimeter driveways
  const carSpecs: Array<[number, number, number]> = [
    [-19.4, 5.4, 0],
    [-15.4, 5.4, 0],
    [-11.4, 5.4, 0],
    [7.4, 5.4, 0],
    [11.4, 5.4, 0],
    [19.4, 5.4, 0],
    [-26.2, 11.5, Math.PI / 2],
    [-26.2, 4.5, Math.PI / 2],
    [-26.2, -2.5, Math.PI / 2],
    [-26.2, -9.5, Math.PI / 2],
    [26.2, 12.5, -Math.PI / 2],
    [26.2, 5.5, -Math.PI / 2],
    [26.2, -1.5, -Math.PI / 2],
    [26.2, -8.5, -Math.PI / 2],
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
    floorHitMeshes,
    setHoveredFloor,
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
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.InstancedMesh ||
          obj instanceof THREE.LineSegments
        ) {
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
