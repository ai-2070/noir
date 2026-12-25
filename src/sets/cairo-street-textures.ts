/**
 * Painted surfaces of Alfi Bey Street: pavement and road, the house fronts, the
 * hotel's green iron door, the signs (Arabic and Latin) and the skyline of the
 * arrival view. After photographs and the map: docs/reference/cairo.md. 16
 * texels per unit, palette inks only.
 */
import { C } from "../engine/palette";
import { cached, line, makeCanvas, pick, rect, rng, speckle, toTexture } from "../engine/textures";
import { drawSignText, signTextWidth } from "./signs";

type Ctx = CanvasRenderingContext2D;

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
        if (r() < 0.12) rect(ctx, x + 1, y + 1, 7, 7, pick(r, [C.grey3, C.grey4, C.skin0]));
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
  rect(ctx, x0, y0, w, h, base);
  for (let y = y0; y < y0 + h; y += 3) {
    rect(ctx, x0, y + 2, w, 1, joint);
    const off = ((y - y0) / 3) % 2 ? 0 : 3;
    for (let x = x0 + off; x < x0 + w; x += 6) rect(ctx, x, y, 1, 2, joint);
  }
  for (let i = 0; i < (w * h) / 40; i++)
    rect(ctx, x0 + Math.floor(r() * w), y0 + Math.floor(r() * h), 2, 1, pick(r, [C.grey3, C.grey5, C.wood5, C.grey2]));
}

/** Rain never washes it: long soot streaks below the sills and cornices. */
function grime(ctx: Ctx, W: number, from: number, len: number, r: () => number, n: number) {
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * W);
    const h = 3 + Math.floor(r() * len);
    for (let y = 0; y < h; y++) if ((y + x) % 2 === 0) rect(ctx, x, from + y, 1, 1, C.grey2);
  }
}

/** Width and height of the hotel's front, in units, and the bays it is divided into. */
export const HOTEL = { w: 14, h: 15.5, bay: 2.8, arch: 7.5, band: 9.4 };

/** One bay of the arcade: a tall pointed arch in brick with three small lights in it. */
function arcadeBay(ctx: Ctx, cx: number, spring: number, shut: boolean, r: () => number) {
  // the recess, a shade darker, edged with a ring of upright bricks
  pointed(ctx, cx, spring - 23, 38, 24, C.grey5);
  pointed(ctx, cx, spring - 21, 34, 22, C.grey3);
  for (let i = 0; i < 40; i++)
    rect(ctx, cx - 14 + Math.floor(r() * 28), spring - 12 + Math.floor(r() * 12), 2, 1, pick(r, [C.grey2, C.grey4]));
  light(ctx, cx, spring - 18, 8, 17, shut ? C.wood3 : C.ink4);
  if (!shut) {
    rect(ctx, cx - 4, spring - 9, 8, 1, C.grey5);
    rect(ctx, cx, spring - 15, 1, 14, C.grey5);
  }
  for (const s of [-1, 1]) light(ctx, cx + s * 11, spring - 11, 6, 10, C.ink4);
}

/**
 * The Hotel Windsor. "front" faces Alfi Bey Street, five bays, 14u wide; "side"
 * faces the cross street, three bays, 8.4u. Both 15.5u high: an arcade walled up
 * in grey render, slit windows, three floors above and a frieze of triangles.
 * The bays that stand forward are built in cairo-street.ts.
 */
export function hotelFacadeTexture(face: "front" | "side") {
  const bays = face === "front" ? 5 : 3;
  const W = Math.round(bays * HOTEL.bay * 16);
  const V = HOTEL.h * 16;
  return surface(`hotel-${face}`, W, V, false, (ctx) => {
    const r = rng(face === "front" ? 19 : 23);
    const row = (y: number) => Math.round(V - y * 16);
    brickwork(ctx, 0, 0, W, V, C.grey4, C.grey3, r);
    // the flat top and its frieze
    rect(ctx, 0, 0, W, 5, C.grey5);
    rect(ctx, 0, 5, W, 1, C.grey2);
    for (let x = 0; x < W; x += 8)
      for (let i = 0; i < 6; i++) rect(ctx, x + i / 2, 8 + i, Math.max(1, 7 - i), 1, i % 2 ? C.wood5 : C.grey2);
    rect(ctx, 0, 15, W, 1, C.grey2);
    // the upper floors: segment-headed windows between the bays
    for (const y of [9.9, 11.7, 13.5])
      for (let b = 0; b < bays; b++) {
        const cx = Math.round((b + 0.5) * HOTEL.bay * 16);
        for (const dx of [-9, 9]) {
          rect(ctx, cx + dx - 5, row(y + 1.35), 10, 1, C.grey5);
          rect(ctx, cx + dx - 4, row(y + 1.3), 8, 20, C.ink4);
          rect(ctx, cx + dx, row(y + 1.3), 1, 20, C.grey4);
          if (r() < 0.45) {
            rect(ctx, cx + dx - 4, row(y + 1.3), 8, 20, C.wood3);
            for (let ly = 2; ly < 20; ly += 2) rect(ctx, cx + dx - 3, row(y + 1.3) + ly, 6, 1, C.wood2);
          }
          rect(ctx, cx + dx - 6, row(y), 12, 1, C.grey5);
        }
      }
    // slit windows in threes under a moulded string
    rect(ctx, 0, row(9.45), W, 2, C.grey5);
    rect(ctx, 0, row(9.45) + 2, W, 1, C.grey2);
    for (let b = 0; b < bays; b++) {
      const cx = Math.round((b + 0.5) * HOTEL.bay * 16);
      for (const dx of [-9, 0, 9]) {
        rect(ctx, cx + dx - 3, row(9.0), 6, 18, C.grey5);
        rect(ctx, cx + dx - 2, row(9.0) + 1, 4, 16, r() < 0.3 ? C.wood3 : C.ink4);
      }
    }
    // the arcade
    for (let b = 0; b < bays; b++) arcadeBay(ctx, Math.round((b + 0.5) * HOTEL.bay * 16), row(5.6), b % 4 === 1, r);
    grime(ctx, W, row(7.7), 12, r, 22);
    // walled up below in grey render that has begun to fall
    rect(ctx, 0, row(5.0), W, 80, C.grey3);
    rect(ctx, 0, row(5.0), W, 2, C.grey5);
    rect(ctx, 0, row(5.0) + 2, W, 1, C.grey2);
    for (let i = 0; i < W * 2.2; i++)
      rect(ctx, Math.floor(r() * W), row(4.8) + Math.floor(r() * 74), 2, 1, pick(r, [C.grey2, C.grey4, C.grey3]));
    for (let b = 0; b < bays; b++) {
      const x = Math.round(b * HOTEL.bay * 16);
      rect(ctx, x, row(5.0) + 3, 1, 77, C.grey2);
      rect(ctx, x + 1, row(5.0) + 3, 1, 77, C.grey4);
    }
    brickwork(ctx, Math.floor(W * 0.05), row(1.7), 14, 11, C.wood5, C.grey3, r);
    rect(ctx, 0, V - 12, W, 12, C.grey2);
    rect(ctx, 0, V - 12, W, 1, C.grey4);
    // what the arches hold now: a louvre here, a corrugated shutter there
    for (let b = 0; b < bays; b++) {
      if (face === "front" && b > 0 && b < 4) continue;
      const x = Math.round((b + 0.5) * HOTEL.bay * 16);
      const louvre = (b + (face === "side" ? 1 : 0)) % 2 === 0;
      if (louvre) {
        rect(ctx, x - 15, row(4.2), 30, 14, C.wood2);
        for (let ly = 1; ly < 14; ly += 2) rect(ctx, x - 14, row(4.2) + ly, 28, 1, C.grey2);
      } else {
        rect(ctx, x - 16, row(4.2), 32, 34, C.grey2);
        for (let lx = -15; lx < 16; lx += 3) rect(ctx, x + lx, row(4.2) + 1, 1, 32, C.grey1);
        rect(ctx, x - 16, row(4.2) + 34, 32, 3, C.ink3);
      }
    }
    if (face === "side") return;
    // the piers: yellow brick checked with red, and the dark behind the door
    const cx = W / 2;
    for (const x of [cx - 41, cx + 26]) {
      rect(ctx, x, row(4.95), 15, 79, C.wood7);
      for (let y = row(4.95); y < V - 14; y += 4) {
        rect(ctx, x, y + 3, 15, 1, C.wood5);
        for (let bx = (y / 4) % 2 ? 0 : 3; bx < 15; bx += 6) rect(ctx, x + bx, y, Math.min(3, 15 - bx), 3, C.red3);
      }
      rect(ctx, x, V - 14, 15, 14, C.grey3);
      rect(ctx, x, V - 14, 15, 1, C.grey5);
    }
    rect(ctx, cx - 26, row(4.95), 52, 79, C.ink2);
  });
}

/** One of the hotel's forward bays, 2.7u × 5.3u: three floors of tall windows, some shuttered. */
export function orielTexture() {
  return surface("oriel", 43, 85, false, (ctx) => {
    const r = rng(41);
    brickwork(ctx, 0, 0, 43, 85, C.grey4, C.grey3, r);
    rect(ctx, 0, 0, 1, 85, C.grey5);
    for (const [i, y] of [3, 32, 61].entries()) {
      rect(ctx, 5, y, 33, 2, C.grey5);
      rect(ctx, 6, y + 2, 31, 21, C.ink4);
      for (const x of [13, 21, 29]) rect(ctx, x, y + 2, 1, 21, C.grey5);
      rect(ctx, 6, y + 8, 31, 1, C.grey5);
      if (i !== 1) {
        rect(ctx, 6, y + 2, 15, 21, C.wood3);
        for (let ly = 3; ly < 22; ly += 2) rect(ctx, 7, y + ly, 13, 1, C.wood2);
      } else rect(ctx, 30, y + 10, 6, 13, C.skin0);
      rect(ctx, 4, y + 23, 35, 1, C.grey5);
      for (let x = 2; x < 42; x += 4) rect(ctx, x, y + 25, 2, 1, C.wood5);
    }
  });
}

/**
 * The green iron doors, 3.2u × 3.6u: a fixed lattice light over two leaves,
 * the right one standing open onto a lit hall.
 */
export function hotelDoorTexture() {
  return surface("door", 51, 58, false, (ctx) => {
    rect(ctx, 0, 0, 51, 58, C.ink2);
    const lattice = (x0: number, y0: number, w: number, h: number) => {
      rect(ctx, x0, y0, w, h, C.green1);
      for (let y = y0; y < y0 + h; y++)
        for (let x = x0; x < x0 + w; x++) {
          const a = (x - x0 + y - y0) % 6;
          const b = (x - x0 - (y - y0) + 600) % 6;
          if (a === 0 || b === 0) rect(ctx, x, y, 1, 1, C.green4);
        }
      rect(ctx, x0, y0, w, 1, C.green3);
      rect(ctx, x0, y0 + h - 1, w, 1, C.green3);
      rect(ctx, x0, y0, 1, h, C.green3);
      rect(ctx, x0 + w - 1, y0, 1, h, C.green3);
    };
    lattice(1, 1, 49, 11);
    rect(ctx, 0, 12, 51, 2, C.green3);
    // left leaf, shut
    lattice(1, 14, 16, 33);
    rect(ctx, 1, 47, 16, 11, C.green2);
    for (let i = 0; i < 4; i++) rect(ctx, 7 + i, 52 - i, 2 + (3 - i), 1, C.green4);
    rect(ctx, 14, 33, 2, 5, C.brass2);
    // the hall: a lamp, a counter's edge, the frame of a metal detector
    rect(ctx, 18, 14, 23, 44, C.wood2);
    rect(ctx, 18, 14, 23, 16, C.wood3);
    rect(ctx, 27, 15, 1, 7, C.ink2);
    rect(ctx, 24, 22, 7, 4, C.brass2);
    rect(ctx, 26, 23, 3, 2, C.light);
    rect(ctx, 21, 31, 2, 27, C.grey4);
    rect(ctx, 34, 31, 2, 27, C.grey4);
    rect(ctx, 21, 31, 15, 3, C.grey5);
    rect(ctx, 18, 50, 23, 8, C.wood1);
    for (let y = 52; y < 58; y += 3) rect(ctx, 18, y, 23, 1, C.wood3);
    // right leaf, swung in: seen nearly edge on
    lattice(41, 14, 9, 44);
  });
}

/** 9u × 8.4u: sooty stone with ochre pilasters over an open, green-tiled coffee house. */
export function cafeFacadeTexture() {
  return surface("cafe", 144, 134, false, (ctx) => {
    const r = rng(29);
    rect(ctx, 0, 0, 144, 134, C.wood6);
    speckle(ctx, 144, 134, r, [C.wood5, C.wood7], 0.1);
    rect(ctx, 0, 0, 144, 6, C.grey5);
    rect(ctx, 0, 6, 144, 2, C.wood3);
    for (let x = 3; x < 144; x += 7) rect(ctx, x, 6, 3, 3, C.grey4);
    for (const x of [0, 46, 92, 137]) {
      rect(ctx, x, 8, 7, 78, C.wood7);
      rect(ctx, x + 1, 8, 1, 78, C.skin0);
      rect(ctx, x + 5, 8, 1, 78, C.wood5);
      rect(ctx, x - 1, 8, 9, 3, C.skin0);
    }
    for (const y of [14, 52]) {
      for (const x of [16, 62, 108]) {
        rect(ctx, x - 2, y - 4, 22, 3, C.skin0);
        rect(ctx, x, y, 18, 28, C.wood7);
        rect(ctx, x + 2, y + 2, 14, 26, C.ink3);
        const open = (x + y) % 5 !== 0;
        for (const sx of open ? [x - 6, x + 18] : [x + 2, x + 10]) {
          rect(ctx, sx, y + 2, 6, 26, C.wood3);
          for (let ly = y + 4; ly < y + 27; ly += 3) rect(ctx, sx + 1, ly, 4, 1, C.wood2);
        }
        if (open) rect(ctx, x + 8, y + 2, 2, 26, C.grey3);
      }
    }
    rect(ctx, 0, 44, 144, 2, C.skin0);
    grime(ctx, 144, 46, 10, r, 22);
    // the café: a deep shaded room behind three doors, tiled in white and green
    rect(ctx, 0, 84, 144, 3, C.grey5);
    rect(ctx, 0, 87, 144, 47, C.grey4);
    for (let y = 88; y < 134; y += 6)
      for (let x = 0; x < 144; x += 6) rect(ctx, x, y, 5, 5, y > 112 ? C.green3 : C.grey5);
    for (const x of [8, 56, 104]) {
      rect(ctx, x - 2, 96, 36, 38, C.wood3);
      rect(ctx, x, 98, 32, 36, C.ink3);
      // mirror, shelf of glasses, a bare tube of light
      rect(ctx, x + 4, 103, 24, 8, C.blue0);
      rect(ctx, x + 4, 115, 24, 1, C.wood5);
      for (let i = 0; i < 8; i++) rect(ctx, x + 5 + i * 3, 112, 2, 3, i % 3 ? C.grey4 : C.brass1);
      rect(ctx, x + 6, 99, 20, 1, C.light);
      rect(ctx, x + 6, 100, 20, 1, C.brass1);
    }
  });
}

/** 9u × 7.4u: cream render, green shutters, and a juice shop tiled below. */
export function juiceFacadeTexture() {
  return surface("juice", 144, 118, false, (ctx) => {
    const r = rng(37);
    rect(ctx, 0, 0, 144, 118, C.grey5);
    speckle(ctx, 144, 118, r, [C.grey6, C.grey4], 0.09);
    rect(ctx, 0, 0, 144, 5, C.grey6);
    rect(ctx, 0, 5, 144, 2, C.grey3);
    for (const y of [12, 44]) {
      for (const [i, x] of [14, 62, 110].entries()) {
        rect(ctx, x - 2, y - 3, 24, 2, C.grey6);
        rect(ctx, x, y, 20, 24, C.grey3);
        rect(ctx, x + 2, y + 2, 16, 22, C.ink3);
        if ((i + y) % 3 === 0) {
          rect(ctx, x + 2, y + 2, 8, 22, C.green4);
          for (let ly = y + 4; ly < y + 23; ly += 3) rect(ctx, x + 3, ly, 6, 1, C.green3);
        } else {
          rect(ctx, x + 9, y + 2, 2, 22, C.grey4);
          rect(ctx, x + 2, y + 9, 16, 1, C.grey4);
        }
      }
    }
    grime(ctx, 144, 37, 12, r, 20);
    // fallen render
    for (const [x, y] of [
      [34, 50],
      [128, 16],
    ])
      brickwork(ctx, x, y, 11, 9, C.wood4, C.grey3, r);
    // the shop: white and blue tiles, a dark back
    rect(ctx, 0, 72, 144, 46, C.blue1);
    for (let y = 74; y < 118; y += 5)
      for (let x = 2; x < 144; x += 5) rect(ctx, x, y, 4, 4, (x + y) % 10 < 5 ? C.blue4 : C.grey6);
    rect(ctx, 26, 76, 92, 34, C.ink3);
    rect(ctx, 28, 88, 88, 2, C.wood5);
    for (let i = 0; i < 20; i++) rect(ctx, 30 + i * 4, 83, 3, 5, i % 4 === 0 ? C.brass2 : C.grey4);
    for (let i = 0; i < 30; i++)
      rect(ctx, 30 + Math.floor(r() * 82), 93 + Math.floor(r() * 9), 3, 3, pick(r, [C.wood7, C.red5, C.brass2]));
  });
}

/** Far blocks: rows of small windows, a few shutters and air conditioners. 4u × 4u. */
export function blockTexture(tone: "cream" | "tan" | "rose") {
  const [base, dark] = tone === "cream" ? [C.grey4, C.grey3] : tone === "tan" ? [C.wood6, C.wood5] : [C.grey3, C.grey2];
  return surface(`block-${tone}`, 64, 64, true, (ctx) => {
    const r = rng(tone.length * 53);
    rect(ctx, 0, 0, 64, 64, base);
    speckle(ctx, 64, 64, r, [dark], 0.08);
    for (let y = 8; y < 64; y += 22) {
      rect(ctx, 0, y + 17, 64, 1, dark);
      for (let x = 6; x < 64; x += 16) {
        rect(ctx, x, y, 7, 12, r() < 0.3 ? C.wood3 : r() < 0.1 ? C.green3 : C.ink4);
        rect(ctx, x - 1, y + 12, 9, 2, C.grey5);
        if (r() < 0.22) rect(ctx, x + 1, y + 14, 6, 3, C.grey6);
      }
    }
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
function arabic(ctx: Ctx, text: string, W: number, H: number, top: number, size: number, color: string) {
  for (let px = size; px > 6; px--) {
    const w = W * 2;
    const h = H * 3;
    const { ctx: t } = makeCanvas(w, h);
    t.font = `${px}px Tahoma, "Segoe UI", Arial, sans-serif`;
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
export function arabicSign(text: string, W: number, H: number, fg: string, bg: string, edge: string, size = 14) {
  return surface(`ar-${text}-${W}x${H}-${bg}`, W, H, false, (ctx) => {
    rect(ctx, 0, 0, W, H, edge);
    rect(ctx, 1, 1, W - 2, H - 2, bg);
    const lines = text.split("\n");
    const each = (H - 2) / lines.length;
    for (const [i, one] of lines.entries()) arabic(ctx, one, W, Math.floor(each), Math.round(1 + i * each), size, fg);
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
// The sky of the arrival view
// ---------------------------------------------------------------------------

export const SKY_W = 720;
export const SKY_H = 200;

/** What a compass and a map give, seen from the pavement opposite the door, looking south-south-east. */
const CITADEL = {
  /** Texel column, 28 degrees left of due south from the arrival camera. */
  x: 226,
  /** Drawn at twice its true angular size, or two minarets would be two texels. */
  size: 2,
};

/**
 * Cairo through June haze: a pale sky, the Muqattam ridge in the south-east, on
 * its spur the Citadel with the Mohammed Ali mosque's dome and two needle
 * minarets, small with distance; older minarets of the medieval city to the left of
 * it, and in front a crowd of roofs with dishes and water tanks. At the left
 * edge the slab of the telephone exchange that stands behind the hotel.
 * Row 0 is the top; the panel stands from y = -2 to y = 20 (≈ 9 texels/unit).
 */
export function skylineTexture() {
  return surface("skyline", SKY_W, SKY_H, false, (ctx) => {
    const r = rng(1183);
    /** Canvas row of a height in world units. */
    const row = (y: number) => Math.round(SKY_H - ((y + 2) / 22) * SKY_H);
    // sky: blue overhead, bleached to dust at the horizon
    const bands: [number, string][] = [
      [20, C.blue3],
      [16.5, C.blue4],
      [15, C.blue5],
      [14, C.grey5],
      [12.9, C.skin1],
    ];
    for (const [i, [top, color]] of bands.entries()) {
      rect(ctx, 0, row(top), SKY_W, SKY_H - row(top), color);
      if (i)
        for (let y = row(top) - 5; y < row(top) + 5; y++)
          for (let x = (y % 2) * 2; x < SKY_W; x += 4) rect(ctx, x, y, 2, 1, color);
    }
    // the ridge, high on the left and running out behind the hotel
    const ridge = (x: number) => 11.9 + Math.sin(x * 0.013) * 0.25 - Math.max(0, x - 300) * 0.012;
    for (let x = 0; x < SKY_W; x++) {
      const y = row(ridge(x) + r() * 0.1);
      rect(ctx, x, y, 1, SKY_H - y, C.skin0);
    }

    const stone = C.grey4;
    const shade = C.grey3;
    const dome = (cx: number, base: number, rad: number) => {
      for (let dy = 0; dy <= rad; dy++) {
        const w = Math.round(Math.sqrt(rad * rad - dy * dy));
        rect(ctx, cx - w, base - dy, w * 2 + 1, 1, stone);
        rect(ctx, cx - w, base - dy, Math.max(1, Math.floor(w * 0.6)), 1, shade);
      }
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

    // the Citadel: a long wall on the spur, the great mosque over it
    const { x: cx, size } = CITADEL;
    const wallTop = row(12.5);
    rect(ctx, cx - 26 * size, wallTop, 52 * size, 14, stone);
    for (const dx of [-26, -14, 10, 22]) rect(ctx, cx + dx * size, wallTop - 1, 3, 15, shade);
    const hall = wallTop - 3 * size;
    rect(ctx, cx - 6 * size, hall, 12 * size + 1, 3 * size, stone);
    for (const dx of [-4, 4]) dome(cx + dx * size, hall, 2 * size - 1);
    dome(cx, hall - 1, 3 * size);
    rect(ctx, cx, hall - 3 * size - 3, 1, 2, shade);
    for (const dx of [-7, 7]) {
      const x = cx + dx * size;
      const top = wallTop - 12 * size;
      rect(ctx, x, top + 3, 2, wallTop - top, shade);
      rect(ctx, x, top, 1, 3, shade);
      for (const f of [0.35, 0.65]) rect(ctx, x - 1, Math.round(top + 12 * size * f), 4, 1, C.grey2);
    }

    // minarets and domes of the medieval city, nearer and lower
    for (const [x, y, h] of [
      [96, 9.6, 34],
      [138, 9.2, 27],
      [176, 9.4, 30],
      [288, 9.0, 28],
      [330, 8.8, 24],
    ] as const)
      tower(x, row(y), h);
    for (const [x, y, rad] of [
      [108, 9.4, 6],
      [152, 9.3, 5],
      [300, 9.0, 5],
    ] as const)
      dome(x, row(y), rad);

    // the telephone exchange, twelve floors of glass and dust
    rect(ctx, 18, row(16.4), 66, 200, C.grey3);
    for (let y = row(16.1); y < SKY_H; y += 5)
      for (let x = 20; x < 82; x += 4) rect(ctx, x, y, 3, 3, (x * y) % 7 ? C.blue2 : C.grey4);

    // the roofs in front, two depths of them
    for (const [base, spread, tones] of [
      [8.0, 1.6, [C.grey4, C.wood7, C.grey5]],
      [5.6, 2.0, [C.wood6, C.grey3, C.grey4, C.wood7]],
    ] as const) {
      for (let x = -4; x < SKY_W;) {
        const w = 14 + Math.floor(r() * 30);
        const top = row(base + r() * spread);
        const tone = pick(r, tones);
        rect(ctx, x, top, w, SKY_H - top, tone);
        rect(ctx, x, top, w, 1, C.grey5);
        rect(ctx, x + w - 3, top + 1, 3, SKY_H - top, C.grey2);
        for (let wy = top + 5; wy < SKY_H - 4; wy += 7)
          for (let wx = x + 3; wx < x + w - 5; wx += 6) if (r() < 0.8) rect(ctx, wx, wy, 2, 3, C.ink5);
        if (r() < 0.6) {
          // a satellite dish
          const dx = x + 2 + Math.floor(r() * Math.max(1, w - 8));
          rect(ctx, dx, top - 4, 4, 3, C.grey6);
          rect(ctx, dx + 1, top - 5, 2, 1, C.grey6);
          rect(ctx, dx + 2, top - 1, 1, 1, C.ink4);
        }
        if (r() < 0.35) {
          const tx = x + Math.floor(r() * Math.max(1, w - 6));
          rect(ctx, tx, top - 6, 6, 4, C.grey5);
          rect(ctx, tx + 1, top - 2, 1, 2, C.ink4);
          rect(ctx, tx + 4, top - 2, 1, 2, C.ink4);
        }
        x += w + (r() < 0.2 ? 3 : 0);
      }
    }
  });
}
