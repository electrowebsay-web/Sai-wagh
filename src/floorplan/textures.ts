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

export interface ProceduralTextureSet {
  oakColor: THREE.CanvasTexture;
  oakBump: THREE.CanvasTexture;
  walnutColor: THREE.CanvasTexture;
  walnutBump: THREE.CanvasTexture;
  tileColor: THREE.CanvasTexture;
  tileBump: THREE.CanvasTexture;
  terraceColor: THREE.CanvasTexture;
  terraceBump: THREE.CanvasTexture;
  concreteColor: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  marbleColor: THREE.CanvasTexture;
  marbleBump: THREE.CanvasTexture;
  plasterColor: THREE.CanvasTexture;
  plasterBump: THREE.CanvasTexture;
  stuccoColor: THREE.CanvasTexture;
  stuccoBump: THREE.CanvasTexture;
  boucleColor: THREE.CanvasTexture;
  boucleBump: THREE.CanvasTexture;
  linenColor: THREE.CanvasTexture;
  linenBump: THREE.CanvasTexture;
  leatherColor: THREE.CanvasTexture;
  leatherBump: THREE.CanvasTexture;
  velvetColor: THREE.CanvasTexture;
  ceramicColor: THREE.CanvasTexture;
  terracottaColor: THREE.CanvasTexture;
  rugColor: THREE.CanvasTexture;
  rugBump: THREE.CanvasTexture;
  tvScreenColor: THREE.CanvasTexture;
  monitorScreenColor: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  artCanvasA: THREE.CanvasTexture;
  artCanvasB: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAnisotropy: number,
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
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function makeOakTextures(aniso: number) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = mulberry32(101);
  const planks = 8;
  const plankH = size / planks;

  cCtx.fillStyle = '#bd9465';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < planks; i++) {
    const y = i * plankH;
    const toneShift = (rand() - 0.5) * 26;
    const r = Math.min(255, Math.max(0, 192 + toneShift));
    const g = Math.min(255, Math.max(0, 152 + toneShift * 0.85));
    const b = Math.min(255, Math.max(0, 108 + toneShift * 0.65));
    cCtx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
    cCtx.fillRect(0, y, size, plankH);

    // Rich European oak grain fibers
    for (let s = 0; s < 54; s++) {
      const sy = y + rand() * plankH;
      const alpha = 0.06 + rand() * 0.11;
      cCtx.strokeStyle = rand() > 0.42 ? `rgba(104, 68, 34, ${alpha})` : `rgba(232, 200, 158, ${alpha})`;
      cCtx.lineWidth = 0.8 + rand() * 1.9;
      cCtx.beginPath();
      cCtx.moveTo(0, sy);
      const midY = sy + (rand() - 0.5) * 5;
      cCtx.bezierCurveTo(size * 0.33, midY, size * 0.66, sy - (midY - sy), size, sy);
      cCtx.stroke();

      bCtx.strokeStyle = rand() > 0.5 ? `rgba(75,75,75,${alpha * 2})` : `rgba(165,165,165,${alpha * 2})`;
      bCtx.lineWidth = 1.2;
      bCtx.beginPath();
      bCtx.moveTo(0, sy);
      bCtx.lineTo(size, sy);
      bCtx.stroke();
    }

    // Occasional subtle wood knot
    if (rand() > 0.55) {
      const kx = 40 + rand() * (size - 80);
      const ky = y + 14 + rand() * (plankH - 28);
      cCtx.fillStyle = 'rgba(84, 54, 28, 0.25)';
      cCtx.beginPath();
      cCtx.ellipse(kx, ky, 9 + rand() * 8, 4 + rand() * 3, (rand() - 0.5) * 0.3, 0, Math.PI * 2);
      cCtx.fill();
    }

    // Staggered butt joint seam
    const seamX = Math.floor((rand() * 0.65 + 0.18) * size);
    cCtx.fillStyle = 'rgba(72, 48, 28, 0.46)';
    cCtx.fillRect(seamX, y, 2, plankH);
    bCtx.fillStyle = '#282828';
    bCtx.fillRect(seamX, y, 2, plankH);

    // Horizontal V-groove bevel line
    cCtx.fillStyle = 'rgba(68, 46, 26, 0.44)';
    cCtx.fillRect(0, y, size, 1.8);
    bCtx.fillStyle = '#242424';
    bCtx.fillRect(0, y, size, 2.2);
  }

  return {
    color: finalizeTexture(colorCanvas, true, aniso, 2.4, 2.4),
    bump: finalizeTexture(bumpCanvas, false, aniso, 2.4, 2.4),
  };
}

function makeWalnutTextures(aniso: number) {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = mulberry32(202);
  cCtx.fillStyle = '#4f3524';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 88; i++) {
    const y = rand() * size;
    const dark = rand() > 0.36;
    cCtx.strokeStyle = dark
      ? `rgba(30, 18, 10, ${0.18 + rand() * 0.22})`
      : `rgba(122, 84, 52, ${0.12 + rand() * 0.14})`;
    cCtx.lineWidth = 0.8 + rand() * 2.4;
    cCtx.beginPath();
    cCtx.moveTo(0, y);
    const dy1 = (rand() - 0.5) * 8;
    const dy2 = (rand() - 0.5) * 8;
    cCtx.bezierCurveTo(size * 0.35, y + dy1, size * 0.68, y + dy2, size, y);
    cCtx.stroke();

    bCtx.strokeStyle = dark ? 'rgba(65,65,65,0.35)' : 'rgba(175,175,175,0.28)';
    bCtx.lineWidth = 1.2;
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.bezierCurveTo(size * 0.35, y + dy1, size * 0.68, y + dy2, size, y);
    bCtx.stroke();
  }
  return {
    color: finalizeTexture(colorCanvas, true, aniso, 1.4, 1.4),
    bump: finalizeTexture(bumpCanvas, false, aniso, 1.4, 1.4),
  };
}

function makeTileTextures(aniso: number) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = mulberry32(303);
  const cols = 4;
  const rows = 4;
  const tw = size / cols;
  const th = size / rows;

  cCtx.fillStyle = '#c8bfb0';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#a4a4a4';
  bCtx.fillRect(0, 0, size, size);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shift = (rand() - 0.5) * 14;
      cCtx.fillStyle = `rgb(${(220 + shift) | 0},${(212 + shift) | 0},${(198 + shift) | 0})`;
      cCtx.fillRect(c * tw + 2, r * th + 2, tw - 4, th - 4);

      // Subtle limestone striations & mineral flecks
      for (let v = 0; v < 5; v++) {
        const vy = r * th + 12 + rand() * (th - 24);
        cCtx.strokeStyle = 'rgba(162,150,132,0.14)';
        cCtx.lineWidth = 2 + rand() * 3;
        cCtx.beginPath();
        cCtx.moveTo(c * tw + 4, vy);
        cCtx.lineTo((c + 1) * tw - 4, vy + (rand() - 0.5) * 8);
        cCtx.stroke();
      }
      for (let s = 0; s < 22; s++) {
        const px = c * tw + 4 + rand() * (tw - 8);
        const py = r * th + 4 + rand() * (th - 8);
        cCtx.fillStyle = rand() > 0.5 ? 'rgba(155,146,132,0.2)' : 'rgba(246,241,232,0.26)';
        cCtx.beginPath();
        cCtx.arc(px, py, 1 + rand() * 2.5, 0, Math.PI * 2);
        cCtx.fill();
      }
    }
  }

  cCtx.strokeStyle = 'rgba(122, 114, 102, 0.62)';
  cCtx.lineWidth = 3.5;
  bCtx.strokeStyle = '#282828';
  bCtx.lineWidth = 4.5;
  for (let i = 0; i <= cols; i++) {
    cCtx.beginPath();
    cCtx.moveTo(i * tw, 0);
    cCtx.lineTo(i * tw, size);
    cCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(i * tw, 0);
    bCtx.lineTo(i * tw, size);
    bCtx.stroke();
  }
  for (let j = 0; j <= rows; j++) {
    cCtx.beginPath();
    cCtx.moveTo(0, j * th);
    cCtx.lineTo(size, j * th);
    cCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, j * th);
    bCtx.lineTo(size, j * th);
    bCtx.stroke();
  }

  return {
    color: finalizeTexture(colorCanvas, true, aniso, 2.0, 2.0),
    bump: finalizeTexture(bumpCanvas, false, aniso, 2.0, 2.0),
  };
}

function makeTerraceTextures(aniso: number) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = mulberry32(404);
  const boards = 12;
  const bh = size / boards;

  cCtx.fillStyle = '#3b2e23';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#141414';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < boards; i++) {
    const y = i * bh;
    const shift = (rand() - 0.5) * 20;
    cCtx.fillStyle = `rgb(${(162 + shift) | 0},${(122 + shift * 0.8) | 0},${(82 + shift * 0.65) | 0})`;
    cCtx.fillRect(0, y + 2, size, bh - 4);
    bCtx.fillStyle = '#bdbdbd';
    bCtx.fillRect(0, y + 2, size, bh - 4);

    for (let g = 0; g < 22; g++) {
      const gy = y + 3 + rand() * (bh - 6);
      cCtx.strokeStyle = `rgba(74, 48, 28, ${0.12 + rand() * 0.14})`;
      cCtx.lineWidth = 1;
      cCtx.beginPath();
      cCtx.moveTo(0, gy);
      cCtx.lineTo(size, gy);
      cCtx.stroke();
    }
  }

  return {
    color: finalizeTexture(colorCanvas, true, aniso, 2.2, 1.0),
    bump: finalizeTexture(bumpCanvas, false, aniso, 2.2, 1.0),
  };
}

function makeConcreteTextures(aniso: number) {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = mulberry32(505);
  cCtx.fillStyle = '#bfb9ae';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 220; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * 24;
    const alpha = 0.04 + rand() * 0.06;
    cCtx.fillStyle = rand() > 0.5 ? `rgba(92,88,82,${alpha})` : `rgba(238,233,225,${alpha})`;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    bCtx.fillStyle = rand() > 0.5 ? `rgba(95,95,95,${alpha * 2})` : `rgba(165,165,165,${alpha * 2})`;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.6, 0, Math.PI * 2);
    bCtx.fill();
  }
  return {
    color: finalizeTexture(colorCanvas, true, aniso, 2, 2),
    bump: finalizeTexture(bumpCanvas, false, aniso, 2, 2),
  };
}

function makeMarbleTextures(aniso: number) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = mulberry32(606);
  cCtx.fillStyle = '#f3f0e9';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#888888';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 16; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 50 + rand() * 95;
    const grad = cCtx.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, 'rgba(186,178,166,0.2)');
    grad.addColorStop(1, 'rgba(243,240,233,0)');
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, 0, size, size);
  }

  // Calacatta Gold veining
  for (let v = 0; v < 12; v++) {
    const isGold = v % 4 === 1;
    cCtx.strokeStyle = isGold
      ? 'rgba(176, 146, 98, 0.34)'
      : v % 3 === 0
        ? 'rgba(116, 112, 106, 0.36)'
        : 'rgba(162, 156, 148, 0.22)';
    cCtx.lineWidth = v % 3 === 0 ? 2.8 : isGold ? 1.8 : 1.1;
    bCtx.strokeStyle = 'rgba(65,65,65,0.25)';
    bCtx.lineWidth = 2;

    let x = rand() * size * 0.55;
    let y = rand() * size;
    cCtx.beginPath();
    cCtx.moveTo(x, y);
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    for (let s = 0; s < 11; s++) {
      x += 28 + rand() * 34;
      y += (rand() - 0.38) * 44;
      cCtx.lineTo(x, y);
      bCtx.lineTo(x, y);
    }
    cCtx.stroke();
    bCtx.stroke();
  }
  return {
    color: finalizeTexture(colorCanvas, true, aniso, 1, 1),
    bump: finalizeTexture(bumpCanvas, false, aniso, 1, 1),
  };
}

function makePlasterTextures(aniso: number, baseHex: string, grainStrength: number, seed: number) {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = mulberry32(seed);
  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Broad subtle limewash clouds
  for (let i = 0; i < 36; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 44;
    cCtx.fillStyle = rand() > 0.5
      ? `rgba(255,252,246,${0.04 * grainStrength})`
      : `rgba(148,136,120,${0.04 * grainStrength})`;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();
  }

  for (let i = 0; i < 720; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 3.5;
    cCtx.fillStyle = rand() > 0.5
      ? `rgba(176,166,152,${0.09 * grainStrength})`
      : `rgba(255,255,252,${0.1 * grainStrength})`;
    cCtx.fillRect(x, y, w, w);
    bCtx.fillStyle = rand() > 0.5
      ? `rgba(92,92,92,${0.22 * grainStrength})`
      : `rgba(168,168,168,${0.22 * grainStrength})`;
    bCtx.fillRect(x, y, w, w);
  }

  return {
    color: finalizeTexture(colorCanvas, true, aniso, 2.5, 1.4),
    bump: finalizeTexture(bumpCanvas, false, aniso, 2.5, 1.4),
  };
}

function makeBoucleTextures(aniso: number) {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = mulberry32(808);
  cCtx.fillStyle = '#ddd4c5';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);

  // Tactile looped bouclé yarn nubs
  for (let y = 0; y < size; y += 3) {
    for (let x = 0; x < size; x += 3) {
      const n = rand();
      const lum = Math.round(196 + (n - 0.45) * 44);
      cCtx.fillStyle = `rgb(${lum},${lum - 9},${lum - 20})`;
      cCtx.beginPath();
      cCtx.arc(x + (rand() - 0.5) * 1.4, y + (rand() - 0.5) * 1.4, 1.2 + rand() * 0.9, 0, Math.PI * 2);
      cCtx.fill();

      const bVal = Math.round(80 + n * 135);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(x, y, 2, 2);
    }
  }
  return {
    color: finalizeTexture(colorCanvas, true, aniso, 3.2, 3.2),
    bump: finalizeTexture(bumpCanvas, false, aniso, 3.2, 3.2),
  };
}

function makeLinenTextures(aniso: number) {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = mulberry32(818);
  cCtx.fillStyle = '#eae3d6';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Crisp cross-hatch linen weave
  for (let i = 0; i < size; i += 4) {
    const shade = Math.round(220 + (rand() - 0.5) * 20);
    cCtx.fillStyle = `rgba(${shade},${shade - 6},${shade - 14},0.55)`;
    cCtx.fillRect(0, i, size, 2);
    cCtx.fillRect(i, 0, 2, size);

    const bShade = i % 8 === 0 ? 158 : 98;
    bCtx.fillStyle = `rgba(${bShade},${bShade},${bShade},0.5)`;
    bCtx.fillRect(0, i, size, 2);
    bCtx.fillRect(i, 0, 2, size);
  }
  return {
    color: finalizeTexture(colorCanvas, true, aniso, 3, 3),
    bump: finalizeTexture(bumpCanvas, false, aniso, 3, 3),
  };
}

function makeLeatherTextures(aniso: number) {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = mulberry32(828);
  cCtx.fillStyle = '#965d38';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Warm pull-up patina clouds
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 16 + rand() * 38;
    cCtx.fillStyle = rand() > 0.5 ? 'rgba(182,118,74,0.12)' : 'rgba(84,46,24,0.14)';
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();
  }
  // Fine pebble grain
  for (let i = 0; i < 1600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 1 + rand() * 1.4;
    const dark = rand() > 0.5;
    cCtx.fillStyle = dark ? 'rgba(72,40,20,0.18)' : 'rgba(196,136,88,0.14)';
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();
    bCtx.fillStyle = dark ? 'rgba(92,92,92,0.5)' : 'rgba(164,164,164,0.5)';
    bCtx.fillRect(x, y, 2, 2);
  }
  return {
    color: finalizeTexture(colorCanvas, true, aniso, 2, 2),
    bump: finalizeTexture(bumpCanvas, false, aniso, 2, 2),
  };
}

function makeVelvetTexture(aniso: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(838);

  ctx.fillStyle = '#4e6357';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 60; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 16 + rand() * 34;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(104,128,114,0.14)' : 'rgba(42,56,48,0.16)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(canvas, true, aniso, 2, 2);
}

function makeSpeckledTexture(aniso: number, baseHex: string, speckDark: string, speckLight: string, seed: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = rand() > 0.45 ? speckDark : speckLight;
    ctx.fillRect(rand() * size, rand() * size, 1 + rand() * 2, 1 + rand() * 2);
  }
  return finalizeTexture(canvas, true, aniso, 2, 2);
}

function makeRugTextures(aniso: number) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = mulberry32(909);
  cCtx.fillStyle = '#ddd4c4';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);

  // Hand-knotted wool weft rows
  for (let y = 0; y < size; y += 3) {
    cCtx.fillStyle = y % 6 === 0 ? 'rgba(170,158,140,0.28)' : 'rgba(244,238,228,0.24)';
    cCtx.fillRect(0, y, size, 2);
    bCtx.fillStyle = y % 6 === 0 ? '#5c5c5c' : '#a8a8a8';
    bCtx.fillRect(0, y, size, 2);
  }
  for (let i = 0; i < 900; i++) {
    cCtx.fillStyle = rand() > 0.5 ? 'rgba(146,134,116,0.14)' : 'rgba(248,244,236,0.16)';
    cCtx.fillRect(rand() * size, rand() * size, 2 + rand() * 4, 2);
  }

  // Modern architectural Berber border & abstract linework
  cCtx.strokeStyle = 'rgba(72, 64, 54, 0.52)';
  cCtx.lineWidth = 7;
  cCtx.strokeRect(30, 30, size - 60, size - 60);
  cCtx.strokeStyle = 'rgba(164, 108, 72, 0.42)';
  cCtx.lineWidth = 3;
  cCtx.strokeRect(48, 48, size - 96, size - 96);

  cCtx.strokeStyle = 'rgba(84, 76, 66, 0.28)';
  cCtx.lineWidth = 4;
  cCtx.beginPath();
  cCtx.moveTo(92, 128);
  cCtx.lineTo(420, 128);
  cCtx.moveTo(92, 384);
  cCtx.lineTo(420, 384);
  cCtx.moveTo(180, 128);
  cCtx.lineTo(332, 384);
  cCtx.stroke();

  return {
    color: finalizeTexture(colorCanvas, true, aniso, 1, 1, false),
    bump: finalizeTexture(bumpCanvas, false, aniso, 1, 1, false),
  };
}

function makeTvScreenTexture(aniso: number) {
  const w = 512;
  const h = 288;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Rich coastal sunset / architectural film still on OLED screen
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.68);
  sky.addColorStop(0, '#182436');
  sky.addColorStop(0.45, '#3b526d');
  sky.addColorStop(0.78, '#b57b5c');
  sky.addColorStop(1, '#e8be8c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Warm glowing sun near horizon
  const sun = ctx.createRadialGradient(w * 0.62, h * 0.56, 4, w * 0.62, h * 0.56, 95);
  sun.addColorStop(0, 'rgba(255, 240, 200, 0.95)');
  sun.addColorStop(0.3, 'rgba(252, 198, 128, 0.55)');
  sun.addColorStop(1, 'rgba(252, 198, 128, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  // Distant mountain ridge silhouette
  ctx.fillStyle = '#2d3a4a';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.66);
  ctx.lineTo(w * 0.16, h * 0.5);
  ctx.lineTo(w * 0.34, h * 0.6);
  ctx.lineTo(w * 0.5, h * 0.46);
  ctx.lineTo(w * 0.72, h * 0.62);
  ctx.lineTo(w * 0.88, h * 0.52);
  ctx.lineTo(w, h * 0.64);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // Foreground ocean water + shimmering sunset reflection
  const sea = ctx.createLinearGradient(0, h * 0.66, 0, h);
  sea.addColorStop(0, '#2a3c4e');
  sea.addColorStop(1, '#101822');
  ctx.fillStyle = sea;
  ctx.fillRect(0, h * 0.66, w, h * 0.34);

  for (let i = 0; i < 18; i++) {
    const ry = h * 0.69 + i * 5;
    const rw = 26 + (18 - i) * 3.5;
    ctx.fillStyle = `rgba(250, 206, 146, ${0.32 - i * 0.015})`;
    ctx.fillRect(w * 0.62 - rw / 2, ry, rw, 2);
  }

  // Subtle diagonal glass specular sheen
  const sheen = ctx.createLinearGradient(0, 0, w * 0.65, h);
  sheen.addColorStop(0, 'rgba(255,255,255,0.14)');
  sheen.addColorStop(0.35, 'rgba(255,255,255,0.03)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  return finalizeTexture(canvas, true, aniso, 1, 1, false);
}

function makeMonitorScreenTexture(aniso: number) {
  const w = 256;
  const h = 152;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#181c22';
  ctx.fillRect(0, 0, w, h);

  // Clean CAD wireframe drawing on dark studio monitor
  ctx.fillStyle = '#242a33';
  ctx.fillRect(10, 10, 56, h - 20);
  ctx.fillRect(74, 10, w - 84, h - 20);

  ctx.strokeStyle = '#7ba3bd';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(92, 28, 128, 86);
  ctx.beginPath();
  ctx.moveTo(148, 28);
  ctx.lineTo(148, 114);
  ctx.moveTo(92, 72);
  ctx.lineTo(220, 72);
  ctx.stroke();

  ctx.fillStyle = '#d4aa6a';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(18, 24 + i * 16, 36, 4);
  }
  return finalizeTexture(canvas, true, aniso, 1, 1, false);
}

function makeContactShadowTexture(aniso: number) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.14, size / 2, size / 2, size * 0.5);
  grad.addColorStop(0, 'rgba(26, 22, 18, 0.46)');
  grad.addColorStop(0.55, 'rgba(26, 22, 18, 0.2)');
  grad.addColorStop(0.85, 'rgba(26, 22, 18, 0.05)');
  grad.addColorStop(1, 'rgba(26, 22, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  return finalizeTexture(canvas, true, aniso, 1, 1, false);
}

function makeArtTexture(variant: 'a' | 'b', aniso: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#efe9de';
  ctx.fillRect(0, 0, 256, 192);

  if (variant === 'a') {
    ctx.fillStyle = '#b9724a';
    ctx.beginPath();
    ctx.arc(92, 108, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b3d38';
    ctx.fillRect(118, 38, 88, 114);
    ctx.fillStyle = '#e7dfd0';
    ctx.fillRect(138, 72, 48, 60);
    ctx.strokeStyle = '#c9a15d';
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, 216, 152);
  } else {
    ctx.fillStyle = '#3f5349';
    ctx.fillRect(26, 26, 204, 140);
    ctx.fillStyle = '#d4a672';
    ctx.beginPath();
    ctx.arc(165, 92, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f2ede4';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(46, 140);
    ctx.quadraticCurveTo(118, 60, 198, 128);
    ctx.stroke();
  }
  return finalizeTexture(canvas, true, aniso, 1, 1, false);
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextureSet {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
  const oak = makeOakTextures(maxAniso);
  const walnut = makeWalnutTextures(maxAniso);
  const tile = makeTileTextures(maxAniso);
  const terrace = makeTerraceTextures(maxAniso);
  const concrete = makeConcreteTextures(maxAniso);
  const marble = makeMarbleTextures(maxAniso);
  const plaster = makePlasterTextures(maxAniso, '#f2ede4', 0.85, 707);
  const stucco = makePlasterTextures(maxAniso, '#ded7cb', 1.45, 717);
  const boucle = makeBoucleTextures(maxAniso);
  const linen = makeLinenTextures(maxAniso);
  const leather = makeLeatherTextures(maxAniso);
  const velvetColor = makeVelvetTexture(maxAniso);
  const ceramicColor = makeSpeckledTexture(maxAniso, '#f5f1ea', 'rgba(130,122,110,0.28)', 'rgba(255,255,255,0.4)', 848);
  const terracottaColor = makeSpeckledTexture(maxAniso, '#b46945', 'rgba(110,54,30,0.28)', 'rgba(218,148,108,0.22)', 858);
  const rug = makeRugTextures(maxAniso);
  const tvScreenColor = makeTvScreenTexture(maxAniso);
  const monitorScreenColor = makeMonitorScreenTexture(maxAniso);
  const contactShadow = makeContactShadowTexture(maxAniso);
  const artCanvasA = makeArtTexture('a', maxAniso);
  const artCanvasB = makeArtTexture('b', maxAniso);

  const all: THREE.Texture[] = [
    oak.color,
    oak.bump,
    walnut.color,
    walnut.bump,
    tile.color,
    tile.bump,
    terrace.color,
    terrace.bump,
    concrete.color,
    concrete.bump,
    marble.color,
    marble.bump,
    plaster.color,
    plaster.bump,
    stucco.color,
    stucco.bump,
    boucle.color,
    boucle.bump,
    linen.color,
    linen.bump,
    leather.color,
    leather.bump,
    velvetColor,
    ceramicColor,
    terracottaColor,
    rug.color,
    rug.bump,
    tvScreenColor,
    monitorScreenColor,
    contactShadow,
    artCanvasA,
    artCanvasB,
  ];

  return {
    oakColor: oak.color,
    oakBump: oak.bump,
    walnutColor: walnut.color,
    walnutBump: walnut.bump,
    tileColor: tile.color,
    tileBump: tile.bump,
    terraceColor: terrace.color,
    terraceBump: terrace.bump,
    concreteColor: concrete.color,
    concreteBump: concrete.bump,
    marbleColor: marble.color,
    marbleBump: marble.bump,
    plasterColor: plaster.color,
    plasterBump: plaster.bump,
    stuccoColor: stucco.color,
    stuccoBump: stucco.bump,
    boucleColor: boucle.color,
    boucleBump: boucle.bump,
    linenColor: linen.color,
    linenBump: linen.bump,
    leatherColor: leather.color,
    leatherBump: leather.bump,
    velvetColor,
    ceramicColor,
    terracottaColor,
    rugColor: rug.color,
    rugBump: rug.bump,
    tvScreenColor,
    monitorScreenColor,
    contactShadow,
    artCanvasA,
    artCanvasB,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
