/**
 * Painted surfaces for the Eminönü quay: granite slabs, the Golden Horn, the
 * mosque's cream ashlar, the Galata Bridge's fascia, Turkish lettering and the
 * far skyline seen on arrival. 16 texels per unit, palette inks only.
 */
import * as THREE from "three";
import { C } from "../engine/palette";
import { write } from "../engine/anime/letters";
import { drawPixelText } from "../engine/pixelFont";
import { lettering } from "../engine/samples";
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
        const tone = band ? pick(r, [C.grey2, C.grey2, C.grey1]) : pick(r, [C.grey3, C.grey3, C.grey3, C.grey2]);
        const [x, y] = [tx * 16, ty * 16];
        rect(ctx, x, y, 16, 16, tone);
        rect(ctx, x, y + 15, 16, 1, band ? C.grey0 : C.grey2);
        rect(ctx, x + 15, y, 1, 16, band ? C.grey0 : C.grey2);
        for (let i = 0; i < 1; i++)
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

/**
 * The Golden Horn, unlit so that it keeps its light out to the far bank: short
 * ripples, `calm` 0 close by to 2 far off, where the sky lies on the water.
 */
export function waterTexture(calm: 0 | 1 | 2) {
  return paint(`water-${calm}`, 160, 160, true, (ctx) => {
    const r = rng(29 + calm);
    const base = [C.blue2, C.blue2, C.blue3][calm]!;
    const flecks = [
      [C.blue1, C.blue1, C.blue1, C.blue1, C.blue3],
      [C.blue1, C.blue1, C.blue3, C.blue3, C.blue3],
      [C.blue2, C.blue2, C.blue2, C.blue4, C.blue4],
    ][calm]!;
    rect(ctx, 0, 0, 160, 160, base);
    for (let i = 0; i < 560; i++) {
      const x = Math.floor(r() * 160);
      const y = Math.floor(r() * 160);
      const w = 4 + Math.floor(r() * 14);
      const c = pick(r, flecks);
      const h = r() < 0.3 ? 2 : 1;
      rect(ctx, x, y, Math.min(w, 160 - x), h, c);
      if (x + w > 160) rect(ctx, 0, y, x + w - 160, h, c);
    }
    unTonemap(ctx);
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

// ---------------------------------------------------------------------------
// The New Mosque
// ---------------------------------------------------------------------------

/** Ashlar over the whole of a canvas. */
function stoneField(ctx: Ctx, W: number, H: number) {
  const tile = ashlarTexture().image as HTMLCanvasElement;
  for (let y = 0; y < H; y += 64) for (let x = 0; x < W; x += 64) ctx.drawImage(tile, x, y);
}

/**
 * The forecourt wall, `w` by `h` units: a lower row of tall grated windows in
 * marble frames, pointed windows above, and a moulded cornice. `taps` puts the
 * washing places along the foot, as they are on the flanks.
 */
export function courtWallTexture(w: number, h: number, scale: number, taps = false) {
  const u = (v: number) => Math.max(1, Math.round(v * scale));
  const W = Math.round(w * 16 * scale);
  const H = Math.round(h * 16 * scale);
  return paint(`court-${W}x${H}-${taps}`, W, H, false, (ctx) => {
    stoneField(ctx, W, H);
    rect(ctx, 0, 0, W, u(4), C.grey5);
    rect(ctx, 0, u(4), W, u(2), C.grey2);
    rect(ctx, 0, u(7), W, u(2), C.grey5);
    rect(ctx, 0, H - u(10), W, u(10), C.grey3);
    rect(ctx, 0, H - u(10), W, u(2), C.grey5);
    const step = u(58);
    const n = Math.floor((W - u(20)) / step);
    const x0 = Math.floor((W - n * step) / 2) + u(16);
    for (let i = 0; i < n; i++) {
      const x = x0 + i * step;
      arch(ctx, x + u(2), u(18), u(22), u(34), C.grey5, C.blue0, C.grey2);
      arch(ctx, x + u(5), u(22), u(16), u(30), C.grey3, C.blue0, C.grey1);
      if (taps) {
        // a marble slab with its brass tap, a stone block to sit on
        rect(ctx, x - u(6), H - u(58), u(38), u(50), C.grey5);
        arch(ctx, x - u(2), H - u(54), u(30), u(46), C.grey3, C.grey6);
        rect(ctx, x + u(12), H - u(30), 2, 2, C.brass3);
        rect(ctx, x + u(13), H - u(27), 1, u(12), C.blue4);
        rect(ctx, x + u(6), H - u(14), u(16), u(6), C.grey2);
        continue;
      }
      const [ww, wh] = [u(24), u(50)];
      rect(ctx, x - u(3), H - u(84), ww + u(8), u(60), C.grey5);
      rect(ctx, x + u(1), H - u(78), ww, wh, C.blue0);
      for (let g = 3; g < ww; g += 4) rect(ctx, x + u(1) + g, H - u(78), 1, wh, C.grey1);
      for (let g = 5; g < wh; g += 6) rect(ctx, x + u(1), H - u(78) + g, ww, 1, C.grey1);
      rect(ctx, x - u(5), H - u(24), ww + u(12), u(4), C.grey5);
    }
  });
}

/** The prayer hall seen beyond the court: three rows of windows between flat buttresses. 8 texels a unit. */
export function hallTexture(w: number, h: number) {
  const W = Math.round(w * 8);
  const H = Math.round(h * 8);
  return paint(`hall-${W}x${H}`, W, H, false, (ctx) => {
    stoneField(ctx, W, H);
    rect(ctx, 0, 0, W, 3, C.grey5);
    rect(ctx, 0, 3, W, 1, C.grey2);
    for (let x = 0; x < W; x += 42) {
      rect(ctx, x, 4, 7, H, C.grey5);
      rect(ctx, x + 7, 4, 1, H, C.grey2);
      for (const [i, y] of [12, 50, 88].entries()) {
        if (y > H - 24) continue;
        for (const dx of [12, 28]) arch(ctx, x + dx, y, 9, i === 0 ? 22 : 26, C.grey3, C.blue0, C.grey2);
      }
    }
  });
}

/** The inside of the great door: a deep arch, a gilt tablet, a carved leaf ajar. */
export function portalTexture() {
  return paint("portal", 96, 168, false, (ctx) => {
    rect(ctx, 0, 0, 96, 168, C.grey5);
    rect(ctx, 4, 4, 88, 164, C.grey4);
    arch(ctx, 8, 14, 80, 154, C.grey6, C.grey3);
    // stalactites: rows of little niches closing in on the crown
    for (let row = 0; row < 6; row++) {
      const half = 10 + row * 5;
      for (let x = 48 - half; x < 48 + half; x += 6) {
        rect(ctx, x, 26 + row * 8, 5, 6, row % 2 ? C.grey5 : C.grey6);
        rect(ctx, x + 1, 29 + row * 8, 3, 4, C.grey2);
      }
    }
    rect(ctx, 20, 78, 56, 14, C.green1);
    rect(ctx, 20, 78, 56, 1, C.brass2);
    rect(ctx, 20, 91, 56, 1, C.brass2);
    const r = rng(7);
    for (let i = 0; i < 90; i++)
      rect(ctx, 23 + Math.floor(r() * 49), 81 + Math.floor(r() * 8), 1 + (i % 2), 1, C.brass3);
    arch(ctx, 22, 96, 52, 72, C.red2, C.ink2);
    rect(ctx, 26, 112, 16, 56, C.wood2);
    for (let y = 114; y < 166; y += 13) {
      rect(ctx, 28, y, 12, 10, C.wood4);
      rect(ctx, 31, y + 3, 6, 4, C.wood2);
    }
    // the leather curtain, one corner lifted
    rect(ctx, 44, 112, 26, 44, C.green1);
    rect(ctx, 44, 112, 26, 2, C.brass1);
  });
}

// ---------------------------------------------------------------------------
// Houses, road, piers
// ---------------------------------------------------------------------------

export interface Facade {
  wall: string;
  trim?: string;
  pane?: string;
  /** Ground floor open as shops, with awnings in these colours. */
  shops?: string[];
  balconies?: boolean;
}

/** A street front, `w` by `h` units, at true scale: drawn for storeys of 5.6 over a ground floor of 7. */
export function facadeTexture(w: number, h: number, seed: number, f: Facade, tpu = 16) {
  const u = (v: number) => Math.max(1, Math.round(v * tpu));
  const W = u(w);
  const H = u(h);
  return paint(`front-${W}x${H}-${seed}-${tpu}`, W, H, false, (ctx) => {
    const r = rng(seed);
    const trim = f.trim ?? C.grey5;
    const pane = f.pane ?? C.blue0;
    rect(ctx, 0, 0, W, H, f.wall);
    for (let i = 0; i < (W * H) / 260; i++)
      rect(ctx, Math.floor(r() * W), Math.floor(r() * H), 1, 2 + Math.floor(r() * 5), r() < 0.5 ? C.grey3 : trim);
    rect(ctx, 0, 0, W, u(0.5), trim);
    rect(ctx, 0, u(0.5), W, 1, C.grey1);
    const ground = u(7);
    const storey = u(5.6);
    const bays = Math.max(1, Math.round(w / 4.6));
    const bay = W / bays;
    for (let top = H - ground - storey, n = 0; top > -storey * 0.4; top -= storey, n++) {
      rect(ctx, 0, top + storey - 1, W, u(0.12), trim);
      for (let b = 0; b < bays; b++) {
        const x = Math.round(b * bay + bay / 2 - u(1.1));
        const y = Math.max(u(0.9), top + u(1.2));
        const ww = u(2.2);
        const wh = Math.min(u(3.3), top + u(4.5) - y);
        if (wh < u(1)) continue;
        rect(ctx, x - u(0.2), y - u(0.3), ww + u(0.4), wh + u(0.5), trim);
        rect(ctx, x, y, ww, wh, pane);
        if (r() < 0.6) rect(ctx, x, y, ww, Math.round(wh * (0.2 + r() * 0.5)), pick(r, [C.grey4, C.grey5, C.blue3]));
        rect(ctx, x + Math.floor(ww / 2), y, Math.max(1, u(0.1)), wh, trim);
        rect(ctx, x, y + Math.floor(wh * 0.3), ww, Math.max(1, u(0.08)), trim);
        if (f.balconies && (b + n) % 3 === 0) {
          rect(ctx, x - u(0.6), y + wh - u(1.2), ww + u(1.2), u(0.12), C.ink4);
          for (let g = 0; g < ww + u(1.2); g += Math.max(2, u(0.2)))
            rect(ctx, x - u(0.6) + g, y + wh - u(1.2), 1, u(1.4), C.ink4);
          rect(ctx, x - u(0.6), y + wh + u(0.2), ww + u(1.2), u(0.2), C.grey3);
        } else if (r() < 0.18) rect(ctx, x + ww - u(0.2), y + wh + u(0.3), u(1), u(0.7), C.grey6);
      }
    }
    if (!f.shops) return;
    const y = H - ground;
    rect(ctx, 0, y, W, ground, C.wood1);
    for (let b = 0; b < bays; b++) {
      const x = Math.round(b * bay);
      const hue = f.shops[b % f.shops.length]!;
      const bw = Math.round(bay);
      rect(ctx, x, y, bw, u(1.1), hue);
      // a shopkeeper's lettering, as strokes
      for (let g = u(0.5); g < bw - u(0.8); g += u(0.42)) rect(ctx, x + g, y + u(0.35), u(0.25), u(0.45), C.grey6);
      rect(ctx, x + u(0.2), y + u(2.4), bw - u(0.4), u(4.6), C.wood3);
      rect(ctx, x + u(0.35), y + u(2.6), bw - u(0.7), u(1.1), C.brass2);
      for (let g = u(0.4); g < bw - u(0.8); g += u(0.55))
        rect(
          ctx,
          x + g,
          y + u(3.2),
          u(0.42),
          u(2.4 + r()),
          pick(r, [C.red3, C.blue2, C.green3, C.grey5, C.brass2, C.dusk0]),
        );
      rect(ctx, x, y + u(1.1), u(0.25), ground, trim);
    }
  });
}

/** Asphalt with old tyre polish and patches. 16u. */
export function asphaltTexture() {
  return paint("asphalt", 256, 256, true, (ctx) => {
    const r = rng(77);
    rect(ctx, 0, 0, 256, 256, C.grey0);
    speckle(ctx, 256, 256, r, [C.grey1, C.ink4], 0.07);
    for (let i = 0; i < 5; i++)
      rect(
        ctx,
        Math.floor(r() * 200),
        Math.floor(r() * 220),
        30 + Math.floor(r() * 26),
        14 + Math.floor(r() * 18),
        i % 2 ? C.grey1 : C.ink4,
      );
  });
}

/** The pier's front: glazed doors between cream piers, a red fascia, people inside. 8u by 8u. */
export function pierTexture() {
  return paint("pier", 128, 128, true, (ctx) => {
    rect(ctx, 0, 0, 128, 128, C.grey5);
    rect(ctx, 0, 0, 128, 22, C.red4);
    rect(ctx, 0, 20, 128, 2, C.red2);
    rect(ctx, 0, 22, 128, 3, C.grey3);
    for (const x of [8, 70]) {
      rect(ctx, x, 30, 50, 90, C.blue1);
      rect(ctx, x + 2, 32, 46, 24, C.blue3);
      rect(ctx, x + 2, 60, 46, 56, C.blue0);
      rect(ctx, x + 6, 66, 38, 20, C.brass1);
      rect(ctx, x + 24, 30, 2, 90, C.grey5);
      rect(ctx, x, 57, 50, 3, C.grey5);
      for (const p of [6, 17, 32, 40]) {
        rect(ctx, x + p, 78, 5, 6, C.wood3);
        rect(ctx, x + p - 2, 84, 9, 32, p % 2 ? C.ink3 : C.blue1);
      }
    }
    rect(ctx, 0, 120, 128, 8, C.grey3);
  });
}

// ---------------------------------------------------------------------------
// The Galata Bridge and the ferries
// ---------------------------------------------------------------------------

/** One bay of the lower deck: a restaurant's awning, lit panes, set tables, a rail. 10u by 5.4u. */
export function diningTexture() {
  return paint("dining", 320, 87, true, (ctx) => {
    const r = rng(2003);
    rect(ctx, 0, 0, 320, 87, C.wood1);
    for (let i = 0; i < 2; i++) {
      const x = i * 160;
      const hue = [C.red4, C.blue2][i]!;
      for (let a = 0; a < 156; a++) rect(ctx, x + 2 + a, 0, 1, 15 + (a % 24 < 12 ? 2 : 0), a % 24 < 12 ? hue : C.grey6);
      rect(ctx, x + 6, 20, 148, 42, C.wood6);
      rect(ctx, x + 6, 20, 148, 12, C.brass3);
      for (let a = 0; a < 5; a++) rect(ctx, x + 6 + a * 36, 18, 4, 46, C.wood2);
      for (let a = 0; a < 26; a++) rect(ctx, x + 10 + Math.floor(r() * 138), 22 + Math.floor(r() * 10), 2, 2, C.light);
      for (let a = 0; a < 8; a++) {
        const px = x + 14 + a * 18 + Math.floor(r() * 5);
        rect(ctx, px, 42, 6, 6, a % 3 ? C.wood3 : C.wood1);
        rect(ctx, px - 2, 48, 10, 14, pick(r, [C.ink3, C.blue1, C.red2, C.grey4, C.green2]));
      }
      for (let a = 0; a < 4; a++) rect(ctx, x + 18 + a * 36, 56, 20, 3, C.grey6);
      rect(ctx, x, 0, 3, 87, C.grey4);
    }
    rect(ctx, 0, 62, 320, 3, C.grey5);
    for (let a = 0; a < 320; a += 10) rect(ctx, a, 62, 3, 18, C.grey5);
    rect(ctx, 0, 78, 320, 9, C.grey3);
  });
}

/** The upper deck's side: blue-grey plates with a band of pierced octagons. 10u by 1.6u. */
export function fasciaTexture() {
  return paint("fascia", 160, 26, true, (ctx) => {
    rect(ctx, 0, 0, 160, 26, C.blue2);
    rect(ctx, 0, 0, 160, 3, C.grey5);
    rect(ctx, 0, 22, 160, 4, C.blue0);
    for (let x = 4; x < 160; x += 20) {
      rect(ctx, x, 7, 12, 12, C.blue1);
      rect(ctx, x + 3, 5, 6, 16, C.blue1);
      rect(ctx, x + 3, 10, 6, 6, C.blue3);
    }
  });
}

/** The front of the bridge's landing: ashlar, and three arches lit from within. */
export function abutmentTexture(w: number, h: number) {
  const W = Math.round(w * 16);
  const H = Math.round(h * 16);
  return paint(`abutment-${W}`, W, H, false, (ctx) => {
    const r = rng(1994);
    stoneField(ctx, W, H);
    rect(ctx, 0, 0, W, 10, C.blue2);
    rect(ctx, 0, 9, W, 2, C.grey5);
    const n = 3;
    for (let i = 0; i < n; i++) {
      const aw = 92;
      const x = Math.round((W / n) * (i + 0.5) - aw / 2);
      arch(ctx, x - 5, 20, aw + 10, H - 20, C.grey6, C.grey5);
      arch(ctx, x, 26, aw, H - 26, C.grey2, C.wood1);
      rect(ctx, x + 6, 62, aw - 12, 6, C.brass3);
      rect(ctx, x + 6, 68, aw - 12, H - 68, C.wood3);
      for (let a = 0; a < 10; a++) {
        const c = pick(r, [C.red4, C.blue2, C.brass2, C.green4, C.grey5, C.dusk1]);
        rect(ctx, x + 9 + a * 8, 72 + Math.floor(r() * 6), 6, 14 + Math.floor(r() * 14), c);
      }
      for (const p of [16, 40, 66]) {
        rect(ctx, x + p, H - 48, 8, 8, C.wood5);
        rect(ctx, x + p - 3, H - 40, 14, 40, pick(r, [C.ink3, C.blue1, C.red2, C.grey3]));
      }
    }
  });
}

/** A run of ferry saloon windows between white frames. 12u by 4.2u, bold enough to read across the water. */
export function ferryTexture() {
  return paint("ferry", 192, 67, true, (ctx) => {
    rect(ctx, 0, 0, 192, 67, C.grey6);
    rect(ctx, 0, 0, 192, 4, C.grey4);
    for (let x = 6; x < 192; x += 32) {
      rect(ctx, x, 14, 22, 26, C.grey4);
      rect(ctx, x + 2, 16, 18, 22, C.blue0);
      rect(ctx, x + 2, 16, 18, 6, C.blue3);
      if (x % 64 < 32) {
        rect(ctx, x + 6, 28, 7, 10, C.wood3);
        rect(ctx, x + 7, 24, 5, 5, C.wood6);
      }
    }
    rect(ctx, 0, 48, 192, 3, C.wood5);
    rect(ctx, 0, 62, 192, 5, C.grey4);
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
    lettering(ctx);
    if (write(ctx, text, { x, y: 4, w: signTextWidth(plain(text)), h: 5 }, fg)) return;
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
// The far shores and the sky. Painted, and seen from 160 to 190 units off,
// where the walking camera gives a unit about two and a quarter art pixels.
// ---------------------------------------------------------------------------

/** Texels to the unit on the far shores. */
export const FAR = 2.25;

/** How hard the painted distance is driven, so that the tonemap hands back the ink. */
export const BOOST = 1.6;

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const srgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

/** Undo the composite's exposure and tonemap, texel by texel. */
function unTonemap(ctx: Ctx) {
  const { width, height } = ctx.canvas;
  const img = ctx.getImageData(0, 0, width, height);
  const table = Array.from({ length: 256 }, (_, i) => {
    const x = -Math.log(1 - Math.min(0.97, lin(i / 255))) / (1.25 * BOOST);
    return Math.round(255 * srgb(Math.min(1, x)));
  });
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = table[img.data[i]!]!;
    img.data[i + 1] = table[img.data[i + 1]!]!;
    img.data[i + 2] = table[img.data[i + 2]!]!;
  }
  ctx.putImageData(img, 0, 0);
}

const half = (ctx: Ctx, cx: number, base: number, rad: number, c: string, lit?: string) => {
  for (let y = 0; y <= rad; y++) {
    const w = Math.floor(Math.sqrt(rad * rad - y * y));
    rect(ctx, cx - w, base - y, w * 2 + 1, 1, c);
    // morning comes over the right shoulder
    if (lit) rect(ctx, cx + Math.floor(w * 0.25), base - y, Math.ceil(w * 0.5), 1, lit);
  }
};

function farMinaret(ctx: Ctx, x: number, foot: number, h: number, c: string, lit: string) {
  rect(ctx, x, foot - h, 1, h, c);
  rect(ctx, x + 1, foot - h, 1, h, lit);
  for (const f of [0.55, 0.72, 0.88]) rect(ctx, x - 1, foot - Math.round(h * f), 4, 1, c);
  rect(ctx, x, foot - h - 5, 1, 5, C.blue2);
}

/** Houses stacked up a slope: `crest(x)` is how many texels the ground has risen at x. */
function hillside(ctx: Ctx, W: number, H: number, seed: number, crest: (x: number) => number, haze: number, rows = 9) {
  const r = rng(seed);
  const near = [C.grey5, C.grey4, C.skin0, C.grey6, C.grey4, C.grey3, C.wood7, C.grey4, C.grey5];
  const far = [C.grey4, C.grey4, C.blue4, C.grey4, C.grey5, C.grey3];
  for (let row = rows; row >= 0; row--) {
    const f = row / rows;
    for (let x = -4; x < W;) {
      const w = 5 + Math.floor(r() * 7);
      const rise = crest(Math.min(W - 1, Math.max(0, x + w / 2)));
      if (rise > 2) {
        const h = 7 + Math.floor(r() * 7) - Math.round(f * 3);
        const foot = H - Math.round(rise * f);
        const pale = f > haze;
        const body = pick(r, pale ? far : near);
        rect(ctx, x, foot - h, w, H - foot + h, body);
        rect(ctx, x, foot - h, 1, h, C.grey3);
        const tiled = r() < 0.34;
        rect(ctx, x - 1, foot - h - 1, w + 1, tiled ? 2 : 1, tiled ? pick(r, [C.red3, C.wood5, C.wood4]) : C.grey2);
        for (let wx = x + 2; wx < x + w - 1; wx += 2)
          for (let wy = foot - h + 2; wy < foot - 1; wy += 3) rect(ctx, wx, wy, 1, 1, pale ? C.blue3 : C.blue1);
        if (r() < 0.22) {
          rect(ctx, x + w - 1, foot - 4, 4, 4, pale ? C.green5 : C.green4);
          rect(ctx, x + w, foot - 5, 2, 1, C.green5);
        }
      }
      x += w + (r() < 0.2 ? 1 : 0);
    }
  }
}

/** Beyoğlu from Karaköy up to the Galata Tower, `w` by `h` units; the tower stands `at` units from the left. */
export function beyogluTexture(w: number, h: number, at: number) {
  const W = Math.round(w * FAR);
  const H = Math.round(h * FAR);
  return paint(`beyoglu-${W}`, W, H, false, (ctx) => {
    const tx = Math.round(at * FAR);
    const crest = (x: number) => {
      const d = (x - tx) / (x < tx ? 82 : 150);
      return 36 * Math.exp(-d * d * 1.5) * Math.min(1, x / 40) + (x > tx ? 9 : 2);
    };
    // the tower first, its foot among the roofs
    const foot = H - 42;
    rect(ctx, tx - 4, foot - 21, 9, 25, C.grey4);
    rect(ctx, tx + 1, foot - 21, 3, 25, C.grey5);
    rect(ctx, tx - 4, foot - 21, 1, 25, C.grey3);
    for (const y of [4, 9, 14]) for (const x of [-2, 0, 2]) rect(ctx, tx + x, foot - y, 1, 2, C.blue1);
    rect(ctx, tx - 5, foot - 22, 11, 1, C.grey2);
    rect(ctx, tx - 5, foot - 24, 11, 1, C.ink4);
    rect(ctx, tx - 3, foot - 27, 7, 5, C.grey4);
    for (const x of [-2, 0, 2]) rect(ctx, tx + x, foot - 26, 1, 3, C.blue0);
    for (let y = 0; y < 11; y++) {
      const hw = Math.round((1 - y / 11) * 4.4);
      rect(ctx, tx - hw, foot - 28 - y, hw * 2 + 1, 1, C.blue0);
      rect(ctx, tx + Math.floor(hw / 3), foot - 28 - y, Math.ceil(hw / 2), 1, C.blue1);
    }
    rect(ctx, tx, foot - 41, 1, 3, C.brass2);
    hillside(ctx, W, H, 1348, crest, 0.5);
    // the landing: ferries' sheds, planes, a line of quay
    const r = rng(12);
    for (let x = 0; x < W; x += 5 + Math.floor(r() * 9)) {
      rect(ctx, x, H - 6, 4, 3, C.green3);
      rect(ctx, x + 1, H - 7, 3, 2, C.green4);
    }
    rect(ctx, 0, H - 3, W, 1, C.grey5);
    rect(ctx, 0, H - 2, W, 2, C.grey2);
    unTonemap(ctx);
  });
}

/** The old city's own shore up the inlet: Süleymaniye on the third hill, Rüstem Paşa below it. */
export function oldCityTexture(w: number, h: number, at: number) {
  const W = Math.round(w * FAR);
  const H = Math.round(h * FAR);
  return paint(`oldcity-${W}`, W, H, false, (ctx) => {
    const sx = Math.round(at * FAR);
    const crest = (x: number) => {
      const d = (x - sx) / (x < sx ? 170 : 62);
      return 31 * Math.exp(-d * d * 1.4);
    };
    const foot = H - 30;
    const [stone, lit] = [C.blue3, C.blue4];
    farMinaret(ctx, sx - 27, foot, 32, stone, lit);
    farMinaret(ctx, sx + 27, foot, 32, stone, lit);
    farMinaret(ctx, sx - 18, foot, 39, stone, lit);
    farMinaret(ctx, sx + 18, foot, 39, stone, lit);
    rect(ctx, sx - 24, foot - 9, 49, 14, stone);
    for (let x = -22; x < 24; x += 5) half(ctx, sx + x, foot - 9, 2, stone, lit);
    half(ctx, sx - 13, foot - 11, 8, stone, lit);
    half(ctx, sx + 13, foot - 11, 8, stone, lit);
    rect(ctx, sx - 11, foot - 17, 23, 10, stone);
    half(ctx, sx, foot - 17, 11, stone, lit);
    rect(ctx, sx, foot - 32, 1, 4, C.brass2);
    for (let x = -9; x <= 9; x += 3) rect(ctx, sx + x, foot - 16, 1, 2, C.blue5);
    for (let x = -21; x <= 21; x += 4) rect(ctx, sx + x, foot - 6, 1, 3, C.blue1);
    hillside(ctx, W, H, 1557, crest, 0.45, 7);
    // Rüstem Paşa on its terrace over the shops
    const rx = sx + 34;
    rect(ctx, rx - 8, H - 24, 17, 10, C.grey4);
    half(ctx, rx, H - 24, 7, C.grey3, C.grey5);
    farMinaret(ctx, rx + 11, H - 14, 28, C.grey4, C.grey5);
    rect(ctx, 0, H - 2, W, 2, C.grey2);
    unTonemap(ctx);
  });
}

/** The morning sky, deep overhead and warm on the water, two texels a unit; hills far up the Horn. */
export function skyTexture(w: number, h: number) {
  const W = Math.round(w * 2);
  const H = Math.round(h * 2);
  return paint(`sky-${W}`, W, H, false, (ctx) => {
    const r = rng(1453);
    // heights above the water, in units
    const bands: [number, string][] = [
      [999, C.blue2],
      [74, C.blue3],
      [44, C.blue4],
      [29, C.blue5],
      [20, C.grey6],
      [14, C.skin1],
    ];
    const at = (units: number) => H - Math.round(units * 2);
    for (const [i, [, c]] of bands.entries()) {
      const top = i ? at(bands[i]![0]) : 0;
      const end = i + 1 < bands.length ? at(bands[i + 1]![0]) : H;
      rect(ctx, 0, top, W, end - top, c);
      const next = bands[i + 1]?.[1];
      if (!next) continue;
      // each ink frays into the one below it
      for (let k = 0; k < 4; k++)
        for (let x = (k * 3) % (k + 2); x < W; x += k + 2) rect(ctx, x, end - 1 - k * 2, 1, 1, next);
    }
    for (let i = 0; i < 46; i++) {
      const y = 14 + r() * 80;
      const cw = Math.round(14 + r() * 46 + y * 0.5);
      const x = Math.floor(r() * W);
      const c = y > 46 ? C.blue4 : y > 30 ? C.blue5 : C.grey6;
      rect(ctx, x, at(y), cw, 2, c);
      rect(ctx, x + Math.round(cw * 0.2), at(y) - 2, Math.round(cw * 0.5), 2, c);
    }
    for (let x = 0; x < W; x++) {
      const y = 10 + Math.sin(x * 0.013) * 3 + Math.sin(x * 0.041) * 1.4;
      rect(ctx, x, at(y), 1, H - at(y), C.blue4);
      rect(ctx, x, at(y * 0.62), 1, H - at(y * 0.62), C.blue3);
    }
    unTonemap(ctx);
  });
}

/** Morning mist on the water: rows of a dither that open as they rise, in long uneven banks. */
export function mistTexture(w: number, h: number, seed: number) {
  const W = Math.round(w * FAR);
  const H = Math.round(h * FAR);
  return paint(`mist-${W}x${H}-${seed}`, W, H, false, (ctx) => {
    const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let x = 0; x < W; x++) {
      const bank = 0.55 + 0.3 * Math.sin(x * 0.021 + seed) + 0.25 * Math.sin(x * 0.057 + seed * 3);
      for (let y = 0; y < H; y++) {
        const thick = bank * (1 - (H - y) / H) ** 1.2 * 9;
        if (thick > bayer[(x % 4) + (y % 4) * 4]! + 0.5) rect(ctx, x, y, 1, 1, C.grey6);
      }
    }
    unTonemap(ctx);
  });
}

const farMaterials = new Map<THREE.Texture, THREE.MeshBasicMaterial>();
/** Unlit, and with holes where the painting is empty. */
export function farMaterial(map: THREE.Texture, cutout = true) {
  let m = farMaterials.get(map);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ map, alphaTest: cutout ? 0.5 : 0 });
    m.color.setScalar(BOOST);
    farMaterials.set(map, m);
  }
  return m;
}
