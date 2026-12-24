/**
 * Procedural textures of the Shibuya crossing: wet paving, the painted
 * scramble, shopfronts, Japanese lettering, the sky and the big screen.
 * OWNER: lane C4.
 */
import * as THREE from "three";
import { C } from "../engine/palette";
import { cached, line, makeCanvas, rect, rng, speckle, toTexture } from "../engine/textures";
import { drawSignText, signTextWidth } from "./signs";

type Ctx = CanvasRenderingContext2D;

/** Texels per world unit, as everywhere. */
const U = 16;

// ---------------------------------------------------------------------------
// Japanese lettering: katakana seven texels square, kanji nine
// ---------------------------------------------------------------------------

const GLYPHS: Record<string, string> = {
  ラ: ".#####./......./#######/......#/.....#./...##../.##....",
  ー: "......./......./......./#######/......./......./.......",
  メ: ".....#./.....#./.##.#../...##../...#.#./..#..../##.....",
  ン: "##...../..#...#/......#/.....#./....#../..##.../##.....",
  カ: "..#..../..#..../######./..#..#./..#..#./.#...#./#..##..",
  オ: "....#../....#../#######/...##../..#.#../.#..#../#..##..",
  ケ: ".#...../.######/#...#../....#../....#../...#.../..#....",
  パ: ".....##/.....##/..#..../..#..#./.#...#./.#....#/#.....#",
  チ: "....##./..##.../...#.../#######/...#.../..#..../.#.....",
  コ: "######./.....#./.....#./.....#./.....#./######./.......",
  ビ: "#....##/#...#.#/#..#.../###..../#....../#....../.#####.",
  ル: "..#.#../..#.#../..#.#../..#.#../.#..#.#/.#..##./#...#..",
  ハ: "......./..#.#../..#..#./.#...#./.#....#/#.....#/.......",
  セ: ".#...../.#.####/####..#/.#...#./.#...../.#...../..#####",
  タ: "..#..../.#####./#....#./.#..#../..##.../...#.../.##....",
  古: "....#..../....#..../#########/....#..../....#..../..#####../..#...#../..#...#../..#####..",
  本: "....#..../....#..../#########/...###.../..#.#.#../.#..#..#./#.#####.#/....#..../....#....",
  和: "...#...../.###...../..#..####/#####...#/..#..#..#/.###.#..#/#.#..#..#/..#..####/..#......",
  紙: "..#....#./.#...##../#.#.#..../###.#..../.#..#####/#...#..#./###.#..#./....##.#./#.#.#...#",
  交: "....#..../#########/..#...#../.#.....#./..#...#../...#.#.../....#..../..##.##../##.....##",
  番: ".....##../..###..../#########/..#.#.#../.#..#..#./#.#####.#/..#.#.#../..#####../..#####..",
  渋: "#....#.../.#...####/.....#.../#..#####./.#...#.../...#.#.#./.#.#...#./#.######./#........",
  谷: "..#...#../.#.....#./#...#...#/...#.#.../..#...#../.#.....#./#.#####.#/..#...#../..#####..",
  駅: "####.###./#.#..#.#./####.###./#.#..#.../####.##../#..#.##../#..#.#.#./#.##.#.#./#.#.#...#",
  電: "#########/....#..../#########/#.##.##.#/..##.##../.#######./.#..#..#./.#######./....#..##",
  話: ".#....##./###..#.../....#####/###...#../......#../###.#####/#.#.#...#/###.#...#/....#####",
  口: "........./.#######./.#.....#./.#.....#./.#.....#./.#.....#./.#######./.#.....#./.........",
  公: "..#...#../..#...#../.#.....#./#...#...#/....#..../...#...../..#..#.../.#....#../########.",
  酒: "#..######/.#..#..#./...######/#..#.#..#/.#.#.#..#/...##.###/..##....#/.#.######/#..#....#",
  薬: "..#...#../#########/..#.#.#../#..###..#/.#.#.#.#./..#####../#########/..#.#.#../.#..#..#.",
  く: "....##./...#.../..#..../.#...../..#..../...#.../....##.",
  す: "....#../#######/....#../..###../..#.#../..###../....#../...#...",
  り: ".#...#./.#...#./.#...#./.#...#./.....#./....#../..##...",
  街: "..#.#.###/.#..#..../#..###.../..#.#.###/.#.###.#./##..#..#./.#.###.#./.#..#..#./.#.....##",
};

const size = (c: string) => (GLYPHS[c] ? GLYPHS[c].indexOf("/") : signTextWidth(c));

export function jpWidth(text: string) {
  return [...text].reduce((sum, c) => sum + size(c) + 1, -1);
}

/** Draws kana, kanji and Latin capitals on one baseline; `y` is the top of a kanji. */
export function drawJp(ctx: Ctx, text: string, x: number, y: number, color: string, sy = 1) {
  for (const c of text) {
    const g = GLYPHS[c];
    if (!g) drawSignText(ctx, c, x, y + 2 * sy, color);
    else {
      const rows = g.split("/");
      const off = rows.length < 9 ? sy : 0;
      for (const [dy, row] of rows.entries())
        for (const [dx, on] of [...row].entries()) if (on === "#") rect(ctx, x + dx, y + off + dy * sy, 1, sy, color);
    }
    x += size(c) + 1;
  }
}

/** A horizontal board with lettering and a one-texel frame. */
export function board(text: string, fg: string, bg: string, edge: string = C.ink1, pad = 3) {
  return cached(`tky-board-${text}-${fg}-${bg}-${pad}`, () => {
    const W = jpWidth(text) + pad * 2;
    const H = 13;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, edge);
    rect(ctx, 1, 1, W - 2, H - 2, bg);
    drawJp(ctx, text, pad, 2, fg);
    return toTexture(canvas, false);
  });
}

/** A vertical blade sign: the characters stacked. */
export function blade(text: string, fg: string, bg: string, edge: string, sy = 1) {
  return cached(`tky-blade-${text}-${fg}-${bg}-${sy}`, () => {
    const chars = [...text];
    const W = 15;
    const step = 9 * sy + 3;
    const H = chars.length * step + 4;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, edge);
    rect(ctx, 1, 1, W - 2, H - 2, bg);
    for (const [i, c] of chars.entries()) drawJp(ctx, c, Math.floor((W - size(c)) / 2), 3 + i * step, fg, sy);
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

/** The scramble, painted in one piece, with the signs lying in the wet. */
export const CROSSING = { x0: -11.6, x1: 11.6, z0: -11, z1: -1.8 } as const;

export function crossing() {
  return cached("tky-crossing", () => {
    const W = Math.round((CROSSING.x1 - CROSSING.x0) * U);
    const H = Math.round((CROSSING.z1 - CROSSING.z0) * U);
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(304);
    rect(ctx, 0, 0, W, H, C.ink3);
    speckle(ctx, W, H, r, [C.ink2, C.ink4], 0.12);

    // the colours of the signs across the street, broken by the ripples
    const streaks: [number, number, string, string][] = [
      [40, 44, C.brass0, C.wood5],
      [106, 30, C.wood3, C.brass1],
      [176, 60, C.blue1, C.blue2],
      [268, 30, C.ink5, C.grey1],
      [322, 36, C.dusk0, C.red2],
    ];
    for (const [sx, sw, dim, hot] of streaks)
      for (let i = 0; i < sw * 3; i++) {
        const depth = r() * r();
        const x = sx + Math.floor((r() - 0.5) * sw);
        const y = Math.floor(depth * (H - 12));
        rect(ctx, x, y, 1 + Math.floor(r() * 2), 2 + Math.floor(r() * 7), depth < 0.25 && r() < 0.4 ? hot : dim);
      }

    // zebra bars lie across the way people walk
    const walk = (ax: number, ay: number, bx: number, by: number, half: number) => {
      const len = Math.hypot(bx - ax, by - ay);
      const ux = (bx - ax) / len;
      const uy = (by - ay) / len;
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const s = (x - ax) * ux + (y - ay) * uy;
          const t = Math.abs((x - ax) * -uy + (y - ay) * ux);
          if (s < 0 || s > len || t > half || s % 15 >= 8) continue;
          const wear = r();
          rect(ctx, x, y, 1, 1, wear < 0.05 ? C.grey2 : wear < 0.3 ? C.grey3 : C.grey4);
        }
    };
    const l = 22;
    const rr = W - 22;
    const top = 18;
    const bot = H - 18;
    // the diagonals first, so the four sides lie over their ends
    walk(46, top + 16, rr - 26, bot - 16, 13);
    walk(rr - 26, top + 16, 46, bot - 16, 13);
    walk(46, top, rr - 24, top, 15);
    walk(46, bot, rr - 24, bot, 15);
    walk(l, 34, l, H - 34, 17);
    walk(rr, 34, rr, H - 34, 17);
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

/** The glass corner building across the crossing: a grid of panes, a café low down. */
export function glassFront() {
  return front("glass", 6.5, 12, (ctx, W, H, r) => {
    rect(ctx, 0, 0, W, H, C.ink2);
    for (let y = 2; y < H - 40; y += 11)
      for (let x = 1; x < W - 3; x += 9) {
        const t = r();
        rect(ctx, x, y, 8, 10, t < 0.1 ? C.brass1 : t < 0.18 ? C.blue3 : t < 0.55 ? C.blue1 : C.blue0);
        rect(ctx, x, y, 8, 1, C.blue2);
      }
    // the café floor, warm, with people at the window looking down
    rect(ctx, 0, H - 40, W, 40, C.brass2);
    rect(ctx, 0, H - 40, W, 3, C.grey5);
    rect(ctx, 0, H - 30, W, 6, C.brass3);
    for (let x = 5; x < W - 10; x += 14) figure(ctx, x, H - 21, x % 3 ? C.wood1 : C.ink3);
    rect(ctx, 0, H - 10, W, 10, C.wood2);
    for (let x = 0; x < W; x += 13) rect(ctx, x, H - 40, 2, 40, C.ink3);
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

/** White tile and slot windows round the cylinder; "109" in red at the top. */
export function cylinder() {
  return cached("tky-cylinder", () => {
    const W = 320;
    const H = 152;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.grey5);
    for (let x = 0; x < W; x += 10) rect(ctx, x, 0, 1, H, C.grey4);
    for (let y = 0; y < H; y += 8) rect(ctx, 0, y, W, 1, C.grey4);
    rect(ctx, 0, 27, W, 2, C.grey2);
    const mid = W / 2;
    // the numerals, three strokes thick
    const digits = [
      "..#../.##../..#../..#../..#../..#../.###.",
      ".###./#...#/#...#/#...#/#...#/#...#/.###.",
      ".###./#...#/#...#/.####/....#/...#./.##..",
    ];
    for (const [i, d] of digits.entries())
      for (const [y, row] of d.split("/").entries())
        for (const [x, on] of [...row].entries())
          if (on === "#") rect(ctx, mid - 27 + i * 19 + x * 3, 4 + y * 3, 3, 3, C.red4);
    // the hoarding hung on the face of it
    rect(ctx, mid - 26, 36, 52, 62, C.dusk0);
    rect(ctx, mid - 26, 36, 52, 2, C.neonPinkLt);
    rect(ctx, mid - 14, 42, 28, 36, C.wood1);
    rect(ctx, mid - 9, 48, 19, 25, C.skin0);
    rect(ctx, mid - 6, 56, 4, 2, C.ink2);
    rect(ctx, mid + 4, 56, 4, 2, C.ink2);
    rect(ctx, mid - 3, 67, 8, 2, C.red4);
    rect(ctx, mid - 26, 80, 52, 16, C.light);
    ctx.save();
    ctx.scale(2, 2);
    drawSignText(ctx, "SUMMER", Math.round((mid - signTextWidth("SUMMER")) / 2), 42, C.red3);
    ctx.restore();
    for (const y of [108, 122, 136]) {
      rect(ctx, mid - 22, y, 44, 5, C.ink3);
      rect(ctx, mid - 22, y + 4, 44, 1, C.brass2);
    }
    return toTexture(canvas, false);
  });
}

/** A hoarding on a rooftop: a glass of beer, a face, or a bottle of tea. */
export function hoarding(kind: "beer" | "face" | "drug") {
  return cached(`tky-hoard-${kind}`, () => {
    const W = 72;
    const H = 40;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.ink1);
    if (kind === "beer") {
      rect(ctx, 1, 1, W - 2, H - 2, C.blue2);
      rect(ctx, 8, 10, 16, 25, C.brass3);
      rect(ctx, 7, 6, 18, 6, C.light);
      rect(ctx, 24, 15, 5, 11, C.blue5);
      rect(ctx, 24, 18, 2, 5, C.blue2);
      ctx.save();
      ctx.scale(3, 3);
      drawJp(ctx, "酒", 13, 2, C.light);
      ctx.restore();
    } else if (kind === "face") {
      rect(ctx, 1, 1, W - 2, H - 2, C.grey6);
      rect(ctx, 8, 2, 26, 37, C.wood1);
      rect(ctx, 12, 9, 18, 24, C.skin0);
      rect(ctx, 15, 18, 4, 2, C.ink2);
      rect(ctx, 24, 18, 4, 2, C.ink2);
      rect(ctx, 18, 28, 7, 2, C.red4);
      rect(ctx, 40, 10, 26, 3, C.ink4);
      rect(ctx, 40, 17, 20, 2, C.grey3);
      rect(ctx, 40, 24, 24, 7, C.neonPink);
    } else {
      rect(ctx, 1, 1, W - 2, H - 2, C.red3);
      rect(ctx, 4, 5, W - 8, 30, C.red4);
      ctx.save();
      // "kusuri" in kana: the kanji for it turns to a blot this far off
      ctx.translate(2, 6);
      ctx.scale(3, 3);
      drawJp(ctx, "くすり", 0, 0, C.light);
      ctx.restore();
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

export const SCREEN = { w: 84, h: 50 } as const;

/** What the screen shows at second `t`: the weather, the holiday rush, an advert. */
export function paintScreen(ctx: Ctx, t: number) {
  const { w: W, h: H } = SCREEN;
  const scene = Math.floor(t / 5) % 3;
  if (scene === 0) {
    // tonight's weather
    rect(ctx, 0, 0, W, H, C.blue1);
    for (let i = 0; i < 9; i++) {
      const x = 6 + ((i * 11) % 34);
      const y = 22 + ((Math.floor(t * 12) + i * 5) % 18);
      rect(ctx, x, y, 1, 3, C.blue4);
    }
    rect(ctx, 9, 12, 28, 9, C.grey5);
    rect(ctx, 14, 7, 14, 6, C.grey5);
    drawJp(ctx, "31", 51, 8, C.light, 3);
    rect(ctx, 72, 8, 3, 3, C.light);
    rect(ctx, 73, 9, 1, 1, C.blue1);
    rect(ctx, 49, 30, 28, 2, C.brass3);
  } else if (scene === 1) {
    // everyone going home to their dead: cars nose to tail up the motorway
    rect(ctx, 0, 0, W, H, C.green2);
    rect(ctx, 0, 14, W, 26, C.grey1);
    for (let x = 0; x < W; x += 9) rect(ctx, x, 26, 5, 1, C.grey5);
    const creep = Math.floor(t * 2) % 11;
    for (let x = -11; x < W; x += 11)
      for (const [y, c] of [
        [17, C.red5],
        [30, C.light],
      ] as const) {
        const px = y < 26 ? x + creep : x - creep;
        rect(ctx, px, y, 8, 5, [C.grey5, C.blue3, C.grey6][Math.abs(x) % 3]!);
        rect(ctx, px + (y < 26 ? 0 : 7), y + 1, 1, 3, c);
      }
    for (let i = 0; i < 5; i++) {
      rect(ctx, 6 + i * 17, 4, 5, 6, C.red4);
      rect(ctx, 7 + i * 17, 5, 3, 3, C.brass3);
    }
  } else {
    // a cold drink, somebody very pleased with it
    rect(ctx, 0, 0, W, H, C.neonTeal);
    rect(ctx, 8, 6, 30, 36, C.wood1);
    rect(ctx, 13, 12, 21, 26, C.skin0);
    rect(ctx, 16, 21, 5, 2, C.ink2);
    rect(ctx, 27, 21, 5, 2, C.ink2);
    rect(ctx, 19, 31, 10, 2, C.red4);
    rect(ctx, 52, 8, 14, 32, C.light);
    rect(ctx, 55, 4, 8, 5, C.blue2);
    rect(ctx, 52, 19, 14, 9, C.green4);
  }
  // the ticker
  rect(ctx, 0, H - 20, W, 20, C.ink1);
  const news = "ラーメン ・ 渋谷駅 ・ カラオケ ・ ";
  const run = jpWidth(news) + 4;
  const off = Math.floor(t * 14) % run;
  ctx.save();
  ctx.scale(2, 2);
  for (const x of [-off, run - off, 2 * run - off]) drawJp(ctx, news, x, H / 2 - 9.5, C.brass3);
  ctx.restore();
}

/** A fresh canvas texture the set can repaint. */
export function screenCanvas() {
  const { canvas, ctx } = makeCanvas(SCREEN.w, SCREEN.h);
  paintScreen(ctx, 0);
  const tex = toTexture(canvas, false) as THREE.CanvasTexture;
  return { ctx, tex };
}
