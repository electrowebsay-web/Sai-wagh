import * as THREE from 'three';
import { StudioMaterials } from './materials';
import { ProceduralTextureSet } from './textures';
import { FurnitureDef } from './types';

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

function addCyl(
  parent: THREE.Object3D,
  rTop: number,
  rBot: number,
  h: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  seg = 20,
  castShadow = true,
): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(rTop, rBot, h, seg);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildSectionalSofa(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  // Main base plinth + legs
  addBox(g, 2.75, 0.14, 0.92, 0, 0.17, 0, m.walnut);
  // Chaise base extending forward on right side
  addBox(g, 0.95, 0.14, 0.85, 0.9, 0.17, 0.88, m.walnut);
  const legOffsets: Array<[number, number]> = [
    [-1.28, -0.36],
    [0.0, -0.36],
    [1.28, -0.36],
    [-1.28, 0.36],
    [0.48, 1.2],
    [1.28, 1.2],
  ];
  for (const [lx, lz] of legOffsets) {
    addCyl(g, 0.025, 0.018, 0.1, lx, 0.05, lz, m.matteBlack, 10);
  }
  // 3 Seat cushions
  addBox(g, 0.84, 0.17, 0.78, -0.84, 0.325, 0.04, m.boucle);
  addBox(g, 0.84, 0.17, 0.78, 0.01, 0.325, 0.04, m.boucle);
  addBox(g, 0.88, 0.17, 1.62, 0.89, 0.325, 0.46, m.boucle);
  // Back frame + pillows
  addBox(g, 2.78, 0.48, 0.18, 0, 0.48, -0.4, m.boucle);
  addBox(g, 0.18, 0.38, 0.96, -1.31, 0.43, 0.0, m.boucle);
  addBox(g, 0.18, 0.38, 0.96, 1.31, 0.43, 0.0, m.boucle);
  // Back cushions
  for (const bx of [-0.84, 0.0, 0.86]) {
    const c = addBox(g, 0.78, 0.34, 0.14, bx, 0.56, -0.25, m.linenLight);
    c.rotation.x = -0.14;
  }
  // Accent throw pillows (forest velvet, cognac leather & terracotta linen)
  const p1 = addBox(g, 0.36, 0.32, 0.11, -1.04, 0.52, -0.02, m.velvetForest);
  p1.rotation.set(-0.22, 0.46, 0.08);
  const p2 = addBox(g, 0.32, 0.28, 0.1, 1.02, 0.52, 0.08, m.leatherCognac);
  p2.rotation.set(-0.18, -0.5, -0.06);
  const p3 = addBox(g, 0.3, 0.24, 0.09, -0.35, 0.5, -0.06, m.accentTerracotta);
  p3.rotation.set(-0.25, 0.15, -0.04);
  return g;
}

function buildSofa3Seat(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  addBox(g, 2.35, 0.12, 0.9, 0, 0.16, 0, m.walnut);
  for (const [lx, lz] of [
    [-1.08, -0.36],
    [1.08, -0.36],
    [-1.08, 0.36],
    [1.08, 0.36],
  ]) {
    addCyl(g, 0.024, 0.017, 0.1, lx, 0.05, lz, m.matteBlack, 10);
  }
  for (const sx of [-0.71, 0, 0.71]) {
    addBox(g, 0.69, 0.16, 0.76, sx, 0.3, 0.04, m.boucle);
    const bc = addBox(g, 0.66, 0.34, 0.14, sx, 0.54, -0.26, m.linenLight);
    bc.rotation.x = -0.14;
  }
  addBox(g, 2.35, 0.46, 0.16, 0, 0.46, -0.38, m.boucle);
  addBox(g, 0.16, 0.36, 0.9, -1.1, 0.4, 0, m.boucle);
  addBox(g, 0.16, 0.36, 0.9, 1.1, 0.4, 0, m.boucle);
  const p = addBox(g, 0.34, 0.28, 0.09, -0.82, 0.51, -0.02, m.velvetForest);
  p.rotation.set(-0.2, 0.42, 0.08);
  const p2 = addBox(g, 0.3, 0.26, 0.09, 0.84, 0.5, -0.02, m.leatherCognac);
  p2.rotation.set(-0.2, -0.44, -0.06);
  return g;
}

function buildArmchair(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  for (const [lx, lz] of [
    [-0.31, -0.28],
    [0.31, -0.28],
    [-0.31, 0.28],
    [0.31, 0.28],
  ]) {
    addCyl(g, 0.022, 0.016, 0.26, lx, 0.13, lz, m.walnut, 10);
  }
  addBox(g, 0.72, 0.06, 0.68, 0, 0.27, 0, m.walnut);
  addBox(g, 0.64, 0.13, 0.62, 0, 0.36, 0.02, m.leatherCognac);
  const back = addBox(g, 0.64, 0.38, 0.12, 0, 0.56, -0.24, m.leatherCognac);
  back.rotation.x = -0.16;
  addBox(g, 0.06, 0.05, 0.64, -0.33, 0.5, 0.0, m.walnut);
  addBox(g, 0.06, 0.05, 0.64, 0.33, 0.5, 0.0, m.walnut);
  return g;
}

function buildCoffeeTable(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  // Dual sculptural travertine plinths
  addCyl(g, 0.18, 0.2, 0.3, -0.34, 0.15, 0, m.linenLight, 18);
  addCyl(g, 0.18, 0.2, 0.3, 0.34, 0.15, 0, m.linenLight, 18);
  // Thin oak slab top
  addBox(g, 1.24, 0.055, 0.68, 0, 0.328, 0, m.oak);
  // Coffee table book stack + ceramic vessel
  addBox(g, 0.24, 0.032, 0.18, -0.22, 0.371, 0.04, m.accentSage);
  addBox(g, 0.2, 0.026, 0.15, -0.21, 0.4, 0.04, m.linenLight);
  addCyl(g, 0.045, 0.075, 0.14, 0.28, 0.425, -0.05, m.ceramicWhite, 16);
  return g;
}

function buildSideTable(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  addCyl(g, 0.21, 0.23, 0.03, 0, 0.015, 0, m.matteBlack, 18);
  addCyl(g, 0.035, 0.035, 0.42, 0, 0.225, 0, m.matteBlack, 12);
  addCyl(g, 0.26, 0.26, 0.032, 0, 0.45, 0, m.marble, 20);
  return g;
}

function buildTvConsole(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  // Walnut credenza body with crisp drawer reveal seams & brass pulls
  addBox(g, 2.25, 0.42, 0.44, 0, 0.34, 0, m.walnut);
  for (const dx of [-0.56, 0.56]) {
    addBox(g, 0.014, 0.38, 0.016, dx, 0.34, 0.222, m.matteBlack, false, false);
  }
  for (const px of [-0.84, 0, 0.84]) {
    addBox(g, 0.18, 0.018, 0.024, px, 0.42, 0.23, m.brass, false, false);
  }
  for (const lx of [-0.96, -0.32, 0.32, 0.96]) {
    addCyl(g, 0.018, 0.014, 0.13, lx, 0.065, -0.14, m.brass, 10);
    addCyl(g, 0.018, 0.014, 0.13, lx, 0.065, 0.14, m.brass, 10);
  }
  // Calacatta Gold marble top inlay
  addBox(g, 2.28, 0.028, 0.46, 0, 0.564, 0, m.marble);
  // Slim matte black soundbar centered beneath TV
  addBox(g, 0.92, 0.058, 0.095, 0, 0.606, 0.09, m.matteBlack);
  // Wide OLED TV resting on low stand with rich sunset screen texture
  addBox(g, 0.58, 0.022, 0.18, 0, 0.59, -0.04, m.matteBlack);
  addBox(g, 0.06, 0.18, 0.032, 0, 0.68, -0.05, m.matteBlack);
  addBox(g, 1.56, 0.89, 0.036, 0, 1.14, -0.05, m.matteBlack);
  // Textured OLED screen inset
  addBox(g, 1.49, 0.82, 0.012, 0, 1.14, -0.027, m.tvScreen, false, false);
  // Decorative speckled ceramic vase & accent bowl
  addCyl(g, 0.045, 0.072, 0.24, -0.9, 0.695, 0.04, m.accentTerracotta, 16);
  addCyl(g, 0.09, 0.05, 0.065, 0.88, 0.61, 0.05, m.ceramicWhite, 16);
  return g;
}

function buildDiningChair(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  for (const [lx, lz] of [
    [-0.19, -0.18],
    [0.19, -0.18],
    [-0.19, 0.18],
    [0.19, 0.18],
  ]) {
    addCyl(g, 0.018, 0.014, 0.44, lx, 0.22, lz, m.walnut, 8);
  }
  addBox(g, 0.44, 0.058, 0.42, 0, 0.465, 0, m.leatherCognac);
  const back = addBox(g, 0.42, 0.28, 0.05, 0, 0.69, -0.18, m.walnut);
  back.rotation.x = -0.12;
  addCyl(g, 0.015, 0.015, 0.24, -0.18, 0.58, -0.17, m.walnut, 8);
  addCyl(g, 0.015, 0.015, 0.24, 0.18, 0.58, -0.17, m.walnut, 8);
  return g;
}

function buildDiningTable(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  // Table top
  addBox(g, 2.24, 0.065, 1.0, 0, 0.74, 0, m.oak);
  // Sculptural T-trestle legs
  addBox(g, 0.1, 0.71, 0.72, -0.78, 0.355, 0, m.walnut);
  addBox(g, 0.1, 0.71, 0.72, 0.78, 0.355, 0, m.walnut);
  addBox(g, 1.56, 0.07, 0.09, 0, 0.22, 0, m.walnut);
  // Centerpiece bowl
  addCyl(g, 0.17, 0.1, 0.09, 0, 0.818, 0, m.ceramicWhite, 18);
  // 6 dining chairs tucked naturally
  for (const cx of [-0.66, 0, 0.66]) {
    const chN = buildDiningChair(m);
    chN.position.set(cx, 0, -0.58);
    g.add(chN);
    const chS = buildDiningChair(m);
    chS.position.set(cx, 0, 0.58);
    chS.rotation.y = Math.PI;
    g.add(chS);
  }
  return g;
}

function buildBarStool(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  for (const [lx, lz] of [
    [-0.14, -0.14],
    [0.14, -0.14],
    [-0.14, 0.14],
    [0.14, 0.14],
  ]) {
    addCyl(g, 0.015, 0.012, 0.63, lx, 0.315, lz, m.matteBlack, 8);
  }
  addCyl(g, 0.17, 0.16, 0.055, 0, 0.66, 0, m.linenWarm, 18);
  addBox(g, 0.28, 0.018, 0.018, 0, 0.22, 0.13, m.brass);
  return g;
}

function buildKitchenIsland(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  // Walnut fluted cabinet base (offset to leave overhang on west/front)
  addBox(g, 2.38, 0.86, 0.72, 0, 0.43, 0.12, m.walnut);
  // Recessed kickplate
  addBox(g, 2.32, 0.09, 0.66, 0, 0.045, 0.12, m.matteBlack);
  // Dramatic waterfall Calacatta marble top + left/right waterfall ends
  addBox(g, 2.6, 0.06, 1.02, 0, 0.89, 0, m.marble);
  addBox(g, 0.065, 0.92, 1.02, -1.27, 0.46, 0, m.marble);
  addBox(g, 0.065, 0.92, 1.02, 1.27, 0.46, 0, m.marble);
  // Inset undermount sink + brass gooseneck faucet
  addBox(g, 0.62, 0.02, 0.42, -0.25, 0.916, 0.12, m.matteBlack, false, false);
  addCyl(g, 0.016, 0.018, 0.24, -0.25, 1.04, 0.34, m.brass, 10);
  addBox(g, 0.022, 0.022, 0.16, -0.25, 1.15, 0.27, m.brass);
  // Fruit bowl
  addCyl(g, 0.14, 0.09, 0.075, 0.68, 0.955, 0.05, m.ceramicWhite, 16);
  // 3 bar stools tucked under overhang
  for (const sx of [-0.76, 0, 0.76]) {
    const stool = buildBarStool(m);
    stool.position.set(sx, 0, -0.46);
    g.add(stool);
  }
  return g;
}

function buildKitchenCounter(m: StudioMaterials, width = 2.8, depth = 0.64): THREE.Group {
  const g = new THREE.Group();
  // Kickplate + lower cabinet run
  addBox(g, width - 0.04, 0.09, depth - 0.08, 0, 0.045, 0.02, m.matteBlack);
  addBox(g, width, 0.78, depth, 0, 0.48, 0, m.linenLight);
  // Countertop
  addBox(g, width + 0.02, 0.05, depth + 0.03, 0, 0.895, 0.01, m.marble);
  // Induction cooktop plate
  addBox(g, 0.72, 0.014, 0.48, 0, 0.925, 0.02, m.matteBlack, false, false);
  // Upper backsplash slab
  addBox(g, width, 0.56, 0.025, 0, 1.2, -depth / 2 + 0.015, m.marble, false, true);
  // Floating upper cabinets
  addBox(g, width, 0.72, 0.36, 0, 1.84, -depth / 2 + 0.18, m.walnut);
  return g;
}

function buildFridge(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  addBox(g, 0.92, 2.02, 0.72, 0, 1.01, 0, m.frameDark);
  // Subtle door seam & brass handles
  addBox(g, 0.014, 0.62, 0.03, -0.05, 1.25, 0.375, m.brass);
  addBox(g, 0.014, 0.62, 0.03, 0.05, 1.25, 0.375, m.brass);
  addBox(g, 0.9, 0.015, 0.015, 0, 0.72, 0.365, m.matteBlack);
  return g;
}

function buildBedQueen(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  // Low walnut platform base
  addBox(g, 1.82, 0.22, 2.18, 0, 0.15, 0, m.walnut);
  for (const [lx, lz] of [
    [-0.82, -0.96],
    [0.82, -0.96],
    [-0.82, 0.96],
    [0.82, 0.96],
  ]) {
    addCyl(g, 0.024, 0.02, 0.05, lx, 0.025, lz, m.matteBlack, 8);
  }
  // Upholstered headboard
  addBox(g, 2.08, 1.08, 0.12, 0, 0.56, -1.04, m.linenWarm);
  addBox(g, 2.02, 0.06, 0.13, 0, 1.1, -1.04, m.walnut);
  // Mattress
  addBox(g, 1.66, 0.24, 2.02, 0, 0.38, 0.02, m.linenLight);
  // Layered duvet fold
  addBox(g, 1.72, 0.14, 1.36, 0, 0.48, 0.38, m.boucle);
  // Throw blanket accent near foot
  addBox(g, 1.74, 0.155, 0.46, 0, 0.485, 0.72, m.velvetForest);
  // 4 layered pillows
  for (const px of [-0.42, 0.42]) {
    const bp = addBox(g, 0.68, 0.18, 0.36, px, 0.58, -0.74, m.linenLight);
    bp.rotation.x = 0.24;
    const fp = addBox(g, 0.56, 0.15, 0.26, px, 0.6, -0.49, m.leatherCognac);
    fp.rotation.x = 0.32;
  }
  return g;
}

function buildDaybed(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  addBox(g, 2.02, 0.18, 1.02, 0, 0.22, 0, m.oak);
  for (const [lx, lz] of [
    [-0.92, -0.42],
    [0.92, -0.42],
    [-0.92, 0.42],
    [0.92, 0.42],
  ]) {
    addCyl(g, 0.024, 0.018, 0.14, lx, 0.07, lz, m.oak, 8);
  }
  addBox(g, 1.96, 0.2, 0.96, 0, 0.4, 0, m.linenLight);
  addBox(g, 2.02, 0.34, 0.12, 0, 0.48, -0.45, m.linenWarm);
  addBox(g, 0.12, 0.26, 0.96, -0.95, 0.44, 0, m.linenWarm);
  const b = addBox(g, 0.42, 0.26, 0.18, -0.68, 0.58, -0.25, m.accentSage);
  b.rotation.y = 0.35;
  addBox(g, 0.72, 0.04, 0.98, 0.55, 0.515, 0, m.accentTerracotta);
  return g;
}

function buildNightstand(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  addBox(g, 0.52, 0.34, 0.44, 0, 0.3, 0, m.walnut);
  for (const [lx, lz] of [
    [-0.2, -0.16],
    [0.2, -0.16],
    [-0.2, 0.16],
    [0.2, 0.16],
  ]) {
    addCyl(g, 0.015, 0.012, 0.13, lx, 0.065, lz, m.matteBlack, 8);
  }
  addBox(g, 0.12, 0.018, 0.022, 0, 0.36, 0.228, m.brass);
  // Warm bedside table lamp
  addCyl(g, 0.055, 0.075, 0.16, 0, 0.55, -0.02, m.ceramicWhite, 16);
  addCyl(g, 0.11, 0.13, 0.16, 0, 0.7, -0.02, m.lampGlow, 18, false);
  return g;
}

function buildWardrobe(m: StudioMaterials, width = 2.2, depth = 0.58): THREE.Group {
  const g = new THREE.Group();
  addBox(g, width, 2.28, depth, 0, 1.14, 0, m.linenLight);
  addBox(g, width + 0.04, 0.06, depth + 0.04, 0, 2.29, 0, m.walnut);
  // Subtle recessed sliding panel division & bronze pulls
  const doors = width > 1.6 ? 3 : 2;
  const dw = width / doors;
  for (let i = 1; i < doors; i++) {
    addBox(g, 0.018, 2.18, 0.02, -width / 2 + i * dw, 1.12, depth / 2 + 0.008, m.walnut);
  }
  for (let i = 0; i < doors; i++) {
    addBox(g, 0.02, 0.36, 0.025, -width / 2 + i * dw + dw * 0.18, 1.1, depth / 2 + 0.022, m.brass);
  }
  return g;
}

function buildBedBench(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  addBox(g, 1.24, 0.14, 0.42, 0, 0.39, 0, m.boucle);
  addBox(g, 1.28, 0.045, 0.44, 0, 0.3, 0, m.walnut);
  for (const [lx, lz] of [
    [-0.56, -0.16],
    [0.56, -0.16],
    [-0.56, 0.16],
    [0.56, 0.16],
  ]) {
    addCyl(g, 0.02, 0.016, 0.28, lx, 0.14, lz, m.walnut, 8);
  }
  return g;
}

function buildDeskSet(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  // Desk top + drawer pedestal + slim steel legs
  addBox(g, 1.48, 0.045, 0.68, 0, 0.74, 0, m.oak);
  addBox(g, 0.36, 0.68, 0.62, 0.52, 0.34, 0, m.walnut);
  addCyl(g, 0.02, 0.016, 0.72, -0.66, 0.36, -0.26, m.matteBlack, 8);
  addCyl(g, 0.02, 0.016, 0.72, -0.66, 0.36, 0.26, m.matteBlack, 8);
  // Minimalist monitor displaying crisp CAD blueprint texture & brass desk lamp
  addBox(g, 0.18, 0.016, 0.14, -0.1, 0.77, -0.14, m.matteBlack);
  addBox(g, 0.03, 0.18, 0.03, -0.1, 0.86, -0.16, m.matteBlack);
  addBox(g, 0.64, 0.38, 0.024, -0.1, 1.04, -0.15, m.matteBlack);
  addBox(g, 0.59, 0.33, 0.01, -0.1, 1.04, -0.135, m.monitorScreen, false, false);
  addCyl(g, 0.06, 0.06, 0.02, 0.52, 0.77, -0.16, m.brass, 14);
  addCyl(g, 0.01, 0.01, 0.36, 0.52, 0.95, -0.16, m.brass, 8);
  addCyl(g, 0.08, 0.03, 0.12, 0.45, 1.12, -0.14, m.brass, 14);
  // Desk chair pulled back slightly
  const chair = buildDiningChair(m);
  chair.position.set(-0.1, 0, 0.6);
  chair.rotation.y = Math.PI + 0.14;
  g.add(chair);
  return g;
}

function buildBookshelf(m: StudioMaterials, width = 1.4, depth = 0.36): THREE.Group {
  const g = new THREE.Group();
  const h = 1.92;
  addBox(g, 0.035, h, depth, -width / 2 + 0.018, h / 2, 0, m.walnut);
  addBox(g, 0.035, h, depth, width / 2 - 0.018, h / 2, 0, m.walnut);
  const shelves = 5;
  for (let i = 0; i < shelves; i++) {
    const sy = 0.08 + i * ((h - 0.12) / (shelves - 1));
    addBox(g, width, 0.03, depth, 0, sy, 0, m.oak);
    if (i < shelves - 1 && i > 0) {
      // Decorative books & vessel
      addBox(g, 0.24, 0.24, 0.18, -width * 0.22 + (i % 2) * 0.25, sy + 0.135, 0, m.accentSage);
      addBox(g, 0.14, 0.21, 0.18, -width * 0.22 + 0.22 + (i % 2) * 0.25, sy + 0.12, 0, m.linenLight);
      addCyl(g, 0.045, 0.06, 0.15, width * 0.25 - (i % 2) * 0.15, sy + 0.09, 0, m.accentTerracotta, 12);
    }
  }
  return g;
}

function buildBathtub(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  // Sculpted rounded oval freestanding tub via Lathe / Capsule + flat rim
  const outer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.35, 0.56, 28),
    m.ceramicWhite,
  );
  outer.scale.set(1.0, 1.0, 1.92);
  outer.position.y = 0.28;
  outer.castShadow = true;
  outer.receiveShadow = true;
  g.add(outer);

  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.35, 0.02, 24),
    m.glass,
  );
  water.scale.set(1.0, 1.0, 1.84);
  water.position.y = 0.52;
  g.add(water);

  // Floor-mounted brass filler faucet
  addCyl(g, 0.018, 0.024, 0.78, 0.48, 0.39, 0, m.brass, 10);
  addBox(g, 0.2, 0.024, 0.024, 0.39, 0.77, 0, m.brass);
  return g;
}

function buildShowerEnclosure(m: StudioMaterials, width = 1.2, depth = 1.4): THREE.Group {
  const g = new THREE.Group();
  // Low stone shower pan
  addBox(g, width, 0.06, depth, 0, 0.03, 0, m.marble, false, true);
  // Linear brass drain strip
  addBox(g, width * 0.65, 0.008, 0.06, 0, 0.062, -depth * 0.34, m.brass, false, false);
  // Frameless glass divider panel on front/side
  addBox(g, width * 0.68, 2.08, 0.022, -width * 0.16, 1.07, depth / 2 - 0.02, m.glass, false, false);
  addBox(g, 0.025, 2.08, depth, -width / 2 + 0.02, 1.07, 0, m.glass, false, false);
  // Anodized top bar
  addBox(g, width * 0.7, 0.03, 0.035, -width * 0.15, 2.11, depth / 2 - 0.02, m.frameDark, false, false);
  // Rainfall showerhead arm
  addCyl(g, 0.016, 0.016, 0.36, 0, 2.0, -depth / 2 + 0.18, m.brass, 10).rotation.x = Math.PI / 2;
  addCyl(g, 0.14, 0.14, 0.02, 0, 1.98, -depth / 2 + 0.36, m.brass, 18);
  return g;
}

function buildVanity(m: StudioMaterials, isDouble = false): THREE.Group {
  const g = new THREE.Group();
  const w = isDouble ? 1.65 : 0.96;
  addBox(g, w, 0.54, 0.52, 0, 0.58, 0, m.walnut);
  addBox(g, w + 0.02, 0.045, 0.54, 0, 0.87, 0, m.marble);
  const basins = isDouble ? [-0.42, 0.42] : [0];
  for (const bx of basins) {
    addCyl(g, 0.18, 0.14, 0.1, bx, 0.94, 0.02, m.ceramicWhite, 20);
    addCyl(g, 0.014, 0.016, 0.2, bx, 0.99, -0.18, m.brass, 10);
    addBox(g, 0.02, 0.02, 0.13, bx, 1.08, -0.12, m.brass);
  }
  // Wall mirror with slim dark frame
  addBox(g, w - 0.08, 0.82, 0.026, 0, 1.56, -0.24, m.frameDark, false, false);
  addBox(g, w - 0.13, 0.77, 0.012, 0, 1.56, -0.224, m.chrome, false, false);
  return g;
}

function buildToilet(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  // Concealed cistern block + sculpted bowl + seat
  addBox(g, 0.42, 0.78, 0.2, 0, 0.39, -0.22, m.ceramicWhite);
  addBox(g, 0.18, 0.1, 0.015, 0, 0.65, -0.115, m.brass, false, false);
  const bowl = addCyl(g, 0.19, 0.14, 0.38, 0, 0.22, 0.06, m.ceramicWhite, 18);
  bowl.scale.set(1.0, 1.0, 1.3);
  const lid = addCyl(g, 0.195, 0.195, 0.032, 0, 0.42, 0.06, m.ceramicWhite, 18);
  lid.scale.set(1.0, 1.0, 1.3);
  return g;
}

function buildPlant(m: StudioMaterials, tall: boolean): THREE.Group {
  const g = new THREE.Group();
  const potH = tall ? 0.42 : 0.28;
  const potR = tall ? 0.22 : 0.17;
  addCyl(g, potR, potR * 0.76, potH, 0, potH / 2, 0, m.accentTerracotta, 18);
  addCyl(g, potR * 0.88, potR * 0.88, 0.02, 0, potH - 0.02, 0, m.soil, 16, false);

  const trunkH = tall ? 0.92 : 0.38;
  addCyl(g, 0.022, 0.032, trunkH, 0, potH + trunkH / 2 - 0.04, 0, m.walnut, 10);

  // Layered sculptural canopy clusters (not a single sphere!)
  const clusters: Array<[number, number, number, number]> = tall
    ? [
        [0, potH + trunkH + 0.12, 0, 0.24],
        [0.16, potH + trunkH + 0.02, 0.08, 0.18],
        [-0.14, potH + trunkH + 0.06, -0.1, 0.19],
        [0.06, potH + trunkH - 0.14, -0.14, 0.16],
        [-0.12, potH + trunkH + 0.22, 0.1, 0.15],
        [0.12, potH + trunkH + 0.26, -0.04, 0.13],
      ]
    : [
        [0, potH + trunkH + 0.02, 0, 0.19],
        [0.11, potH + trunkH - 0.04, 0.08, 0.14],
        [-0.11, potH + trunkH - 0.02, -0.07, 0.15],
        [0.04, potH + trunkH + 0.12, -0.06, 0.12],
      ];

  clusters.forEach(([cx, cy, cz, r], i) => {
    const geo = new THREE.IcosahedronGeometry(r, 1);
    const mesh = new THREE.Mesh(geo, i % 2 === 0 ? m.foliageDark : m.foliageMid);
    mesh.position.set(cx, cy, cz);
    mesh.scale.set(1.05, 0.78, 1.0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
  });
  return g;
}

function buildPlanterBox(m: StudioMaterials, width = 1.6, depth = 0.52): THREE.Group {
  const g = new THREE.Group();
  addBox(g, width, 0.44, depth, 0, 0.22, 0, m.slabEdge);
  addBox(g, width - 0.08, 0.04, depth - 0.08, 0, 0.43, 0, m.soil, false, true);
  const count = Math.max(2, Math.round(width / 0.48));
  for (let i = 0; i < count; i++) {
    const px = -width / 2 + 0.28 + (i / Math.max(1, count - 1)) * (width - 0.56);
    const r = 0.18 + (i % 2) * 0.05;
    const bush = new THREE.Mesh(
      new THREE.IcosahedronGeometry(r, 1),
      i % 2 === 0 ? m.foliageDark : m.foliageMid,
    );
    bush.position.set(px, 0.58 + (i % 2) * 0.06, ((i % 3) - 1) * 0.04);
    bush.scale.set(1.1, 0.85, 0.9);
    bush.castShadow = true;
    g.add(bush);
  }
  return g;
}

function buildPatioLounger(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  addBox(g, 0.72, 0.06, 1.92, 0, 0.26, 0, m.oak);
  for (const [lx, lz] of [
    [-0.31, -0.78],
    [0.31, -0.78],
    [-0.31, 0.78],
    [0.31, 0.78],
  ]) {
    addBox(g, 0.05, 0.23, 0.05, lx, 0.115, lz, m.matteBlack);
  }
  addBox(g, 0.66, 0.09, 1.24, 0, 0.335, 0.3, m.linenLight);
  const back = addBox(g, 0.66, 0.09, 0.66, 0, 0.48, -0.58, m.linenLight);
  back.rotation.x = 0.5;
  return g;
}

function buildEntryBench(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  addBox(g, 1.38, 0.06, 0.44, 0, 0.42, 0, m.oak);
  addBox(g, 0.92, 0.06, 0.4, -0.2, 0.48, 0, m.linenWarm);
  addBox(g, 0.05, 0.4, 0.38, -0.62, 0.2, 0, m.matteBlack);
  addBox(g, 0.05, 0.4, 0.38, 0.62, 0.2, 0, m.matteBlack);
  addBox(g, 1.22, 0.025, 0.24, 0, 0.14, 0, m.oak);
  return g;
}

function buildFloorLamp(m: StudioMaterials): THREE.Group {
  const g = new THREE.Group();
  addCyl(g, 0.16, 0.18, 0.03, 0, 0.015, 0, m.matteBlack, 18);
  addCyl(g, 0.014, 0.014, 1.48, 0, 0.75, 0, m.brass, 10);
  addCyl(g, 0.17, 0.2, 0.28, 0, 1.56, 0, m.lampGlow, 20, false);
  return g;
}

function buildWallArt(m: StudioMaterials, variant: 'a' | 'b'): THREE.Group {
  const g = new THREE.Group();
  addBox(g, 1.12, 0.84, 0.04, 0, 0, 0, m.walnut, false, false);
  addBox(g, 1.04, 0.76, 0.015, 0, 0, 0.022, variant === 'a' ? m.artA : m.artB, false, false);
  return g;
}

function buildRug(textures: ProceduralTextureSet, width: number, depth: number, colorHex?: string): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex ? new THREE.Color(colorHex) : 0xddd4c4,
    map: textures.rugColor,
    bumpMap: textures.rugBump,
    bumpScale: 0.022,
    roughness: 0.96,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.022, depth), mat);
  mesh.position.y = 0.014;
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  g.add(mesh);
  return g;
}

export function buildFurnitureItem(
  def: FurnitureDef,
  materials: StudioMaterials,
  textures: ProceduralTextureSet,
  index: number,
): THREE.Group {
  let group: THREE.Group;

  switch (def.type) {
    case 'sectional_sofa':
      group = buildSectionalSofa(materials);
      break;
    case 'sofa_3seat':
      group = buildSofa3Seat(materials);
      break;
    case 'armchair':
      group = buildArmchair(materials);
      break;
    case 'coffee_table':
      group = buildCoffeeTable(materials);
      break;
    case 'side_table':
      group = buildSideTable(materials);
      break;
    case 'tv_console':
      group = buildTvConsole(materials);
      break;
    case 'dining_table':
      group = buildDiningTable(materials);
      break;
    case 'kitchen_island':
      group = buildKitchenIsland(materials);
      break;
    case 'kitchen_counter':
      group = buildKitchenCounter(materials, def.width ?? 2.8, def.depth ?? 0.64);
      break;
    case 'fridge':
      group = buildFridge(materials);
      break;
    case 'bed_queen':
      group = buildBedQueen(materials);
      break;
    case 'bed_daybed':
      group = buildDaybed(materials);
      break;
    case 'nightstand':
      group = buildNightstand(materials);
      break;
    case 'wardrobe':
      group = buildWardrobe(materials, def.width ?? 2.2, def.depth ?? 0.58);
      break;
    case 'bed_bench':
      group = buildBedBench(materials);
      break;
    case 'desk_set':
      group = buildDeskSet(materials);
      break;
    case 'bookshelf':
      group = buildBookshelf(materials, def.width ?? 1.4, def.depth ?? 0.36);
      break;
    case 'bathtub':
      group = buildBathtub(materials);
      break;
    case 'shower_enclosure':
      group = buildShowerEnclosure(materials, def.width ?? 1.2, def.depth ?? 1.4);
      break;
    case 'vanity':
      group = buildVanity(materials, false);
      break;
    case 'vanity_double':
      group = buildVanity(materials, true);
      break;
    case 'toilet':
      group = buildToilet(materials);
      break;
    case 'rug':
      group = buildRug(textures, def.width ?? 2.8, def.depth ?? 2.0, def.color);
      break;
    case 'plant_tall':
      group = buildPlant(materials, true);
      break;
    case 'plant_pot':
      group = buildPlant(materials, false);
      break;
    case 'patio_lounger':
      group = buildPatioLounger(materials);
      break;
    case 'planter_box':
      group = buildPlanterBox(materials, def.width ?? 1.6, def.depth ?? 0.52);
      break;
    case 'entry_bench':
      group = buildEntryBench(materials);
      break;
    case 'floor_lamp':
      group = buildFloorLamp(materials);
      break;
    case 'wall_art':
      group = buildWallArt(materials, index % 2 === 0 ? 'a' : 'b');
      break;
  }

  group.name = def.id;
  group.position.set(def.x, def.y ?? 0, def.z);
  group.rotation.y = def.rotation ?? 0;
  return group;
}
