/**
 * Painted surfaces of Alfi Bey Street: the paving, the three house fronts, the
 * hotel's green iron door, the signs (Arabic and Latin) and the skyline of the
 * arrival view. 16 texels per unit, palette inks only.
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

/** Small reddish and grey paving blocks laid in pairs. 4u. */
export function paverTexture() {
  return surface("pavers", 64, 64, true, (ctx) => {
    const r = rng(311);
    rect(ctx, 0, 0, 64, 64, C.grey1);
    for (let y = 0; y < 64; y += 4) {
      for (let x = 0; x < 64; x += 8) {
        const off = (y / 4) % 2 ? 4 : 0;
        const red = ((x + off) / 16 + y / 16) % 2 < 1;
        const tone = red
          ? pick(r, [C.grey3, C.grey3, C.wood5, C.grey2])
          : pick(r, [C.grey3, C.grey3, C.grey4, C.grey2]);
        rect(ctx, (x + off) % 64, y, 7, 3, tone);
        if (x + off + 7 > 64) rect(ctx, 0, y, x + off + 7 - 64, 3, tone);
      }
    }
    speckle(ctx, 64, 64, r, [C.grey4, C.grey2, C.grey5], 0.035);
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

/** An arched window with a stone surround and a lattice screen. */
function archWindow(ctx: Ctx, cx: number, y: number, w: number, h: number, shutter: boolean) {
  pointed(ctx, cx, y - 3, w + 6, h + 3, C.grey5);
  pointed(ctx, cx, y - 1, w + 2, h + 1, C.grey2);
  pointed(ctx, cx, y, w, h, C.ink3);
  const top = y + Math.round(w * 0.6);
  if (shutter) {
    rect(ctx, cx - w / 2, top, w, h - (top - y), C.wood3);
    for (let ly = top + 2; ly < y + h - 1; ly += 3) rect(ctx, cx - w / 2 + 1, ly, w - 2, 1, C.wood2);
    rect(ctx, cx, top, 1, h - (top - y), C.wood1);
  } else {
    for (let ly = top + 3; ly < y + h; ly += 5) rect(ctx, cx - w / 2, ly, w, 1, C.green3);
    for (let lx = cx - w / 2 + 3; lx < cx + w / 2; lx += 4) rect(ctx, lx, top, 1, y + h - top, C.green3);
  }
  rect(ctx, cx - w / 2, top, w, 1, C.green4);
  rect(ctx, cx - w / 2 - 4, y + h, w + 8, 2, C.grey6);
  rect(ctx, cx - w / 2 - 4, y + h + 2, w + 8, 1, C.grey2);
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

/**
 * Hotel Windsor, 12u × 10u: dun brick, pointed windows above, and at street
 * level the striped yellow-and-red piers either side of the door (x = centre).
 */
export function hotelFacadeTexture() {
  return surface("hotel", 192, 160, false, (ctx) => {
    const r = rng(19);
    brickwork(ctx, 0, 0, 192, 160, C.grey4, C.grey3, r);
    // roof cornice with a crest of merlons
    rect(ctx, 0, 0, 192, 7, C.grey5);
    for (let x = 2; x < 192; x += 8) rect(ctx, x, 0, 4, 3, C.grey3);
    rect(ctx, 0, 7, 192, 2, C.grey2);
    // two floors of pointed windows
    for (let i = 0; i < 6; i++) {
      const cx = 16 + i * 32;
      archWindow(ctx, cx, 16, 14, 28, i % 3 === 1);
      archWindow(ctx, cx, 54, 16, 30, i % 4 === 2);
    }
    rect(ctx, 0, 48, 192, 2, C.grey6);
    rect(ctx, 0, 50, 192, 1, C.grey2);
    grime(ctx, 192, 51, 14, r, 26);
    // the ground floor sits under its own string course
    rect(ctx, 0, 90, 192, 3, C.grey6);
    rect(ctx, 0, 93, 192, 2, C.grey2);
    rect(ctx, 0, 95, 192, 65, C.grey3);
    speckle(ctx, 192, 160, r, [C.grey2, C.grey4], 0.03);
    // windows with iron grilles, far left and right
    for (const cx of [20, 172]) archWindow(ctx, cx, 104, 18, 38, false);
    // the piers: yellow brick checked with red
    for (const x of [52, 123]) {
      rect(ctx, x, 95, 17, 65, C.wood7);
      for (let y = 95; y < 160; y += 4) {
        rect(ctx, x, y + 3, 17, 1, C.wood5);
        const off = (y / 4) % 2 ? 0 : 3;
        for (let bx = off; bx < 17; bx += 6) rect(ctx, x + bx, y, Math.min(3, 17 - bx), 3, C.red3);
      }
      rect(ctx, x, 95, 1, 65, C.brass1);
      rect(ctx, x + 16, 95, 1, 65, C.brass1);
    }
    // dressed stone below
    rect(ctx, 0, 148, 192, 12, C.grey4);
    rect(ctx, 0, 148, 192, 1, C.grey5);
    for (let x = 12; x < 192; x += 24) rect(ctx, x, 149, 1, 11, C.grey2);
    // the dark behind the door
    rect(ctx, 69, 95, 54, 65, C.grey6);
    rect(ctx, 71, 97, 50, 63, C.ink2);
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

/** 9u × 8.4u: brick-red belle époque with ochre pilasters over an open café. */
export function cafeFacadeTexture() {
  return surface("cafe", 144, 134, false, (ctx) => {
    const r = rng(29);
    brickwork(ctx, 0, 0, 144, 134, C.wood4, C.wood3, r);
    rect(ctx, 0, 0, 144, 6, C.grey5);
    rect(ctx, 0, 6, 144, 2, C.wood2);
    for (let x = 3; x < 144; x += 7) rect(ctx, x, 6, 3, 3, C.grey4);
    for (const x of [0, 46, 92, 137]) {
      rect(ctx, x, 8, 7, 78, C.wood6);
      rect(ctx, x + 1, 8, 1, 78, C.wood7);
      rect(ctx, x + 5, 8, 1, 78, C.wood5);
      rect(ctx, x - 1, 8, 9, 3, C.wood7);
    }
    for (const y of [14, 52]) {
      for (const x of [16, 62, 108]) {
        rect(ctx, x - 2, y - 4, 22, 3, C.grey5);
        rect(ctx, x, y, 18, 28, C.grey5);
        rect(ctx, x + 2, y + 2, 14, 26, C.ink3);
        const open = (x + y) % 5 !== 0;
        for (const sx of open ? [x - 6, x + 18] : [x + 2, x + 10]) {
          rect(ctx, sx, y + 2, 6, 26, C.green3);
          for (let ly = y + 4; ly < y + 27; ly += 3) rect(ctx, sx + 1, ly, 4, 1, C.green2);
        }
        if (open) rect(ctx, x + 8, y + 2, 2, 26, C.grey3);
      }
    }
    rect(ctx, 0, 44, 144, 2, C.grey4);
    grime(ctx, 144, 46, 10, r, 16);
    // the café: a deep shaded room behind three doors
    rect(ctx, 0, 84, 144, 3, C.grey5);
    rect(ctx, 0, 87, 144, 47, C.green2);
    for (const x of [8, 56, 104]) {
      rect(ctx, x - 2, 96, 36, 38, C.wood3);
      rect(ctx, x, 98, 32, 36, C.ink3);
      // mirror, shelf of glasses, a hanging lamp
      rect(ctx, x + 4, 102, 24, 9, C.blue0);
      rect(ctx, x + 4, 115, 24, 1, C.wood5);
      for (let i = 0; i < 8; i++) rect(ctx, x + 5 + i * 3, 112, 2, 3, i % 3 ? C.grey4 : C.brass1);
      rect(ctx, x + 15, 98, 1, 3, C.ink1);
      rect(ctx, x + 14, 101, 3, 2, C.brass3);
    }
    for (let x = 0; x < 144; x += 4) rect(ctx, x, 129, 3, 5, x % 8 ? C.green3 : C.grey4);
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
  const [base, dark] = tone === "cream" ? [C.grey4, C.grey3] : tone === "tan" ? [C.wood6, C.wood5] : [C.dusk1, C.dusk0];
  return surface(`block-${tone}`, 64, 64, true, (ctx) => {
    const r = rng(tone.length * 53);
    rect(ctx, 0, 0, 64, 64, base);
    speckle(ctx, 64, 64, r, [dark], 0.08);
    for (let y = 8; y < 64; y += 22) {
      rect(ctx, 0, y + 17, 64, 1, dark);
      for (let x = 6; x < 64; x += 16) {
        rect(ctx, x, y, 7, 12, r() < 0.3 ? C.green3 : C.ink4);
        rect(ctx, x - 1, y + 12, 9, 2, C.grey5);
        if (r() < 0.22) rect(ctx, x + 1, y + 14, 6, 3, C.grey6);
      }
    }
  });
}

// ---------------------------------------------------------------------------
// Signs
// ---------------------------------------------------------------------------

/** Arabic, rasterised by the browser and then cut to hard texels. */
function arabic(ctx: Ctx, text: string, W: number, H: number, size: number, color: string) {
  const { ctx: t } = makeCanvas(W, H);
  t.font = `bold ${size}px Tahoma, "Segoe UI", Arial, sans-serif`;
  t.textAlign = "center";
  t.textBaseline = "middle";
  t.direction = "rtl";
  t.fillStyle = "#ffffff";
  t.fillText(text, W / 2, H / 2);
  const data = t.getImageData(0, 0, W, H).data;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3]! > 105) rect(ctx, x, y, 1, 1, color);
}

/** A painted board with Arabic on it. */
export function arabicSign(text: string, W: number, H: number, fg: string, bg: string, edge: string, size = H - 3) {
  return surface(`ar-${text}-${W}x${H}-${bg}`, W, H, false, (ctx) => {
    rect(ctx, 0, 0, W, H, edge);
    rect(ctx, 1, 1, W - 2, H - 2, bg);
    arabic(ctx, text, W, H, size, fg);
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

/**
 * Cairo through June haze: a pale sky, the Muqattam ridge, on it the Citadel
 * with the Mohammed Ali mosque's dome and two needle minarets, older minarets
 * and domes below, and in front a crowd of roofs with dishes and water tanks.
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
      [14, C.blue5],
      [12, C.grey5],
      [8.5, C.skin0],
    ];
    for (const [i, [top, color]] of bands.entries()) {
      rect(ctx, 0, row(top), SKY_W, SKY_H - row(top), color);
      if (i)
        for (let y = row(top) - 5; y < row(top) + 5; y++)
          for (let x = (y % 2) * 2; x < SKY_W; x += 4) rect(ctx, x, y, 2, 1, color);
    }
    // the ridge
    const ridge = (x: number) => 7.2 + Math.sin(x * 0.011) * 0.5 + (x > 400 ? Math.min(1.3, (x - 400) / 60) : 0);
    for (let x = 0; x < SKY_W; x++) {
      const y = row(ridge(x) + r() * 0.12);
      rect(ctx, x, y, 1, SKY_H - y, C.grey4);
    }

    const stone = C.grey3;
    const shade = C.grey2;
    const dome = (cx: number, base: number, rad: number, fill: string) => {
      for (let dy = 0; dy <= rad; dy++) {
        const w = Math.round(Math.sqrt(rad * rad - dy * dy));
        rect(ctx, cx - w, base - dy, w * 2 + 1, 1, fill);
        rect(ctx, cx + Math.round(w * 0.35), base - dy, Math.ceil(w * 0.65) + 1, 1, shade);
      }
      rect(ctx, cx, base - rad - 4, 1, 4, shade);
    };
    /** An Ottoman needle: thin shaft, two galleries, a pointed cap. */
    const needle = (x: number, base: number, top: number) => {
      rect(ctx, x, top + 9, 3, base - top - 9, stone);
      rect(ctx, x + 2, top + 9, 1, base - top - 9, shade);
      for (const f of [0.3, 0.62]) rect(ctx, x - 1, Math.round(top + (base - top) * f), 5, 2, shade);
      for (let i = 0; i < 9; i++) rect(ctx, x + (i < 5 ? 1 : 0), top + i, i < 5 ? 1 : 3, 1, shade);
    };
    /** A Mamluk minaret: square foot, narrower drum, a bulb on top. */
    const tower = (x: number, base: number, h: number) => {
      const a = base - Math.round(h * 0.45);
      const b = base - Math.round(h * 0.8);
      rect(ctx, x - 3, a, 7, base - a, stone);
      rect(ctx, x - 4, a, 9, 2, shade);
      rect(ctx, x - 2, b, 5, a - b, stone);
      rect(ctx, x - 3, b, 7, 2, shade);
      rect(ctx, x - 1, b - 6, 3, 6, stone);
      rect(ctx, x - 2, b - 10, 5, 4, shade);
      rect(ctx, x, b - 13, 1, 3, shade);
      rect(ctx, x + 2, b + 2, 1, base - b - 2, shade);
    };

    // the Citadel: walls with round bastions, the great mosque on top
    const cx = 486;
    const wallTop = row(9.2);
    rect(ctx, cx - 66, wallTop, 132, row(8) - wallTop + 6, stone);
    for (let x = cx - 66; x < cx + 66; x += 5) rect(ctx, x, wallTop - 2, 3, 2, stone);
    for (const x of [cx - 66, cx - 28, cx + 24, cx + 60]) {
      rect(ctx, x, wallTop - 3, 10, row(8) - wallTop + 9, stone);
      rect(ctx, x + 6, wallTop - 3, 4, row(8) - wallTop + 9, shade);
    }
    const hall = row(10.4);
    rect(ctx, cx - 30, hall, 60, wallTop - hall, stone);
    for (let x = cx - 26; x < cx + 28; x += 7) rect(ctx, x, hall + 4, 2, 5, shade);
    for (const dx of [-24, 24]) dome(cx + dx, hall, 7, C.grey4);
    for (const dx of [-13, 13]) dome(cx + dx, hall - 6, 9, C.grey4);
    rect(ctx, cx - 13, hall - 9, 27, 9, stone);
    dome(cx, hall - 8, 16, C.grey4);
    needle(cx - 38, wallTop, row(16.4));
    needle(cx + 35, wallTop, row(16.4));

    // older minarets and domes of the city below
    for (const [x, y, h] of [
      [318, 6.2, 44],
      [378, 5.6, 34],
      [566, 6.4, 40],
      [602, 5.8, 30],
      [236, 6.0, 30],
    ] as const)
      tower(x, row(y), h);
    for (const [x, y, rad] of [
      [346, 6.4, 8],
      [584, 6.0, 7],
      [214, 5.9, 6],
      [420, 6.6, 9],
    ] as const)
      dome(x, row(y), rad, C.grey4);

    // the roofs in front, two depths of them
    for (const [base, spread, tones] of [
      [5.6, 2.2, [C.grey3, C.wood6, C.grey4]],
      [3.4, 2.4, [C.wood5, C.grey3, C.grey2, C.dusk1]],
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
