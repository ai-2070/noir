/**
 * The page of the Three Pigeons guest book for ch09's `search` puzzle: the
 * third week of April 2006. One signature is a green K crossed on the stem;
 * the others are decoys in the wrong ink or without the stroke.
 */
import { C } from "../engine/palette";
import { drawPixelText } from "../engine/pixelFont";
import { line, rect, rng } from "../engine/textures";

export const REG_W = 264;
export const REG_H = 132;

const ROW_Y = 24;
const ROW_H = 18;
/** Left edges of the columns: day, name, arrival, room, signature, margin. */
const COL = { day: 8, name: 38, time: 100, room: 132, sign: 158, margin: 224 };

export const REG_TARGETS = [
  {
    x: COL.sign,
    y: ROW_Y + 4 * ROW_H,
    w: 62,
    h: ROW_H - 1,
    found: "Zöld tinta, a nagy K szárát ferde vonás keresztezi.",
  },
  {
    x: COL.time - 4,
    y: ROW_Y + 4 * ROW_H,
    w: 28,
    h: ROW_H - 1,
    found: "Keller, érkezés: 20.10. A faxot Weisz 19.42-kor küldte el a boltból.",
  },
  {
    x: COL.margin,
    y: ROW_Y + 4 * ROW_H,
    w: 34,
    h: ROW_H - 1,
    found: "Ceruzával, más kézzel: „reggeli nélkül”. A panziós a saját könyvébe írta.",
  },
];

interface Entry {
  day: string;
  name: string;
  time: string;
  room: string;
  ink: string;
  initial: "H" | "M" | "K" | "B" | "N";
  crossed?: boolean;
}

const ENTRIES: Entry[] = [
  { day: "04.18.", name: "HORVÁTH", time: "16.30", room: "2.", ink: C.blue2, initial: "H" },
  { day: "04.19.", name: "MEIER", time: "12.15", room: "1.", ink: C.ink3, initial: "M" },
  { day: "04.20.", name: "KUN", time: "18.00", room: "3.", ink: C.green3, initial: "K" },
  { day: "04.21.", name: "BÓDIS", time: "14.00", room: "2.", ink: C.blue2, initial: "B" },
  { day: "04.21.", name: "KELLER", time: "20.10", room: "UDV.", ink: C.green3, initial: "K", crossed: true },
  { day: "04.22.", name: "KOVÁCS", time: "11.00", room: "1.", ink: C.blue2, initial: "K", crossed: true },
];

/** Strokes of a capital, in a 9×12 box. */
const STROKES: Record<Entry["initial"], [number, number, number, number][]> = {
  K: [
    [1, 0, 1, 12],
    [8, 0, 2, 6],
    [3, 5, 8, 12],
  ],
  H: [
    [1, 0, 0, 12],
    [8, 0, 7, 12],
    [1, 6, 8, 5],
  ],
  M: [
    [0, 12, 2, 0],
    [2, 0, 4, 8],
    [4, 8, 7, 0],
    [7, 0, 8, 12],
  ],
  B: [
    [1, 0, 1, 12],
    [1, 0, 7, 2],
    [7, 2, 1, 6],
    [1, 6, 8, 9],
    [8, 9, 1, 12],
  ],
  N: [
    [1, 12, 1, 0],
    [1, 0, 7, 12],
    [7, 12, 8, 0],
  ],
};

export function paintRegister(ctx: CanvasRenderingContext2D) {
  const r = rng(2104);
  // the dark cloth it lies on, then the page
  rect(ctx, 0, 0, REG_W, REG_H, C.wood2);
  rect(ctx, 3, 2, REG_W - 6, REG_H - 3, C.grey6);
  for (let i = 0; i < 420; i++)
    rect(
      ctx,
      4 + Math.floor(r() * (REG_W - 8)),
      3 + Math.floor(r() * (REG_H - 5)),
      1,
      1,
      r() < 0.5 ? C.wood7 : C.grey5,
    );

  // printed head and rules
  drawPixelText(ctx, "NAP", COL.day, 10, C.ink4);
  drawPixelText(ctx, "NÉV", COL.name, 10, C.ink4);
  drawPixelText(ctx, "ÉRKEZÉS", COL.time - 4, 10, C.ink4);
  drawPixelText(ctx, "SZOBA", COL.room, 10, C.ink4);
  drawPixelText(ctx, "ALÁÍRÁS", COL.sign + 4, 10, C.ink4);
  rect(ctx, 6, ROW_Y - 3, REG_W - 12, 1, C.red3);
  for (let i = 1; i <= ENTRIES.length; i++) rect(ctx, 6, ROW_Y + i * ROW_H - 1, REG_W - 12, 1, C.blue4);
  for (const x of [COL.name - 4, COL.time - 6, COL.room - 3, COL.sign - 3, COL.margin - 2])
    rect(ctx, x, 6, 1, REG_H - 10, C.grey4);

  ENTRIES.forEach((e, i) => {
    const y = ROW_Y + i * ROW_H;
    drawPixelText(ctx, e.day, COL.day, y + 7, C.ink3);
    drawPixelText(ctx, e.name, COL.name, y + 7, e.ink);
    drawPixelText(ctx, e.time, COL.time, y + 7, e.ink);
    drawPixelText(ctx, e.room, COL.room, y + 7, e.ink);

    // the signature: a tall capital and a running scrawl
    const sx = COL.sign + 3;
    const sy = y + 2;
    for (const [x0, y0, x1, y1] of STROKES[e.initial]) {
      line(ctx, sx + x0, sy + y0, sx + x1, sy + y1, e.ink);
      line(ctx, sx + x0 + 1, sy + y0, sx + x1 + 1, sy + y1, e.ink);
    }
    // the habit of the hand: a slanting stroke through the stem
    if (e.crossed) line(ctx, sx - 2, sy + 9, sx + 6, sy + 3, e.ink);
    let x = sx + 12;
    let py = sy + 9;
    for (let s = 0; s < 8 + Math.floor(r() * 5); s++) {
      const nx = x + 3 + Math.floor(r() * 2);
      const ny = sy + 6 + Math.floor(r() * 6) - (s % 4 === 2 ? 4 : 0);
      if (nx > COL.margin - 6) break;
      line(ctx, x, py, nx, ny, e.ink);
      x = nx;
      py = ny;
    }
  });

  // the landlady's pencil in the margin
  const y = ROW_Y + 4 * ROW_H;
  drawPixelText(ctx, "REGGELI", COL.margin + 3, y + 3, C.grey2);
  drawPixelText(ctx, "NÉLKÜL", COL.margin + 3, y + 11, C.grey2);
  // a coffee ring and a fold
  for (let a = 0; a < 90; a++)
    if (a % 7)
      rect(ctx, Math.round(236 + Math.cos(a / 14.3) * 12), Math.round(36 + Math.sin(a / 14.3) * 10), 1, 1, C.wood6);
  line(ctx, REG_W - 22, REG_H - 2, REG_W - 4, REG_H - 20, C.grey4);
}
