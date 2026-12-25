/**
 * Painted surfaces for the Eminönü quay: granite slabs, the Golden Horn, the
 * mosque's cream ashlar, the Galata Bridge's fascia, Turkish lettering and the
 * far skyline seen on arrival. 16 texels per unit, palette inks only.
 */
import * as THREE from "three";
import { C } from "../engine/palette";
import { drawPixelText } from "../engine/pixelFont";
import { cached, line, makeCanvas, pick, rect, rng, speckle, toTexture } from "../engine/textures";
import { drawSignText, signTextWidth } from "./signs";

type Ctx = CanvasRenderingContext2D;

function paint(key: string, W: number, H: number, repeat: boolean, draw: (ctx: Ctx) => void) {
  return cached(`ist-${key}`, () => {
    const { canvas, ctx } = makeCanvas(W, H);
    draw(ctx);
    return toTexture(canvas, repeat);
  });
}

// ---------------------------------------------------------------------------
// Ground and water
// ---------------------------------------------------------------------------

/** Big granite pavers in two greys, laid in broad crossing bands, as on the quay in May 2006. 8u. */
export function quayTexture() {
  return paint("quay", 128, 128, true, (ctx) => {
    const r = rng(1461);
    for (let ty = 0; ty < 8; ty++)
      for (let tx = 0; tx < 8; tx++) {
        const band = tx === 1 || ty === 5;
        const tone = band ? pick(r, [C.grey1, C.grey2, C.grey1]) : pick(r, [C.grey3, C.grey3, C.grey2]);
        const [x, y] = [tx * 16, ty * 16];
        rect(ctx, x, y, 16, 16, tone);
        rect(ctx, x, y + 15, 16, 1, band ? C.grey0 : C.grey2);
        rect(ctx, x + 15, y, 1, 16, band ? C.grey0 : C.grey2);
        for (let i = 0; i < 3; i++)
          rect(
            ctx,
            x + 2 + Math.floor(r() * 9),
            y + 2 + Math.floor(r() * 11),
            2 + Math.floor(r() * 4),
            1,
            band ? C.grey2 : C.grey4,
          );
      }
    // old chewing gum, husks and a few darker stains
    for (let i = 0; i < 40; i++) rect(ctx, Math.floor(r() * 126), Math.floor(r() * 126), 1 + (i % 2), 1, C.grey1);
  });
}

/** Tram ballast: broken stone, dark with brake dust. 4u. */
export function ballastTexture() {
  return paint("ballast", 64, 64, true, (ctx) => {
    const r = rng(1930);
    rect(ctx, 0, 0, 64, 64, C.grey0);
    for (let i = 0; i < 900; i++)
      rect(
        ctx,
        Math.floor(r() * 63),
        Math.floor(r() * 64),
        1 + Math.floor(r() * 2),
        1,
        pick(r, [C.grey1, C.grey2, C.wood3, C.ink4, C.grey1]),
      );
  });
}

/** White tiles down the underpass stairs, grubby at the foot. 2u. */
export function tileTexture() {
  return paint("tiles", 32, 48, true, (ctx) => {
    const r = rng(8);
    rect(ctx, 0, 0, 32, 48, C.grey4);
    for (let y = 0; y < 48; y += 4) rect(ctx, 0, y, 32, 1, C.grey3);
    for (let y = 0; y < 48; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < 32; x += 4) rect(ctx, x, y, 1, 4, C.grey3);
    rect(ctx, 0, 6, 32, 3, C.blue2);
    speckle(ctx, 32, 48, r, [C.grey2], 0.04);
  });
}

/** "Istanbul meets its tulips": the city's posters of that spring, tulips on white. */
export function tulipTexture() {
  return paint("tulips", 40, 30, false, (ctx) => {
    rect(ctx, 0, 0, 40, 30, C.grey6);
    rect(ctx, 0, 0, 40, 1, C.blue2);
    for (const [x, w] of [
      [6, 9],
      [17, 5],
      [24, 11],
    ] as const)
      rect(ctx, x, 3, w, 2, C.blue1);
    rect(ctx, 11, 6, 18, 1, C.blue2);
    for (const [x, c] of [
      [5, C.red4],
      [12, C.brass3],
      [19, C.red5],
      [26, C.dusk1],
      [33, C.red4],
    ] as const) {
      rect(ctx, x - 1, 12, 5, 7, c);
      rect(ctx, x, 10, 1, 2, c);
      rect(ctx, x + 2, 10, 1, 2, c);
      rect(ctx, x, 19, 3, 1, c);
      rect(ctx, x + 1, 20, 1, 9, C.green4);
      rect(ctx, x - 1, 23, 1, 5, C.green4);
      rect(ctx, x + 3, 22, 1, 6, C.green4);
    }
  });
}

/** What the pavement sellers lay out: rows of sunglasses, watches and lighters on a cloth. */
export function matTexture(seed: number, cloth: string) {
  return paint(`mat-${seed}-${cloth}`, 44, 20, false, (ctx) => {
    const r = rng(seed);
    rect(ctx, 0, 0, 44, 20, cloth);
    rect(ctx, 0, 0, 44, 1, C.grey4);
    rect(ctx, 0, 19, 44, 1, C.grey4);
    for (let y = 2; y < 17; y += 4)
      for (let x = 2; x < 41; x += 5) {
        const c = pick(r, [C.grey6, C.brass3, C.red5, C.neonTeal, C.blue4, C.ink2, C.grey4]);
        // a pair of lenses, or a strap with its face
        if (y % 8 === 2) {
          rect(ctx, x, y, 1, 2, c);
          rect(ctx, x + 2, y, 1, 2, c);
          rect(ctx, x + 1, y, 1, 1, C.grey4);
        } else {
          rect(ctx, x + 1, y - 1, 1, 4, pick(r, [C.wood5, C.ink3, C.grey4]));
          rect(ctx, x, y, 3, 2, c);
        }
      }
  });
}

/** The inlet: short horizontal ripples on deep blue. 8u. */
export function waterTexture() {
  return paint("water", 128, 128, true, (ctx) => {
    const r = rng(29);
    rect(ctx, 0, 0, 128, 128, C.blue1);
    for (let i = 0; i < 520; i++) {
      const x = Math.floor(r() * 128);
      const y = Math.floor(r() * 128);
      const w = 2 + Math.floor(r() * 7);
      const c = pick(r, [C.blue0, C.blue0, C.blue2, C.blue2, C.blue2, C.blue3]);
      rect(ctx, x, y, Math.min(w, 128 - x), 1, c);
      if (x + w > 128) rect(ctx, 0, y, x + w - 128, 1, c);
    }
  });
}

// ---------------------------------------------------------------------------
// Stone and lead
// ---------------------------------------------------------------------------

/** Cream ashlar in courses, streaked by old rain. 4u. */
export function ashlarTexture() {
  return paint("ashlar", 64, 64, true, (ctx) => {
    const r = rng(1597);
    rect(ctx, 0, 0, 64, 64, C.grey4);
    for (let row = 0; row < 8; row++) {
      const y = row * 8;
      for (let x = (row % 2) * 8; x < 64 + 16; x += 16) {
        const tone = pick(r, [C.grey4, C.grey4, C.grey5, C.grey4, C.grey3]);
        for (let i = 0; i < 16; i++) rect(ctx, (x + i) % 64, y, 1, 7, tone);
        rect(ctx, x % 64, y, 1, 8, C.grey3);
      }
      rect(ctx, 0, y + 7, 64, 1, C.grey3);
    }
    for (let i = 0; i < 30; i++)
      rect(ctx, Math.floor(r() * 64), Math.floor(r() * 56), 1, 3 + Math.floor(r() * 6), C.grey3);
  });
}

/** Lead sheets over a dome: thin ribs running up. */
export function leadTexture() {
  return paint("lead", 128, 32, true, (ctx) => {
    rect(ctx, 0, 0, 128, 32, C.grey3);
    for (let x = 0; x < 128; x += 8) {
      rect(ctx, x, 0, 1, 32, C.grey2);
      rect(ctx, x + 1, 0, 1, 32, C.grey4);
      rect(ctx, x + 4, 0, 2, 32, C.blue3);
    }
    rect(ctx, 0, 0, 128, 1, C.grey2);
    rect(ctx, 0, 30, 128, 2, C.grey2);
  });
}

function arch(ctx: Ctx, x: number, y: number, w: number, h: number, frame: string, pane: string, grille?: string) {
  const cx = x + w / 2;
  const rad = w / 2;
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const dx = x + px + 0.5 - cx;
      const dy = rad - (py + 0.5);
      // a slightly pointed Ottoman head
      if (dy > 0 && dx * dx + dy * dy * 0.8 > rad * rad) continue;
      const edge = px === 0 || px === w - 1 || (dy > 0 && dx * dx + dy * dy * 0.8 > (rad - 1.2) * (rad - 1.2));
      rect(ctx, x + px, y + py, 1, 1, edge ? frame : pane);
      if (!edge && grille && (px % 3 === 1 || py % 3 === 0)) rect(ctx, x + px, y + py, 1, 1, grille);
    }
  }
}

/** The forecourt wall of the New Mosque: two rows of windows and the tall portal. */
export function mosqueWallTexture(w: number, h: number) {
  const W = Math.round(w * 16);
  const H = Math.round(h * 16);
  return paint(`mosque-${W}x${H}`, W, H, false, (ctx) => {
    ctx.drawImage(ashlarTexture().image as HTMLCanvasElement, 0, 0);
    for (let x = 64; x < W; x += 64) ctx.drawImage(ashlarTexture().image as HTMLCanvasElement, x, 0);
    rect(ctx, 0, 0, W, 2, C.grey5);
    rect(ctx, 0, 2, W, 1, C.grey2);
    rect(ctx, 0, H - 5, W, 5, C.grey3);
    const mid = Math.floor(W / 2);
    for (let x = 6; x < W - 12; x += 17) {
      if (Math.abs(x + 4 - mid) < 20) continue;
      arch(ctx, x, 6, 9, 14, C.grey3, C.blue0, C.grey2);
      rect(ctx, x, H - 25, 9, 17, C.grey5);
      rect(ctx, x + 1, H - 23, 7, 14, C.blue0);
      for (let i = 2; i < 7; i += 2) rect(ctx, x + i, H - 23, 1, 14, C.grey1);
      for (let j = 3; j < 14; j += 4) rect(ctx, x + 1, H - 23 + j, 7, 1, C.grey1);
    }
    // the portal: a marble frame, a gilt tablet and the deep doorway
    rect(ctx, mid - 17, 3, 34, H - 3, C.grey5);
    rect(ctx, mid - 17, 3, 1, H - 3, C.grey3);
    rect(ctx, mid + 16, 3, 1, H - 3, C.grey3);
    arch(ctx, mid - 12, 7, 24, H - 7, C.grey3, C.grey4);
    rect(ctx, mid - 8, H - 33, 16, 6, C.green1);
    const r = rng(7);
    for (let i = 0; i < 22; i++)
      rect(ctx, mid - 7 + Math.floor(r() * 14), H - 32 + Math.floor(r() * 4), 1, 1, C.brass2);
    arch(ctx, mid - 8, H - 25, 16, 25, C.wood1, C.ink2);
    rect(ctx, mid, H - 18, 1, 18, C.wood2);
  });
}

/** A shop house at the foot of the Mahmutpaşa climb. */
export function hanTexture(night = false) {
  return paint(`han-${night}`, 64, 88, false, (ctx) => {
    const r = rng(88);
    rect(ctx, 0, 0, 64, 88, C.wood6);
    speckle(ctx, 64, 88, r, [C.wood5, C.wood7], 0.06);
    rect(ctx, 0, 0, 64, 2, C.grey5);
    for (const y of [8, 34]) {
      for (let x = 6; x < 60; x += 20) {
        rect(ctx, x - 1, y - 1, 13, 18, C.grey5);
        rect(ctx, x, y, 11, 16, C.blue0);
        rect(ctx, x + 5, y, 1, 16, C.grey4);
        rect(ctx, x, y + 7, 11, 1, C.grey4);
        rect(ctx, x - 1, y + 17, 13, 2, C.grey3);
      }
    }
    rect(ctx, 0, 58, 64, 30, C.wood2);
    for (let x = 4; x < 60; x += 6) {
      rect(ctx, x, 66, 4, 20, pick(r, [C.red3, C.blue2, C.green3, C.grey5, C.brass2, C.dusk0]));
      rect(ctx, x, 66, 4, 1, C.grey4);
    }
  });
}

// ---------------------------------------------------------------------------
// The Galata Bridge
// ---------------------------------------------------------------------------

/** The upper deck's side: blue-grey plates with a band of pierced octagons. 4u. */
export function fasciaTexture() {
  return paint("fascia", 64, 8, true, (ctx) => {
    rect(ctx, 0, 0, 64, 8, C.blue2);
    rect(ctx, 0, 0, 64, 1, C.grey5);
    rect(ctx, 0, 7, 64, 1, C.blue0);
    for (let x = 2; x < 64; x += 8) {
      rect(ctx, x, 2, 4, 4, C.blue1);
      rect(ctx, x + 1, 3, 2, 2, C.blue3);
      rect(ctx, x + 6, 1, 1, 6, C.blue1);
    }
  });
}

/** The fish restaurants slung under the deck: lit panes, awnings, tables. 8u. */
export function diningTexture() {
  return paint("dining", 128, 24, true, (ctx) => {
    const r = rng(2003);
    rect(ctx, 0, 0, 128, 24, C.wood1);
    for (let x = 0; x < 128; x += 32) {
      const hue = [C.red3, C.green3, C.red4, C.blue2][x / 32]!;
      for (let i = 0; i < 30; i++) rect(ctx, x + 1 + i, 0, 1, 5 + (i % 5 < 3 ? 1 : 0), i % 5 < 3 ? hue : C.grey5);
      rect(ctx, x + 3, 8, 26, 10, C.brass1);
      for (let i = 0; i < 4; i++) rect(ctx, x + 3 + i * 7, 8, 1, 10, C.wood1);
      for (let i = 0; i < 18; i++)
        rect(ctx, x + 4 + Math.floor(r() * 24), 9 + Math.floor(r() * 5), 1, 1, pick(r, [C.brass3, C.skin1, C.brass2]));
      // diners, dark against the glass
      for (let i = 0; i < 3; i++) {
        const dx = x + 6 + i * 8 + Math.floor(r() * 3);
        rect(ctx, dx, 13, 2, 2, C.wood0);
        rect(ctx, dx - 1, 15, 4, 3, C.wood0);
      }
      rect(ctx, x + 2, 18, 28, 1, C.grey5);
      rect(ctx, x, 19, 1, 5, C.grey4);
    }
  });
}

/** A crescent and star on red, hung on the bridge towers. */
export function bannerTexture() {
  return paint("banner", 20, 28, false, (ctx) => {
    rect(ctx, 0, 0, 20, 28, C.red4);
    rect(ctx, 0, 0, 20, 1, C.red3);
    for (let y = -5; y <= 5; y++)
      for (let x = -5; x <= 5; x++)
        if (x * x + y * y <= 27 && (x - 2) * (x - 2) + y * y > 17) rect(ctx, 9 + x, 10 + y, 1, 1, C.grey6);
    for (const [x, y] of [
      [14, 8],
      [13, 10],
      [14, 10],
      [15, 10],
      [14, 9],
      [13, 11],
      [15, 11],
    ])
      rect(ctx, x!, y!, 1, 1, C.grey6);
    for (let x = 3; x < 17; x += 2) rect(ctx, x, 22, 1, 2, C.grey6);
  });
}

// ---------------------------------------------------------------------------
// Lettering
// ---------------------------------------------------------------------------

/**
 * The sign font knows Hungarian accents only; İ gets its dot and Ş, Ç their
 * cedillas here. `arrow` points the way at the left end.
 */
export function turkishSign(text: string, fg: string, bg: string, arrow = false) {
  return paint(`sign-${text}-${fg}-${bg}-${arrow}`, signTextWidth(plain(text)) + (arrow ? 14 : 6), 13, false, (ctx) => {
    const W = ctx.canvas.width;
    rect(ctx, 0, 0, W, 13, C.ink1);
    rect(ctx, 1, 1, W - 2, 11, bg);
    let x = 3;
    if (arrow) {
      rect(ctx, 3, 6, 6, 1, fg);
      line(ctx, 3, 6, 5, 4, fg);
      line(ctx, 3, 6, 5, 8, fg);
      x = 11;
    }
    for (const ch of text) {
      const [base, mark] = ch.normalize("NFD");
      const own = mark === "\u0307" || mark === "\u0327";
      const glyph = own ? base! : ch;
      drawSignText(ctx, glyph, x, 4, fg);
      if (mark === "\u0307") rect(ctx, x + 1, 2, 1, 1, fg);
      if (mark === "\u0327") rect(ctx, x + 1, 9, 1, 2, fg);
      x += signTextWidth(glyph) + 1;
    }
  });
}

const plain = (text: string) => [...text].map((c) => c.normalize("NFD")[0]).join("");

/** The ferry company's board: columns of times nobody can read from here. */
export function timetableTexture() {
  return paint("timetable", 40, 30, false, (ctx) => {
    const r = rng(5);
    // a blue enamel board of sailings: header, a ferry, two columns of times
    rect(ctx, 0, 0, 40, 30, C.grey5);
    rect(ctx, 1, 1, 38, 28, C.blue1);
    rect(ctx, 1, 1, 38, 8, C.red3);
    drawPixelText(ctx, "VAPUR", 12, 2, C.grey6);
    rect(ctx, 3, 5, 7, 2, C.grey6);
    rect(ctx, 5, 3, 3, 2, C.grey6);
    rect(ctx, 6, 2, 1, 1, C.brass3);
    for (let col = 0; col < 2; col++) {
      const x = 3 + col * 19;
      rect(ctx, x, 11, 15, 2, C.brass3);
      for (let y = 15; y < 28; y += 3) {
        rect(ctx, x, y, 3, 1, C.grey6);
        rect(ctx, x + 4, y, 3, 1, C.grey6);
        rect(ctx, x + 10, y, 2 + Math.floor(r() * 4), 1, C.blue5);
      }
    }
  });
}

// ---------------------------------------------------------------------------
// The far shore, seen only on arrival
// ---------------------------------------------------------------------------

/** How hard the painted sky is driven, so that the tonemap hands back the ink. */
export const SKY_BOOST = 1.6;

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const srgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

/** Undo the composite's exposure and tonemap, texel by texel. */
function unTonemap(ctx: Ctx) {
  const { width, height } = ctx.canvas;
  const img = ctx.getImageData(0, 0, width, height);
  const table = Array.from({ length: 256 }, (_, i) => {
    const x = -Math.log(1 - Math.min(0.97, lin(i / 255))) / (1.25 * SKY_BOOST);
    return Math.round(255 * srgb(Math.min(1, x)));
  });
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = table[img.data[i]!]!;
    img.data[i + 1] = table[img.data[i + 1]!]!;
    img.data[i + 2] = table[img.data[i + 2]!]!;
  }
  ctx.putImageData(img, 0, 0);
}

const disc = (ctx: Ctx, cx: number, cy: number, rad: number, c: string) => {
  for (let y = -rad; y <= 0; y++) {
    const half = Math.floor(Math.sqrt(rad * rad - y * y));
    rect(ctx, cx - half, cy + y, half * 2 + 1, 1, c);
  }
};

function minaret(ctx: Ctx, x: number, foot: number, h: number, balconies: number, c: string) {
  rect(ctx, x, foot - h, 2, h, c);
  for (let i = 0; i < balconies; i++) rect(ctx, x - 1, foot - Math.round(h * (0.5 + i * 0.14)), 4, 1, c);
  rect(ctx, x, foot - h - 6, 1, 6, c);
  rect(ctx, x, foot - h - 3, 2, 3, c);
}

/** Süleymaniye on its hill: the great dome, its half domes and four minarets. */
function suleymaniye(ctx: Ctx, cx: number, foot: number, c: string, lit: string) {
  rect(ctx, cx - 34, foot - 14, 68, 14, c);
  for (let x = -32; x < 34; x += 7) disc(ctx, cx + x, foot - 14, 3, c);
  disc(ctx, cx - 19, foot - 17, 11, c);
  disc(ctx, cx + 19, foot - 17, 11, c);
  rect(ctx, cx - 17, foot - 26, 34, 12, c);
  disc(ctx, cx, foot - 26, 17, c);
  rect(ctx, cx, foot - 49, 1, 6, c);
  for (let x = -14; x <= 14; x += 5) rect(ctx, cx + x, foot - 25, 1, 3, lit);
  for (let x = -30; x <= 30; x += 6) rect(ctx, cx + x, foot - 9, 2, 4, lit);
  // the morning side of the domes
  for (let y = 2; y < 15; y++) {
    const half = Math.floor(Math.sqrt(17 * 17 - y * y));
    rect(ctx, cx - half, foot - 26 - y, 3, 1, lit);
  }
  // the two near minarets are the taller pair
  minaret(ctx, cx - 40, foot, 52, 2, c);
  minaret(ctx, cx + 39, foot, 52, 2, c);
  minaret(ctx, cx - 26, foot - 6, 58, 3, c);
  minaret(ctx, cx + 25, foot - 6, 58, 3, c);
}

/** Old stacked houses climbing a slope between `top(x)` and `foot`. */
function town(ctx: Ctx, x0: number, x1: number, foot: number, top: (t: number) => number, seed: number) {
  const r = rng(seed);
  for (let row = 0; row < 14; row++) {
    for (let x = x0 - 6; x < x1;) {
      const w = 7 + Math.floor(r() * 9);
      const t = (x + w / 2 - x0) / (x1 - x0);
      const crest = top(Math.min(1, Math.max(0, t)));
      const y = crest + row * 7 + Math.floor(r() * 4);
      if (y < foot - 4 && t > 0 && t < 1) {
        const body = pick(r, [C.grey4, C.grey5, C.grey3, C.skin0, C.wood6, C.grey4, C.wood7, C.blue4]);
        rect(ctx, x, y, w, foot - y, body);
        rect(ctx, x - 1, y - 2, w + 2, 2, pick(r, [C.red3, C.wood4, C.grey2, C.grey3, C.wood5]));
        for (let wx = x + 1; wx < x + w - 2; wx += 3)
          for (let wy = y + 2; wy < y + 7; wy += 3) rect(ctx, wx, wy, 1, 2, C.blue1);
      }
      x += w + Math.floor(r() * 2);
    }
  }
}

/** Sky, the two shores and the water's far edge, at eight texels a unit. */
export function skylineTexture() {
  return cached("ist-skyline", () => {
    const W = 768;
    const H = 208;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(1453);
    // morning: deep above, warm haze on the horizon
    const bands: [number, string][] = [
      [0, C.blue2],
      [52, C.blue3],
      [96, C.blue4],
      [128, C.blue5],
      [146, C.grey6],
      [156, C.skin1],
    ];
    for (const [i, [y, c]] of bands.entries()) {
      const end = bands[i + 1]?.[0] ?? H;
      rect(ctx, 0, y, W, end - y, c);
      for (let k = 1; k <= 3; k++)
        for (let x = k % 2; x < W; x += 1 + k) rect(ctx, x, end - k * 2 + 1, 1, 1, bands[i + 1]?.[1] ?? c);
    }
    // long thin clouds
    for (let i = 0; i < 26; i++) {
      const x = Math.floor(r() * W);
      const y = 40 + Math.floor(r() * 80);
      const w = 20 + Math.floor(r() * 70);
      rect(ctx, x, y, w, 2, y > 92 ? C.grey6 : C.blue4);
      rect(ctx, x + 8, y - 2, Math.floor(w / 2), 2, y > 92 ? C.grey6 : C.blue4);
    }
    // far Asian hills between the two shores
    for (let x = 0; x < W; x++) {
      const y = 158 + Math.round(Math.sin(x * 0.021) * 4 + Math.sin(x * 0.057) * 2);
      rect(ctx, x, y, 1, H - y, C.blue3);
    }
    // the strait between the two shores, seen between the headlands
    rect(ctx, 0, 189, W, H - 189, C.blue2);
    for (let i = 0; i < 260; i++)
      rect(
        ctx,
        Math.floor(r() * W),
        190 + Math.floor(r() * 18),
        3 + Math.floor(r() * 9),
        1,
        pick(r, [C.blue3, C.blue1, C.blue4]),
      );
    // left: our own side of the Golden Horn, climbing from the quay to the third
    // hill and Süleymaniye. No water lies between: it is the same shore.
    const hill = (x: number) => Math.round(158 + ((x - 298) / 120) ** 2 * 10);
    const shore = (x: number) => (x < 350 ? H : Math.round(H - ((x - 350) / 46) * (H - 187)));
    for (let x = 0; x < 396; x++) rect(ctx, x, Math.min(187, hill(x)), 1, shore(x) - Math.min(187, hill(x)), C.blue1);
    town(ctx, 0, 372, H, (t) => hill(t * 372) + 3, 11);
    suleymaniye(ctx, 298, 162, C.blue3, C.blue5);
    // Rüstem Paşa on its terrace below: one dome, one minaret
    rect(ctx, 356, 160, 22, 12, C.grey4);
    disc(ctx, 367, 160, 8, C.grey3);
    minaret(ctx, 380, 172, 34, 1, C.grey4);
    // right: Beyoğlu across the water, stacked up the hill (the tower is built in the set)
    for (let x = 430; x < W; x++) {
      const t = (x - 430) / (W - 430);
      const y = Math.round(184 - Math.sin(Math.min(1, t * 2.2) * 1.55) * 44);
      rect(ctx, x, y, 1, H - y, C.green2);
    }
    town(ctx, 432, W, 188, (t) => 182 - Math.sin(Math.min(1, t * 2.2) * 1.55) * 40, 23);
    // judas trees in bloom on the slopes, as they are in May
    for (let i = 0; i < 90; i++) {
      const x = 440 + Math.floor(r() * 300);
      const y = 168 + Math.floor(r() * 18);
      rect(ctx, x, y, 2, 2, r() < 0.5 ? C.dusk1 : C.green3);
    }
    rect(ctx, 430, 186, W - 430, 3, C.grey3);
    // small craft out on the water
    for (const [x, y] of [
      [330, 192],
      [412, 196],
      [640, 194],
    ]) {
      rect(ctx, x!, y!, 22, 3, C.grey6);
      rect(ctx, x! + 4, y! - 3, 12, 3, C.grey5);
      rect(ctx, x! + 9, y! - 7, 3, 4, C.brass2);
      rect(ctx, x! - 14, y! + 3, 14, 1, C.blue5);
    }
    unTonemap(ctx);
    return toTexture(canvas, false);
  });
}

export function skylineMaterial() {
  sky ??= new THREE.MeshBasicMaterial({ map: skylineTexture() });
  sky.color.setScalar(SKY_BOOST);
  return sky;
}
let sky: THREE.MeshBasicMaterial | undefined;
