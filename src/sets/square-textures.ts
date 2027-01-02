/**
 * Painted surfaces for Jókai tér: the limestone paving with its bays of split
 * cubes, the street, the antiquarian's door and window, the signs, and the sky
 * and skyline all round. House fronts are painted in square-fronts.ts.
 * 16 texels per unit, palette inks only; the sky, a hundred metres off, has 2.
 */
import { C } from "../engine/palette";
import { write } from "../engine/anime/letters";
import { lettering } from "../engine/samples";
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

/**
 * The paving of 2001 as it was in 2014: bays five units (three metres) across,
 * each edged with rows of split cubes and filled with sawn slabs of cream and
 * yellow limestone in long courses, cracked and a little uneven. 20u repeat.
 */
export function limestoneTexture() {
  return surface("sq-limestone", 20, 20, true, (ctx, W, H) => {
    const slab = [C.grey3, C.grey4, C.grey4, C.grey5, C.grey4, C.skin0, C.grey5, C.skin1];
    const BAY = 80;
    const EDGE = 8;
    const COURSE = 12;
    const wrap = (px: number, py: number, f: number, seed: number) => {
      // noise that meets itself at the edges of the tile
      const a = (px / W) * Math.PI * 2;
      const b = (py / H) * Math.PI * 2;
      return (
        (noise(Math.cos(a) * f + 9, Math.sin(b) * f + 9, seed) +
          noise(Math.sin(a) * f + 5, Math.cos(b) * f + 5, seed)) /
        2
      );
    };
    paintTexels(ctx, W, H, (px, py) => {
      const damp = wrap(px, py, 2.2, 311);
      const ix = px % BAY;
      const iz = py % BAY;
      if (ix < EDGE || iz < EDGE) {
        if (px % 4 === 3 || py % 4 === 3) return C.grey2;
        const own = hash(px >> 2, py >> 2, 27);
        return own + (damp - 0.5) * 0.7 > 0.55 ? C.grey4 : C.grey3;
      }
      const bay = Math.floor(px / BAY) * 7 + Math.floor(py / BAY) * 13;
      const row = Math.floor((iz - EDGE) / COURSE);
      let at = ix - EDGE;
      let col = 0;
      for (; col < 9; col++) {
        const len = 15 + Math.floor(hash(bay + row, col, 28) * 20);
        if (at < len) break;
        at -= len;
      }
      if ((iz - EDGE) % COURSE === 0 || (at === 0 && col)) return C.grey3;
      return step(slab, 0.5 + (hash(bay + row * 5, col, 30) - 0.5) * 0.6 + (damp - 0.5) * 0.9);
    });
    // the cracks run on from slab to slab
    const r = rng(2014);
    for (let i = 0; i < 9; i++) {
      let x = 20 + r() * (W - 40);
      let y = 20 + r() * (H - 40);
      let turn = r() * 6.28;
      for (let j = 0; j < 5; j++) {
        turn += (r() - 0.5) * 1.1;
        const nx = x + Math.cos(turn) * (4 + r() * 6);
        const ny = y + Math.sin(turn) * (3 + r() * 5);
        line(ctx, x, y, nx, ny, C.grey2);
        x = nx;
        y = ny;
      }
    }
  });
}

/** Meltwater standing where the slabs have sunk: the sky in it, a dark wet rim. Clear outside. */
export function puddleTexture(w: number, seed: number, night: boolean) {
  return surface(`sq-puddle-${w}-${seed}-${night}`, w, w * 0.45, false, (ctx, W, H) => {
    paintTexels(ctx, W, H, (px, py) => {
      const x = (px / W) * 2 - 1;
      const y = (py / H) * 2 - 1;
      const d = Math.hypot(x, y) + (noise(px / 14, py / 9, seed * 31) - 0.5) * 0.9;
      if (d > 0.86) return null;
      if (d > 0.72) return night ? C.ink3 : C.grey1;
      const streak = noise(px / 40, py / 4, seed * 7);
      if (night) return streak > 0.6 ? C.blue5 : streak > 0.42 ? C.blue4 : C.blue3;
      return streak > 0.64 ? C.blue5 : streak > 0.42 ? C.blue4 : C.blue3;
    });
  });
}

/** Old asphalt and setts of the side streets, in long stains and mended strips. 16u repeat. */
export function streetTexture() {
  return surface("sq-street", 16, 16, true, (ctx, W, H) => {
    paintTexels(ctx, W, H, (px, py) => {
      const a = (px / W) * Math.PI * 2;
      const b = (py / H) * Math.PI * 2;
      const n =
        (noise(Math.cos(a) * 2 + 7, Math.sin(b) * 3 + 7, 91) + noise(Math.sin(a) * 2 + 3, Math.cos(b) * 3 + 3, 92)) / 2;
      const own = hash(px >> 3, (py + ((px >> 3) % 2) * 4) >> 3, 93);
      return step([C.grey2, C.grey2, C.grey3, C.grey3], 0.5 + (n - 0.5) * 1.1 + (own - 0.5) * 0.35);
    });
  });
}

/** The broken field of pale flags the fountain has pushed up round itself; clear outside it. `s` times the fountain's own size. */
export function crustTexture(s: number) {
  return surface(`sq-crust-${s}`, 6 * s, 3.4 * s, false, (ctx, W, H) => {
    const stone = [C.grey4, C.grey5, C.grey5, C.grey6, C.grey6, C.skin1];
    paintTexels(ctx, W, H, (px, py) => {
      const x = (px + 0.5) / U / s;
      const y = (py + 0.5) / U / s;
      const wob = noise(x * 1.4, y * 1.4, 51) * 0.5;
      // long to the south, where the flags come away one by one
      if (Math.hypot((x - 3.1) / 2.9, (y - 1.7) / 1.62) + wob * 0.42 > 1.05) return null;
      let a = 9;
      let b = 9;
      let id = 0;
      const sx = x * 1.7;
      const sy = y * 2.1;
      for (let j = Math.floor(sy) - 1; j <= Math.floor(sy) + 1; j++)
        for (let i = Math.floor(sx) - 1; i <= Math.floor(sx) + 1; i++) {
          const d = Math.hypot(i + 0.15 + hash(i, j, 52) * 0.7 - sx, j + 0.15 + hash(i, j, 53) * 0.7 - sy);
          if (d < a) {
            b = a;
            a = d;
            id = hash(i, j, 54);
          } else if (d < b) b = d;
        }
      if (b - a < 0.1) return hash(px, py, 55) < 0.3 ? C.ink5 : C.grey1;
      return step(stone, 0.25 + id * 0.6 + (hash(px, py, 56) < 0.08 ? -0.2 : 0) + (b - a < 0.2 ? -0.15 : 0));
    });
  });
}

/** A ring of white stone rays set in the paving round a tree. */
export function treeRingTexture(size: number) {
  return surface(`sq-treering-${size}`, size, size, false, (ctx, W, H) => {
    paintTexels(ctx, W, H, (px, py) => {
      const dx = px + 0.5 - W / 2;
      const dy = py + 0.5 - H / 2;
      const d = Math.hypot(dx, dy);
      if (d > W / 2) return null;
      if (d < W * 0.13) return C.wood1;
      const a = ((Math.atan2(dy, dx) / Math.PI) * 9 + 18) % 1;
      return d < W * 0.19 || d > W / 2 - 3 || a < 0.62 ? (hash(px, py, 3) < 0.1 ? C.grey4 : C.grey6) : C.grey2;
    });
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
// The antiquarian's front: the very door and window of the room inside
// ---------------------------------------------------------------------------

/** The door as the shop has it: glazed above, two raised panels below, brass kick plate. Transom and card. */
export function shopDoorTexture() {
  return surface("sq-shop-door", 2.3, 3.7, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.wood1);
    rect(ctx, 3, 3, W - 6, H - 3, C.wood3);
    rect(ctx, 6, 7, W - 12, 26, C.ink3);
    rect(ctx, 6, 7, W - 12, 9, C.blue0);
    for (let i = 0; i < 12; i++) rect(ctx, 8 + i, 28 - i, 2, 3, C.blue2);
    rect(ctx, W / 2 - 1, 7, 2, 26, C.wood2);
    // the yellowed card, and the grey glue where the police seal was
    rect(ctx, 7, 17, 22, 9, C.wood7);
    drawPixelText(ctx, "ZÁRVA", 9, 20, C.ink2);
    rect(ctx, W - 9, 36, 7, 3, C.grey3);
    for (const x of [6, W / 2 + 2]) {
      rect(ctx, x, 38, W / 2 - 8, 14, C.wood4);
      rect(ctx, x + 2, 40, W / 2 - 12, 10, C.wood2);
    }
    rect(ctx, 5, H - 5, W - 10, 4, C.brass1);
    rect(ctx, W - 8, 30, 3, 5, C.brass2);
  });
}

/** Its window: two books on stands, spines behind them, and in the glass the yellow house with its elephant. */
export function shopWindowTexture(night: boolean) {
  return surface(`sq-shop-window-${night}`, 2.6, 2.7, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.ink2);
    const r = rng(40);
    for (const y of [10, 23]) {
      for (let x = 1; x < W - 2;) {
        const w = 2 + Math.floor(r() * 2);
        const h = 8 + Math.floor(r() * 4);
        rect(ctx, x, y + 11 - h, w, h, pick(r, [C.wood5, C.wood3, C.red2, C.green2, C.blue1, C.grey3, C.wood6]));
        x += w + (r() < 0.2 ? 1 : 0);
      }
      rect(ctx, 0, y + 11, W, 1, C.wood3);
    }
    if (!night) {
      // across the square: ochre wall, red roof, dark shutters
      for (let y = 0; y < 14; y++)
        for (let x = 0; x < W; x++) if ((x + y) % 2 === 0) rect(ctx, x, y, 1, 1, y < 4 ? C.red3 : C.brass1);
      for (const x of [18, 30]) rect(ctx, x, 6, 4, 6, C.wood1);
      rect(ctx, 3, 8, 6, 3, C.grey4);
      rect(ctx, 2, 9, 2, 3, C.grey4);
      rect(ctx, 4, 11, 1, 2, C.grey4);
      rect(ctx, 7, 11, 1, 2, C.grey4);
    }
    rect(ctx, 5, 26, 9, 12, C.red2);
    rect(ctx, 7, 29, 5, 2, C.brass2);
    rect(ctx, 20, 28, 8, 10, C.green2);
    rect(ctx, 22, 30, 4, 2, C.brass2);
    rect(ctx, 0, 38, W, H - 38, C.wood4);
    for (let i = 0; i < 16; i++) rect(ctx, 14 + i, 30 - i, 2, 3, C.blue2);
    rect(ctx, W / 2 - 1, 0, 2, H, C.wood2);
    rect(ctx, 0, 14, W, 2, C.wood2);
  });
}

/** The café's wide window, its counter and lamps within; at night the chairs are up. */
export function cafeWindowTexture(night: boolean) {
  return surface(`sq-cafe-window-${night}`, 4.4, 3.6, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, night ? C.ink2 : C.wood2);
    if (!night) {
      rect(ctx, 0, 0, W, 14, C.wood3);
      rect(ctx, 0, 34, W, H - 34, C.wood4);
      rect(ctx, 0, 34, W, 2, C.wood6);
      for (let i = 0; i < 6; i++) rect(ctx, 5 + i * 7, 29, 4, 5, i % 2 ? C.grey6 : C.blue4);
      rect(ctx, 48, 18, 16, 16, C.grey3);
      rect(ctx, 51, 21, 10, 5, C.ink2);
      for (const x of [12, 34, 56]) {
        rect(ctx, x + 3, 0, 1, 8, C.ink1);
        rect(ctx, x, 8, 7, 4, C.brass3);
        rect(ctx, x + 1, 12, 5, 2, C.light);
      }
    } else
      for (let i = 0; i < 6; i++) {
        rect(ctx, 5 + i * 11, 16, 2, H - 16, C.wood2);
        for (let j = 0; j < 4; j++) rect(ctx, 5 + i * 11, 20 + j * 8, 8, 2, C.wood2);
      }
    for (let i = 0; i < 26; i++) rect(ctx, 6 + i, 34 - i, 2, 3, night ? C.blue0 : C.blue3);
    rect(ctx, Math.round(W / 2) - 1, 0, 3, H, C.green2);
    rect(ctx, 0, 12, W, 2, C.green2);
  });
}

/** The shop's back door: green planks, a small barred light, old scratches under the lock. */
export function yardDoorTexture(night: boolean) {
  return surface(`sq-yard-door-${night}`, 2.2, 3.8, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.green3);
    for (let x = 6; x < W; x += 7) rect(ctx, x, 0, 1, H, C.green1);
    rect(ctx, 9, 6, 17, 14, C.ink1);
    rect(ctx, 11, 8, 13, 10, night ? C.blue0 : C.blue2);
    for (let x = 13; x < 24; x += 4) rect(ctx, x, 7, 1, 12, C.ink1);
    for (const y of [24, 50]) rect(ctx, 0, y, W - 6, 3, C.ink4);
    rect(ctx, W - 9, 31, 5, 9, C.brass1);
    rect(ctx, W - 7, 35, 1, 3, C.ink1);
    line(ctx, W - 12, 43, W - 5, 46, C.green5);
    line(ctx, W - 11, 46, W - 7, 45, C.green5);
  });
}

// ---------------------------------------------------------------------------
// Signs
// ---------------------------------------------------------------------------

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
export function fasciaTexture(text: string, fg: string, bg: string, edge: string = C.ink1) {
  const letters = [...text].map((c) => ({ glyph: FASCIA[ACCENTED[c] ?? c]!, accent: c in ACCENTED }));
  const width = letters.reduce((n, l) => n + l.glyph[0]!.length + 1, -1);
  return surface(`sq-fascia-${text}-${bg}`, (width + 8) / U, 13 / U, false, (ctx, W, H) => {
    lettering(ctx);
    rect(ctx, 0, 0, W, H, edge);
    rect(ctx, 1, 1, W - 2, H - 2, bg);
    if (write(ctx, text, { x: 4, y: 4, w: W - 8, h: 7 }, fg)) return;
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

/** The framed house rules by the gate, lettered large. */
export function houseRulesTexture() {
  return surface("sq-rules", 82 / U, 56 / U, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.wood2);
    rect(ctx, 2, 2, W - 4, H - 4, C.grey6);
    ctx.save();
    ctx.scale(2, 2);
    drawSignText(ctx, "HÁZIREND", 3, 6, C.ink2);
    drawPixelText(ctx, "22:00", 3, 20, C.red3);
    ctx.restore();
    for (const [y, w] of [
      [28, 60],
      [32, 50],
      [36, 56],
    ] as const)
      rect(ctx, 6, y, w, 1, C.grey3);
    // the stamp of the general meeting
    for (let a = 0; a < 26; a++)
      rect(ctx, Math.round(64 + Math.cos(a / 4) * 7), Math.round(45 + Math.sin(a / 4) * 6), 1, 1, C.blue2);
  });
}

/** A street name plate: white enamel, black letters, a black line with clipped corners. */
export function plateTexture(text: string) {
  return surface(`sq-plate-${text}`, (signTextWidth(text) + 8) / U, 13 / U, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey6);
    rect(ctx, 1, 1, W - 2, 1, C.ink3);
    rect(ctx, 1, H - 2, W - 2, 1, C.ink3);
    for (const x of [1, W - 2]) rect(ctx, x, 1, 1, H - 2, C.ink3);
    drawSignText(ctx, text, 4, 5, C.ink1);
  });
}

/** A window with the lamp on behind its curtains. */
export function lateWindowTexture() {
  return surface("sq-late-window", 1.5625, 2.625, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.grey2);
    rect(ctx, 2, 2, W - 4, H - 4, C.brass3);
    rect(ctx, 2, 2, 5, H - 4, C.brass2);
    rect(ctx, W - 7, 2, 5, H - 4, C.brass2);
    rect(ctx, 2, H - 9, W - 4, 7, C.brass2);
    rect(ctx, Math.floor(W / 2) - 1, 2, 2, H - 4, C.grey2);
    rect(ctx, 2, 13, W - 4, 2, C.grey2);
  });
}

/** The café's sign on its bracket: a white cup on green. */
export function cupSignTexture() {
  return surface("sq-cup-sign", 0.4375, 0.4375, false, (ctx, W, H) => {
    // seven texels, drawn large: more would break up at the distance it is seen from
    rect(ctx, 0, 0, W, H, C.green3);
    rect(ctx, 1, 2, 4, 2, C.grey6);
    rect(ctx, 5, 2, 1, 1, C.grey6);
    rect(ctx, 1, 5, 4, 1, C.grey6);
  });
}

/** The board before the Elephant House: the tin elephant in chalk, tusk and trunk to the left. */
export function elephantBoardTexture() {
  return surface("sq-elephant-board", 1.7, 2.1, false, (ctx, W, H) => {
    rect(ctx, 0, 0, W, H, C.wood5);
    rect(ctx, 2, 2, W - 4, H - 4, C.ink2);
    const ELEPHANT = [
      ".....######....",
      "..###########..",
      ".#############.",
      ".#.############",
      ".##############",
      "##############.",
      "#.############.",
      "#..###...###.#.",
      "#..###...###...",
      "##.###...###...",
    ];
    ELEPHANT.forEach((row, y) =>
      [...row].forEach((dot, x) => {
        if (dot === "#") rect(ctx, 6 + x, 7 + y, 1, 1, C.grey6);
      }),
    );
    for (const [y, w] of [
      [22, 15],
      [26, 11],
    ] as const)
      rect(ctx, Math.round((W - w) / 2), y, w, 1, C.grey4);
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

// ---------------------------------------------------------------------------
// All round: the skyline and the sky
// ---------------------------------------------------------------------------

/** Size of the painted cylinder. Its foot stands `SKY.foot` below the square. */
export const SKY = { r: 130, h: 90, foot: 6 } as const;

/**
 * A late-winter sky paling to the roofs, two texels to the unit. Below it the
 * town goes on: gables, chimneys, a blue hill to the north. At night only a few
 * windows are lit under it.
 */
export function skyTexture(night: boolean) {
  return cached(`sq-sky-ring-${night}`, () => {
    const W = Math.round(SKY.r * 12.57);
    const H = SKY.h * 2;
    const { canvas, ctx } = makeCanvas(W, H);
    const ramp = night
      ? [C.ink1, C.ink2, C.ink2, C.ink3, C.blue0, C.blue0]
      : [C.blue2, C.blue3, C.blue3, C.blue4, C.blue4, C.blue5, C.grey6, C.skin1];
    const zero = H - SKY.foot * 2;
    /** Height of the roofs and of the hill, in texels, by the texel round the ring. */
    const hill = (x: number) => {
      const north = Math.max(0, 1 - Math.abs(x - W * 0.36) / (W * 0.16));
      return 24 + north * 26 + noise(x / 60, 3, 7) * 10 * north;
    };
    const roofs: { x0: number; x1: number; h: number; c: number; gable: boolean }[] = [];
    const r = rng(1901);
    for (const row of [0, 1])
      for (let x = 0; x < W;) {
        const w = 26 + r() * 46;
        roofs.push({ x0: x, x1: x + w, h: 27 - row * 7 + r() * 9, c: row, gable: r() < 0.3 });
        x += w - 2;
      }
    paintTexels(ctx, W, H, (x, y) => {
      const up = zero - y;
      const t = 1 - up / (H * 0.62);
      const cloud = night ? 0 : Math.max(0, noise(x / 130, y / 13, 81) - 0.55) * 1.3;
      if (up > hill(x)) {
        if (night) {
          if (hash(x, y, 82) > 0.9985 && t < 0.75) return C.blue4;
          return step(ramp, Math.min(0.999, Math.max(0, t * 0.95 + ((x + y) % 2) * 0.05)));
        }
        return step(ramp, Math.min(0.999, Math.max(0, t * 0.92 + cloud + ((x + y) % 2) * 0.04)));
      }
      return night ? C.ink2 : up > hill(x) - 3 ? C.blue3 : C.blue2;
    });
    for (const { x0, x1, h, c, gable } of roofs) {
      const wall = night
        ? c
          ? C.ink2
          : C.ink1
        : pick(r, c ? [C.grey4, C.wood7, C.skin0, C.grey5] : [C.grey3, C.dusk1, C.grey3]);
      const roof = night ? (c ? C.ink3 : C.ink2) : pick(r, c ? [C.red3, C.wood4, C.red2] : [C.dusk0, C.red2, C.wood3]);
      const rise = 6 + r() * 4;
      for (let x = Math.floor(x0); x < x1; x++) {
        const u = (x - x0) / (x1 - x0);
        const slope = gable ? 1 - Math.abs(u - 0.5) * 2 : Math.min(1, Math.min(u, 1 - u) * 9);
        rect(ctx, x, zero - h, 1, h + 14, wall);
        rect(ctx, x, Math.round(zero - h - rise * slope), 1, Math.ceil(rise * slope) + 1, roof);
      }
      if (r() < 0.8) rect(ctx, x0 + (x1 - x0) * (0.2 + r() * 0.6), zero - h - rise - 3, 2, 5, night ? C.ink1 : C.wood3);
      for (let x = x0 + 4; x < x1 - 5; x += 6)
        rect(ctx, x, zero - h + 4, 2, 4, night ? (r() < 0.1 ? C.brass2 : C.ink1) : C.ink5);
    }
    return toTexture(canvas, false);
  });
}
