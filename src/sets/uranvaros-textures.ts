/** Painted surfaces of the Uránváros set: ground, fronts, the sky, small print. */
import { C } from "../engine/palette";
import { pick, rect, rng } from "../engine/textures";
import { hash, noise, paintTexels, step, surface } from "./pecs-centre-parts";
import { drawSignText, signTextWidth } from "./signs";

type Ctx = CanvasRenderingContext2D;

/** Whole houses are painted at half the density of a room: two texels are a window bar. */
const FRONT = 8;
/** The sky and what stands against it. */
const FAR = 2;

// ---------------------------------------------------------------------------
// Ground: tiles that repeat, and one sheet of wear laid over them
// ---------------------------------------------------------------------------

/** Value noise that meets itself after `period` cells. */
function looped(x: number, y: number, period: number, seed: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const u = x - ix;
  const v = y - iy;
  const s = (t: number) => t * t * (3 - 2 * t);
  const at = (a: number, b: number) => hash(((a % period) + period) % period, ((b % period) + period) % period, seed);
  const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * s(u);
  const low = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * s(u);
  return top + (low - top) * s(v);
}

/** Units to a repeat of each ground tile. */
export const TILE = 16;

/** Concrete slabs a metre square, sunk and stained with salt; joints soft, or they shimmer far off. */
export function pavingTexture() {
  return surface("ur2-paving", TILE, TILE, true, (ctx, W, H) => {
    const ramp = [C.grey1, C.grey2, C.grey2, C.grey3, C.grey3, C.grey4];
    paintTexels(ctx, W, H, (x, y) => {
      const row = Math.floor(y / 32);
      const col = Math.floor((x + (row % 2) * 16) / 32) % 8;
      const damp = looped(x / 32, y / 32, 8, 11) * 0.6 + looped(x / 8, y / 8, 32, 12) * 0.4;
      const grain = hash(x, y, 13);
      if (y % 32 === 0 || (x + (row % 2) * 16) % 32 === 0) return grain < 0.8 ? C.grey1 : C.grey2;
      return step(ramp, 0.5 + (hash(col, row, 14) - 0.5) * 0.35 + (damp - 0.5) * 0.7 + (grain < 0.05 ? -0.12 : 0));
    });
  });
}

/** Asphalt, patched, with the tar worn off the stones. */
export function asphaltTexture() {
  return surface("ur2-asphalt", TILE, TILE, true, (ctx, W, H) => {
    const ramp = [C.ink3, C.ink4, C.grey0, C.grey0, C.grey1, C.grey1];
    paintTexels(ctx, W, H, (x, y) => {
      const damp = looped(x / 64, y / 32, 4, 21) * 0.65 + looped(x / 8, y / 8, 32, 22) * 0.35;
      const grain = hash(x, y, 23);
      return step(ramp, 0.5 + (damp - 0.5) * 0.9 + (grain < 0.06 ? 0.14 : grain > 0.95 ? -0.1 : 0));
    });
  });
}

/** Winter grass, thin where people cut across it, old leaves and old snow in it. */
export function grassTexture() {
  return surface("ur2-grass", TILE, TILE, true, (ctx, W, H) => {
    const ramp = [C.green2, C.green2, C.green3, C.green3, C.green3, C.green4];
    paintTexels(ctx, W, H, (x, y) => {
      const damp = looped(x / 64, y / 64, 4, 31) * 0.6 + looped(x / 6.4, y / 12.8, 40, 32) * 0.4;
      const blade = hash(x, Math.floor(y / 3), 33);
      if (hash(x >> 1, y >> 1, 35) > 0.995) return C.wood5;
      // bleached by the frost in long patches
      const dry = looped(x / 42.67, y / 64, 6, 34) * 0.7 + looped(x / 8, y / 16, 32, 38) * 0.3;
      if (dry > 0.56 && blade < (dry - 0.5) * 5) return blade < 0.3 ? C.wood4 : C.brass0;
      return step(ramp, 0.45 + (damp - 0.5) * 0.9 + (blade - 0.5) * 0.18);
    });
  });
}

/** A beech hedge in February: twigs, and the brown leaves it will not let go. Tiles 4 x 4 units. */
export function hedgeTexture() {
  return surface("ur2-hedge", 4, 4, true, (ctx, W, H) => {
    const ramp = [C.ink3, C.wood1, C.wood2, C.wood3, C.wood3, C.wood4];
    paintTexels(ctx, W, H, (x, y) => {
      const leaf = hash(x >> 1, y >> 1, 36);
      const mass = looped(x / 8, y / 8, 8, 37);
      if (leaf > 0.95) return C.green2;
      return step(ramp, 0.2 + mass * 0.45 + leaf * 0.35);
    });
  });
}

/** Damp and dirt in great soft patches, so that no tile is seen to repeat. Clear between. */
export function wearTexture(w: number, d: number) {
  return surface(
    `ur2-wear-${w}`,
    w,
    d,
    false,
    (ctx, W, H) =>
      paintTexels(ctx, W, H, (x, y) => {
        const n = noise(x / 17, y / 9, 41) * 0.65 + noise(x / 5, y / 4, 42) * 0.35;
        return n > 0.57 ? C.ink3 : null;
      }),
    FAR,
  );
}

/** A frozen puddle, ragged at the rim, with the cold sky in it. Unlit. */
export function puddleTexture(seed: number) {
  return surface(`ur2-puddle-${seed}`, 5, 2.2, false, (ctx, W, H) =>
    paintTexels(ctx, W, H, (px, py) => {
      const x = (px / W - 0.5) * 2 + (noise(px / 9, py / 5, seed) - 0.5) * 0.7;
      const y = (py / H - 0.5) * 2 + (noise(px / 11, py / 4, seed + 1) - 0.5) * 0.7;
      const deep = 1 - Math.hypot(x, y);
      if (deep < 0.12) return null;
      if (deep < 0.2) return hash(px, py, seed) < 0.5 ? C.grey3 : C.blue2;
      if (Math.abs(noise(px / 7, py / 5, seed + 2) - 0.5) < 0.02) return C.blue4;
      const sky = noise(px / 16, py / 4, seed + 3);
      return sky > 0.6 ? C.blue3 : sky > 0.4 ? C.blue2 : C.blue1;
    }),
  );
}

/** Tar put back where the road was opened, or a bay of the crossing worn by tyres. */
export function zebraTexture(w: number, d: number) {
  return surface(
    `ur2-zebra-${w}x${d}`,
    w,
    d,
    false,
    (ctx, W, H) =>
      paintTexels(ctx, W, H, (x, y) => {
        // bars a stride wide along the road, half a metre of tar between
        if (y % 14 >= 8) return null;
        const rubbed = noise(x / 11, y / 9, 51);
        return rubbed < 0.27 ? null : rubbed < 0.36 ? C.grey3 : hash(x, y, 52) < 0.1 ? C.grey4 : C.grey5;
      }),
    FRONT,
  );
}

/** Lit shop windows drawn out over wet paving, in short level strokes. Unlit, clear between. */
export function gleamTexture(w: number, d: number, ink: string, seed: number) {
  return surface(
    `ur2-gleam-${ink}-${w}x${d}-${seed}`,
    w,
    d,
    false,
    (ctx, W, H) =>
      paintTexels(ctx, W, H, (x, y) => {
        const off = Math.abs(x / W - 0.5) * 2;
        const fade = (1 - off * off) * (1 - y / H) * (0.5 + noise(x / 20, y / 6, seed));
        return hash(x >> 2, y, seed) < fade * 0.75 ? ink : null;
      }),
    FRONT,
  );
}

// ---------------------------------------------------------------------------
// Houses, eight texels to the unit
// ---------------------------------------------------------------------------

/** A flat's window as tall as a man: white frame, two casements, a curtain or a lamp behind. */
function flatWindow(ctx: Ctx, x: number, y: number, w: number, h: number, r: () => number, lit = 0.12) {
  rect(ctx, x - 2, y - 2, w + 4, h + 4, C.grey6);
  rect(ctx, x, y, w, h, r() < 0.35 ? C.blue2 : C.blue1);
  rect(ctx, x, y, w, 3, C.ink4);
  const kind = r();
  if (kind < lit) {
    rect(ctx, x, y, w, h, C.brass2);
    rect(ctx, x, y + Math.floor(h * 0.6), w, h - Math.floor(h * 0.6), C.brass1);
    rect(ctx, x + Math.floor(w * 0.3), y + 3, Math.floor(w * 0.4), 4, C.brass3);
    rect(ctx, x, y, 4, h, C.wood5);
    rect(ctx, x + w - 4, y, 4, h, C.wood5);
  } else if (kind < 0.36) rect(ctx, x, y + 2, Math.floor(w / 2), h - 2, C.grey4);
  else if (kind < 0.48) rect(ctx, x, y, w, Math.floor(h * 0.55), C.wood6);
  else if (kind < 0.55) rect(ctx, x + 3, y + h - 8, 5, 7, C.green3);
  else for (let i = 0; i < 6; i++) rect(ctx, x + 3 + i, y + h - 6 - i * 2, 2, 2, C.blue3);
  rect(ctx, x + Math.floor(w / 2) - 1, y, 2, h, C.grey6);
  rect(ctx, x - 3, y + h + 2, w + 6, 2, C.grey3);
}

/** Rain has washed the soot down from every ledge. */
function streaks(ctx: Ctx, W: number, y: number, ink: string, seed: number, most: number) {
  for (let x = 0; x < W; x++) {
    const run = Math.floor(noise(x / 6, y * 0.37, seed) * most * 1.6 - most * 0.5);
    if (run > 0) rect(ctx, x, y, 1, run, ink);
  }
}

/**
 * The five-storey block over the shops: dull render, and every other bay a
 * loggia behind a brown or orange panel, a few of them glazed in.
 */
export function khakiTexture(w: number, floors: number, storey: number, bays: number) {
  return surface(
    `ur2-khaki-${w}-${floors}`,
    w,
    floors * storey,
    false,
    (ctx, W, H) => {
      const r = rng(1964);
      rect(ctx, 0, 0, W, H, C.grey4);
      const fh = H / floors;
      const bw = W / bays;
      for (let f = 0; f < floors; f++) {
        const y = Math.round(f * fh);
        streaks(ctx, W, y, C.grey3, 71, 12);
        rect(ctx, 0, y, W, 2, C.grey3);
        for (let b = 0; b < bays; b++) {
          const x = Math.round(b * bw);
          if (b % 2) {
            const [lx, lw] = [x + 3, Math.round(bw) - 6];
            rect(ctx, lx, y + 4, lw, Math.round(fh) - 6, C.ink3);
            if (r() < 0.4) {
              rect(ctx, lx, y + 4, lw, 20, C.blue1);
              for (let i = 0; i <= lw; i += 9) rect(ctx, lx + Math.min(lw - 2, i), y + 4, 2, 20, C.grey6);
              rect(ctx, lx, y + 4, lw, 2, C.grey6);
            } else {
              rect(ctx, lx + 5, y + 8, 12, 24, r() < 0.3 ? C.brass1 : C.blue0);
              rect(ctx, lx + lw - 14, y + 8, 10, 13, C.blue0);
            }
            rect(ctx, lx - 1, y + 25, lw + 2, 13, [C.wood5, C.wood3, "#a8603a", C.wood4][Math.floor(r() * 4)]!);
            rect(ctx, lx - 1, y + 24, lw + 2, 2, C.grey6);
          } else flatWindow(ctx, x + Math.round((bw - 22) / 2), y + 10, 22, 20, r);
        }
      }
    },
    FRONT,
  );
}

/** The first houses: coloured render caught in a grid of white bands. */
export function gridTexture(w: number, floors: number, storey: number, bays: number, wall: string, seed: number) {
  return surface(
    `ur2-grid-${w}-${floors}-${wall}-${seed}`,
    w,
    floors * storey,
    false,
    (ctx, W, H) => {
      const r = rng(seed);
      rect(ctx, 0, 0, W, H, wall);
      const fh = H / floors;
      const bw = W / bays;
      for (let f = 0; f < floors; f++) streaks(ctx, W, Math.round(f * fh), C.grey3, 91 + seed, 14);
      for (let f = 0; f <= floors; f++) rect(ctx, 0, Math.min(H - 4, Math.round(f * fh)), W, 4, C.grey6);
      for (let b = 0; b <= bays; b++) rect(ctx, Math.min(W - 4, Math.round(b * bw)), 0, 4, H, C.grey6);
      for (let f = 0; f < floors; f++)
        for (let b = 0; b < bays; b++)
          flatWindow(ctx, Math.round(b * bw + (bw - 18) / 2) + 1, Math.round(f * fh) + 11, 20, 20, r);
    },
    FRONT,
  );
}

/** The ground floor under the grid: rough stone to the knee, cellar gratings, flats above. */
export function plinthTexture(w: number, h: number, bays: number, wall: string) {
  return surface(
    `ur2-plinth-${w}x${h}`,
    w,
    h,
    false,
    (ctx, W, H) => {
      const r = rng(8);
      rect(ctx, 0, 0, W, H, wall);
      const foot = H - 14;
      const bw = W / bays;
      for (let y = foot; y < H; y += 5)
        for (let x = -3; x < W;) {
          const len = 6 + Math.floor(r() * 7);
          rect(ctx, x, y, len - 1, 4, [C.grey3, C.grey4, C.grey2, C.wood6][Math.floor(r() * 4)]!);
          rect(ctx, x + len - 1, y, 1, 5, C.grey1);
          x += len;
        }
      for (let b = 0; b < bays; b++) {
        const x = Math.round(b * bw);
        rect(ctx, x, 0, 4, foot, C.grey6);
        flatWindow(ctx, x + Math.round((bw - 18) / 2) + 1, 12, 20, 18, r);
        rect(ctx, x + 14, foot + 4, 13, 5, C.ink3);
      }
      rect(ctx, 0, 0, W, 4, C.grey6);
    },
    FRONT,
  );
}

/**
 * The tower: two stacks of long window bands between white slabs, and the
 * blind shaft of the lifts climbing between them.
 */
export function towerTexture(w: number, floors: number, storey: number) {
  return surface(
    `ur2-tower-${w}-${floors}`,
    w,
    floors * storey,
    false,
    (ctx, W, H) => {
      const r = rng(17);
      rect(ctx, 0, 0, W, H, C.grey1);
      const fh = H / floors;
      const shaft = Math.round(W * 0.18);
      const mid = Math.round((W - shaft) / 2);
      for (let f = 0; f < floors; f++) {
        const y = Math.round(f * fh);
        const th = Math.round(fh);
        for (const x of [2, mid + shaft + 1]) {
          const w2 = mid - 3;
          rect(ctx, x, y, w2, th, C.ink3);
          // the band of glass, one flat glazed, the next not
          for (let i = 0; i < w2 - 6; i += 14) {
            const lit = r();
            const ink = lit < 0.1 ? C.brass2 : lit < 0.45 ? C.blue1 : lit < 0.6 ? C.grey5 : C.blue0;
            rect(ctx, x + i + 2, y + 5, 12, 18, ink);
            if (ink === C.blue1) rect(ctx, x + i + 4, y + 9, 2, 10, C.blue3);
            rect(ctx, x + i, y + 5, 2, 18, C.grey4);
          }
          // the slab: white, or rust where the paint has gone
          rect(ctx, x - 1, y + 25, w2 + 2, th - 27, r() < 0.5 ? C.grey6 : r() < 0.5 ? C.wood3 : C.grey5);
        }
        rect(ctx, mid, y, shaft, th + 1, C.grey4);
        rect(ctx, mid, y, shaft, 1, C.grey3);
        rect(ctx, mid + Math.round(shaft / 2) - 6, y + 13, 12, 12, C.grey6);
        rect(ctx, mid + Math.round(shaft / 2) - 5, y + 14, 10, 10, C.blue1);
      }
      streaks(ctx, W, 0, C.grey3, 97, 20);
    },
    FRONT,
  );
}

/** The department store: pale stone slabs without a window, and one tall curtain of glass. */
export function storeTexture(w: number, h: number, glass: [number, number]) {
  return surface(
    `ur2-store-${w}x${h}`,
    w,
    h,
    false,
    (ctx, W, H) => {
      const r = rng(1969);
      for (let y = 0; y < H; y += 12)
        for (let x = (y / 12) % 2 ? -12 : 0; x < W; x += 24) {
          rect(ctx, x, y, 24, 12, r() < 0.2 ? C.grey4 : C.grey5);
          rect(ctx, x, y + 11, 24, 1, C.grey4);
        }
      streaks(ctx, W, 0, C.grey3, 61, 22);
      // two rows of slits, set where they fell
      for (let x = 10; x < W - 10; x += 21) rect(ctx, x, 20 + ((x * 3) % 3) * 9, 6, 14, C.blue0);
      const gx = Math.round(glass[0] * FRONT);
      const gw = Math.round((glass[1] - glass[0]) * FRONT);
      const [top, bottom] = [54, H - 60];
      rect(ctx, gx - 3, top - 3, gw + 6, bottom - top + 6, C.grey6);
      rect(ctx, gx, top, gw, bottom - top, C.grey2);
      for (let x = gx; x < gx + gw; x += 14)
        for (let y = top; y < bottom; y += 38)
          rect(ctx, x + 1, y + 1, 12, 36, [C.blue1, C.blue2, C.grey3, C.blue1, C.blue3][Math.floor(r() * 5)]!);
    },
    FRONT,
  );
}

/** The store's windows at street level, half of them let to others: goods, blinds, light. Unlit. */
export function displayTexture(w: number, h: number, seed: number) {
  return surface(
    `ur2-display-${w}x${h}-${seed}`,
    w,
    h,
    false,
    (ctx, W, H) => {
      const r = rng(seed);
      rect(ctx, 0, 0, W, H, C.ink3);
      for (let x = 1; x < W - 8; x += 34) {
        const kind = r();
        rect(ctx, x, 2, 32, H - 6, kind < 0.45 ? C.wood5 : kind < 0.7 ? C.blue1 : C.grey1);
        if (kind < 0.45) {
          rect(ctx, x, 2, 32, 6, C.brass2);
          for (let i = 0; i < 6; i++) {
            const tall = 5 + Math.floor(r() * 12);
            rect(ctx, x + 2 + i * 5, H - 5 - tall, 4, tall, pick(r, [C.red3, C.green3, C.grey5, C.blue2, C.wood7]));
          }
        } else if (kind < 0.7) for (let i = 0; i < 9; i++) rect(ctx, x + 6 + i, H - 12 - i * 2, 2, 2, C.blue3);
        else for (let y = 4; y < H - 6; y += 3) rect(ctx, x, y, 32, 1, C.grey2);
      }
    },
    FRONT,
  );
}

/** A block of the estate further off: rows of windows, nothing finer. Four texels to the unit. */
export function farBlockTexture(w: number, h: number, wall: string, trim: string, seed: number) {
  return surface(
    `ur2-far-${w}x${h}-${wall}-${seed}`,
    w,
    h,
    false,
    (ctx, W, H) => {
      const r = rng(seed);
      rect(ctx, 0, 0, W, H, wall);
      const rows = Math.round(h / 5);
      const cols = Math.max(1, Math.round(w / 5.4));
      for (let f = 0; f < rows; f++) {
        const y = Math.round((f * H) / rows);
        rect(ctx, 0, y, W, 1, trim);
        for (let b = 0; b < cols; b++) {
          const x = Math.round(((b + 0.5) * W) / cols) - 5;
          const q = r();
          rect(ctx, x - 1, y + 4, 12, 12, C.grey5);
          rect(ctx, x, y + 5, 10, 10, q < 0.13 ? C.brass2 : q < 0.6 ? C.blue1 : q < 0.75 ? C.grey3 : C.blue0);
          rect(ctx, x + 5, y + 5, 1, 10, C.grey4);
          if ((b + seed) % 3 === 1) rect(ctx, x - 4, y + 13, 18, 6, r() < 0.5 ? C.wood4 : C.grey5);
        }
      }
    },
    4,
  );
}

/** Pantiles in courses, a few replaced and brighter. Tiles 4 x 4 units. */
export function tileRoofTexture() {
  return surface(
    "ur2-tiles",
    4,
    4,
    true,
    (ctx, W, H) => {
      const r = rng(1956);
      rect(ctx, 0, 0, W, H, "#6e3a22");
      for (let y = 0; y < H; y += 4)
        for (let x = (y / 4) % 2 ? -2 : 0; x < W; x += 4) {
          const q = r();
          rect(ctx, x, y, 3, 3, q < 0.6 ? "#8c4b2a" : q < 0.88 ? "#a8603a" : C.wood3);
          rect(ctx, x, y + 3, 4, 1, C.wood2);
        }
    },
    FRONT,
  );
}

// ---------------------------------------------------------------------------
// Signs and small things
// ---------------------------------------------------------------------------

/** Words in the game's pixel capitals on their own plate, at their true size. */
export function words(text: string, fg: string, bg: string, scale = 1, pad = 3) {
  const w = (signTextWidth(text) + pad * 2) * scale;
  const h = 11 * scale;
  const map = surface(`ur-words-${text}-${fg}-${bg}-${scale}-${pad}`, w / 16, h / 16, false, (ctx) => {
    ctx.scale(scale, scale);
    rect(ctx, 0, 0, w / scale, h / scale, bg);
    drawSignText(ctx, text, pad, 4, fg);
  });
  return { map, w: w / 16, h: h / 16 };
}

/**
 * A card of several short lines, lettered at its own size and shown `scale`
 * times as large, so that it reads from the arrival view too.
 */
export function card(lines: string[], fg: string, bg: string, scale: number) {
  const widest = Math.max(...lines.map(signTextWidth));
  const w = widest + 4;
  const h = lines.length * 8 + 2;
  const map = surface(`ur-card-${lines.join("/")}-${fg}-${bg}`, w / 16, h / 16, false, (ctx) => {
    rect(ctx, 0, 0, w, h, bg);
    for (const [i, line] of lines.entries())
      drawSignText(ctx, line, 2 + Math.floor((widest - signTextWidth(line)) / 2), 3 + i * 8, fg);
  });
  return { map, w: (w / 16) * scale, h: (h / 16) * scale * 1.1 };
}

/** The timetable in its frame at a stop: a blue head over columns of minutes. */
export function timetableTexture(seed: number) {
  return surface(`ur-timetable-${seed}`, 1, 1.25, false, (ctx, W, H) => {
    const r = rng(seed);
    rect(ctx, 0, 0, W, H, C.grey6);
    rect(ctx, 0, 0, W, 4, C.blue2);
    rect(ctx, 0, H - 1, W, 1, C.grey3);
    for (let y = 6; y < H - 2; y += 2) {
      rect(ctx, 1, y, 2, 1, C.ink2);
      for (let x = 4; x < W - 1; x += 2) if (r() < 0.6) rect(ctx, x, y, 1, 1, C.grey2);
    }
  });
}

/** The panel of doorbells and names at a stairwell door. */
export function nameplatesTexture() {
  return surface("ur-names", 0.9, 1.25, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey4);
    rect(ctx, 0, 0, W, 1, C.grey6);
    for (let y = 2; y < H - 2; y += 3) {
      for (const x of [1, 8]) {
        rect(ctx, x, y, 4, 2, C.grey6);
        rect(ctx, x + 1, y + 1, 2, 1, C.ink3);
        rect(ctx, x + 5, y, 1, 2, C.ink2);
      }
    }
  });
}

/** A carved panel over a stairwell door: three birds, so that children found their way home. */
export function reliefTexture() {
  return surface("ur-relief", 1.75, 1, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey5);
    for (const [x, y] of [
      [4, 2],
      [12, 5],
      [20, 7],
    ] as const) {
      rect(ctx, x + 1, y, 2, 8, C.wood5);
      rect(ctx, x - 3, y + 4, 10, 2, C.wood4);
      rect(ctx, x, y + 7, 4, 1, C.wood4);
    }
  });
}

/** A poster for a winter that is nearly over: a hill, a sun, a line nobody reads. */
export function posterTexture() {
  return surface("ur-poster", 1.25, 2.125, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.blue4);
    rect(ctx, 0, 0, W, 12, C.blue5);
    rect(ctx, 12, 4, 5, 5, C.brass3);
    for (let x = 0; x < W; x++) {
      const top = 14 + Math.round(Math.sin(x / 4) * 2);
      rect(ctx, x, top, 1, H, C.green4);
      rect(ctx, x, top + 6, 1, H, C.green3);
    }
    rect(ctx, 0, H - 10, W, 10, C.grey6);
    rect(ctx, 2, H - 8, 13, 2, C.red4);
    rect(ctx, 2, H - 4, 16, 1, C.grey2);
  });
}

/** The blue plate of a bus stop: a white bus, head on to nobody. */
export function stopTexture() {
  return surface("ur2-stop", 1.5, 1.5, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.blue2);
    rect(ctx, 3, 6, 18, 11, C.grey6);
    for (const x of [5, 10, 15]) rect(ctx, x, 8, 4, 4, C.blue2);
    for (const x of [5, 15]) {
      rect(ctx, x, 15, 4, 4, C.grey6);
      rect(ctx, x + 1, 16, 2, 2, C.blue2);
    }
  });
}

/** The heavy capitals on the store's roof, five dots by seven: built, not painted. */
export const ROOF_GLYPHS: Record<string, string[]> = {
  M: ["10001", "11011", "11111", "10101", "10101", "10001", "10001"],
  E: ["11111", "11000", "11000", "11110", "11000", "11000", "11111"],
  C: ["01111", "11000", "11000", "11000", "11000", "11000", "01111"],
  S: ["01111", "11000", "11000", "01110", "00011", "00011", "11110"],
  K: ["11001", "11011", "11110", "11100", "11110", "11011", "11001"],
};

/** A two-colour stencil on the transformer house: the name written over the old articulated bus. */
export function stencilTexture(w: number, h: number) {
  return surface(`ur2-stencil-${w}x${h}`, w, h, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey5);
    const r = rng(2009);
    for (let i = 0; i < 260; i++) rect(ctx, Math.floor(r() * W), Math.floor(r() * H), 4, 1, C.grey4);
    ctx.save();
    ctx.scale(2, 2);
    const x = Math.floor(W / 4) - 26;
    const y = Math.floor(H / 2) - 23;
    const orange = "#c4793f";
    rect(ctx, x, y, 30, 15, orange);
    rect(ctx, x + 33, y, 18, 15, orange);
    rect(ctx, x + 30, y + 2, 3, 12, C.ink1);
    for (const wx of [2, 9, 16, 23, 35, 42]) rect(ctx, x + wx, y + 2, 6, 6, C.ink1);
    rect(ctx, x, y + 11, 30, 1, C.ink1);
    rect(ctx, x + 33, y + 11, 18, 1, C.ink1);
    for (const wx of [4, 22, 40]) {
      rect(ctx, x + wx, y + 14, 6, 5, C.ink1);
      rect(ctx, x + wx + 2, y + 16, 2, 2, C.grey5);
    }
    ctx.restore();
    const label = "URÁNVÁROS";
    const s = Math.floor((W - 8) / signTextWidth(label));
    ctx.scale(s, s + 1);
    drawSignText(ctx, label, Math.floor((W / s - signTextWidth(label)) / 2), 3, C.ink1);
  });
}

/** A window with the lamp on behind it: curtains, a lighter middle, the frame's cross. */
export function litPane() {
  return surface("ur2-lit", 1, 1, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.brass3);
    rect(ctx, 0, Math.floor(H * 0.62), W, H, C.brass2);
    rect(ctx, Math.floor(W * 0.3), 2, Math.floor(W * 0.45), 4, C.light);
    rect(ctx, 0, 0, 3, H, C.wood6);
    rect(ctx, W - 3, 0, 3, H, C.wood6);
    rect(ctx, Math.floor(W / 2) - 1, 0, 1, H, C.wood3);
  });
}

export const SKY = { w: 540, h: 190, base: -8 };

/**
 * The end of a February day from the edge of the estate to the ridge: cold blue
 * overhead, thin cloud lit from below, the Mecsek with the television tower on
 * the Misina, villas on its slope, and the far rows of the estate.
 */
export function skyTexture() {
  return surface(
    "ur2-sky",
    SKY.w,
    SKY.h,
    false,
    (ctx, W, H) => {
      const at = (y: number) => Math.round(H - (y - SKY.base) * FAR);
      const horizon = at(10);
      const air = [C.blue1, C.blue2, C.blue2, C.blue3, C.blue3, C.blue4, C.blue4, C.blue5, C.grey5, C.skin1, C.skin0];
      paintTexels(ctx, W, horizon, (x, y) => {
        // most of the change lies near the ground, where one looks
        const t = 1 - ((horizon - y) / horizon) ** 0.6;
        const veil = noise(x / 60 + y / 50, y / 5, 51) * 0.7 + noise(x / 14, y / 3, 52) * 0.3;
        const stipple = ((x + y) % 2) * 0.03 + (noise(x / 90, y / 12, 53) - 0.5) * 0.06;
        const at = Math.min(0.99, t * 1.18);
        if (veil > 0.68 + stipple) return at > 0.6 ? C.grey4 : at > 0.35 ? C.grey3 : C.blue1;
        if (veil > 0.62 + stipple) return at > 0.6 ? C.skin0 : at > 0.35 ? C.grey5 : C.blue3;
        return step(air, at + stipple * 1.4);
      });
      const crest = (x: number, lift: number, phase: number) => {
        const t = x / W;
        // the long back of the hill, highest east of the middle, falling away west
        const back = 50 - Math.abs(t - 0.6) * (t < 0.6 ? 50 : 34);
        return at(back + Math.sin(t * 9 + phase) * 1.8 + Math.sin(t * 23 + phase * 2) * 0.9 - lift);
      };
      for (let x = 0; x < W; x++) rect(ctx, x, crest(x, 0, 1), 1, H, C.blue1);
      const r = rng(77);
      for (let x = 0; x < W; x++) {
        const y = crest(x, 13, 4);
        rect(ctx, x, y, 1, H, C.ink5);
        if (x % 3 === 0) rect(ctx, x, y - 1, 1, 1, C.ink5);
      }
      for (let i = 0; i < W / 3; i++) {
        const x = Math.floor(r() * W);
        const y = crest(x, 15, 4) + Math.floor(r() * 34);
        rect(ctx, x, y, 2 + Math.floor(r() * 2), 1, pick(r, [C.grey3, C.grey4, C.red2, C.wood5]));
      }
      // the television tower, banded red and white, in its true bearing: north-east
      const tx = Math.floor(W * 0.872);
      const foot = crest(tx, 0, 1) + 1;
      for (let y = 0; y < 26; y++) rect(ctx, tx, foot - y, y < 18 ? 2 : 1, 1, y % 6 < 3 ? C.red4 : C.grey6);
      rect(ctx, tx - 2, foot - 19, 6, 3, C.grey5);
      // the rest of the estate, row behind row
      for (const [base, tone, seed] of [
        [2, C.grey2, 3],
        [-6, C.grey1, 4],
      ] as const) {
        const q = rng(seed);
        for (let x = -6; x < W; x += 20 + Math.floor(q() * 22)) {
          const tall = q() < 0.16;
          const w = tall ? 14 : 24 + Math.floor(q() * 22);
          const top = at(base + (tall ? 26 : 12 + q() * 4));
          rect(ctx, x, top, w, H, tone);
          rect(ctx, x, top, w, 1, C.wood7);
          rect(ctx, x, top + 1, 1, H, C.wood6);
          for (let wy = top + 3; wy < at(-2); wy += 5)
            for (let wx = x + 3; wx < x + w - 2; wx += 4) rect(ctx, wx, wy, 2, 2, q() < 0.12 ? C.brass3 : C.ink3);
        }
      }
    },
    FAR,
  );
}

/** The sky above that, darkening overhead, with the last of the high cloud. */
export function vaultTexture(w: number, h: number) {
  return surface(
    `ur2-vault-${w}`,
    w,
    h,
    false,
    (ctx, W, H) =>
      paintTexels(ctx, W, H, (x, y) => {
        const up = 1 - y / H;
        const veil = noise(x / 60 + y / 50, y / 7, 54) * 0.7 + noise(x / 14, y / 4, 55) * 0.3;
        const stipple = ((x + y) % 2) * 0.03 + (noise(x / 90, y / 12, 56) - 0.5) * 0.06;
        if (veil > 0.66 + up * 0.1 + stipple) return up > 0.5 ? C.blue2 : C.blue3;
        return up + stipple * 2 > 0.62 ? C.blue0 : C.blue1;
      }),
    1,
  );
}

// ---------------------------------------------------------------------------
// The bus
// ---------------------------------------------------------------------------

/** One side of a section: cream over blue over cream, the seams and the winter's dirt. */
export function busSide(w: number, seed: number) {
  return surface(`ur-bus-side-${w}-${seed}`, w, 3.1, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey6);
    rect(ctx, 0, 0, W, 3, C.grey5);
    rect(ctx, 0, 27, W, 9, C.blue3);
    rect(ctx, 0, 34, W, 2, C.blue2);
    rect(ctx, 0, 36, W, 1, C.ink4);
    for (let x = 14; x < W - 4; x += 22) rect(ctx, x, 37, 1, 11, C.grey3);
    for (let x = 6; x < W; x += 22) rect(ctx, x, 41, 9, 5, C.grey4);
    const r = rng(seed);
    for (let x = 0; x < W; x++) {
      const h = 2 + Math.floor(noise(x / 9, 1, seed) * 11);
      for (let y = H - h; y < H; y++)
        if (r() < 0.55 + (y - H + h) / 14) rect(ctx, x, y, 1, 1, y > H - 4 ? C.wood2 : C.grey2);
    }
  });
}

/** The lit windows of a section, with whoever is on the bus. Unlit. */
export function busWindows(w: number, seed: number) {
  return surface(`ur-bus-glass-${w}-${seed}`, w, 1.25, false, (ctx, W, H) => {
    const r = rng(seed);
    rect(ctx, 0, 0, W, H, C.ink2);
    const n = Math.round(W / 22);
    const each = W / n;
    for (let i = 0; i < n; i++) {
      const x = Math.round(i * each) + 1;
      const pw = Math.round(each) - 2;
      rect(ctx, x, 1, pw, H - 2, C.wood4);
      rect(ctx, x, 1, pw, 5, C.brass1);
      rect(ctx, x + 2, 2, pw - 4, 1, C.brass3);
      rect(ctx, x, H - 6, pw, 5, C.wood2);
      // seat backs, and heads above some of them
      for (const sx of [x + 3, x + 12]) {
        rect(ctx, sx, H - 9, 6, 8, C.red1);
        if (r() < 0.55) {
          const coat = pick(r, [C.ink3, C.blue0, C.wood1, C.green1]);
          rect(ctx, sx + 1, H - 14, 4, 4, pick(r, [C.wood1, C.ink1, C.grey2]));
          rect(ctx, sx + 1, H - 12, 3, 3, C.wood6);
          rect(ctx, sx, H - 9, 6, 6, coat);
        }
      }
      // the sky slides across the glass
      for (let d = 0; d < 9; d++) rect(ctx, x + pw - 3 - d, 4 + d, 2, 1, C.blue2);
      rect(ctx, x, 6, pw, 1, C.ink3);
    }
  });
}

/** The roof from above: ribs, hatches, a season's soot. */
export function busRoof(w: number, seed: number) {
  return surface(`ur-bus-roof-${w}-${seed}`, w, 2.1, false, (ctx, W, H) => {
    paintTexels(ctx, W, H, (x, y) => {
      if (x % 23 === 0) return C.grey3;
      const soot = noise(x / 20, y / 8, seed) + (Math.abs(y - H / 2) / H) * 0.3;
      return soot > 0.74 ? C.grey4 : soot > 0.56 ? C.grey5 : C.grey6;
    });
    for (let x = 16; x < W - 16; x += 46) {
      rect(ctx, x, H / 2 - 7, 14, 13, C.grey2);
      rect(ctx, x + 1, H / 2 - 6, 12, 10, C.grey5);
      rect(ctx, x + 1, H / 2 + 4, 12, 1, C.ink4);
    }
  });
}
