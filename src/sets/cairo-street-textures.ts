/**
 * Painted surfaces of Alfi Bey Street at true scale: pavement and road, the
 * house fronts, the hotel, the signs (Arabic and Latin), and the panorama of
 * roofs, haze and sky that closes the city all round. After photographs and the
 * map: docs/reference/cairo.md. 16 texels per unit near by, palette inks only.
 */
import { C } from "../engine/palette";
import {
  cached,
  makeCanvas,
  pick,
  rng,
  toTexture,
  line as texelLine,
  rect as texel,
  speckle as texelSpeckle,
} from "../engine/textures";
import { drawSignText, signTextWidth } from "./signs";

type Ctx = CanvasRenderingContext2D;

/**
 * The size of the street against life: 1 is 1.77 units to the metre. Plans and
 * house fronts are written at life size and built at this; people, chairs and
 * whatever a hand touches stay as they are. Change it here and nowhere else.
 */
export const SCALE = 0.8;

/** What the brush is multiplied by at the moment: SCALE inside a `mural`, else 1. */
let brush = 1;

/** A rectangle in the painter's own measure, snapped to texels and never thinner than one. */
function rect(ctx: Ctx, x: number, y: number, w: number, h: number, c: string) {
  if (brush === 1) return texel(ctx, x, y, w, h, c);
  const x0 = Math.round(x * brush);
  const y0 = Math.round(y * brush);
  texel(ctx, x0, y0, Math.max(1, Math.round((x + w) * brush) - x0), Math.max(1, Math.round((y + h) * brush) - y0), c);
}

function line(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, c: string) {
  texelLine(ctx, x0 * brush, y0 * brush, x1 * brush, y1 * brush, c);
}

function speckle(ctx: Ctx, w: number, h: number, r: () => number, colors: readonly string[], density: number) {
  texelSpeckle(ctx, w * brush, h * brush, r, colors, density);
}

/** Runs a painter in plain texels: brick and soot have a grain of their own that must not be scaled. */
function plain(paint: (k: number) => void) {
  const was = brush;
  brush = 1;
  paint(was);
  brush = was;
}

/** A surface painted at life size, W by H at 16 texels a unit, and kept at SCALE. */
function mural(key: string, W: number, H: number, repeat: boolean, paint: (ctx: Ctx) => void) {
  return surface(key, Math.round(W * SCALE), Math.round(H * SCALE), repeat, (ctx) => {
    brush = SCALE;
    paint(ctx);
    brush = 1;
  });
}

function surface(key: string, W: number, H: number, repeat: boolean, paint: (ctx: Ctx) => void) {
  return cached(`cs-${key}`, () => {
    const { canvas, ctx } = makeCanvas(W, H);
    paint(ctx);
    return toTexture(canvas, repeat);
  });
}

// ---------------------------------------------------------------------------
// Ground
// ---------------------------------------------------------------------------

/** Ribbed cement tiles laid as a chessboard, two dusty colours. 4u. */
export function paverTexture() {
  return surface("pavers", 64, 64, true, (ctx) => {
    const r = rng(311);
    for (let ty = 0; ty < 8; ty++)
      for (let tx = 0; tx < 8; tx++) {
        const x = tx * 8;
        const y = ty * 8;
        const buff = (tx + ty) % 2 === 0;
        rect(ctx, x, y, 8, 8, buff ? C.grey4 : C.grey3);
        const rib = buff ? C.grey3 : C.dusk0;
        // the ribs turn from one tile to the next
        for (let i = 1; i < 8; i += 2)
          if (buff) rect(ctx, x + 1, y + i, 6, 1, rib);
          else rect(ctx, x + i, y + 1, 1, 6, C.grey2);
        rect(ctx, x, y, 8, 1, C.grey2);
        rect(ctx, x, y, 1, 8, C.grey2);
        if (r() < 0.1) rect(ctx, x + 1, y + 1, 7, 7, pick(r, [C.grey3, C.grey4]));
      }
    speckle(ctx, 64, 64, r, [C.grey4, C.grey2, C.skin0], 0.04);
  });
}

/** The road the cars have lost: pale worn asphalt, patched, dusted with sand. 8u. */
export function oldRoadTexture() {
  return surface("old-road", 128, 128, true, (ctx) => {
    const r = rng(317);
    rect(ctx, 0, 0, 128, 128, C.grey2);
    speckle(ctx, 128, 128, r, [C.grey3], 0.16);
    speckle(ctx, 128, 128, r, [C.grey1], 0.07);
    for (const [x, y, w, h, c] of [
      [14, 20, 40, 18, C.grey1],
      [70, 74, 24, 30, C.grey1],
      [92, 12, 30, 10, C.grey3],
      [4, 96, 34, 9, C.grey3],
    ] as const) {
      rect(ctx, x, y, w, h, c);
      for (let i = 0; i < (w * h) / 12; i++)
        rect(ctx, x + Math.floor(r() * w), y + Math.floor(r() * h), 1, 1, c === C.grey1 ? C.grey2 : C.grey2);
      rect(ctx, x, y, w, 1, C.grey1);
    }
    let x = 0;
    let y = 58;
    while (x < 128) {
      const nx = x + 4 + r() * 6;
      const ny = y + (r() - 0.5) * 7;
      line(ctx, x, y, nx, ny, C.grey1);
      x = nx;
      y = ny;
    }
  });
}

/** Sun-bleached asphalt, patched and dusty. 4u. */
export function asphaltTexture() {
  return surface("asphalt", 64, 64, true, (ctx) => {
    const r = rng(313);
    rect(ctx, 0, 0, 64, 64, C.grey1);
    speckle(ctx, 64, 64, r, [C.grey0, C.grey2], 0.22);
    rect(ctx, 9, 34, 19, 13, C.grey0);
    speckle(ctx, 64, 64, r, [C.grey3], 0.012);
    line(ctx, 40, 4, 47, 19, C.grey0);
    line(ctx, 47, 19, 45, 30, C.grey0);
  });
}

// ---------------------------------------------------------------------------
// House fronts
// ---------------------------------------------------------------------------

/** A pointed arch filled from its springing line up; `y` is the apex. */
function pointed(ctx: Ctx, cx: number, y: number, w: number, h: number, color: string) {
  const half = w / 2;
  const rise = Math.round(w * 0.6);
  for (let i = 0; i < rise; i++) {
    const t = (i + 1) / rise;
    const span = Math.max(1, Math.round(half * Math.sin(t * Math.PI * 0.5) ** 0.8));
    rect(ctx, cx - span, y + i, span * 2, 1, color);
  }
  rect(ctx, cx - half, y + rise, w, h - rise, color);
}

/** A small pointed light with a coloured frame, as three of them fill each arch of the hotel. */
function light(ctx: Ctx, cx: number, y: number, w: number, h: number, inner: string) {
  pointed(ctx, cx, y - 1, w + 2, h + 1, C.grey2);
  pointed(ctx, cx, y, w, h, inner);
  rect(ctx, cx - w / 2 - 1, y + h, w + 2, 1, C.grey5);
}

/** Courses of weathered brick. */
function brickwork(
  ctx: Ctx,
  x0: number,
  y0: number,
  w: number,
  h: number,
  base: string,
  joint: string,
  r: () => number,
) {
  plain((k) => {
    [x0, y0, w, h] = [Math.round(x0 * k), Math.round(y0 * k), Math.round(w * k), Math.round(h * k)];
    rect(ctx, x0, y0, w, h, base);
    for (let y = y0; y < y0 + h; y += 3) {
      if (y + 2 < y0 + h) rect(ctx, x0, y + 2, w, 1, joint);
      const off = ((y - y0) / 3) % 2 ? 0 : 3;
      for (let x = x0 + off; x < x0 + w; x += 6) rect(ctx, x, y, 1, Math.min(2, y0 + h - y), joint);
    }
    for (let i = 0; i < (w * h) / 40; i++)
      rect(
        ctx,
        x0 + Math.floor(r() * (w - 1)),
        y0 + Math.floor(r() * h),
        2,
        1,
        pick(r, [C.grey3, C.grey5, C.wood5, C.grey2]),
      );
  });
}

/** Soot streaks below a sill or a cornice: rain never washes it. */
function grime(ctx: Ctx, x0: number, W: number, from: number, len: number, r: () => number, n: number, ink: string) {
  plain((k) => {
    for (let i = 0; i < n; i++) {
      const x = Math.round(x0 * k) + Math.floor(r() * W * k);
      const h = 4 + Math.floor(r() * len * k);
      for (let y = 0; y < h; y++)
        if ((y + x) % 2 === 0) rect(ctx, x, Math.round(from * k) + y, r() < 0.5 ? 2 : 1, 1, ink);
    }
  });
}

/** Heights of a downtown house in units: a tall ground floor, then equal storeys. */
export const GROUND = 8;
export const STOREY = 5.6;

/** The four plasters of downtown: base, light, shade, and the colour of the shutters. */
const TONES = {
  ochre: [C.wood7, C.skin0, C.wood5, C.wood3],
  cream: [C.grey5, C.grey6, C.grey3, C.green3],
  stone: [C.grey4, C.grey5, C.grey2, C.wood3],
  sand: [C.skin0, C.skin1, C.wood6, C.green2],
} as const;
export type Tone = keyof typeof TONES;

/** What a ground floor holds, bay by bay. */
export type Shop = "shutter" | "goods" | "cloth" | "door" | "cafe" | "juice" | "arcade";

/** One shop opening, 6 units wide or so, x and w in texels; the ground line is at V. */
function shopFront(ctx: Ctx, kind: Shop, x: number, w: number, V: number, r: () => number) {
  const top = V - 92;
  rect(ctx, x - 3, top - 3, w + 6, 95, C.wood2);
  rect(ctx, x, top, w, 92, C.ink2);
  if (kind === "shutter") {
    rect(ctx, x, top, w, 86, C.grey2);
    for (let y = top; y < V - 6; y += 4) rect(ctx, x, y, w, 1, C.grey1);
    rect(ctx, x + 4, top + 30, w - 8, 1, C.grey3);
    for (let i = 0; i < 5; i++)
      rect(
        ctx,
        x + 6 + Math.floor(r() * (w - 24)),
        top + 34 + Math.floor(r() * 26),
        9,
        12,
        pick(r, [C.grey5, C.grey4, C.wood7]),
      );
    rect(ctx, x + w / 2 - 3, V - 10, 6, 3, C.brass1);
    return;
  }
  if (kind === "door") {
    // the stair of the flats: a carved double door under a fanlight, letter boxes beside
    rect(ctx, x, top, w, 92, C.wood5);
    const dw = Math.min(40, w - 20);
    const dx = x + Math.floor((w - dw) / 2);
    rect(ctx, dx - 3, top + 4, dw + 6, 88, C.wood7);
    rect(ctx, dx, top + 7, dw, 20, C.ink3);
    for (let i = 0; i < dw; i += 5) line(ctx, dx + dw / 2, top + 27, dx + i, top + 7, C.ink5);
    rect(ctx, dx, top + 29, dw, 63, C.wood2);
    for (const px of [dx + 3, dx + dw / 2 + 2]) {
      rect(ctx, px, top + 33, dw / 2 - 5, 24, C.ink3);
      for (let i = 2; i < dw / 2 - 6; i += 4) rect(ctx, px + i, top + 33, 1, 24, C.brass0);
      rect(ctx, px, top + 62, dw / 2 - 5, 24, C.wood3);
    }
    rect(ctx, dx + dw / 2, top + 29, 1, 63, C.ink1);
    rect(ctx, dx + dw / 2 - 4, top + 60, 2, 4, C.brass2);
    for (let i = 0; i < 6; i++) rect(ctx, x + w - 9, top + 34 + i * 6, 6, 4, i % 2 ? C.brass1 : C.grey3);
    return;
  }
  // an open shop: strip light, shelves on the back wall, a counter
  rect(ctx, x, top, w, 34, C.ink3);
  rect(ctx, x + 6, top + 5, w - 12, 2, C.light);
  rect(ctx, x + 6, top + 7, w - 12, 1, C.brass3);
  if (kind === "goods") {
    for (let row = 0; row < 4; row++) {
      const y = top + 24 + row * 13;
      rect(ctx, x + 3, y, w - 6, 1, C.wood5);
      for (let i = x + 4; i < x + w - 6;) {
        const b = 3 + Math.floor(r() * 4);
        const h = 5 + Math.floor(r() * 5);
        rect(ctx, i, y - h, b, h, pick(r, [C.red4, C.brass2, C.grey6, C.blue2, C.green4, C.wood6, C.blue4, C.red3]));
        i += b + 1;
      }
    }
    rect(ctx, x + 6, V - 22, w - 12, 22, C.wood3);
    rect(ctx, x + 6, V - 22, w - 12, 2, C.wood6);
  } else if (kind === "cloth") {
    for (let i = x + 4; i < x + w - 8; i += 9) {
      const c = pick(r, [C.red3, C.blue2, C.grey5, C.dusk0, C.green3, C.brass2, C.blue4]);
      const h = 26 + Math.floor(r() * 18);
      rect(ctx, i, top + 14, 8, h, c);
      rect(ctx, i + 6, top + 14, 1, h, C.ink4);
      rect(ctx, i + 3, top + 11, 1, 3, C.grey4);
    }
    for (let i = x + 5; i < x + w - 12; i += 12)
      rect(ctx, i, V - 18 - Math.floor(r() * 8), 10, 26, pick(r, [C.grey4, C.wood6, C.blue1]));
  } else if (kind === "cafe") {
    rect(ctx, x + 4, top + 14, w - 8, 26, C.blue0);
    for (let i = 0; i < w - 16; i += 3)
      if (r() < 0.4) rect(ctx, x + 8 + i, top + 18 + Math.floor(r() * 16), 2, 1, C.blue2);
    rect(ctx, x + 4, top + 44, w - 8, 2, C.wood5);
    for (let i = x + 6; i < x + w - 8; i += 4) rect(ctx, i, top + 39, 2, 5, r() < 0.3 ? C.brass2 : C.grey4);
    // tables and chair backs in the shade
    for (let i = x + 8; i < x + w - 16; i += 20) {
      rect(ctx, i, V - 24, 11, 2, C.grey2);
      rect(ctx, i + 5, V - 22, 1, 20, C.ink4);
      rect(ctx, i + 13, V - 32, 1, 28, C.wood4);
      rect(ctx, i + 13, V - 32, 5, 9, C.wood3);
    }
  } else if (kind === "juice") {
    for (let row = 0; row < 3; row++)
      for (let i = x + 5; i < x + w - 6; i += 6) {
        const c = pick(r, [C.wood7, C.red5, C.brass2, C.green5, C.red4]);
        rect(ctx, i, top + 14 + row * 11, 5, 5, c);
        rect(ctx, i + 1, top + 13 + row * 11, 3, 1, c);
      }
    rect(ctx, x + 3, top + 48, w - 6, 1, C.wood5);
  }
}

/** A tall French window with its frame and a pair of shutters, x centred, feet at y. */
function frenchWindow(ctx: Ctx, cx: number, y: number, tone: Tone, r: () => number) {
  const [, lt, dk, shut] = TONES[tone];
  const w = 30;
  const h = 58;
  const x = cx - w / 2;
  rect(ctx, x - 5, y - h - 6, w + 10, 4, lt);
  rect(ctx, x - 7, y - h - 8, w + 14, 2, dk);
  rect(ctx, x - 3, y - h - 2, w + 6, h + 2, lt);
  rect(ctx, x, y - h, w, h, C.ink3);
  // dirty glass with the sky in it
  if (r() < 0.6) for (let i = 0; i < 14; i++) rect(ctx, x + 4 + i, y - h + 26 - i, 2, 1, C.ink5);
  rect(ctx, x + w / 2 - 1, y - h, 2, h, C.grey3);
  rect(ctx, x, y - h + 15, w, 1, C.grey3);
  const louvre = (lx: number, lw: number, from = 0) => {
    rect(ctx, lx, y - h + from, lw, h - from, shut);
    for (let ly = from + 3; ly < h - 2; ly += 4) rect(ctx, lx + 1, y - h + ly, lw - 2, 1, C.ink3);
    rect(ctx, lx, y - h + 28, lw, 2, shut);
  };
  const state = r();
  if (state < 0.38) {
    louvre(x, w / 2);
    louvre(x + w / 2, w / 2);
    rect(ctx, x + w / 2, y - h, 1, h, C.ink2);
  } else if (state < 0.6) {
    louvre(x, w / 2);
    louvre(x + w + 3, 12);
  } else if (state < 0.85) {
    louvre(x - 15, 12);
    louvre(x + w + 3, 12);
    if (r() < 0.5) rect(ctx, x + 2, y - h + 17, 9, h - 19, pick(r, [C.grey5, C.wood6, C.red2]));
  } else rect(ctx, x + 2, y - h + 2, w - 4, 12, C.skin0);
}

/** Two metal boxes and a rusty stain: nobody hides an air conditioner here. */
function paintedCooler(ctx: Ctx, x: number, y: number) {
  rect(ctx, x, y, 21, 13, C.grey5);
  rect(ctx, x, y + 12, 21, 1, C.grey2);
  rect(ctx, x + 3, y + 2, 9, 9, C.grey2);
  rect(ctx, x + 5, y + 4, 5, 5, C.ink4);
  for (let i = 14; i < 20; i += 3) rect(ctx, x + i, y + 2, 1, 9, C.grey3);
  for (let i = 0; i < 12; i++) if (i % 2 === 0) rect(ctx, x + 10, y + 13 + i, 1, 1, C.wood4);
}

/**
 * The front of a Belle Époque block: `shops` gives one opening per bay, `floors`
 * the storeys over them. A bay is `bay` units wide.
 */
export function houseTexture(tone: Tone, shops: readonly Shop[], floors: number, bay: number, seed: number) {
  const W = Math.round(shops.length * bay * 16);
  const V = Math.round((GROUND + floors * STOREY + 1.6) * 16);
  return mural(`house-${tone}-${shops.join("")}-${floors}-${bay}-${seed}`, W, V, false, (ctx) => {
    const r = rng(seed);
    const [base, lt, dk] = TONES[tone];
    const row = (y: number) => Math.round(V - y * 16);
    const B = bay * 16;
    rect(ctx, 0, 0, W, V, base);
    speckle(ctx, W, V, r, [lt, dk], 0.012);
    // blocks of stone, faintly
    for (let y = 0; y < V; y += 18) rect(ctx, 0, y, W, 1, tone === "cream" || tone === "sand" ? C.grey4 : dk);
    // the parapet and its cornice
    rect(ctx, 0, 0, W, 10, lt);
    rect(ctx, 0, 10, W, 2, dk);
    for (let x = 3; x < W; x += 9) rect(ctx, x, 12, 5, 6, lt);
    rect(ctx, 0, 18, W, 5, lt);
    rect(ctx, 0, 23, W, 2, dk);
    for (let f = 0; f < floors; f++) {
      const y = row(GROUND + f * STOREY + 0.35);
      const course = row(GROUND + f * STOREY);
      rect(ctx, 0, course - 5, W, 5, lt);
      rect(ctx, 0, course, W, 2, dk);
      for (let b = 0; b < shops.length; b++) {
        const cx = Math.round((b + 0.5) * B);
        const two = bay > 7;
        for (const dx of two ? [-B * 0.24, B * 0.24] : [0]) {
          frenchWindow(ctx, Math.round(cx + dx), y - 5, tone, r);
          grime(ctx, Math.round(cx + dx) - 16, 32, course + 2, 16, r, 5, dk);
        }
        if (r() < 0.55) paintedCooler(ctx, Math.round(cx + (two ? -10 : 22)), y - 44 + Math.floor(r() * 20));
        // plaster fallen from the brick
        if (r() < 0.22)
          brickwork(ctx, Math.round(cx - B * 0.42), y - 24, 12 + Math.floor(r() * 10), 14, C.wood4, C.wood2, r);
      }
    }
    // giant pilasters over the storeys
    for (let b = 0; b <= shops.length; b++) {
      const x = Math.min(W - 9, Math.max(0, Math.round(b * B) - 5));
      rect(ctx, x, 25, 10, row(GROUND) - 25, lt);
      rect(ctx, x + 2, 25, 1, row(GROUND) - 25, base);
      rect(ctx, x + 8, 25, 2, row(GROUND) - 25, dk);
      rect(ctx, x - 3, 25, 16, 6, lt);
    }
    // the shops under a fascia that nobody has painted since the king
    const g = row(GROUND);
    rect(ctx, 0, g + 2, W, V - g, tone === "ochre" ? C.wood6 : C.grey4);
    rect(ctx, 0, g + 4, W, 24, dk);
    rect(ctx, 0, g + 4, W, 1, lt);
    speckle(ctx, W, V, r, [C.grey2], 0.004);
    for (const [b, kind] of shops.entries()) shopFront(ctx, kind, Math.round(b * B) + 9, Math.round(B) - 18, V, r);
    rect(ctx, 0, V - 7, W, 7, C.grey2);
    rect(ctx, 0, V - 7, W, 1, C.grey4);
    for (const [b, kind] of shops.entries())
      if (kind !== "door") rect(ctx, Math.round(b * B) + 9, V - 4, Math.round(B) - 18, 4, C.grey5);
  });
}

/** The same houses three streets away: 4 texels to the unit and already half dust. 28u × 38u. */
export function farHouseTexture(tone: Tone, seed: number) {
  return surface(`far-${tone}-${seed}`, 112, 152, false, (ctx) => {
    const r = rng(seed);
    const [base, shade, hole] = {
      ochre: [C.wood7, C.wood6, C.wood5],
      cream: [C.grey6, C.grey5, C.grey4],
      stone: [C.grey5, C.grey4, C.grey3],
      sand: [C.skin1, C.skin0, C.wood7],
    }[tone];
    rect(ctx, 0, 0, 112, 152, base);
    rect(ctx, 0, 0, 112, 3, shade);
    for (let f = 0; f < 5; f++) {
      const y = 152 - 32 - f * 22;
      rect(ctx, 0, y, 112, 1, shade);
      for (let x = 6; x < 108; x += 12) {
        rect(ctx, x, y - 17, 6, 14, r() < 0.4 ? shade : hole);
        if (r() < 0.4) rect(ctx, x - 2, y - 5, 10, 4, shade);
        if (r() < 0.25) rect(ctx, x + 7, y - 12, 4, 3, shade);
      }
    }
    rect(ctx, 0, 122, 112, 30, shade);
    for (let x = 3; x < 108; x += 18) {
      rect(ctx, x, 130, 14, 22, hole);
      rect(ctx, x, 126, 14, 3, pick(r, [C.wood7, C.grey4, C.skin0, C.red5]));
    }
  });
}

/** The blind side of a house on an alley: patched brick, pipes, small high windows. 16u × 32u. */
export function alleyTexture() {
  return mural("alley", 256, 512, true, (ctx) => {
    const r = rng(907);
    brickwork(ctx, 0, 0, 256, 512, C.grey3, C.grey2, r);
    for (let i = 0; i < 9; i++) {
      const w = 30 + Math.floor(r() * 60);
      rect(
        ctx,
        Math.floor(r() * (256 - w)),
        Math.floor(r() * 470),
        w,
        20 + Math.floor(r() * 30),
        pick(r, [C.grey4, C.grey3, C.wood6]),
      );
    }
    for (let y = 26; y < 440; y += 90)
      for (const x of [40, 150]) {
        rect(ctx, x - 2, y - 2, 28, 40, C.grey4);
        rect(ctx, x, y, 24, 36, C.ink3);
        rect(ctx, x, y, 12, 36, C.wood3);
        for (let ly = 2; ly < 36; ly += 4) rect(ctx, x + 1, y + ly, 10, 1, C.wood1);
        paintedCooler(ctx, x + 40, y + 12);
      }
    for (const x of [20, 118, 124, 226]) {
      rect(ctx, x, 0, 4, 512, C.grey2);
      rect(ctx, x, 0, 1, 512, C.grey4);
    }
    rect(ctx, 0, 440, 256, 72, C.grey2);
    speckle(ctx, 256, 512, r, [C.grey1, C.grey4], 0.03);
  });
}

/**
 * The blind wall where a taller house once touched a taller neighbour: cement in
 * three colours, soot from a chimney, coolers, a few windows cut without leave.
 * 28u × 38u.
 */
export function partyWallTexture() {
  return mural("party", 448, 608, false, (ctx) => {
    const r = rng(919);
    rect(ctx, 0, 0, 448, 608, C.wood7);
    speckle(ctx, 448, 608, r, [C.wood6, C.skin0], 0.03);
    // the ghost of the house that stood here: its floors and a chimney
    rect(ctx, 0, 300, 448, 308, C.grey4);
    speckle(ctx, 448, 608, r, [C.grey3], 0.012);
    for (const y of [300, 390, 480]) rect(ctx, 0, y, 448, 4, C.grey3);
    for (let i = 0; i < 14; i++) {
      const w = 40 + Math.floor(r() * 90);
      rect(
        ctx,
        Math.floor(r() * (448 - w)),
        Math.floor(r() * 560),
        w,
        24 + Math.floor(r() * 50),
        pick(r, [C.wood7, C.grey4, C.wood6, C.grey5]),
      );
    }
    for (let i = 0; i < 7; i++)
      brickwork(ctx, Math.floor(r() * 400), Math.floor(r() * 560), 26 + Math.floor(r() * 30), 26, C.wood4, C.wood2, r);
    for (let y = 40; y < 480; y += 90)
      for (const x of [70, 210, 350]) {
        if (r() < 0.3) continue;
        rect(ctx, x - 2, y - 2, 30, 38, C.grey5);
        rect(ctx, x, y, 26, 34, C.ink3);
        if (r() < 0.6) {
          rect(ctx, x, y, 13, 34, C.wood3);
          for (let ly = 2; ly < 34; ly += 4) rect(ctx, x + 1, y + ly, 11, 1, C.wood1);
        }
        paintedCooler(ctx, x + 32, y + 12);
        grime(ctx, x, 28, y + 38, 40, r, 7, C.wood5);
      }
    for (const x of [150, 156, 300]) {
      rect(ctx, x, 0, 4, 608, C.grey2);
      rect(ctx, x, 0, 1, 608, C.grey4);
    }
    grime(ctx, 0, 448, 0, 70, r, 60, C.wood5);
  });
}

/** Flat roofs seen from a height: sun-bleached plaster, tar, rubble. 8u. */
export function roofTexture() {
  return surface("roof", 128, 128, true, (ctx) => {
    const r = rng(911);
    rect(ctx, 0, 0, 128, 128, C.grey4);
    speckle(ctx, 128, 128, r, [C.grey3, C.grey5, C.wood7], 0.1);
    for (let i = 0; i < 7; i++)
      rect(ctx, Math.floor(r() * 100), Math.floor(r() * 110), 12 + Math.floor(r() * 26), 8, C.grey3);
  });
}

// ---------------------------------------------------------------------------
// The Hotel Windsor
// ---------------------------------------------------------------------------

/**
 * The Windsor in units: seven bays of 6 on Alfi Bey Street, five on the cross
 * street, 37 high. The walled-up arcade, the arches of the lounge, a floor of
 * slit windows, then three floors with bays standing forward.
 */
export const HOTEL = { w: 42, h: 37, bay: 6, base: 8.4, slits: 13.8, upper: 18.6, floor: 5.4 };

/** One bay of the lounge's arcade: a tall pointed arch in brick holding three lights. */
function arcadeBay(ctx: Ctx, cx: number, foot: number, shut: boolean, r: () => number) {
  pointed(ctx, cx, foot - 78, 82, 78, C.grey5);
  pointed(ctx, cx, foot - 75, 76, 75, C.grey2);
  pointed(ctx, cx, foot - 72, 72, 72, C.grey3);
  for (let i = 0; i < 160; i++)
    rect(ctx, cx - 32 + Math.floor(r() * 62), foot - 44 + Math.floor(r() * 44), 4, 1, pick(r, [C.grey2, C.grey4]));
  light(ctx, cx, foot - 60, 22, 56, shut ? C.wood3 : C.ink3);
  if (shut) for (let y = 6; y < 54; y += 4) rect(ctx, cx - 9, foot - 60 + y, 18, 1, C.wood2);
  else {
    // the voile of the lounge behind the glass
    rect(ctx, cx - 10, foot - 40, 8, 34, C.grey5);
    rect(ctx, cx - 1, foot - 50, 2, 46, C.grey4);
    rect(ctx, cx - 11, foot - 30, 22, 2, C.grey4);
  }
  for (const s of [-1, 1]) {
    light(ctx, cx + s * 25, foot - 40, 15, 36, C.ink3);
    rect(ctx, cx + s * 25 - 1, foot - 30, 1, 26, C.grey4);
  }
}

/** The Hotel Windsor's wall, "front" 42u or "side" 30u wide, 37u high. */
export function hotelFacadeTexture(face: "front" | "side") {
  const bays = face === "front" ? 7 : 5;
  const B = HOTEL.bay * 16;
  const W = bays * B;
  const V = HOTEL.h * 16;
  return mural(`hotel-${face}`, W, V, false, (ctx) => {
    const r = rng(face === "front" ? 19 : 23);
    const row = (y: number) => Math.round(V - y * 16);
    brickwork(ctx, 0, 0, W, V, C.grey4, C.grey3, r);
    // the flat top and its frieze of triangles
    rect(ctx, 0, 0, W, 9, C.grey5);
    rect(ctx, 0, 9, W, 2, C.grey2);
    for (let x = 0; x < W; x += 16)
      for (let i = 0; i < 14; i++)
        rect(ctx, x + Math.floor(i / 2), 13 + i, Math.max(1, 15 - i), 1, i % 3 ? C.grey2 : C.wood5);
    rect(ctx, 0, 28, W, 3, C.grey5);
    rect(ctx, 0, 31, W, 1, C.grey2);
    // the upper floors
    for (let f = 0; f < 3; f++) {
      const y = row(HOTEL.upper + f * HOTEL.floor + 0.7);
      for (let b = 0; b < bays; b++)
        for (const dx of [-21, 21]) {
          const x = Math.round((b + 0.5) * B + dx) - 11;
          rect(ctx, x - 3, y - 60, 28, 5, C.grey5);
          rect(ctx, x - 2, y - 55, 26, 55, C.grey2);
          rect(ctx, x, y - 54, 22, 54, C.ink3);
          rect(ctx, x + 10, y - 54, 2, 54, C.grey4);
          rect(ctx, x, y - 38, 22, 1, C.grey4);
          if (r() < 0.45) {
            rect(ctx, x, y - 54, 22, 54, C.wood3);
            for (let ly = 2; ly < 54; ly += 4) rect(ctx, x + 1, y - 54 + ly, 20, 1, C.wood1);
            rect(ctx, x + 11, y - 54, 1, 54, C.ink2);
          }
          rect(ctx, x - 4, y, 30, 3, C.grey5);
          grime(ctx, x - 3, 28, y + 3, 14, r, 5, C.grey2);
        }
      // a band of patterned brick between floors
      for (let x = 0; x < W; x += 8) rect(ctx, x, y + 9, 4, 2, C.wood5);
    }
    rect(ctx, 0, row(HOTEL.upper), W, 5, C.grey5);
    rect(ctx, 0, row(HOTEL.upper) + 5, W, 2, C.grey2);
    // slit windows in threes
    for (let b = 0; b < bays; b++)
      for (const dx of [-24, 0, 24]) {
        const x = Math.round((b + 0.5) * B + dx) - 7;
        const y = row(HOTEL.slits + 0.7);
        rect(ctx, x - 2, y - 56, 18, 58, C.grey5);
        rect(ctx, x, y - 54, 14, 54, C.ink3);
        rect(ctx, x + 6, y - 54, 1, 54, C.grey3);
        if (r() < 0.35) {
          rect(ctx, x, y - 54, 14, 54, C.wood3);
          for (let ly = 2; ly < 54; ly += 4) rect(ctx, x + 1, y - 54 + ly, 12, 1, C.wood1);
        }
        rect(ctx, x - 3, y, 20, 3, C.grey6);
        grime(ctx, x - 2, 18, y + 3, 18, r, 4, C.grey2);
      }
    rect(ctx, 0, row(HOTEL.slits), W, 4, C.grey5);
    rect(ctx, 0, row(HOTEL.slits) + 4, W, 1, C.grey2);
    // the lounge
    for (let b = 0; b < bays; b++) arcadeBay(ctx, Math.round((b + 0.5) * B), row(HOTEL.base + 0.3), b % 3 === 1, r);
    // the ground floor, walled up in grey render that has begun to fall
    const g = row(HOTEL.base);
    rect(ctx, 0, g, W, V - g, C.grey3);
    rect(ctx, 0, g, W, 5, C.grey5);
    rect(ctx, 0, g + 5, W, 2, C.grey2);
    for (let i = 0; i < W * 3; i++)
      rect(
        ctx,
        Math.floor(r() * W),
        g + 8 + Math.floor(r() * 118),
        3 + Math.floor(r() * 4),
        1,
        pick(r, [C.grey2, C.grey4, C.grey3]),
      );
    grime(ctx, 0, W, g + 7, 46, r, W / 5, C.grey2);
    for (let b = 0; b <= bays; b++) {
      rect(ctx, b * B - 1, g + 7, 2, 128, C.grey2);
      rect(ctx, b * B + 1, g + 7, 1, 128, C.grey4);
    }
    // what the arches hold now: louvres, a corrugated shutter, old bills
    for (let b = 0; b < bays; b++) {
      if (face === "front" && b === 3) continue;
      const x = Math.round((b + 0.5) * B);
      if (b % 2 === 0) {
        rect(ctx, x - 34, g + 22, 68, 30, C.wood2);
        for (let ly = 2; ly < 30; ly += 4) rect(ctx, x - 32, g + 22 + ly, 64, 2, C.grey2);
        rect(ctx, x - 36, g + 52, 72, 3, C.grey5);
      } else {
        rect(ctx, x - 36, g + 24, 72, 98, C.grey2);
        for (let lx = -34; lx < 36; lx += 5) {
          rect(ctx, x + lx, g + 26, 2, 94, C.grey1);
          rect(ctx, x + lx + 2, g + 26, 1, 94, C.grey3);
        }
        for (let i = 0; i < 24; i++)
          rect(ctx, x - 34 + Math.floor(r() * 66), g + 90 + Math.floor(r() * 28), 3, 2, C.wood4);
        rect(ctx, x - 38, g + 20, 76, 4, C.wood2);
      }
      for (let i = 0; i < 3; i++)
        if (r() < 0.5) {
          const px = x - 30 + Math.floor(r() * 46);
          rect(ctx, px, g + 74 + Math.floor(r() * 8), 13, 18, pick(r, [C.grey5, C.skin0, C.blue4]));
          rect(ctx, px + 2, g + 84, 9, 1, C.grey2);
        }
      if (r() < 0.5) brickwork(ctx, x - 40, V - 40, 26, 22, C.wood5, C.wood3, r);
    }
    rect(ctx, 0, V - 14, W, 14, C.grey2);
    rect(ctx, 0, V - 14, W, 2, C.grey4);
    if (face === "side") return;
    // the piers beside the door: yellow brick checked with red
    const cx = W / 2;
    for (const x of [cx - 64, cx + 40]) {
      rect(ctx, x, g + 6, 24, V - g - 24, C.wood7);
      for (let y = g + 6; y < V - 20; y += 5) {
        rect(ctx, x, y + 4, 24, 1, C.wood5);
        for (let bx = ((y - g) / 5) % 2 ? 0 : 4; bx < 24; bx += 8)
          rect(ctx, x + bx, y, Math.min(4, 24 - bx), 4, C.red3);
      }
      rect(ctx, x, V - 22, 24, 22, C.grey3);
      rect(ctx, x, V - 22, 24, 2, C.grey5);
    }
    rect(ctx, cx - 40, g + 6, 80, V - g - 6, C.ink2);
  });
}

/** One of the hotel's forward bays, 5.4u × 16.2u: three floors of tall windows. */
export function orielTexture() {
  return mural("oriel", 86, 259, false, (ctx) => {
    const r = rng(41);
    brickwork(ctx, 0, 0, 86, 259, C.grey4, C.grey3, r);
    rect(ctx, 0, 0, 2, 259, C.grey5);
    rect(ctx, 84, 0, 2, 259, C.grey2);
    for (const [i, y] of [10, 96, 182].entries()) {
      rect(ctx, 8, y - 4, 70, 5, C.grey5);
      rect(ctx, 11, y + 1, 64, 60, C.ink3);
      for (const x of [26, 42, 58]) rect(ctx, x, y + 1, 2, 60, C.grey5);
      rect(ctx, 11, y + 18, 64, 2, C.grey5);
      if (i !== 1) {
        rect(ctx, 11, y + 1, 32, 60, C.wood3);
        for (let ly = 3; ly < 60; ly += 4) rect(ctx, 13, y + ly, 28, 1, C.wood1);
        rect(ctx, 26, y + 1, 2, 60, C.wood2);
      } else {
        rect(ctx, 60, y + 21, 14, 39, C.skin0);
        rect(ctx, 28, y + 21, 13, 39, C.grey5);
      }
      rect(ctx, 6, y + 61, 74, 3, C.grey5);
      for (let x = 4; x < 82; x += 8) rect(ctx, x, y + 70, 4, 2, C.wood5);
      grime(ctx, 8, 70, y + 64, 12, r, 9, C.grey2);
    }
  });
}

/**
 * The green iron doors, 4.8u × 5.7u: a fixed lattice light over two leaves, one
 * standing open onto a lit hall; round badges of travel clubs on the shut one.
 */
export function hotelDoorTexture() {
  return mural("door", 77, 86, false, (ctx) => {
    rect(ctx, 0, 0, 77, 86, C.ink2);
    const lattice = (x0: number, y0: number, w: number, h: number) => {
      rect(ctx, x0, y0, w, h, C.green0);
      plain((k) => {
        const [ox, oy] = [Math.round(x0 * k), Math.round(y0 * k)];
        for (let y = 0; y < Math.floor(h * k); y++)
          for (let x = 0; x < Math.floor(w * k); x++)
            if ((x + y) % 7 === 0 || (x - y + 700) % 7 === 0) rect(ctx, ox + x, oy + y, 1, 1, C.green4);
      });
      rect(ctx, x0, y0, w, 2, C.green3);
      rect(ctx, x0, y0 + h - 2, w, 2, C.green3);
      rect(ctx, x0, y0, 2, h, C.green3);
      rect(ctx, x0 + w - 2, y0, 2, h, C.green3);
    };
    lattice(0, 0, 24, 18);
    lattice(24, 0, 29, 18);
    lattice(53, 0, 24, 18);
    // the hall: cream walls, a chandelier, prints, the metal detector, the desk
    rect(ctx, 24, 20, 29, 66, C.wood6);
    rect(ctx, 24, 20, 29, 26, C.skin0);
    rect(ctx, 38, 20, 1, 8, C.ink2);
    rect(ctx, 32, 28, 13, 2, C.ink2);
    for (const x of [32, 36, 40, 44]) rect(ctx, x, 25, 1, 3, C.light);
    rect(ctx, 26, 32, 5, 6, C.wood2);
    rect(ctx, 47, 33, 4, 5, C.wood2);
    rect(ctx, 24, 58, 29, 28, C.wood3);
    rect(ctx, 28, 56, 21, 10, C.wood1);
    rect(ctx, 28, 56, 21, 2, C.wood5);
    rect(ctx, 29, 38, 3, 48, C.grey4);
    rect(ctx, 46, 38, 3, 48, C.grey4);
    rect(ctx, 29, 37, 20, 5, C.grey5);
    for (let y = 72; y < 86; y += 5) rect(ctx, 24, y, 29, 1, C.wood5);
    // the leaves
    for (const x of [0, 57]) {
      lattice(x, 20, 20, 44);
      rect(ctx, x, 64, 20, 22, C.green2);
      for (let i = 0; i < 8; i++) rect(ctx, x + 2 + i, 74 - i, 16 - i * 2 > 0 ? 2 : 1, 1, C.green4);
      rect(ctx, x, 64, 20, 1, C.green4);
    }
    rect(ctx, 7, 38, 6, 6, C.blue4);
    rect(ctx, 8, 39, 4, 4, C.grey6);
    rect(ctx, 64, 40, 5, 5, C.red4);
    rect(ctx, 65, 48, 4, 4, C.grey6);
    rect(ctx, 17, 46, 2, 7, C.brass2);
  });
}

// ---------------------------------------------------------------------------
// Signs
// ---------------------------------------------------------------------------

/**
 * Arabic, rasterised by the browser and then cut to hard texels. The ink is
 * measured and centred, and set smaller if need be, so that no dot is ever cut
 * off: a letter that loses its dots is another letter.
 */
function arabic(
  ctx: Ctx,
  text: string,
  W: number,
  H: number,
  top: number,
  size: number,
  color: string,
  weight: string,
) {
  for (let px = size; px > 6; px--) {
    const w = W * 2;
    const h = H * 3;
    const { ctx: t } = makeCanvas(w, h);
    t.font = `${weight} ${px}px Tahoma, "Segoe UI", Arial, sans-serif`;
    t.textAlign = "center";
    t.textBaseline = "middle";
    t.direction = "rtl";
    t.fillStyle = "#ffffff";
    t.fillText(text, w / 2, h / 2);
    const data = t.getImageData(0, 0, w, h).data;
    const ink = (x: number, y: number) => data[(y * w + x) * 4 + 3]! > 105;
    let [x0, x1, y0, y1] = [w, -1, h, -1];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (ink(x, y)) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
        }
    if (x1 < 0) return;
    if (x1 - x0 + 1 > W - 4 || y1 - y0 + 1 > H - 2) continue;
    const dx = Math.round((W - (x1 - x0 + 1)) / 2) - x0;
    const dy = top + Math.round((H - (y1 - y0 + 1)) / 2) - y0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (ink(x, y)) rect(ctx, x + dx, y + dy, 1, 1, color);
    return;
  }
}

/** A painted board with Arabic on it; a line break starts a second line. */
export function arabicSign(
  text: string,
  W: number,
  H: number,
  fg: string,
  bg: string,
  edge: string,
  size = 14,
  weight = size > 17 ? "bold" : "normal",
) {
  return surface(`ar-${text}-${W}x${H}-${bg}`, W, H, false, (ctx) => {
    rect(ctx, 0, 0, W, H, edge);
    rect(ctx, 1, 1, W - 2, H - 2, bg);
    const lines = text.split("\n");
    const each = (H - 2) / lines.length;
    for (const [i, one] of lines.entries())
      arabic(ctx, one, W, Math.floor(each), Math.round(1 + i * each), size, fg, weight);
  });
}

/** Latin capitals on a board, with a margin. */
export function latinSign(text: string, fg: string, bg: string, edge: string) {
  const W = signTextWidth(text) + 8;
  return surface(`la-${text}-${bg}`, W, 11, false, (ctx) => {
    rect(ctx, 0, 0, W, 11, edge);
    rect(ctx, 1, 1, W - 2, 9, bg);
    drawSignText(ctx, text, 4, 3, fg);
  });
}

// ---------------------------------------------------------------------------
// The city all round
// ---------------------------------------------------------------------------

/**
 * The panorama is a cylinder about the middle of the set. Its painted arc runs
 * from 40 degrees right (west) of due south to 112 degrees left (east) of it.
 */
export const PANORAMA = { radius: 209, from: -40, to: 112, low: -12, high: 200, density: 4 };

/** The Mohammed Ali mosque from here: 28 degrees left of due south, 3.1 km off, and 1.1 degrees wide. */
const CITADEL = 28;
/** It is drawn at twice that size, or two minarets would be two texels. */
const LARGER = 2;

/** The angle about the middle of the set at which a line from an eye at (x, z) bearing `a` meets the panorama. */
function bearing(x: number, z: number, a: number) {
  const rad = (a * Math.PI) / 180;
  const [dx, dz] = [-Math.sin(rad), -Math.cos(rad)];
  const b = x * dx + z * dz;
  const t = -b + Math.sqrt(b * b - (x * x + z * z - PANORAMA.radius ** 2));
  return (Math.atan2(-(x + dx * t), -(z + dz * t)) * 180) / Math.PI;
}

/** Lit dust: solid at the road, gone at the top. */
export function dustTexture() {
  return surface("dust", 2, 32, false, (ctx) => {
    for (let y = 0; y < 32; y++) {
      ctx.globalAlpha = Math.min(1, (y / 31) ** 0.8);
      rect(ctx, 0, y, 2, 1, C.skin1);
    }
    ctx.globalAlpha = 1;
  });
}

/**
 * Cairo through June dust: a sky bleached at its foot, the Muqattam ridge, on its
 * spur the Citadel with the great mosque, small with distance; the minarets of
 * the medieval city to the left of it; and row after row of flat roofs with
 * dishes and tanks. Its left edge is the most easterly.
 */
export function panoramaTexture(eye: { x: number; z: number }) {
  const { from, to, low, high, density: D, radius } = PANORAMA;
  const W = Math.round(((to - from) / 360) * 2 * Math.PI * radius * D);
  const V = (high - low) * D;
  return surface("panorama", W, V, false, (ctx) => {
    const r = rng(1183);
    const row = (y: number) => Math.round((high - y) * D);
    const col = (a: number) => Math.round(((to - a) / (to - from)) * W);
    const bands: [number, string][] = [
      [high, C.blue3],
      [84, C.blue4],
      [57, C.blue5],
      [43, C.grey6],
      [33, C.skin1],
    ];
    for (const [i, [top, color]] of bands.entries()) {
      rect(ctx, 0, row(top), W, V - row(top), color);
      if (!i) continue;
      const deep = i > 3 ? 9 : 18;
      for (let y = row(top) - deep; y < row(top); y++) {
        const t = 1 - (row(top) - y) / deep;
        for (let x = y % 2; x < W; x += 2) if (((x >> 1) + (y >> 1) * 2) % 4 < t * 4) rect(ctx, x, y, 1, 1, color);
      }
    }
    // the ridge, highest behind the Citadel and to the left of it
    const cit = col(bearing(eye.x, eye.z, CITADEL));
    for (let x = 0; x < W; x++) {
      const h = 22.3 + Math.sin(x * 0.007) * 0.5 + 1.7 * Math.exp(-(((x - cit + 160) / 330) ** 2));
      rect(ctx, x, row(h + r() * 0.12), 1, V, C.skin0);
    }
    const stone = C.grey4;
    const shade = C.grey3;
    const dome = (cx: number, base: number, rad: number, lit: string = stone, dark: string = shade) => {
      for (let dy = 0; dy <= rad; dy++) {
        const w = Math.round(Math.sqrt(rad * rad - dy * dy));
        rect(ctx, cx - w, base - dy, w * 2 + 1, 1, lit);
        rect(ctx, cx - w, base - dy, Math.max(1, Math.floor(w * 0.6)), 1, dark);
      }
      rect(ctx, cx, base - rad - 3, 1, 3, dark);
    };
    /** A Mamluk minaret: square foot, narrower drum, a bulb on top. */
    const tower = (x: number, base: number, h: number) => {
      const a = base - Math.round(h * 0.45);
      const b = base - Math.round(h * 0.8);
      rect(ctx, x - 2, a, 5, base - a, shade);
      rect(ctx, x - 3, a, 7, 1, C.grey2);
      rect(ctx, x - 1, b, 3, a - b, shade);
      rect(ctx, x - 2, b, 5, 1, C.grey2);
      rect(ctx, x - 1, b - 4, 3, 3, shade);
      rect(ctx, x, b - 7, 1, 3, C.grey2);
    };
    // the Citadel: a long wall on the spur, the mosque with its half domes and two needles
    {
      const S = LARGER * 2;
      const wall = row(24.6);
      rect(ctx, cit - 17 * S, wall, 34 * S, 26, C.grey4);
      for (const dx of [-17, -9, 7, 15]) rect(ctx, cit + dx * S, wall - 2, 5, 28, C.grey3);
      for (let x = cit - 17 * S; x < cit + 17 * S; x += 4) rect(ctx, x, wall - 1, 2, 1, C.grey3);
      const hall = wall - 3 * S;
      rect(ctx, cit - 3.5 * S, hall, 7 * S, 3 * S, C.grey3);
      for (let x = cit - 3 * S; x < cit + 3.2 * S; x += 4) rect(ctx, x, hall + 5, 1, 4, C.grey2);
      for (const dx of [-2.4, 2.4]) dome(cit + Math.round(dx * S), hall, S, C.grey3, C.grey2);
      dome(cit, hall - 3, Math.round(1.9 * S), C.grey3, C.grey2);
      for (const dx of [-4.2, 4]) {
        const x = cit + Math.round(dx * S);
        const top = wall - 11 * S;
        rect(ctx, x, top + 6, 3, wall - top - 6, C.grey3);
        rect(ctx, x, top + 6, 1, wall - top - 6, C.grey2);
        rect(ctx, x + 1, top, 1, 6, C.grey2);
        for (const f of [0.34, 0.62]) rect(ctx, x - 1, Math.round(top + 11 * S * f), 5, 1, C.grey2);
      }
    }
    for (const [a, h] of [
      [12, 34],
      [19, 26],
      [38, 40],
      [42, 30],
      [47, 44],
      [56, 34],
      [61, 46],
      [70, 36],
      [83, 40],
      [98, 34],
    ])
      tower(col(a!), row(20.5), h!);
    for (const a of [40, 49, 58, 72]) dome(col(a), row(21), 7);
    // towers of the seventies, and row after row of roofs, each darker and nearer
    for (const [a, w, top] of [
      [-26, 40, 33],
      [-12, 30, 29],
      [4, 34, 31],
      [66, 44, 34],
      [79, 30, 30],
      [104, 46, 36],
    ]) {
      const x = col(a!);
      rect(ctx, x, row(top!), w!, V, C.grey5);
      for (let y = row(top!) + 4; y < row(18); y += 5)
        for (let i = 3; i < w! - 3; i += 4) rect(ctx, x + i, y, 2, 3, C.grey4);
    }
    for (const [base, spread, tones, hole] of [
      [19.5, 3.2, [C.grey5, C.skin0, C.grey6], C.grey4],
      [16, 3.6, [C.skin0, C.grey4, C.wood7, C.grey5], C.grey3],
      [11, 4, [C.wood7, C.grey4, C.grey3, C.wood6], C.grey2],
    ] as const)
      for (let x = -4; x < W;) {
        const w = 22 + Math.floor(r() * 46);
        const top = row(base + r() * spread);
        const tone = pick(r, tones);
        rect(ctx, x, top, w, V - top, tone);
        rect(ctx, x, top, w, 1, C.grey6);
        for (let wy = top + 6; wy < V; wy += 9)
          for (let wx = x + 4; wx < x + w - 5; wx += 7) if (r() < 0.8) rect(ctx, wx, wy, 3, 4, hole);
        for (let i = 0; i < 3; i++)
          if (r() < 0.55) {
            const dx = x + 2 + Math.floor(r() * Math.max(1, w - 9));
            if (r() < 0.6) {
              rect(ctx, dx, top - 5, 5, 4, C.grey6);
              rect(ctx, dx + 1, top - 6, 3, 1, C.grey6);
              rect(ctx, dx + 2, top - 1, 1, 1, hole);
            } else {
              rect(ctx, dx, top - 7, 7, 5, hole);
              rect(ctx, dx + 1, top - 2, 1, 2, hole);
              rect(ctx, dx + 5, top - 2, 1, 2, hole);
            }
          }
        x += w;
      }
  });
}
