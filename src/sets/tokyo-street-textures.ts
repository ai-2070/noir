/**
 * Procedural textures of the Shibuya crossing: wet paving, the painted
 * scramble, shopfronts, Japanese lettering, the sky and the big screen.
 * OWNER: lane C4.
 */
import * as THREE from "three";
import { C } from "../engine/palette";
import { cached, line, makeCanvas, rect, rng, speckle, toTexture } from "../engine/textures";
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

/** The junction, painted in one piece, with the signs lying in the wet. */
export const CROSSING = { x0: -18.4, x1: 13.6, z0: -10, z1: -1.8 } as const;

/**
 * Four crossings and one diagonal, as it is on the ground: the diagonal runs from
 * the dog's square to the foot of the glass building, wider than the rest and
 * edged with a solid line. The asphalt at the corners is coated red.
 */
export function crossing() {
  return cached("tky-crossing", () => {
    const px = (x: number) => Math.round((x - CROSSING.x0) * U);
    const py = (z: number) => Math.round((z - CROSSING.z0) * U);
    const W = px(CROSSING.x1);
    const H = py(CROSSING.z1);
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(304);
    rect(ctx, 0, 0, W, H, C.ink3);
    speckle(ctx, W, H, r, [C.ink2, C.ink4], 0.12);

    // the red coat, worn through where the wheels go
    const coat = (x0: number, x1: number, z0: number, z1: number, slant: number) => {
      for (let y = py(z0); y < py(z1); y++)
        for (let x = px(x0) + Math.round((y - py(z0)) * slant); x < px(x1); x++)
          if (r() > 0.09) rect(ctx, x, y, 1, 1, r() < 0.12 ? C.red2 : C.red1);
    };
    coat(-10.6, 1.2, -3.9, -1.8, 0.2);
    coat(-15.6, -6.2, -10, -7.9, 0);
    coat(5.2, 11, -10, -7.4, 0.5);

    // the colours of the signs across the street, broken by the ripples
    const streaks: [number, number, string, string][] = [
      [-17.2, 44, C.grey1, C.grey3],
      [-11.7, 46, C.wood3, C.wood5],
      [-7.4, 40, C.blue1, C.brass1],
      [-2.8, 26, C.red2, C.red4],
      [3, 96, C.blue1, C.blue3],
      [11.8, 44, C.dusk0, C.blue3],
    ];
    for (const [sx, sw, dim, hot] of streaks)
      for (let i = 0; i < sw * 4; i++) {
        const depth = r() * r();
        const x = px(sx) + Math.floor((r() - 0.5) * sw);
        const y = Math.floor(depth * (H - 12));
        rect(ctx, x, y, 1 + Math.floor(r() * 2), 2 + Math.floor(r() * 7), depth < 0.3 && r() < 0.4 ? hot : dim);
      }

    // bars lie across the way people walk
    const walk = (ax: number, ay: number, bx: number, by: number, half: number, edged = false) => {
      const len = Math.hypot(bx - ax, by - ay);
      const ux = (bx - ax) / len;
      const uy = (by - ay) / len;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const s = (x - ax) * ux + (y - ay) * uy;
          const t = Math.abs((x - ax) * -uy + (y - ay) * ux);
          if (t > half + (edged ? 5 : 0) || (!edged && (s < 0 || s > len))) continue;
          const line = edged && t > half + 2;
          if (!line && (t > half || ((s % 13) + 13) % 13 >= 7)) continue;
          const wear = r();
          rect(ctx, x, y, 1, 1, wear < 0.06 ? C.grey2 : wear < 0.3 ? C.grey3 : C.grey4);
        }
    };
    walk(px(-17), py(-9.9), px(-17), py(-1.9), 19);
    walk(px(12.3), py(-9.9), px(12.3), py(-1.9), 17);
    walk(px(-15.3), py(-2.9), px(-10.8), py(-2.9), 14);
    walk(px(5.4), py(-1.8), px(-1.6), py(-10), 30, true);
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
    const H = Math.round(d * U);
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(seed);
    rect(ctx, 0, 0, W, H, "#000000");
    for (let i = 0; i < W * d * 1.5; i++) {
      const at = r();
      const y = Math.floor(at * H);
      if (r() < at * 0.85) continue;
      const v = Math.round(255 * (1 - at * 0.75) * (0.55 + r() * 0.45));
      rect(ctx, Math.floor(r() * W), y, 1 + Math.floor(r() * 3), 2 + Math.floor(r() * 6), `rgb(${v},${v},${v})`);
    }
    return toTexture(canvas, false);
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

/** A strip of bars by itself: `w` x `d` units, walked along x. */
export function zebra(w: number, d: number) {
  return cached(`tky-zebra-${w}-${d}`, () => {
    const W = Math.round(w * U);
    const H = Math.round(d * U);
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(305);
    rect(ctx, 0, 0, W, H, C.ink3);
    speckle(ctx, W, H, r, [C.ink2, C.ink4], 0.12);
    for (let x = 3; x < W - 4; x += 13) {
      rect(ctx, x, 1, 7, H - 2, C.grey4);
      speckle(ctx, W, 1, r, [C.grey3], 0.1);
    }
    return toTexture(canvas, false);
  });
}

// ---------------------------------------------------------------------------
// Shopfronts: canvas row 0 is the top of the wall
// ---------------------------------------------------------------------------

function front(key: string, wu: number, hu: number, paint: (ctx: Ctx, W: number, H: number, r: () => number) => void) {
  return cached(`tky-front-${key}`, () => {
    const W = Math.round(wu * U);
    const H = Math.round(hu * U);
    const { canvas, ctx } = makeCanvas(W, H);
    paint(ctx, W, H, rng(key.length * 97 + W));
    return toTexture(canvas, false);
  });
}

/** A lit window with a frame; a dark one shows the sky. */
function pane(ctx: Ctx, x: number, y: number, w: number, h: number, c: string, frame: string = C.ink1) {
  rect(ctx, x, y, w, h, frame);
  rect(ctx, x + 1, y + 1, w - 2, h - 2, c);
}

/** Somebody's head and shoulders against a lit window. */
function figure(ctx: Ctx, x: number, y: number, c: string) {
  rect(ctx, x + 2, y, 4, 4, c);
  rect(ctx, x, y + 4, 8, 7, c);
}

export function ramenFront() {
  return front("ramen", 5, 4.6, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.wood1);
    for (let x = 0; x < W; x += 5) rect(ctx, x, 0, 1, H, C.wood0);
    // karaoke rooms upstairs
    for (let i = 0; i < 3; i++) {
      pane(ctx, 4 + i * 25, 3, 22, 17, [C.dusk0, C.ink4, C.blue2][i]!);
      rect(ctx, 14 + i * 25, 4, 1, 15, C.ink1);
    }
    rect(ctx, 0, 22, W, 2, C.grey1);
    // the counter window, hot light and backs on stools
    pane(ctx, 3, 36, W - 6, H - 36, C.brass2, C.wood0);
    rect(ctx, 4, 37, W - 8, 8, C.brass3);
    for (let x = 8; x < W - 14; x += 17) figure(ctx, x, H - 25, C.ink3);
    rect(ctx, 4, H - 14, W - 8, 3, C.wood4);
    for (let x = 12; x < W - 10; x += 17) rect(ctx, x, H - 11, 2, 11, C.ink2);
  });
}

export function bookFront() {
  return front("books", 5.5, 4.6, (ctx, W, H, r) => {
    rect(ctx, 0, 0, W, H, C.wood3);
    for (let y = 0; y < H; y += 4) rect(ctx, 0, y, W, 1, C.wood2);
    for (let i = 0; i < 3; i++) {
      pane(ctx, 6 + i * 27, 4, 24, 16, i === 1 ? C.brass1 : C.ink3);
      for (let x = 10 + i * 27; x < 28 + i * 27; x += 4) rect(ctx, x, 5, 1, 14, C.wood1);
    }
    rect(ctx, 0, 22, W, 2, C.wood1);
    // shelves to the ceiling behind the open front
    pane(ctx, 4, 34, W - 8, H - 34, C.wood1, C.wood0);
    const spines = [C.red2, C.green2, C.blue1, C.brass1, C.wood5, C.grey4, C.grey2];
    for (let y = 37; y < H - 6; y += 9) {
      for (let x = 6; x < W - 7;) {
        const w = 1 + Math.floor(r() * 3);
        const h = 5 + Math.floor(r() * 3);
        rect(ctx, x, y + 7 - h, w, h, spines[Math.floor(r() * spines.length)]!);
        x += w + (r() < 0.15 ? 2 : 0);
      }
      rect(ctx, 5, y + 7, W - 10, 1, C.wood4);
    }
    // the doorway in the middle, a lamp deep inside
    rect(ctx, W / 2 - 9, 37, 18, H - 37, C.ink2);
    rect(ctx, W / 2 - 3, 41, 6, 4, C.brass3);
    rect(ctx, W / 2 - 6, 45, 12, 1, C.brass1);
  });
}

export function paperFront() {
  return front("paper", 4.5, 4.6, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.wood5);
    for (let x = 0; x < W; x += 6) rect(ctx, x, 0, 1, 24, C.wood3);
    // upstairs: paper screens with a light behind them
    pane(ctx, 5, 3, 28, 18, C.grey5, C.wood2);
    pane(ctx, 39, 3, 28, 18, C.grey4, C.wood2);
    for (const x of [14, 23, 48, 57]) rect(ctx, x, 4, 1, 16, C.wood3);
    rect(ctx, 5, 12, 62, 1, C.wood3);
    rect(ctx, 0, 22, W, 2, C.wood2);
    // the shop window: rolls of paper stood on end, sheets hung to show the fibre
    pane(ctx, 3, 34, W - 6, H - 34, C.wood7, C.wood2);
    const tones = [C.grey6, C.light, C.grey5, C.skin1, C.blue5];
    for (let i = 0; i < 5; i++) {
      rect(ctx, 7 + i * 8, 38, 6, 13, tones[i]!);
      rect(ctx, 7 + i * 8, 38, 1, 13, C.grey3);
    }
    for (let i = 0; i < 6; i++) {
      rect(ctx, 8 + i * 7, H - 16 - (i % 3), 5, 16, tones[(i + 2) % 5]!);
      rect(ctx, 9 + i * 7, H - 17 - (i % 3), 3, 1, C.red3);
    }
    rect(ctx, 4, 54, 46, 2, C.wood3);
    // the sliding door
    pane(ctx, W - 21, 36, 17, H - 36, C.skin0, C.wood2);
    for (let y = 44; y < H; y += 9) rect(ctx, W - 20, y, 15, 1, C.wood4);
    rect(ctx, W - 13, 37, 1, H - 37, C.wood4);
  });
}

export function pachinkoFront() {
  return front("pachinko", 11, 5.2, (ctx, W, H, r) => {
    rect(ctx, 0, 0, W, H, C.grey1);
    for (let x = 0; x < W; x += 22) rect(ctx, x, 0, 2, H, C.grey3);
    // bands of bulbs
    for (const y of [2, 24, 38]) {
      rect(ctx, 0, y, W, 5, C.red2);
      for (let x = 2; x < W; x += 4) rect(ctx, x, y + 2, 2, 2, x % 8 === 2 ? C.brass3 : C.neonPinkLt);
    }
    for (let x = 6; x < W - 20; x += 22)
      pane(ctx, x, 9, 17, 13, [C.neonTeal, C.brass3, C.neonPink, C.blue5][((x / 22) % 4) | 0]!);
    // glass doors and the rows of machines under strip light
    pane(ctx, 3, 46, W - 6, H - 46, C.blue5);
    for (let x = 6; x < W - 8; x += 12) {
      rect(ctx, x, 52, 9, H - 52, C.grey2);
      rect(ctx, x + 1, 55, 7, 8, [C.neonPink, C.brass3, C.neonTeal][Math.floor(r() * 3)]!);
      rect(ctx, x + 3, 57, 3, 3, C.light);
      rect(ctx, x + 2, 66, 5, 3, C.ink3);
    }
    rect(ctx, 3, 46, W - 6, 3, C.light);
  });
}

/** The podium under the round tower: glass doors and tall posters. */
export function podiumFront() {
  return front("podium", 10.5, 4.6, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey3);
    rect(ctx, 0, 0, W, 3, C.grey5);
    for (let i = 0; i < 5; i++) {
      const x = 5 + i * 33;
      pane(ctx, x, 8, 28, 24, [C.dusk0, C.red2, C.blue2, C.neonPink, C.ink4][i]!, C.grey5);
      // a face on a poster: hair, cheek, mouth
      rect(ctx, x + 8, 12, 12, 13, i % 2 ? C.wood1 : C.brass1);
      rect(ctx, x + 10, 14, 8, 10, C.skin0);
      rect(ctx, x + 11, 17, 2, 1, C.ink2);
      rect(ctx, x + 15, 17, 2, 1, C.ink2);
      rect(ctx, x + 12, 21, 4, 1, C.red4);
      rect(ctx, x + 6, 25, 16, 6, C.grey5);
      rect(ctx, 0, 35, W, 2, C.grey5);
    }
    pane(ctx, 2, 38, W - 4, H - 38, C.skin1);
    for (let x = 14; x < W - 6; x += 14) rect(ctx, x, 39, 1, H - 39, C.grey2);
    for (let x = 6; x < W - 16; x += 23) figure(ctx, x, H - 22, x % 2 ? C.dusk0 : C.ink4);
  });
}

/**
 * The bowed glass corner: `w` along the curve, `h` up. Two warm floors at the
 * foot, a dark curtain wall with a frame for the screen, white light at the top.
 */
export function glassFront(w: number, h: number) {
  return front("glass", w, h, (ctx, W, H, r) => {
    rect(ctx, 0, 0, W, H, C.ink2);
    for (let y = 14; y < H - 44; y += 8)
      for (let x = 1; x < W - 3; x += 7) {
        const t = r();
        rect(ctx, x, y, 6, 7, t < 0.05 ? C.brass1 : t < 0.12 ? C.blue2 : t < 0.5 ? C.blue0 : C.ink4);
        rect(ctx, x, y, 6, 1, C.blue1);
      }
    // an open steel crown with the night showing through, lit from inside
    rect(ctx, 0, 0, W, 14, C.ink3);
    for (let x = 1; x < W; x += 7) rect(ctx, x, 1, 1, 12, C.blue3);
    for (const y of [1, 7, 13]) rect(ctx, 0, y, W, 1, C.blue4);
    // the advert over the screen
    rect(ctx, 22, 34, W - 44, 30, C.ink1);
    ctx.save();
    ctx.translate(Math.round(W / 2) - 36, 37);
    ctx.scale(2, 2);
    drawJp(ctx, "夏祭り", 0, 0, C.light);
    ctx.restore();
    // two floors of people looking down
    rect(ctx, 0, H - 44, W, 44, C.brass2);
    for (const y of [H - 44, H - 23]) {
      rect(ctx, 0, y, W, 3, C.grey5);
      rect(ctx, 0, y + 3, W, 4, C.brass3);
      for (let x = 5; x < W - 8; x += 9 + Math.floor(r() * 7)) figure(ctx, x, y + 11, r() < 0.5 ? C.wood1 : C.ink4);
    }
    for (let x = 0; x < W; x += 15) rect(ctx, x, H - 44, 2, 44, C.ink3);
  });
}

/** The round white corner over the paper shop: slit windows, one long hoarding. */
export function roundCorner(w: number, h: number) {
  return front("round", w, h, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey5);
    for (let y = 0; y < H; y += 8) rect(ctx, 0, y, W, 1, C.grey4);
    for (let y = 30; y < H - 6; y += 16) for (let x = 0; x < W; x += 20) rect(ctx, x, y, 15, 4, C.ink3);
    const mid = Math.round(W / 2);
    // its name, two texels to the dot
    rect(ctx, mid - 23, 4, 46, 17, C.grey6);
    ctx.save();
    ctx.scale(2, 2);
    drawSignText(ctx, "109-2", Math.round((mid - signTextWidth("109-2")) / 2), 4, C.red4);
    ctx.restore();
    // a blue hoarding with a bottle on it
    rect(ctx, mid - 14, 25, 28, H - 34, C.blue3);
    rect(ctx, mid - 14, 25, 28, 2, C.blue5);
    rect(ctx, mid - 6, 46, 12, 34, C.wood5);
    rect(ctx, mid - 3, 38, 6, 9, C.grey6);
    rect(ctx, mid - 6, 58, 12, 11, C.light);
    rect(ctx, mid - 3, 61, 6, 5, C.red4);
    for (const y of [88, 94]) rect(ctx, mid - 9, y, 18, 3, C.light);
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
    return toTexture(canvas, false);
  });
}

/** The mosaic by the station exit: white dogs on a rainbow between sun and moon. */
export function mosaic() {
  return front("mosaic", 5, 2.4, (ctx, W, H, r) => {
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

/** An office block further back: rows of windows, some still at work. */
export function block(seed: number, wu: number, hu: number, tone: "grey" | "tile" | "dark") {
  return front(`block-${seed}-${tone}`, wu, hu, (ctx, W, H, r) => {
    const [base, trim] = { grey: [C.grey1, C.grey2], tile: [C.wood3, C.wood4], dark: [C.ink4, C.ink5] }[tone];
    rect(ctx, 0, 0, W, H, base!);
    rect(ctx, 0, 0, W, 2, trim!);
    const wide = seed % 2 === 0;
    for (let y = 5; y < H - 8; y += 12) {
      const floorLit = r() < 0.3;
      for (let x = 3; x < W - 7; x += wide ? 12 : 8) {
        const t = r();
        const lit = floorLit ? t < 0.75 : t < 0.18;
        rect(ctx, x, y, wide ? 10 : 5, 7, lit ? (t < 0.05 ? C.blue5 : floorLit ? C.grey5 : C.brass2) : C.ink2);
        rect(ctx, x, y, wide ? 10 : 5, 1, C.ink1);
      }
      rect(ctx, 0, y + 9, W, 1, trim!);
    }
  });
}

/** White tile round the cylinder at the fork; "109" in red at the top, a tall lit hoarding. */
export function cylinder(w: number, h: number) {
  return front("cylinder", w, h, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey5);
    for (let x = 0; x < W; x += 10) rect(ctx, x, 0, 1, H, C.grey4);
    for (let y = 0; y < H; y += 8) rect(ctx, 0, y, W, 1, C.grey4);
    const mid = Math.round(W / 2);
    // the numerals, three strokes thick
    const digits = [
      "..#../.##../..#../..#../..#../..#../.###.",
      ".###./#...#/#...#/#...#/#...#/#...#/.###.",
      ".###./#...#/#...#/.####/....#/#...#./.##..",
    ];
    for (const [i, d] of digits.entries())
      for (const [y, row] of d.split("/").entries())
        for (const [x, on] of [...row].entries())
          if (on === "#") rect(ctx, mid - 26 + i * 18 + x * 3, 6 + y * 3, 3, 3, C.red4);
    rect(ctx, 0, 31, W, 2, C.grey2);
    // the hoarding down the face of it, white, with one dark dress on it
    const top = 40;
    rect(ctx, mid - 17, top, 34, 112, C.grey6);
    rect(ctx, mid - 7, top + 10, 14, 14, C.wood1);
    rect(ctx, mid - 4, top + 13, 8, 10, C.skin0);
    rect(ctx, mid - 8, top + 24, 16, 26, C.red3);
    rect(ctx, mid - 11, top + 46, 22, 14, C.red3);
    for (const x of [-6, 3]) rect(ctx, mid + x, top + 60, 3, 16, C.skin0);
    ctx.save();
    ctx.translate(mid - 11, top + 82);
    ctx.scale(2, 2);
    drawJp(ctx, "夏", 0, 0, C.red4);
    ctx.restore();
    for (let y = top + 122; y < H - 6; y += 14) rect(ctx, 0, y, W, 5, C.ink3);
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

export const SKY = { w: 96, h: 38, y0: -2 } as const;
const SKY_T = 8;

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
    for (const [y, c] of [
      [36, C.ink2],
      [24, C.ink3],
      [20, C.ink4],
      [17, C.ink5],
      [14, C.dusk0],
      [8, C.dusk1],
    ] as const)
      rect(ctx, 0, row(y), W, H - row(y), c);
    for (let i = 0; i < 260; i++) {
      const y = 12 + r() * 14;
      const c = y > 22 ? C.ink4 : y > 18 ? C.ink5 : y > 15 ? C.dusk0 : C.dusk1;
      const x = Math.floor(r() * W);
      const w = 14 + Math.floor(r() * 50);
      rect(ctx, x, row(y), w, 2, c);
      rect(ctx, x + 6, row(y) - 2, Math.max(4, w - 16), 2, c);
    }

    const tower = (x: number, w: number, top: number, body: string, lit: number) => {
      const x0 = col(x - w / 2);
      const ww = Math.round(w * SKY_T);
      rect(ctx, x0, row(top), ww, H - row(top), body);
      rect(ctx, x0, row(top), ww, 1, C.blue2);
      for (let y = row(top) + 3; y < H; y += 3)
        for (let px = x0 + 2; px < x0 + ww - 2; px += 3)
          if (r() < lit) rect(ctx, px, y, 1, 1, r() < 0.5 ? C.brass2 : r() < 0.6 ? C.grey5 : C.blue3);
    };
    // the far roofline
    for (let x = -47; x < 48; x += 2.5 + r() * 2) tower(x, 2 + r() * 2.5, 9 + r() * 4, C.ink4, 0.16);
    // the towers of Shinjuku
    BEACONS.length = 0;
    for (const [x, w, top] of [
      [7, 3.2, 16.5],
      [10.6, 2.6, 18],
      [13.8, 2.6, 18],
      [17.4, 3, 15.5],
      [-30, 3.4, 16],
      [-11, 2.4, 14],
    ] as const) {
      tower(x, w, top, C.ink3, 0.3);
      BEACONS.push([x, top + 0.2]);
    }
    // the Yoyogi telephone tower: stepped shoulders, a clock and a needle
    for (const [w, top] of [
      [3.6, 14],
      [2.6, 16.6],
      [1.8, 18.2],
      [1, 19.4],
    ] as const)
      tower(23, w, top, C.ink3, 0.2);
    line(ctx, col(23), row(19.4), col(23), row(21), C.grey2);
    rect(ctx, col(23) - 3, row(17.8), 6, 6, C.blue5);
    rect(ctx, col(23), row(17.8) + 1, 1, 3, C.ink2);
    rect(ctx, col(23), row(17.8) + 3, 3, 1, C.ink2);
    BEACONS.push([23, 21.1]);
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

/** A fresh canvas texture the set can repaint. */
export function screenCanvas() {
  const { canvas, ctx } = makeCanvas(SCREEN.w, SCREEN.h);
  paintScreen(ctx, 0);
  const tex = toTexture(canvas, false) as THREE.CanvasTexture;
  return { ctx, tex };
}
