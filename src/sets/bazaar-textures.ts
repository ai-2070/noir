/** Procedural textures of the Istanbul set. 16 texels per unit, palette inks only. */
import { C } from "../engine/palette";
import { write } from "../engine/anime/letters";
import { lettering } from "../engine/samples";
import { cached, line, makeCanvas, pick, rect, rng, speckle, toTexture, WALL_H } from "../engine/textures";
import { drawPixelText, textWidth } from "../engine/pixelFont";

const H = Math.round(WALL_H * 16);
type Ctx = CanvasRenderingContext2D;

/** A four-petal rosette, the motif painted above the arches and laid in the tiles. */
function rosette(ctx: Ctx, cx: number, cy: number, petal: string, core: string) {
  for (const [dx, dy] of [
    [0, -2],
    [-2, 0],
    [2, 0],
    [0, 2],
  ]) {
    rect(ctx, cx + dx, cy + dy, 1, 1, petal);
    rect(ctx, cx + dx / 2, cy + dy / 2, 1, 1, petal);
  }
  rect(ctx, cx, cy, 1, 1, core);
}

/** Whitewash below, a painted border, and the ochre of the vault springing above it. 4u repeat. */
export function bazaarWallTexture() {
  return cached("bz-wall", () => {
    const W = 64;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(71);
    rect(ctx, 0, 0, W, H, C.grey4);
    speckle(ctx, W, H, r, [C.grey3, C.grey5], 0.05);
    // the foot of the vault: ochre, with a trailing scroll
    rect(ctx, 0, 0, W, 17, C.brass2);
    speckle(ctx, W, 17, r, [C.wood6, C.brass3], 0.08);
    for (let x = 0; x < W; x++) {
      const y = 7 + Math.round(Math.sin((x / W) * Math.PI * 4) * 3);
      rect(ctx, x, y, 1, 1, C.blue1);
      if (x % 16 === 4) rosette(ctx, x, y + 4, C.blue2, C.red4);
      if (x % 16 === 12) rosette(ctx, x, y - 4, C.red3, C.grey6);
    }
    // the blue-and-white border the painters ran along every edge
    rect(ctx, 0, 17, W, 5, C.grey6);
    rect(ctx, 0, 17, W, 1, C.red2);
    rect(ctx, 0, 21, W, 1, C.blue0);
    for (let x = 0; x < W; x += 4) {
      rect(ctx, x, 19, 2, 1, C.blue1);
      rect(ctx, x + 2, 18 + ((x / 4) % 2) * 2, 1, 1, C.blue2);
    }
    // damp and hand grease lower down
    for (let i = 0; i < 60; i++)
      rect(ctx, Math.floor(r() * W), H - 6 - Math.floor(r() * r() * 22), 1, 2 + Math.floor(r() * 4), C.grey3);
    rect(ctx, 0, H - 5, W, 5, C.grey2);
    rect(ctx, 0, H - 5, W, 1, C.grey3);
    return toTexture(canvas);
  });
}

/** One wave of the painted end walls: a red tulip under white wings, on blue-violet. */
function wave(ctx: Ctx, x: number, y: number) {
  rect(ctx, x + 4, y + 1, 2, 5, C.red4);
  rect(ctx, x + 3, y + 3, 4, 2, C.red4);
  rect(ctx, x + 1, y + 4, 2, 1, C.grey6);
  rect(ctx, x, y + 5, 2, 1, C.grey5);
  rect(ctx, x + 7, y + 4, 2, 1, C.grey6);
  rect(ctx, x + 8, y + 5, 2, 1, C.grey5);
}

/** The band painted on the face of the great arches; u runs along the arch, one repeat a unit. */
export function archBandTexture() {
  return cached("bz-arch-band", () => {
    const { canvas, ctx } = makeCanvas(16, 12);
    rect(ctx, 0, 0, 16, 12, C.blue0);
    rect(ctx, 0, 0, 16, 1, C.grey6);
    rect(ctx, 0, 11, 16, 1, C.grey6);
    rect(ctx, 0, 1, 16, 1, C.blue2);
    rect(ctx, 0, 10, 16, 1, C.blue2);
    // tulip and scroll by turns
    rect(ctx, 3, 3, 2, 6, C.red4);
    rect(ctx, 2, 4, 4, 3, C.red4);
    rect(ctx, 3, 5, 2, 1, C.brass3);
    for (const [x, y] of [
      [9, 4],
      [10, 3],
      [11, 3],
      [12, 4],
      [12, 5],
      [11, 6],
      [10, 6],
      [9, 7],
      [9, 8],
      [10, 9],
      [13, 8],
      [7, 6],
    ])
      rect(ctx, x!, y!, 1, 1, C.grey6);
    return toTexture(canvas);
  });
}

/**
 * The end wall of the vault, half an ellipse W by h: the outer ring is the vault
 * itself, ochre with its long skylights, and inside it the blue-violet wall with
 * a small arched window.
 */
export function lunetteTexture(w: number, h: number) {
  return cached(`bz-lunette-${w}x${h}`, () => {
    const W = Math.round(w * 16);
    const Hh = Math.round(h * 16);
    const { canvas, ctx } = makeCanvas(W, Hh);
    const r = rng(17);
    rect(ctx, 0, 0, W, Hh, C.blue1);
    for (let y = 0; y < Hh; y += 7) for (let x = (y / 7) % 2 ? -5 : 0; x < W; x += 10) wave(ctx, x, y);
    for (let y = 0; y < Hh; y++)
      for (let x = 0; x < W; x++) {
        const dx = (x + 0.5 - W / 2) / (W / 2);
        const dy = (Hh - y - 0.5) / Hh;
        const d = Math.hypot(dx, dy);
        const a = Math.atan2(dy, Math.abs(dx));
        if (d < 0.6) continue;
        let c: string = r() < 0.08 ? C.wood7 : C.brass2;
        if (d < 0.64 || d > 0.96) c = C.grey6;
        else if (d < 0.67 || d > 0.93) c = (x + y) % 3 ? C.blue1 : C.grey6;
        // the skylights in the flanks, daylight behind them
        else if (Math.abs(a - 0.62) < 0.15) c = d < 0.71 || d > 0.89 || Math.abs(a - 0.62) > 0.11 ? C.blue1 : C.grey6;
        // the medallion at the crown
        else if (a > 1.28 && d > 0.7 && d < 0.9) c = (x * 3 + y * 5) % 4 ? C.green4 : C.grey6;
        rect(ctx, x, y, 1, 1, c);
      }
    return toTexture(canvas, false);
  });
}

/** Rings, chains and coins on dark velvet under a jeweller's glass, seen from above. */
export function goldTexture(seed: number) {
  return cached(`bz-gold-${seed}`, () => {
    const { canvas, ctx } = makeCanvas(12, 48);
    const r = rng(seed);
    rect(ctx, 0, 0, 12, 48, C.wood2);
    for (let y = 1; y < 48; y += 8) {
      rect(ctx, 1, y, 10, 6, r() < 0.5 ? C.red2 : C.blue0);
      for (let i = 0; i < 12; i++)
        rect(
          ctx,
          2 + (i % 4) * 2 + Math.floor(r() * 2),
          y + 1 + Math.floor(i / 4) * 2,
          1,
          1,
          r() < 0.35 ? C.light : C.brass3,
        );
    }
    return toTexture(canvas, false);
  });
}

/** Book covers laid out flat, tight as tiles. */
export function coversTexture(w: number, h: number, seed: number) {
  return cached(`bz-covers-${w}x${h}-${seed}`, () => {
    const W = Math.round(w * 16);
    const Hh = Math.round(h * 16);
    const { canvas, ctx } = makeCanvas(W, Hh);
    const r = rng(seed * 31 + 7);
    const inks = [C.red3, C.red4, C.blue1, C.blue2, C.green3, C.grey5, C.grey6, C.wood5, C.brass2, C.green2, C.grey4];
    rect(ctx, 0, 0, W, Hh, C.wood1);
    for (let y = 0; y < Hh - 4; y += 8)
      for (let x = 0; x < W - 3;) {
        const cw = 4 + Math.floor(r() * 3);
        const ch = 6 + Math.floor(r() * 2);
        const c = inks[Math.floor(r() * inks.length)]!;
        const pale = c === C.grey5 || c === C.grey6 || c === C.grey4;
        rect(ctx, x, y + 8 - ch, Math.min(cw, W - x), ch - 1, c);
        rect(ctx, x + 1, y + 10 - ch, Math.max(1, cw - 2), 1, pale ? C.red3 : C.grey6);
        if (r() < 0.6) rect(ctx, x + 1, y + 12 - ch, Math.max(1, cw - 3), 2, pale ? C.blue1 : C.brass3);
        rect(ctx, x, y + 7, Math.min(cw, W - x), 1, C.ink3);
        x += cw + 1;
      }
    return toTexture(canvas, false);
  });
}

/** Yellow and red halves: May 2006, Galatasaray champions, and every street hung with it. */
export function championsTexture() {
  return cached("bz-champions", () => {
    const { canvas, ctx } = makeCanvas(20, 26);
    rect(ctx, 0, 0, 10, 26, C.brass3);
    rect(ctx, 10, 0, 10, 26, C.red4);
    for (const x of [3, 7, 13, 17]) rect(ctx, x, 1, 1, 25, x < 10 ? C.brass2 : C.red3);
    rect(ctx, 0, 0, 20, 1, C.grey5);
    return toTexture(canvas, false);
  });
}

/** Blue-and-white plates on a dark cloth. */
export function platesTexture() {
  return cached("bz-plates", () => {
    const { canvas, ctx } = makeCanvas(32, 16);
    rect(ctx, 0, 0, 32, 16, C.red1);
    const r = rng(9);
    for (let i = 0; i < 8; i++) {
      const cx = 4 + (i % 4) * 8;
      const cy = 4 + Math.floor(i / 4) * 8;
      const rim = [C.blue2, C.neonTeal, C.blue1, C.red4][Math.floor(r() * 4)]!;
      for (let y = -3; y <= 3; y++)
        for (let x = -3; x <= 3; x++) {
          const d = x * x + y * y;
          if (d <= 11) rect(ctx, cx + x, cy + y, 1, 1, d > 6 ? rim : d < 2 ? C.red4 : C.grey6);
        }
    }
    return toTexture(canvas);
  });
}

/** Falls from full to nothing along v, for light shafts drawn additively. */
export function shaftTexture() {
  return cached("bz-shaft", () => {
    const { canvas, ctx } = makeCanvas(8, 32);
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 8; x++) {
        const v = Math.min(1, (y + 1) / 5) * (1 - y / 40) * (x === 0 || x === 7 ? 0.5 : 1);
        const g = Math.round(255 * v);
        rect(ctx, x, y, 1, 1, `rgb(${g},${g},${g})`);
      }
    return toTexture(canvas, false);
  });
}

/** The booksellers' court: big soft-grey ashlar. 4u repeat. */
export function courtyardWallTexture() {
  return cached("bz-stone", () => {
    const W = 64;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(83);
    rect(ctx, 0, 0, W, H, C.grey2);
    speckle(ctx, W, H, r, [C.grey3, C.grey1], 0.2);
    for (let y = 0, row = 0; y < H; y += 12, row++) {
      rect(ctx, 0, y, W, 1, C.grey0);
      for (let x = row % 2 ? 12 : 0; x < W; x += 24) {
        rect(ctx, x, y, 1, 12, C.grey0);
        rect(ctx, x + 1, y + 1, 10, 1, C.grey3);
      }
    }
    rect(ctx, 0, H - 8, W, 8, C.grey1);
    rect(ctx, 0, H - 8, W, 1, C.grey3);
    // moss at the foot
    for (let i = 0; i < 80; i++) rect(ctx, Math.floor(r() * W), H - 1 - Math.floor(r() * r() * 14), 1, 1, C.green2);
    return toTexture(canvas);
  });
}

/** Big pale slabs, worn shiny down the middle of the street. 8u repeat. */
export function bazaarFloorTexture() {
  return cached("bz-floor", () => {
    const S = 128;
    const { canvas, ctx } = makeCanvas(S, S);
    const r = rng(97);
    for (let row = 0; row < 8; row++) {
      const y = row * 16;
      const off = (row % 2) * 16 + 4;
      for (let i = 0; i < 4; i++) {
        const x = off + i * 32;
        const tone = pick(r, [C.grey3, C.grey3, C.grey3, C.grey4]);
        for (let j = 0; j < 32; j++) {
          const px = (x + j) % S;
          rect(ctx, px, y, 1, 16, j === 31 ? C.grey2 : tone);
          rect(ctx, px, y + 15, 1, 1, C.grey2);
        }
        // a worn shine lying along the slab
        for (let n = 0; n < 5; n++)
          rect(
            ctx,
            (x + 3 + Math.floor(r() * 20)) % S,
            y + 2 + Math.floor(r() * 11),
            3 + Math.floor(r() * 6),
            1,
            C.grey4,
          );
      }
    }
    speckle(ctx, S, S, r, [C.grey2, C.grey4], 0.02);
    return toTexture(canvas);
  });
}

/** Small setts laid in fans, as in the booksellers' court. 4u repeat. */
export function cobbleTexture() {
  return cached("bz-cobble", () => {
    const S = 64;
    const { canvas, ctx } = makeCanvas(S, S);
    const r = rng(101);
    rect(ctx, 0, 0, S, S, C.grey0);
    for (let gx = 0; gx < S; gx += 4) {
      // each course bends down to the middle of its fan
      const bend = Math.round(Math.sin(((gx % 32) / 32) * Math.PI) * 6);
      for (let gy = 0; gy < S; gy += 4) {
        const c = pick(r, [C.grey1, C.grey2, C.grey2, C.grey2, C.grey3]);
        rect(ctx, gx, (gy + bend) % S, 3, 1, c);
        rect(ctx, gx, (gy + bend + 1) % S, 3, 1, c);
        rect(ctx, gx, (gy + bend + 2) % S, 3, 1, c);
      }
    }
    speckle(ctx, S, S, r, [C.green1], 0.01);
    return toTexture(canvas);
  });
}

/** A flat-woven kilim with stepped diamonds. */
export function kilimTexture(wUnits: number, hUnits: number, field: "red" | "teal") {
  return cached(`bz-kilim-${wUnits}x${hUnits}-${field}`, () => {
    const W = Math.round(wUnits * 16);
    const Hh = Math.round(hUnits * 16);
    const { canvas, ctx } = makeCanvas(W, Hh);
    const r = rng(W + Hh);
    const base = field === "red" ? C.red3 : C.green3;
    const alt = field === "red" ? C.blue1 : C.red2;
    rect(ctx, 0, 0, W, Hh, base);
    for (let y = 1; y < Hh; y += 3) rect(ctx, 0, y, 2, 1, C.grey4);
    for (let y = 1; y < Hh; y += 3) rect(ctx, W - 2, y, 2, 1, C.grey4);
    rect(ctx, 2, 1, W - 4, 2, C.ink4);
    rect(ctx, 2, Hh - 3, W - 4, 2, C.ink4);
    for (let x = 4; x < W - 4; x += 6) {
      rect(ctx, x, 4, 3, 2, C.brass2);
      rect(ctx, x, Hh - 6, 3, 2, C.brass2);
    }
    for (let cx = 16; cx < W - 8; cx += 20) {
      const cy = Math.floor(Hh / 2);
      for (let s = 0; s < 4; s++) {
        const c = [alt, C.grey5, C.brass2, C.ink3][s];
        const rad = 9 - s * 2;
        for (let dy = -rad; dy <= rad; dy++) {
          const half = rad - Math.abs(dy);
          rect(ctx, cx - half, cy + dy, half * 2 + 1, 1, c);
        }
      }
    }
    speckle(ctx, W, Hh, r, [C.wood2], 0.04);
    return toTexture(canvas, false);
  });
}

/** Coloured glass mosaic for a lantern body. */
export function mosaicTexture(hue: "teal" | "amber" | "red" | "blue") {
  return cached("bz-mosaic-" + hue, () => {
    const W = 24;
    const Hh = 8;
    const { canvas, ctx } = makeCanvas(W, Hh);
    const r = rng(hue.length * 7 + hue.charCodeAt(0));
    const ramp = {
      teal: [C.neonTeal, C.green4, C.neonTealLt, C.blue3],
      amber: [C.brass3, C.wood7, C.skin1, C.red5],
      red: [C.red5, C.red4, C.brass3, C.neonPink],
      blue: [C.blue3, C.blue2, C.neonTeal, C.blue4],
    }[hue];
    rect(ctx, 0, 0, W, Hh, C.ink2);
    for (let y = 0; y < Hh; y += 2)
      for (let x = (y / 2) % 2; x < W; x += 2) rect(ctx, x, y, 2, 2, ramp[Math.floor(r() * ramp.length)]);
    for (let x = 0; x < W; x += 4) rect(ctx, x, 0, 1, Hh, C.brass0);
    return toTexture(canvas, false);
  });
}

/** Outside the Nuruosmaniye gate: the mosque's marble outer gate, its dome, planes and people. */
export function gateViewTexture() {
  return cached("bz-gate-view", () => {
    const W = 52;
    const Hh = 54;
    const { canvas, ctx } = makeCanvas(W, Hh);
    const r = rng(5);
    rect(ctx, 0, 0, W, Hh, C.blue4);
    rect(ctx, 0, 0, W, 8, C.blue3);
    // the great dome on its tall arch, and one fluted minaret
    for (let y = 0; y < 11; y++) {
      const half = Math.round(Math.sqrt(1 - ((10 - y) / 11) ** 2) * 13);
      rect(ctx, 22 - half, 6 + y, half * 2, 1, C.grey3);
      rect(ctx, 22 - half, 6 + y, 2, 1, C.grey4);
    }
    rect(ctx, 21, 3, 2, 3, C.brass2);
    rect(ctx, 11, 17, 22, 8, C.grey4);
    for (let x = 13; x < 32; x += 4) rect(ctx, x, 19, 2, 4, C.blue2);
    rect(ctx, 41, 2, 3, 26, C.grey5);
    rect(ctx, 40, 12, 5, 2, C.grey3);
    rect(ctx, 42, 0, 1, 3, C.grey3);
    // the outer court's marble gate
    rect(ctx, 0, 25, W, 13, C.grey4);
    rect(ctx, 12, 22, 20, 16, C.grey6);
    for (let y = 0; y < 13; y++) {
      const half = y < 4 ? [2, 4, 5, 5][y]! : 5;
      rect(ctx, 22 - half, 25 + y, half * 2, 1, C.blue1);
    }
    // two planes and a red-and-white parasol
    for (let i = 0; i < 90; i++) {
      const left = i % 2;
      rect(
        ctx,
        (left ? 0 : 40) + Math.floor(r() * 11),
        15 + Math.floor(r() * 13),
        2,
        1,
        pick(r, [C.green4, C.green5, C.green3]),
      );
    }
    rect(ctx, 5, 28, 2, 11, C.wood3);
    rect(ctx, 46, 28, 2, 11, C.wood3);
    for (let i = 0; i < 12; i++) rect(ctx, 35 + i, 33 - (i > 2 && i < 9 ? 1 : 0), 1, 3, i % 4 < 2 ? C.red4 : C.grey6);
    rect(ctx, 41, 36, 1, 7, C.grey2);
    // the little square, and people crossing it
    rect(ctx, 0, 38, W, 16, C.wood7);
    for (let y = 40; y < Hh; y += 3) rect(ctx, 0, y, W, 1, C.wood6);
    for (const [x, y, c] of [
      [9, 36, C.blue1],
      [15, 38, C.red3],
      [27, 36, C.grey6],
      [32, 39, C.ink3],
      [20, 37, C.green3],
    ] as const) {
      rect(ctx, x + 1, y, 2, 2, C.wood4);
      rect(ctx, x, y + 2, 4, 5, c);
      rect(ctx, x + 1, y + 7, 1, 4, C.ink2);
      rect(ctx, x + 2, y + 7, 1, 4, C.ink3);
      line(ctx, x + 4, y + 11, x + 9, y + 12, C.wood5);
    }
    return toTexture(canvas, false);
  });
}

/** At sign size the 3x5 M, N, V and W collapse into each other, so boards cut them wider. */
const WIDE: Record<string, string[]> = {
  M: ["10001", "11011", "10101", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001"],
  V: ["10001", "10001", "01010", "01010", "00100"],
  W: ["10001", "10001", "10101", "11011", "10001"],
};

/** A painted shop board in the bitmap font. */
export function boardTexture(text: string, fg: string = C.brass3, bg: string = C.green1) {
  return cached(`bz-board-${text}-${fg}-${bg}`, () => {
    const chars = [...text.normalize("NFC")];
    const wide = chars.filter((ch) => WIDE[ch]).length;
    const W = textWidth(text) + wide * 2 + 8;
    const Hh = 13;
    const { canvas, ctx } = makeCanvas(W, Hh);
    lettering(ctx);
    rect(ctx, 0, 0, W, Hh, C.brass1);
    rect(ctx, 1, 1, W - 2, Hh - 2, bg);
    if (write(ctx, text, { x: 4, y: 5, w: W - 8, h: 5 }, fg)) return toTexture(canvas, false);
    let x = 4;
    for (const ch of chars) {
      const glyph = WIDE[ch];
      if (glyph)
        glyph.forEach((row, j) => [...row].forEach((bit, i) => bit === "1" && rect(ctx, x + i, 5 + j, 1, 1, fg)));
      else drawPixelText(ctx, ch, x, 5, fg);
      x += glyph ? 6 : 4;
    }
    return toTexture(canvas, false);
  });
}

/** Turkish flag above the police desk. */
export function flagTexture() {
  return cached("bz-flag", () => {
    const { canvas, ctx } = makeCanvas(24, 16);
    rect(ctx, 0, 0, 24, 16, C.red4);
    for (let y = -4; y <= 4; y++)
      for (let x = -4; x <= 4; x++) {
        if (x * x + y * y <= 17 && (x - 2) * (x - 2) + y * y > 11) rect(ctx, 9 + x, 8 + y, 1, 1, C.grey6);
      }
    rect(ctx, 15, 6, 1, 5, C.grey6);
    rect(ctx, 13, 8, 5, 1, C.grey6);
    rect(ctx, 14, 7, 3, 3, C.grey6);
    return toTexture(canvas, false);
  });
}

/** A soft oval, for light lying on polished stone. Drawn additively. */
export function glossTexture() {
  return cached("bz-gloss", () => {
    const { canvas, ctx } = makeCanvas(24, 24);
    for (let y = 0; y < 24; y++)
      for (let x = 0; x < 24; x++) {
        const d = Math.hypot((x - 11.5) / 12, (y - 11.5) / 12);
        const g = Math.round(255 * Math.max(0, 1 - d));
        rect(ctx, x, y, 1, 1, `rgb(${g},${g},${g})`);
      }
    return toTexture(canvas, false);
  });
}
