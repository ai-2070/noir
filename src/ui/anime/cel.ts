/**
 * The puzzles' pictures are painted in whole texels (puzzles/art.tsx). Here the same
 * painting becomes a cel: every patch of colour keeps its hard edge but loses its stairs.
 * Each output pixel takes the colour that weighs most among the texels around it, and the
 * two strongest are mixed only across the last pixel of the border.
 */

import { isBoard, sheetOver } from "../../engine/anime/letters";

/** How much a texel counts at a distance; narrow enough that a line of one texel survives. */
const SIGMA = 0.54;
const weigh = (d: number) => Math.exp(-(d * d) / (2 * SIGMA * SIGMA));

export function cel(src: ImageData, k: number): ImageData {
  const { width: w, height: h } = src;
  const from = new Uint32Array(src.data.buffer);
  const out = new ImageData(w * k, h * k);
  const to = new Uint32Array(out.data.buffer);
  // for each position inside a cell (the square between four texel centres), its 4 × 1 weights
  const weights = Array.from({ length: k }, (_, i) => [-1, 0, 1, 2].map((n) => weigh((i + 0.5) / k - n)));
  const half = k >> 1;
  const colors = new Uint32Array(16);
  const sums = new Float64Array(16);
  const at = (x: number, y: number) => from[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))]!;
  const cell = new Uint32Array(16);

  for (let cy = -1; cy < h; cy++) {
    for (let cx = -1; cx < w; cx++) {
      let flat = true;
      for (let i = 0; i < 16; i++) {
        cell[i] = at(cx + (i & 3) - 1, cy + (i >> 2) - 1);
        if (cell[i] !== cell[0]) flat = false;
      }
      for (let sy = 0; sy < k; sy++) {
        const y = cy * k + half + sy;
        if (y < 0 || y >= h * k) continue;
        for (let sx = 0; sx < k; sx++) {
          const x = cx * k + half + sx;
          if (x < 0 || x >= w * k) continue;
          if (flat) {
            to[y * w * k + x] = cell[0]!;
            continue;
          }
          let n = 0;
          for (let i = 0; i < 16; i++) {
            const weight = weights[sx]![i & 3]! * weights[sy]![i >> 2]!;
            let j = 0;
            while (j < n && colors[j] !== cell[i]) j++;
            if (j === n) {
              colors[n] = cell[i]!;
              sums[n++] = 0;
            }
            sums[j]! += weight;
          }
          let a = 0;
          let b = -1;
          for (let j = 1; j < n; j++) {
            if (sums[j]! > sums[a]!) {
              b = a;
              a = j;
            } else if (b < 0 || sums[j]! > sums[b]!) b = j;
          }
          const second = b < 0 ? 0 : sums[b]!;
          const share = Math.min(1, 0.5 + ((sums[a]! - second) / (sums[a]! + second)) * k * 0.32);
          to[y * w * k + x] = b < 0 || share === 1 ? colors[a]! : mix(colors[a]!, colors[b]!, share);
        }
      }
    }
  }
  return out;
}

function mix(a: number, b: number, t: number) {
  let out = 0;
  for (let s = 0; s < 32; s += 8) out |= Math.round(((a >>> s) & 255) * t + ((b >>> s) & 255) * (1 - t)) << s;
  return out >>> 0;
}

/** More colours than this and it is a photograph, which wants smoothing and not outlines. */
const PAINTED = 120;

/** Runs `paint` at its own small size and lays the result on `canvas`, `k` times as large. */
export function paintCel(
  canvas: HTMLCanvasElement,
  w: number,
  h: number,
  k: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) {
  const small = document.createElement("canvas");
  small.width = w;
  small.height = h;
  const pen = small.getContext("2d", { willReadFrequently: true });
  const ctx = canvas.getContext("2d");
  if (!pen || !ctx) return;
  pen.imageSmoothingEnabled = false;
  // whatever the painting writes is set in real type on a finer sheet, as on the signs of the sets
  isBoard(small);
  paint(pen);
  const image = pen.getImageData(0, 0, w, h);
  const colors = new Set<number>();
  for (const c of new Uint32Array(image.data.buffer)) if (colors.add(c).size > PAINTED) break;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  if (colors.size <= PAINTED) ctx.putImageData(cel(image, k), 0, 0);
  else ctx.drawImage(small, 0, 0, w * k, h * k);
  const letters = sheetOver(small)?.image as CanvasImageSource | undefined;
  if (letters) ctx.drawImage(letters, 0, 0, w * k, h * k);
}
