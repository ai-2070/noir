/**
 * The pixel picture of the desk in room 21 for ch04's `search` puzzle. The
 * three things that were hers: the bookbinder's bone folder, the brown paper
 * offcuts with thread, and the notepad. Everything else belongs to the hotel.
 */
import { C } from "../engine/palette";
import { drawPixelText } from "../engine/pixelFont";
import { line, rect, rng } from "../engine/textures";

export const DESK_W = 192;
export const DESK_H = 124;

export const DESK_TARGETS = [
  { x: 14, y: 18, w: 52, h: 66, found: "Jegyzettömb. A felső lap üres, de ferde fényben benyomódott sorok látszanak." },
  { x: 90, y: 88, w: 66, h: 15, found: "Lapos, sárgás csont, lekerekített véggel. Hajtócsont: könyvkötő szerszám." },
  { x: 108, y: 14, w: 62, h: 44, found: "Barna csomagolópapír nyiradéka és kenderfonál. Akkora, mint egy regény." },
];

export function paintDesk(ctx: CanvasRenderingContext2D) {
  const r = rng(91);
  // the desk top
  rect(ctx, 0, 0, DESK_W, DESK_H, C.wood2);
  for (let y = 0; y < DESK_H; y += 3)
    for (let i = 0; i < 9; i++)
      rect(
        ctx,
        Math.floor(r() * DESK_W),
        y + Math.floor(r() * 3),
        4 + Math.floor(r() * 16),
        1,
        r() < 0.55 ? C.wood1 : C.wood3,
      );
  // afternoon light through the shutter, in slanting bars
  for (const x0 of [-20, 36, 92]) {
    for (let y = 0; y < 110; y++) {
      const x = x0 + Math.floor(y / 2);
      for (let i = 0; i < 18; i += 1) if ((x + i + y) % 2 === 0) rect(ctx, x + i, y, 1, 1, C.wood4);
    }
  }

  // the forced drawer along the near edge
  rect(ctx, 0, 110, DESK_W, 14, C.wood1);
  rect(ctx, 0, 110, DESK_W, 1, C.wood4);
  rect(ctx, 70, 114, 56, 8, C.wood2);
  rect(ctx, 94, 116, 8, 4, C.brass1);
  line(ctx, 94, 116, 104, 112, C.brass2);
  for (const [x, y] of [
    [104, 113],
    [106, 115],
    [90, 112],
    [88, 114],
  ])
    rect(ctx, x, y, 2, 1, C.wood6);

  // notepad with the ghost of the last page
  rect(ctx, 16, 22, 48, 62, C.ink1);
  rect(ctx, 14, 20, 48, 62, C.grey6);
  rect(ctx, 14, 20, 48, 8, C.red3);
  for (let x = 18; x < 60; x += 5) rect(ctx, x, 19, 2, 4, C.grey3);
  for (let i = 0; i < 3; i++) {
    let x = 19;
    const y = 42 + i * 11;
    while (x < 52) {
      const len = 2 + Math.floor(r() * 4);
      rect(ctx, x, y, len, 1, C.grey5);
      if (r() < 0.6) rect(ctx, x + 1, y - 1, 1, 1, C.grey5);
      x += len + 3;
    }
  }
  // the pencil
  line(ctx, 68, 80, 82, 34, C.brass3);
  line(ctx, 69, 80, 83, 34, C.brass2);
  rect(ctx, 66, 81, 3, 4, C.wood7);
  rect(ctx, 66, 85, 1, 2, C.ink0);
  rect(ctx, 82, 30, 3, 2, C.grey4);
  rect(ctx, 82, 32, 3, 2, C.green4);

  // brown paper offcuts and thread
  const paper = (x: number, y: number, w: number, h: number, skew: number) => {
    for (let j = 0; j < h; j++) {
      const x0 = x + Math.floor((j * skew) / h);
      rect(ctx, x0 + 2, y + j + 2, w, 1, C.ink2);
      rect(ctx, x0, y + j, w, 1, j === 0 ? C.wood7 : C.wood5);
    }
  };
  paper(110, 18, 44, 9, 6);
  paper(132, 34, 34, 7, -8);
  paper(114, 42, 24, 12, 4);
  // a hank of hemp thread: loose loops and a trailing end
  for (let loop = 0; loop < 4; loop++) {
    let px = 0;
    let py = 0;
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const nx = 148 + loop * 2 + Math.cos(a) * (12 - loop);
      const ny = 34 + (loop % 2) * 2 + Math.sin(a) * (6 + (loop % 3));
      if (i) line(ctx, px, py, nx, ny, loop % 2 ? C.grey4 : C.grey5);
      px = nx;
      py = ny;
    }
  }
  line(ctx, 137, 36, 126, 44, C.grey5);
  line(ctx, 126, 44, 112, 40, C.grey5);

  // the bone folder
  rect(ctx, 93, 92, 62, 9, C.ink1);
  rect(ctx, 92, 91, 58, 8, C.grey5);
  rect(ctx, 150, 92, 3, 6, C.grey5);
  rect(ctx, 153, 93, 2, 4, C.grey5);
  rect(ctx, 90, 93, 2, 4, C.grey5);
  rect(ctx, 93, 92, 56, 2, C.light);
  rect(ctx, 93, 97, 56, 1, C.grey4);
  rect(ctx, 118, 95, 10, 1, C.wood7);

  // hotel things: ashtray, key tag, glass, letterhead
  rect(ctx, 160, 66, 24, 20, C.brass0);
  rect(ctx, 162, 68, 20, 16, C.brass1);
  rect(ctx, 165, 71, 14, 10, C.ink3);
  drawPixelText(ctx, "W", 170, 73, C.brass3);
  rect(ctx, 88, 66, 26, 14, C.brass2);
  rect(ctx, 90, 68, 22, 10, C.brass1);
  drawPixelText(ctx, "21", 97, 70, C.ink0);
  line(ctx, 88, 73, 80, 70, C.grey4);
  rect(ctx, 176, 8, 10, 12, C.blue4);
  rect(ctx, 177, 9, 8, 6, C.blue3);
  rect(ctx, 176, 8, 10, 1, C.grey6);
  rect(ctx, 24, 92, 56, 16, C.grey5);
  drawPixelText(ctx, "WINDSOR", 34, 96, C.wood3);
  rect(ctx, 30, 103, 44, 1, C.grey3);
}
