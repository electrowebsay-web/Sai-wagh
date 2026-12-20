import * as THREE from 'three';
import { TowerTextureSet } from './textures';
import { buildParkedCar } from './treesAndCars';

export interface ContextBuildingsResult {
  group: THREE.Group;
  applyLighting: (mode: 'day' | 'twilight' | 'night') => void;
}

/**
 * Constructs photorealistic textured neighboring rowhouses/villas (East & West streets),
 * multi-story mid-rise apartment blocks matching both reference photographs,
 * and the rear arterial roadway with glowing night-time vehicle lights behind the podium!
 */
export function buildContextBuildings(
  textures: TowerTextureSet,
  sharedMaterials: {
    slabLightMat: THREE.MeshStandardMaterial;
    woodSlatMat: THREE.MeshStandardMaterial;
    glassRailMat: THREE.MeshPhysicalMaterial;
    windowMat: THREE.MeshStandardMaterial;
    asphaltMat: THREE.MeshStandardMaterial;
    lampBulbMat: THREE.MeshStandardMaterial;
    headlightMat: THREE.MeshStandardMaterial;
    taillightMat: THREE.MeshStandardMaterial;
  },
): ContextBuildingsResult {
  const group = new THREE.Group();
  group.name = 'surrounding-city-context';

  const {
    slabLightMat,
    woodSlatMat,
    glassRailMat,
    windowMat,
    asphaltMat,
    lampBulbMat,
    headlightMat,
    taillightMat,
  } = sharedMaterials;

  // Textured villa stucco materials with fine plaster bump maps
  const villaWarmMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.villaStuccoLight,
    bumpMap: textures.villaStuccoBump,
    bumpScale: 0.05,
    roughness: 0.86,
  });

  const villaDarkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.villaStuccoDark,
    bumpMap: textures.villaStuccoBump,
    bumpScale: 0.05,
    roughness: 0.8,
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x262930,
    roughness: 0.42,
    metalness: 0.72,
  });

  const roofCapMat = new THREE.MeshStandardMaterial({
    color: 0x62605b,
    map: textures.concreteLight,
    roughness: 0.9,
  });

  const aoMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });

  // Multi-story distant apartment facade materials (warm cream, dark cantilevered, light modern grid)
  const midriseAMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.midriseA,
    emissive: new THREE.Color(0xffd088),
    emissiveMap: textures.midriseAEmissive,
    emissiveIntensity: 0.85,
    roughness: 0.72,
    metalness: 0.08,
  });

  const midriseBMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.midriseB,
    emissive: new THREE.Color(0xffcf88),
    emissiveMap: textures.midriseBEmissive,
    emissiveIntensity: 0.9,
    roughness: 0.68,
    metalness: 0.16,
  });

  const midriseCMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.midriseC,
    emissive: new THREE.Color(0xffdca2),
    emissiveMap: textures.midriseCEmissive,
    emissiveIntensity: 0.72,
    roughness: 0.72,
    metalness: 0.08,
  });

  const solarMat = new THREE.MeshStandardMaterial({
    color: 0x1d2b44,
    roughness: 0.18,
    metalness: 0.78,
  });

  const facadeAMaterials = [
    midriseAMat,
    midriseAMat,
    roofCapMat,
    roofCapMat,
    midriseAMat,
    midriseAMat,
  ];
  const facadeBMaterials = [
    midriseBMat,
    midriseBMat,
    roofCapMat,
    roofCapMat,
    midriseBMat,
    midriseBMat,
  ];
  const facadeCMaterials = [
    midriseCMat,
    midriseCMat,
    roofCapMat,
    roofCapMat,
    midriseCMat,
    midriseCMat,
  ];

  // Helper to construct a realistic 2-story contemporary villa / rowhouse
  function buildVilla(
    x: number,
    z: number,
    facingSign: 1 | -1, // +1 faces +X (toward towers from West), -1 faces -X (from East)
    variant: 'warm' | 'dark',
    idx: number,
  ): THREE.Group {
    const v = new THREE.Group();
    v.position.set(x, 0, z);
    // Rotate so local +Z faces toward the towers
    v.rotation.y = facingSign > 0 ? Math.PI / 2 : -Math.PI / 2;

    const w = 7.4;
    const d = 10.6;
    const h = idx % 2 === 0 ? 7.4 : 8.2;
    const wallMat = variant === 'warm' ? villaWarmMat : villaDarkMat;
    const trimMat = variant === 'warm' ? slabLightMat : darkMetalMat;

    // Ground contact AO shadow
    const ao = new THREE.Mesh(new THREE.PlaneGeometry(w + 3.2, d + 3.0), aoMat);
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.03;
    v.add(ao);

    // Primary lower volume
    const gFloor = new THREE.Mesh(new THREE.BoxGeometry(w, 3.6, d), wallMat);
    gFloor.position.set(0, 1.8, 0);
    gFloor.castShadow = true;
    gFloor.receiveShadow = true;
    v.add(gFloor);

    // Recessed slightly stepped upper volume
    const uFloor = new THREE.Mesh(new THREE.BoxGeometry(w - 0.15, h - 3.6, d - 1.4), wallMat);
    uFloor.position.set(0, 3.6 + (h - 3.6) / 2, -0.5);
    uFloor.castShadow = true;
    uFloor.receiveShadow = true;
    v.add(uFloor);

    // Crisp floor slab overhang cornice & cantilevered porch hood
    const midSlab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.34, d + 0.9), trimMat);
    midSlab.position.set(0, 3.6, 0.3);
    midSlab.castShadow = true;
    v.add(midSlab);

    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.42, d - 0.8), trimMat);
    roofSlab.position.set(0, h, -0.5);
    roofSlab.castShadow = true;
    v.add(roofSlab);

    // Rooftop stepped parapet walls + roof slab inner recess
    for (const [px, pz, pw, pd] of [
      [0, d / 2 - 1.0, w, 0.32],
      [0, -d / 2 + 0.05, w, 0.32],
      [-w / 2 + 0.16, -0.45, 0.32, d - 1.1],
      [w / 2 - 0.16, -0.45, 0.32, d - 1.1],
    ]) {
      const par = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.95, pd), wallMat);
      par.position.set(px, h + 0.48, pz);
      v.add(par);
    }

    // Rooftop stairhead / service box + solar panel matching aerial shot!
    const stairHead = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 2.8), wallMat);
    stairHead.position.set(idx % 2 === 0 ? -1.4 : 1.4, h + 1.1, -2.1);
    stairHead.castShadow = true;
    v.add(stairHead);
    const stairCap = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.24, 3.1), trimMat);
    stairCap.position.set(idx % 2 === 0 ? -1.4 : 1.4, h + 2.22, -2.1);
    v.add(stairCap);

    const solar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 1.8), solarMat);
    solar.position.set(idx % 2 === 0 ? 1.5 : -1.5, h + 0.55, -1.8);
    solar.rotation.x = 0.28;
    v.add(solar);

    // Upper front balcony glass railing + lit sliding glass doors
    const uWin = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.55), windowMat);
    uWin.position.set(0, 5.15, d / 2 - 1.15);
    v.add(uWin);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 0.88, 0.08), glassRailMat);
    rail.position.set(0, 4.22, d / 2 + 0.55);
    v.add(rail);
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(w - 0.55, 0.08, 0.12), darkMetalMat);
    railTop.position.set(0, 4.66, d / 2 + 0.55);
    v.add(railTop);

    // Ground floor wide living room window + dark entry door + wood slat privacy accent
    const gWin = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), windowMat);
    gWin.position.set(-1.3, 1.55, d / 2 + 0.04);
    v.add(gWin);

    const gDoor = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.5, 0.12), darkMetalMat);
    gDoor.position.set(1.85, 1.25, d / 2 + 0.02);
    v.add(gDoor);

    const slatScreen = new THREE.Mesh(new THREE.BoxGeometry(1.35, h - 3.8, 0.22), woodSlatMat);
    slatScreen.position.set(variant === 'dark' ? 2.45 : -2.45, 3.6 + (h - 3.6) / 2, d / 2 - 0.1);
    v.add(slatScreen);

    // Side elevation windows so villas look rich from Hero, Side, AND Aerial!
    for (const sx of [-1, 1]) {
      for (const sz of [-1.8, 1.6]) {
        const sWin = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.5), windowMat);
        sWin.position.set(sx * (w / 2 + 0.04), 5.3, sz - 0.4);
        sWin.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
        v.add(sWin);
      }
      const gSideWin = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.6), windowMat);
      gSideWin.position.set(sx * (w / 2 + 0.04), 1.7, 0.6);
      gSideWin.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      v.add(gSideWin);
    }

    // Modern cantilevered pergola frame on dark East villas (matches night photo right edge!)
    if (variant === 'dark') {
      const pergTop = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.3, 2.4), darkMetalMat);
      pergTop.position.set(0, h - 0.12, d / 2 - 0.2);
      v.add(pergTop);
      for (const px of [-w / 2 + 0.3, w / 2 - 0.3]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, h - 3.6, 0.32), darkMetalMat);
        post.position.set(px, 3.6 + (h - 3.6) / 2, d / 2 + 0.62);
        v.add(post);
      }
    }

    // Warm porch wall sconce glow dot
    const porchBulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), lampBulbMat);
    porchBulb.position.set(1.85, 2.75, d / 2 + 0.18);
    v.add(porchBulb);

    // Front low compound wall enclosing villa courtyard
    const fWall = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 1.4, 0.32), wallMat);
    fWall.position.set(0, 0.7, d / 2 + 2.1);
    v.add(fWall);

    return v;
  }

  // West rowhouses (6 warm sand-beige villas matching aerial photo left side!)
  for (let i = 0; i < 6; i++) {
    const z = -12 + i * 9.0;
    group.add(buildVilla(-50.0, z, 1, 'warm', i));
  }

  // East rowhouses (6 modern dark grey villas matching aerial & twilight photos right side!)
  for (let i = 0; i < 6; i++) {
    const z = -12 + i * 9.0;
    group.add(buildVilla(50.0, z, -1, 'dark', i));
  }

  // Small street lanes right beside East & West rowhouses
  for (const sx of [-40.5, 40.5]) {
    const lane = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, 64), asphaltMat);
    lane.position.set(sx, -0.02, 11);
    lane.receiveShadow = true;
    group.add(lane);
  }

  // Helper to construct a realistic distant mid-rise apartment block with roof crown & penthouses
  function buildMidrise(
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    style: 'A' | 'B' | 'C',
    yaw = 0,
  ): THREE.Group {
    const m = new THREE.Group();
    m.position.set(x, 0, z);
    m.rotation.y = yaw;

    const mats =
      style === 'A' ? facadeAMaterials : style === 'B' ? facadeBMaterials : facadeCMaterials;
    const parMat = style === 'A' ? villaWarmMat : style === 'B' ? villaDarkMat : slabLightMat;

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    m.add(body);

    // Rooftop stepped concrete parapet & lift core crown
    const pThick = 0.65;
    const pH = 1.45;
    for (const [px, pz, pw, pd] of [
      [0, d / 2 - pThick / 2, w + 0.3, pThick],
      [0, -d / 2 + pThick / 2, w + 0.3, pThick],
      [-w / 2 + pThick / 2, 0, pThick, d + 0.3],
      [w / 2 - pThick / 2, 0, pThick, d + 0.3],
    ]) {
      const pwMesh = new THREE.Mesh(new THREE.BoxGeometry(pw, pH, pd), parMat);
      pwMesh.position.set(px, h + pH / 2, pz);
      m.add(pwMesh);
    }

    const core = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.38, 2.8, d * 0.42),
      parMat,
    );
    core.position.set(0, h + 1.4, 0);
    m.add(core);

    // Ground contact shadow
    const ao = new THREE.Mesh(new THREE.PlaneGeometry(w + 6, d + 6), aoMat);
    ao.rotation.x = -Math.PI / 2;
    ao.position.y = 0.03;
    m.add(ao);

    // Subtle rooftop aviation/accent lights visible in Twilight/Night
    const beaconMat = new THREE.MeshStandardMaterial({
      color: 0xffd89c,
      emissive: new THREE.Color(0xffb454),
      emissiveIntensity: 1.6,
    });
    for (const bx of [-w * 0.42, w * 0.42]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.26, 6, 6), beaconMat);
      b.position.set(bx, h + 1.8, d * 0.42);
      m.add(b);
    }

    return m;
  }

  // Surrounding Mid-Rise Apartment Towers matching exact placements in Aerial & Twilight photos!
  const midriseSpecs: Array<[number, number, number, number, number, 'A' | 'B' | 'C', number?]> = [
    // Far North flank towers (keep central Hero camera corridor wide open!)
    [-74, -56, 20, 32, 16, 'A', 0.08],
    [-48, -72, 18, 26, 15, 'C', -0.05],
    [48, -70, 19, 30, 15, 'A', -0.06],
    [74, -52, 22, 34, 16, 'B', 0.1],
    [92, -30, 18, 25, 14, 'C', -0.12],
    // Side flanking horizon blocks
    [-82, -22, 18, 22, 16, 'C', 0.0],
    [82, -12, 19, 28, 16, 'B', 0.04],
    // South / Rear skyline visible behind the towers in Hero & across top of Aerial!
    [-66, 60, 22, 34, 16, 'A', 0.12],
    [-58, 36, 16, 16, 15, 'C', 0.0],
    [60, 56, 20, 26, 16, 'B', -0.08],
    [82, 46, 16, 22, 14, 'A', 0.0],
    [-22, 82, 26, 26, 16, 'A', 0.0],
    [24, 84, 22, 32, 16, 'B', 0.04],
    [-46, 86, 20, 28, 15, 'C', -0.05],
    [52, 88, 24, 30, 16, 'C', 0.06],
    [0, 96, 28, 24, 16, 'B', 0.0],
  ];
  for (const [mx, mz, mw, mh, md, style, yaw] of midriseSpecs) {
    group.add(buildMidrise(mx, mz, mw, mh, md, style, yaw));
  }

  // Rear Arterial Roadway cutting behind the Twin Towers gap (matches the glowing road in Twilight photo!)
  const rearRoad = new THREE.Mesh(new THREE.BoxGeometry(220, 0.1, 10.5), asphaltMat);
  rearRoad.position.set(0, 0.01, -33.5);
  rearRoad.receiveShadow = true;
  group.add(rearRoad);

  // Subtle dashed center road stripes
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xc2c6cc });
  const stripeGeo = new THREE.PlaneGeometry(3.8, 0.24);
  stripeGeo.rotateX(-Math.PI / 2);
  for (let rx = -96; rx <= 96; rx += 9) {
    const st = new THREE.Mesh(stripeGeo, stripeMat);
    st.position.set(rx, 0.07, -33.5);
    group.add(st);
  }

  // Passing cars on rear highway (one right between the two towers just like the night reference photo!)
  group.add(buildParkedCar(-2.2, 0.06, -31.8, Math.PI / 2, 0xeaecef, headlightMat, taillightMat, textures));
  group.add(buildParkedCar(26.0, 0.06, -35.2, -Math.PI / 2, 0x2c323c, headlightMat, taillightMat, textures));
  group.add(buildParkedCar(-34.0, 0.06, -31.8, Math.PI / 2, 0xb8bec6, headlightMat, taillightMat, textures));

  // Streetlamps along rear arterial road
  const roadLampPostMat = darkMetalMat;
  for (let lx = -72; lx <= 72; lx += 24) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 6.2, 6), roadLampPostMat);
    post.position.set(lx, 3.1, -28.0);
    group.add(post);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), lampBulbMat);
    bulb.position.set(lx, 6.3, -28.0);
    group.add(bulb);
  }

  function applyLighting(mode: 'day' | 'twilight' | 'night') {
    if (mode === 'day') {
      midriseAMat.emissiveIntensity = 0.0;
      midriseBMat.emissiveIntensity = 0.0;
      midriseCMat.emissiveIntensity = 0.0;
      aoMat.opacity = 0.36;
    } else if (mode === 'night') {
      midriseAMat.emissiveIntensity = 1.25;
      midriseBMat.emissiveIntensity = 1.35;
      midriseCMat.emissiveIntensity = 1.05;
      aoMat.opacity = 0.62;
    } else {
      midriseAMat.emissiveIntensity = 0.82;
      midriseBMat.emissiveIntensity = 0.9;
      midriseCMat.emissiveIntensity = 0.72;
      aoMat.opacity = 0.5;
    }
  }

  applyLighting('twilight');
  return { group, applyLighting };
}
