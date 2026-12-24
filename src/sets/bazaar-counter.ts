/**
 * The pixel picture of Osman's counter for ch03's `search` puzzle. Everything is
 * whole texels in palette inks. The three targets: the green entry in the open
 * notebook, the receipt on its spike and the three-pigeon matchbook.
 */
import { C } from "../engine/palette";
import { drawPixelText } from "../engine/pixelFont";
import { line, rect, rng } from "../engine/textures";

export const STALL_W = 192;
export const STALL_H = 124;

export const STALL_TARGETS = [
  {
    x: 61,
    y: 66,
    w: 40,
    h: 14,
    found: "Zöld tinta. A nagy K szárát ferde vonás keresztezi, a betű mellett száz dollár.",
  },
  { x: 118, y: 12, w: 34, h: 52, found: "Tűre szúrt nyugta: 22.04., egy Verne-kötet ára. Szombati." },
  {
    x: 148,
    y: 82,
    w: 36,
    h: 30,
    found: "Gyufásdoboz három galambbal, a felirat fölül letépve. Osman nem dohányzik a könyvek közt.",
  },
];

type Ctx = CanvasRenderingContext2D;

/** A tulip tea glass on its saucer, top-left of the glass at (x, y). */
function glass(ctx: Ctx, x: number, y: number) {
  const widths = [10, 9, 7, 6, 6, 7, 9, 10, 10, 8];
  rect(ctx, x - 4, y + 10, 18, 3, C.grey5);
  rect(ctx, x - 3, y + 13, 16, 1, C.grey3);
  widths.forEach((w, i) => {
    const left = x + Math.floor((10 - w) / 2);
    rect(ctx, left, y + i, w, 1, i < 2 ? C.blue4 : C.red4);
    rect(ctx, left, y + i, 1, 1, C.grey6);
    rect(ctx, left + w - 1, y + i, 1, 1, C.red2);
  });
  rect(ctx, x, y - 1, 10, 1, C.grey6);
}

/** A small white pigeon in profile, facing right. */
function pigeon(ctx: Ctx, x: number, y: number) {
  rect(ctx, x + 1, y + 2, 5, 2, C.grey6);
  rect(ctx, x + 5, y, 2, 3, C.grey6);
  rect(ctx, x + 7, y + 1, 1, 1, C.brass2);
  rect(ctx, x, y + 1, 2, 2, C.grey4);
  rect(ctx, x + 2, y + 1, 3, 1, C.grey4);
  rect(ctx, x + 3, y + 4, 1, 1, C.red4);
  rect(ctx, x + 6, y + 1, 1, 1, C.ink0);
}

export function paintStall(ctx: CanvasRenderingContext2D) {
  const r = rng(61);
  // the counter top, lamplit toward the upper left
  rect(ctx, 0, 0, STALL_W, STALL_H, C.wood3);
  for (let y = 0; y < STALL_H; y += 14) {
    rect(ctx, 0, y, STALL_W, 1, C.wood2);
    for (let i = 0; i < 18; i++)
      rect(
        ctx,
        Math.floor(r() * STALL_W),
        y + 2 + Math.floor(r() * 11),
        3 + Math.floor(r() * 10),
        1,
        r() < 0.5 ? C.wood2 : C.wood4,
      );
  }

  // brass lamp base and its pool of light
  rect(ctx, 4, 4, 30, 8, C.brass1);
  rect(ctx, 8, 2, 22, 2, C.brass2);
  rect(ctx, 16, 0, 6, 2, C.brass3);
  rect(ctx, 4, 12, 30, 1, C.brass0);

  // open notebook
  rect(ctx, 16, 26, 98, 76, C.wood1);
  rect(ctx, 18, 24, 46, 76, C.grey6);
  rect(ctx, 66, 24, 46, 76, C.grey5);
  rect(ctx, 64, 24, 2, 76, C.wood2);
  rect(ctx, 63, 24, 1, 76, C.grey4);
  const ink = [C.ink0, C.ink3, C.blue0];
  for (let row = 0; row < 11; row++) {
    const y = 30 + row * 6;
    rect(ctx, 20, y + 4, 42, 1, C.blue5);
    rect(ctx, 68, y + 4, 42, 1, C.blue4);
    for (const x0 of [21, 69]) {
      if (x0 === 69 && row === 7) continue; // the green entry
      let x = x0;
      while (x < x0 + 30) {
        const len = 2 + Math.floor(r() * 5);
        rect(ctx, x, y + 2, len, 1, ink[row % ink.length]);
        if (r() < 0.6) rect(ctx, x + 1, y + 1, 1, 1, ink[row % ink.length]);
        x += len + 2;
      }
      rect(ctx, x0 + 33, y + 2, 6, 1, C.ink3);
    }
  }
  // the green entry: a K whose stem is struck through, and the price
  drawPixelText(ctx, "K.", 70, 70, C.green4);
  line(ctx, 68, 75, 74, 70, C.green4);
  drawPixelText(ctx, "100$", 84, 70, C.green4);
  rect(ctx, 66, 80, 12, 1, C.green4);

  // receipt on a spike
  rect(ctx, 121, 16, 28, 44, C.grey6);
  rect(ctx, 149, 18, 1, 43, C.wood1);
  rect(ctx, 123, 60, 27, 1, C.wood1);
  drawPixelText(ctx, "22.04", 126, 22, C.ink1);
  for (let i = 0; i < 5; i++) rect(ctx, 124, 31 + i * 4, 12 + Math.floor(r() * 10), 1, C.grey2);
  drawPixelText(ctx, "ÉVV", 130, 50, C.ink1); // the price code; writing the figure would give the puzzle away
  rect(ctx, 134, 8, 2, 14, C.grey3);
  rect(ctx, 133, 7, 4, 3, C.grey5);
  rect(ctx, 134, 22, 2, 2, C.ink2);

  // two tea glasses
  glass(ctx, 130, 72);
  glass(ctx, 112, 104);

  // spectacles
  for (const x of [26, 44]) {
    rect(ctx, x, 108, 12, 9, C.ink2);
    rect(ctx, x + 2, 110, 8, 5, C.blue3);
    rect(ctx, x + 3, 110, 2, 1, C.blue5);
  }
  rect(ctx, 38, 111, 6, 1, C.ink2);
  line(ctx, 56, 110, 66, 104, C.ink2);

  // coins
  for (const [x, y] of [
    [74, 110],
    [82, 114],
    [88, 108],
  ]) {
    rect(ctx, x, y, 6, 4, C.brass2);
    rect(ctx, x + 1, y - 1, 4, 1, C.brass3);
    rect(ctx, x + 1, y + 4, 4, 1, C.brass0);
  }

  // a stack of old books
  for (let i = 0; i < 4; i++) {
    const c = [C.red2, C.green2, C.blue1, C.wood4][i];
    rect(ctx, 158 - i, 58 - i * 9, 30, 8, c);
    rect(ctx, 158 - i, 58 - i * 9 + 7, 30, 1, C.ink1);
    rect(ctx, 182 - i, 58 - i * 9 + 1, 5, 5, C.grey5);
    rect(ctx, 164 - i, 58 - i * 9 + 3, 12, 1, C.brass2);
  }

  // the matchbook: torn top edge, three pigeons, striker strip
  rect(ctx, 150, 86, 32, 24, C.blue0);
  rect(ctx, 152, 87, 28, 21, C.blue2);
  for (let x = 150; x < 182; x += 2) rect(ctx, x, 84 + Math.floor(r() * 3), 2, 3, C.blue0);
  for (let x = 153; x < 178; x += 3) rect(ctx, x, 88 + Math.floor(r() * 2), 2, 1, C.grey4);
  pigeon(ctx, 153, 93);
  pigeon(ctx, 164, 91);
  pigeon(ctx, 170, 98);
  rect(ctx, 150, 108, 32, 3, C.red1);
  for (let x = 151; x < 181; x += 3) rect(ctx, x, 109, 1, 1, C.red3);
  // a spent match beside it
  line(ctx, 148, 118, 164, 115, C.wood7);
  rect(ctx, 164, 114, 3, 2, C.ink0);
}
