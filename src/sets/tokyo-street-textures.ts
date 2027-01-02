/**
 * Procedural textures of the Shibuya crossing: wet paving, the painted
 * scramble, shopfronts, Japanese lettering, the sky and the big screen.
 * OWNER: lane C4.
 */
import * as THREE from "three";
import { C } from "../engine/palette";
import { write } from "../engine/anime/letters";
import { lettering } from "../engine/samples";
import { cached, makeCanvas, rect, rng, speckle, toTexture } from "../engine/textures";
import { drawSignText, signTextWidth } from "./signs";
import { G12, G16 } from "./tokyo-street-glyphs";

type Ctx = CanvasRenderingContext2D;

/** Texels per world unit, as everywhere. */
const U = 16;

// ---------------------------------------------------------------------------
// Japanese lettering: twelve texels square, from a real type (tokyo-street-glyphs)
// ---------------------------------------------------------------------------

const size = (c: string) => (G12[c] ? 12 : signTextWidth(c) + 1);

export function jpWidth(text: string) {
  return [...text].reduce((sum, c) => sum + size(c), 0) - 1;
}

/** Kana, kanji and Latin capitals on one line; `y` is the top of a kanji. */
export function drawJp(ctx: Ctx, text: string, x: number, y: number, color: string) {
  lettering(ctx);
  for (const c of text) {
    const g = G12[c];
    if (!g) drawSignText(ctx, c, x, y + 4, color);
    else
      for (const [dy, row] of g.split(" ").entries()) {
        const bits = parseInt(row, 16);
        for (let dx = 0; dx < 12; dx++) if (bits & (1 << (11 - dx))) rect(ctx, x + dx, y + dy, 1, 1, color);
      }
    x += size(c);
  }
}

/** The brush hand: sixteen texels square. Runs down the scroll or across, as `down` says. */
export function drawBrush(ctx: Ctx, text: string, x: number, y: number, color: string, down = false) {
  lettering(ctx);
  for (const [i, c] of [...text].entries())
    for (const [dy, row] of G16[c]!.split(" ").entries()) {
      const bits = parseInt(row, 16);
      for (let dx = 0; dx < 16; dx++)
        if (bits & (1 << (15 - dx))) rect(ctx, x + dx + (down ? 0 : i * 18), y + dy + (down ? i * 18 : 0), 1, 1, color);
    }
}

/** A horizontal board with lettering and a one-texel frame. */
export function board(text: string, fg: string, bg: string, edge: string = C.ink1, pad = 3) {
  return cached(`tky-board-${text}-${fg}-${bg}-${edge}-${pad}`, () => {
    const W = jpWidth(text) + pad * 2;
    const H = 16;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, edge);
    rect(ctx, 1, 1, W - 2, H - 2, bg);
    drawJp(ctx, text, pad, 2, fg);
    return toTexture(canvas, false);
  });
}

/** A vertical blade sign: the characters stacked, the long vowel turned upright. */
export function blade(text: string, fg: string, bg: string, edge: string) {
  return cached(`tky-blade-${text}-${fg}-${bg}`, () => {
    const chars = [...text];
    const W = 16;
    const H = chars.length * 13 + 5;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, edge);
    rect(ctx, 1, 1, W - 2, H - 2, bg);
    for (const [i, c] of chars.entries()) {
      if (c === "ー") rect(ctx, 7, 4 + i * 13, 1, 10, fg);
      else drawJp(ctx, c, 2, 3 + i * 13, fg);
    }
    return toTexture(canvas, false);
  });
}

// ---------------------------------------------------------------------------
// Ground
// ---------------------------------------------------------------------------

/** Hachiko square: reddish brick pavers, wet. Tiles 4 units. */
export function pavers() {
  return cached("tky-pavers", () => {
    const { canvas, ctx } = makeCanvas(64, 64);
    const r = rng(301);
    rect(ctx, 0, 0, 64, 64, C.ink4);
    for (let row = 0; row < 16; row++)
      for (let x = (row % 2) * 4 - 4; x < 64; x += 8) {
        const t = r();
        rect(ctx, x + 1, row * 4 + 1, 7, 3, t < 0.55 ? C.wood2 : t < 0.8 ? C.wood3 : t < 0.93 ? C.red1 : C.ink5);
      }
    // the sheen of standing water
    for (let i = 0; i < 40; i++) rect(ctx, Math.floor(r() * 61), Math.floor(r() * 64), 3, 1, C.blue1);
    return toTexture(canvas);
  });
}

/** Granite slabs of the far pavement. */
export function kerbstones() {
  return cached("tky-slabs", () => {
    const { canvas, ctx } = makeCanvas(64, 64);
    const r = rng(302);
    rect(ctx, 0, 0, 64, 64, C.ink4);
    for (let y = 0; y < 64; y += 16)
      for (let x = (y % 32) / 2 - 8; x < 64; x += 16) {
        rect(ctx, x + 1, y + 1, 15, 15, r() < 0.5 ? C.grey0 : C.ink5);
      }
    speckle(ctx, 64, 64, r, [C.grey1, C.ink4], 0.07);
    for (let i = 0; i < 30; i++) rect(ctx, Math.floor(r() * 60), Math.floor(r() * 64), 4, 1, C.blue1);
    return toTexture(canvas);
  });
}

/** Rain-black asphalt. */
export function asphalt() {
  return cached("tky-asphalt", () => {
    const { canvas, ctx } = makeCanvas(64, 64);
    const r = rng(303);
    rect(ctx, 0, 0, 64, 64, C.ink3);
    speckle(ctx, 64, 64, r, [C.ink2, C.ink4], 0.14);
    speckle(ctx, 64, 64, r, [C.grey0], 0.012);
    return toTexture(canvas);
  });
}

/** A texture filled texel by texel; null leaves it clear. */
function pixels(w: number, h: number, repeat: boolean, at: (x: number, y: number) => string | null) {
  const { canvas, ctx } = makeCanvas(w, h);
  const image = ctx.createImageData(w, h);
  const inks = new Map<string, number>();
  for (let y = 0, o = 0; y < h; y++)
    for (let x = 0; x < w; x++, o += 4) {
      const c = at(x, y);
      if (!c) continue;
      let n = inks.get(c);
      if (n === undefined) inks.set(c, (n = parseInt(c.slice(1), 16)));
      image.data[o] = n >> 16;
      image.data[o + 1] = (n >> 8) & 255;
      image.data[o + 2] = n & 255;
      image.data[o + 3] = 255;
    }
  ctx.putImageData(image, 0, 0);
  return toTexture(canvas, repeat);
}

/** The junction in world units: the painted part of the road. */
export const CROSSING = { x0: -53, x1: 42, z0: -40, z1: -7 } as const;

/**
 * Four crossings and one diagonal, as it is on the ground: the diagonal runs from
 * the dog's square to the foot of the glass building, wider than the rest and
 * edged with a solid line. The asphalt at the corners is coated red.
 */
export function crossing() {
  return cached("tky-crossing", () => {
    const { x0, x1, z0, z1 } = CROSSING;
    const r = rng(304);
    /** Bars across the way people walk, from (ax, az) to (bx, bz), `half` to either side. */
    const walk = (ax: number, az: number, bx: number, bz: number, half: number, edged = false) => {
      const len = Math.hypot(bx - ax, bz - az);
      const ux = (bx - ax) / len;
      const uz = (bz - az) / len;
      return (x: number, z: number) => {
        const s = (x - ax) * ux + (z - az) * uz;
        const t = Math.abs((x - ax) * -uz + (z - az) * ux);
        if (edged) {
          if (t > half + 0.55) return false;
          if (t > half + 0.25) return true;
        } else if (s < 0.1 || s > len - 0.1) return false;
        return t < half && ((s % 1.6) + 1.6) % 1.6 < 0.82;
      };
    };
    const strips = [walk(-46, -40, -46, -7, 4), walk(36, -40, 36, -7, 4), walk(16.5, -7, -5, -40, 5.6, true)];
    const coats: [number, number, number, number, number][] = [
      [-23, 6, -11.6, -7, -0.6],
      [-41, -12, -40, -35.2, -0.7],
      [14, 31, -40, -34.5, 0.9],
      [22, 31.5, -13, -7, 0.4],
    ];
    return pixels(Math.round((x1 - x0) * U), Math.round((z1 - z0) * U), false, (px, py) => {
      const x = x0 + (px + 0.5) / U;
      const z = z0 + (py + 0.5) / U;
      const n = r();
      if (strips.some((on) => on(x, z))) return n < 0.05 ? C.grey2 : n < 0.26 ? C.grey3 : C.grey4;
      for (const [a, b, c, d, lean] of coats)
        if (z > c && z < d && x > a - (z - c) * lean * 0.5 && x < b + (d - z) * lean * 0.5 && n > 0.08)
          return n > 0.9 ? C.red2 : C.red1;
      return n < 0.09 ? C.ink2 : n < 0.18 ? C.ink4 : n < 0.19 ? C.grey0 : C.ink3;
    });
  });
}

/** A strip of bars by itself: `w` x `d` units, walked along x. */
export function zebra(w: number, d: number) {
  return cached(`tky-zebra-${w}-${d}`, () => {
    const r = rng(305);
    return pixels(Math.round(w * U), Math.round(d * U), false, (x) => {
      const n = r();
      if ((x / U) % 1.6 > 0.4 && (x / U) % 1.6 < 1.22) return n < 0.25 ? C.grey3 : C.grey4;
      return n < 0.1 ? C.ink2 : n < 0.2 ? C.ink4 : C.ink3;
    });
  });
}

/** What an umbrella leaves on wet stone: a few long strokes toward the eye, on black. */
export function crowdStreak() {
  return cached("tky-streak", () => {
    const r = rng(307);
    const { canvas, ctx } = makeCanvas(24, 74);
    rect(ctx, 0, 0, 24, 74, "#000000");
    // three flat steps, one inside the other, each cut across by a few ripples
    for (const [half, len, v] of [
      [10, 70, 60],
      [6, 46, 130],
      [3, 26, 255],
    ] as const)
      for (let y = 0; y < len; y++) {
        const w = Math.round(half * Math.sqrt(1 - y / len));
        if (w > 0) rect(ctx, 12 - w, y, w * 2, 1, `rgb(${v},${v},${v})`);
      }
    for (let y = 9; y < 70; y += 5 + Math.floor(r() * 7))
      rect(ctx, Math.floor(r() * 10), y, 8 + Math.floor(r() * 12), 2, "#000000");
    return toTexture(canvas, false);
  });
}

/**
 * How wet asphalt breaks up what stands over it: upright ripples, whole near the
 * foot of the thing and thinning toward the viewer. White is let through.
 */
export function ripples(w: number, d: number, seed: number) {
  return cached(`tky-ripples-${w}-${d}-${seed}`, () => {
    const W = Math.round(w * U);
    const H = Math.round(d * H8);
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(seed);
    rect(ctx, 0, 0, W, H, "#000000");
    // a wash of the thing's own colour, falling off in flat steps toward the viewer and
    // to the sides, its edge ragged: a slab with corners would read as a carpet
    for (let y = 0; y < H; y++) {
      const v = [84, 62, 44, 30, 18, 9][Math.floor((y / H) * 6)]! * Math.min(1, 0.3 + (y / H) * 9);
      for (const [inset, share] of [
        [0.02, 0.3],
        [0.1, 0.62],
        [0.2, 1],
      ] as const) {
        const a = Math.round((inset + r() * 0.06) * W);
        const b = Math.round((1 - inset - r() * 0.06) * W);
        const c = Math.round(v * share);
        rect(ctx, a, y, b - a, 1, `rgb(${c},${c},${c})`);
      }
    }
    // three flat steps of brightness, wide strokes first and the bright threads over them
    for (const [grey, share, wide] of [
      [90, 2.6, 5],
      [150, 2.4, 3],
      [240, 1.7, 2],
    ] as const)
      for (let i = 0; i < w * d * share; i++) {
        const at = r();
        if (r() < at * 0.92) continue;
        const x = r();
        if (r() > Math.min(x, 1 - x) * 5) continue;
        const v = Math.round(grey * (1 - at * 0.5));
        rect(
          ctx,
          Math.floor(x * W),
          Math.floor(at * H),
          1 + Math.floor(r() * wide),
          2 + Math.floor(r() * 6),
          `rgb(${v},${v},${v})`,
        );
      }
    return toTexture(canvas, false);
  });
}

/** A round of light in three flat steps, on black. */
export function disc() {
  return cached("tky-disc", () =>
    pixels(48, 48, false, (x, y) => {
      const d = Math.hypot(x - 23.5, y - 23.5) / 24;
      return d > 1 ? "#000000" : d > 0.68 ? "#2c2c2c" : d > 0.36 ? "#6e6e6e" : "#d8d8d8";
    }),
  );
}

/**
 * The wet air round a lit screen: steps of light outside its frame and nothing over
 * the picture. The frame takes 0.62 of the width and 0.57 of the height.
 */
export function screenGlow() {
  return cached("tky-screen-glow", () =>
    pixels(90, 66, false, (x, y) => {
      const dx = Math.max(0, Math.abs(x - 44.5) - 28);
      const dy = Math.max(0, Math.abs(y - 32.5) - 18.8);
      const d = Math.hypot(dx, dy);
      return d === 0 || d > 14 ? "#000000" : d < 3.5 ? "#a8a8a8" : d < 8 ? "#5c5c5c" : "#262626";
    }),
  );
}

/** Drops in a headlamp's beam: short slanted strokes, few of them. */
export function beamRain() {
  return cached("tky-beam-rain", () => {
    const { canvas, ctx } = makeCanvas(96, 48);
    const r = rng(311);
    rect(ctx, 0, 0, 96, 48, "#000000");
    for (let i = 0; i < 46; i++) {
      const x = Math.floor(r() * 94);
      const y = Math.floor(r() * 40);
      const v = r() < 0.3 ? "#ffffff" : "#8a8a8a";
      for (let j = 0; j < 5; j++) rect(ctx, x + (j > 2 ? 1 : 0), y + j, 1, 1, v);
    }
    return toTexture(canvas);
  });
}

/** What four windows of a train throw on the ground, brightest near the rails. */
export function trainWindows() {
  return cached("tky-train-light", () => {
    const { canvas, ctx } = makeCanvas(128, 48);
    rect(ctx, 0, 0, 128, 48, "#000000");
    for (let i = 0; i < 4; i++)
      for (const [y, h, v] of [
        [32, 16, "#ffffff"],
        [16, 16, "#c4c4c4"],
        [4, 12, "#8a8a8a"],
      ] as const)
        rect(ctx, i * 32 + 3, y, 20, h, v);
    return toTexture(canvas);
  });
}

/** Clipped azalea in the rain. */
export function leaves() {
  return cached("tky-leaves", () => {
    const r = rng(309);
    return pixels(48, 48, true, () => {
      const n = r();
      return n < 0.34 ? C.green1 : n < 0.8 ? C.green2 : n < 0.96 ? C.green3 : C.green4;
    });
  });
}

/** Light thrown ahead on a wet road by a pair of lamps, running along +x: 5u x 2.4u, on black. */
export function beam(tint: string) {
  return cached(`tky-beam-${tint}`, () => {
    const W = 80;
    const H = 38;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(306);
    rect(ctx, 0, 0, W, H, "#000000");
    // four flat steps of brightness, the edge of each broken here and there by a ripple
    const c = new THREE.Color(tint);
    for (const cy of [10, 27])
      for (let step = 1; step <= 4; step++) {
        const reach = [1, 0.72, 0.45, 0.22][step - 1]! * W;
        ctx.fillStyle = `#${c
          .clone()
          .multiplyScalar([0.05, 0.13, 0.3, 0.62][step - 1]!)
          .getHexString()}`;
        for (let x = 0; x < reach; x++) {
          const half = (2 + x * 0.1) * (1.25 - step * 0.2) * Math.sqrt(1 - x / reach) + (r() < 0.15 ? 1 : 0);
          ctx.fillRect(x, Math.round(cy - half), 1, Math.round(half * 2));
        }
      }
    return toTexture(canvas, false);
  });
}

// ---------------------------------------------------------------------------
// Houses. Upper floors are painted at eight texels to the unit: nobody is nearer
// than some thirty units to them, and there a texel is about one art pixel.
// ---------------------------------------------------------------------------

/** Texels per unit on everything above a shop. */
const H8 = 8;
/** A storey, floor to floor. */
export const STOREY = 5.5;

function front(key: string, wu: number, hu: number, paint: (ctx: Ctx, W: number, H: number, r: () => number) => void) {
  return cached(`tky-front-${key}`, () => {
    const W = Math.round(wu * H8);
    const H = Math.round(hu * H8);
    const { canvas, ctx } = makeCanvas(W, H);
    paint(ctx, W, H, rng(key.length * 97 + W));
    return toTexture(canvas, false);
  });
}

export type Tone = "grey" | "tile" | "dark" | "pale" | "glass" | "flats";

/** How wide and high one repeat of `storeys` is, in units. */
export const TILE = { w: 22, h: STOREY * 4 } as const;

/** Four storeys of a facade, to be repeated up and along a house. */
export function storeys(tone: Tone, seed: number) {
  return cached(`tky-storeys-${tone}-${seed}`, () => {
    const W = TILE.w * H8;
    const H = TILE.h * H8;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(seed * 131 + tone.length);
    const [base, band, sill] = {
      grey: [C.grey1, C.grey0, C.grey2],
      tile: [C.wood3, C.wood2, C.wood4],
      dark: [C.ink4, C.ink3, C.ink5],
      pale: [C.grey3, C.grey2, C.grey4],
      glass: [C.blue0, C.ink3, C.blue1],
      flats: [C.grey2, C.grey1, C.grey3],
    }[tone];
    rect(ctx, 0, 0, W, H, base!);
    speckle(ctx, W, H, r, [band!], 0.05);
    for (let f = 0; f < 4; f++) {
      const y = f * 44;
      const late = r() < 0.4;
      const room = () =>
        r() < (late ? 0.62 : 0.2) ? [C.grey6, C.skin1, C.brass3, C.blue5][Math.floor(r() * 4)]! : null;
      if (tone === "glass") {
        for (let x = 0; x < W; x += 11) {
          const on = room();
          rect(ctx, x, y, 11, 44, r() < 0.4 ? C.blue1 : C.blue0);
          rect(ctx, x + 2, y + 6, 9, 28, on ?? (r() < 0.3 ? C.blue1 : C.ink4));
          if (on) rect(ctx, x + 2, y + 24, 9, 10, C.blue2);
          rect(ctx, x, y, 2, 44, C.ink3);
        }
        rect(ctx, 0, y + 36, W, 3, C.blue2);
      } else if (tone === "flats") {
        // balconies, washing taken in, an air conditioner on each
        for (let x = 0; x < W; x += 44) {
          rect(ctx, x + 2, y + 6, 40, 26, room() ?? C.ink3);
          rect(ctx, x + 20, y + 6, 3, 26, sill!);
          rect(ctx, x, y + 22, 44, 14, C.grey3);
          rect(ctx, x, y + 21, 44, 2, C.grey4);
          rect(ctx, x + 32, y + 24, 9, 8, C.grey5);
          rect(ctx, x + 34, y + 26, 4, 4, C.grey1);
        }
      } else if (tone === "dark" || tone === "pale") {
        // ribbon windows
        rect(ctx, 0, y + 8, W, 22, C.ink2);
        for (let x = 0; x < W; x += 12) {
          const on = room();
          if (on) {
            rect(ctx, x + 1, y + 9, 10, 20, on);
            // a blind, a cabinet, somebody still at it
            if (r() < 0.5) rect(ctx, x + 1, y + 9, 10, 4 + Math.floor(r() * 9), C.grey4);
            if (r() < 0.35) rect(ctx, x + 3, y + 21, 5, 8, C.ink5);
          } else rect(ctx, x + 1, y + 9, 10, 3, C.blue0);
        }
        rect(ctx, 0, y + 30, W, 2, sill!);
      } else {
        for (let x = 4; x < W - 10; x += 18) {
          const on = room();
          rect(ctx, x - 1, y + 7, 14, 24, band!);
          rect(ctx, x, y + 8, 12, 22, on ?? C.ink2);
          if (!on) rect(ctx, x, y + 8, 12, 3, C.blue0);
          else if (r() < 0.5) rect(ctx, x, y + 8, 12, 8, C.skin0);
          rect(ctx, x + 5, y + 8, 2, 22, band!);
          rect(ctx, x - 1, y + 31, 14, 2, sill!);
        }
        rect(ctx, 0, y + 40, W, 2, band!);
      }
    }
    return toTexture(canvas);
  });
}

/** A row of shopfronts seen from across a road: shutters, lit windows, awnings, none of them named. 44u x 7u. */
export function shopRow(seed: number) {
  return cached(`tky-shoprow-${seed}`, () => {
    const W = 44 * H8;
    const H = 7 * H8;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(seed * 53);
    rect(ctx, 0, 0, W, H, C.ink3);
    for (let x = 0; x < W;) {
      const w = 40 + Math.floor(r() * 44);
      const glowing = [C.skin0, C.brass2, C.wood7, C.blue4, C.brass3][Math.floor(r() * 5)]!;
      const board = [C.red3, C.green3, C.blue2, C.grey6, C.brass2, C.dusk1][Math.floor(r() * 6)]!;
      rect(ctx, x + 1, 0, w - 2, 13, board);
      rect(ctx, x + 1, 13, w - 2, 2, C.ink1);
      rect(ctx, x + 2, 16, w - 4, H - 16, glowing);
      // shelves or tables, and people against the light
      for (let y = 24; y < H - 14; y += 9) rect(ctx, x + 4, y, w - 8, 2, C.wood5);
      for (let i = 0; i < 7; i++)
        rect(
          ctx,
          x + 4 + Math.floor(r() * (w - 12)),
          19 + Math.floor(r() * 18),
          3,
          5,
          [C.red3, C.green4, C.blue2, C.grey3][i % 4]!,
        );
      for (let px = x + 5 + Math.floor(r() * 8); px < x + w - 10; px += 11 + Math.floor(r() * 14)) {
        rect(ctx, px, H - 24, 7, 24, r() < 0.5 ? C.ink4 : C.wood1);
        rect(ctx, px + 1, H - 29, 5, 6, C.wood1);
      }
      rect(ctx, x + w - 1, 0, 2, H, C.ink2);
      x += w;
    }
    rect(ctx, 0, H - 3, W, 3, C.ink2);
    return toTexture(canvas);
  });
}

/** The bowed glass: two lit floors of a cafe at the foot, the wall over them, white light at the top. */
export function glassFront(w: number, h: number) {
  return front("glass", w, h, (ctx, W, H, r) => {
    rect(ctx, 0, 0, W, H, C.ink2);
    for (let y = 26; y < H - 52; y += 11)
      for (let x = 0; x < W; x += 9) {
        const t = r();
        rect(ctx, x, y, 8, 10, t < 0.05 ? C.brass1 : t < 0.12 ? C.blue2 : t < 0.55 ? C.blue0 : C.ink4);
        rect(ctx, x, y, 8, 1, C.blue1);
      }
    // an open steel crown, lit from inside
    rect(ctx, 0, 0, W, 26, C.ink3);
    for (let x = 1; x < W; x += 9) rect(ctx, x, 1, 2, 24, C.blue3);
    for (const y of [1, 12, 24]) rect(ctx, 0, y, W, 2, C.blue4);
    // two floors of people looking down
    rect(ctx, 0, H - 52, W, 52, C.brass2);
    for (const y of [H - 52, H - 26]) {
      rect(ctx, 0, y, W, 4, C.grey6);
      rect(ctx, 0, y + 4, W, 6, C.brass3);
      rect(ctx, 0, y + 22, W, 3, C.wood5);
      for (let x = 5; x < W - 8; x += 8 + Math.floor(r() * 9)) {
        const c = r() < 0.5 ? C.wood1 : C.ink4;
        rect(ctx, x + 1, y + 8, 4, 4, c);
        rect(ctx, x, y + 12, 6, 11, c);
      }
    }
    for (let x = 0; x < W; x += 22) rect(ctx, x, H - 52, 2, 52, C.ink3);
  });
}

/** White tile round the cylinder at the fork; "109" in red at the top, a tall lit hoarding. */
export function cylinder(w: number, h: number) {
  return front("cylinder", w, h, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey5);
    for (let x = 0; x < W; x += 13) rect(ctx, x, 0, 1, H, C.grey4);
    for (let y = 0; y < H; y += 11) rect(ctx, 0, y, W, 1, C.grey4);
    const mid = Math.round(W / 2);
    numerals(ctx, mid - 35, 8, 4);
    rect(ctx, 0, 42, W, 3, C.grey2);
    // the hoarding down the face of it, white, with one red dress on it
    const top = 56;
    const tall = H - top - 34;
    rect(ctx, mid - 26, top, 52, tall, C.grey6);
    rect(ctx, mid - 10, top + 12, 20, 20, C.wood1);
    rect(ctx, mid - 6, top + 16, 12, 15, C.skin0);
    rect(ctx, mid - 11, top + 32, 22, 34, C.red3);
    rect(ctx, mid - 16, top + 60, 32, 22, C.red3);
    for (const x of [-8, 4]) rect(ctx, mid + x, top + 82, 4, 22, C.skin0);
    ctx.save();
    ctx.translate(mid - 18, top + 112);
    ctx.scale(3, 3);
    drawJp(ctx, "夏", 0, 0, C.red4);
    ctx.restore();
    for (let y = H - 26; y < H - 4; y += 11) rect(ctx, 0, y, W, 5, C.ink3);
  });
}

/** 109, five dots by seven, `s` texels to the dot. */
export function numerals(ctx: Ctx, x: number, y: number, s: number, c: string = C.red4) {
  lettering(ctx);
  if (write(ctx, "109", { x, y, w: 17 * s, h: 7 * s }, c)) return;
  const digits = [
    "..#../.##../..#../..#../..#../..#../.###.",
    ".###./#...#/#...#/#...#/#...#/#...#/.###.",
    ".###./#...#/#...#/.####/....#/#...#./.##..",
  ];
  for (const [i, d] of digits.entries())
    for (const [dy, row] of d.split("/").entries())
      for (const [dx, on] of [...row].entries()) if (on === "#") rect(ctx, x + (i * 6 + dx) * s, y + dy * s, s, s, c);
}

/** The numerals alone on a pale board, with "-2" after them if asked. */
export function numberBoard(second: boolean) {
  return cached(`tky-109-${second}`, () => {
    const { canvas, ctx } = makeCanvas(second ? 60 : 46, 22);
    rect(ctx, 0, 0, canvas.width, 22, C.ink2);
    rect(ctx, 1, 1, canvas.width - 2, 20, C.grey6);
    numerals(ctx, 6, 4, 2);
    if (second) {
      ctx.save();
      ctx.scale(2, 2);
      drawSignText(ctx, "-2", 21, 4, C.red4);
      ctx.restore();
    }
    return toTexture(canvas, false);
  });
}

/** The round white corner of 109-2: slit windows, one long blue hoarding. */
export function roundCorner(w: number, h: number) {
  return front("round", w, h, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey5);
    for (let y = 0; y < H; y += 11) rect(ctx, 0, y, W, 1, C.grey4);
    for (let y = 40; y < H - 6; y += 22) for (let x = 0; x < W; x += 26) rect(ctx, x, y, 20, 6, C.ink3);
    const mid = Math.round(W / 2);
    const top = 34;
    const foot = H - 74;
    rect(ctx, mid - 20, top, 40, foot - top, C.blue3);
    rect(ctx, mid - 20, top, 40, 3, C.blue5);
    rect(ctx, mid - 9, top + 34, 18, 70, C.wood5);
    rect(ctx, mid - 4, top + 18, 8, 17, C.grey6);
    rect(ctx, mid - 9, top + 58, 18, 22, C.light);
    rect(ctx, mid - 5, top + 63, 10, 11, C.red4);
    for (const y of [116, 126]) rect(ctx, mid - 13, top + y, 26, 4, C.light);
  });
}

/** A strip of coloured signs one over the other, too small to read, as they are. */
export function signColumn() {
  return cached("tky-column", () => {
    const { canvas, ctx } = makeCanvas(14, 104);
    const inks = [C.red4, C.green4, C.grey6, C.neonPink, C.brass3, C.blue2, C.grey6, C.red4];
    for (let i = 0; i < 8; i++) {
      const bg = inks[i]!;
      rect(ctx, 0, i * 13, 14, 12, bg);
      const fg = bg === C.grey6 || bg === C.brass3 ? C.red3 : C.light;
      rect(ctx, 2, i * 13 + 3, 10, 2, fg);
      rect(ctx, 3, i * 13 + 7, 8, 2, fg);
    }
    return toTexture(canvas);
  });
}

// ---------------------------------------------------------------------------
// Inside the shops, at sixteen texels: he stands in front of these
// ---------------------------------------------------------------------------

function indoors(
  key: string,
  wu: number,
  hu: number,
  paint: (ctx: Ctx, W: number, H: number, r: () => number) => void,
) {
  return cached(`tky-in-${key}`, () => {
    const { canvas, ctx } = makeCanvas(Math.round(wu * U), Math.round(hu * U));
    paint(ctx, canvas.width, canvas.height, rng(key.length * 41));
    return toTexture(canvas, false);
  });
}

/** Behind the noodle counter: tiles, pots under a hood, bowls, a row of paper menus. */
export function kitchenWall(w: number, h: number) {
  return indoors("kitchen", w, h, (ctx, W, H, r) => {
    rect(ctx, 0, 0, W, H, C.skin0);
    for (let y = 0; y < H; y += 8) rect(ctx, 0, y, W, 1, C.wood7);
    for (let x = 0; x < W; x += 8) rect(ctx, x, 0, 1, H, C.wood7);
    rect(ctx, 0, 0, W, 6, C.wood3);
    for (let x = 6; x < W - 14; x += 16) {
      rect(ctx, x, 9, 11, 22, C.grey6);
      for (let y = 12; y < 28; y += 4) rect(ctx, x + 4, y, 3 + Math.floor(r() * 3), 2, r() < 0.4 ? C.red4 : C.ink3);
    }
    rect(ctx, 0, 40, W, 3, C.wood4);
    for (let x = 4; x < W - 8; x += 11) {
      rect(ctx, x, 34, 8, 6, r() < 0.5 ? C.grey6 : C.red3);
      rect(ctx, x + 1, 38, 6, 2, C.grey3);
    }
    rect(ctx, W - 66, 46, 58, 8, C.grey3);
    rect(ctx, 0, H - 34, W, 34, C.grey2);
    rect(ctx, 0, H - 34, W, 2, C.grey4);
    for (const x of [W - 60, W - 34]) {
      rect(ctx, x, H - 52, 20, 18, C.grey4);
      rect(ctx, x, H - 52, 20, 2, C.grey6);
      rect(ctx, x + 3, H - 32, 14, 3, C.red5);
    }
    // the cook, towel round his head
    figure(ctx, 26, H - 72, C.grey6, C.skin0, 40);
    rect(ctx, 31, H - 74, 12, 4, C.blue2);
  });
}

/** Head, shoulders and body, front on, for a painted wall. */
function figure(ctx: Ctx, x: number, y: number, coat: string, skin: string, tall: number) {
  rect(ctx, x + 6, y, 10, 13, skin);
  rect(ctx, x + 6, y, 10, 4, C.ink2);
  rect(ctx, x, y + 14, 22, tall, coat);
  rect(ctx, x + 10, y + 14, 2, tall, C.grey4);
}

/** Books to the ceiling, with a dark gap where the aisle goes back. */
export function shelfWall(w: number, h: number) {
  return indoors("shelves", w, h, (ctx, W, H, r) => {
    rect(ctx, 0, 0, W, H, C.wood1);
    const spines = [C.red3, C.green3, C.blue2, C.brass1, C.wood5, C.grey5, C.grey3, C.red2, C.brass2];
    for (let y = 4; y < H - 8; y += 15) {
      for (let x = 2; x < W - 4;) {
        const t = 2 + Math.floor(r() * 4);
        const tall = 8 + Math.floor(r() * 5);
        const c = spines[Math.floor(r() * spines.length)]!;
        rect(ctx, x, y + 13 - tall, t, tall, c);
        if (t > 2 && r() < 0.6) rect(ctx, x + 1, y + 15 - tall, t - 2, 2, C.grey6);
        x += t + (r() < 0.1 ? 4 : 0);
      }
      rect(ctx, 0, y + 13, W, 2, C.wood4);
    }
    for (let x = 0; x < W; x += 44) rect(ctx, x, 0, 3, H, C.wood3);
    rect(ctx, W - 58, 14, 34, H, C.ink2);
    rect(ctx, W - 50, 26, 18, 10, C.brass3);
    rect(ctx, W - 46, 40, 10, H - 40, C.wood2);
  });
}

/** Rolls and sheets of paper in pigeonholes, a chest of flat drawers under them. */
export function paperWall(w: number, h: number) {
  return indoors("paper", w, h, (ctx, W, H, r) => {
    rect(ctx, 0, 0, W, H, C.wood5);
    const tones = [C.grey6, C.light, C.grey5, C.skin1, C.blue5, C.neonPinkLt, C.green5];
    for (let y = 5; y < 62; y += 19)
      for (let x = 5; x < W - 18; x += 21) {
        rect(ctx, x, y, 18, 16, C.wood2);
        for (let i = 0; i < 3; i++) {
          const c = tones[Math.floor(r() * tones.length)]!;
          rect(ctx, x + 1 + i * 6, y + 6 + (i % 2) * 3, 5, 5, c);
          rect(ctx, x + 3 + i * 6, y + 8 + (i % 2) * 3, 1, 1, C.wood3);
        }
      }
    for (let y = 66; y < H - 4; y += 9) {
      rect(ctx, 5, y, W - 10, 7, C.wood6);
      rect(ctx, 5, y + 6, W - 10, 1, C.wood3);
      for (let x = 20; x < W - 14; x += 34) rect(ctx, x, y + 2, 8, 2, C.brass1);
    }
  });
}

/** Rows of machines under strip light, and the backs of people who do not look up. */
export function pachinkoWall(w: number, h: number) {
  return indoors("pachinko", w, h, (ctx, W, H, r) => {
    rect(ctx, 0, 0, W, H, C.blue5);
    rect(ctx, 0, 0, W, 8, C.light);
    for (const y of [10, 20]) {
      rect(ctx, 0, y, W, 7, C.red3);
      for (let x = 2; x < W; x += 6) rect(ctx, x, y + 2, 3, 3, (x / 6) % 2 < 1 ? C.brass3 : C.neonPinkLt);
    }
    for (let x = 4; x < W - 14; x += 19) {
      rect(ctx, x, 32, 16, H - 32, C.grey3);
      rect(ctx, x + 1, 34, 14, 26, [C.neonPink, C.brass3, C.neonTeal, C.red4][Math.floor(r() * 4)]!);
      rect(ctx, x + 4, 38, 8, 10, C.light);
      rect(ctx, x + 5, 50, 6, 6, C.blue2);
      rect(ctx, x + 2, 63, 12, 4, C.ink3);
      if (r() < 0.75) {
        const c = r() < 0.5 ? C.ink4 : C.grey1;
        rect(ctx, x + 1, 68, 14, 28, c);
        rect(ctx, x + 4, 56, 8, 12, C.ink2);
        rect(ctx, x + 6, 96, 4, H - 96, C.red3);
      }
    }
  });
}

/** Glass doors and a counter with the office light on, for the police box. */
export function kobanFront(w: number, h: number) {
  return indoors("koban", w, h, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey5);
    rect(ctx, 0, 0, W, 5, C.light);
    // the district on the wall, pins in it, a clock
    rect(ctx, 8, 16, 44, 30, C.green5);
    for (const [x, y, rw, rh] of [
      [8, 28, 44, 2],
      [22, 16, 2, 30],
      [38, 16, 2, 14],
    ] as const)
      rect(ctx, x, y, rw, rh, C.grey6);
    for (const [x, y] of [
      [17, 23],
      [31, 34],
      [44, 21],
      [26, 40],
    ] as const)
      rect(ctx, x, y, 2, 2, C.red4);
    rect(ctx, 64, 14, 10, 10, C.ink3);
    rect(ctx, 65, 15, 8, 8, C.light);
    rect(ctx, 69, 16, 1, 4, C.ink2);
    // desk, chair, filing trays
    rect(ctx, 6, H - 34, 62, 34, C.grey3);
    rect(ctx, 6, H - 36, 62, 3, C.grey4);
    rect(ctx, 12, H - 42, 16, 6, C.blue2);
    rect(ctx, 40, H - 48, 14, 12, C.ink3);
    // the other half: a rack of forms, a kettle, an umbrella rack, the inner door
    rect(ctx, W / 2 + 8, 12, 40, 26, C.grey4);
    for (let y = 15; y < 36; y += 7)
      for (let x = 0; x < 5; x++)
        rect(ctx, W / 2 + 11 + x * 7, y, 5, 5, [C.grey6, C.blue4, C.skin0, C.grey5][(x + y) % 4]!);
    rect(ctx, W - 40, 18, 26, H - 18, C.grey3);
    rect(ctx, W - 38, 20, 22, H - 20, C.grey4);
    rect(ctx, W - 21, 46, 3, 5, C.ink3);
    rect(ctx, W / 2 + 8, H - 26, 30, 26, C.grey2);
    rect(ctx, W / 2 + 8, H - 28, 30, 3, C.wood6);
    rect(ctx, W / 2 + 14, H - 36, 8, 8, C.grey6);
    // the sliding doors
    for (const x of [0, Math.floor(W / 2) - 1, W - 3]) rect(ctx, x, 0, 3, H, C.grey3);
    rect(ctx, W / 2 + 4, 40, 3, 14, C.ink3);
  });
}

/** The mosaic by the station exit: white dogs on a rainbow between sun and moon. */
export function mosaic() {
  return front("mosaic", 10, 4.8, (ctx, W, H, r) => {
    rect(ctx, 0, 0, W, H, C.blue1);
    speckle(ctx, W, H, r, [C.blue2, C.blue0], 0.25);
    const bands = [C.red4, C.brass3, C.red3, C.green4, C.green3];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const d = Math.hypot((x - W / 2) * 0.62, y - 46);
        const i = Math.floor((40 - d) / 4);
        if (d < 40 && r() > 0.08) rect(ctx, x, y, 1, 1, bands[Math.min(4, i)]!);
      }
    for (const [x, c] of [
      [10, C.brass3],
      [W - 11, C.grey5],
    ] as const)
      for (let y = -6; y <= 6; y++)
        rect(ctx, x - Math.round(Math.sqrt(36 - y * y)), 9 + y, Math.round(Math.sqrt(36 - y * y)) * 2, 1, c);
    // the dogs: body, head, ears, legs and a curled tail, drawn tall because they are seen from above
    for (const [x, y, s] of [
      [17, 15, 1],
      [36, 6, 1],
      [62, 15, -1],
    ] as const) {
      const dot = (dx: number, dy: number, w: number, h: number, c: string = C.grey6) =>
        rect(ctx, s > 0 ? x + dx : x - dx - w, y + dy, w, h, c);
      dot(0, 6, 10, 7);
      dot(8, 0, 6, 8);
      dot(8, -3, 2, 3);
      dot(12, -3, 2, 3);
      for (const dx of [0, 3, 8]) dot(dx, 13, 2, 6);
      dot(-3, 1, 2, 7);
      dot(-1, 1, 2, 2);
      dot(11, 3, 1, 1, C.ink2);
      dot(13, 5, 1, 1, C.ink2);
    }
  });
}

/** A hoarding on a rooftop: a glass of beer, a face, or the word for medicine. */
export function hoarding(kind: "beer" | "face" | "drug") {
  return cached(`tky-hoard-${kind}`, () => {
    const W = 104;
    const H = 44;
    const { canvas, ctx } = makeCanvas(W, H);
    const big = (text: string, x: number, y: number, c: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(2, 2);
      drawJp(ctx, text, 0, 0, c);
      ctx.restore();
    };
    rect(ctx, 0, 0, W, H, C.ink1);
    if (kind === "beer") {
      rect(ctx, 1, 1, W - 2, H - 2, C.blue2);
      rect(ctx, 6, 12, 14, 26, C.brass3);
      rect(ctx, 5, 7, 16, 7, C.light);
      rect(ctx, 20, 17, 4, 12, C.blue5);
      big("ビール", 28, 10, C.light);
    } else if (kind === "face") {
      rect(ctx, 1, 1, W - 2, H - 2, C.grey6);
      rect(ctx, 10, 3, 30, 40, C.wood1);
      rect(ctx, 15, 10, 20, 27, C.skin0);
      rect(ctx, 18, 20, 5, 2, C.ink2);
      rect(ctx, 28, 20, 5, 2, C.ink2);
      rect(ctx, 21, 31, 8, 2, C.red4);
      rect(ctx, 50, 10, 42, 4, C.ink4);
      rect(ctx, 50, 19, 34, 3, C.grey3);
      rect(ctx, 50, 28, 38, 8, C.neonPink);
    } else {
      rect(ctx, 1, 1, W - 2, H - 2, C.red4);
      big("くすり", 16, 10, C.light);
    }
    return toTexture(canvas, false);
  });
}

// ---------------------------------------------------------------------------
// The sky over the north of the city
// ---------------------------------------------------------------------------

/** The backdrop, far behind everything: `w` x `h` units with its foot at y0, bent round the place at a distance of `r`. */
export const SKY = { w: 500, h: 170, y0: -10, r: 238 } as const;
const SKY_T = 2;

/** Where the aircraft lamps blink, in world units on the sky panel: x, height. */
export const BEACONS: [number, number][] = [];

export function sky() {
  return cached("tky-sky", () => {
    const W = SKY.w * SKY_T;
    const H = SKY.h * SKY_T;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(311);
    const row = (y: number) => H - Math.round((y - SKY.y0) * SKY_T);
    const col = (x: number) => Math.round((x + SKY.w / 2) * SKY_T);
    // cloud lit orange and violet from below
    const bands = [
      [160, C.ink2],
      [104, C.ink3],
      [78, C.ink4],
      [58, C.ink5],
      [40, C.dusk0],
      [22, C.dusk1],
    ] as const;
    for (const [y, c] of bands) rect(ctx, 0, row(y), W, H - row(y), c);
    for (let i = 0; i < 520; i++) {
      const y = 24 + r() * 100;
      const c = y > 92 ? C.ink4 : y > 68 ? C.ink5 : y > 48 ? C.dusk0 : C.dusk1;
      const x = Math.floor(r() * W);
      const w = 24 + Math.floor(r() * 90);
      rect(ctx, x, row(y), w, 3, c);
      rect(ctx, x + 8, row(y) - 3, Math.max(4, w - 24), 3, c);
    }
    const tower = (x: number, w: number, top: number, body: string, lit: number) => {
      const x0 = col(x - w / 2);
      const ww = Math.round(w * SKY_T);
      rect(ctx, x0, row(top), ww, H - row(top), body);
      rect(ctx, x0, row(top), ww, 1, C.blue1);
      for (let y = row(top) + 4; y < H; y += 4)
        for (let px = x0 + 2; px < x0 + ww - 2; px += 4)
          if (r() < lit) rect(ctx, px, y, 2, 1, r() < 0.5 ? C.brass2 : r() < 0.6 ? C.grey5 : C.blue3);
    };
    // the far roofline
    for (let x = -248; x < 248; x += 9 + r() * 8)
      tower(x, 9 + r() * 12, 13 + r() * 13, r() < 0.5 ? C.ink4 : C.ink3, 0.2);
    // the towers of Shinjuku
    BEACONS.length = 0;
    for (const [x, w, top] of [
      [52, 13, 46],
      [68, 10, 52],
      [82, 10, 52],
      [98, 12, 43],
      [-120, 14, 44],
      [-52, 11, 38],
      [-8, 9, 34],
      [150, 14, 41],
    ] as const) {
      tower(x, w, top, C.ink3, 0.34);
      BEACONS.push([x, top + 0.8]);
    }
    // the Yoyogi telephone tower: stepped shoulders, a clock and a needle
    for (const [w, top] of [
      [14, 40],
      [10, 48],
      [7, 54],
      [4, 58],
    ] as const)
      tower(28, w, top, C.ink3, 0.24);
    rect(ctx, col(28), row(64), 2, 12, C.grey2);
    rect(ctx, col(28) - 5, row(52), 11, 11, C.blue5);
    rect(ctx, col(28), row(52) + 2, 1, 4, C.ink2);
    rect(ctx, col(28), row(52) + 5, 4, 1, C.ink2);
    BEACONS.push([28.5, 64.6]);
    return toTexture(canvas, false);
  });
}

// ---------------------------------------------------------------------------
// The giant screen
// ---------------------------------------------------------------------------

export const SCREEN = { w: 100, h: 64 } as const;

/** What the screen shows at second `t`: the weather, the holiday rush, an advert. */
export function paintScreen(ctx: Ctx, t: number) {
  const { w: W, h: H } = SCREEN;
  const scene = Math.floor(t / 5) % 3;
  const big = (text: string, x: number, y: number, c: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(2, 2);
    drawJp(ctx, text, 0, 0, c);
    ctx.restore();
  };
  const top = H - 27;
  if (scene === 0) {
    // tonight's weather: rain, thirty-one degrees
    rect(ctx, 0, 0, W, H, C.blue1);
    for (let i = 0; i < 9; i++) {
      const y = 21 + ((Math.floor(t * 12) + i * 5) % 14);
      rect(ctx, 4 + ((i * 9) % 26), y, 1, 3, C.blue4);
    }
    rect(ctx, 3, 12, 27, 9, C.grey5);
    rect(ctx, 8, 7, 14, 6, C.grey5);
    big("３１", 34, 6, C.light);
    drawJp(ctx, "℃", 84, 14, C.light);
  } else if (scene === 1) {
    // everyone going home to their dead: cars nose to tail up the motorway
    rect(ctx, 0, 0, W, H, C.green2);
    rect(ctx, 0, 4, W, 29, C.grey1);
    for (let x = 0; x < W; x += 9) rect(ctx, x, 18, 5, 1, C.grey5);
    const creep = Math.floor(t * 2) % 11;
    for (let x = -11; x < W + 11; x += 11)
      for (const [y, c] of [
        [8, C.red5],
        [23, C.light],
      ] as const) {
        const px = y < 18 ? x + creep : x - creep;
        rect(ctx, px, y, 8, 5, [C.grey5, C.blue3, C.grey6][Math.abs(x) % 3]!);
        rect(ctx, px + (y < 18 ? 0 : 7), y + 1, 1, 3, c);
      }
  } else {
    // a cold drink, somebody very pleased with it
    rect(ctx, 0, 0, W, H, C.neonTeal);
    rect(ctx, 12, 2, 32, 40, C.wood1);
    rect(ctx, 17, 7, 22, 34, C.skin0);
    rect(ctx, 20, 16, 5, 2, C.ink2);
    rect(ctx, 31, 16, 5, 2, C.ink2);
    rect(ctx, 23, 27, 10, 2, C.red4);
    rect(ctx, 64, 6, 14, 32, C.light);
    rect(ctx, 67, 2, 8, 5, C.blue2);
    rect(ctx, 64, 15, 14, 10, C.green4);
  }
  // the ticker: "Obon: motorways, a forty-kilometre jam. Tokyo, rain, 31 degrees."
  rect(ctx, 0, top, W, 27, C.ink1);
  const news = "お盆の高速道路　渋滞４０キロ・東京　雨　３１℃・";
  const run = jpWidth(news) + 1;
  const off = Math.floor(t * 14) % run;
  ctx.save();
  ctx.scale(2, 2);
  for (const x of [-off, run - off]) drawJp(ctx, news, x, Math.round((top + 2) / 2), C.brass3);
  ctx.restore();
}

/** The colour the screen throws into the wet air at second `t`, turning over between its pictures. */
export function screenTint(t: number, out: THREE.Color) {
  const inks = [C.blue3, C.green5, C.neonTeal];
  const now = t / 5;
  const into = Math.min(1, (now % 1) * 9);
  out.set(inks[(Math.floor(now) + 2) % 3]!);
  return out.lerp(tint.set(inks[Math.floor(now) % 3]!), into);
}
const tint = new THREE.Color();

/** A fresh canvas texture the set can repaint. */
export function screenCanvas() {
  const { canvas, ctx } = makeCanvas(SCREEN.w, SCREEN.h);
  paintScreen(ctx, 0);
  const tex = toTexture(canvas, false) as THREE.CanvasTexture;
  return { ctx, tex };
}
