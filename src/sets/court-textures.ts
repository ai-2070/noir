/** Procedural textures of the county court and the detective's kitchen. OWNER: lane C2. */
import * as THREE from "three";
import { C } from "../engine/palette";
import { drawPixelText } from "../engine/pixelFont";
import { cached, line, makeCanvas, rect, rng, speckle, toTexture, WALL_H, TPU } from "../engine/textures";

const WH = Math.round(WALL_H * TPU);

/** Herringbone oak parquet. 2u repeat. */
export function parquet() {
  return cached("ct-parquet", () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const tones = [C.wood3, C.wood3, C.wood4, C.wood3];
    const r = rng(307);
    const shade = Array.from({ length: 64 }, () => Math.floor(r() * tones.length));
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        // columns of 8, planks of 4 running diagonally, mirrored per column
        const col = Math.floor(x / 8);
        const u = col % 2 ? x % 8 : 7 - (x % 8);
        const v = (y + u) % 32;
        const plank = Math.floor(v / 4);
        const joint = v % 4 === 0 || x % 8 === 0;
        rect(ctx, x, y, 1, 1, joint ? C.wood2 : tones[shade[col * 8 + plank]]);
      }
    return toTexture(canvas);
  });
}

/** A typed hearing list pinned beside a door. */
export function hearingList() {
  return cached("ct-list", () => {
    const W = 30;
    const H = 38;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(317);
    rect(ctx, 0, 0, W, H, C.grey5);
    rect(ctx, 0, 0, W, 1, C.grey6);
    for (let i = 0; i < 7; i++) {
      rect(ctx, 3, 14 + i * 3, 4, 1, C.grey1);
      rect(ctx, 9, 14 + i * 3, 10 + Math.floor(r() * 9), 1, C.grey2);
    }
    rect(ctx, 14, 0, 2, 2, C.red4);
    return toTexture(canvas, false);
  });
}

/** April to November: the kitchen calendar, one page. */
export function kitchenCalendar() {
  return cached("ct-calendar", () => {
    const W = 26;
    const H = 30;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.grey5);
    rect(ctx, 0, 0, W, 11, C.red3);
    drawPixelText(ctx, "NOV", 7, 4, C.grey6);
    for (let d = 0; d < 30; d++) {
      const col = (d + 2) % 7;
      const row = Math.floor((d + 2) / 7);
      rect(ctx, 3 + col * 3, 14 + row * 3, 2, 1, col >= 5 ? C.red3 : C.grey2);
    }
    return toTexture(canvas, false);
  });
}

/** Unlit and slightly over-bright, so a window reads as the light source. */
export const daylight = (map: THREE.Texture) =>
  new THREE.MeshBasicMaterial({ map, color: new THREE.Color().setScalar(1.25) });

/**
 * A grey Pécs November through a tall window: overcast sky, the Mecsek with the
 * TV tower on its ridge, tiled roofs and a half-bare tree. Also used by day in
 * the police building.
 */
export function mecsekDay(seed: number, W = 40, spring = false) {
  return cached(`ct-mecsek-${seed}-${W}-${spring}`, () => {
    const H = 52;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(347 + seed);
    rect(ctx, 0, 0, W, H, C.blue5);
    rect(ctx, 0, 0, W, 6, C.blue4);
    for (let i = 0; i < 5; i++)
      rect(ctx, Math.floor(r() * (W - 10)), 4 + Math.floor(r() * 10), 9 + Math.floor(r() * 8), 2, C.grey6);
    // the ridge, rising toward one side
    const west = seed % 2 === 0;
    for (let x = 0; x < W; x++) {
      const t = west ? x / W : 1 - x / W;
      const y = Math.round(27 - 9 * t + Math.sin((x + seed) / 5) * 1.5);
      rect(ctx, x, y, 1, H - y, C.blue3);
      rect(ctx, x, y + 5, 1, H - y - 5, r() < 0.3 ? C.green4 : C.green3);
    }
    // the TV tower on the Misina
    if (west) {
      rect(ctx, W - 10, 6, 1, 16, C.blue2);
      rect(ctx, W - 12, 11, 5, 3, C.blue2);
      rect(ctx, W - 11, 10, 3, 1, C.blue2);
    }
    // roofs below, with chimneys
    let x = 0;
    while (x < W) {
      const w = 9 + Math.floor(r() * 8);
      const y = 34 + Math.floor(r() * 7);
      rect(ctx, x, y, w, 7, r() < 0.5 ? C.red3 : "#8c4b2a");
      rect(ctx, x, y, w, 1, C.red4);
      rect(ctx, x + 2, y - 3, 2, 3, C.grey2);
      rect(ctx, x, y + 7, w, H - y - 7, r() < 0.5 ? C.grey5 : C.wood7);
      for (let wx = x + 2; wx < x + w - 2; wx += 4) rect(ctx, wx, y + 10, 2, 4, C.blue1);
      x += w + 1;
    }
    // a plane tree, losing its leaves or just getting them
    const tx = west ? 6 : W - 7;
    line(ctx, tx, H, tx, 30, C.wood2);
    for (const [dx, dy] of [
      [-6, -7],
      [5, -9],
      [-3, -13],
      [7, -3],
      [-7, 1],
    ])
      line(ctx, tx, 36, tx + dx, 36 + dy, C.wood2);
    for (let i = 0; i < 46; i++)
      rect(
        ctx,
        tx - 8 + Math.floor(r() * 16),
        22 + Math.floor(r() * 17),
        2,
        1,
        r() < 0.5 ? (spring ? C.green5 : C.brass2) : spring ? C.green4 : "#a8603a",
      );
    return toTexture(canvas, false);
  });
}

// ---------------------------------------------------------------------------
// The 2005 extension of the courthouse: oak strips, white plaster, limestone
// ---------------------------------------------------------------------------

const OAK = [C.wood5, C.wood6, C.wood6, C.wood5, "#a8603a", C.wood6];
/** Height of the oak tower behind the bench, in units. */
export const TOWER_H = 5.5;
/** Top of the oak on the walls, in texels from the floor. */
const DADO = 46;

/** Upright strips of oak, each its own shade, from row y0 to y1. */
function oakStrips(ctx: CanvasRenderingContext2D, W: number, y0: number, y1: number, r: () => number) {
  for (let x = 0; x < W; x += 3) {
    let y = y0 - Math.floor(r() * 14);
    while (y < y1) {
      const h = 10 + Math.floor(r() * 16);
      const top = Math.max(y0, y);
      const end = Math.min(y1, y + h);
      if (end > top) {
        rect(ctx, x, top, 3, end - top, OAK[Math.floor(r() * OAK.length)]!);
        rect(ctx, x, end - 1, 3, 1, C.wood4);
        if (r() < 0.4) rect(ctx, x + 1, top + 2, 1, Math.max(1, Math.floor((end - top) * 0.4)), C.wood5);
      }
      y += h;
    }
    if (x % 9 === 0) rect(ctx, x, y0, 1, y1 - y0, C.wood4);
  }
}

/**
 * Walls of the large courtroom, 4u wide. "dado" is oak with white plaster over
 * it, "tower" oak from floor to ceiling, "side" the dado cut by the upright
 * grooves of perforated board.
 */
export function chamberWall(kind: "dado" | "tower" | "side") {
  return cached("ct-oak-" + kind, () => {
    const W = 64;
    // the tower is higher than the walls; its texture covers all of it
    const WH = Math.round((kind === "tower" ? TOWER_H : WALL_H) * TPU);
    const { canvas, ctx } = makeCanvas(W, WH);
    const r = rng(kind === "tower" ? 401 : kind === "side" ? 409 : 419);
    const top = kind === "tower" ? 0 : WH - DADO;
    rect(ctx, 0, 0, W, WH, C.grey5);
    if (top) speckle(ctx, W, top, r, [C.grey4], 0.008);
    oakStrips(ctx, W, top, WH, r);
    if (top) {
      rect(ctx, 0, top, W, 1, C.wood7);
      rect(ctx, 0, top + 1, W, 1, C.wood3);
    }
    if (kind === "side") {
      for (const x of [6, 27, 48]) {
        rect(ctx, x, top - 12, 6, 12, C.grey4);
        rect(ctx, x, top - 12, 1, 12, C.grey3);
        for (let y = top - 10; y < top - 1; y += 3) rect(ctx, x + 3, y, 1, 1, C.ink4);
        rect(ctx, x, top + 1, 6, DADO, C.wood3);
        rect(ctx, x, top + 1, 1, DADO, C.wood2);
        for (let y = top + 3; y < WH - 2; y += 2) for (const d of [2, 4]) rect(ctx, x + d, y, 1, 1, C.wood1);
      }
    }
    rect(ctx, 0, WH - 1, W, 1, C.wood3);
    return toTexture(canvas);
  });
}

/** Oak for rails, benches and doors: long quiet grain. 2u. */
export function oakGrain(tone: "pale") {
  return cached("ct-grain-" + tone, () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(431);
    rect(ctx, 0, 0, 32, 32, C.wood6);
    for (let i = 0; i < 34; i++)
      rect(ctx, Math.floor(r() * 32), Math.floor(r() * 32), 5 + Math.floor(r() * 9), 1, r() < 0.75 ? C.wood5 : C.wood7);
    return toTexture(canvas);
  });
}

/** Strip parquet running along the room, 4u: pale, scuffed toward the joints. */
export function oakFloor() {
  return cached("ct-floor", () => {
    const { canvas, ctx } = makeCanvas(64, 64);
    const r = rng(433);
    for (let y = 0; y < 64; y += 4) {
      let x = -Math.floor(r() * 20);
      while (x < 64) {
        const w = 14 + Math.floor(r() * 20);
        rect(ctx, x, y, w, 4, [C.wood6, C.wood5, C.wood6, C.wood5, C.wood6][Math.floor(r() * 5)]!);
        rect(ctx, x, y, 1, 4, C.wood4);
        x += w;
      }
      rect(ctx, 0, y, 64, 1, C.wood5);
    }
    return toTexture(canvas);
  });
}

/** The sheet of copper behind the arms: clouded amber, burnt red, one seam. 15 x 58. */
export function copperSheet() {
  return cached("ct-copper", () => {
    const W = 15;
    const H = 58;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(439);
    const tones = [C.red4, "#a8603a", "#c4793f", C.red5, "#dc9a5a", C.brass2];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const v =
          Math.sin(x * 0.5 + y * 0.16) + Math.sin(y * 0.34 - x * 0.22 + 2) + (y < 26 ? 0.9 : -0.6) + (r() - 0.5) * 0.7;
        rect(ctx, x, y, 1, 1, tones[Math.max(0, Math.min(5, Math.floor(v * 1.2 + 2.4)))]!);
      }
    rect(ctx, 0, 37, W, 1, C.red2);
    rect(ctx, 3, 36, 6, 1, C.brass3);
    rect(ctx, 0, H - 9, W, 9, C.red2);
    for (let i = 0; i < 24; i++) rect(ctx, Math.floor(r() * W), H - 11 + Math.floor(r() * 10), 2, 1, C.red3);
    return toTexture(canvas, false);
  });
}

/** The arms in dark bronze, the only ones in the room. 13 x 19. */
export function bronzeArms() {
  return cached("ct-bronze-arms", () => {
    const W = 13;
    const H = 19;
    const { canvas, ctx } = makeCanvas(W, H);
    // the crown and its leaning cross
    rect(ctx, 3, 3, 7, 3, C.wood0);
    rect(ctx, 4, 2, 5, 1, C.wood0);
    rect(ctx, 6, 0, 1, 2, C.wood0);
    rect(ctx, 5, 1, 3, 1, C.wood0);
    rect(ctx, 3, 4, 7, 1, C.brass1);
    // the shield: bars left, double cross right
    for (let y = 0; y < 12; y++) {
      const inset = y < 7 ? 0 : Math.floor((y - 6) ** 2 / 6);
      rect(ctx, 1 + inset, 7 + y, 11 - inset * 2, 1, C.wood0);
      if (y > 0 && y < 10 && y % 2) rect(ctx, 2 + inset, 7 + y, 4 - inset, 1, C.brass1);
    }
    rect(ctx, 8, 8, 1, 7, C.brass1);
    rect(ctx, 7, 9, 3, 1, C.brass1);
    rect(ctx, 7, 11, 3, 1, C.brass1);
    return toTexture(canvas, false);
  });
}

/** Sawn Istrian limestone in large slabs, the skin of the new block. 4u wide. */
export function limestoneWall() {
  return cached("ct-lime", () => {
    const W = 64;
    const { canvas, ctx } = makeCanvas(W, WH);
    const r = rng(443);
    const shades = [C.skin0, C.grey5, C.skin0, C.skin0];
    for (let row = 0, y = WH; y > 0; row++) {
      const h = row % 2 ? 15 : 22;
      y -= h;
      for (let i = -1; i < 2; i++) rect(ctx, i * 32 + (row % 2) * 12, y, 32, h, shades[(row * 5 + i + 3) % 4]!);
    }
    speckle(ctx, W, WH, r, [C.grey5, C.wood7], 0.05);
    for (let row = 0, y = WH; y > 0; row++) {
      const h = row % 2 ? 15 : 22;
      y -= h;
      rect(ctx, 0, y, W, 1, C.wood7);
      for (let i = 0; i < 2; i++) rect(ctx, i * 32 + (row % 2) * 12, y, 1, h, C.wood7);
    }
    return toTexture(canvas);
  });
}

/** The foyer's floor: the same stone, polished, in long slabs. 4u. */
export function limestoneFloor() {
  return cached("ct-lime-floor", () => {
    const { canvas, ctx } = makeCanvas(64, 64);
    const r = rng(449);
    for (let row = 0; row < 4; row++)
      for (let i = 0; i < 2; i++) {
        const x = i * 32 + (row % 2) * 16;
        for (const ox of [x, x - 64]) rect(ctx, ox, row * 16, 32, 16, (row * 3 + i) % 4 === 1 ? C.grey4 : C.grey5);
      }
    // veins and pits of the stone, a grey track where people walk
    for (let i = 0; i < 80; i++)
      rect(
        ctx,
        Math.floor(r() * 64),
        Math.floor(r() * 64),
        1 + Math.floor(r() * 4),
        1,
        r() < 0.3 ? C.wood7 : r() < 0.5 ? C.grey4 : C.skin0,
      );
    for (let row = 0; row < 4; row++) {
      rect(ctx, 0, row * 16, 64, 1, C.grey3);
      for (let i = 0; i < 2; i++) rect(ctx, (i * 32 + (row % 2) * 16) % 64, row * 16, 1, 16, C.grey3);
    }
    return toTexture(canvas);
  });
}

/** Plain plaster of the slit-window wall, yellow with the light of the ceiling. 4u. */
export function foyerPlaster() {
  return cached("ct-foyer", () => {
    const { canvas, ctx } = makeCanvas(64, WH);
    const r = rng(457);
    rect(ctx, 0, 0, 64, WH, C.skin0);
    speckle(ctx, 64, WH, r, [C.skin1], 0.03);
    return toTexture(canvas);
  });
}

/** Chalk outline of a man fallen on his side, head up. 30 x 52, clear ground. */
export function chalkMan() {
  return cached("ct-chalk", () => {
    const W = 30;
    const H = 52;
    const inside = (x: number, y: number) => {
      const seg = (ax: number, ay: number, bx: number, by: number, w: number) => {
        const t = Math.max(
          0,
          Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)),
        );
        return Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t) < w;
      };
      return (
        Math.hypot(x - 14, y - 6) < 4.4 ||
        seg(14, 14, 15, 27, 5.4) ||
        seg(11, 13, 5, 10, 2.4) ||
        seg(5, 10, 3, 3, 2.2) ||
        seg(18, 14, 24, 19, 2.4) ||
        seg(24, 19, 26, 29, 2.2) ||
        seg(13, 29, 9, 39, 3) ||
        seg(9, 39, 12, 48, 2.6) ||
        seg(17, 29, 21, 38, 3) ||
        seg(21, 38, 20, 48, 2.6)
      );
    };
    const { canvas, ctx } = makeCanvas(W, H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (!inside(x, y) && (inside(x + 1, y) || inside(x - 1, y) || inside(x, y + 1) || inside(x, y - 1)))
          rect(ctx, x, y, 1, 1, C.grey6);
    return toTexture(canvas, false);
  });
}

/** What a slit window shows: grey sky, a strip of the office tower or of trees. 4 x 24. */
export function slitView(seed: number) {
  return cached("ct-slit-" + seed, () => {
    const { canvas, ctx } = makeCanvas(4, 24);
    rect(ctx, 0, 0, 4, 24, C.blue5);
    rect(ctx, 0, 9, 4, 15, C.blue4);
    if (seed % 2) for (let y = 6; y < 24; y += 5) rect(ctx, 0, y, 3, 3, C.blue2);
    else {
      rect(ctx, 0, 15, 4, 9, C.green3);
      rect(ctx, 1, 13, 2, 3, C.brass1);
    }
    return toTexture(canvas, false);
  });
}

// ---------------------------------------------------------------------------
// The kitchen in Uránváros
// ---------------------------------------------------------------------------

/** White tiles to the height of the cupboards, cream oil paint over them. 2u. */
export function kitchenWall(tiles: boolean) {
  return cached("ct-kitchen-" + tiles, () => {
    const { canvas, ctx } = makeCanvas(32, WH);
    const r = rng(461);
    rect(ctx, 0, 0, 32, WH, C.wood7);
    speckle(ctx, 32, WH, r, [C.skin0], 0.06);
    const top = WH - (tiles ? 48 : 26);
    if (tiles) {
      for (let y = top; y < WH; y += 4)
        for (let x = 0; x < 32; x += 4) {
          rect(ctx, x, y, 4, 4, C.grey4);
          rect(ctx, x, y, 3, 3, r() < 0.12 ? C.grey6 : C.grey5);
        }
      rect(ctx, 0, top - 1, 32, 1, C.wood4);
    } else {
      // oil paint to the elbow, a stripe where it ends
      rect(ctx, 0, top, 32, 26, C.wood6);
      speckle(ctx, 32, WH, r, [C.wood7], 0.03);
      rect(ctx, 0, top, 32, 1, C.wood4);
      rect(ctx, 0, WH - 3, 32, 3, C.wood3);
    }
    return toTexture(canvas);
  });
}

/** Printed lino: brown squares with an ochre ring in each. 2u. */
export function kitchenFloor() {
  return cached("ct-kitchen-floor", () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(463);
    rect(ctx, 0, 0, 32, 32, C.wood3);
    for (let y = 0; y < 32; y += 8)
      for (let x = 0; x < 32; x += 8) {
        rect(ctx, x, y, 8, 1, C.wood2);
        rect(ctx, x, y, 1, 8, C.wood2);
        for (const [dx, dy] of [
          [3, 2],
          [4, 2],
          [5, 2],
          [2, 3],
          [6, 3],
          [2, 4],
          [6, 4],
          [2, 5],
          [6, 5],
          [3, 6],
          [4, 6],
          [5, 6],
        ])
          rect(ctx, x + dx!, y + dy!, 1, 1, C.wood5);
        rect(ctx, x + 4, y + 4, 1, 1, "#a8603a");
      }
    speckle(ctx, 32, 32, r, [C.wood2], 0.05);
    return toTexture(canvas);
  });
}

/** The hall's paper: a brown and cream pattern from the seventies. 2u. */
export function hallPaper() {
  return cached("ct-hall-paper", () => {
    const { canvas, ctx } = makeCanvas(32, WH);
    rect(ctx, 0, 0, 32, WH, C.wood5);
    for (let y = 0, row = 0; y < WH; y += 8, row++)
      for (let x = (row % 2) * 4; x < 32; x += 8) {
        rect(ctx, x + 1, y + 1, 5, 6, C.wood6);
        rect(ctx, x + 2, y + 2, 3, 4, C.wood4);
        rect(ctx, x + 3, y + 3, 1, 2, C.brass2);
      }
    rect(ctx, 0, WH - 4, 32, 4, C.wood2);
    return toTexture(canvas);
  });
}

/** Rag rug: weft stripes in whatever was torn up that year. 2u. */
export function ragRug() {
  return cached("ct-rag", () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(467);
    const inks = [C.red2, C.blue1, C.grey3, C.green3, C.wood6, C.dusk0, C.red3, C.grey2];
    for (let y = 0; y < 32; y += 2) {
      const c = inks[Math.floor(r() * inks.length)]!;
      rect(ctx, 0, y, 32, 2, c);
      for (let x = Math.floor(y / 2) % 2; x < 32; x += 3) rect(ctx, x, y, 1, 1, C.ink4);
    }
    return toTexture(canvas);
  });
}

/** Uránváros at a quarter past two, from the fourth floor: slabs of dark windows. */
export function blocksNight() {
  return cached("ct-blocks-night", () => {
    const W = 48;
    const H = 34;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(479);
    rect(ctx, 0, 0, W, H, C.blue0);
    rect(ctx, 0, 0, W, 9, C.ink3);
    // the Mecsek and the red lamps of its tower
    for (let x = 0; x < W; x++) rect(ctx, x, 11 - Math.round(4 * Math.sin((x + 6) / 17)), 1, H, C.ink2);
    rect(ctx, 33, 2, 1, 6, C.ink4);
    rect(ctx, 33, 1, 1, 1, C.red5);
    for (const [x, y, w] of [
      [-2, 12, 19],
      [19, 16, 14],
      [35, 10, 15],
    ] as const) {
      rect(ctx, x, y, w, H - y, C.blue1);
      rect(ctx, x, y, w, 1, C.blue2);
      for (let wy = y + 3; wy < H; wy += 4)
        for (let wx = x + 2; wx < x + w - 2; wx += 4) rect(ctx, wx, wy, 2, 2, r() < 0.5 ? C.ink3 : C.ink2);
    }
    // two kitchens with the light on, and somebody in one of them
    rect(ctx, 25, 23, 2, 2, C.brass3);
    rect(ctx, 41, 17, 2, 2, C.brass2);
    rect(ctx, 41, 17, 1, 1, C.wood3);
    // the lamp in the yard
    rect(ctx, 17, 29, 2, 1, C.brass3);
    return toTexture(canvas, false);
  });
}

/** The new block's roof: the old facing stone laid dry in rows. Dark: it is outside. 2u. */
export function roofStones() {
  return cached("ct-roof", () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(487);
    rect(ctx, 0, 0, 32, 32, C.ink2);
    for (let y = 0; y < 32; y += 4)
      for (let x = -Math.floor(r() * 4); x < 32;) {
        const w = 3 + Math.floor(r() * 5);
        rect(ctx, x, y, w - 1, 3, r() < 0.3 ? C.ink5 : r() < 0.5 ? C.grey0 : C.ink4);
        x += w;
      }
    return toTexture(canvas);
  });
}

/** Veneer of a wall unit from the eighties. 2u. */
export function veneer() {
  return cached("ct-veneer", () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(491);
    rect(ctx, 0, 0, 32, 32, C.wood3);
    for (let x = 0; x < 32; x++)
      if (r() < 0.5) rect(ctx, x, Math.floor(r() * 32), 1, 8 + Math.floor(r() * 14), C.wood2);
    for (let i = 0; i < 6; i++) rect(ctx, Math.floor(r() * 32), 0, 1, 32, C.wood4);
    return toTexture(canvas);
  });
}
