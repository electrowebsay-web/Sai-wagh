import * as THREE from 'three';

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

export interface TowerTextureSet {
  brickColor: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  brickPierTallColor: THREE.CanvasTexture;
  brickPierTallBump: THREE.CanvasTexture;
  stiltBrickColor: THREE.CanvasTexture;
  stiltBrickBump: THREE.CanvasTexture;
  stonePlinthColor: THREE.CanvasTexture;
  stonePlinthBump: THREE.CanvasTexture;
  charcoalColor: THREE.CanvasTexture;
  charcoalBump: THREE.CanvasTexture;
  concreteLight: THREE.CanvasTexture;
  jaaliColor: THREE.CanvasTexture;
  jaaliEmissive: THREE.CanvasTexture;
  windowColor: THREE.CanvasTexture;
  windowEmissive: THREE.CanvasTexture;
  poolWater: THREE.CanvasTexture;
  asphaltColor: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  grassColor: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  barkColor: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  leafClusterCutout: THREE.CanvasTexture;
  leafClusterBump: THREE.CanvasTexture;
  palmFrondCutout: THREE.CanvasTexture;
  vineCutout: THREE.CanvasTexture;
  flowerPotColor: THREE.CanvasTexture;
  flowerPotBump: THREE.CanvasTexture;
  flowerPetalsCutout: THREE.CanvasTexture;
  carAlloyWheel: THREE.CanvasTexture;
  carGrille: THREE.CanvasTexture;
  woodSlat: THREE.CanvasTexture;
  villaStuccoLight: THREE.CanvasTexture;
  villaStuccoDark: THREE.CanvasTexture;
  villaStuccoBump: THREE.CanvasTexture;
  midriseA: THREE.CanvasTexture;
  midriseAEmissive: THREE.CanvasTexture;
  midriseB: THREE.CanvasTexture;
  midriseBEmissive: THREE.CanvasTexture;
  midriseC: THREE.CanvasTexture;
  midriseCEmissive: THREE.CanvasTexture;
  warmGlowSprite: THREE.CanvasTexture;
  uplightBeam: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  groundLightPool: THREE.CanvasTexture;
  dispose: () => void;
}

function finalize(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  aniso: number,
  repeatX = 1,
  repeatY = 1,
  wrap = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (wrap) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.anisotropy = aniso;
  tex.needsUpdate = true;
  return tex;
}

function makeTerracottaBrick(aniso: number) {
  const size = 512;
  const cCan = document.createElement('canvas');
  cCan.width = size;
  cCan.height = size;
  const c = cCan.getContext('2d')!;

  const bCan = document.createElement('canvas');
  bCan.width = size;
  bCan.height = size;
  const b = bCan.getContext('2d')!;

  const rand = mulberry32(4101);
  // Warm sandy-grey mortar bed
  c.fillStyle = '#9c8678';
  c.fillRect(0, 0, size, size);
  b.fillStyle = '#282828';
  b.fillRect(0, 0, size, size);

  const rows = 16;
  const cols = 6;
  const rh = size / rows;
  const cw = size / cols;
  const mortar = 3;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : cw / 2;
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + offset + mortar / 2;
      const y = r * rh + mortar / 2;
      const bw = cw - mortar;
      const bh = rh - mortar;

      const shift = (rand() - 0.5) * 38;
      const red = Math.min(255, Math.max(96, 196 + shift));
      const grn = Math.min(255, Math.max(66, 130 + shift * 0.72));
      const blu = Math.min(255, Math.max(50, 96 + shift * 0.56));
      c.fillStyle = `rgb(${red | 0},${grn | 0},${blu | 0})`;
      c.fillRect(x, y, bw, bh);

      // Subtle kilned mineral variation & brick face sheen
      for (let s = 0; s < 6; s++) {
        c.fillStyle = rand() > 0.45 ? 'rgba(110,56,36,0.18)' : 'rgba(240,196,162,0.16)';
        c.fillRect(x + rand() * bw, y + rand() * bh, 4 + rand() * 9, 2 + rand() * 5);
      }

      const bVal = 178 + Math.floor((rand() - 0.5) * 38);
      b.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      b.fillRect(x, y, bw, bh);
    }
  }

  return {
    color: finalize(cCan, true, aniso, 1, 2.2),
    bump: finalize(bCan, false, aniso, 1, 2.2),
    tallColor: finalize(cCan, true, aniso, 0.55, 17.8),
    tallBump: finalize(bCan, false, aniso, 0.55, 17.8),
    stiltColor: finalize(cCan, true, aniso, 0.72, 1.85),
    stiltBump: finalize(bCan, false, aniso, 0.72, 1.85),
  };
}

function makeStonePlinth(aniso: number) {
  const size = 256;
  const cCan = document.createElement('canvas');
  cCan.width = size;
  cCan.height = size;
  const c = cCan.getContext('2d')!;
  const bCan = document.createElement('canvas');
  bCan.width = size;
  bCan.height = size;
  const b = bCan.getContext('2d')!;
  const rand = mulberry32(4155);

  c.fillStyle = '#5c5852';
  c.fillRect(0, 0, size, size);
  b.fillStyle = '#787878';
  b.fillRect(0, 0, size, size);

  // Flamed granite speckle
  for (let i = 0; i < 3200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = rand();
    c.fillStyle =
      v > 0.7 ? 'rgba(195,190,182,0.34)' : v > 0.35 ? 'rgba(42,40,38,0.36)' : 'rgba(128,122,114,0.3)';
    c.fillRect(x, y, 2, 2);
    const bv = 100 + Math.floor(v * 90);
    b.fillStyle = `rgb(${bv},${bv},${bv})`;
    b.fillRect(x, y, 2, 2);
  }
  // Crisp horizontal bevel seam
  c.fillStyle = 'rgba(24,22,20,0.45)';
  c.fillRect(0, size * 0.5, size, 3);
  b.fillStyle = '#202020';
  b.fillRect(0, size * 0.5, size, 4);

  return {
    color: finalize(cCan, true, aniso, 1, 1),
    bump: finalize(bCan, false, aniso, 1, 1),
  };
}

function makeFlowerPotTexture(aniso: number) {
  const size = 256;
  const cCan = document.createElement('canvas');
  cCan.width = size;
  cCan.height = size;
  const c = cCan.getContext('2d')!;
  const bCan = document.createElement('canvas');
  bCan.width = size;
  bCan.height = size;
  const b = bCan.getContext('2d')!;
  const rand = mulberry32(6101);

  // Rich kiln-fired terracotta clay with warm mineral gradient
  const grad = c.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#c86a42');
  grad.addColorStop(0.22, '#b85a36');
  grad.addColorStop(0.55, '#a84f2f');
  grad.addColorStop(1, '#7c3820');
  c.fillStyle = grad;
  c.fillRect(0, 0, size, size);

  b.fillStyle = '#808080';
  b.fillRect(0, 0, size, size);

  // Wheel-thrown ribbed horizontal grooves & decorative ceramic rim band
  for (let y = 16; y < size; y += 22) {
    c.fillStyle = 'rgba(72, 28, 16, 0.24)';
    c.fillRect(0, y, size, 3);
    c.fillStyle = 'rgba(238, 164, 122, 0.2)';
    c.fillRect(0, y + 3, size, 2);
    b.fillStyle = '#383838';
    b.fillRect(0, y, size, 3);
    b.fillStyle = '#c8c8c8';
    b.fillRect(0, y + 3, size, 3);
  }

  // Painted cream-ivory decorative accent stripe near upper rim
  c.fillStyle = 'rgba(242, 224, 198, 0.65)';
  c.fillRect(0, 26, size, 10);
  c.fillStyle = 'rgba(82, 34, 20, 0.42)';
  c.fillRect(0, 38, size, 3);

  // Subtle clay patina & calcium speckle
  for (let i = 0; i < 1200; i++) {
    c.fillStyle = rand() > 0.5 ? 'rgba(244,218,196,0.12)' : 'rgba(54,22,12,0.14)';
    c.fillRect(rand() * size, rand() * size, 2 + rand() * 3, 2);
  }

  return {
    color: finalize(cCan, true, aniso, 1, 1),
    bump: finalize(bCan, false, aniso, 1, 1),
  };
}

/**
 * Crisp high-resolution alpha-cutout blooming flower bouquet rosette texture:
 * multiple layered sculpted petals with shading & golden pollen center stamen
 * (neutral light petal shading so instanceColor tints coral, gold, magenta, pink, white!).
 */
function makeFlowerPetalsCutout(aniso: number) {
  const size = 256;
  const can = document.createElement('canvas');
  can.width = size;
  can.height = size;
  const ctx = can.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const rand = mulberry32(6202);
  const drawBloom = (bx: number, by: number, rad: number, petals: number, phase: number) => {
    // Outer soft curved petals
    for (let i = 0; i < petals; i++) {
      const a = phase + (i / petals) * Math.PI * 2;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(a);
      const pg = ctx.createLinearGradient(0, 0, 0, -rad);
      pg.addColorStop(0, '#c8c0be');
      pg.addColorStop(0.55, '#f2eeee');
      pg.addColorStop(1, '#ffffff');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(0, -rad * 0.08);
      ctx.quadraticCurveTo(rad * 0.44, -rad * 0.48, 0, -rad);
      ctx.quadraticCurveTo(-rad * 0.44, -rad * 0.48, 0, -rad * 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,105,105,0.28)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
    // Inner golden pollen stamen core
    const cg = ctx.createRadialGradient(bx, by, 1, bx, by, rad * 0.24);
    cg.addColorStop(0, '#fff2b0');
    cg.addColorStop(0.6, '#e6b23a');
    cg.addColorStop(1, '#a06818');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(bx, by, rad * 0.22, 0, Math.PI * 2);
    ctx.fill();
  };

  // Lush cluster of 7 sculpted multi-petal blossoms forming a rich potted bouquet
  const cluster: Array<[number, number, number, number]> = [
    [128, 126, 52, 6],
    [82, 92, 40, 5],
    [176, 98, 42, 6],
    [76, 162, 42, 5],
    [178, 160, 40, 5],
    [128, 66, 36, 5],
    [128, 184, 38, 6],
  ];
  for (const [bx, by, rad, p] of cluster) {
    drawBloom(bx, by, rad, p, rand() * Math.PI);
  }

  return finalize(can, true, aniso, 1, 1, false);
}

/**
 * Crisp 256x256 alloy wheel rim + brake rotor + rubber tire sidewall texture.
 */
function makeCarAlloyWheel(aniso: number) {
  const size = 256;
  const can = document.createElement('canvas');
  can.width = size;
  can.height = size;
  const ctx = can.getContext('2d')!;
  const c = size / 2;

  ctx.fillStyle = '#181a1f';
  ctx.fillRect(0, 0, size, size);

  // Dark rubber tire sidewall with subtle rib ring
  const tireGrad = ctx.createRadialGradient(c, c, 74, c, c, 126);
  tireGrad.addColorStop(0, '#2a2e34');
  tireGrad.addColorStop(0.5, '#191b20');
  tireGrad.addColorStop(1, '#0e0f12');
  ctx.fillStyle = tireGrad;
  ctx.beginPath();
  ctx.arc(c, c, 126, 0, Math.PI * 2);
  ctx.fill();

  // Dark wheel barrel & steel brake rotor behind spokes
  ctx.fillStyle = '#1f2329';
  ctx.beginPath();
  ctx.arc(c, c, 82, 0, Math.PI * 2);
  ctx.fill();

  const rotorGrad = ctx.createRadialGradient(c, c, 24, c, c, 64);
  rotorGrad.addColorStop(0, '#5a6068');
  rotorGrad.addColorStop(0.7, '#8e96a0');
  rotorGrad.addColorStop(1, '#4e545c');
  ctx.fillStyle = rotorGrad;
  ctx.beginPath();
  ctx.arc(c, c, 62, 0, Math.PI * 2);
  ctx.fill();

  // Outer machined silver alloy rim lip
  ctx.strokeStyle = '#d4dae2';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(c, c, 80, 0, Math.PI * 2);
  ctx.stroke();

  // 10 crisp split-spoke machined alloy spokes
  for (let i = 0; i < 5; i++) {
    const base = (i / 5) * Math.PI * 2;
    for (const off of [-0.14, 0.14]) {
      ctx.save();
      ctx.translate(c, c);
      ctx.rotate(base + off);
      ctx.fillStyle = '#cdd3dc';
      ctx.beginPath();
      ctx.moveTo(-7, -14);
      ctx.lineTo(7, -14);
      ctx.lineTo(4.5, -78);
      ctx.lineTo(-4.5, -78);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Center hub cap with lug nuts
  ctx.fillStyle = '#252930';
  ctx.beginPath();
  ctx.arc(c, c, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d8dee6';
  ctx.beginPath();
  ctx.arc(c, c, 9, 0, Math.PI * 2);
  ctx.fill();

  return finalize(can, true, aniso, 1, 1, false);
}

/**
 * Crisp front grille + chrome accent bar + bumper intake + license plate texture for parked cars.
 */
function makeCarGrille(aniso: number) {
  const w = 256;
  const h = 128;
  const can = document.createElement('canvas');
  can.width = w;
  can.height = h;
  const ctx = can.getContext('2d')!;

  ctx.fillStyle = '#1d2026';
  ctx.fillRect(0, 0, w, h);

  // Horizontal grille slats & chrome border
  ctx.fillStyle = '#0e1014';
  ctx.fillRect(28, 18, w - 56, 48);
  ctx.fillStyle = '#9aa2ac';
  for (let y = 26; y <= 58; y += 10) {
    ctx.fillRect(32, y, w - 64, 3);
  }
  ctx.strokeStyle = '#cfd6de';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 18, w - 56, 48);

  // Center emblem badge
  ctx.fillStyle = '#dde2e8';
  ctx.beginPath();
  ctx.arc(w / 2, 42, 10, 0, Math.PI * 2);
  ctx.fill();

  // Lower bumper air intake
  ctx.fillStyle = '#0c0e12';
  ctx.fillRect(42, 88, w - 84, 24);

  // White front license plate
  ctx.fillStyle = '#eceef0';
  ctx.fillRect(w / 2 - 34, 70, 68, 16);
  ctx.fillStyle = '#20242c';
  ctx.fillRect(w / 2 - 26, 76, 52, 4);

  return finalize(can, true, aniso, 1, 1, false);
}

function makeCharcoalConcrete(aniso: number) {
  const size = 512;
  const cCan = document.createElement('canvas');
  cCan.width = size;
  cCan.height = size;
  const c = cCan.getContext('2d')!;

  const bCan = document.createElement('canvas');
  bCan.width = size;
  bCan.height = size;
  const b = bCan.getContext('2d')!;

  const rand = mulberry32(4202);
  c.fillStyle = '#474b53';
  c.fillRect(0, 0, size, size);
  b.fillStyle = '#828282';
  b.fillRect(0, 0, size, size);

  // Subtle architectural formwork mottling
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 38;
    c.fillStyle = rand() > 0.5 ? 'rgba(30,32,38,0.09)' : 'rgba(118,124,134,0.07)';
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }

  // Fine mineral grain
  for (let i = 0; i < 2200; i++) {
    c.fillStyle = rand() > 0.5 ? 'rgba(20,22,26,0.12)' : 'rgba(155,160,170,0.07)';
    c.fillRect(rand() * size, rand() * size, 2, 2);
  }

  // Crisp horizontal panel seams + tie-rod holes matching precast panels
  const bands = 4;
  for (let i = 0; i < bands; i++) {
    const y = (i * size) / bands;
    c.fillStyle = 'rgba(24,26,30,0.48)';
    c.fillRect(0, y, size, 3);
    b.fillStyle = '#202020';
    b.fillRect(0, y, size, 4);

    // Subtle tie holes
    for (const hx of [64, 192, 320, 448]) {
      c.fillStyle = 'rgba(20,22,26,0.45)';
      c.beginPath();
      c.arc(hx, y + size / (bands * 2), 3, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.fillStyle = 'rgba(24,26,30,0.34)';
  c.fillRect(size / 2, 0, 2, size);
  b.fillStyle = '#303030';
  b.fillRect(size / 2, 0, 3, size);

  return {
    color: finalize(cCan, true, aniso, 1, 6),
    bump: finalize(bCan, false, aniso, 1, 6),
  };
}

function makeLightConcrete(aniso: number) {
  const size = 256;
  const can = document.createElement('canvas');
  can.width = size;
  can.height = size;
  const ctx = can.getContext('2d')!;
  const rand = mulberry32(4303);

  ctx.fillStyle = '#e0d8cd';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 240; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(165,155,142,0.09)' : 'rgba(255,252,246,0.1)';
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 4 + rand() * 18, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalize(can, true, aniso, 2, 2);
}

function makeJaaliScreen(aniso: number) {
  const size = 256;
  const cCan = document.createElement('canvas');
  cCan.width = size;
  cCan.height = size;
  const c = cCan.getContext('2d')!;

  const eCan = document.createElement('canvas');
  eCan.width = size;
  eCan.height = size;
  const e = eCan.getContext('2d')!;

  const rand = mulberry32(4404);
  c.fillStyle = '#7e5544';
  c.fillRect(0, 0, size, size);
  e.fillStyle = '#ffd592';
  e.fillRect(0, 0, size, size);

  const strips = 14;
  const sw = size / strips;
  for (let i = 0; i < strips; i++) {
    const x = i * sw;
    c.fillStyle = '#a46c52';
    c.fillRect(x, 0, sw * 0.4, size);
    e.fillStyle = '#000000';
    e.fillRect(x, 0, sw * 0.4, size);

    const cuts = 5;
    for (let k = 0; k < cuts; k++) {
      const y = (k / cuts) * size + rand() * 22;
      const h = 8 + rand() * 15;
      c.fillStyle = '#ba7c60';
      c.fillRect(x, y, sw, h);
      e.fillStyle = '#000000';
      e.fillRect(x, y, sw, h);
    }
  }

  // Diagonal lattice accents matching the backlit screen in the night render
  c.strokeStyle = '#99644c';
  c.lineWidth = 4;
  e.strokeStyle = '#000000';
  e.lineWidth = 4;
  for (let i = -size; i < size * 2; i += 44) {
    c.beginPath();
    c.moveTo(i, 0);
    c.lineTo(i + size * 0.4, size);
    c.stroke();
    e.beginPath();
    e.moveTo(i, 0);
    e.lineTo(i + size * 0.4, size);
    e.stroke();
  }

  c.fillStyle = '#92624c';
  c.fillRect(0, 0, size, 14);
  c.fillRect(0, size - 14, size, 14);
  e.fillStyle = '#000000';
  e.fillRect(0, 0, size, 14);
  e.fillRect(0, size - 14, size, 14);

  return {
    color: finalize(cCan, true, aniso, 2, 1),
    emissive: finalize(eCan, true, aniso, 2, 1),
  };
}

function makeWindowTextures(aniso: number) {
  const w = 256;
  const h = 128;
  const cCan = document.createElement('canvas');
  cCan.width = w;
  cCan.height = h;
  const c = cCan.getContext('2d')!;

  const eCan = document.createElement('canvas');
  eCan.width = w;
  eCan.height = h;
  const e = eCan.getContext('2d')!;

  const rand = mulberry32(4505);
  c.fillStyle = '#4f6275';
  c.fillRect(0, 0, w, h);
  e.fillStyle = '#06070a';
  e.fillRect(0, 0, w, h);

  const panes = 3;
  const pw = w / panes;
  for (let p = 0; p < panes; p++) {
    const px = p * pw;
    const grad = c.createLinearGradient(px, 0, px + pw, h);
    grad.addColorStop(0, '#7e93a8');
    grad.addColorStop(0.45, '#47596b');
    grad.addColorStop(1, '#27323d');
    c.fillStyle = grad;
    c.fillRect(px + 4, 6, pw - 8, h - 12);

    // Subtle interior ceiling reflection strip
    c.fillStyle = 'rgba(218, 232, 246, 0.14)';
    c.fillRect(px + 6, 8, pw - 12, 14);

    // Interior warm apartment lighting variation (some golden amber, some soft warm white, some dark)
    const roll = rand();
    if (roll > 0.25) {
      const eGrad = e.createLinearGradient(px, h, px, 0);
      if (roll > 0.85) {
        // Occasional cool neutral living room TV/LED glow
        eGrad.addColorStop(0, 'rgba(130, 165, 200, 0.35)');
        eGrad.addColorStop(0.6, 'rgba(210, 226, 244, 0.65)');
        eGrad.addColorStop(1, 'rgba(170, 196, 224, 0.32)');
      } else {
        const bright = roll > 0.55 ? 0.94 : 0.62;
        eGrad.addColorStop(0, `rgba(186, 122, 58, ${0.42 * bright})`);
        eGrad.addColorStop(0.55, `rgba(255, 210, 142, ${bright})`);
        eGrad.addColorStop(1, `rgba(255, 224, 174, ${0.5 * bright})`);
      }
      e.fillStyle = eGrad;
      e.fillRect(px + 5, 8, pw - 10, h - 16);

      // Soft interior curtain pleats & furniture silhouette near floor
      e.fillStyle = 'rgba(20, 13, 8, 0.34)';
      e.fillRect(px + 6, 8, pw * 0.18, h - 16);
      e.fillRect(px + pw - pw * 0.22, 8, pw * 0.16, h - 16);
      e.fillStyle = 'rgba(24, 16, 10, 0.38)';
      e.fillRect(px + pw * 0.26, h * 0.72, pw * 0.42, h * 0.22);
    }

    // Crisp anodized dark aluminum sliding window mullion
    c.strokeStyle = '#252830';
    c.lineWidth = 6;
    c.strokeRect(px + 3, 3, pw - 6, h - 6);
  }

  return {
    color: finalize(cCan, true, aniso, 1, 1, false),
    emissive: finalize(eCan, true, aniso, 1, 1, false),
  };
}

function makePoolWater(aniso: number) {
  const size = 256;
  const can = document.createElement('canvas');
  can.width = size;
  can.height = size;
  const ctx = can.getContext('2d')!;
  const rand = mulberry32(4606);

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#27a0a8');
  grad.addColorStop(0.5, '#58d4cf');
  grad.addColorStop(1, '#1a7c88');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  for (let i = 0; i < 64; i++) {
    ctx.strokeStyle = 'rgba(232, 255, 255, 0.28)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 6 + rand() * 18, 0, Math.PI * 0.95);
    ctx.stroke();
  }
  return finalize(can, true, aniso, 2, 2);
}

function makeAsphalt(aniso: number) {
  const size = 512;
  const cCan = document.createElement('canvas');
  cCan.width = size;
  cCan.height = size;
  const c = cCan.getContext('2d')!;

  const bCan = document.createElement('canvas');
  bCan.width = size;
  bCan.height = size;
  const b = bCan.getContext('2d')!;

  const rand = mulberry32(4707);
  c.fillStyle = '#585d66';
  c.fillRect(0, 0, size, size);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, size, size);

  // Subtle tonal asphalt wear patches
  for (let i = 0; i < 36; i++) {
    c.fillStyle = rand() > 0.5 ? 'rgba(42,46,54,0.12)' : 'rgba(116,122,132,0.1)';
    c.beginPath();
    c.arc(rand() * size, rand() * size, 24 + rand() * 64, 0, Math.PI * 2);
    c.fill();
  }

  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 2.2;
    const bright = rand() > 0.5;
    c.fillStyle = bright ? 'rgba(136,142,150,0.18)' : 'rgba(48,52,58,0.22)';
    c.fillRect(x, y, r, r);
    b.fillStyle = bright ? 'rgba(165,165,165,0.35)' : 'rgba(85,85,85,0.35)';
    b.fillRect(x, y, r, r);
  }

  c.strokeStyle = 'rgba(38,40,46,0.2)';
  c.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    const p = (i * size) / 4;
    c.beginPath();
    c.moveTo(p, 0);
    c.lineTo(p, size);
    c.moveTo(0, p);
    c.lineTo(size, p);
    c.stroke();
  }

  return {
    color: finalize(cCan, true, aniso, 5, 5),
    bump: finalize(bCan, false, aniso, 5, 5),
  };
}

function makeGrass(aniso: number) {
  const size = 512;
  const cCan = document.createElement('canvas');
  cCan.width = size;
  cCan.height = size;
  const c = cCan.getContext('2d')!;

  const bCan = document.createElement('canvas');
  bCan.width = size;
  bCan.height = size;
  const b = bCan.getContext('2d')!;

  const rand = mulberry32(4808);
  c.fillStyle = '#446333';
  c.fillRect(0, 0, size, size);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, size, size);

  for (let i = 0; i < 80; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 58;
    c.fillStyle = rand() > 0.45 ? 'rgba(102,134,62,0.2)' : 'rgba(42,66,30,0.24)';
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }

  for (let i = 0; i < 4800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    c.fillStyle = rand() > 0.4 ? 'rgba(122,154,76,0.24)' : 'rgba(34,54,24,0.28)';
    c.fillRect(x, y, 2, 4);
    b.fillStyle = rand() > 0.5 ? 'rgba(170,170,170,0.38)' : 'rgba(78,78,78,0.38)';
    b.fillRect(x, y, 2, 3);
  }

  return {
    color: finalize(cCan, true, aniso, 12, 12),
    bump: finalize(bCan, false, aniso, 12, 12),
  };
}

function makeBark(aniso: number) {
  const size = 256;
  const cCan = document.createElement('canvas');
  cCan.width = size;
  cCan.height = size;
  const c = cCan.getContext('2d')!;

  const bCan = document.createElement('canvas');
  bCan.width = size;
  bCan.height = size;
  const b = bCan.getContext('2d')!;

  const rand = mulberry32(4909);
  c.fillStyle = '#524030';
  c.fillRect(0, 0, size, size);
  b.fillStyle = '#707070';
  b.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const lw = 1.5 + rand() * 4;
    const light = rand() > 0.5;
    c.strokeStyle = light ? 'rgba(126,102,80,0.34)' : 'rgba(30,22,16,0.52)';
    c.lineWidth = lw;
    c.beginPath();
    c.moveTo(x, 0);
    c.bezierCurveTo(
      x + (rand() - 0.5) * 14,
      size * 0.35,
      x + (rand() - 0.5) * 14,
      size * 0.7,
      x + (rand() - 0.5) * 8,
      size,
    );
    c.stroke();

    b.strokeStyle = light ? 'rgba(205,205,205,0.45)' : 'rgba(25,25,25,0.55)';
    b.lineWidth = lw;
    b.beginPath();
    b.moveTo(x, 0);
    b.lineTo(x + (rand() - 0.5) * 8, size);
    b.stroke();
  }
  return {
    color: finalize(cCan, true, aniso, 1, 2),
    bump: finalize(bCan, false, aniso, 1, 2),
  };
}

/**
 * Draws a sharp single botanical leaf with midrib vein onto a canvas context.
 */
function drawLeafShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  width: number,
  angle: number,
  fill: string,
  veinColor: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(width, -length * 0.42, 0, -length);
  ctx.quadraticCurveTo(-width, -length * 0.42, 0, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();

  // Midrib vein & subtle highlight
  ctx.strokeStyle = veinColor;
  ctx.lineWidth = Math.max(0.8, width * 0.1);
  ctx.beginPath();
  ctx.moveTo(0, -length * 0.06);
  ctx.lineTo(0, -length * 0.88);
  ctx.stroke();
  ctx.restore();
}

/**
 * Crisp 512x512 alpha-cutout botanical foliage spray texture:
 * real radiating twigs with dozens of individual pointed leaves, veins, and light/dark depth
 * so trees show crisp dappled leaf silhouettes instead of solid spheres!
 */
function makeLeafClusterCutout(aniso: number) {
  const size = 512;
  const cCan = document.createElement('canvas');
  cCan.width = size;
  cCan.height = size;
  const c = cCan.getContext('2d')!;
  c.clearRect(0, 0, size, size);

  const bCan = document.createElement('canvas');
  bCan.width = size;
  bCan.height = size;
  const b = bCan.getContext('2d')!;
  b.fillStyle = '#505050';
  b.fillRect(0, 0, size, size);

  const rand = mulberry32(5022);
  const cx = size / 2;
  const cy = size / 2;

  // Fine branching woody twigs underneath leaves
  c.strokeStyle = '#554634';
  c.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + (rand() - 0.5) * 0.4;
    const len = 105 + rand() * 82;
    c.lineWidth = 4.5;
    c.beginPath();
    c.moveTo(cx, cy);
    c.quadraticCurveTo(
      cx + Math.cos(ang + 0.18) * len * 0.5,
      cy + Math.sin(ang + 0.18) * len * 0.5,
      cx + Math.cos(ang) * len,
      cy + Math.sin(ang) * len,
    );
    c.stroke();
  }

  // Layer 1: deep shadowed inner leaves (white/light grey base so instanceColor tints richly!)
  const tones = [
    { f: '#687660', v: '#485442', bv: '#767676' },
    { f: '#88967e', v: '#5e6c56', bv: '#989898' },
    { f: '#a4b298', v: '#748268', bv: '#bababa' },
    { f: '#c2ceb6', v: '#8e9c82', bv: '#dcdcdc' },
    { f: '#dce6d0', v: '#a6b49a', bv: '#f2f2f2' },
  ];

  // Draw dense organic rosette of 145 crisp individual leaves fading cleanly at outer rim
  for (let layer = 0; layer < 3; layer++) {
    const count = layer === 0 ? 52 : layer === 1 ? 56 : 42;
    for (let i = 0; i < count; i++) {
      const ang = rand() * Math.PI * 2;
      const distNorm = Math.pow(rand(), 0.72);
      const r = distNorm * (layer === 0 ? 155 : layer === 1 ? 185 : 202);
      const lx = cx + Math.cos(ang) * r;
      const ly = cy + Math.sin(ang) * r;
      const leafAngle = ang + Math.PI / 2 + (rand() - 0.5) * 1.15;
      const leafLen = 40 + rand() * 34 - layer * 5;
      const leafWid = 16 + rand() * 14 - layer * 2;
      const toneIdx = Math.min(
        tones.length - 1,
        Math.max(0, layer + Math.floor(rand() * 2.4)),
      );
      const t = tones[toneIdx];
      drawLeafShape(c, lx, ly, leafLen, leafWid, leafAngle, t.f, t.v);
      drawLeafShape(b, lx, ly, leafLen, leafWid, leafAngle, t.bv, '#484848');
    }
  }

  return {
    color: finalize(cCan, true, aniso, 1, 1, false),
    bump: finalize(bCan, false, aniso, 1, 1, false),
  };
}

/**
 * Feathered tropical palm frond alpha-cutout texture:
 * crisp slender central rachis stem + 24 pairs of individual tapering leaflets!
 */
function makePalmFrondCutout(aniso: number) {
  const w = 256;
  const h = 512;
  const can = document.createElement('canvas');
  can.width = w;
  can.height = h;
  const ctx = can.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const rand = mulberry32(5033);
  const cx = w / 2;

  // Central rachis stem tapering from bottom (y=h) to tip (y=12)
  ctx.strokeStyle = '#748446';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, h - 6);
  ctx.lineTo(cx, 12);
  ctx.stroke();

  const pairs = 26;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1); // 0 at base, 1 at tip
    const y = h - 32 - t * (h - 56);
    const envelope = Math.sin(Math.pow(t, 0.78) * Math.PI);
    const len = 26 + envelope * 94;
    const width = 4.2 + envelope * 3.8;

    for (const side of [-1, 1]) {
      const ang = side * (1.12 - t * 0.62) + (rand() - 0.5) * 0.08;
      const gShift = Math.floor((rand() - 0.5) * 20 + t * 18);
      const fill = `rgb(${84 + gShift},${122 + gShift},${48 + Math.floor(gShift * 0.5)})`;
      ctx.save();
      ctx.translate(cx, y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(side * width * 1.4, -len * 0.45, 0, -len);
      ctx.quadraticCurveTo(-side * width * 1.2, -len * 0.45, 0, 0);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.restore();
    }
  }

  return finalize(can, true, aniso, 1, 1, false);
}

/**
 * Cascading balcony planter shrub / hanging vine alpha-cutout card.
 */
function makeVineCutout(aniso: number) {
  const size = 256;
  const can = document.createElement('canvas');
  can.width = size;
  can.height = size;
  const ctx = can.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  const rand = mulberry32(5044);

  // Neutral bright-grey green-tinted leaves so material color tints coral/gold/emerald cleanly!
  const tones = ['#6e7c66', '#94a48a', '#b6c4aa', '#d2dfc6'];
  for (let i = 0; i < 88; i++) {
    const x = 18 + rand() * (size - 36);
    const y = 26 + rand() * (size - 48);
    // Concentrate densely near top edge and drape downward in irregular trailing strands
    const keepProb = 1.0 - Math.pow(y / size, 1.5) * 0.55;
    if (rand() > keepProb) continue;
    const t = tones[Math.floor(rand() * tones.length)];
    drawLeafShape(
      ctx,
      x,
      y,
      20 + rand() * 20,
      9 + rand() * 8,
      Math.PI + (rand() - 0.5) * 1.4,
      t,
      '#4f5b48',
    );
  }
  return finalize(can, true, aniso, 1, 1, false);
}

function makeWoodSlat(aniso: number) {
  const size = 256;
  const can = document.createElement('canvas');
  can.width = size;
  can.height = size;
  const ctx = can.getContext('2d')!;
  const rand = mulberry32(5111);

  ctx.fillStyle = '#9c6c46';
  ctx.fillRect(0, 0, size, size);
  const slats = 16;
  const sw = size / slats;
  for (let i = 0; i < slats; i++) {
    const shift = (rand() - 0.5) * 18;
    ctx.fillStyle = `rgb(${(162 + shift) | 0},${(108 + shift * 0.7) | 0},${(68 + shift * 0.5) | 0})`;
    ctx.fillRect(i * sw + 1, 0, sw - 2, size);
    ctx.fillStyle = 'rgba(54,32,16,0.45)';
    ctx.fillRect(i * sw, 0, 1.5, size);
  }
  return finalize(can, true, aniso, 2, 1);
}

function makeStucco(aniso: number, baseHex: string, seed: number) {
  const size = 256;
  const cCan = document.createElement('canvas');
  cCan.width = size;
  cCan.height = size;
  const c = cCan.getContext('2d')!;
  const rand = mulberry32(seed);
  c.fillStyle = baseHex;
  c.fillRect(0, 0, size, size);

  for (let i = 0; i < 600; i++) {
    c.fillStyle = rand() > 0.5 ? 'rgba(255,250,240,0.06)' : 'rgba(20,22,26,0.08)';
    c.beginPath();
    c.arc(rand() * size, rand() * size, 3 + rand() * 14, 0, Math.PI * 2);
    c.fill();
  }
  // Subtle plaster expansion joints
  c.strokeStyle = 'rgba(25,26,30,0.12)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, size / 2);
  c.lineTo(size, size / 2);
  c.stroke();
  return finalize(cCan, true, aniso, 2, 2);
}

function makeStuccoBump(aniso: number) {
  const size = 256;
  const can = document.createElement('canvas');
  can.width = size;
  can.height = size;
  const ctx = can.getContext('2d')!;
  const rand = mulberry32(5222);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 3000; i++) {
    const v = 100 + Math.floor(rand() * 56);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(rand() * size, rand() * size, 2, 2);
  }
  return finalize(can, false, aniso, 2, 2);
}

/**
 * Multi-story apartment facade textures matching the neighboring mid-rise towers
 * in BOTH the aerial and twilight reference photographs!
 */
function makeMidriseFacade(
  aniso: number,
  wallHex: string,
  trimHex: string,
  cols: number,
  rows: number,
  seed: number,
) {
  const w = 512;
  const h = 512;
  const cCan = document.createElement('canvas');
  cCan.width = w;
  cCan.height = h;
  const c = cCan.getContext('2d')!;

  const eCan = document.createElement('canvas');
  eCan.width = w;
  eCan.height = h;
  const e = eCan.getContext('2d')!;

  const rand = mulberry32(seed);
  c.fillStyle = wallHex;
  c.fillRect(0, 0, w, h);
  e.fillStyle = '#040507';
  e.fillRect(0, 0, w, h);

  const cw = w / cols;
  const rh = h / rows;

  // Floor slab ledges
  for (let r = 0; r <= rows; r++) {
    c.fillStyle = trimHex;
    c.fillRect(0, r * rh - 3, w, 6);
  }
  // Vertical column pilasters
  for (let col = 0; col <= cols; col++) {
    c.fillStyle = trimHex;
    c.fillRect(col * cw - 4, 0, 8, h);
  }

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const px = col * cw + 10;
      const py = r * rh + 9;
      const pw = cw - 20;
      const ph = rh - 18;

      // Recessed balcony/window shadow pocket
      c.fillStyle = '#252b34';
      c.fillRect(px, py, pw, ph);

      // Subtle window pane divider
      c.fillStyle = '#48596c';
      c.fillRect(px + 3, py + 3, pw - 6, ph * 0.68);
      c.fillStyle = '#2a3038';
      c.fillRect(px + pw * 0.48, py, 3, ph);

      // Balcony railing bar at lower third
      c.fillStyle = 'rgba(205,212,220,0.4)';
      c.fillRect(px, py + ph * 0.68, pw, 3);
      c.fillStyle = 'rgba(40,46,56,0.45)';
      c.fillRect(px, py + ph * 0.72, pw, ph * 0.28);

      // Realistic randomized warm / cool / unlit interior glow
      const roll = rand();
      if (roll > 0.44) {
        const b = 0.55 + rand() * 0.45;
        e.fillStyle =
          roll > 0.88
            ? `rgba(182, 210, 240, ${b * 0.7})`
            : `rgba(255, 206, 134, ${b})`;
        e.fillRect(px + 4, py + 4, pw - 8, ph * 0.64);
      }
    }
  }

  return {
    color: finalize(cCan, true, aniso, 1, 1, false),
    emissive: finalize(eCan, true, aniso, 1, 1, false),
  };
}

function makeWarmGlowSprite(aniso: number) {
  const size = 128;
  const can = document.createElement('canvas');
  can.width = size;
  can.height = size;
  const ctx = can.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 226, 174, 0.88)');
  grad.addColorStop(0.32, 'rgba(248, 178, 96, 0.4)');
  grad.addColorStop(0.7, 'rgba(226, 132, 62, 0.1)');
  grad.addColorStop(1, 'rgba(226, 132, 62, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return finalize(can, true, aniso, 1, 1, false);
}

/**
 * Vertical soft upward architectural wall-wash beam gradient for lighting terracotta piers at dusk/night!
 */
function makeUplightBeam(aniso: number) {
  const w = 128;
  const h = 256;
  const can = document.createElement('canvas');
  can.width = w;
  can.height = h;
  const ctx = can.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0, 'rgba(255, 212, 138, 0.65)');
  grad.addColorStop(0.28, 'rgba(248, 178, 96, 0.34)');
  grad.addColorStop(0.72, 'rgba(225, 136, 68, 0.08)');
  grad.addColorStop(1, 'rgba(225, 136, 68, 0)');
  ctx.fillStyle = grad;

  // Tapered soft cone
  ctx.beginPath();
  ctx.moveTo(w * 0.36, h);
  ctx.lineTo(w * 0.64, h);
  ctx.lineTo(w, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();

  return finalize(can, true, aniso, 1, 1, false);
}

/**
 * Soft radial ambient occlusion contact shadow decal for grounding buildings, cars & trees.
 */
function makeContactShadow(aniso: number) {
  const size = 128;
  const can = document.createElement('canvas');
  can.width = size;
  can.height = size;
  const ctx = can.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(10, 12, 16, 0.62)');
  grad.addColorStop(0.55, 'rgba(10, 12, 16, 0.28)');
  grad.addColorStop(1, 'rgba(10, 12, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return finalize(can, true, aniso, 1, 1, false);
}

/**
 * Warm asphalt light-pool decal beneath streetlamps, bollards, and tower stilt bays at Twilight/Night.
 */
function makeGroundLightPool(aniso: number) {
  const size = 128;
  const can = document.createElement('canvas');
  can.width = size;
  can.height = size;
  const ctx = can.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 212, 140, 0.58)');
  grad.addColorStop(0.45, 'rgba(245, 172, 86, 0.22)');
  grad.addColorStop(1, 'rgba(245, 172, 86, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return finalize(can, true, aniso, 1, 1, false);
}

export function createTowerTextures(renderer: THREE.WebGLRenderer): TowerTextureSet {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
  const brick = makeTerracottaBrick(aniso);
  const stonePlinth = makeStonePlinth(aniso);
  const charcoal = makeCharcoalConcrete(aniso);
  const concreteLight = makeLightConcrete(aniso);
  const jaali = makeJaaliScreen(aniso);
  const win = makeWindowTextures(aniso);
  const poolWater = makePoolWater(aniso);
  const asphalt = makeAsphalt(aniso);
  const grass = makeGrass(aniso);
  const bark = makeBark(aniso);
  const leafCluster = makeLeafClusterCutout(aniso);
  const palmFrondCutout = makePalmFrondCutout(aniso);
  const vineCutout = makeVineCutout(aniso);
  const flowerPot = makeFlowerPotTexture(aniso);
  const flowerPetalsCutout = makeFlowerPetalsCutout(aniso);
  const carAlloyWheel = makeCarAlloyWheel(aniso);
  const carGrille = makeCarGrille(aniso);
  const woodSlat = makeWoodSlat(aniso);
  const villaStuccoLight = makeStucco(aniso, '#9e917e', 5301);
  const villaStuccoDark = makeStucco(aniso, '#4b5058', 5302);
  const villaStuccoBump = makeStuccoBump(aniso);
  const midriseA = makeMidriseFacade(aniso, '#a89a85', '#c8bba6', 5, 7, 5401);
  const midriseB = makeMidriseFacade(aniso, '#525760', '#3a3e46', 4, 8, 5402);
  const midriseC = makeMidriseFacade(aniso, '#b9b4a8', '#dedad0', 6, 6, 5403);
  const warmGlowSprite = makeWarmGlowSprite(aniso);
  const uplightBeam = makeUplightBeam(aniso);
  const contactShadow = makeContactShadow(aniso);
  const groundLightPool = makeGroundLightPool(aniso);

  const all = [
    brick.color,
    brick.bump,
    brick.tallColor,
    brick.tallBump,
    brick.stiltColor,
    brick.stiltBump,
    stonePlinth.color,
    stonePlinth.bump,
    charcoal.color,
    charcoal.bump,
    concreteLight,
    jaali.color,
    jaali.emissive,
    win.color,
    win.emissive,
    poolWater,
    asphalt.color,
    asphalt.bump,
    grass.color,
    grass.bump,
    bark.color,
    bark.bump,
    leafCluster.color,
    leafCluster.bump,
    palmFrondCutout,
    vineCutout,
    flowerPot.color,
    flowerPot.bump,
    flowerPetalsCutout,
    carAlloyWheel,
    carGrille,
    woodSlat,
    villaStuccoLight,
    villaStuccoDark,
    villaStuccoBump,
    midriseA.color,
    midriseA.emissive,
    midriseB.color,
    midriseB.emissive,
    midriseC.color,
    midriseC.emissive,
    warmGlowSprite,
    uplightBeam,
    contactShadow,
    groundLightPool,
  ];

  return {
    brickColor: brick.color,
    brickBump: brick.bump,
    brickPierTallColor: brick.tallColor,
    brickPierTallBump: brick.tallBump,
    stiltBrickColor: brick.stiltColor,
    stiltBrickBump: brick.stiltBump,
    stonePlinthColor: stonePlinth.color,
    stonePlinthBump: stonePlinth.bump,
    charcoalColor: charcoal.color,
    charcoalBump: charcoal.bump,
    concreteLight,
    jaaliColor: jaali.color,
    jaaliEmissive: jaali.emissive,
    windowColor: win.color,
    windowEmissive: win.emissive,
    poolWater,
    asphaltColor: asphalt.color,
    asphaltBump: asphalt.bump,
    grassColor: grass.color,
    grassBump: grass.bump,
    barkColor: bark.color,
    barkBump: bark.bump,
    leafClusterCutout: leafCluster.color,
    leafClusterBump: leafCluster.bump,
    palmFrondCutout,
    vineCutout,
    flowerPotColor: flowerPot.color,
    flowerPotBump: flowerPot.bump,
    flowerPetalsCutout,
    carAlloyWheel,
    carGrille,
    woodSlat,
    villaStuccoLight,
    villaStuccoDark,
    villaStuccoBump,
    midriseA: midriseA.color,
    midriseAEmissive: midriseA.emissive,
    midriseB: midriseB.color,
    midriseBEmissive: midriseB.emissive,
    midriseC: midriseC.color,
    midriseCEmissive: midriseC.emissive,
    warmGlowSprite,
    uplightBeam,
    contactShadow,
    groundLightPool,
    dispose: () => all.forEach((t) => t.dispose()),
  };
}
