/**
 * Lettering that survives the camera. The font is five texels tall, so a face
 * seen at the camera's 56 degrees loses rows (a B turns into an R). These
 * plates are tipped back to face the lens: one texel, one art pixel.
 */
import * as THREE from "three";
import type { Kit } from "../engine/kit";
import { toon } from "../engine/materials";
import { C } from "../engine/palette";
import { drawPixelText } from "../engine/pixelFont";
import { write } from "../engine/anime/letters";
import { lettering } from "../engine/samples";
import { cached, makeCanvas, rect, toTexture } from "../engine/textures";

/** How far a plate leans back. A little short of the pitch, to stay near the wall. */
const TILT = 0.85;

/**
 * Halfway between the play camera's 56 degrees and an arrival view's ten: a
 * plate leaning so reads from both. Arrival views show fewer than 16 art pixels
 * to the unit (as few as nine far off), so what they see is hung at a `scale` of
 * 1.5 to 2: under one art pixel per texel, rows and columns of letters vanish.
 */
export const BOTH_VIEWS = 0.55;

/** K, M, N, V and W in three texels read as other letters: here they get room. */
const WIDE: Record<string, string[]> = {
  K: ["1001", "1010", "1100", "1010", "1001"],
  M: ["10001", "11011", "10101", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001"],
  V: ["10001", "10001", "01010", "01010", "00100"],
  W: ["10001", "10001", "10101", "11011", "10001"],
};

const advance = (c: string) => (WIDE[c]?.[0]!.length ?? 3) + 1;

export function signTextWidth(text: string) {
  return [...text].reduce((sum, c) => sum + advance(c), -1);
}

/** The 3x5 font with the wide letters; `y` is the top of the capitals. */
export function drawSignText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) {
  lettering(ctx);
  if (write(ctx, text, { x, y, w: signTextWidth(text), h: 5 }, color)) return;
  for (const c of text) {
    const rows = WIDE[c];
    if (!rows) drawPixelText(ctx, c, x, y, color);
    else
      for (const [dy, row] of rows.entries()) {
        for (const [dx, on] of [...row].entries()) if (on === "1") rect(ctx, x + dx, y + dy, 1, 1, color);
      }
    x += advance(c);
  }
}

/**
 * Capitals on a bordered plate, one line or several. A line is eleven texels
 * high: two rows above the letters are kept for accents, clear of the edge.
 */
export function plateTexture(text: string | string[], fg: string, bg: string, edge: string = C.ink1) {
  const lines = typeof text === "string" ? [text] : text;
  return cached(`sign-${lines.join("/")}-${fg}-${bg}-${edge}`, () => {
    const widest = Math.max(...lines.map(signTextWidth));
    const W = widest + 4;
    const H = 11 + (lines.length - 1) * 9;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, edge);
    rect(ctx, 1, 1, W - 2, H - 2, bg);
    for (const [i, line] of lines.entries()) {
      drawSignText(ctx, line, 2 + Math.floor((widest - signTextWidth(line)) / 2), 4 + i * 9, fg);
    }
    return toTexture(canvas, false);
  });
}

/**
 * Hangs a plate in the kit's current frame: origin at the middle of its bottom
 * edge, on the face it is fixed to. A `lit` plate carries its own light, for
 * signs that must be found in an unlit corner.
 */
export function signPlate(k: Kit, tex: THREE.Texture, opts: { lit?: boolean; scale?: number; tilt?: number } = {}) {
  const img = tex.image as { width: number; height: number };
  const scale = opts.scale ?? 1;
  const w = (img.width / 16) * 1.04 * scale;
  const tilt = opts.tilt ?? TILT;
  // a plate that leans less than the camera looks down is drawn taller to make up for it
  const h = (img.height / 16) * 1.04 * scale * (tilt < TILT ? 1.1 : 1);
  const y = (h / 2) * Math.cos(tilt) + 0.02;
  const z = (h / 2) * Math.sin(tilt) + 0.05;
  const rot: [number, number, number] = [-tilt, 0, 0];
  k.add(new THREE.BoxGeometry(w + 0.06, h + 0.06, 0.04), 0, y, z, toon(C.ink1), { rot });
  let face: THREE.Material = toon("#ffffff", { map: tex, emissive: C.ink3 });
  if (opts.lit) {
    const own = new THREE.MeshBasicMaterial({ map: tex });
    own.color.setScalar(1.5);
    face = own;
  }
  k.add(new THREE.PlaneGeometry(w, h), 0, y + Math.sin(tilt) * 0.026, z + Math.cos(tilt) * 0.026, face, {
    rot,
    cast: false,
  });
}

/** Capitals five texels by seven, for a name painted large on a building. */
const BIG: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  N: ["10001", "11001", "11001", "10101", "10011", "10011", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
};

/**
 * A large name plate at `scale` texels to a font dot: every letter is the same
 * width, which the three-texel font with its wide N cannot manage. Á takes its
 * accent in the two rows above.
 */
export function bigPlateTexture(text: string, fg: string, bg: string, scale = 2) {
  return cached(`big-${text}-${fg}-${bg}-${scale}`, () => {
    const letters = [...text.normalize("NFD")].filter((c) => c !== "\u0301");
    const acute = [...text.normalize("NFD")];
    const W = letters.length * 6 - 1 + 6;
    const H = 13;
    const { canvas, ctx } = makeCanvas(W * scale, H * scale);
    lettering(ctx);
    ctx.scale(scale, scale);
    rect(ctx, 0, 0, W, H, bg);
    if (write(ctx, text, { x: 3, y: 4, w: W - 6, h: 7 }, fg)) return toTexture(canvas, false);
    let i = 0;
    for (const c of acute) {
      if (c === "\u0301") {
        const x = 3 + (i - 1) * 6;
        rect(ctx, x + 3, 1, 1, 1, fg);
        rect(ctx, x + 2, 2, 1, 1, fg);
        continue;
      }
      const rows = BIG[c];
      if (!rows) throw new Error(`no big glyph for ${c}`);
      for (const [y, row] of rows.entries())
        for (const [x, on] of [...row].entries()) if (on === "1") rect(ctx, 3 + i * 6 + x, 4 + y, 1, 1, fg);
      i++;
    }
    return toTexture(canvas, false);
  });
}
