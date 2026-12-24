/**
 * The top shelf seen from the ladder, for ch01's search puzzle: one volume
 * gone from an even row, a crisp clean oblong where it stood, the dust beside
 * it unsmeared, its label card still on the lip.
 */
import { C } from "../engine/palette";
import { drawPixelText, textWidth } from "../engine/pixelFont";
import { rect, rng } from "../engine/textures";

export const SHELF_W = 224;
export const SHELF_PIC_H = 124;

const GAP = { x: 96, w: 34 };
/** Where the spines stand and the near edge of the board. */
const FOOT = 86;
const LIP = 102;

export const SHELF_TARGETS = [
  {
    x: GAP.x + 1,
    y: FOOT - 8,
    w: GAP.w - 2,
    h: LIP - FOOT + 7,
    found: "Tiszta, éles peremű téglalap a porban. Sokáig állt itt egy vaskos kötet, és nemrég emelték le.",
  },
  {
    x: 74,
    y: LIP + 1,
    w: 80,
    h: 19,
    found: "A cédula a helyén maradt: Verne, első magyar kiadás, 1875. Ennek a kötetnek nincs a sorban párja.",
  },
  {
    x: GAP.x - 34,
    y: 16,
    w: 33,
    h: 66,
    found: "A szomszéd kötetek egyenesen állnak. Senki nem rántotta ki közülük sietve ezt az egyet.",
  },
  {
    x: GAP.x + GAP.w + 4,
    y: FOOT + 1,
    w: 58,
    h: LIP - FOOT - 2,
    found: "Sima por a polc elején: se tenyérnyom, se elkent sáv. Aki levette, nem kapaszkodott a polcba.",
  },
];

export function paintShelf(ctx: CanvasRenderingContext2D) {
  const r = rng(1875);
  rect(ctx, 0, 0, SHELF_W, SHELF_PIC_H, C.wood0);
  // the board above
  rect(ctx, 0, 0, SHELF_W, 9, C.wood3);
  rect(ctx, 0, 9, SHELF_W, 2, C.wood1);
  // the board underfoot, seen a little from above
  rect(ctx, 0, FOOT - 8, SHELF_W, LIP - FOOT + 8, C.wood3);
  for (let i = 0; i < 900; i++) {
    const x = Math.floor(r() * SHELF_W);
    const y = FOOT - 7 + Math.floor(r() * (LIP - FOOT + 6));
    rect(ctx, x, y, 1, 1, r() < 0.6 ? C.grey2 : C.grey3);
  }
  // the clean oblong
  rect(ctx, GAP.x + 2, FOOT - 7, GAP.w - 4, LIP - FOOT + 4, C.wood4);
  rect(ctx, GAP.x + 2, FOOT - 7, GAP.w - 4, 1, C.wood2);
  rect(ctx, GAP.x + 3, LIP - 5, GAP.w - 6, 1, C.wood5);

  const colours = [C.red2, C.green2, C.blue1, C.wood4, C.ink5, C.red1, C.green3, C.wood5, C.dusk0];
  const book = (x: number, w: number, h: number, c: string) => {
    const y = FOOT - h;
    rect(ctx, x, y, w - 1, h, c);
    rect(ctx, x, y, 1, h, C.ink2);
    rect(ctx, x + 1, y, w - 2, 2, C.wood7);
    rect(ctx, x + 1, y + 8, w - 2, 1, C.brass2);
    rect(ctx, x + 1, y + 11, w - 2, 1, C.brass2);
    rect(ctx, x + 2, y + 18 + Math.floor(r() * 8), Math.max(1, w - 4), 6, r() < 0.5 ? C.brass1 : C.ink2);
    rect(ctx, x + 1, FOOT - 6, w - 2, 1, C.brass2);
    rect(ctx, x, FOOT, w - 1, 2, C.ink2);
  };
  for (const [from, to] of [
    [3, GAP.x],
    [GAP.x + GAP.w, SHELF_W - 3],
  ]) {
    let x = from;
    while (x < to - 6) {
      let w = 8 + Math.floor(r() * 7);
      if (to - x - w < 8) w = to - x;
      book(x, w, 50 + Math.floor(r() * 5) * 4, colours[Math.floor(r() * colours.length)]);
      x += w;
    }
  }
  // the lip of the board and the card pinned to it
  rect(ctx, 0, LIP, SHELF_W, 3, C.wood5);
  rect(ctx, 0, LIP + 3, SHELF_W, SHELF_PIC_H - LIP - 3, C.wood2);
  rect(ctx, 76, LIP + 3, 76, 17, C.grey6);
  rect(ctx, 76, LIP + 19, 76, 1, C.grey3);
  const line = "VERNE, 1875";
  drawPixelText(ctx, line, 76 + Math.floor((76 - textWidth(line)) / 2), LIP + 6, C.ink2);
  const sub = "ELSŐ KIADÁS";
  drawPixelText(ctx, sub, 76 + Math.floor((76 - textWidth(sub)) / 2), LIP + 14, C.red2);
  for (const x of [79, 147]) rect(ctx, x, LIP + 4, 2, 2, C.brass2);
}
