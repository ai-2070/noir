/**
 * The pixel picture of the seized-items table for ch02's `search` puzzle. Whole
 * texels in palette inks. The three targets: the travel agency slip, the open
 * notebook and the bookbinder's glue pot with its strips of Japanese paper.
 * OWNER: lane C2.
 */
import { C } from "../engine/palette";
import { drawPixelText } from "../engine/pixelFont";
import { line, rect, rng } from "../engine/textures";

export const TABLE_W = 192;
export const TABLE_H = 120;

export const TABLE_TARGETS = [
  {
    x: 12,
    y: 56,
    w: 62,
    h: 44,
    found: "Utazási iroda nyugtája: repülőjegy Budapest–Isztambul, április 21. Weisz fizette, készpénzben.",
  },
  {
    x: 84,
    y: 28,
    w: 62,
    h: 42,
    found: "Weisz notesze: „Márta – könyvrestaurátor”. Alatta: „Osman – Kapalı Çarşı, könyvek”.",
  },
  {
    x: 148,
    y: 68,
    w: 36,
    h: 40,
    found: "Enyvesbögre és japánpapír-csíkok: könyvrestaurátor holmija, nem antikváriusé.",
  },
];

type Ctx = CanvasRenderingContext2D;

/** A sheet of paper with a one-texel drop shadow. */
function sheet(ctx: Ctx, x: number, y: number, w: number, h: number, paper: string) {
  rect(ctx, x + 2, y + 2, w, h, C.wood1);
  rect(ctx, x, y, w, h, paper);
}

function ruled(ctx: Ctx, x: number, y: number, w: number, rows: number, r: () => number, ink: string = C.grey2) {
  for (let i = 0; i < rows; i++) rect(ctx, x, y + i * 3, w - Math.floor(r() * (w / 3)), 1, ink);
}

export function paintTable(ctx: CanvasRenderingContext2D) {
  const r = rng(271);
  // table top under a lamp: lighter toward the upper middle
  rect(ctx, 0, 0, TABLE_W, TABLE_H, C.wood2);
  for (let y = 0; y < TABLE_H; y++)
    for (let x = 0; x < TABLE_W; x++) {
      const d = Math.hypot((x - 96) / 1.5, y - 44);
      if (d < 44 || (d < 56 && (x + y) % 2 === 0)) rect(ctx, x, y, 1, 1, C.wood3);
    }
  for (let i = 0; i < 90; i++)
    rect(ctx, Math.floor(r() * TABLE_W), Math.floor(r() * TABLE_H), 3 + Math.floor(r() * 9), 1, C.wood1);
  for (const y of [34, 77]) rect(ctx, 0, y, TABLE_W, 1, C.wood1);

  // a stack of books
  const spines = [C.red2, C.green3, C.blue1, C.brass1];
  spines.forEach((c, i) => {
    const y = 26 - i * 6;
    rect(ctx, 10 + (i % 2) * 3, y, 40, 7, C.wood0);
    rect(ctx, 9 + (i % 2) * 3, y - 1, 40, 6, c);
    rect(ctx, 13 + (i % 2) * 3, y + 1, 14, 1, C.brass3);
  });
  // a ring of keys on a string
  for (const [x, y] of [
    [61, 14],
    [66, 18],
  ]) {
    rect(ctx, x, y, 6, 1, C.brass2);
    rect(ctx, x, y + 5, 6, 1, C.brass2);
    rect(ctx, x, y, 1, 6, C.brass2);
    rect(ctx, x + 5, y, 1, 6, C.brass2);
    rect(ctx, x + 6, y + 6, 8, 2, C.grey4);
    rect(ctx, x + 12, y + 8, 2, 2, C.grey4);
  }
  // an envelope with foreign stamps
  sheet(ctx, 86, 6, 38, 17, C.grey4);
  line(ctx, 86, 6, 105, 16, C.grey2);
  line(ctx, 123, 6, 105, 16, C.grey2);
  rect(ctx, 115, 9, 6, 7, C.red3);
  rect(ctx, 108, 9, 5, 7, C.blue2);
  // closed ledger
  rect(ctx, 136, 8, 46, 34, C.ink2);
  rect(ctx, 134, 6, 46, 34, C.red1);
  rect(ctx, 136, 6, 3, 34, C.red0);
  rect(ctx, 146, 13, 24, 9, C.grey5);
  drawPixelText(ctx, "2006", 151, 15, C.ink2);
  // candle stub in a saucer
  rect(ctx, 64, 42, 14, 5, C.grey3);
  rect(ctx, 68, 34, 5, 9, C.grey6);
  rect(ctx, 70, 31, 1, 3, C.ink1);

  // -- target 2: the open notebook ----------------------------------------
  rect(ctx, 85, 31, 62, 40, C.wood0);
  rect(ctx, 84, 29, 62, 40, C.wood4);
  rect(ctx, 86, 30, 29, 37, C.grey6);
  rect(ctx, 115, 30, 29, 37, C.grey5);
  rect(ctx, 114, 30, 2, 37, C.grey3);
  drawPixelText(ctx, "M", 89, 33, C.red3);
  drawPixelText(ctx, "MÁRTA", 89, 42, C.blue0);
  rect(ctx, 89, 49, 22, 1, C.blue0);
  ruled(ctx, 89, 53, 22, 4, r);
  drawPixelText(ctx, "O", 118, 33, C.red3);
  drawPixelText(ctx, "OSMAN", 118, 42, C.blue0);
  ruled(ctx, 118, 50, 23, 5, r);

  // a picture postcard of the cathedral
  sheet(ctx, 88, 82, 42, 26, C.grey6);
  rect(ctx, 90, 84, 38, 18, C.blue3);
  rect(ctx, 90, 98, 38, 4, C.green3);
  for (const x of [95, 103, 114, 122]) {
    rect(ctx, x, 89, 4, 10, C.wood6);
    rect(ctx, x + 1, 86, 2, 3, C.ink4);
  }
  rect(ctx, 99, 93, 15, 6, C.wood7);

  // -- target 1: the travel agency slip -----------------------------------
  sheet(ctx, 12, 56, 62, 44, C.grey6);
  rect(ctx, 12, 56, 62, 10, C.blue2);
  drawPixelText(ctx, "UTAZÁS", 32, 59, C.grey6);
  // a little aeroplane
  rect(ctx, 16, 60, 10, 2, C.grey6);
  rect(ctx, 20, 58, 2, 6, C.grey6);
  rect(ctx, 16, 58, 2, 3, C.grey6);
  drawPixelText(ctx, "BUD-IST", 16, 70, C.ink2);
  drawPixelText(ctx, "04.21", 16, 78, C.red3);
  drawPixelText(ctx, "46800 FT", 16, 88, C.ink2);
  for (let x = 12; x < 74; x += 4) rect(ctx, x, 99, 2, 1, C.wood3);
  rect(ctx, 56, 80, 14, 1, C.red4);
  rect(ctx, 56, 86, 14, 1, C.red4);
  rect(ctx, 55, 81, 1, 5, C.red4);
  rect(ctx, 70, 81, 1, 5, C.red4);

  // -- target 3: glue pot, brush, strips ----------------------------------
  for (const [x, y, w] of [
    [150, 98, 30],
    [154, 103, 26],
    [149, 93, 18],
  ]) {
    rect(ctx, x + 1, y + 1, w, 2, C.wood1);
    rect(ctx, x, y, w, 2, C.skin1);
  }
  rect(ctx, 157, 78, 20, 18, C.wood1);
  rect(ctx, 155, 76, 20, 18, C.blue1);
  rect(ctx, 155, 76, 20, 3, C.blue3);
  rect(ctx, 157, 77, 16, 2, C.grey5);
  rect(ctx, 175, 80, 5, 2, C.blue2);
  rect(ctx, 179, 80, 2, 9, C.blue2);
  rect(ctx, 175, 88, 5, 2, C.blue2);
  line(ctx, 164, 77, 173, 69, C.wood7);
  line(ctx, 165, 77, 174, 69, C.wood6);
  rect(ctx, 162, 77, 4, 3, C.brass3);

  // an evidence tag on a thread, and a coffee ring
  line(ctx, 142, 92, 132, 76, C.grey4);
  sheet(ctx, 134, 92, 13, 9, C.brass3);
  drawPixelText(ctx, "7", 139, 94, C.ink2);
  for (let a = 0; a < 40; a++)
    if (a % 7) rect(ctx, 56 + Math.round(Math.cos(a / 6.4) * 9), 26 + Math.round(Math.sin(a / 6.4) * 7), 1, 1, C.wood1);
}
