/**
 * Painted surfaces for ch09's Jókai tér: the split limestone paving with its
 * grid of cube setts, the facades around the square and the courtyard, and the
 * signs. 16 texels per unit, palette inks only.
 */
import { C } from "../engine/palette";
import { drawPixelText, textWidth } from "../engine/pixelFont";
import { cached, line, makeCanvas, pick, rect, rng, speckle, toTexture } from "../engine/textures";
import { hash, noise, paintTexels, step } from "./pecs-centre-parts";
import { drawSignText, signTextWidth } from "./signs";

type Ctx = CanvasRenderingContext2D;

const U = 16;

function surface(key: string, w: number, h: number, repeat: boolean, paint: (ctx: Ctx, W: number, H: number) => void) {
  return cached(key, () => {
    const W = Math.round(w * U);
    const H = Math.round(h * U);
    const { canvas, ctx } = makeCanvas(W, H);
    paint(ctx, W, H);
    return toTexture(canvas, repeat);
  });
}

// ---------------------------------------------------------------------------
// Ground
// ---------------------------------------------------------------------------

/** Split cream limestone slabs, divided by a grid of small cube setts. 4u. */
export function limestoneTexture() {
  return surface("sq-limestone", 4, 4, true, (ctx, W, H) => {
    const r = rng(114);
    rect(ctx, 0, 0, W, H, C.grey4);
    for (let cy = 0; cy < 2; cy++) {
      for (let cx = 0; cx < 2; cx++) {
        const x0 = cx * 32 + 4;
        const y0 = cy * 32 + 4;
        // two or three slabs per bay, the joints wandering
        const split = 10 + Math.floor(r() * 10);
        const slabs: [number, number, number, number][] = [
          [x0, y0, 28, split],
          [x0, y0 + split, 12 + Math.floor(r() * 8), 28 - split],
        ];
        slabs.push([x0 + slabs[1][2], y0 + split, 28 - slabs[1][2], 28 - split]);
        for (const [x, y, w, h] of slabs) {
          const tone = pick(r, [C.grey4, C.grey4, C.grey5, C.grey4]);
          rect(ctx, x, y, w, h, tone);
          for (let i = 0; i < (w * h) / 14; i++)
            rect(
              ctx,
              x + Math.floor(r() * w),
              y + Math.floor(r() * h),
              1,
              1,
              pick(r, [C.grey5, C.grey3, C.skin0, C.grey4]),
            );
          rect(ctx, x, y + h - 1, w, 1, C.grey3);
          rect(ctx, x + w - 1, y, 1, h, C.grey3);
        }
        // the cracks of 2014
        if (r() < 0.75) {
          let x = x0 + 3 + r() * 20;
          let y = y0 + 2;
          for (let i = 0; i < 5; i++) {
            const nx = x + (r() - 0.5) * 9;
            const ny = y + 2 + r() * 4;
            line(ctx, x, y, nx, ny, C.grey2);
            x = nx;
            y = ny;
          }
        }
      }
    }
    // cube setts in the grid lines
    for (let y = 0; y < H; y += 2) {
      for (let x = 0; x < W; x += 2) {
        const inBand = x % 32 < 4 || y % 32 < 4;
        if (!inBand) continue;
        rect(ctx, x, y, 2, 2, pick(r, [C.grey3, C.grey3, C.grey2, C.grey4]));
        rect(ctx, x + 1, y + 1, 1, 1, C.grey2);
      }
    }
  });
}

export const PAVED = { x0: -5, x1: 18, z0: -6, z1: 3 } as const;

/**
 * The same paving by day, in one piece so that no crack repeats: the yellow
 * limestone of 2001 gone grey and uneven, darker where the frost is coming out
 * of it, lifted at the corners, patched here and there with cement.
 */
export function thawingLimestone() {
  const { x0, x1, z0, z1 } = PAVED;
  return surface("sq-limestone-thaw", x1 - x0, z1 - z0, false, (ctx, W, H) => {
    const slab = [C.grey2, C.grey2, C.grey3, C.grey3, C.grey4, C.grey4, C.grey4, C.grey5];
    const sett = [C.ink5, C.grey1, C.grey1, C.grey2, C.grey2, C.grey3];
    const cement = [
      [3.6, -3.4],
      [11.8, -4.6],
      [-3.4, 2.0],
      [8.9, 2.3],
    ] as const;
    paintTexels(ctx, W, H, (px, py) => {
      const x = x0 + (px + 0.5) / U;
      const z = z0 + (py + 0.5) / U;
      const damp = noise(x * 0.45, z * 0.75, 311);
      const grain = hash(px, py, 25);
      const speck = grain < 0.07 ? -0.14 : grain > 0.94 ? 0.12 : 0;
      const bx = Math.floor(px / 32);
      const by = Math.floor(py / 32);
      const ix = px % 32;
      const iy = py % 32;
      if (ix < 4 || iy < 4) {
        if (px % 2 === 1 && py % 2 === 1) return C.ink5;
        return step(sett, 0.42 + (hash(px >> 1, py >> 1, 27) - 0.5) * 0.5 + (damp - 0.5) * 0.7);
      }
      // two or three slabs to a bay, split where the stone chose to
      const split = 14 + Math.floor(hash(bx, by, 28) * 10);
      const cut = 13 + Math.floor(hash(bx, by, 29) * 10);
      const low = iy >= split;
      const right = low && ix >= cut;
      if (iy === split || (low && ix === cut) || iy === 31 || ix === 31) return grain < 0.3 ? C.ink5 : C.grey1;
      if (cement.some(([cx, cz]) => Math.hypot((x - cx) * 0.8, z - cz) < 0.55 + noise(x * 2, z * 2, 33) * 0.5))
        return step([C.grey1, C.grey2, C.grey2, C.grey3], 0.5 + (damp - 0.5) * 0.6 + speck);
      const own = hash(bx * 3 + (low ? 1 : 0) + (right ? 1 : 0), by, 30);
      // a yellower stone now and then, as they came from the quarry
      if (own > 0.7 && damp > 0.4) return grain < 0.12 ? C.grey3 : grain > 0.9 ? C.grey5 : C.skin0;
      return step(slab, 0.42 + (own - 0.5) * 0.5 + (damp - 0.5) * 0.85 + speck);
    });
    // the cracks run on from slab to slab, with a lit lip
    const r = rng(2014);
    for (let i = 0; i < 24; i++) {
      let x = r() * W;
      let y = r() * H;
      let turn = r() * 6.28;
      for (let j = 0; j < 4 + r() * 5; j++) {
        turn += (r() - 0.5) * 1.1;
        const nx = x + Math.cos(turn) * (4 + r() * 5);
        const ny = y + Math.sin(turn) * (3 + r() * 4);
        line(ctx, x, y + 1, nx, ny + 1, C.grey4);
        line(ctx, x, y, nx, ny, C.ink5);
        x = nx;
        y = ny;
      }
    }
  });
}

/** Small granite cubes, laid in quiet rows, for the streets. 2u. */
export function settsTexture(pale = false) {
  return surface(`sq-setts-${pale}`, 2, 2, true, (ctx, W, H) => {
    const r = rng(58);
    const [joint, a, b] = pale ? [C.grey2, C.grey3, C.grey4] : [C.grey1, C.grey2, C.grey3];
    rect(ctx, 0, 0, W, H, joint);
    for (let y = 0; y < H; y += 3) {
      const off = (y / 3) % 2 ? 1 : 0;
      for (let x = off; x < W; x += 3) {
        const c = r() < 0.72 ? a : r() < 0.6 ? b : joint;
        rect(ctx, x, y, 2, 2, c);
      }
    }
  });
}

/** Poured courtyard slabs crossed by lines of setts, stained and mossy. 4u. */
export function yardTexture() {
  return surface("sq-yard", 4, 4, true, (ctx, W, H) => {
    const r = rng(77);
    rect(ctx, 0, 0, W, H, C.grey2);
    speckle(ctx, W, H, r, [C.grey1, C.grey3], 0.09);
    for (let i = 0; i < 26; i++) {
      const x = Math.floor(r() * W);
      const y = Math.floor(r() * H);
      for (let j = 0; j < 14; j++)
        rect(ctx, x + Math.floor(r() * 7), y + Math.floor(r() * 4), 1, 1, i % 3 ? C.grey1 : C.green2);
    }
    for (const at of [0, 40]) {
      for (let x = 0; x < W; x += 3) {
        rect(ctx, x, at, 2, 2, r() < 0.6 ? C.wood4 : C.wood3);
        rect(ctx, x, at + 3, 2, 2, r() < 0.6 ? C.wood3 : C.wood4);
        rect(ctx, at + 20, x, 2, 2, r() < 0.5 ? C.wood4 : C.grey1);
      }
    }
    line(ctx, 8, 14, 20, 22, C.grey1);
    line(ctx, 20, 22, 23, 34, C.grey1);
    line(ctx, 44, 50, 58, 47, C.grey1);
  });
}

// ---------------------------------------------------------------------------
// Plain walls and roofs
// ---------------------------------------------------------------------------

export type Plaster = "cream" | "white" | "ochre" | "rose" | "grey" | "yellow";

const PLASTER: Record<Plaster, [base: string, light: string, dark: string]> = {
  cream: [C.grey5, C.grey6, C.grey4],
  white: [C.grey5, C.grey6, C.grey4],
  ochre: [C.wood6, C.wood7, C.wood5],
  rose: [C.dusk1, C.grey4, C.dusk0],
  grey: [C.grey3, C.grey4, C.grey2],
  yellow: [C.brass2, C.brass3, C.brass1],
};

function plasterFill(ctx: Ctx, W: number, H: number, tone: Plaster, seed: number, patches = 3) {
  const r = rng(seed);
  const [base, light, dark] = PLASTER[tone];
  rect(ctx, 0, 0, W, H, base);
  speckle(ctx, W, H, r, [light, dark], 0.07);
  // damp rising from the ground
  for (let x = 0; x < W; x++) {
    const h = 4 + Math.floor(Math.sin(x * 0.21 + seed) * 3 + r() * 3);
    for (let y = H - h; y < H; y++) if ((x + y) % 2 === 0 || y > H - 3) rect(ctx, x, y, 1, 1, dark);
  }
  // fallen render showing brick
  for (let p = 0; p < patches; p++) {
    const px = 4 + Math.floor(r() * Math.max(1, W - 20));
    const py = Math.floor(H * 0.35 + r() * H * 0.55);
    const pw = 6 + Math.floor(r() * 9);
    const ph = 4 + Math.floor(r() * 6);
    for (let y = 0; y < ph; y++) {
      const inset = Math.floor(r() * 3);
      for (let x = inset; x < pw - Math.floor(r() * 3); x++) {
        const course = Math.floor(y / 3);
        rect(ctx, px + x, py + y, 1, 1, y % 3 === 2 || (x + course * 4) % 7 === 0 ? C.grey3 : C.red3);
      }
    }
  }
}

export function plasterTexture(tone: Plaster, wUnits: number, hUnits: number, seed: number) {
  return surface(`sq-plaster-${tone}-${wUnits}x${hUnits}-${seed}`, wUnits, hUnits, true, (ctx, W, H) =>
    plasterFill(ctx, W, H, tone, seed, 2),
  );
}

/** Curved clay tiles, seen from above. 2u. */
export function roofTexture(tone: "red" | "brown" | "slate") {
  return surface("sq-roof-" + tone, 2, 2, true, (ctx, W, H) => {
    const r = rng(tone.length * 91);
    const [a, b, edge] =
      tone === "red"
        ? [C.red3, C.red2, C.red1]
        : tone === "brown"
          ? [C.wood4, C.wood3, C.wood1]
          : [C.ink5, C.ink4, C.ink2];
    rect(ctx, 0, 0, W, H, b);
    for (let row = 0; row < H / 5; row++) {
      const y = row * 5;
      const off = row % 2 ? 2 : 0;
      for (let x = -off; x < W; x += 4) {
        const c = r() < 0.7 ? a : r() < 0.5 ? b : tone === "red" ? C.wood4 : a;
        rect(ctx, (x + W) % W, y, 3, 4, c);
        rect(ctx, (x + 3 + W) % W, y, 1, 4, edge);
      }
      rect(ctx, 0, (y + 4) % H, W, 1, edge);
    }
    speckle(ctx, W, H, r, [C.green2, edge], 0.025);
  });
}

// ---------------------------------------------------------------------------
// Windows and doors, painted onto facades
// ---------------------------------------------------------------------------

function pane(ctx: Ctx, x: number, y: number, w: number, h: number, frame: string, lit: boolean) {
  rect(ctx, x, y, w, h, frame);
  rect(ctx, x + 2, y + 2, w - 4, h - 4, lit ? C.brass2 : C.blue0);
  // sky caught in the glass
  if (!lit) {
    for (let i = 0; i < w - 6; i++) {
      const yy = y + h - 8 - i;
      if (yy > y + 2) rect(ctx, x + 3 + i, yy, 1, 3, i % 3 ? C.blue2 : C.blue3);
    }
  } else rect(ctx, x + 3, y + 3, w - 6, 3, C.brass3);
  rect(ctx, x + Math.floor(w / 2) - 1, y + 2, 2, h - 4, frame);
  rect(ctx, x + 2, y + Math.floor(h * 0.36), w - 4, 1, frame);
}

/** A window in a moulded stone surround, with a hood above and a sill below. */
function framedWindow(ctx: Ctx, x: number, y: number, w: number, h: number, frame: string, lit = false) {
  rect(ctx, x - 3, y - 6, w + 6, 2, C.grey6);
  rect(ctx, x - 2, y - 4, w + 4, 2, C.grey4);
  rect(ctx, x - 3, y - 2, w + 6, 2, C.grey6);
  rect(ctx, x - 2, y, w + 4, h, C.grey6);
  pane(ctx, x, y, w, h, frame, lit);
  rect(ctx, x - 3, y + h, w + 6, 2, C.grey6);
  rect(ctx, x - 3, y + h + 2, w + 6, 1, C.grey2);
}

function shutters(ctx: Ctx, x: number, y: number, w: number, h: number, color: string, dark: string) {
  for (const sx of [x - 7, x + w + 1]) {
    rect(ctx, sx, y, 6, h, color);
    for (let ly = y + 2; ly < y + h - 1; ly += 3) rect(ctx, sx + 1, ly, 4, 1, dark);
  }
}

function booksRow(ctx: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  const r = rng(seed);
  let px = x;
  while (px < x + w - 1) {
    const bw = 2 + Math.floor(r() * 2);
    const bh = h - Math.floor(r() * 3);
    rect(
      ctx,
      px,
      y + h - bh,
      Math.min(bw, x + w - px),
      bh,
      pick(r, [C.wood4, C.wood3, C.red2, C.green2, C.blue1, C.grey2]),
    );
    rect(ctx, px, y + h - bh + 1, 1, 1, C.brass1);
    px += bw + (r() < 0.15 ? 2 : 0);
  }
}

/** A tiny tin elephant, facing left, 13×9. */
function elephantIcon(ctx: Ctx, x: number, y: number, body: string, dark: string) {
  rect(ctx, x + 3, y + 1, 8, 5, body);
  rect(ctx, x + 1, y + 1, 3, 4, body);
  rect(ctx, x, y + 3, 1, 4, body);
  rect(ctx, x + 1, y + 7, 1, 1, body);
  rect(ctx, x + 3, y + 2, 2, 3, dark);
  rect(ctx, x + 2, y + 2, 1, 1, C.ink1);
  rect(ctx, x + 4, y + 6, 2, 3, body);
  rect(ctx, x + 9, y + 6, 2, 3, body);
  rect(ctx, x + 11, y + 2, 1, 3, dark);
}

// ---------------------------------------------------------------------------
// The shop corner: Ferencesek utcája 1 (x -5..6, 7.6 high)
// ---------------------------------------------------------------------------

export const SHOP = { x0: -5, x1: 6, h: 7.6 };

export function shopFacadeTexture(night: boolean) {
  return surface(`sq-shop-${night}`, SHOP.x1 - SHOP.x0, SHOP.h, false, (ctx, W, H) => {
    plasterFill(ctx, W, H, "ochre", 5, 0);
    const r = rng(12);
    // heavy cornice
    rect(ctx, 0, 0, W, 3, C.grey6);
    rect(ctx, 0, 3, W, 4, C.grey5);
    for (let x = 2; x < W; x += 6) rect(ctx, x, 7, 3, 3, C.grey5);
    rect(ctx, 0, 10, W, 1, C.wood3);
    // upper floor: tall windows with apron panels
    for (let i = 0; i < 5; i++) {
      const x = 12 + i * 34;
      framedWindow(ctx, x, 20, 18, 30, C.grey5, night && i === 3);
      rect(ctx, x - 1, 55, 20, 6, C.wood7);
      rect(ctx, x + 1, 57, 16, 2, C.wood5);
    }
    // string course
    rect(ctx, 0, 63, W, 2, C.grey6);
    rect(ctx, 0, 65, W, 2, C.grey4);
    rect(ctx, 0, 67, W, 1, C.wood3);
    // rusticated ground floor
    rect(ctx, 0, 68, W, H - 68, C.grey4);
    speckle(ctx, W, H, r, [C.grey3], 0.0);
    for (let y = 68, row = 0; y < H; y += 8, row++) {
      rect(ctx, 0, y + 7, W, 1, C.grey2);
      rect(ctx, 0, y, W, 1, C.grey5);
      for (let x = row % 2 ? 8 : 0; x < W; x += 20) rect(ctx, x, y, 1, 7, C.grey2);
    }
    for (let i = 0; i < 380; i++)
      rect(ctx, Math.floor(r() * W), 69 + Math.floor(r() * (H - 70)), 1, 1, pick(r, [C.grey3, C.grey5]));
    rect(ctx, 0, H - 4, W, 4, C.grey2);

    // world x → texel
    const px = (x: number) => Math.round((x - SHOP.x0) * U);
    const DOOR_TOP = H - 46;

    // the new café on the left: door, wide window, its own board
    const cd = px(-4.5);
    rect(ctx, cd - 2, DOOR_TOP - 2, 22, H - DOOR_TOP + 2, C.green1);
    rect(ctx, cd, DOOR_TOP, 18, 30, night ? C.ink2 : C.blue0);
    rect(ctx, cd + 2, DOOR_TOP + 2, 6, 10, night ? C.ink3 : C.blue2);
    rect(ctx, cd, DOOR_TOP + 32, 18, H - DOOR_TOP - 34, C.green3);
    rect(ctx, cd + 3, DOOR_TOP + 35, 12, 5, C.green2);
    rect(ctx, cd + 14, DOOR_TOP + 24, 2, 4, C.brass3);
    const cw = px(-2.9);
    rect(ctx, cw - 2, DOOR_TOP - 2, 54, 38, C.green1);
    rect(ctx, cw, DOOR_TOP, 50, 34, night ? C.ink2 : C.wood2);
    if (!night) {
      // counter, cups and a hanging lamp inside
      rect(ctx, cw + 2, DOOR_TOP + 22, 46, 12, C.wood4);
      rect(ctx, cw + 2, DOOR_TOP + 22, 46, 1, C.wood6);
      for (let i = 0; i < 5; i++) rect(ctx, cw + 6 + i * 8, DOOR_TOP + 19, 3, 3, C.grey6);
      rect(ctx, cw + 30, DOOR_TOP + 10, 12, 12, C.grey2);
      rect(ctx, cw + 32, DOOR_TOP + 12, 8, 4, C.ink2);
      for (const lx of [cw + 10, cw + 24]) {
        line(ctx, lx + 2, DOOR_TOP, lx + 2, DOOR_TOP + 6, C.ink1);
        rect(ctx, lx, DOOR_TOP + 6, 5, 3, C.brass3);
        rect(ctx, lx + 1, DOOR_TOP + 9, 3, 1, C.light);
      }
    } else {
      // chairs stacked behind the glass
      for (let i = 0; i < 4; i++) {
        const x = cw + 6 + i * 11;
        for (let j = 0; j < 4; j++) rect(ctx, x, DOOR_TOP + 14 + j * 5, 8, 1, C.wood3);
        rect(ctx, x, DOOR_TOP + 10, 1, 24, C.wood3);
        rect(ctx, x + 7, DOOR_TOP + 14, 1, 20, C.wood3);
      }
    }
    for (let i = 0; i < 20; i++) rect(ctx, cw + 2 + Math.floor(i / 2), DOOR_TOP + 24 - i, 1, 3, C.blue3);
    rect(ctx, cw + 24, DOOR_TOP, 2, 34, C.green1);
    rect(ctx, cw, DOOR_TOP + 36, 50, H - DOOR_TOP - 36, C.green3);
    rect(ctx, cw, DOOR_TOP + 36, 50, 1, C.green4);
    // the shop: narrow tall double door, sign in the transom, window of books
    const sd = px(1.8);
    rect(ctx, sd - 3, DOOR_TOP - 6, 28, H - DOOR_TOP + 6, C.wood1);
    rect(ctx, sd, DOOR_TOP - 3, 22, 8, C.blue0);
    for (let x = sd + 3; x < sd + 22; x += 6) rect(ctx, x, DOOR_TOP - 3, 1, 8, C.wood2);
    for (const dx of [sd, sd + 11]) {
      rect(ctx, dx, DOOR_TOP + 7, 11, H - DOOR_TOP - 7, C.wood3);
      rect(ctx, dx + 2, DOOR_TOP + 9, 7, 20, C.ink3);
      rect(ctx, dx + 2, DOOR_TOP + 33, 7, 10, C.wood2);
      rect(ctx, dx + 2, DOOR_TOP + 33, 7, 1, C.wood4);
      rect(ctx, dx + 10, DOOR_TOP + 7, 1, H - DOOR_TOP - 7, C.wood1);
    }
    rect(ctx, sd + 8, DOOR_TOP + 28, 2, 3, C.brass2);
    // the grey glue marks of the police seal, and the yellowed card
    rect(ctx, sd + 8, DOOR_TOP + 20, 7, 2, C.grey3);
    rect(ctx, sd, DOOR_TOP + 11, 21, 9, C.wood7);
    drawPixelText(ctx, "ZÁRVA", sd + 1, DOOR_TOP + 14, C.ink2);

    const win = px(3.6);
    const ww = px(5.75) - win;
    rect(ctx, win - 2, DOOR_TOP - 2, ww + 4, 40, C.wood1);
    rect(ctx, win, DOOR_TOP, ww, 36, C.ink2);
    for (let row = 0; row < 3; row++) {
      booksRow(ctx, win + 1, DOOR_TOP + 3 + row * 11, ww - 2, 8, 40 + row);
      rect(ctx, win, DOOR_TOP + 11 + row * 11, ww, 1, C.wood4);
    }
    // the yellow house across the square, caught in the glass
    for (let y = 2; y < 17; y++)
      for (let x = 3; x < ww - 2; x++) if ((x + y) % 2 === 0) rect(ctx, win + x, DOOR_TOP + y, 1, 1, C.brass1);
    for (let x = 2; x < ww - 2; x++) if (x % 2) rect(ctx, win + x, DOOR_TOP + 1, 1, 1, C.red3);
    for (const x of [7, 15, 23]) rect(ctx, win + x, DOOR_TOP + 6, 3, 6, C.wood2);
    elephantIcon(ctx, win + 2, DOOR_TOP + 9, C.grey5, C.grey3);
    for (let i = 0; i < 24; i++) rect(ctx, win + 6 + Math.floor(i / 2), DOOR_TOP + 33 - i, 1, 2, C.blue3);
    rect(ctx, win + Math.floor(ww / 2), DOOR_TOP, 1, 36, C.wood1);
    rect(ctx, win, DOOR_TOP + 38, ww, H - DOOR_TOP - 38, C.wood3);
    rect(ctx, win, DOOR_TOP + 38, ww, 1, C.wood5);
  });
}

/** A shop's signboard; hung tilted toward the camera so the lettering reads. */
/** A 5 x 7 face for the two shop fronts: the 3 x 5 one blurs M, N and K at this size. */
const FASCIA: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  I: ["###", ".#.", ".#.", ".#.", ".#.", ".#.", "###"],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "##..#", "#.#.#", "#..##", "#..##", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
};
const ACCENTED: Record<string, string> = { Á: "A", É: "E", Ó: "O" };

/** A shop fascia in the 5 x 7 face; accented capitals carry their stroke above. */
export function fasciaTexture(text: string, fg: string, bg: string) {
  const letters = [...text].map((c) => ({ glyph: FASCIA[ACCENTED[c] ?? c]!, accent: c in ACCENTED }));
  const width = letters.reduce((n, l) => n + l.glyph[0]!.length + 1, -1);
  return surface(`sq-fascia-${text}-${bg}`, (width + 8) / U, 13 / U, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.ink1);
    rect(ctx, 1, 1, W - 2, H - 2, bg);
    let x = 4;
    for (const { glyph, accent } of letters) {
      glyph.forEach((row, y) => {
        [...row].forEach((dot, i) => {
          if (dot === "#") rect(ctx, x + i, 4 + y, 1, 1, fg);
        });
      });
      if (accent) {
        // two texels wide, or the stroke vanishes and the word is misspelt
        rect(ctx, x + 3, 1, 2, 1, fg);
        rect(ctx, x + 2, 2, 2, 1, fg);
      }
      x += glyph[0]!.length + 1;
    }
  });
}

export function signTexture(text: string, fg: string, bg: string) {
  return surface(`sq-sign-${text}-${bg}`, (signTextWidth(text) + 8) / U, 13 / U, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.ink1);
    rect(ctx, 1, 1, W - 2, H - 2, bg);
    drawSignText(ctx, text, 4, 5, fg);
  });
}

// ---------------------------------------------------------------------------
// Ferencesek utcája 2, across the street: white, with the big coffered gate
// ---------------------------------------------------------------------------

export const NO2 = { x0: 10.6, x1: 18, h: 7 };

export function no2FacadeTexture(night: boolean) {
  return surface(`sq-no2-${night}`, NO2.x1 - NO2.x0, NO2.h, false, (ctx, W, H) => {
    plasterFill(ctx, W, H, "white", 9, 0);
    rect(ctx, 0, 0, W, 4, C.grey6);
    rect(ctx, 0, 4, W, 2, C.grey3);
    for (let i = 0; i < 4; i++) framedWindow(ctx, 10 + i * 29, 18, 15, 28, C.wood3, night && i === 1);
    rect(ctx, 0, 56, W, 3, C.grey6);
    rect(ctx, 0, 59, W, 1, C.grey3);
    // the arched coffered gate
    const gx = 34;
    const gw = 40;
    const top = H - 46;
    for (let x = 0; x < gw + 8; x++) {
      const t = (x - (gw + 8) / 2) / ((gw + 8) / 2);
      const h = Math.round(Math.sqrt(Math.max(0, 1 - t * t)) * 13);
      rect(ctx, gx - 4 + x, top - h, 1, H - top + h, C.grey3);
    }
    for (let x = 0; x < gw; x++) {
      const t = (x - gw / 2) / (gw / 2);
      const h = Math.round(Math.sqrt(Math.max(0, 1 - t * t)) * 11);
      rect(ctx, gx + x, top - h, 1, H - top + h, C.wood2);
    }
    for (let cy = top; cy < H - 8; cy += 12) {
      for (let cx = gx + 3; cx < gx + gw - 6; cx += 10) {
        rect(ctx, cx, cy, 8, 9, C.wood1);
        rect(ctx, cx + 1, cy + 1, 6, 7, C.wood3);
        rect(ctx, cx + 2, cy + 2, 4, 1, C.wood4);
      }
    }
    rect(ctx, gx + gw / 2 - 1, top - 11, 2, H - top + 11, C.wood1);
    rect(ctx, gx + gw / 2 + 2, H - 22, 3, 3, C.brass2);
    // two small shop doors
    for (const x of [6, 92]) {
      rect(ctx, x - 2, H - 40, 22, 40, C.grey3);
      rect(ctx, x, H - 38, 18, 38, C.wood3);
      rect(ctx, x + 2, H - 36, 14, 22, night ? C.ink2 : C.blue0);
      for (let i = 0; i < 10; i++) rect(ctx, x + 4 + i, H - 18 - i * 2, 1, 2, C.blue2);
      rect(ctx, x + 8, H - 36, 2, 22, C.wood3);
    }
    rect(ctx, 0, H - 4, W, 4, C.grey2);
  });
}

// ---------------------------------------------------------------------------
// The courtyard: the shop's rear wing and the pension
// ---------------------------------------------------------------------------

export const WING = { x0: -13, x1: -5, h: 6.6, door: -9.2 };

export function wingFacadeTexture(night: boolean) {
  return surface(`sq-wing-${night}`, WING.x1 - WING.x0, WING.h, false, (ctx, W, H) => {
    plasterFill(ctx, W, H, "grey", 21, 4);
    rect(ctx, 0, 0, W, 3, C.grey5);
    rect(ctx, 0, 3, W, 1, C.ink4);
    // upper gallery doors
    for (const x of [14, 84]) {
      rect(ctx, x - 2, 10, 18, 36, C.grey5);
      pane(ctx, x, 12, 14, 34, C.wood4, night && x === 84);
    }
    framedWindow(ctx, 44, 18, 16, 18, C.wood4);
    // back door of the shop, green, with a small barred light
    const dx = Math.round((WING.door - WING.x0) * U) - 13;
    rect(ctx, dx - 3, H - 47, 32, 47, C.grey5);
    rect(ctx, dx, H - 44, 26, 44, C.green2);
    for (let x = dx + 6; x < dx + 26; x += 7) rect(ctx, x, H - 44, 1, 44, C.green1);
    rect(ctx, dx + 7, H - 39, 12, 10, C.ink1);
    rect(ctx, dx + 8, H - 38, 10, 8, night ? C.blue0 : C.blue1);
    for (let x = dx + 10; x < dx + 18; x += 3) rect(ctx, x, H - 38, 1, 8, C.ink1);
    rect(ctx, dx, H - 25, 26, 1, C.green1);
    rect(ctx, dx + 20, H - 22, 3, 6, C.brass1);
    rect(ctx, dx + 21, H - 20, 1, 2, C.ink1);
    // old scratches under the lock
    line(ctx, dx + 19, H - 15, dx + 23, H - 13, C.green4);
    // a small barred window beside it
    rect(ctx, 9, H - 38, 22, 20, C.grey5);
    rect(ctx, 11, H - 36, 18, 16, C.ink2);
    for (let x = 13; x < 29; x += 4) rect(ctx, x, H - 36, 1, 16, C.grey3);
    rect(ctx, 11, H - 28, 18, 1, C.grey3);
  });
}

export const PENSION = { x0: -22, x1: -13, h: 7.2, door: -16 };

export function pensionFacadeTexture(night: boolean) {
  return surface(`sq-pension-${night}`, PENSION.x1 - PENSION.x0, PENSION.h, false, (ctx, W, H) => {
    plasterFill(ctx, W, H, "cream", 33, 2);
    rect(ctx, 0, 0, W, 3, C.grey5);
    rect(ctx, 0, 3, W, 1, C.ink4);
    // upper rooms with shutters; room four looks across the yard
    for (const [i, x] of [20, 62, 104].entries()) {
      framedWindow(ctx, x, 16, 16, 28, C.grey5, night && i === 2);
      shutters(ctx, x, 16, 16, 28, C.green3, C.green1);
    }
    const px = (x: number) => Math.round((x - PENSION.x0) * U);
    const dx = px(PENSION.door) - 12;
    rect(ctx, dx - 3, H - 48, 30, 48, C.grey5);
    rect(ctx, dx, H - 45, 24, 8, night ? C.brass2 : C.blue0);
    rect(ctx, dx + 11, H - 45, 2, 8, C.grey5);
    rect(ctx, dx, H - 36, 24, 36, C.wood3);
    for (const x of [dx + 3, dx + 14]) {
      rect(ctx, x, H - 33, 7, 12, night ? C.brass1 : C.ink3);
      rect(ctx, x, H - 16, 7, 11, C.wood2);
    }
    rect(ctx, dx + 11, H - 36, 2, 36, C.wood1);
    rect(ctx, dx + 15, H - 19, 2, 3, C.brass3);
    // ground windows
    for (const x of [14, px(-14.6)]) {
      framedWindow(ctx, x, H - 40, 14, 22, C.grey5, night && x === 14);
    }
  });
}

/** Three white pigeons in a row over the pension's name. */
export function pigeonSignTexture() {
  return surface("sq-pigeons", 78 / U, 32 / U, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.wood1);
    rect(ctx, 1, 1, W - 2, H - 2, C.blue0);
    rect(ctx, 2, 2, W - 4, 1, C.blue1);
    // plump, short-necked, unmistakably pigeons
    const PIGEON = [
      "......ww...",
      ".....wwkw..",
      ".....wwwwo.",
      "..wwwwwww..",
      ".wwlllwwww.",
      "ggwwllllww.",
      "g..wwwwww..",
      "....r..r...",
    ];
    const ink: Record<string, string> = { w: C.grey6, l: C.blue4, g: C.grey4, k: C.ink1, o: C.brass3, r: C.red5 };
    for (const x of [13, 33, 53])
      PIGEON.forEach((row, dy) =>
        [...row].forEach((ch, dx) => {
          if (ink[ch]) rect(ctx, x + dx, 5 + dy, 1, 1, ink[ch]);
        }),
      );
    const a = "HÁROM GALAMB";
    drawPixelText(ctx, a, Math.floor((W - textWidth(a)) / 2), 17, C.grey6);
    const b = "PANZIÓ";
    drawPixelText(ctx, b, Math.floor((W - textWidth(b)) / 2), 25, C.brass3);
  });
}

/** The framed house rules by the gate. */
export function houseRulesTexture() {
  return surface("sq-rules", 38 / U, 28 / U, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.wood2);
    rect(ctx, 1, 1, W - 2, H - 2, C.grey6);
    drawSignText(ctx, "HÁZIREND", 2, 5, C.ink2);
    rect(ctx, 4, 12, 28, 1, C.grey3);
    rect(ctx, 4, 14, 22, 1, C.grey3);
    drawPixelText(ctx, "22:00", 3, 18, C.red3);
    // the stamp of the general meeting
    for (let a = 0; a < 14; a++)
      rect(ctx, Math.round(28 + Math.cos(a / 2.2) * 3), Math.round(21 + Math.sin(a / 2.2) * 3), 1, 1, C.blue2);
  });
}

/** A street name plate. */
export function plateTexture(text: string) {
  return surface(`sq-plate-${text}`, (textWidth(text) + 8) / U, 13 / U, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey6);
    rect(ctx, 1, 1, W - 2, H - 2, C.red2);
    drawPixelText(ctx, text, 4, 5, C.grey6);
  });
}

/** The café's chalkboard. */
export function chalkboardTexture() {
  return surface("sq-chalk", 25 / U, 30 / U, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.wood5);
    rect(ctx, 2, 2, W - 4, H - 4, C.ink2);
    drawSignText(ctx, "KÁVÉ", 4, 5, C.grey6);
    drawPixelText(ctx, "350", 7, 12, C.grey4);
    drawPixelText(ctx, "TEA", 7, 19, C.blue4);
  });
}

/** Louvred window of the yellow house across the square. */
export function louvreTexture() {
  return surface("sq-louvre", 1, 1.2, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey5);
    rect(ctx, 2, 2, W - 4, H - 4, C.wood1);
    for (let y = 4; y < H - 3; y += 3) rect(ctx, 3, y, W - 6, 1, C.wood3);
    rect(ctx, W / 2 - 1, 2, 2, H - 4, C.grey5);
  });
}

/** Dim facades of the houses further back, for the roofscape. */
export function farHouseTexture(tone: Plaster, night: boolean, seed: number) {
  return surface(`sq-far-${tone}-${night}-${seed}`, 4, 6, true, (ctx, W, H) => {
    const r = rng(seed);
    const [base, , dark] = PLASTER[tone];
    rect(ctx, 0, 0, W, H, dark);
    speckle(ctx, W, H, r, [base], 0.1);
    rect(ctx, 0, 0, W, 3, base);
    for (let y = 10; y < H - 12; y += 26) {
      for (let x = 6; x < W - 8; x += 20) {
        const lit = night && r() < 0.18;
        rect(ctx, x - 1, y - 1, 11, 16, base);
        rect(ctx, x, y, 9, 14, lit ? C.brass1 : C.ink3);
        rect(ctx, x + 4, y, 1, 14, base);
        if (!lit) rect(ctx, x + 1, y + 2, 2, 4, C.blue1);
      }
    }
  });
}
