/**
 * The fronts round Széchenyi tér at their true size, painted at 16 texels to the
 * unit: storeys five to eight units high, windows a person could stand in.
 */
import { C } from "../engine/palette";
import { line, pick, rect, rng } from "../engine/textures";
import { hash, noise, paintTexels, step, surface } from "./pecs-centre-parts";
import { drawSignText, signTextWidth } from "./signs";

type Ctx = CanvasRenderingContext2D;

/** An arched opening `w` wide, its crown at `top`, down to `foot`; `flat` squashes the arch. */
export function arch(ctx: Ctx, x: number, top: number, w: number, foot: number, ink: string, flat = 1) {
  for (let i = 0; i < w; i++) {
    const t = (i + 0.5 - w / 2) / (w / 2);
    const drop = Math.round((1 - Math.sqrt(1 - t * t)) * (w / 2) * flat);
    rect(ctx, x + i, top + drop, 1, foot - top - drop, ink);
  }
}

interface Look {
  night: boolean;
  r: () => number;
  trim: string;
  shade: string;
  frame: string;
}

export type Head = "flat" | "round" | "bow";
export type Hood = "none" | "shelf" | "gable" | "bow";

/** The glass of a window: the sky in it by day, curtains, a lamp behind some at night. */
function glazing(ctx: Ctx, x: number, y: number, w: number, h: number, o: Look, head: Head) {
  const lit = o.night && o.r() < 0.3;
  const base = lit ? C.brass2 : o.night ? C.ink2 : C.blue0;
  if (head === "flat") rect(ctx, x, y, w, h, base);
  else arch(ctx, x, y, w, y + h, base, head === "bow" ? 0.35 : 1);
  const top = head === "flat" ? y : y + Math.round((w / 2) * (head === "bow" ? 0.35 : 1));
  const low = y + h;
  if (lit) {
    rect(ctx, x + 1, top + 2, w - 2, Math.floor((low - top) * 0.45), C.brass3);
    // somebody's curtains drawn half way
    if (o.r() < 0.6)
      for (const cx of [x, x + w - 5]) for (let i = 0; i < 5; i += 2) rect(ctx, cx + i, top, 1, low - top, C.wood6);
  } else {
    const tilt = Math.floor(o.r() * 14);
    for (let i = 0; i < low - top; i++) {
      const dx = tilt + Math.floor((low - top - i) * 0.55);
      if (dx < w - 1 && i % 7 !== 3)
        rect(ctx, x + dx, top + i, Math.min(5, w - 1 - dx), 1, o.night ? C.ink3 : i % 2 ? C.blue1 : C.blue2);
    }
    if (o.r() < 0.55) rect(ctx, x + 1, top + 1, w - 2, 5 + Math.floor(o.r() * 12), o.night ? C.ink4 : C.grey4);
  }
  // the reveal throws a line of shade over the glass
  rect(ctx, x, top, w, 1, C.ink2);
  rect(ctx, x, top, 1, low - top, C.ink2);
  const m = x + Math.floor(w / 2) - 1;
  rect(ctx, m, top, 2, low - top, o.frame);
  rect(ctx, x, top + Math.floor((low - top) * 0.3), w, 2, o.frame);
  if (head !== "flat") rect(ctx, x, top - 1, w, 2, o.frame);
}

/** A window in its moulded surround, hood above and sill below, each with its line of shade. */
export function windowAt(ctx: Ctx, cx: number, y: number, w: number, h: number, o: Look, head: Head, hood: Hood) {
  const x = Math.round(cx - w / 2);
  const t = 3;
  if (head === "flat") {
    rect(ctx, x - t, y - t, w + t * 2, h + t, o.trim);
    rect(ctx, x + w + t, y - t, 1, h + t, o.shade);
  } else arch(ctx, x - t, y - t, w + t * 2, y + h, o.trim, head === "bow" ? 0.35 : 1);
  glazing(ctx, x, y, w, h, o, head);
  if (hood === "shelf") {
    rect(ctx, x - t - 3, y - t - 7, w + t * 2 + 6, 3, o.trim);
    rect(ctx, x - t - 1, y - t - 4, w + t * 2 + 2, 2, o.shade);
  } else if (hood === "gable" || hood === "bow") {
    const half = Math.floor(w / 2) + t + 4;
    for (let i = -half; i <= half; i++) {
      const u = Math.abs(i) / half;
      const up = Math.round(hood === "gable" ? (1 - u) * half * 0.42 : Math.sqrt(1 - u * u) * half * 0.34);
      rect(ctx, x + w / 2 + i, y - t - 4 - up, 1, 3, o.trim);
      rect(ctx, x + w / 2 + i, y - t - 1 - up, 1, Math.max(0, up - 2), o.shade);
    }
    rect(ctx, x - t - 4, y - t - 3, w + t * 2 + 8, 2, o.trim);
  }
  rect(ctx, x - t - 2, y + h, w + t * 2 + 4, 3, o.trim);
  rect(ctx, x - t - 1, y + h + 3, w + t * 2 + 2, 2, o.shade);
}

/** Render with the weather on it: soaked darker under the sills and at the foot. */
export function render(ctx: Ctx, W: number, H: number, inks: readonly string[], seed: number, y0 = 0) {
  paintTexels(ctx, W, H, (x, y) => {
    if (y < y0) return null;
    const soak = noise(x / 34, y / 46, seed) * 0.7 + noise(x / 7, y / 60, seed + 5) * 0.3;
    const grain = hash(x, y, seed);
    return step(inks, 0.5 + (soak - 0.5) * 0.75 - (y > H - 18 ? 0.18 : 0) + (grain < 0.05 ? -0.2 : 0));
  });
}

/** A moulded band with its shadow under it. */
export function band(ctx: Ctx, W: number, y: number, h: number, trim: string, shade: string) {
  rect(ctx, 0, y, W, h, trim);
  rect(ctx, 0, y + Math.floor(h * 0.55), W, 1, shade);
  rect(ctx, 0, y + h, W, 2, shade);
}

/** The main cornice, on brackets. */
export function cornice(ctx: Ctx, W: number, trim: string, shade: string, h = 14) {
  rect(ctx, 0, 0, W, h, trim);
  rect(ctx, 0, 5, W, 1, shade);
  for (let x = 2; x < W; x += 8) rect(ctx, x, h - 5, 4, 4, shade);
  rect(ctx, 0, h, W, 3, shade);
}

/** A shop between two piers: board, lit or dark window with things in it, door in some. */
export function shop(
  ctx: Ctx,
  x: number,
  top: number,
  w: number,
  foot: number,
  o: Look,
  wood: string,
  board: string | null,
) {
  rect(ctx, x, top, w, foot - top, wood);
  if (board) {
    rect(ctx, x + 1, top + 2, w - 2, 11, board);
    // a name one cannot read from here
    for (let i = x + 8; i < x + w - 10; i += 5) if (o.r() < 0.8) rect(ctx, i, top + 5, 3, 5, C.grey5);
  }
  const y = top + (board ? 16 : 4);
  const lit = o.night ? o.r() < 0.45 : o.r() < 0.3;
  rect(ctx, x + 3, y, w - 6, foot - y - 8, lit ? C.wood4 : C.ink2);
  if (lit) rect(ctx, x + 3, y, w - 6, 9, C.brass2);
  for (let i = x + 5; i < x + w - 8; i += 5 + Math.floor(o.r() * 4)) {
    const h = 8 + Math.floor(o.r() * 20);
    rect(
      ctx,
      i,
      foot - 10 - h,
      3,
      h,
      pick(o.r, lit ? [C.grey5, C.red4, C.brass3, C.wood6] : [C.ink4, C.grey1, C.blue1]),
    );
  }
  if (!lit)
    for (let i = 0; i < foot - y - 12; i++) {
      const dx = Math.floor((foot - y - i) * 0.4);
      if (dx < w - 14) rect(ctx, x + 4 + dx, y + i, 5, 1, C.blue0);
    }
  rect(ctx, x + Math.floor(w * 0.62), y, 2, foot - y, wood);
  rect(ctx, x, foot - 6, w, 6, C.wood1);
}

/** Banded masonry: courses with sunk joints. */
export function rustic(ctx: Ctx, W: number, y0: number, y1: number, joint: string, light: string, course = 10) {
  for (let y = y0; y < y1; y += course) {
    rect(ctx, 0, y, W, 1, light);
    rect(ctx, 0, y + course - 2, W, 2, joint);
  }
}

export const HEIGHTS = { county: 29, town: 28, nador: 24, pink: 20, arts: 13.6, school: 21, corner: 25 } as const;

const look = (night: boolean, seed: number, trim: string, shade: string, frame: string): Look => ({
  night,
  r: rng(seed),
  trim,
  shade,
  frame,
});

/** County hall (1897), 40 units long, four storeys, all of it white. */
export function countyFront(night: boolean, w: number) {
  return surface(`pf-county-${night}`, w, HEIGHTS.county, false, (ctx, W, H) => {
    render(ctx, W, H, [C.grey4, C.grey5, C.grey5, C.grey6], 1897);
    const o = look(night, 1897, C.grey6, C.grey3, C.wood3);
    cornice(ctx, W, C.grey6, C.grey3, 18);
    const bay = W / 9;
    const middle = (i: number) => i > 2 && i < 6;
    for (let i = 0; i < 9; i++) {
      const cx = bay * (i + 0.5);
      windowAt(ctx, cx, 38, 30, 52, o, "flat", "none");
      windowAt(ctx, cx, 126, 30, 58, o, "round", middle(i) ? "none" : "bow");
      windowAt(ctx, cx, 222, 32, 74, o, "flat", middle(i) ? "gable" : "shelf");
    }
    // gilded Zsolnay panels between the top windows of the wings
    for (let i = 1; i < 9; i++) {
      if (i > 2 && i < 7) continue;
      const x = Math.round(bay * i) - 8;
      rect(ctx, x - 1, 40, 18, 48, C.brass1);
      rect(ctx, x, 41, 16, 46, C.brass2);
      arch(ctx, x + 3, 45, 10, 82, C.green3);
      for (const [dx, dy] of [
        [6, 50],
        [5, 58],
        [8, 62],
        [6, 70],
      ])
        rect(ctx, x + dx!, dy!, 3, 5, C.brass3);
    }
    band(ctx, W, 100, 7, C.grey6, C.grey3);
    band(ctx, W, 194, 6, C.grey6, C.grey3);
    // giant half columns on the middle, and the long balcony
    for (let i = 3; i <= 6; i++) {
      const x = Math.round(bay * i) - 6;
      rect(ctx, x, 104, 12, 204, C.grey6);
      rect(ctx, x + 9, 104, 3, 204, C.grey4);
      rect(ctx, x + 12, 108, 2, 200, C.grey3);
      rect(ctx, x - 3, 106, 18, 8, C.grey6);
      rect(ctx, x - 3, 114, 18, 2, C.grey3);
    }
    band(ctx, W, 312, 8, C.grey6, C.grey3);
    const x0 = Math.round(bay * 3) - 14;
    const x1 = Math.round(bay * 6) + 14;
    rect(ctx, x0, 296, x1 - x0, 16, C.grey6);
    for (let x = x0 + 3; x < x1 - 3; x += 6) rect(ctx, x, 300, 3, 9, C.grey3);
    // ground floor: rusticated, tall arched openings, the coffee house at the left end
    rustic(ctx, W, 326, H - 20, C.grey4, C.grey6, 12);
    for (let i = 0; i < 9; i++) {
      const cx = Math.round(bay * (i + 0.5));
      const gate = i === 4;
      const w2 = gate ? 52 : 44;
      arch(ctx, cx - w2 / 2 - 4, 336, w2 + 8, H - 6, C.grey6, 0.7);
      arch(ctx, cx - w2 / 2, 340, w2, H - 6, gate ? C.wood1 : C.wood2, 0.7);
      if (gate) {
        for (let y = 366; y < H - 10; y += 14)
          for (const dx of [-22, -10, 3, 14]) rect(ctx, cx + dx, y, 9, 11, C.wood3);
        rect(ctx, cx - 1, 356, 2, H - 362, C.ink2);
        continue;
      }
      const cafe = i < 2;
      const warm = cafe || (night && o.r() < 0.4);
      rect(ctx, cx - w2 / 2 + 4, 362, w2 - 8, H - 392, warm ? C.wood5 : C.ink2);
      if (warm) {
        rect(ctx, cx - w2 / 2 + 4, 362, w2 - 8, 12, C.brass3);
        for (const dx of [-12, 6]) rect(ctx, cx + dx, 380, 5, 4, C.light);
        for (let j = 0; j < 4; j++) rect(ctx, cx - 16 + j * 9, H - 52, 5, 22, C.wood2);
      } else
        for (let j = 0; j < H - 396; j++) rect(ctx, cx - 16 + Math.floor((H - 396 - j) * 0.35), 364 + j, 6, 1, C.blue0);
      rect(ctx, cx - 1, 344, 2, H - 370, C.wood3);
      rect(ctx, cx - w2 / 2, 360, w2, 2, C.wood3);
    }
    rect(ctx, 0, H - 20, W, 20, C.red2);
    rect(ctx, 0, H - 20, W, 2, C.red3);
    const g = Math.round(bay * 4.5);
    rect(ctx, g - 26, H - 20, 52, 20, C.wood1);
    // the letters stand on the wall over the coffee house
    ctx.save();
    ctx.scale(3, 3);
    drawSignText(ctx, "KÁVÉHÁZ", 9, 110, C.wood1);
    ctx.restore();
  });
}

/** Town hall (1907): mustard and white, corner pavilions, three great windows in the middle. */
export function townFront(night: boolean, w: number) {
  return surface(`pf-town-${night}`, w, HEIGHTS.town, false, (ctx, W, H) => {
    const r = rng(1907);
    render(ctx, W, H, [C.brass1, C.brass2, C.brass2, C.brass2], 1907);
    const o = look(night, 1908, C.grey6, C.brass1, C.wood3);
    const white = look(night, 1909, C.grey6, C.grey3, C.wood3);
    cornice(ctx, W, C.grey6, C.grey3, 16);
    const pav = 96;
    const cx = W / 2;
    // white wall between pavilions and middle, over the balcony line
    for (const x of [pav, cx + 92]) {
      const span = cx - 92 - pav;
      rect(ctx, x, 19, span, 205, C.grey5);
      for (let i = 0; i < 260; i++) rect(ctx, x + Math.floor(r() * span), 19 + Math.floor(r() * 205), 2, 1, C.grey6);
      windowAt(ctx, x + span / 2, 42, 30, 58, white, "bow", "none");
      windowAt(ctx, x + span / 2, 134, 30, 68, white, "flat", "gable");
      band(ctx, W * 0, 0, 0, C.grey6, C.grey3);
    }
    for (const x of [0, W - pav]) {
      for (const p of [2, pav - 16]) {
        rect(ctx, x + p, 19, 14, 205, C.brass3);
        rect(ctx, x + p + 12, 19, 2, 205, C.brass1);
        for (let y = 26; y < 220; y += 10) rect(ctx, x + p, y, 14, 1, C.brass2);
        rect(ctx, x + p - 2, 19, 18, 6, C.grey6);
      }
      for (const dx of [30, 66]) {
        windowAt(ctx, x + dx, 42, 22, 58, o, "bow", "none");
        windowAt(ctx, x + dx, 134, 22, 68, o, "flat", "none");
      }
      rect(ctx, x + 18, 110, pav - 36, 12, C.grey6);
      rect(ctx, x + 22, 114, pav - 44, 4, C.brass3);
    }
    // the council chamber's windows, two storeys high, with tracery
    for (let i = -1; i <= 1; i++) {
      const x = cx + i * 60;
      arch(ctx, x - 26, 34, 52, 208, C.grey6);
      arch(ctx, x - 20, 40, 40, 204, night ? C.brass3 : C.blue0);
      for (let j = 0; j < 90; j++)
        if (!night) rect(ctx, x - 14 + Math.floor(j / 4), 190 - j, 6, 1, j % 3 ? C.blue1 : C.blue2);
      for (const dx of [-8, 6]) rect(ctx, x + dx, 56, 2, 148, C.grey6);
      for (const y of [74, 132, 170]) rect(ctx, x - 20, y, 40, 2, C.grey6);
      for (const [dx, dy] of [
        [-10, 52],
        [4, 52],
        [-3, 44],
      ] as const) {
        rect(ctx, x + dx, dy, 7, 7, C.grey6);
        rect(ctx, x + dx + 2, dy + 2, 3, 3, night ? C.brass3 : C.blue1);
      }
    }
    // the balcony line, with geraniums in summer and fir in winter
    band(ctx, W, 224, 8, C.grey6, C.brass1);
    for (let x = 0; x < W; x += 5)
      if (r() < 0.75) rect(ctx, x, 218, 4, 5, night ? C.green2 : r() < 0.5 ? C.green3 : C.red4);
    // two mustard storeys under it
    for (let i = 0; i < 11; i++) {
      const x = (W / 11) * (i + 0.5);
      windowAt(ctx, x, 252, 22, 52, o, "flat", i % 2 ? "shelf" : "none");
    }
    band(ctx, W, 316, 8, C.grey6, C.brass1);
    rustic(ctx, W, 330, H - 14, C.brass1, C.brass3, 11);
    for (let i = 0; i < 8; i++) {
      const x = Math.round((W / 8) * (i + 0.5));
      if (Math.abs(x - cx) < 40) continue;
      arch(ctx, x - 25, 334, 50, H, C.grey6, 0.6);
      arch(ctx, x - 21, 338, 42, H, C.wood2, 0.6);
      shop(ctx, x - 21, 356, 42, H, { ...o, r }, C.wood2, pick(r, [C.red2, C.green1, C.blue1, null]));
      rect(ctx, x - 5, 332, 10, 10, C.grey6);
    }
    // the door, a cart high, its keystone and lamps
    arch(ctx, cx - 38, 318, 76, H, C.grey6);
    arch(ctx, cx - 30, 326, 60, H, C.wood1);
    for (let y = 358; y < H - 6; y += 16) for (const dx of [-26, -12, 3, 16]) rect(ctx, cx + dx, y, 11, 12, C.wood3);
    rect(ctx, cx - 1, 340, 2, H - 340, C.ink1);
    rect(ctx, cx - 8, 312, 16, 16, C.grey6);
    for (const dx of [-46, 41]) rect(ctx, cx + dx, 366, 5, 8, night ? C.light : C.ink3);
    rect(ctx, 0, H - 14, W, 14, C.grey3);
    rect(ctx, cx - 30, H - 14, 60, 14, C.wood1);
  });
}

/** The Nádor: red-orange middle with two tiers of loggias, yellow wings, its ground floor shut. */
export function nadorFront(night: boolean, w: number) {
  return surface(`pf-nador-${night}`, w, HEIGHTS.nador, false, (ctx, W, H) => {
    render(ctx, W, H, [C.wood6, C.wood7, C.wood7, C.skin0], 1902);
    const o = look(night, 1902, C.skin1, C.wood5, C.wood2);
    const a = 104;
    const b = W - 104;
    const body = "#a8603a";
    const pale = "#dc9a5a";
    rect(ctx, a, 0, b - a, H, body);
    for (let i = 0; i < 500; i++) rect(ctx, a + Math.floor(o.r() * (b - a)), Math.floor(o.r() * H), 3, 1, "#c4793f");
    cornice(ctx, W, C.skin1, C.wood5, 14);
    for (const x of [28, 74, W - 74, W - 28]) {
      windowAt(ctx, x, 32, 24, 60, o, "flat", "none");
      windowAt(ctx, x, 140, 24, 72, o, "flat", "shelf");
      shop(ctx, x - 18, 262, 36, H, { ...o, r: () => 0.9 }, C.wood2, C.wood3);
    }
    const red = look(night, 1903, pale, "#6e3a22", C.wood2);
    for (const x of [a + 26, b - 26]) {
      windowAt(ctx, x, 32, 22, 60, red, "flat", "none");
      windowAt(ctx, x, 140, 22, 72, red, "flat", "none");
    }
    const cx = W / 2;
    for (const [y, h] of [
      [28, 74],
      [134, 90],
    ] as const)
      for (let i = -1; i <= 1; i++) {
        const x = cx + i * 46;
        arch(ctx, x - 23, y - 4, 46, y + h, pale);
        arch(ctx, x - 18, y + 1, 36, y + h, "#4e2619");
        windowAt(ctx, x, y + 26, 16, h - 26, red, "flat", "none");
        rect(ctx, x - 20, y + h - 22, 40, 2, pale);
        for (let j = -18; j < 18; j += 4) rect(ctx, x + j, y + h - 20, 2, 18, pale);
      }
    band(ctx, W, 112, 6, C.skin1, C.wood5);
    band(ctx, W, 240, 8, C.skin1, C.wood5);
    for (let i = -1; i <= 1; i++) {
      arch(ctx, cx + i * 50 - 22, 258, 44, H, pale);
      arch(ctx, cx + i * 50 - 18, 262, 36, H, i ? C.wood1 : C.ink2);
      // boarded since it closed
      if (i) for (let y = 286; y < H; y += 9) rect(ctx, cx + i * 50 - 17, y, 34, 7, C.wood3);
    }
    rect(ctx, 0, H - 8, W, 8, C.grey2);
  });
}

/** The Nádor's gable, eight units high in the middle, lettered at four texels to the dot. */
export function nadorGable() {
  return surface("pf-nador-gable", 14.5, 5, false, (ctx, W, H) => {
    for (let x = 0; x < W; x++) {
      const t = (x + 0.5 - W / 2) / (W / 2);
      const top = Math.round(t * t * 42);
      rect(ctx, x, top, 1, H - top, "#a8603a");
      rect(ctx, x, top, 1, 4, "#dc9a5a");
    }
    ctx.save();
    ctx.scale(8, 8);
    drawSignText(ctx, "NÁDOR", Math.floor((W / 8 - signTextWidth("NÁDOR")) / 2), 4, C.skin1);
    ctx.restore();
  });
}

export interface Plain {
  w: number;
  h: number;
  /** Storeys over the ground floor. */
  floors: number;
  inks: readonly string[];
  trim: string;
  shade: string;
  seed: number;
  /** Units from window to window. */
  bay?: number;
  hood?: Hood;
  /** The ground floor: shops with boards, or windows. */
  shops?: boolean;
  foot?: number;
}

/** Any other house of the town: cornice, storeys of windows, shops or a banded ground floor. */
export function plainFront(o: Plain, night: boolean) {
  const key = `pf-${o.w.toFixed(1)}-${o.h}-${o.floors}-${o.inks.join("")}-${o.seed}-${night}`;
  return surface(key, o.w, o.h, false, (ctx, W, H) => {
    render(ctx, W, H, o.inks, o.seed);
    const l = look(night, o.seed, o.trim, o.shade, o.seed % 3 ? C.wood3 : C.grey4);
    cornice(ctx, W, o.trim, o.shade, 13);
    const foot = Math.round((o.foot ?? 6.6) * 16);
    const storey = (H - foot - 18) / o.floors;
    const n = Math.max(2, Math.round(o.w / (o.bay ?? 3.9)));
    const bay = W / n;
    for (let f = 0; f < o.floors; f++) {
      const y = 18 + storey * f;
      const h = Math.min(66, storey * 0.6);
      for (let i = 0; i < n; i++)
        windowAt(
          ctx,
          bay * (i + 0.5),
          Math.round(y + storey * 0.22),
          21,
          Math.round(h),
          l,
          "flat",
          f === o.floors - 1 ? (o.hood ?? "shelf") : "none",
        );
      if (f) band(ctx, W, Math.round(y) - 2, 3, o.trim, o.shade);
    }
    band(ctx, W, H - foot, 6, o.trim, o.shade);
    if (!o.shops) rustic(ctx, W, H - foot + 9, H - 10, o.shade, o.trim, 11);
    for (let i = 0; i < n; i++) {
      const x = Math.round(bay * (i + 0.5));
      if (o.shops)
        shop(
          ctx,
          x - Math.floor(bay * 0.42),
          H - foot + 12,
          Math.floor(bay * 0.84),
          H,
          l,
          pick(l.r, [C.wood2, C.green1, C.wood3, C.ink4]),
          pick(l.r, [C.red2, C.green2, C.blue1, C.wood4]),
        );
      else if (i === Math.floor(n / 2)) {
        arch(ctx, x - 24, H - foot + 14, 48, H, o.trim, 0.6);
        arch(ctx, x - 20, H - foot + 18, 40, H, C.wood2, 0.6);
        for (let y = H - foot + 34; y < H - 8; y += 14)
          for (const dx of [-17, -7, 2, 10]) rect(ctx, x + dx, y, 8, 11, C.wood3);
      } else windowAt(ctx, x, H - foot + 24, 22, foot - 60, l, "flat", "none");
    }
    rect(ctx, 0, H - 8, W, 8, C.grey2);
  });
}

/** Rough brick and rubble of the mosque, in courses, brown and grey. */
export function rubble(ctx: Ctx, W: number, H: number, seed: number) {
  const r = rng(seed);
  rect(ctx, 0, 0, W, H, C.grey1);
  const tones = [C.grey2, C.grey3, C.grey2, C.wood4, C.grey3, C.grey2, C.grey4, C.wood5];
  for (let y = 0; y < H;) {
    // two courses of thin brick to one of stone
    const h = r() < 0.4 ? 5 : 3;
    let x = -Math.floor(r() * 8);
    while (x < W) {
      const w = h > 3 ? 7 + Math.floor(r() * 9) : 5 + Math.floor(r() * 6);
      const damp = noise(x / 60, y / 50, seed) > 0.56 ? 2 : 0;
      rect(ctx, x, y, w - 1, h - 1, tones[Math.floor(r() * (tones.length - damp))]!);
      x += w;
    }
    y += h;
  }
}

/** A window of the mosque: brick arch in two tones, pierced lunette, white stone frame, hexagon lattice. */
function ottoman(ctx: Ctx, cx: number, top: number, h: number, door: boolean, lit: boolean) {
  const w = door ? 32 : 28;
  const half = w / 2;
  const pointed = (grow: number, ink: string) => {
    for (let i = -half - grow; i < half + grow; i++) {
      const t = Math.abs(i + 0.5) / (half + grow);
      const rise = (Math.sqrt(1 - t * t) * 0.72 + (1 - t) * 0.42) * (half + grow);
      rect(ctx, cx + i, Math.round(top + half * 1.1 - rise), 1, Math.round(rise), ink);
    }
  };
  pointed(9, C.wood3);
  pointed(8, C.red3);
  pointed(4, C.wood5);
  pointed(1, C.wood6);
  const base = Math.round(top + half * 1.1);
  // the lunette is pierced terracotta
  for (let y = top; y < base; y += 3)
    for (let x = cx - half + (((y - top) / 3) % 2 ? 2 : 0); x < cx + half - 1; x += 4) {
      const t = Math.abs(x + 1 - cx) / half;
      if (y > base - (Math.sqrt(Math.max(0, 1 - t * t)) * 0.7 + (1 - t) * 0.4) * half + 2)
        rect(ctx, x, y, 2, 2, lit ? C.brass3 : C.wood2);
    }
  rect(ctx, cx - half - 5, base, w + 10, h + 4, C.grey6);
  rect(ctx, cx - half - 5, base + h + 4, w + 10, 1, C.grey3);
  rect(ctx, cx - half, base + 4, w, h - (door ? -4 : 2), lit ? C.brass2 : door ? C.wood1 : C.ink2);
  if (door) {
    for (let y = base + 8; y < base + h; y += 12)
      for (const dx of [-half + 3, 2]) rect(ctx, cx + dx, y, half - 5, 9, lit ? C.wood5 : C.wood2);
    rect(ctx, cx - 1, base + 4, 2, h, C.ink1);
  } else
    for (let y = base + 4; y < base + h + 2; y += 5)
      for (let x = cx - half; x < cx + half; x += 6) {
        const off = ((y - base) / 5) % 2 < 1 ? 0 : 3;
        rect(ctx, x + off, y, 4, 1, lit ? C.wood5 : C.grey4);
        rect(ctx, x + off + 4, y, 1, 4, lit ? C.wood5 : C.grey3);
      }
}

/** One wall of the hall: a window at the head, four below it, four at the ground, two of them doors. */
export function mosqueFront(night: boolean, w: number, h: number, doors: boolean) {
  return surface(`pf-mosque-${night}-${doors}`, w, h, false, (ctx, W, H) => {
    rubble(ctx, W, H, doors ? 1543 : 1579);
    rect(ctx, 0, 0, W, 3, C.green4);
    rect(ctx, 0, 3, W, 2, C.ink4);
    const at = [0.14, 0.38, 0.62, 0.86].map((t) => Math.round(W * t));
    ottoman(ctx, Math.round(W * 0.52), 14, 34, false, night);
    for (const x of at) ottoman(ctx, x, 72, 36, false, night);
    for (const [i, x] of at.entries()) {
      const door = doors && (i === 1 || i === 2);
      ottoman(ctx, x, door ? 142 : 144, door ? 70 : 44, door, night);
    }
    // quoins of squared stone at both ends
    for (let y = 6; y < H; y += 12)
      for (const [x, q] of [
        [0, (y / 12) % 2 < 1 ? 14 : 9],
        [W - 14, 14],
      ] as const) {
        rect(ctx, x, y, q, 10, C.grey4);
        rect(ctx, x, y + 10, q, 1, C.grey1);
      }
    rect(ctx, 0, H - 9, W, 9, C.grey3);
    rect(ctx, 0, H - 9, W, 1, C.grey5);
    if (doors) for (const x of [at[1]!, at[2]!]) rect(ctx, x - 16, H - 10, 32, 10, night ? C.brass2 : C.wood1);
  });
}

export function rubbleTexture() {
  return surface("pf-rubble", 12, 12, true, (ctx, W, H) => rubble(ctx, W, H, 1590));
}

/** One of the drum's eight faces with its arched window; wraps round. */
export function drumFront(night: boolean, face: number, h: number) {
  const tex = surface(`pf-drum-${night}`, face, h, true, (ctx, W, H) => {
    rubble(ctx, W, H, 1600);
    rect(ctx, 0, 0, W, 5, C.green4);
    rect(ctx, 0, 5, W, 1, C.ink4);
    rect(ctx, 0, 0, 3, H, C.grey4);
    const cx = Math.floor(W / 2);
    arch(ctx, cx - 11, 14, 22, H - 6, C.grey5);
    arch(ctx, cx - 7, 18, 14, H - 9, night ? C.brass2 : C.ink3);
    for (let y = 26; y < H - 9; y += 5) rect(ctx, cx - 7, y, 14, 1, C.grey5);
    for (const dx of [-3, 2]) rect(ctx, cx + dx, 20, 1, H - 29, C.grey5);
  });
  tex.repeat.set(8, 1);
  return tex;
}

/** Sheets of green copper, standing seams, streaked; wraps once round the dome. */
export function domeSkin(snow: boolean) {
  return surface(`pf-dome-${snow}`, 40, 14, true, (ctx, W, H) => {
    paintTexels(ctx, W, H, (x, y) => {
      const rib = x % 16;
      const streak = noise(x / 5, y / 60, 12);
      if (snow && y < 60 + noise(x / 14, 0, 13) * 50) return hash(x, y, 14) < 0.1 ? C.blue5 : C.grey6;
      if (rib === 0) return C.green3;
      if (rib === 1) return C.blue4;
      if ((y + ((x / 16) | 0) * 23) % 46 === 0) return C.green4;
      return streak > 0.62 ? C.blue4 : streak < 0.36 ? C.green4 : C.green5;
    });
  });
}

/** Squared pale stone, for retaining walls and the curved church. */
export function ashlarFace(w: number, h: number, seed: number, repeat = true) {
  return surface(`pf-stone-${w}-${h}-${seed}`, w, h, repeat, (ctx, W, H) => {
    const r = rng(seed);
    rect(ctx, 0, 0, W, H, C.grey3);
    for (let y = 0, row = 0; y < H; y += 12, row++)
      for (let x = row % 2 ? -12 : 0; x < W; x += 24) {
        rect(ctx, x, y, 23, 11, pick(r, [C.grey5, C.grey5, C.grey4, C.grey6, C.grey5]));
        rect(ctx, x, y, 23, 1, C.grey6);
        if (r() < 0.3) for (let i = 0; i < 5; i++) rect(ctx, x + Math.floor(r() * 22), y + 1 + i * 2, 1, 2, C.grey4);
      }
  });
}

/** The garden's wall of 2006: rough white blocks of every size under a dark coping. */
export function blockWall() {
  return surface("pf-blockwall", 8, 1.25, true, (ctx, W, H) => {
    const r = rng(2004);
    rect(ctx, 0, 0, W, H, C.grey2);
    for (let row = 0; row < 2; row++) {
      let x = 0;
      while (x < W) {
        const w = 9 + Math.floor(r() * 16);
        const tone = pick(r, [C.grey6, C.grey5, C.grey6, C.grey4, C.skin1]);
        rect(ctx, x, 1 + row * 10, Math.min(w, W - x) - 1, 9, tone);
        for (let i = 0; i < 4; i++)
          rect(ctx, x + Math.floor(r() * w * 0.8), 2 + row * 10 + Math.floor(r() * 7), 2, 1, C.grey3);
        x += w;
      }
    }
  });
}

/** Clay tiles seen from above, eight units to the repeat, weathered in patches. */
export function tileField(tone: "red" | "brown", snow: boolean) {
  return surface(`pf-tiles-${tone}-${snow}`, 8, 8, true, (ctx, W, H) => {
    const r = rng(tone.length);
    const inks =
      tone === "red" ? [C.red3, C.red4, C.red3, C.wood5, C.red3] : [C.wood3, C.red2, C.wood3, C.wood4, C.red1];
    rect(ctx, 0, 0, W, H, tone === "red" ? C.red2 : C.wood1);
    for (let y = 0; y < H; y += 5)
      for (let x = (y / 5) % 2 ? -2 : 0; x < W; x += 5) {
        const white = snow && r() < 0.78;
        rect(ctx, x, y, 4, 4, white ? pick(r, [C.grey6, C.grey6, C.blue5]) : pick(r, inks));
        rect(ctx, x, y + 4, 5, 1, white ? C.blue4 : tone === "red" ? C.red2 : C.wood1);
      }
  });
}

/** Houses at the end of a street or up the hill, eight texels to the unit. */
export function farFront(night: boolean, seed: number) {
  return surface(
    `pf-far-${night}-${seed}`,
    16,
    17,
    false,
    (ctx, W, H) => {
      const r = rng(seed * 7 + 3);
      const walls = [C.grey5, C.skin0, C.wood7, C.grey4, C.dusk1, C.brass2, C.grey6];
      const wall = walls[seed % walls.length]!;
      rect(ctx, 0, 0, W, H, wall);
      rect(ctx, 0, 0, W, 5, C.grey6);
      rect(ctx, 0, 5, W, 1, C.grey3);
      for (const y of [16, 58])
        for (let x = 10; x < W - 10; x += 24) {
          rect(ctx, x - 2, y - 2, 14, 27, C.grey6);
          rect(ctx, x, y, 10, 23, night && r() < 0.3 ? C.brass2 : night ? C.ink2 : C.ink4);
          rect(ctx, x + 4, y, 1, 23, C.grey5);
          rect(ctx, x, y + 7, 10, 1, C.grey5);
        }
      rect(ctx, 0, 94, W, 3, C.grey6);
      for (let x = 6; x < W - 16; x += 24)
        rect(ctx, x, 104, 17, H - 104, night && r() < 0.35 ? C.brass1 : r() < 0.4 ? C.wood2 : C.ink3);
      line(ctx, 0, H - 1, W, H - 1, C.grey2);
    },
    8,
  );
}
