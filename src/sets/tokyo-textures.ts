/** Procedural textures of the two Tokyo rooms. OWNER: lane C4. */
import * as THREE from "three";
import { C } from "../engine/palette";
import { cached, line, makeCanvas, rect, rng, speckle, toTexture, WALL_H, TPU } from "../engine/textures";
import { drawBrush, drawJp } from "./tokyo-street-textures";

const WH = Math.round(WALL_H * TPU);

/** The staff side: pale vinyl paper, a picture rail nobody uses, a dark skirting. 2u wide. */
export function officeWall() {
  return cached("tokyo-office-wall", () => {
    const { canvas, ctx } = makeCanvas(32, WH);
    const r = rng(71);
    rect(ctx, 0, 0, 32, WH, C.grey2);
    speckle(ctx, 32, WH, r, [C.grey1, C.grey3], 0.1);
    rect(ctx, 0, 0, 32, 6, C.grey1);
    rect(ctx, 0, 6, 32, 1, C.grey0);
    rect(ctx, 0, WH - 5, 32, 5, C.ink3);
    rect(ctx, 0, WH - 5, 32, 1, C.ink5);
    return toTexture(canvas);
  });
}

/** The president's side: walnut panels to above the head of a seated man, plaster over them. 2u wide. */
export function panelWall() {
  return cached("tokyo-panel-wall", () => {
    const { canvas, ctx } = makeCanvas(32, WH);
    const r = rng(70);
    rect(ctx, 0, 0, 32, WH, C.grey1);
    speckle(ctx, 32, WH, r, [C.grey0, C.grey2], 0.12);
    const top = WH - 40;
    rect(ctx, 0, top, 32, 40, C.wood2);
    for (let x = 0; x < 32; x++) if (r() < 0.4) rect(ctx, x, top + 3, 1, 30, r() < 0.5 ? C.wood1 : C.wood3);
    rect(ctx, 0, top, 32, 2, C.wood4);
    rect(ctx, 0, top + 2, 32, 1, C.wood0);
    for (const x of [0, 16]) {
      rect(ctx, x, top + 3, 1, 32, C.wood0);
      rect(ctx, x + 1, top + 3, 1, 32, C.wood4);
    }
    rect(ctx, 0, WH - 5, 32, 5, C.wood1);
    rect(ctx, 0, WH - 5, 32, 1, C.wood3);
    return toTexture(canvas);
  });
}

/** Half-metre carpet tiles laid quarter-turned: the joints show, the tiles hardly do. */
export function carpetTiles() {
  return cached("tokyo-carpet", () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(72);
    rect(ctx, 0, 0, 32, 32, C.ink5);
    speckle(ctx, 32, 32, r, [C.ink4, C.grey0, C.grey1], 0.24);
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++)
        for (let i = 2; i < 16; i += 3) {
          if ((x + y) % 2) rect(ctx, x * 16 + 1, y * 16 + i, 14, 1, C.ink4);
          else rect(ctx, x * 16 + i, y * 16 + 1, 1, 14, C.ink4);
        }
    for (const i of [0, 16]) {
      rect(ctx, 0, i, 32, 1, C.ink3);
      rect(ctx, i, 0, 1, 32, C.ink3);
    }
    return toTexture(canvas);
  });
}

/** The good carpet behind the partition: dark, cut pile, one colour with a shadow in it. */
export function pileCarpet() {
  return cached("tokyo-pile", () => {
    const { canvas, ctx } = makeCanvas(48, 48);
    const r = rng(69);
    rect(ctx, 0, 0, 48, 48, C.wood2);
    speckle(ctx, 48, 48, r, [C.wood1, C.wood3, C.red1], 0.3);
    return toTexture(canvas);
  });
}

/** Polished stone before the lift. */
export function liftStone() {
  return cached("tokyo-lift-stone", () => {
    const { canvas, ctx } = makeCanvas(48, 48);
    const r = rng(68);
    rect(ctx, 0, 0, 48, 48, C.grey1);
    speckle(ctx, 48, 48, r, [C.grey2, C.grey0], 0.2);
    for (let i = 0; i < 7; i++) {
      const x = Math.floor(r() * 40);
      const y = Math.floor(r() * 40);
      line(ctx, x, y, x + 7, y + 4, C.grey2);
    }
    for (const i of [0, 24]) {
      rect(ctx, 0, i, 48, 1, C.ink4);
      rect(ctx, i, 0, 1, 48, C.ink4);
    }
    return toTexture(canvas);
  });
}

/** The rug under the reception set: `w` x `h` units, a border of small lozenges. */
export function officeRug(w: number, h: number) {
  return cached(`tokyo-rug-${w}-${h}`, () => {
    const W = Math.round(w * TPU);
    const H = Math.round(h * TPU);
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(67);
    rect(ctx, 0, 0, W, H, C.ink2);
    rect(ctx, 1, 1, W - 2, H - 2, C.red1);
    speckle(ctx, W, H, r, [C.red0, C.red2], 0.16);
    const loz = (x: number, y: number, c: string) => {
      rect(ctx, x - 1, y, 3, 1, c);
      rect(ctx, x, y - 1, 1, 3, c);
    };
    for (const inset of [2, 10]) {
      rect(ctx, inset, inset, W - inset * 2, 1, C.brass0);
      rect(ctx, inset, H - inset - 1, W - inset * 2, 1, C.brass0);
      rect(ctx, inset, inset, 1, H - inset * 2, C.brass0);
      rect(ctx, W - inset - 1, inset, 1, H - inset * 2, C.brass0);
    }
    for (let x = 6; x < W - 4; x += 6) for (const y of [6, H - 7]) loz(x, y, C.grey2);
    for (let y = 12; y < H - 8; y += 6) for (const x of [6, W - 7]) loz(x, y, C.grey2);
    for (let y = 18; y < H - 14; y += 12)
      for (let x = 18 + (((y / 12) % 2) | 0) * 6; x < W - 14; x += 12) loz(x, y, C.red2);
    return toTexture(canvas, false);
  });
}

/** Black letters on a pale plate, or as asked: the small signs of an office floor. */
export function plate(text: string, fg: string, bg: string, edge: string = bg) {
  return cached(`tokyo-plate-${text}-${fg}-${bg}`, () => {
    const W = text.length * 12 + 5;
    const { canvas, ctx } = makeCanvas(W, 16);
    rect(ctx, 0, 0, W, 16, edge);
    rect(ctx, 1, 1, W - 2, 14, bg);
    drawJp(ctx, text, 3, 2, fg);
    return toTexture(canvas, false);
  });
}

/** The green way-out sign: a white figure running through a white door. */
export function exitSign() {
  return cached("tokyo-exit", () => {
    const { canvas, ctx } = makeCanvas(26, 14);
    rect(ctx, 0, 0, 26, 14, C.green5);
    rect(ctx, 14, 2, 9, 11, C.light);
    rect(ctx, 16, 4, 5, 9, C.green5);
    for (const [x, y, w, h] of [
      [10, 2, 2, 2],
      [8, 4, 4, 3],
      [6, 5, 2, 1],
      [12, 5, 3, 1],
      [8, 7, 3, 2],
      [6, 9, 2, 1],
      [4, 10, 2, 1],
      [11, 8, 2, 1],
      [12, 9, 1, 3],
    ] as const)
      rect(ctx, x, y, w, h, C.light);
    return toTexture(canvas, false);
  });
}

/** Who is where today: a ruled whiteboard, a name to a line, magnets and red pen. 3.4u x 2.2u. */
export function planBoard() {
  return cached("tokyo-plan-board", () => {
    const W = 54;
    const H = 36;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(66);
    rect(ctx, 0, 0, W, H, C.grey4);
    rect(ctx, 1, 1, W - 2, H - 2, C.grey6);
    drawJp(ctx, "予定表", 3, 1, C.ink4);
    for (const y of [14, 18, 22, 26, 30]) rect(ctx, 2, y, W - 4, 1, C.blue4);
    for (const x of [12, 24, 40]) rect(ctx, x, 14, 1, H - 17, C.blue4);
    for (let y = 15; y < 32; y += 4) {
      rect(ctx, 3, y + 1, 5 + Math.floor(r() * 3), 1, C.ink3);
      if (r() < 0.8) rect(ctx, 14, y + 1, 4 + Math.floor(r() * 5), 1, r() < 0.4 ? C.red4 : C.blue1);
      if (r() < 0.6) rect(ctx, 26, y + 1, 5 + Math.floor(r() * 7), 1, C.blue1);
      if (r() < 0.5) rect(ctx, 43, y + 1, 2, 2, r() < 0.5 ? C.red4 : C.green4);
    }
    rect(ctx, 42, 4, 3, 3, C.red4);
    rect(ctx, 47, 4, 3, 3, C.blue2);
    return toTexture(canvas, false);
  });
}

/** August 2006 as a firm gives it away: it began on a Tuesday. */
export function august() {
  return cached("tokyo-august", () => {
    const { canvas, ctx } = makeCanvas(30, 40);
    rect(ctx, 0, 0, 30, 40, C.grey6);
    rect(ctx, 0, 0, 30, 2, C.ink3);
    drawJp(ctx, "８月", 3, 3, C.ink3);
    for (let day = 1; day <= 31; day++) {
      const at = day + 1; // Sunday first
      const c = at % 7;
      rect(ctx, 2 + c * 4, 18 + Math.floor(at / 7) * 4, 2, 2, c === 0 ? C.red4 : c === 6 ? C.blue2 : C.grey2);
    }
    rect(ctx, 6, 37, 18, 1, C.ink4);
    return toTexture(canvas, false);
  });
}

/**
 * The framed writing over the bonsai: "onko", to keep the old warm, the first
 * half of a saying about learning the new. Read from the right, as such things are.
 */
export function calligraphy() {
  return cached("tokyo-calligraphy", () => {
    const W = 46;
    const H = 24;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.wood0);
    rect(ctx, 1, 1, W - 2, H - 2, C.brass0);
    rect(ctx, 3, 3, W - 6, H - 6, C.grey6);
    drawBrush(ctx, "故温", 7, 4, C.ink1);
    rect(ctx, 4, 15, 2, 3, C.red4);
    return toTexture(canvas, false);
  });
}

/** An old map of Japan and its seas as the west once drew it. 3.4u x 1.15u. */
export function oldMap() {
  return cached("tokyo-old-map", () => {
    const { canvas, ctx } = makeCanvas(54, 18);
    const r = rng(65);
    rect(ctx, 0, 0, 54, 18, C.skin0);
    speckle(ctx, 54, 18, r, [C.wood7, C.skin1], 0.18);
    rect(ctx, 1, 1, 52, 1, C.wood4);
    rect(ctx, 1, 16, 52, 1, C.wood4);
    rect(ctx, 27, 1, 1, 16, C.wood5);
    // the islands, lying on their side as the old atlases have them
    for (const [x, y, w, h] of [
      [6, 11, 4, 3],
      [9, 9, 3, 2],
      [10, 7, 8, 3],
      [16, 5, 5, 3],
      [20, 3, 4, 3],
      [33, 5, 5, 6],
      [36, 9, 8, 4],
      [43, 6, 5, 4],
    ] as const) {
      rect(ctx, x, y, w, h, C.green5);
      rect(ctx, x, y + h - 1, w, 1, C.wood4);
    }
    rect(ctx, 47, 12, 3, 3, C.red4);
    return toTexture(canvas, false);
  });
}

/** Olive clay with chopped straw in it, darker toward the ceiling, white paper along the foot. */
export function clay() {
  return cached("tokyo-clay", () => {
    const { canvas, ctx } = makeCanvas(48, WH);
    const r = rng(73);
    rect(ctx, 0, 0, 48, WH, C.brass0);
    speckle(ctx, 48, WH, r, [C.wood3, C.grey1], 0.22);
    for (let i = 0; i < 26; i++)
      rect(ctx, Math.floor(r() * 45), Math.floor(r() * WH), 2 + Math.floor(r() * 2), 1, C.brass1);
    rect(ctx, 0, 0, 48, 9, C.wood2);
    speckle(ctx, 48, 9, r, [C.wood1, C.brass0], 0.3);
    rect(ctx, 0, WH - 19, 48, 13, C.grey4);
    speckle(ctx, 1, 1, r, [C.grey4], 0);
    rect(ctx, 0, WH - 19, 48, 1, C.grey5);
    for (const x of [15, 31, 47]) rect(ctx, x, WH - 18, 1, 12, C.grey3);
    return toTexture(canvas);
  });
}

/** The same clay out of doors: weathered, splashed at the foot, two dark timbers across. */
export function clayOutside() {
  return cached("tokyo-clay-out", () => {
    const { canvas, ctx } = makeCanvas(48, WH);
    const r = rng(74);
    rect(ctx, 0, 0, 48, WH, C.grey1);
    speckle(ctx, 48, WH, r, [C.brass0, C.grey2, C.grey0], 0.24);
    rect(ctx, 0, 14, 48, 3, C.wood1);
    rect(ctx, 0, 14, 48, 1, C.wood3);
    // charred boards to the knee
    rect(ctx, 0, WH - 16, 48, 16, C.ink2);
    for (let x = 0; x < 48; x += 6) {
      rect(ctx, x, WH - 16, 1, 16, C.ink1);
      rect(ctx, x + 2, WH - 14, 1, 11, C.ink3);
    }
    rect(ctx, 0, WH - 16, 48, 1, C.wood3);
    return toTexture(canvas);
  });
}

/** Dark roof tiles in their courses, wet. */
export function roofTiles() {
  return cached("tokyo-roof", () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(82);
    rect(ctx, 0, 0, 32, 32, C.ink4);
    for (let y = 0; y < 32; y += 8)
      for (let x = 0; x < 32; x += 8) {
        rect(ctx, x, y, 3, 8, r() < 0.3 ? C.grey0 : C.ink5);
        rect(ctx, x + 3, y, 1, 8, C.ink2);
        rect(ctx, x, y + 7, 8, 1, C.ink2);
      }
    return toTexture(canvas);
  });
}

/** The lane: old concrete, wet, a gutter's worth of patches. */
export function laneFloor() {
  return cached("tokyo-lane", () => {
    const { canvas, ctx } = makeCanvas(64, 64);
    const r = rng(80);
    rect(ctx, 0, 0, 64, 64, C.ink4);
    speckle(ctx, 64, 64, r, [C.ink3, C.grey0], 0.2);
    rect(ctx, 0, 0, 64, 1, C.ink2);
    rect(ctx, 0, 0, 1, 64, C.ink2);
    rect(ctx, 22, 30, 26, 18, C.ink3);
    speckle(ctx, 64, 64, r, [C.blue0], 0.03);
    return toTexture(canvas);
  });
}

/** The house's name, brushed on an old board: Matsukaze, wind in the pines. */
export function houseBoard() {
  return cached("tokyo-house-board", () => {
    const { canvas, ctx } = makeCanvas(40, 21);
    const r = rng(81);
    rect(ctx, 0, 0, 40, 21, C.wood5);
    for (let y = 1; y < 21; y += 2) rect(ctx, Math.floor(r() * 14), y, 14 + Math.floor(r() * 14), 1, C.wood6);
    rect(ctx, 0, 0, 40, 1, C.wood7);
    rect(ctx, 0, 20, 40, 1, C.wood3);
    drawBrush(ctx, "松風", 3, 2, C.ink1);
    return toTexture(canvas, false);
  });
}

/** The alley's board fence, rain-dark. */
export function fence() {
  return cached("tokyo-fence", () => {
    const { canvas, ctx } = makeCanvas(32, WH);
    const r = rng(74);
    for (let x = 0; x < 32; x += 4) {
      rect(ctx, x, 0, 4, WH, x % 8 ? C.wood1 : C.wood2);
      rect(ctx, x, 0, 1, WH, C.ink1);
    }
    for (const y of [10, 48]) {
      rect(ctx, 0, y, 32, 3, C.wood0);
      rect(ctx, 0, y, 32, 1, C.wood3);
    }
    speckle(ctx, 32, WH, r, [C.wood0, C.ink3], 0.08);
    return toTexture(canvas);
  });
}

/**
 * The whole floor of four and a half mats, 6u x 6u, as it lies in the brazier
 * months: the half mat before the host's door (top left), one mat along the
 * alcove, three side by side below. Cloth borders on the long edges only, and
 * the rush running across.
 */
export function tatami() {
  return cached("tokyo-tatami", () => {
    const { canvas, ctx } = makeCanvas(96, 96);
    const r = rng(75);
    const mat = (x: number, y: number, w: number, h: number) => {
      const flat = w >= h;
      rect(ctx, x, y, w, h, C.grey4);
      for (let i = 0; i < (w * h) / 11; i++) {
        const px = x + Math.floor(r() * (w - 3));
        const py = y + Math.floor(r() * (h - 3));
        rect(ctx, px, py, flat ? 1 : 3, flat ? 3 : 1, r() < 0.62 ? C.grey3 : C.brass2);
      }
      const edge = (ex: number, ey: number, ew: number, eh: number) => {
        rect(ctx, ex, ey, ew, eh, C.ink3);
        for (let i = 1; i < Math.max(ew, eh); i += 4)
          rect(ctx, ew > eh ? ex + i : ex, ew > eh ? ey : ey + i, 1, 1, C.green2);
      };
      if (flat) {
        edge(x, y, w, 2);
        edge(x, y + h - 2, w, 2);
        rect(ctx, x, y, 1, h, C.grey1);
      } else {
        edge(x, y, 2, h);
        edge(x + w - 2, y, 2, h);
        rect(ctx, x, y, w, 1, C.grey1);
      }
    };
    mat(0, 0, 32, 32);
    mat(32, 0, 64, 32);
    for (const x of [0, 32, 64]) mat(x, 32, 32, 64);
    return toTexture(canvas, false);
  });
}

/**
 * The garden floor by night, painted in one piece: pebbles set close and wet, and
 * moss in islands with a clear edge. Its corner is at (x0, z0); `w` x `d` units.
 */
export function gardenFloor(x0: number, z0: number, w: number, d: number) {
  return cached("tokyo-garden", () => {
    const W = Math.round(w * TPU);
    const H = Math.round(d * TPU);
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(76);
    rect(ctx, 0, 0, W, H, C.ink3);
    for (let y = 0; y < H; y += 2)
      for (let x = (y / 2) % 2; x < W; x += 3) {
        const t = r();
        if (t < 0.12) continue;
        rect(ctx, x, y, 2, 1, t < 0.5 ? C.ink5 : t < 0.8 ? C.grey0 : t < 0.95 ? C.grey1 : C.blue1);
      }
    // each island: x, z, half width, half depth
    const islands = [
      [-5.9, 1.2, 1.5, 0.55],
      [-6.7, -2.4, 0.9, 1.3],
      [-2.4, -2.5, 1.3, 1.0],
      [-2.6, 1.35, 1.3, 0.42],
      [3.9, 1.3, 1.5, 0.45],
      [6.6, 0.95, 1.2, 0.6],
      [6.2, -4.3, 1.1, 1.0],
      [9.6, 0.7, 1.2, 0.9],
      [9.9, -2.6, 0.7, 2.2],
      [8.2, -5.4, 1.0, 0.6],
    ] as const;
    const inside = (px: number, py: number) => {
      const x = x0 + px / TPU;
      const z = z0 + py / TPU;
      let best = 9;
      for (const [cx, cz, rx, rz] of islands) {
        const a = Math.atan2((z - cz) / rz, (x - cx) / rx);
        const edge = 1 + 0.12 * Math.sin(a * 3 + cx) + 0.07 * Math.sin(a * 7 + cz * 2);
        best = Math.min(best, Math.hypot((x - cx) / rx, (z - cz) / rz) / edge);
      }
      return best;
    };
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const at = inside(x, y);
        if (at > 1.07) continue;
        const t = r();
        const c = at > 0.98 ? C.ink2 : t < 0.12 ? C.green4 : t < 0.5 ? C.green3 : t < 0.92 ? C.green2 : C.green1;
        rect(ctx, x, y, 1, 1, c);
      }
    return toTexture(canvas, false);
  });
}

/** Bamboo split and woven, over and under, three strips at a time. */
function weave(ctx: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number) {
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const across = (Math.floor(x / 6) + Math.floor(y / 6)) % 2 === 0;
      const n = (across ? y : x) % 2;
      const end = (across ? x : y) % 6;
      const c = end === 0 ? C.wood1 : n ? (across ? C.brass1 : C.wood5) : across ? C.brass0 : C.wood3;
      rect(ctx, x0 + x, y0 + y, 1, 1, c);
    }
}

export function wovenPanel() {
  return cached("tokyo-woven", () => {
    const { canvas, ctx } = makeCanvas(28, 28);
    weave(ctx, 0, 0, 28, 28);
    return toTexture(canvas, false);
  });
}

/** The garden's outer fence: woven bamboo between rails to the height of a man, dark boards over it. 2u wide. */
export function wovenWall() {
  return cached("tokyo-woven-wall", () => {
    const { canvas, ctx } = makeCanvas(32, WH);
    const r = rng(83);
    for (let x = 0; x < 32; x += 4) {
      rect(ctx, x, 0, 4, WH, x % 8 ? C.wood1 : C.ink2);
      rect(ctx, x, 0, 1, WH, C.ink1);
    }
    speckle(ctx, 32, WH, r, [C.wood0, C.ink3], 0.08);
    const top = WH - 44;
    weave(ctx, 0, top, 32, 42);
    for (const y of [top, top + 20, WH - 4]) {
      rect(ctx, 0, y, 32, 3, C.brass0);
      rect(ctx, 0, y, 32, 1, C.brass2);
      rect(ctx, 0, y + 3, 32, 1, C.ink2);
    }
    rect(ctx, 0, top, 2, 44, C.wood3);
    return toTexture(canvas);
  });
}

/** Her shadow on the paper, by itself: kneeling, her hair up, in profile over the shelf she works at. 1.1u x 1.7u. */
export function hostess() {
  return cached("tokyo-hostess", () => {
    const { canvas, ctx } = makeCanvas(18, 27);
    const s = C.wood3;
    // head and the knot of hair, a thin neck, shoulders falling to the lap, an arm held out
    rect(ctx, 8, 2, 5, 6, s);
    rect(ctx, 7, 4, 1, 2, s);
    rect(ctx, 12, 0, 4, 4, s);
    rect(ctx, 10, 8, 2, 2, s);
    for (const [x, y, w, h] of [
      [9, 10, 5, 1],
      [8, 11, 7, 2],
      [7, 13, 8, 5],
      [6, 18, 10, 4],
      [4, 22, 13, 5],
      [3, 14, 5, 2],
      [0, 13, 4, 2],
    ] as const)
      rect(ctx, x, y, w, h, s);
    return toTexture(canvas, false);
  });
}

/** Light through a drawn blind, as a passing lamp throws it on a floor: slats, on black. */
export function slatLight() {
  return cached("tokyo-slat-light", () => {
    const { canvas, ctx } = makeCanvas(40, 72);
    rect(ctx, 0, 0, 40, 72, "#000000");
    for (let y = 2; y < 70; y += 7) {
      const v = y < 24 ? "#ffffff" : y < 48 ? "#a0a0a0" : "#505050";
      rect(ctx, 3, y, 34, 4, v);
    }
    return toTexture(canvas, false);
  });
}

/** The host's two paper screens, 1.84u x 3.1u. */
export function shoji() {
  return cached("tokyo-shoji", () => {
    const W = 30;
    const H = 50;
    const { canvas, ctx } = makeCanvas(W, H);
    const r = rng(77);
    rect(ctx, 0, 0, W, H, C.grey5);
    speckle(ctx, W, H, r, [C.grey6, C.grey4], 0.08);
    for (let x = 0; x < W; x += 5) rect(ctx, x, 0, 1, 39, C.wood2);
    for (let y = 0; y < 40; y += 6) rect(ctx, 0, y, W, 1, C.wood2);
    rect(ctx, 0, 39, W, 11, C.wood2);
    rect(ctx, 0, 39, W, 1, C.wood4);
    rect(ctx, 14, 0, 2, H, C.wood1);
    for (const x of [0, W - 1]) rect(ctx, x, 0, 1, H, C.wood1);
    return toTexture(canvas, false);
  });
}

/** A hanging scroll: brocade mount, paper, one brushed pine. */
export function scroll() {
  return cached("tokyo-scroll", () => {
    const { canvas, ctx } = makeCanvas(18, 44);
    rect(ctx, 0, 0, 18, 44, C.dusk0);
    rect(ctx, 0, 0, 18, 1, C.wood1);
    rect(ctx, 0, 43, 18, 1, C.wood1);
    rect(ctx, 1, 6, 16, 1, C.brass2);
    rect(ctx, 1, 37, 16, 1, C.brass2);
    rect(ctx, 2, 8, 14, 28, C.grey6);
    // a leaning pine and a column of brush marks
    line(ctx, 5, 33, 8, 18, C.ink2);
    line(ctx, 6, 33, 9, 18, C.ink2);
    for (const [x, y, w] of [
      [6, 16, 7],
      [5, 20, 5],
      [8, 23, 6],
    ]) {
      rect(ctx, x, y, w, 1, C.ink3);
      rect(ctx, x + 1, y - 1, w - 2, 1, C.ink3);
    }
    for (let y = 10; y < 32; y += 4) {
      rect(ctx, 13, y, 2, 1, C.ink1);
      rect(ctx, 14, y + 1, 1, 2, C.ink1);
    }
    rect(ctx, 4, 29, 2, 2, C.red4);
    return toTexture(canvas, false);
  });
}

/**
 * The doorway curtain: indigo, slit in three, the character for tea in a white
 * ring. 40 x 26 texels, hung so that one texel is one art pixel.
 */
export function noren() {
  return cached("tokyo-noren", () => {
    const W = 40;
    const H = 26;
    const { canvas, ctx } = makeCanvas(W, H);
    rect(ctx, 0, 0, W, H, C.blue1);
    rect(ctx, 0, 0, W, 2, C.blue0);
    rect(ctx, 0, H - 1, W, 1, C.blue2);
    for (const x of [7, 32]) rect(ctx, x, 5, 1, H - 5, C.ink2);
    for (let y = 2; y < H; y++)
      for (let x = 8; x < 32; x++) {
        const d = Math.hypot(x + 0.5 - 20, y + 0.5 - 14);
        if (d <= 12 && d > 10.8) rect(ctx, x, y, 1, 1, C.grey5);
      }
    drawBrush(ctx, "茶", 12, 6, C.grey6);
    return toTexture(canvas, false);
  });
}

/** The top of a stepping stone: speckled granite. */
export function stone() {
  return cached("tokyo-stone", () => {
    const { canvas, ctx } = makeCanvas(32, 32);
    const r = rng(79);
    rect(ctx, 0, 0, 32, 32, C.grey2);
    speckle(ctx, 32, 32, r, [C.grey1, C.grey3], 0.3);
    for (let i = 0; i < 9; i++) rect(ctx, Math.floor(r() * 30), Math.floor(r() * 31), 2, 1, C.grey4);
    for (let i = 0; i < 5; i++) rect(ctx, Math.floor(r() * 29), Math.floor(r() * 31), 3, 1, C.green3);
    return toTexture(canvas);
  });
}

/**
 * Down over the station square at night: Tokyo Station as it stood from 1947 to
 * the rebuilding, brick floodlit orange, eight-sided slate roofs with flat tops on
 * the end pavilions, a low one in the middle, the canopy white at the foot.
 * `w` x `h` units, unlit, hung just behind the glass.
 */
let station: THREE.MeshBasicMaterial | undefined;
export function stationView(w: number, h: number) {
  if (station) return station;
  const W = Math.round(w * TPU);
  const H = Math.round(h * TPU);
  const { canvas, ctx } = makeCanvas(W, H);
  const r = rng(78);
  // seen from above and foreshortened by nearly half: everything is drawn tall
  for (const [y, c] of [
    [0, C.ink3],
    [6, C.ink5],
    [14, C.dusk0],
  ] as const)
    rect(ctx, 0, y, W, H - y, c);
  // the towers over on the Yaesu side, between the roofs
  for (const [x, y, tw] of [
    [31, 0, 9],
    [62, 3, 10],
    [41, 8, 5],
  ]) {
    rect(ctx, x!, y!, tw!, 26, C.ink2);
    for (let wy = y! + 3; wy < 26; wy += 4)
      for (let wx = x! + 1; wx < x! + tw! - 1; wx += 3)
        if (r() > 0.4) rect(ctx, wx, wy, 2, 2, r() > 0.6 ? C.grey5 : r() > 0.5 ? C.brass2 : C.blue2);
  }
  // one neon board on a roof, a long way off
  rect(ctx, 63, 0, 8, 4, C.neonPink);
  // the wings: brick between pale bands, every window with its lamp under it
  const base = 43;
  rect(ctx, 0, 25, W, base - 25, C.wood4);
  rect(ctx, 0, 21, W, 4, C.ink2);
  rect(ctx, 0, 25, W, 2, C.wood7);
  rect(ctx, 0, 33, W, 1, C.wood6);
  for (let x = 1; x < W; x += 5) {
    rect(ctx, x, 28, 2, 4, r() > 0.5 ? C.brass3 : C.ink3);
    rect(ctx, x, 35, 2, 5, r() > 0.5 ? C.brass3 : C.ink3);
    rect(ctx, x + 3, 28, 1, 13, C.wood6);
  }
  // the pavilions
  const pavilion = (cx: number, half: number, top: number, rise: number) => {
    // the slate roof: steep, straight-sided, cut off flat, with a pale edge on the ridges
    const slope = (i: number) => Math.round((i / rise) * half * 0.6);
    for (let i = 0; i < rise; i++) {
      const w2 = half - slope(i);
      rect(ctx, cx - w2, top - 1 - i, w2 * 2, 1, C.ink1);
      rect(ctx, cx - w2, top - 1 - i, 1, 1, C.grey4);
      rect(ctx, cx + w2 - 1, top - 1 - i, 1, 1, C.grey4);
      const fold = Math.round(w2 * 0.42);
      rect(ctx, cx - fold, top - 1 - i, fold * 2, 1, C.ink3);
    }
    rect(ctx, cx - half + slope(rise) - 1, top - rise - 2, (half - slope(rise) + 1) * 2, 2, C.grey4);
    rect(ctx, cx - half, top, half * 2, base - top, C.wood5);
    rect(ctx, cx - half, top, half * 2, 2, C.skin0);
    for (let x = cx - half + 3; x < cx + half - 3; x += 4) {
      rect(ctx, x, top + 4, 2, 6, C.brass3);
      rect(ctx, x, top + 13, 2, 5, C.brass3);
      rect(ctx, x + 2, top + 3, 1, base - top - 4, C.wood6);
    }
    // pale turrets at the corners, and round dormers with a light in each
    for (const x of [cx - half - 1, cx + half - 1]) rect(ctx, x, top - 5, 2, base - top + 5, C.grey5);
    for (const dx of half > 9 ? [-6, -1, 4] : [-1]) rect(ctx, cx + dx, top - 7, 2, 3, C.light);
  };
  pavilion(16, 12, 22, 17);
  pavilion(52, 8, 24, 8);
  pavilion(W - 15, 12, 22, 17);
  // the canopy, lit white, and people going home under it
  rect(ctx, 0, base - 2, W, 2, C.ink2);
  rect(ctx, 0, base, W, 4, C.skin1);
  for (let x = 1; x < W; x += 2 + Math.floor(r() * 4)) rect(ctx, x, base + 1, 1, 3, C.ink2);
  // the square: taxis in line, wet asphalt
  rect(ctx, 0, base + 4, W, H - base - 4, C.ink1);
  for (let i = 0; i < 9; i++) {
    const x = 3 + i * 11 + Math.floor(r() * 5);
    const y = base + 5 + (i % 2);
    rect(ctx, x, y, 2, 1, i % 2 ? C.red5 : C.light);
    rect(ctx, x + 3, y, 2, 1, i % 2 ? C.red5 : C.light);
  }
  station = new THREE.MeshBasicMaterial({ map: toTexture(canvas, false) });
  return station;
}

/** Lit front of the vending machine: rows of bottles and price strips. */
export function vending() {
  return cached("tokyo-vending", () => {
    const { canvas, ctx } = makeCanvas(20, 32);
    rect(ctx, 0, 0, 20, 32, C.blue3);
    const cans = [C.red4, C.green4, C.blue2, C.brass2, C.red5, C.grey2];
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 5; i++) {
        rect(ctx, 2 + i * 3 + (i > 2 ? 1 : 0), 3 + row * 8, 2, 4, cans[(row * 2 + i) % cans.length]);
        rect(ctx, 2 + i * 3 + (i > 2 ? 1 : 0), 3 + row * 8, 2, 1, C.grey6);
      }
      rect(ctx, 1, 8 + row * 8, 18, 1, C.blue2);
      for (let i = 0; i < 5; i++) rect(ctx, 2 + i * 3 + (i > 2 ? 1 : 0), 9 + row * 8, 2, 1, C.red3);
    }
    rect(ctx, 2, 27, 10, 3, C.ink3);
    rect(ctx, 14, 26, 3, 4, C.grey2);
    return toTexture(canvas, false);
  });
}
