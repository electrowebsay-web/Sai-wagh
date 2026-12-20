import { UploadedPlanState } from './types';

export interface WallRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Downsamples an uploaded floor plan image and extracts thick structural walls
 * using luminance thresholding + isolated-noise cleanup + greedy 2D rectangle merging.
 * Coordinates returned are normalized [0..1] across image width/height.
 */
export function extractWallsFromImage(
  img: HTMLImageElement,
  threshold: number,
  invert: boolean,
  maxGrid = 148,
): { rects: WallRect[]; widthPx: number; heightPx: number; aspect: number; suggestedInvert: boolean } {
  const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const gridW = aspect >= 1 ? maxGrid : Math.max(40, Math.round(maxGrid * aspect));
  const gridH = aspect >= 1 ? Math.max(40, Math.round(maxGrid / aspect)) : maxGrid;

  const canvas = document.createElement('canvas');
  canvas.width = gridW;
  canvas.height = gridH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, gridW, gridH);
  ctx.drawImage(img, 0, 0, gridW, gridH);

  const data = ctx.getImageData(0, 0, gridW, gridH).data;
  const lum = new Float32Array(gridW * gridH);
  let darkCount = 0;

  for (let i = 0; i < gridW * gridH; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const a = data[i * 4 + 3] / 255;
    // Composite transparent pixels over white
    const rr = r * a + 255 * (1 - a);
    const gg = g * a + 255 * (1 - a);
    const bb = b * a + 255 * (1 - a);
    const l = 0.299 * rr + 0.587 * gg + 0.114 * bb;
    lum[i] = l;
    if (l < 110) darkCount++;
  }

  const suggestedInvert = darkCount / (gridW * gridH) > 0.52;

  // Threshold into binary wall mask
  const raw = new Uint8Array(gridW * gridH);
  for (let i = 0; i < gridW * gridH; i++) {
    const isWall = invert ? lum[i] > 255 - threshold : lum[i] < threshold;
    raw[i] = isWall ? 1 : 0;
  }

  // Light despeckle: drop isolated single pixels with < 2 orthogonal/diagonal neighbors
  const mask = new Uint8Array(gridW * gridH);
  for (let y = 0; y < gridH; y++) {
    for (let x = 0; x < gridW; x++) {
      const idx = y * gridW + x;
      if (!raw[idx]) continue;
      let neighbors = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < gridW && ny >= 0 && ny < gridH) {
            neighbors += raw[ny * gridW + nx];
          }
        }
      }
      if (neighbors >= 2) mask[idx] = 1;
    }
  }

  // Greedy 2D rectangle merging to minimize draw calls & produce crisp wall segments
  const visited = new Uint8Array(gridW * gridH);
  const rects: WallRect[] = [];

  for (let y = 0; y < gridH; y++) {
    for (let x = 0; x < gridW; x++) {
      const idx = y * gridW + x;
      if (!mask[idx] || visited[idx]) continue;

      // Expand width
      let rw = 1;
      while (x + rw < gridW && mask[y * gridW + x + rw] && !visited[y * gridW + x + rw]) {
        rw++;
      }

      // Expand height while every cell in row slice is unvisited wall
      let rh = 1;
      while (y + rh < gridH) {
        let rowOk = true;
        for (let dx = 0; dx < rw; dx++) {
          const cIdx = (y + rh) * gridW + (x + dx);
          if (!mask[cIdx] || visited[cIdx]) {
            rowOk = false;
            break;
          }
        }
        if (!rowOk) break;
        rh++;
      }

      // Mark visited
      for (let dy = 0; dy < rh; dy++) {
        for (let dx = 0; dx < rw; dx++) {
          visited[(y + dy) * gridW + (x + dx)] = 1;
        }
      }

      rects.push({
        x: x / gridW,
        y: y / gridH,
        w: rw / gridW,
        h: rh / gridH,
      });
    }
  }

  return {
    rects,
    widthPx: img.naturalWidth,
    heightPx: img.naturalHeight,
    aspect,
    suggestedInvert,
  };
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode floor plan image.'));
    img.src = src;
  });
}

export async function processUploadedFloorPlanFile(file: File): Promise<UploadedPlanState> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the uploaded file.'));
    reader.readAsDataURL(file);
  });

  const img = await loadImageElement(dataUrl);
  const initialThreshold = 132;
  const probe = extractWallsFromImage(img, initialThreshold, false);
  const invert = probe.suggestedInvert;
  const result = invert ? extractWallsFromImage(img, initialThreshold, true) : probe;

  const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Uploaded Plan';

  return {
    id: `uploaded-${Date.now()}`,
    name: cleanName,
    imageUrl: dataUrl,
    widthPx: result.widthPx,
    heightPx: result.heightPx,
    aspect: result.aspect,
    threshold: initialThreshold,
    invert,
    overlayOpacity: 0.92,
    worldWidth: 14.0,
    rects: result.rects,
  };
}
