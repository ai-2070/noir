/** Procedural textures of the Istanbul set. 16 texels per unit, palette inks only. */
import { C } from "../engine/palette";
import { cached, line, makeCanvas, rect, rng, speckle, toTexture, WALL_H } from "../engine/textures";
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

/** Ochre plaster with painted vines over a teal tile dado. 4u repeat. */
export function bazaarWallTexture() {
  return cached("bz-wall", () => {
    const W = 64;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(71);
    rect(ctx, 0, 0, W, H, C.wood5);
    speckle(ctx, W, H, r, [C.wood6, C.wood4], 0.12);
    // painted band under the cornice
    rect(ctx, 0, 0, W, 6, C.red2);
    rect(ctx, 0, 6, W, 1, C.brass2);
    for (let x = 4; x < W; x += 8) rosette(ctx, x, 3, C.grey5, C.brass3);
    // trailing vine
    for (let x = 0; x < W; x++) {
      const y = 14 + Math.round(Math.sin((x / W) * Math.PI * 4) * 3);
      rect(ctx, x, y, 1, 1, C.green3);
      if (x % 8 === 4) rosette(ctx, x, y + 5, C.blue2, C.red4);
      if (x % 8 === 0) {
        rect(ctx, x, y - 3, 2, 2, C.green4);
        rect(ctx, x + 1, y - 2, 1, 2, C.green2);
      }
    }
    // small rosettes on the field
    for (let y = 30; y < 46; y += 12)
      for (let x = 8; x < W; x += 16) rosette(ctx, x + (y % 24 ? 8 : 0), y, C.red3, C.brass2);
    // tile dado
    const top = H - 24;
    rect(ctx, 0, top - 2, W, 2, C.grey5);
    rect(ctx, 0, top, W, 24, C.blue1);
    for (let y = top; y < H - 4; y += 8)
      for (let x = 0; x < W; x += 8) {
        rect(ctx, x, y, 8, 8, (x / 8 + (y - top) / 8) % 2 ? C.blue1 : C.green3);
        rosette(ctx, x + 4, y + 4, C.blue4, C.grey5);
        rect(ctx, x, y, 8, 1, C.ink4);
        rect(ctx, x, y, 1, 8, C.ink4);
      }
    rect(ctx, 0, H - 4, W, 4, C.grey1);
    return toTexture(canvas);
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

/** Worn square flags with a turned square set into each. 4u repeat. */
export function bazaarFloorTexture() {
  return cached("bz-floor", () => {
    const S = 64;
    const { canvas, ctx } = makeCanvas(S, S);
    const r = rng(97);
    for (let ty = 0; ty < 4; ty++)
      for (let tx = 0; tx < 4; tx++) {
        const x = tx * 16;
        const y = ty * 16;
        rect(ctx, x, y, 16, 16, (tx + ty) % 2 ? C.grey2 : C.grey1);
        rect(ctx, x, y, 16, 1, C.grey0);
        rect(ctx, x, y, 1, 16, C.grey0);
        rect(ctx, x + 1, y + 1, 14, 1, C.grey3);
        if ((tx + ty) % 2 === 0) {
          for (let i = 0; i < 5; i++) {
            rect(ctx, x + 8 - i, y + 4 + i, i * 2 + 1, 1, C.wood4);
            rect(ctx, x + 8 - i, y + 12 - i, i * 2 + 1, 1, C.wood4);
          }
          rect(ctx, x + 7, y + 7, 3, 3, C.blue1);
        }
      }
    speckle(ctx, S, S, r, [C.grey0, C.grey3, C.wood2], 0.08);
    return toTexture(canvas);
  });
}

/** Irregular cobbles of the open court. 4u repeat. */
export function cobbleTexture() {
  return cached("bz-cobble", () => {
    const S = 64;
    const { canvas, ctx } = makeCanvas(S, S);
    const r = rng(101);
    rect(ctx, 0, 0, S, S, C.ink4);
    for (let y = 0; y < S; y += 8) {
      const off = Math.floor(r() * 8);
      for (let x = 0; x < S; x += 10) {
        const c = r() < 0.7 ? C.grey1 : C.grey2;
        for (let i = 0; i < 9; i++) {
          const corner = i === 0 || i === 8;
          rect(ctx, (x + off + i) % S, y + (corner ? 2 : 1), 1, corner ? 4 : 6, c);
        }
        for (let i = 2; i < 6; i++) rect(ctx, (x + off + i) % S, y + 1, 1, 1, C.grey3);
      }
    }
    speckle(ctx, S, S, r, [C.green1], 0.012);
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

/** Sunlit street seen through the Nuruosmaniye gate. */
export function gateViewTexture() {
  return cached("bz-gate-view", () => {
    const W = 56;
    const Hh = 60;
    const { canvas, ctx } = makeCanvas(W, Hh);
    const r = rng(5);
    rect(ctx, 0, 0, W, Hh, C.blue4);
    rect(ctx, 0, 0, W, 10, C.blue3);
    // the mosque across the way: dome and a minaret
    for (let y = 0; y < 12; y++) {
      const half = Math.round(Math.sqrt(1 - ((11 - y) / 12) ** 2) * 15);
      rect(ctx, 22 - half, 18 + y, half * 2, 1, C.grey4);
    }
    rect(ctx, 21, 13, 2, 5, C.grey3);
    rect(ctx, 8, 30, 30, 14, C.grey5);
    for (let x = 11; x < 36; x += 6) rect(ctx, x, 33, 3, 7, C.blue2);
    rect(ctx, 44, 4, 3, 40, C.grey5);
    rect(ctx, 43, 16, 5, 2, C.grey3);
    rect(ctx, 44, 2, 3, 2, C.grey3);
    rect(ctx, 45, 0, 1, 2, C.brass1);
    // street, shade and two walkers
    rect(ctx, 0, 44, W, 16, C.wood7);
    speckle(ctx, W, Hh, r, [C.wood6], 0.02);
    rect(ctx, 0, 52, W, 8, C.wood6);
    for (const [x, c] of [
      [14, C.ink3],
      [36, C.red2],
    ] as const) {
      rect(ctx, x + 1, 38, 3, 3, C.wood4);
      rect(ctx, x, 41, 5, 8, c);
      rect(ctx, x + 1, 49, 1, 5, C.ink2);
      rect(ctx, x + 3, 49, 1, 5, C.ink2);
      line(ctx, x + 5, 54, x + 12, 56, C.wood5);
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
    rect(ctx, 0, 0, W, Hh, C.brass1);
    rect(ctx, 1, 1, W - 2, Hh - 2, bg);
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
